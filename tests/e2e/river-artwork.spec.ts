import { expect, test } from './fixtures';

test('static river map works with reduced motion and without WebGL', async ({ page }) => {
  await page.goto('/');
  const map = page.getByRole('link', { name: 'Xem bản đồ hiện trường' });
  await expect(map.locator('svg').first()).toBeVisible();
  await expect(map.locator('canvas')).toHaveCount(0);
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {value: () => {
      document.documentElement.dataset.contextAttempted = 'yes';
      return null;
    }});
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-context-attempted', 'yes');
  await expect(map).toHaveAttribute('href', '/trang-chu');
  await expect(map.locator('[data-river-artwork]')).toHaveCSS('opacity', '0');
  await map.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/trang-chu$/);
});

test('river town fits, reacts to pointer and scroll, and releases on motion change', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canvas = page.locator('[data-river-artwork][data-ready] canvas');
  await expect(canvas).toBeVisible({timeout: 20000});
  const sizes = page.viewportSize()!.width < 600 ? [[320,568],[360,740],[390,844],[430,932],[667,375],[844,390],[768,1024]] : [[1024,768],[1280,720],[1440,900],[1920,1080]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await expect.poll(() => page.locator('[data-river-hero]').evaluate(el => Math.abs(el.getBoundingClientRect().bottom-innerHeight))).toBeLessThan(2);
    await expect(canvas).toBeInViewport({ratio: 0.99});
    await expect(page.locator('main a[href="/trang-chu"]').first()).toBeInViewport({ratio: 1});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({path: info.outputPath(`river-${width}.png`)});
  }
  const rect = (await canvas.boundingBox())!;
  await page.mouse.move(rect.x+rect.width*0.8,rect.y+rect.height*0.5);
  const orbit = async (axis: number) => Number((await canvas.getAttribute('data-orbit'))?.split(',')[axis]);
  await expect.poll(() => orbit(0)).toBeGreaterThan(0.04);
  await page.evaluate(() => window.scrollBy(0,200));
  await expect.poll(() => orbit(1)).toBeGreaterThan(0.03);
  await canvas.evaluate(el => el.dispatchEvent(new Event('webglcontextlost', {cancelable:true})));
  await expect(page.locator('[data-river-artwork]')).toHaveCSS('opacity','0');
  await page.locator('[data-river-artwork] canvas').evaluate(el => el.dispatchEvent(new Event('webglcontextrestored')));
  await expect(canvas).toBeVisible();
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(page.locator('[data-river-artwork] canvas')).toHaveCount(0);
});