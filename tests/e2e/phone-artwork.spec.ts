import { expect, test } from './fixtures';

test('static phone works with reduced motion and without WebGL', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('[data-phone-artwork]');
  const capture = map.locator('img').first();
  await expect(capture).toBeVisible();
  await expect.poll(() => capture.evaluate(img => img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [])).toEqual([900,1861]);
  await expect(map.locator('canvas')).toHaveCount(0);
  await page.evaluate(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {value: () => {
      document.documentElement.dataset.contextAttempted = 'yes';
      return null;
    }});
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await expect(page.locator('html')).toHaveAttribute('data-context-attempted', 'yes');
  await expect(capture).toBeVisible();
  await page.locator('main a[href="/trang-chu"]').first().focus();
  await page.keyboard.press('Enter');
  // The map needs a session, so a visitor who follows the link is asked to sign in.
  await expect(page).toHaveURL(/\/dang-nhap$/);
});

test('phone fits, cycles automatically without controls, and releases on motion change', async ({ page }, info) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canvas = page.locator('[data-phone-artwork][data-ready] canvas');
  await expect(canvas).toBeVisible({timeout: 20000});
  const phone = page.locator('[data-phone-artwork]');
  await expect(phone).not.toHaveCSS('animation-name', 'none');
  await expect.poll(() => phone.evaluate(el => el.getAnimations()[0]?.playState)).toBe('finished');
  const settled = await phone.evaluate(el => getComputedStyle(el).transform);
  expect(await phone.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).isIdentity)).toBe(true);
  const viewer = phone.locator('..');
  await expect(viewer).not.toHaveCSS('animation-name','none');
  const background = await page.locator('[data-phone-hero]').evaluate(el => getComputedStyle(el, '::before').backgroundImage);
  expect(background).toContain('water-contours.svg');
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
  await expect(phone.locator('button,a,dialog,input,[tabindex]')).toHaveCount(0);
  await expect(phone).toHaveCSS('pointer-events','none');
  const river = await page.locator('[data-phone-hero]').evaluate(el => getComputedStyle(el, '::after').backgroundImage);
  expect(river).toContain('river-edge.svg');
  const box = (await phone.boundingBox())!;
  const hover = () => page.mouse.move(box.x + box.width * .9, box.y + box.height * .2);
  await hover();
  await expect(viewer).toHaveAttribute('data-tilted', '');
  await expect(viewer).not.toHaveCSS('transform', 'none');
  await expect.poll(() => viewer.evaluate(el => getComputedStyle(el.querySelector('[data-phone-artwork]')!, '::after').opacity)).toBe('1');
  await page.screenshot({path:info.outputPath('hover.png')});
  await page.mouse.move(box.x - 12, box.y + box.height / 2);
  await expect(viewer).not.toHaveAttribute('data-tilted', '');
  await hover();
  await expect(viewer).toHaveAttribute('data-tilted', '');
  await page.mouse.move(1, 1);
  await expect(viewer).toHaveCSS('transform', 'none');
  const initial = await phone.getAttribute('data-ready');
  await expect(phone).not.toHaveAttribute('data-ready',initial!);
  await expect(phone).toHaveCSS('transform', settled);
  await expect(canvas).toBeVisible();
  await page.screenshot({path:info.outputPath('next-slide.png')});
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(phone.locator('canvas')).toHaveCount(0);
  await expect(phone).toHaveCSS('animation-name','none');
  await expect(viewer).toHaveCSS('animation-name','none');
  await hover();
  await expect(viewer).toHaveCSS('transform','none');
  await expect(viewer).not.toHaveAttribute('data-tilted','');
  await expect(phone.locator('img')).toHaveCSS('opacity','1');
});
