import { expect, test, token } from './fixtures';
import { openTracking } from './tracking-fixture';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { textLayout } from './text-layout';

test.describe('citizen', () => {
  test.use({ role: 'citizen' });
  for (const decision of ['direct', 'code', 'reject'] as const) {
    test(`GPS consent: ${decision}`, async ({ page }) => {
      const { frames, session, send } = await openTracking(page, 'citizen');
      session('pending');
      await expect(page.getByText('Người cứu hộ: An')).toBeVisible();
      await expect(page.getByText(/Báo cáo #12/)).toBeVisible();
      const name = { direct: 'Chia sẻ ngay', code: 'Xác minh bằng mã', reject: 'Từ chối' }[decision];
      await page.getByRole('button', { name, exact: true }).click();
      await expect.poll(() => frames).toEqual([['tracking-respond', { id: 'a', decision }]]);
      if (decision === 'reject') {
        send('tracking-ended', { id: 'a', reason: 'rejected' });
        await expect(page.getByText('Yêu cầu đã bị từ chối.')).toBeVisible();
        await expect(page.locator('body')).not.toHaveAttribute('data-watched');
        return;
      }
      if (decision === 'code') {
        session('code', '012345');
        await expect(page.getByText('012345')).toBeVisible();
      }
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
      session('active');
      await expect.poll(() => frames.at(-1)).toEqual(['send-location', { id: 'a', latitude: 10, longitude: 106, accuracy: 4 }]);
      await expect(page.getByText('012345')).toHaveCount(0);
      if (decision === 'direct') {
        const renewed = token('citizen', 800);
        await page.evaluate(value => {
          localStorage.setItem('vietflood_access_token', value);
          window.dispatchEvent(new Event('vietflood-auth-change'));
        }, renewed);
        send('tracking-refresh');
        await expect.poll(() => frames.at(-1)).toEqual(['tracking-auth', { token: renewed }]);
        await expect(page.locator('body')).toHaveAttribute('data-watched', 'yes');
      }
      await page.getByRole('button', { name: 'Dừng chia sẻ' }).click();
      await expect.poll(() => frames.at(-1)).toEqual(['tracking-stop', { id: 'a' }]);
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
    });
  }
  test('permission denial stops the session', async ({ page }) => {
    const { frames, session } = await openTracking(page, 'citizen');
    await page.evaluate(() => { document.body.dataset.deny = 'yes'; });
    session('pending');
    await page.getByRole('button', { name: 'Chia sẻ ngay' }).click();
    session('active');
    await expect(page.getByText(/từ chối quyền GPS/)).toBeVisible();
    await expect.poll(() => frames.at(-1)).toEqual(['tracking-stop', { id: 'a' }]);
    expect(frames.some(([event]) => event === 'send-location')).toBe(false);
  });
});

test.describe('relief', () => {
  test.use({ role: 'relief' });
  test('verify a private code, accept only the active point, erase on revocation', async ({ page }) => {
    const { frames, session, send, disconnect, count } = await openTracking(page, 'relief');
    await page.getByRole('button', { name: /Gửi yêu cầu cho báo cáo #12/ }).click();
    await expect.poll(() => frames).toEqual([['tracking-list'], ['tracking-request', { reportId: 12 }]]);
    session('pending');
    await expect(page.getByText('Đang chờ người dân đồng ý.')).toBeVisible();
    const point = { id: 'a', latitude: 10, longitude: 106, timestamp: Date.now() };
    send('receive-location', point);
    session('code');
    for (const code of ['111111', '012345']) {
      await page.getByLabel('Mã xác minh').fill(code);
      await page.getByRole('button', { name: 'Xác minh', exact: true }).click();
      await expect.poll(() => frames.at(-1)).toEqual(['tracking-verify', { id: 'a', code }]);
      await expect(page.getByLabel('Mã xác minh')).toHaveValue('');
      if (code === '111111') {
        send('tracking-error', { reason: 'invalid-code' });
        await expect(page.getByText(/Mã không đúng/)).toBeVisible();
      }
    }
    session('active');
    send('receive-location', { ...point, id: 'b' });
    await expect(page.getByText('Đang chờ vị trí GPS.')).toBeVisible();
    send('receive-location', point);
    await expect(page.getByText(/Người cần hỗ trợ: 10.000000, 106.000000/)).toBeVisible();
    send('tracking-ended', { id: 'a', reason: 'revoked' });
    send('receive-location', point);
    await expect(page.getByText(/đã bị thu hồi/)).toBeVisible();
    await expect(page.getByText(/10.000000/)).toHaveCount(0);
    await disconnect();
    await expect(page.getByRole('button', { name: 'Kết nối lại' })).toBeVisible();
    // The tab reconnects by itself and reloads the eligible list.
    await expect.poll(count).toBe(2);
    await expect(page.getByText('Đã kết nối', { exact: true })).toBeVisible();
  });
});

test.describe('admin', () => {
  test.use({ role: 'admin' });
  test('redirects without a tracking socket', async ({ page }) => {
    const { count } = await openTracking(page, 'admin');
    await expect(page).toHaveURL(/\/cuu-tro$/);
    expect(count()).toBe(0);
  });
});
for (const role of ['citizen','relief'] as const) {
  test.describe(`location discovery ${role}`,()=>{
    test.use({role});
    test('visible entry and request/approve guidance',async({page},info)=>{
      const peer=await openTracking(page,role);
      const label=role==='citizen'?'Chia sẻ vị trí':'Yêu cầu vị trí';
      const links=page.locator('nav a[href="/theo-doi"]:visible');
      await expect(links.first()).toContainText(label);
      await expect(page.getByTestId('tracking-guide')).toBeVisible();
      await expect(page.getByTestId('tracking-guide')).toContainText('GPS chưa bật chỉ vì mở trang');
      await expect(page.getByRole('button',{name:'Chia sẻ ngay',exact:true})).toHaveCount(0);
      await expect(page.getByRole('button',{name:'Xác minh bằng mã',exact:true})).toHaveCount(0);
      const root=process.env.LOCATION_DISCOVERY_EVIDENCE ?? path.resolve('docs/qa/evidence/location-discovery');
      const dir=path.join(root,info.project.name);await mkdir(dir,{recursive:true});
      await page.screenshot({path:path.join(dir,`${role}-ready.png`),animations:'disabled'});
      if(role==='relief') {
        await page.getByRole('button',{name:'Gửi yêu cầu cho báo cáo #12',exact:true}).click();
        await expect.poll(()=>peer.frames.at(-1)).toEqual(['tracking-request',{reportId:12}]);
      }
      peer.session('pending');
      await expect(page.getByText('Người cứu hộ: An',{exact:true})).toBeVisible();
      if(role==='citizen') {
        for(const name of ['Chia sẻ ngay','Xác minh bằng mã','Từ chối']) await expect(page.getByRole('button',{name,exact:true})).toBeVisible();
        await page.getByRole('button',{name:'Chia sẻ ngay',exact:true}).scrollIntoViewIfNeeded();
      } else await expect(page.getByText('Đang chờ người dân đồng ý.',{exact:true})).toBeVisible();
      expect((await textLayout(page)).collisions).toEqual([]);
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
      expect(peer.frames.some(([event])=>event==='send-location')).toBe(false);
      await page.screenshot({path:path.join(dir,`${role}-pending.png`),animations:'disabled'});
    });
    test('instructions survive loss of connection',async({page})=>{
      const peer=await openTracking(page,role);await peer.disconnect();
      await expect(page.getByText('Mất kết nối',{exact:true})).toBeVisible();
      await expect(page.getByText(/hiện chưa thể gửi hoặc nhận yêu cầu/)).toBeVisible();
      await expect(page.getByTestId('tracking-guide')).toBeVisible();
      await expect(page.getByRole('button',{name:'Kết nối lại',exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:'Chia sẻ ngay',exact:true})).toHaveCount(0);
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
    });
    test('connecting is explained before actions appear',async({page})=>{
      await openTracking(page,role,{ready:false});
      await expect(page.getByText('Đang kết nối…',{exact:true})).toBeVisible();
      await expect(page.getByTestId('tracking-guide')).toBeVisible();
      await expect(page.getByRole('button',{name:'Gửi yêu cầu cho báo cáo #12',exact:true})).toHaveCount(0);
      await expect(page.locator('body')).not.toHaveAttribute('data-watched');
    });
  });
}
test.describe('location discovery eligibility',()=>{
  test.use({role:'relief'});
  test('empty eligible list is not described as a connection failure',async({page})=>{
    await openTracking(page,'relief',{reportIds:[]});
    await expect(page.getByText('Đã kết nối',{exact:true})).toBeVisible();
    await expect(page.getByText('Chưa có báo cáo được phân công.',{exact:true})).toBeVisible();
    await expect(page.getByText(/Không thể gửi yêu cầu khi danh sách trống/)).toBeVisible();
    await expect(page.getByRole('button',{name:/Gửi yêu cầu cho báo cáo/})).toHaveCount(0);
    await expect(page.locator('body')).not.toHaveAttribute('data-watched');
  });
});
