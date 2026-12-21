import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Page, Locator, TestInfo } from '@playwright/test';
import { test, expect, APP, allIds, apply, reset, expectIds } from './fixtures';
import { openTracking } from './tracking-fixture';
import { textLayout } from './text-layout';

const phase = process.env.NATIVE_UI_PHASE ?? 'after';
const root = process.env.NATIVE_UI_OUTPUT ?? path.resolve('docs/qa/evidence/native-ant-finish');
const widths = (info: TestInfo) => info.project.name.startsWith('mobile') ? [320, 390] : [768, 1024, 1440];
async function ready(page: Page) { await page.waitForLoadState('networkidle'); await page.evaluate(()=>document.fonts.ready); }
async function box(control: Locator) {
  return control.evaluate(el => {
    const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
    return {height:rect.height,width:rect.width,font:css.fontSize,radius:css.borderTopLeftRadius,display:css.display,lineHeight:css.lineHeight,padding:css.padding,minHeight:css.minHeight,children:Array.from(el.children).map(child=>({tag:child.tagName,className:child.className,height:child.getBoundingClientRect().height,display:getComputedStyle(child).display,lineHeight:getComputedStyle(child).lineHeight})),className:el.className};
  });
}
async function capture(page: Page, info: TestInfo, kind: string, width: number, region: Locator, controls: Record<string, Awaited<ReturnType<typeof box>>>) {
  await region.scrollIntoViewIfNeeded();
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const layout=await textLayout(page);
  expect(layout.collisions, 'No independent text overlap').toEqual([]);
  expect(layout.controlClips, 'Action text stays inside buttons').toEqual([]);
  const directory=path.join(root,phase,info.project.name);
  await mkdir(directory,{recursive:true});
  const prefix=`${kind}-${width}`;
  await page.screenshot({path:path.join(directory,`${prefix}-viewport.png`),animations:'disabled'});
  await region.screenshot({path:path.join(directory,`${prefix}-control.png`),animations:'disabled'});
  await writeFile(path.join(directory,`${prefix}.json`),JSON.stringify({kind,width,phase,project:info.project.name,url:page.url(),controls,layout,images:[`${prefix}-viewport.png`,`${prefix}-control.png`],evidence:'Synthetic localhost fixture; no live backend, Windy data or real device GPS.'},null,2));
  if (phase !== 'before') for (const [name,control] of Object.entries(controls)) {
    expect(Math.abs(control.height-32),`${kind} ${name}: native medium height`).toBeLessThanOrEqual(1);
  }
}

test.describe('native map controls',()=>{
  test.use({role:'citizen'});
  test('native sizing and real overlay callbacks',async({context},info)=>{
    test.setTimeout(90_000);
    for(const width of widths(info)) {
      const page=await context.newPage();await page.setViewportSize({width,height:1000});
      await page.route('https://embed.windy.com/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="vi"><meta charset="utf-8"><body style="background:#d9e8e9;color:#163e52;font:16px system-ui"><p>BẢN ĐỒ FIXTURE NGOẠI TUYẾN — chỉ kiểm tra bố cục và URL, không phải dữ liệu thời tiết.</p></body></html>'}));
      try {
        await page.goto(APP+'/trang-chu');await ready(page);
        const buttons=page.locator('.ant-radio-button-wrapper');await expect(buttons).toHaveCount(6);
        const controls:Record<string,Awaited<ReturnType<typeof box>>>={};
        for(let i=0;i<6;i++) controls[`overlay-${i}`]=await box(buttons.nth(i));
        await capture(page,info,'map',width,page.getByRole('complementary',{name:'Điều khiển bản đồ'}),controls);
        await page.getByRole('radio',{name:'Gió',exact:true}).check();
        await expect(page.getByRole('radio',{name:'Gió',exact:true})).toBeChecked();
        await expect(page.getByTitle('Bản đồ tương tác Windy')).toHaveAttribute('src',/overlay=wind/);
        const statistics=page.getByRole('switch',{name:'Bảng số liệu thời tiết'});
        const checked=await statistics.getAttribute('aria-checked');await statistics.click();
        await expect(statistics).toHaveAttribute('aria-checked',checked==='true'?'false':'true');
        await expect(page.getByTitle('Bản đồ tương tác Windy')).toHaveAttribute('src',checked==='true'?/menu=false/:/menu=true/);
      } finally {await page.close();}
    }
  });
});

test.describe('native relief filters',()=>{
  test.use({role:'admin'});
  test('native field shells preserve apply and reset',async({context},info)=>{
    test.setTimeout(90_000);
    for(const width of widths(info)) {
      const page=await context.newPage();await page.setViewportSize({width,height:1000});
      try {
        await page.goto(APP+'/cuu-tro');await ready(page);await expectIds(page,allIds);
        const form=page.getByRole('form',{name:'Bộ lọc báo cáo'});
        const controls:Record<string,Awaited<ReturnType<typeof box>>>={};
        for(const [name,control] of [
          ['query',page.locator('#relief-filter-search')],['province',page.locator('#relief-filter-province')],['ward',page.locator('#relief-filter-ward')],
          ['from',page.locator('.ant-picker').filter({has:page.locator('#relief-filter-from')})],['to',page.locator('.ant-picker').filter({has:page.locator('#relief-filter-to')})],
          ['status',form.locator('[data-slot="select-trigger"]')],['apply',page.getByRole('button',{name:'Áp dụng bộ lọc',exact:true})],
        ] as const) controls[name]=await box(control);
        await capture(page,info,'relief',width,form,controls);
        await page.locator('#relief-filter-search').fill('SYNTHETIC báo cáo 105');await apply(page);await expectIds(page,[105]);
        await reset(page);await expectIds(page,allIds);await expect(page.locator('#relief-filter-search')).toHaveValue('');
      } finally {await page.close();}
    }
  });
});

test.describe('native tracking verification',()=>{
  test.use({role:'relief'});
  test('native Input preserves validation, leading zero and keyboard reset',async({context},info)=>{
    test.setTimeout(90_000);
    for(const width of widths(info)) {
      const page=await context.newPage();await page.setViewportSize({width,height:1000});
      try {
        const peer=await openTracking(page,'relief');
        await page.getByRole('button',{name:'Gửi yêu cầu cho báo cáo #12',exact:true}).click();
        await expect.poll(()=>peer.frames.at(-1)).toEqual(['tracking-request',{reportId:12}]);
        peer.session('pending');await expect(page.getByText('Đang chờ người dân đồng ý.',{exact:true})).toBeVisible();
        peer.session('code');
        const input=page.getByLabel('Mã xác minh');await expect(input).toBeVisible();await ready(page);
        await capture(page,info,'tracking',width,page.locator('.ant-card').first(),{code:await box(input),verify:await box(page.getByRole('button',{name:'Xác minh',exact:true}))});
        if(phase!=='before') await expect(input).toHaveClass(/ant-input/);
        await expect(input).toHaveAttribute('pattern','[0-9]{6}');await expect(input).toHaveAttribute('maxlength','6');
        await input.evaluate(el=>el.addEventListener('invalid',()=>{document.body.dataset.invalidCode='yes';}));
        await input.fill('12345');await input.press('Enter');await expect(page.locator('body')).toHaveAttribute('data-invalid-code','yes');
        expect(peer.frames.filter(([event])=>event==='tracking-verify')).toEqual([]);
        await input.fill('012345');await input.press('Enter');
        await expect.poll(()=>peer.frames.at(-1)).toEqual(['tracking-verify',{id:'a',code:'012345'}]);
        await expect(input).toHaveValue('');await expect(input).toBeFocused();
        expect(peer.frames.some(([event])=>event==='send-location')).toBe(false);
        await expect(page.locator('body')).not.toHaveAttribute('data-watched');
      } finally {await page.close();}
    }
  });
});