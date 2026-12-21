# Vị trí trực tiếp — tìm chỗ gửi yêu cầu và duyệt

## Kết luận chẩn đoán web

Chức năng đã tồn tại nhưng tên “Theo dõi” không chỉ rõ hai phía, và nút bị ẩn đúng theo trạng thái khiến người dùng không biết điều kiện để nó xuất hiện. Đã đổi mục navigation: người dân **Chia sẻ vị trí**, đội cứu trợ **Yêu cầu vị trí**. Hướng dẫn gửi/duyệt luôn có trên màn hình, kể cả lúc chưa kết nối hay chưa có phiên.

- Đội cứu trợ: Yêu cầu vị trí → báo cáo được phân công → **Gửi yêu cầu vị trí**.
- Người dân: mở Chia sẻ vị trí và giữ trang mở → khi yêu cầu đến kiểm tra người nhận/báo cáo → Chia sẻ ngay / Xác minh bằng mã / Từ chối.
- Admin không được nhận hoặc duyệt GPS. Không mở quyền chỉ để hiển thị nút.
- Connected nhưng danh sách rỗng: thông báo nhờ điều phối kiểm tra phân công rồi làm mới. Không nhầm thành mất kết nối. Mất kết nối: giải thích chưa thể gửi/nhận và có Kết nối lại.

Không tạo approve giả khi chưa có pending session; các từ “Chia sẻ ngay” trong hướng dẫn là văn bản, không phải nút thao tác. Không bật GPS khi chỉ vào trang hoặc khi chỉ bấm một quyết định trước server active.

## Production và giới hạn

Fresh read GitHub status cho commit web `3d1cc620030020ffedb85808334cb31ee02a11df` báo Vercel deployment success. Read-only Chromium vào public `/theo-doi` bị redirect đúng về `/dang-nhap`; chunk tải được chứa tracking code và API origin `https://vietflood-api.ndtd.indevs.in`.

Handshake `/tracking` không credentials/application events nhận connect rồi bị server ngắt (`io server disconnect`). Điều này cho thấy namespace có phản hồi và không cho dùng phiên không đăng nhập; **không chứng minh authenticated tracking-ready, phân công hay gửi GPS thành công trong production**. Không thay data, tài khoản, phân công hoặc backend deployment thật trong lượt kiểm tra này.

## Kiểm thử web trên working tree hiện tại

- `npm test`: **428/428**; TypeScript và ESLint đạt.
- `npm run test:e2e -- tests/e2e/tracking-consent.spec.ts tests/e2e/ui-native-finish.spec.ts`: **64/64**, gồm role nav, pending buttons, connecting, disconnected, empty eligible list, leading-zero code và native sizes.
- Tracking visual/reflow: **24/24**, 320/390/768/1024/1440px và hai theme, có text-only 2×.
- `npm run test:qa`: **291/291** sau sửa locator QA theo heading. Lượt đầu 289/291 do `getByText(...).first()` chọn bản sao nav hidden trên mobile sau đổi nhãn; đã scope đúng heading, không xóa assertions về tính năng.

WebSocket/GPS ở E2E là local protocol peer/synthetic position. Hai phía được kiểm tra bằng UI/state thật với server events giả lập; không gọi đây là kiểm thử end-to-end xuyên production server.

## Bằng chứng

`docs/qa/evidence/location-discovery/request-and-approve.png`: trái đội cứu trợ gửi / phải người dân duyệt, hai vai trò khác nhau, không phải trước/sau. Có 16 screenshot ready/pending theo role/theme/viewport trong `web/`. Các ảnh là dữ liệu tổng hợp.

## Mobile

Thay đổi mobile theo cùng luồng nằm trong repo `VietFlood_mobile`: role-specific tab/screen/map shortcut, hướng dẫn luôn hiện, giải thích disconnected và empty. Parent đã chạy lại **47 suites / 330 tests đạt**, TypeScript đạt, targeted ESLint tám file có **0 errors / 1 warning** navigator. Full `lint:check` đã timeout hai lần (180s/600s), không được coi đạt. Kết quả chi tiết trong báo cáo cùng tên ở repo mobile. Native harness `test:e2e:doctor` và `test:e2e:check` hiện bị chặn vì không tìm thấy Maestro. Không chạy simulator cá nhân, không ghi native-device pass từ test Jest hoặc Expo-web.

## Publication

Chưa commit/push/deploy các sửa discovery của lượt này. Các chỉnh sửa auth/chat/mobile UI đang có được giữ nguyên. Source local không đồng nghĩa app cài trên thiết bị hoặc production web đã cập nhật.
## Kiểm tra phạm vi push

Đã tách riêng phần discovery khỏi các thay đổi auth/chat còn local, xuất cây staged sang checkout cô lập và kiểm tra lại: **421/421 unit**, **64/64 E2E**, **291/291 QA**, build/TypeScript/ESLint đạt. Số 428 ở trên thuộc working tree đầy đủ, không phải số test của commit discovery. Ảnh/galleries không đưa vào Git.
