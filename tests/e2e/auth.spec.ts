import { test, expect, token, APP } from './fixtures';

test('public landing and auth forms are reachable without a session', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cùng nhau an toàn');
  await page.goto('/dang-nhap');
  await expect(page.getByLabel('Tên đăng nhập', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Mật khẩu', { exact: true })).toHaveAttribute('type', 'password');
  await page.getByRole('link', { name: 'Tạo tài khoản', exact: true }).click();
  await expect(page).toHaveURL(/\/dang-ky$/);
  await expect(page.locator('#register-username')).toBeVisible();
});

test('anonymous report workspace redirects to login without fetching reports', async ({ page, scenario }) => {
  await page.goto('/cuu-tro');
  await expect(page).toHaveURL(/\/dang-nhap$/);
  await expect(page.locator('#login-username')).toBeVisible();
  expect(scenario.requests.filter(request => request.origin.endsWith(':4310'))).toEqual([]);
});

test('synthetic login navigates to operational report workspace', async ({ page, scenario }) => {
  await page.goto('/dang-nhap');
  await page.locator('#login-username').fill('SYNTHETIC-login');
  await page.locator('#login-password').fill('SYNTHETIC-not-a-real-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/cuu-tro$/);
  await expect(page.getByRole('heading', { name: 'Báo cáo người dân', exact: true })).toBeVisible();
  expect(scenario.requests.filter(request => request.disposition === 'synthetic-auth')).toHaveLength(1);
});

test('synthetic rejected login stays on form with explicit error', async ({ page, scenario }) => {
  scenario.loginFailure = true;
  await page.goto('/dang-nhap');
  await page.locator('#login-username').fill('SYNTHETIC-login');
  await page.locator('#login-password').fill('SYNTHETIC-not-a-real-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText('SYNTHETIC invalid credentials', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/dang-nhap$/);
  expect(scenario.requests.some(request => request.path === '/reports')).toBe(false);
});

test('switching forms clears the abandoned password', async ({ page }) => {
  await page.goto('/dang-nhap');
  await page.locator('#login-password').fill('SYNTHETIC-only');
  await page.getByRole('link', { name: 'Tạo tài khoản', exact: true }).click();
  await expect(page.locator('#register-password')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#login-password')).toHaveValue('');
});

test('registration preserves input on rejection and returns to login on retry', async ({ page, scenario }) => {
  scenario.registrationError = true;
  await page.goto('/dang-ky');
  for (const [id, value] of Object.entries({ 'first-name': 'An', 'last-name': 'Đỗ', username: 'SYNTHETIC-register',
    password: 'SYNTHETIC-only', email: 'qa@example.test', phone: '0900000000' })) {
    await page.locator(`#register-${id}`).fill(value);
  }
  await page.locator('form button[type=submit]').click();
  await expect(page.getByText('SYNTHETIC duplicate', { exact: true })).toBeVisible();
  await expect(page.locator('#register-username')).toHaveValue('SYNTHETIC-register');
  scenario.registrationError = false;
  await page.locator('form button[type=submit]').click();
  await expect(page).toHaveURL(/\/dang-nhap$/);
  expect(scenario.requests.filter(r => r.disposition === 'synthetic-registration')).toHaveLength(2);
});

test('a mismatched role cannot create a session', async ({ page, scenario }) => {
  scenario.loginToken = token('citizen');
  await page.goto('/dang-nhap');
  await page.locator('#login-username').fill('SYNTHETIC-login');
  await page.locator('#login-password').fill('SYNTHETIC-not-a-real-password');
  await page.locator('form button[type=submit]').click();
  await expect(page.getByText('Đăng nhập thất bại', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('vietflood_access_token'))).toBeNull();
});

test('unsupported stored role exits the loading state without requesting reports', async ({ context, page, scenario }) => {
  const payload = Buffer.from(JSON.stringify({ username: 'SYNTHETIC', role: 'unsupported' })).toString('base64url');
  await context.addCookies([{ name: 'vietflood_access_token', value: `header.${payload}.fixture`, url: APP }]);
  await page.goto('/cuu-tro');
  await expect(page.locator('#login-username')).toBeVisible();
  expect(scenario.requests.some(r => r.path === '/reports')).toBe(false);
});

for (const status of [200, 401, 503]) {
  test(`expired session: refresh ${status} before protected requests`, async ({ context, page, scenario }) => {
    scenario.refreshStatus = status;
    await context.addCookies([{ name: 'vietflood_access_token', value: token('admin', -60), url: APP },
      { name: 'vietflood_refresh_token', value: 'SYNTHETIC-refresh', url: APP }]);
    await page.goto('/cuu-tro');
    if (status === 200) await expect(page.getByTestId('report-relief-workspace')).toBeVisible();
    else {
      await expect(page).toHaveURL(/\/dang-nhap$/);
      expect(scenario.requests.some(r => r.path === '/reports')).toBe(false);
    }
    expect(scenario.requests.filter(r => r.disposition === 'synthetic-refresh')).toHaveLength(1);
    expect((await context.cookies()).some(c => c.name === 'vietflood_refresh_token')).toBe(status !== 401);
  });
}

for (const offline of [false, true]) {
  test(`logout uses the rotated token and clears storage, offline=${offline}`, async ({ context, page, scenario }) => {
    scenario.refreshStatus = 200;
    scenario.logoutOffline = offline;
    await context.addCookies([{ name: 'vietflood_access_token', value: token('admin', -60), url: APP },
      { name: 'vietflood_refresh_token', value: 'SYNTHETIC-refresh', url: APP }]);
    await page.goto('/cuu-tro');
    await expect(page.getByTestId('report-relief-workspace')).toBeVisible();
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
    await expect(page.locator('#login-username')).toBeVisible();
    await expect.poll(() => scenario.requests.filter(r => r.disposition === 'synthetic-logout').length).toBe(1);
    if (offline) await expect(page.getByText('Không thể xác nhận đăng xuất trên máy chủ.')).toBeVisible();
    expect((await context.cookies()).filter(c => c.name.startsWith('vietflood_'))).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('vietflood_access_token'))).toBeNull();
    expect(scenario.requests.filter(r => r.disposition === 'synthetic-refresh')).toHaveLength(1);
  });
}

test('logout skips the map and Back cannot restore the protected workspace', async ({ page, scenario }) => {
  await page.goto('/');
  await page.goto('/dang-nhap');
  await page.locator('#login-username').fill('SYNTHETIC-login');
  await page.locator('#login-password').fill('SYNTHETIC-not-a-real-password');
  await page.locator('form button[type=submit]').click();
  await expect(page.getByTestId('report-relief-workspace')).toBeVisible();
  const start = scenario.requests.length;
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page.locator('#login-username')).toBeVisible();
  expect(scenario.requests.slice(start).some(r => r.path === '/trang-chu')).toBe(false);
  await page.goBack();
  await expect(page).toHaveURL(APP + '/');
  expect(await page.evaluate(() => localStorage.getItem('vietflood_access_token'))).toBeNull();
  await page.goto('/cuu-tro');
  await expect(page).toHaveURL(/\/dang-nhap$/);
});

test.describe('citizen role guard', () => {
  test.use({ role: 'citizen' });
  test('cannot render relief workspace or request operational reports', async ({ page, scenario }) => {
    await page.goto('/cuu-tro');
    await expect(page).toHaveURL(/\/trang-chu$/);
    await expect(page.getByRole('heading', { name: 'Bản đồ Windy', exact: true })).toBeVisible();
    await expect(page.getByTestId('report-relief-workspace')).toHaveCount(0);
    expect(scenario.requests.some(request => request.path === '/reports')).toBe(false);
  });
});
