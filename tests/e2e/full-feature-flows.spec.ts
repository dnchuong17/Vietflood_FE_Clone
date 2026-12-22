import {
  test, expect, administrator, APP, address, province, ward, coordinates, photo, target,
  identity, permit, calls, reportCard, field, choose, newReport, selectTarget,
} from './full-feature-fixtures';

// These are stateful synthetic interaction tests, not live integration or screenshot acceptance.
// Every configured viewport/theme runs the same contracts; mutations never reach a server.
test.describe('citizen report lifecycle', () => {
  test('creates multipart report with photo and selected location; detail survives reload', async ({ page, flow }) => {
    permit(flow, 'POST /locations/geocode', 'POST /reports/create');
    await newReport(page, 'SYNTHETIC photo report');
    await page.getByRole('checkbox', { name: 'Cứu hộ', exact: true }).check();
    await page.getByLabel('Tệp minh chứng').setInputFiles(photo);
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    await expect(page.getByText('Đã tạo báo cáo', { exact: true })).toBeVisible();
    await expect(reportCard(page, 9205)).toContainText('SYNTHETIC photo report');
    const [created] = calls(flow, 'POST', '/reports/create');
    expect(calls(flow, 'POST', '/reports/create')).toHaveLength(1);
    expect(created.fields).toEqual({ category: ['flood', 'rescue'], description: ['SYNTHETIC photo report'],
      province: [province], ward: [ward], addressLine: [address], lat: [String(coordinates.lat)], lng: [String(coordinates.lng)] });
    expect(created.files).toEqual([{ name: photo.name, type: photo.mimeType, size: photo.buffer.length }]);
    expect(calls(flow, 'POST', '/locations/geocode')[0].body).toEqual({ province, ward, addressLine: address });
    await reportCard(page, 9205).getByRole('link', { name: 'Chi tiết', exact: true }).click();
    await expect(page).toHaveURL(`${APP}/bao-cao/9205`);
    await expect(page.getByRole('heading', { name: 'SYNTHETIC photo report', exact: true })).toBeVisible();
    const evidence = page.getByRole('img', { name: 'Minh chứng báo cáo #9205', exact: true });
    await expect(evidence).toBeVisible();
    await expect(evidence).toHaveAttribute('src', `${APP}/__synthetic__/evidence.png`);
    await expect.poll(() => evidence.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'SYNTHETIC photo report', exact: true })).toBeVisible();
    expect(calls(flow, 'GET', '/reports/9205').length).toBeGreaterThanOrEqual(2);
  });

  test('explicit GPS uses only synthetic coordinates and reverse lookup, not manual geocoding', async ({ page, context, flow }) => {
    permit(flow, 'POST /reports/create');
    await context.grantPermissions(['geolocation'], { origin: APP });
    await page.goto('/bao-cao');
    await page.getByRole('button', { name: 'Tạo mới', exact: true }).click();
    await page.getByRole('textbox', { name: 'Mô tả', exact: true }).fill('SYNTHETIC GPS report');
    expect(calls(flow, 'GET', '/locations/reverse')).toHaveLength(0);
    await page.getByRole('button', { name: 'Dùng GPS', exact: true }).click();
    await expect(page.locator('#report-province')).toHaveValue(province);
    await expect(page.locator('#report-ward')).toHaveValue(ward);
    await expect(page.getByPlaceholder('Số nhà, tên đường')).toHaveValue(address);
    await expect(page.getByText('Đã ghi nhận tọa độ từ thiết bị.', { exact: true })).toBeVisible();
    const reverse = calls(flow, 'GET', '/locations/reverse');
    expect(reverse).toHaveLength(1);
    expect(Object.fromEntries(new URLSearchParams(reverse[0].query))).toEqual({ lat: String(coordinates.lat), lng: String(coordinates.lng) });
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    await expect(reportCard(page, 9205)).toContainText('SYNTHETIC GPS report');
    expect(calls(flow, 'POST', '/reports/create')[0].fields).toMatchObject({ lat: [String(coordinates.lat)], lng: [String(coordinates.lng)] });
    expect(calls(flow, 'POST', '/locations/geocode')).toHaveLength(0);
  });

  test('failed geocoding requires keyboard confirmation; cancel sends nothing and confirm omits coordinates', async ({ page, flow }) => {
    permit(flow, 'POST /locations/geocode', 'POST /reports/create');
    flow.geocodeMissing = true;
    await newReport(page, 'SYNTHETIC without coordinates');
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    const dialog = page.getByRole('alertdialog', { name: 'Gửi báo cáo không có tọa độ?' });
    await expect(dialog).toBeVisible();
    const cancel = dialog.getByRole('button', { name: 'Kiểm tra lại', exact: true });
    await expect(cancel).toBeFocused();
    expect(calls(flow, 'POST', '/reports/create')).toHaveLength(0);
    await cancel.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('textbox', { name: 'Mô tả', exact: true })).toHaveValue('SYNTHETIC without coordinates');
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Kiểm tra lại', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('button', { name: 'Gửi không tọa độ', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(reportCard(page, 9205)).toContainText('SYNTHETIC without coordinates');
    expect(calls(flow, 'POST', '/reports/create')).toHaveLength(1);
    const fields = calls(flow, 'POST', '/reports/create')[0].fields!;
    expect(fields).toMatchObject({ province: [province], ward: [ward], addressLine: [address] });
    expect(fields).not.toHaveProperty('lat');
    expect(fields).not.toHaveProperty('lng');
  });

  test('edit cancel preserves saved content; owner PUT persists and reloads', async ({ page, flow }) => {
    permit(flow, 'PUT /reports/update/9201');
    await page.goto('/bao-cao');
    await reportCard(page).getByRole('button', { name: 'Sửa', exact: true }).click();
    const description = page.getByRole('textbox', { name: 'Mô tả', exact: true });
    await description.fill('SYNTHETIC discarded draft');
    await page.getByRole('button', { name: 'Huỷ', exact: true }).click();
    await expect(description).toBeHidden();
    await expect(reportCard(page)).toContainText('SYNTHETIC report 9201');
    expect(calls(flow, 'PUT', '/reports/update/9201')).toHaveLength(0);
    await reportCard(page).getByRole('button', { name: 'Sửa', exact: true }).click();
    await expect(description).toHaveValue('SYNTHETIC report 9201');
    await description.fill('SYNTHETIC persisted edit');
    await page.getByRole('button', { name: 'Lưu báo cáo', exact: true }).click();
    await expect(page.getByText('Đã cập nhật báo cáo', { exact: true })).toBeVisible();
    await expect(reportCard(page)).toContainText('SYNTHETIC persisted edit');
    expect(calls(flow, 'PUT', '/reports/update/9201')).toHaveLength(1);
    expect(calls(flow, 'PUT', '/reports/update/9201')[0].fields).toMatchObject({ description: ['SYNTHETIC persisted edit'], category: ['flood', 'flood'] });
    await page.reload();
    await expect(reportCard(page)).toContainText('SYNTHETIC persisted edit');
  });

  test('required description and ownership/time/status guards prevent mutations; creation cancel resets draft', async ({ page, flow }) => {
    await page.goto('/bao-cao');
    await expect(reportCard(page).getByRole('button', { name: 'Sửa', exact: true })).toBeVisible();
    for (const id of [9202, 9203, 9204]) await expect(reportCard(page, id).getByRole('button', { name: 'Sửa', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Tạo mới', exact: true }).click();
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    const description = page.getByRole('textbox', { name: 'Mô tả', exact: true });
    await expect(description).toBeFocused();
    expect(await description.evaluate((input: HTMLTextAreaElement) => input.validity.valueMissing)).toBe(true);
    await description.fill('SYNTHETIC cancelled new report');
    await page.getByRole('button', { name: 'Huỷ', exact: true }).click();
    await page.getByRole('button', { name: 'Tạo mới', exact: true }).click();
    await expect(description).toHaveValue('');
    expect(flow.calls.filter(call => !['GET', 'HEAD'].includes(call.method))).toEqual([]);
  });

  test('failed create retains form and never claims success; retry creates exactly one stored report', async ({ page, flow }) => {
    permit(flow, 'POST /locations/geocode', 'POST /reports/create');
    flow.failures.set('POST /reports/create', 503);
    await newReport(page, 'SYNTHETIC retry report');
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    await expect(page.getByText('Tạo báo cáo thất bại', { exact: true })).toBeVisible();
    await expect(page.getByText('Đã tạo báo cáo', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'Mô tả', exact: true })).toHaveValue('SYNTHETIC retry report');
    expect(flow.reports).toHaveLength(4);
    flow.failures.delete('POST /reports/create');
    await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
    await expect(reportCard(page, 9205)).toContainText('SYNTHETIC retry report');
    expect(calls(flow, 'POST', '/reports/create')).toHaveLength(2);
    expect(flow.reports).toHaveLength(5);
  });
});

test.describe('profile and password contracts', () => {
  test('profile labels name their controls and clicking a label focuses the input', async ({ page }) => {
    await page.goto('/ho-so');
    for (const name of ['Tên', 'Tên đệm', 'Họ', 'Địa chỉ thư điện tử', 'Số điện thoại', 'Địa chỉ']) {
      const input = page.getByLabel(name, { exact: true });
      await expect(input).toHaveCount(1);
      const id = await input.getAttribute('id');
      await page.locator(`label[for="${id}"]`).click();
      await expect(input).toBeFocused();
    }
  });
  test('saves only profile fields and reads the changed identity back after reload', async ({ page, flow }) => {
    permit(flow, 'PUT /auth/update');
    await page.goto('/ho-so');
    await expect(field(page, 'Tên')).toHaveValue(identity('citizen').first_name!);
    await field(page, 'Tên').fill('SYNTHETIC-renamed');
    await field(page, 'Địa chỉ thư điện tử').fill('synthetic-renamed@example.invalid');
    await field(page, 'Địa chỉ').fill('22 đường SYNTHETIC');
    await page.getByRole('button', { name: 'Lưu hồ sơ', exact: true }).click();
    await expect(page.getByText('Đã lưu hồ sơ', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', '/auth/update')).toHaveLength(1);
    expect(calls(flow, 'PUT', '/auth/update')[0].body).toEqual({ first_name: 'SYNTHETIC-renamed', middle_name: '',
      last_name: 'Fixture', email: 'synthetic-renamed@example.invalid', phone: '0900000000', province, ward, address_line: '22 đường SYNTHETIC' });
    await page.reload();
    await expect(field(page, 'Tên')).toHaveValue('SYNTHETIC-renamed');
    await expect(field(page, 'Địa chỉ thư điện tử')).toHaveValue('synthetic-renamed@example.invalid');
    await expect(field(page, 'Địa chỉ')).toHaveValue('22 đường SYNTHETIC');
    expect(calls(flow, 'GET', '/auth/profile').length).toBeGreaterThanOrEqual(3);
  });

  test('uncommitted address selection blocks profile save rather than submitting the previous province', async ({ page, flow }) => {
    await page.goto('/ho-so');
    await expect(page.locator('#profile-province')).toHaveValue(province);
    await page.locator('#profile-province').fill('SYNTHETIC unknown province');
    await page.getByRole('button', { name: 'Lưu hồ sơ', exact: true }).click();
    expect(await page.locator('#profile-province').evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(false);
    expect(calls(flow, 'PUT', '/auth/update')).toHaveLength(0);
    await expect(page.getByText('Đã lưu hồ sơ', { exact: true })).toHaveCount(0);
  });

  test('password mismatch and reuse are rejected; keyboard visibility and valid PUT reset all fields', async ({ page, flow }) => {
    permit(flow, 'PUT /auth/change-password');
    await page.goto('/ho-so');
    const current = page.locator('#profile-current-password');
    const next = page.locator('#profile-new-password');
    const confirm = page.locator('#profile-confirm-password');
    const submit = page.getByRole('button', { name: 'Đổi mật khẩu', exact: true });
    await current.fill('SYNTHETIC-old-password');
    await next.fill('SYNTHETIC-new-password');
    await confirm.fill('SYNTHETIC-mismatch');
    await submit.click();
    await expect(page.getByText('Mật khẩu xác nhận không khớp.', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', '/auth/change-password')).toHaveLength(0);
    await next.fill('SYNTHETIC-old-password');
    await confirm.fill('SYNTHETIC-old-password');
    await submit.click();
    await expect(page.getByText('Mật khẩu mới phải khác mật khẩu hiện tại.', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', '/auth/change-password')).toHaveLength(0);
    await next.fill('SYNTHETIC-new-password');
    await confirm.fill('SYNTHETIC-new-password');
    await page.getByRole('button', { name: 'Hiện mật khẩu mới', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(next).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ẩn mật khẩu mới', exact: true }).press('Enter');
    await expect(next).toHaveAttribute('type', 'password');
    await submit.click();
    await expect(page.getByText('Đã đổi mật khẩu', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', '/auth/change-password')).toHaveLength(1);
    expect(calls(flow, 'PUT', '/auth/change-password')[0].body).toEqual({ currentPassword: 'SYNTHETIC-old-password', newPassword: 'SYNTHETIC-new-password' });
    for (const input of [current, next, confirm]) { await expect(input).toHaveValue(''); await expect(input).toHaveAttribute('type', 'password'); }
  });

  test('unavailable password endpoint is explicit and preserves input instead of a false success', async ({ page, flow }) => {
    permit(flow, 'PUT /auth/change-password');
    flow.failures.set('PUT /auth/change-password', 404);
    await page.goto('/ho-so');
    await page.locator('#profile-current-password').fill('SYNTHETIC-old-password');
    await page.locator('#profile-new-password').fill('SYNTHETIC-new-password');
    await page.locator('#profile-confirm-password').fill('SYNTHETIC-new-password');
    await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
    await expect(page.getByText('Chức năng đổi mật khẩu chưa khả dụng cho đến khi máy chủ bật chức năng này.', { exact: true })).toBeVisible();
    await expect(page.getByText('Đã đổi mật khẩu', { exact: true })).toHaveCount(0);
    await expect(page.locator('#profile-new-password')).toHaveValue('SYNTHETIC-new-password');
    expect(calls(flow, 'PUT', '/auth/change-password')).toHaveLength(1);
  });
});

test.describe('administrative user mutations', () => {
  test.use({ flowRole: administrator });

  test('managed-user labels and assigned-role selector have accessible names', async ({ page }) => {
    await selectTarget(page);
    for (const name of ['Tên', 'Tên đệm', 'Họ', 'Địa chỉ thư điện tử', 'Số điện thoại', 'Địa chỉ']) {
      const input = page.getByLabel(name, { exact: true });
      await expect(input).toHaveCount(1);
      const id = await input.getAttribute('id');
      await page.locator(`label[for="${id}"]`).click();
      await expect(input).toBeFocused();
    }
    await expect(page.getByRole('combobox', {name:'Vai trò được gán',exact:true})).toBeVisible();
  });

  test('uncommitted address is invalid; committed profile PUT excludes role and persists', async ({ page, flow }) => {
    permit(flow, `PUT /auth/update/user/${target.id}`);
    await selectTarget(page);
    await page.locator('#user-address-province').fill('SYNTHETIC unknown province');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    expect(await page.locator('#user-address-province').evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(false);
    expect(calls(flow, 'PUT', `/auth/update/user/${target.id}`)).toHaveLength(0);
    await choose(page, 'user-address-province', 'Đà Nẵng', province);
    await choose(page, 'user-address-ward', 'Hải Châu', ward);
    await field(page, 'Tên').fill('SYNTHETIC-target-edited');
    await field(page, 'Số điện thoại').fill('0900000001');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByText('Đã cập nhật người dùng', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', `/auth/update/user/${target.id}`)).toHaveLength(1);
    expect(calls(flow, 'PUT', `/auth/update/user/${target.id}`)[0].body).toEqual({ first_name: 'SYNTHETIC-target-edited', middle_name: '',
      last_name: 'Fixture', email: target.email, phone: '0900000001', province, ward, address_line: address });
    await page.reload();
    await page.getByRole('button').filter({ hasText: `@${target.username}` }).click();
    await expect(field(page, 'Tên')).toHaveValue('SYNTHETIC-target-edited');
    await expect(field(page, 'Số điện thoại')).toHaveValue('0900000001');
  });

  test('assigns another account role with role-only payload; self role remains disabled', async ({ page, flow }) => {
    permit(flow, `PUT /auth/update/user/${target.id}`);
    await selectTarget(page);
    const assigned = page.locator('[data-slot="field"]').filter({ hasText: 'Vai trò được gán' }).getByRole('combobox');
    await assigned.click();
    await page.getByRole('option', { name: 'Đội cứu trợ', exact: true }).click();
    await page.getByRole('button', { name: 'Gán vai trò', exact: true }).click();
    await expect(page.getByText('Đã gán vai trò', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', `/auth/update/user/${target.id}`)).toHaveLength(1);
    expect(calls(flow, 'PUT', `/auth/update/user/${target.id}`)[0].body).toEqual({ role: 'relief' });
    await page.reload();
    await page.getByRole('button').filter({ hasText: `@${target.username}` }).click();
    await expect(assigned.locator('xpath=ancestor::*[@data-slot="field"]')).toContainText('Đội cứu trợ');
    await page.getByRole('button').filter({ hasText: `@${identity(administrator).username}` }).click();
    await expect(assigned).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Gán vai trò', exact: true })).toBeDisabled();
    await expect(page.getByText('Bạn không thể đổi vai trò quản trị của chính mình từ màn hình này.', { exact: true })).toBeVisible();
    expect(flow.calls.filter(call => call.method === 'PUT')).toHaveLength(1);
  });

  test('delete cancel is inert; focused confirmation deletes only the selected synthetic user and survives reload', async ({ page, flow }) => {
    permit(flow, `DELETE /auth/delete/${target.id}`);
    await selectTarget(page);
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('SYNTHETIC-target');
    await expect(dialog.getByRole('button', { name: 'Hủy', exact: true })).toBeFocused();
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).press('Enter');
    await expect(dialog).toBeHidden();
    expect(calls(flow, 'DELETE', `/auth/delete/${target.id}`)).toHaveLength(0);
    await page.getByRole('button', { name: 'Xoá', exact: true }).click();
    await dialog.getByRole('button', { name: 'Xoá', exact: true }).click();
    await expect(page.getByText('Đã xoá người dùng', { exact: true })).toBeVisible();
    await expect(page.getByRole('button').filter({ hasText: `@${target.username}` })).toHaveCount(0);
    expect(calls(flow, 'DELETE', `/auth/delete/${target.id}`)).toHaveLength(1);
    expect(flow.users.map(user => user.id)).toEqual([identity(administrator).id]);
    await page.reload();
    await expect(page.getByRole('button').filter({ hasText: `@${identity(administrator).username}` })).toBeVisible();
    await expect(page.getByRole('button').filter({ hasText: `@${target.username}` })).toHaveCount(0);
  });

  test('failed user update retains editor and stored value; retry persists', async ({ page, flow }) => {
    const key = `PUT /auth/update/user/${target.id}`;
    permit(flow, key); flow.failures.set(key, 503);
    await selectTarget(page);
    await field(page, 'Tên').fill('SYNTHETIC-target-retry');
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByText('Cập nhật thất bại', { exact: true })).toBeVisible();
    await expect(field(page, 'Tên')).toHaveValue('SYNTHETIC-target-retry');
    expect(flow.users.find(user => user.id === target.id)?.first_name).toBe(target.first_name);
    flow.failures.delete(key);
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByText('Đã cập nhật người dùng', { exact: true })).toBeVisible();
    expect(calls(flow, 'PUT', `/auth/update/user/${target.id}`)).toHaveLength(2);
    expect(flow.users.find(user => user.id === target.id)?.first_name).toBe('SYNTHETIC-target-retry');
  });
});

test.describe('relief role boundary', () => {
  test.use({ flowRole: 'relief' });
  test('can select a user but cannot see administrative role assignment or deletion', async ({ page, flow }) => {
    await selectTarget(page);
    await expect(page.getByRole('button', { name: 'Lưu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Gán vai trò', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Xoá', exact: true })).toHaveCount(0);
    await expect(page.getByText('Chỉ quản trị viên mới có thể gán vai trò.', { exact: false })).toBeVisible();
    expect(flow.calls.filter(call => !['GET', 'HEAD'].includes(call.method))).toEqual([]);
  });
});
