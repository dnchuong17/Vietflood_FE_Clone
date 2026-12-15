import { expect, test } from './fixtures';

test('static phone works with reduced motion and without WebGL', async ({ page }) => {
  await page.goto('/');
  const map = page.getByRole('group', { name: 'Điện thoại VietFlood' });
  const capture = map.locator('img').first();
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
  await map.getByRole('button',{name:'Dùng thử',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(map.locator('[data-phone-artwork]')).toHaveCSS('opacity', '0');
  await page.locator('main a[href="/trang-chu"]').first().focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/trang-chu$/);
});

test('phone fits, rotates independently of the interactive demo, and releases on motion change', async ({ page }, info) => {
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
  const viewer=page.getByRole('group',{name:'Điện thoại VietFlood'});
  const stage=viewer.locator('[data-side]');
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+Math.min(320,rect.width*.62),y,{steps:10});
  await page.mouse.up();
  await expect(stage).toHaveAttribute('data-side','back');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('rear.png')});
  await viewer.getByRole('button',{name:'Mặt trước'}).click();
  const start = viewer.getByRole('button',{name:'Bắt đầu dùng thử'});
  await start.click();
  const dialog=page.getByRole('dialog');
  const inside = await dialog.isVisible() ? dialog : stage;
  await inside.getByRole('button',{name:'Xem báo cáo mẫu ›'}).click();
  await expect(inside.getByText('Chờ xác minh')).toBeVisible();
  await page.screenshot({path:info.outputPath('report.png')});
  await inside.getByRole('button',{name:'‹ Quay lại'}).click();
  await expect(inside.getByText('Bản đồ ngập')).toBeVisible();
  if (await dialog.isVisible()) await page.keyboard.press('Escape');
  const reset = viewer.getByRole('button',{name:'Đặt lại'});
  await reset.focus();
  for(let i=0;i<6;i++) await reset.press('ArrowRight');
  await expect(stage).toHaveAttribute('data-side','back');
  await reset.press('Enter');
  await expect(stage).toHaveAttribute('data-side','front');
  await expect(viewer.getByRole('button',{name:'Bắt đầu dùng thử'})).toBeVisible();
  await canvas.evaluate(el => el.dispatchEvent(new Event('webglcontextlost', {cancelable:true})));
  await expect(page.locator('[data-phone-artwork]')).toHaveCSS('opacity','0');
  await page.locator('[data-phone-artwork] canvas').evaluate(el => el.dispatchEvent(new Event('webglcontextrestored')));
  await expect(canvas).toBeVisible();
  await page.emulateMedia({reducedMotion: 'reduce'});
  await expect(page.locator('[data-phone-artwork] canvas')).toHaveCount(0);
});
test.describe('touch demo',()=>{
  test.use({hasTouch:true,viewport:{width:390,height:844}});
  test('taps stay inside the preview', async ({page})=>{
    await page.goto('/');
    await page.getByRole('button',{name:'Bắt đầu dùng thử'}).tap();
    const dialog=page.getByRole('dialog');
    await dialog.getByRole('button',{name:'Mở điểm ngập'}).tap();
    await expect(dialog.getByText('Đường ven sông')).toBeVisible();
    await dialog.getByRole('button',{name:'Đóng ×'}).tap();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });
});