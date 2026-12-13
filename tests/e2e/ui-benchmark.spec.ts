import { test, expect } from './fixtures';
type AxeStatic = typeof import('axe-core');
import { writeFile } from 'node:fs/promises';

for (const role of [null, 'relief', 'admin'] as const) {
  test.describe(`UI benchmark: ${role ?? 'public'}`, () => {
    test.use({ role });
    test('task visibility, control geometry and text contrast', async ({ page, colorScheme }, info) => {
      await page.goto(role ? '/cuu-tro' : '/');
      await expect(page.locator('html')).toHaveClass(new RegExp(colorScheme!));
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
