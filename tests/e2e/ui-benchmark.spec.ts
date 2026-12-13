import { test, expect } from './fixtures';
type AxeStatic = typeof import('axe-core');
import { writeFile } from 'node:fs/promises';

for (const role of [null, 'relief', 'admin'] as const) {
  test.describe(`UI benchmark: ${role ?? 'public'}`, () => {
    test.use({ role });
    test('task visibility, control geometry and text contrast', async ({ page, colorScheme }, info) => {
      await page.goto(role ? '/cuu-tro' : '/');
      await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme!));
      const targets = role ? ['form button[type=submit]', 'article[data-report-id] h3'] : ['main a[href="/trang-chu"]'];
      for (const selector of targets) await expect(page.locator(selector).first()).toBeVisible();
      await page.evaluate(async () => { await document.fonts.ready; });
      await expect(page.locator('.ant-btn').first()).toBeAttached();
      if (role) await expect(page.locator('form .ant-select')).toBeVisible();
      await page.screenshot({ path: info.outputPath('initial.png') });
      const geometry = await page.evaluate(selectors => {
        const bottom = document.querySelector('nav.fixed')?.getBoundingClientRect();
        const edge = bottom?.height ? bottom.top : innerHeight;
        const tasks = selectors.map(selector => {
          const node = document.querySelector<HTMLElement>(selector)!;
          const r = node.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return { selector, visible: r.bottom <= edge && r.top >= 0 && node.contains(hit),
            scroll: Math.max(0, Math.ceil(r.bottom - edge)) };
        });
        const controls = [...document.querySelectorAll<HTMLElement>('a[href],button,input:not([type=hidden]),select,textarea')]
          .filter(n => n.checkVisibility() && !n.matches('.skip-link,:disabled,[tabindex="-1"]'))
          .map(n => {
            const { width, height } = n.getBoundingClientRect();
            return { label: (n.getAttribute('aria-label') || n.innerText || n.id).trim().slice(0, 40), width, height };
          });
        return { tasks, edge, total: controls.length, small: controls.filter(c => c.width < 44 || c.height < 44) };
      }, targets);
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
      const contrast = await page.evaluate(async () => {
        const axe = (window as Window & { axe?: AxeStatic }).axe!;
        const result = await axe.run(document, { runOnly: ['color-contrast'] });
        return { failed: result.violations.flatMap(v => v.nodes.map(n => [n.html, n.failureSummary])),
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