import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { test, expect, incidentId } from './ui-visual-fixtures';
import type { Role } from './fixtures';

export const screens: { id: string; route: string; role: Role | null }[] = [
  { id: 'landing', route: '/', role: null },
  { id: 'login', route: '/dang-nhap', role: null },
  { id: 'register', route: '/dang-ky', role: null },
  { id: 'map', route: '/trang-chu', role: 'citizen' },
  { id: 'overview-admin', route: '/tong-quan', role: 'admin' },
  { id: 'overview-relief', route: '/tong-quan', role: 'relief' },
  { id: 'reports-citizen', route: '/bao-cao', role: 'citizen' },
  { id: 'reports-admin', route: '/bao-cao', role: 'admin' },
  { id: 'reports-relief', route: '/bao-cao', role: 'relief' },
  { id: 'report-detail', route: '/bao-cao/101', role: 'citizen' },
  { id: 'profile-citizen', route: '/ho-so', role: 'citizen' },
  { id: 'profile-admin', route: '/ho-so', role: 'admin' },
  { id: 'tracking-citizen', route: '/theo-doi', role: 'citizen' },
  { id: 'tracking-relief', route: '/theo-doi', role: 'relief' },
  { id: 'incident-relief', route: `/su-co/${incidentId}`, role: 'relief' },
  { id: 'incident-admin', route: `/su-co/${incidentId}`, role: 'admin' },
  { id: 'help', route: '/huong-dan', role: 'citizen' },
  { id: 'users-admin', route: '/nguoi-dung', role: 'admin' },
  { id: 'users-relief', route: '/nguoi-dung', role: 'relief' },
  { id: 'assignments-admin', route: '/phan-cong', role: 'admin' },
  { id: 'assignments-relief', route: '/phan-cong', role: 'relief' },
  { id: 'chat-citizen', route: '/chat', role: 'citizen' },
  { id: 'chat-admin', route: '/chat', role: 'admin' },
  { id: 'relief-admin', route: '/cuu-tro', role: 'admin' },
  { id: 'relief-relief', route: '/cuu-tro', role: 'relief' },
  { id: 'source', route: '/tro-ly/nguon/audit-guide/1', role: 'citizen' },
];
const root = process.env.UI_AUDIT_OUTPUT ?? path.resolve('docs/qa/evidence/ui-visual-audit');

async function ready(page: Page) {
  await page.locator('main').first().waitFor();
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => { await document.fonts.ready; });
}

async function record(page: Page, info: TestInfo, id: string, route: string, state = 'default') {
  const directory = path.join(root, info.project.name);
  await mkdir(directory, { recursive: true });
  const prefix = `${id}--${state}`;
  const images: { file: string; state: string; scrollTop?: number }[] = [];
  async function shot(suffix: string, options: { fullPage?: boolean } = {}, scrollTop?: number) {
    const file = `${prefix}--${suffix}.png`;
    await page.screenshot({ path: path.join(directory, file), animations: 'disabled', ...options });
    images.push({ file, state: suffix, scrollTop });
  }
  if (['login', 'register'].includes(id) && state === 'default') {
    await expect(page.locator('[data-auth-motion="frame"] .ant-card-head')).toHaveCount(1);
    await expect(page.getByRole('link', { name: /Bản đồ & báo cáo/ })).not.toHaveCSS('color', 'rgb(255, 255, 255)');
  }
  if (id.startsWith('chat-') && state === 'default') {
    const prompts = page.locator('[data-testid="chat-prompt-create-report"]').locator('..').getByRole('button');
    await expect(prompts).toHaveCount(3);
    for (const prompt of await prompts.all()) {
      expect(await prompt.evaluate(el => {
        const root = el.getBoundingClientRect();
        return Array.from(el.querySelectorAll('span')).every(child => child.getBoundingClientRect().bottom <= root.bottom + 1);
      }), 'Starter prompt content stays inside its button').toBe(true);
    }
  }
  const metrics = await page.evaluate(() => {
    const visible = (el: HTMLElement) => el.checkVisibility() && !!el.getBoundingClientRect().height;
    const names = (el: HTMLElement) => (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 90);
    const header = document.querySelector('header')?.getBoundingClientRect();
    const main = document.querySelector('main')?.getBoundingClientRect();
    const selectors = '.ant-card-head-title,.ant-card,.ant-card-head,.ant-card-body,.workspace-header,.workspace-section,.workspace-toolbar,.ant-btn,.ant-input,.ant-select,nav a';
    const boxes = Array.from(document.querySelectorAll<HTMLElement>(selectors)).filter(visible);
    const clipped = boxes.filter(el => el.scrollWidth > el.clientWidth + 2 && !el.closest('.ant-table-content,.ant-table-body')).map(el => ({ name: names(el), className: el.className, overflow: el.scrollWidth - el.clientWidth }));
    const backgrounds = [document.body, document.querySelector('main'), ...document.querySelectorAll('.ant-card')].filter((el): el is HTMLElement => el instanceof HTMLElement).map(el => ({ tag: el.tagName, className: el.className, background: getComputedStyle(el).backgroundColor, padding: getComputedStyle(el).padding }));
    const topHeading = document.querySelector('main h1')?.getBoundingClientRect();
    return {
      viewport: { width: innerWidth, height: innerHeight }, documentOverflow: document.documentElement.scrollWidth - innerWidth,
      header: header ? { top: header.top, height: header.height, bottom: header.bottom } : null,
      main: main ? { top: main.top, left: main.left, width: main.width } : null,
      navLabelSpread: (() => {
        const tops = Array.from(document.querySelectorAll('nav[aria-label="Thanh tab di động"] a > span')).map(el => el.getBoundingClientRect().top).filter(top => top > 0);
        return tops.length ? Math.max(...tops) - Math.min(...tops) : 0;
      })(),
      headingTop: topHeading?.top, clipped, backgrounds,
      verticalOverflow: boxes.filter(el => el.matches('.ant-btn') && el.scrollHeight > el.clientHeight + 2).map(el => ({ name: names(el), overflow: el.scrollHeight - el.clientHeight })),
      oversizedIcons: Array.from(document.querySelectorAll<SVGElement>('.ant-tag svg,.ant-tabs-tab svg')).filter(el => el.getBoundingClientRect().width > 24 || el.getBoundingClientRect().height > 24).map(el => el.outerHTML.slice(0,100)),
      cardSections: Array.from(document.querySelectorAll('.ant-card')).map(el => ({ headers: el.querySelectorAll('.ant-card-head').length, body: el.querySelector('.ant-card-body')?.getBoundingClientRect().top })),
      controls: boxes.filter(el => el.matches('.ant-btn,.ant-input,.ant-select')).map(el => ({ name: names(el), width: el.getBoundingClientRect().width, height: el.getBoundingClientRect().height })),
    };
  });
  await shot('viewport');
  if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 2)) await shot('full-page', { fullPage: true });
  const scroller = page.locator('[data-motion-scroller]').first();
  if (await scroller.count()) {
    const dimensions = await scroller.evaluate(el => ({ height: el.clientHeight, total: el.scrollHeight }));
    const count = Math.ceil(dimensions.total / (dimensions.height * .8));
    for (let i = 1; i < Math.min(count, 10); i++) {
      const scrollTop = await scroller.evaluate((el, top) => { el.scrollTop = top; return el.scrollTop; }, i * dimensions.height * .8);
      await shot(`scroll-${i}`, {}, scrollTop);
    }
    await scroller.evaluate(el => { el.scrollTop = 0; });
  }
  const manifest = { id, route, project: info.project.name, state, url: page.url(), title: await page.title(), metrics, images, evidence: 'Synthetic localhost browser rendering. External map data and backend behavior are not verified.' };
  await writeFile(path.join(directory, `${prefix}.json`), JSON.stringify(manifest, null, 2));
  if (id === 'source' && metrics.header && metrics.headingTop) {
    expect(metrics.headingTop - metrics.header.bottom, 'Source page must not double-count the header offset').toBeLessThanOrEqual(48);
  }
  expect.soft(metrics.clipped, `${id} content must not be horizontally clipped`).toEqual([]);
  expect.soft(metrics.verticalOverflow, `${id} button labels must fit their rows`).toEqual([]);
  expect.soft(metrics.navLabelSpread, `${id} mobile navigation labels align`).toBeLessThanOrEqual(1);
  expect.soft(metrics.oversizedIcons, `${id} badge and tab icons must be bounded`).toEqual([]);
  if ((id.startsWith('users-') || id.startsWith('overview-')) && metrics.viewport.width >= 1024) {
    const toolbar = page.locator('.workspace-toolbar').filter({ has: page.locator('#user-search') });
    const search = await page.locator('#user-search').boundingBox();
    const refresh = await toolbar.getByRole('button', { name: 'Làm mới', exact: true }).boundingBox();
    expect(Math.abs(search!.y - refresh!.y), 'User filter controls align in one row').toBeLessThanOrEqual(1);
  }
  expect.soft(metrics.documentOverflow, `${id} document horizontal overflow`).toBeLessThanOrEqual(2);
  expect(new URL(page.url()).pathname).toBe(route);
}

for (const screen of screens) {
  test.describe(screen.id, () => {
    test.use({ role: screen.role });
    test('screens and scroll regions', async ({ page }, info) => {
      test.setTimeout(60_000);
      await page.goto(screen.route);
      await ready(page);
      await record(page, info, screen.id, screen.route);
    });
  });
}

for (const mode of ['empty', 'error', 'loading'] as const) {
  test.describe(`report state ${mode}`, () => {
    test.use({ role: 'admin' });
    test('state screenshot', async ({ page, audit }, info) => {
      audit.mode = mode;
      await page.goto('/cuu-tro');
      if (mode !== 'loading') await ready(page);
      else await expect(page.getByText(/Đang tải/).first()).toBeVisible();
      await record(page, info, 'relief-admin', '/cuu-tro', mode);
      audit.release();
    });
  });
}

for (const route of ['/dang-nhap', '/dang-ky']) {
  test(`validation ${route}`, async ({ page }, info) => {
    await page.goto(route);
    await ready(page);
    await page.locator('button[type=submit]').click();
    await record(page, info, route.slice(1), route, 'validation');
  });
}

test.describe('overlays and long content', () => {
  test.use({ role: 'admin' });
  test('report drawer', async ({ page }, info) => {
    await page.goto('/cuu-tro');
    await ready(page);
    await page.getByRole('button', { name: /^Xem nhanh #/ }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await record(page, info, 'relief-admin', '/cuu-tro', 'drawer');
  });
  test('date popup', async ({ page }, info) => {
    await page.goto('/cuu-tro');
    await ready(page);
    await page.locator('.ant-picker input').first().click();
    await expect(page.locator('.ant-picker-dropdown:visible')).toBeVisible();
    await record(page, info, 'relief-admin', '/cuu-tro', 'date-popup');
  });
  test('chat with sourced answer', async ({ page }, info) => {
    await page.goto('/chat');
    await ready(page);
    await page.locator('[data-testid=chat-history-toggle]:visible').count().then(async count => {
      if (count) await page.locator('[data-testid=chat-history-toggle]:visible').click();
    });
    await page.getByRole('button', { name: /SYNTHETIC — Chuẩn bị trước mùa mưa lũ/ }).first().click();
    await expect(page.getByText('Tôi cần chuẩn bị gì trước mùa mưa lũ?', { exact: true })).toBeVisible();
    await record(page, info, 'chat-admin', '/chat', 'conversation');
  });
});
const narrowChecks = new Set(['login', 'register', 'users-admin', 'overview-admin', 'profile-citizen', 'tracking-citizen', 'tracking-relief', 'incident-relief', 'relief-admin', 'chat-citizen']);
for (const screen of screens.filter(screen => narrowChecks.has(screen.id))) {
  test.describe(`edge ${screen.id}`, () => {
    test.use({ role: screen.role });
    test('320px and tablet', async ({ page }, info) => {
      const width = info.project.name.startsWith('mobile') ? 320 : 768;
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(screen.route);
      await ready(page);
      await record(page, info, screen.id, screen.route, `width-${width}`);
    });
  });
}
