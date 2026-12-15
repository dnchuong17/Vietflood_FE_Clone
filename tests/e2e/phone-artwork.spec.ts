import { expect, test } from './fixtures';

test('static phone works with reduced motion and without WebGL', async ({ page }) => {
  await page.goto('/');
  const map = page.getByRole('link', { name: 'Xem bản đồ hiện trường' });
  const capture = map.locator('img');
  await expect(capture).toBeVisible();
  await expect.poll(() => capture.evaluate(img => img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [])).toEqual([1320,2868]);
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
  await expect(map.locator('[data-phone-artwork]')).toHaveCSS('opacity', '0');
  await map.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/trang-chu$/);
});

test('phone fits, reacts to pointer and scroll, and releases on motion change', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canvas = page.locator('[data-phone-artwork][data-ready] canvas');
  await expect(canvas).toBeVisible({timeout: 20000});
  const sizes = page.viewportSize()!.width < 600 ? [[320,568],[360,740],[390,844],[430,932],[667,375],[844,390],[768,1024]] : [[1024,768],[1280,720],[1440,900],[1920,1080]];
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await expect.poll(() => page.locator('[data-phone-hero]').evaluate(el => Math.abs(el.getBoundingClientRect().bottom-innerHeight))).toBeLessThan(2);
    await expect(canvas).toBeInViewport({ratio: 0.99});
    await expect(page.locator('main a[href="/trang-chu"]').first()).toBeInViewport({ratio: 1});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('[data-phone-artwork]')).toHaveCSS('opacity', '1');
    await page.screenshot({path: info.outputPath(`phone-${width}.png`)});
  }
  const rect = (await canvas.boundingBox())!;
  await page.mouse.move(rect.x+rect.width*0.8,rect.y+rect.height*0.5);
  const orbit = async (axis: number) => Number((await canvas.getAttribute('data-orbit'))?.split(',')[axis]);
  await expect.poll(() => orbit(0)).toBeGreaterThan(0.04);
  await page.evaluate(() => window.scrollBy(0,200));
  await expect.poll(() => orbit(1)).toBeGreaterThan(0.03);
  await canvas.evaluate(el => el.dispatchEvent(new Event('webglcontextlost', {cancelable:true})));
  await expect(page.locator('[data-phone-artwork]')).toHaveCSS('opacity','0');
  await page.locator('[data-phone-artwork] canvas').evaluate(el => el.dispatchEvent(new Event('webglcontextrestored')));
  await expect(canvas).toBeVisible();
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(page.locator('[data-phone-artwork] canvas')).toHaveCount(0);
});