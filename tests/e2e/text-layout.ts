import type { Page } from '@playwright/test';

// Range boxes are font bounds, not a pixel/ink or WCAG certification.
// Candidates are refined to non-whitespace words and verified in screenshots.
export async function textLayout(page: Page) {
  return page.evaluate(() => {
    type Box = { left: number; top: number; right: number; bottom: number };
    type Fragment = Box & { node: Text; text: string; element: HTMLElement; layer: Element; selector: string };
    const layerSelector = '[role="dialog"],.recharts-tooltip-wrapper,.leaflet-popup,.leaflet-tooltip,.ant-modal,.ant-drawer-section,.ant-drawer-content,.ant-dropdown,.ant-select-dropdown,.ant-picker-dropdown,.ant-popover,.ant-tooltip,.ant-notification-notice,header,nav[aria-label="Thanh tab di động"]';
    const fragments: Fragment[] = [];
    const clipped: { text: string; selector: string; edge: string }[] = [];
    const selector = (el: Element): string => el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}${Array.from(el.classList).slice(0, 3).map(c => `.${c}`).join('')}`;
    const intersect = (a: Box, b: Box) => ({ width: Math.min(a.right,b.right)-Math.max(a.left,b.left), height: Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent?.trim();
      const element = node.parentElement;
      if (!text || !element || element.closest('script,style,noscript,svg title,svg desc,canvas,option,.sr-only,[aria-hidden="true"]') || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) continue;
      const range = document.createRange(); range.selectNodeContents(node);
      const layer = element.closest(layerSelector) ?? document.body;
      for (const raw of range.getClientRects()) {
        if (raw.width < 1 || raw.height < 1 || raw.right <= 0 || raw.bottom <= 0 || raw.left >= innerWidth || raw.top >= innerHeight) continue;
        const box: Box = { left: Math.max(0,raw.left), top: Math.max(0,raw.top), right: Math.min(innerWidth,raw.right), bottom: Math.min(innerHeight,raw.bottom) };
        for (let parent: HTMLElement | null = element; parent; parent = parent.parentElement) {
          const css = getComputedStyle(parent), bounds = parent.getBoundingClientRect();
          if (/(hidden|clip|scroll|auto)/.test(css.overflowX)) { box.left = Math.max(box.left,bounds.left); box.right = Math.min(box.right,bounds.right); }
          if (/(hidden|clip|scroll|auto)/.test(css.overflowY)) { box.top = Math.max(box.top,bounds.top); box.bottom = Math.min(box.bottom,bounds.bottom); }
        }
        if (box.right - box.left < 1 || box.bottom - box.top < 1) continue;
        const painted = document.elementFromPoint((box.left+box.right)/2,(box.top+box.bottom)/2);
        if (painted && (painted.closest(layerSelector) ?? document.body) !== layer && getComputedStyle(layer).pointerEvents !== 'none') continue; // intentional overlays / fixed navigation
        fragments.push({ ...box, node: node as Text, text: text.slice(0,100), element, layer, selector: selector(element) });
        // Ignore ellipsis/line-clamp and scrolling cutoffs: these are not proof of text-on-text overlap.
        const css = getComputedStyle(element);
        if (css.textOverflow !== 'ellipsis' && css.overflowX !== 'hidden' && raw.left < rect.left - 2 && !element.closest('.ant-table-content,.ant-table-body')) clipped.push({ text: text.slice(0,80), selector: selector(element), edge: 'left' });
      }
    }
    const words = new Map<Text, Box[]>();
    function wordBoxes(node: Text) {
      if (!words.has(node)) {
        const range = document.createRange(), boxes: Box[] = [];
        for (const match of node.data.matchAll(/\S+/gu)) {
          range.setStart(node,match.index!); range.setEnd(node,match.index!+match[0].length);
          for (const rect of range.getClientRects()) boxes.push(rect);
        }
        words.set(node,boxes);
      }
      return words.get(node)!;
    }
    fragments.sort((a,b) => a.top-b.top);
    const collisions: { a: string; b: string; selectorA: string; selectorB: string; width: number; height: number; x: number; y: number }[] = [];
    const seen = new Set<string>();
    for (let i=0;i<fragments.length;i++) for (let j=i+1;j<fragments.length && fragments[j].top < fragments[i].bottom-2;j++) {
      const a = fragments[i], b = fragments[j], cross = intersect(a,b);
      if ((a.node === b.node && Math.abs(a.top-b.top) < 1 && Math.abs(a.bottom-b.bottom) < 1) || a.layer !== b.layer || cross.width < 2 || cross.height < 3) continue;
      const inkCandidate = wordBoxes(a.node).some(x => wordBoxes(b.node).some(y => {
        if (x === y) return false;
        const overlap = intersect(x,y);
        const within = intersect(x,a), withinOther = intersect(y,b);
        return within.width > 0 && within.height > 0 && withinOther.width > 0 && withinOther.height > 0 && overlap.width >= 2 && overlap.height >= 3 && overlap.height > Math.min(x.bottom-x.top,y.bottom-y.top)*.18;
      }));
      if (!inkCandidate) continue;
      const key = [a.selector,a.text,b.selector,b.text].join('|');
      if (seen.has(key)) continue; seen.add(key);
      collisions.push({ a:a.text, b:b.text, selectorA:a.selector, selectorB:b.selector, width:cross.width, height:cross.height, x:Math.max(a.left,b.left), y:Math.max(a.top,b.top) });
    }
    const controlClips = fragments.filter(fragment => {
      const button = fragment.element.closest('.ant-btn');
      if (!button || fragment.element.closest('.truncate')) return false;
      const rect=button.getBoundingClientRect();
      return fragment.left < rect.left-2 || fragment.right > rect.right+2 || fragment.top < rect.top-2 || fragment.bottom > rect.bottom+2;
    }).map(fragment => ({ text:fragment.text,selector:fragment.selector }));
    return { fragments: fragments.length, collisions, clipped, controlClips };
  });
}

export async function enlargeText(page: Page) {
  // Controlled text-only stress test, not an assertion about native browser zoom.
  await page.evaluate(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('body *')).filter(el => !el.closest('svg,canvas,script,style'));
    const sizes = nodes.map(el => { const css=getComputedStyle(el); return { el, font:parseFloat(css.fontSize), line:parseFloat(css.lineHeight) }; });
    for (const {el,font,line} of sizes) { if (font) el.style.fontSize=`${font*2}px`; if (line) el.style.lineHeight=`${line*2}px`; }
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}