import { test, expect } from './fixtures';
type AxeStatic = typeof import('axe-core');
import { writeFile } from 'node:fs/promises';

test.describe('Narrow staff navigation', () => {
  test.use({ role: 'admin' });
  test('quick actions fit on one row and remain named at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/cuu-tro');
    const actions = page.getByRole('navigation', { name: 'Thao tác nhanh' });
    const map = actions.getByRole('link', { name: 'Bản đồ hiện trường' });
    const guide = actions.getByRole('link', { name: 'Hướng dẫn' });
    await expect(map).toBeVisible();
    await expect(guide).toBeVisible();
    expect((await map.boundingBox())!.y).toEqual((await guide.boundingBox())!.y);
    for (const link of await page.locator('.workspace-header nav a, nav.fixed a').all()) {
      expect(await link.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
    }
  });
});

for (const role of [null, 'relief', 'admin'] as const) {
  test.describe(`UI benchmark: ${role ?? 'public'}`, () => {
    test.use({ role });
    test('task visibility, control geometry and text contrast', async ({ page, colorScheme }, info) => {
      await page.goto(role ? '/cuu-tro' : '/');
      await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme!));
      if (!role) {
        const action = page.locator('[data-phone-hero] a[href="/trang-chu"]').first();
        await expect.poll(() => action.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(32);
        await expect(page.locator('h1')).toHaveCSS('font-family', /bevietnampro|Be Vietnam Pro/i);
        await expect(page.locator('body')).toHaveCSS('font-family', /bevietnampro|Be Vietnam Pro/i);
      }
      const targets = role ? ['form button[type=submit]', '[data-report-id] h3'] : ['main a[href="/trang-chu"]'];
      for (const selector of targets) await expect(page.locator(selector).first()).toBeVisible();
      await page.evaluate(async () => { await document.fonts.ready; });
      await expect(page.locator('.ant-btn').first()).toBeAttached();
      if (role) {
        await expect(page.locator('form .ant-select')).toBeVisible();
        await expect(page.locator('form .ant-picker')).toHaveCount(2);
        const desktop = page.viewportSize()!.width >= 992;
        await expect(page.locator(desktop ? '.ant-table tr[data-report-id]' : 'article[data-report-id]').first()).toBeVisible();
        await expect(page.locator(desktop ? 'article[data-report-id]' : '.ant-table tr[data-report-id]')).toHaveCount(0);
      }
      await page.screenshot({ path: info.outputPath('initial.png') });
      const geometry = await page.evaluate(selectors => {
        const bottom = document.querySelector('nav.fixed')?.getBoundingClientRect();
        const scroller = document.querySelector('[data-motion-scroller]')?.getBoundingClientRect();
        const top = document.querySelector('header[data-motion], header.sticky')?.getBoundingClientRect().bottom ?? 0;
        const edge = Math.min(innerHeight, scroller?.bottom ?? innerHeight, bottom?.height ? bottom.top : innerHeight);
        const tasks = selectors.map(selector => {
          const node = document.querySelector<HTMLElement>(selector)!;
          const r = node.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return { selector, visible: r.bottom <= edge && r.top >= top && r.left >= 0 && r.right <= innerWidth && node.contains(hit),
            scroll: Math.max(0, Math.ceil(r.bottom - edge)) };
        });
        const elements = [...document.querySelectorAll<HTMLElement>('a[href],button,input:not([type=hidden]),select,textarea')]
          .filter(n => n.checkVisibility() && !n.matches('.skip-link,:disabled,[tabindex="-1"]'))
          .map(n => n.closest<HTMLElement>('.ant-select, .ant-picker') ?? n);
        const controls = [...new Set(elements)].map(n => {
            const { width, height } = n.getBoundingClientRect();
            return { label: (n.getAttribute('aria-label') || n.innerText || n.id).trim().slice(0, 40), width, height };
          });
        return { tasks, edge, total: controls.length, small: controls.filter(c => c.width < 24 || c.height < 24) };
      }, targets);
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
      const contrast = await page.evaluate(async () => {
        const axe = (window as Window & { axe?: AxeStatic }).axe!;
        const result = await axe.run(document, { runOnly: ['color-contrast'] });
        const findings = result.violations.flatMap(v => v.nodes.map(n => [n.html, n.failureSummary]));
        // Record, do not conceal, contrast exceptions from the requested stock Ant blue.
        const nativeDefaults = findings.filter(([, summary]) => /(?:foreground|background) color: #(?:1677ff|1668dc)/i.test(summary ?? ''));
        return { failed: findings.filter(item => !nativeDefaults.includes(item)), nativeDefaults,
          reviewNodes: result.incomplete.flatMap(v => v.nodes.map(n => n.html)),
          review: result.incomplete.flatMap(v => v.nodes).length, passed: result.passes.flatMap(v => v.nodes).length };
      });
      await writeFile(info.outputPath('metrics.json'), JSON.stringify({ role, ...geometry, contrast }, null, 2));
      await page.keyboard.press('Tab');
      await expect(page.locator(':focus-visible').first()).toBeVisible();
      expect(geometry.tasks[0].visible).toBe(true);
      expect(geometry.small).toEqual([]);
      expect(contrast.failed).toEqual([]);
      if (role) {
        if (page.viewportSize()!.width >= 1024) {
          const sidebar = page.locator('.ant-layout-sider');
          const collapse = page.getByRole('button', { name: 'Thu gọn điều hướng' });
          await collapse.focus();
          await page.keyboard.press('Enter');
          await expect(sidebar).toHaveClass(/ant-layout-sider-collapsed/);
          await expect(sidebar.locator('a[aria-current=page]')).toHaveAttribute('href', '/cuu-tro');
          await page.getByRole('button', { name: 'Mở rộng điều hướng' }).click();
          await expect(sidebar).not.toHaveClass(/ant-layout-sider-collapsed/);
        } else {
          await expect(page.locator('nav.fixed a[aria-current=page]')).toHaveAttribute('href', '/cuu-tro');
        }
        const jump = page.getByRole('button', { name: /Xem danh sách/ });
        await expect(jump).toBeInViewport({ ratio: 1 });
        await jump.focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#relief-report-results')).toBeFocused();
        const first = page.locator(targets[1]).first();
        await expect(first).toBeInViewport({ ratio: 1 });
        const box = (await first.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(await page.locator('header[data-motion]').evaluate(n => n.getBoundingClientRect().bottom));
        expect(box.y + box.height).toBeLessThanOrEqual(geometry.edge);
        await page.screenshot({ path: info.outputPath('results.png') });
      }
    });
  });
}

test.describe('Narrow report filters', () => {
  test.use({ role: 'relief', viewport: { width: 360, height: 800 } });
  test('shows only applied conditions, even while editing the next search', async ({ page }) => {
    await page.goto('/cuu-tro');
    const query = page.locator('#relief-filter-search');
    const filters = page.getByRole('group', { name: 'Bộ lọc đang áp dụng' });
    await expect(page.locator('[data-report-id]').first()).toBeVisible();
    await query.fill('Đường ngập');
    await expect(filters).toHaveCount(0);
    await page.getByRole('button', {name:'Áp dụng bộ lọc'}).click();
    await expect(filters).toContainText('Đường ngập');
    await query.fill('Tìm kiếm khác');
    await expect(filters).toContainText('Đường ngập');
    await expect(filters).not.toContainText('Tìm kiếm khác');
    const scroller = page.locator('[data-motion-scroller]');
    expect(await scroller.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.locator('form').getByRole('button', {name:'Xóa bộ lọc'}).click();
    await expect(filters).toHaveCount(0);
  });
});

// Split widths across the two viewport projects; both run light and dark.
for (const role of [null, 'admin'] as const) {
  test.describe(`Responsive detail: ${role ?? 'guest'}`, () => {
    test.use({ role });
    test('breakpoints, labels, usable controls and focus', async ({ page, colorScheme }, info) => {
      test.setTimeout(90000);
      const widths = page.viewportSize()!.width < 600 ? [360, 390, 768] : [991, 992, 1023, 1024, 1440];
      const results = [];
      for (const width of widths) {
        const height = width <= 390 ? 800 : 900;
        await page.setViewportSize({ width, height });
        for (const route of role ? ['/cuu-tro'] : ['/', '/dang-nhap']) {
          await page.goto(route);
          if (route === '/dang-nhap') {
            for (const id of ['login-username', 'login-password']) {
              await expect(page.locator(`#${id}`)).toHaveCSS('height', '32px');
            }
          }
          await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme!));
          const task = route === '/' ? 'main a[href="/trang-chu"]' : 'form button[type=submit]';
          await expect(page.locator(task).first()).toBeVisible();
          if (role) {
            await expect(page.locator(width >= 992 ? 'tr[data-report-id]' : 'article[data-report-id]').first()).toBeVisible();
            await expect(page.locator(width >= 1024 ? '.ant-layout-sider' : 'nav.fixed')).toBeVisible();
          }
          await page.evaluate(async () => { await document.fonts.ready; });
          const name = `${width}-${route.slice(1) || 'landing'}`;
          const measure = await page.evaluate(selector => {
            const bar = document.querySelector('nav.fixed')?.getBoundingClientRect();
            const box = document.querySelector('[data-motion-scroller]')?.getBoundingClientRect();
            const edge = Math.min(innerHeight, box?.bottom ?? innerHeight, bar?.height ? bar.top : innerHeight);
            const target = document.querySelector(selector)!.getBoundingClientRect();
            const nodes = [...document.querySelectorAll<HTMLElement>('html,[data-motion-scroller],form,nav a,header,button,.ant-select,.ant-picker,th,td,form label')]
              .filter(el => el.clientWidth && el.checkVisibility());
            const clipped = nodes.filter(el => el.scrollWidth > el.clientWidth + 1)
              .map(el => `${el.tagName} ${el.innerText.trim().slice(0, 28)} +${el.scrollWidth-el.clientWidth}`);
            const canvas = document.createElement('canvas').getContext('2d')!;
            for (const input of document.querySelectorAll<HTMLInputElement>('form input[placeholder]:placeholder-shown')) {
              if (!input.clientWidth || !input.placeholder || input.closest('.ant-select')) continue;
              const style = getComputedStyle(input, '::placeholder');
              const field = getComputedStyle(input);
              canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
              const usable = input.clientWidth - parseFloat(field.paddingLeft) - parseFloat(field.paddingRight);
              if (canvas.measureText(input.placeholder).width > usable + 1) clipped.push(input.id);
            }
            const small = nodes.filter(el => el.matches('button:enabled,nav a,.ant-select:not(.ant-select-disabled),.ant-picker') && (el.offsetWidth < 24 || el.offsetHeight < 24))
              .map(el => `${el.tagName} ${el.innerText.trim().slice(0, 24)} ${el.offsetWidth}x${el.offsetHeight}`);
            return { edge, scroll: Math.max(0, Math.ceil(target.bottom - edge)), clipped, small };
          }, task);
          await page.screenshot({path: info.outputPath(`${name}.png`)});
          results.push({ width, height, route, ...measure });
          expect.soft(measure.clipped, name).toEqual([]);
          expect.soft(measure.small, name).toEqual([]);
          expect.soft(measure.scroll, name).toBe(0);
          if (role) {
            const preview = page.getByRole('button', {name: 'Xem nhanh #101', exact: true});
            await preview.focus();
            await preview.press('Enter');
            const dialog = page.getByRole('dialog', {name:'Báo cáo #101'});
            await expect(dialog).toBeVisible();
            await expect(dialog.getByRole('link')).toBeInViewport({ratio: 1});
            await page.screenshot({path: info.outputPath(`${name}-drawer.png`)});
            await page.keyboard.press('Escape');
            await expect(preview).toBeFocused();
          }
        }
      }
      await writeFile(info.outputPath('details.json'), JSON.stringify({colorScheme, results}, null, 2));
    });
  });
}