import { test, expect } from '@playwright/test';
import { textLayout } from './text-layout';

test.describe('text detector classification', () => {
  test('finds independent overlapping words', async ({ page }) => {
    await page.setContent('<style>body{font:20px/24px sans-serif}p{position:absolute;left:20px;margin:0}</style><p style="top:20px">Đường ngập</p><p style="top:28px">Cần xác minh</p>');
    expect((await textLayout(page)).collisions.length).toBeGreaterThan(0);
  });
  test('does not confuse nested rich text or normal wrapping with overlap', async ({ page }) => {
    await page.setContent('<p style="font:16px/28px sans-serif;width:170px">Người dân <strong>cần xác minh</strong> thông tin trước khi di chuyển.</p>');
    expect((await textLayout(page)).collisions).toEqual([]);
  });
  test('does not double-count native ellipsis fragments', async ({ page }) => {
    await page.setContent('<span style="display:block;width:80px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:20px/28px sans-serif">Nguyễn Thị Minh Anh — thông tin minh họa</span>');
    expect((await textLayout(page)).collisions).toEqual([]);
  });
  test('excludes background behind an intentional dialog overlay', async ({ page }) => {
    await page.setContent('<style>body{font:20px/24px sans-serif}p{margin:0}</style><p>Địa chỉ nền</p><section role="dialog" style="position:fixed;inset:0;background:white;z-index:10;padding:8px"><p>Nội dung hộp thoại</p></section>');
    expect((await textLayout(page)).collisions).toEqual([]);
  });
  test('excludes content obscured by fixed navigation', async ({ page }) => {
    await page.setContent('<style>body{font:20px/24px sans-serif}p{margin:0}</style><p>Thông tin nền</p><header style="position:fixed;inset:0 0 auto;background:white;z-index:10;height:64px"><p>Điều hướng cố định</p></header>');
    expect((await textLayout(page)).collisions).toEqual([]);
  });
  test('measures SVG labels, not just HTML control boxes', async ({ page }) => {
    await page.setContent('<svg width="280" height="140"><text x="20" y="40" font-size="20">Thành phố Đà</text><text x="20" y="49" font-size="20">Nẵng</text></svg>');
    expect((await textLayout(page)).collisions.length).toBeGreaterThan(0);
  });
  test('finds self-overlapping wrapped lines with insufficient line height', async ({ page }) => {
    await page.setContent('<p style="font:20px/8px sans-serif;width:70px">Ngập Ngập Ngập Ngập</p>');
    expect((await textLayout(page)).collisions.length).toBeGreaterThan(0);
  });
  test('detects text escaping a fixed-height button', async ({ page }) => {
    await page.setContent('<button class="ant-btn" style="height:24px;width:120px;white-space:normal;font:18px/26px sans-serif">Định vị tuyến đường cần đối chiếu thông tin</button>');
    expect((await textLayout(page)).controlClips.length).toBeGreaterThan(0);
  });
  test('does not treat the scrollable value of a native input as overlapping text', async ({ page }) => {
    await page.setContent('<input style="width:90px;font-size:24px" value="SYNTHETIC_nguyen_thi_minh_anh_123456789">');
    expect((await textLayout(page)).collisions).toEqual([]);
  });
  test('separates pointer-transparent chart tooltips from SVG underlays', async ({ page }) => {
    await page.setContent('<style>p{margin:0;font:20px/24px sans-serif}</style><svg width="280" height="120"><text x="20" y="38" font-size="20">Nhãn biểu đồ</text></svg><div class="recharts-tooltip-wrapper" style="position:absolute;left:20px;top:20px;pointer-events:none;background:white"><p>Nội dung tooltip</p></div>');
    expect((await textLayout(page)).collisions).toEqual([]);
  });
  test('still detects overlap within a pointer-transparent tooltip', async ({ page }) => {
    await page.setContent('<div class="recharts-tooltip-wrapper" style="position:relative;width:280px;height:100px;pointer-events:none"><p style="position:absolute;top:20px;font:20px/24px sans-serif">Tên khu vực</p><p style="position:absolute;top:28px;font:20px/24px sans-serif">Số báo cáo</p></div>');
    expect((await textLayout(page)).collisions.length).toBeGreaterThan(0);
  });

});