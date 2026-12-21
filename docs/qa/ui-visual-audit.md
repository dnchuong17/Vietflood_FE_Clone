# VietFlood — vòng 2: sửa chữ đè và lỗi reflow

## Kết quả hiện tại

Đã sửa các lỗi tái hiện được trong source local, giữ Ant Design V6, palette và luồng nghiệp vụ hiện tại. Chưa commit/push/deploy trong vòng này theo phạm vi được duyệt.

- 16 route / 26 biến thể màn hình-vai trò.
- Độ rộng 320, 390, 768, 1024, 1440px, cả light/dark; bổ sung chuỗi tiếng Việt dài, mã không có khoảng trắng, text-only stress 2× và các trạng thái tương tác.
- 456 cặp trường hợp trước/sau; 2198 ảnh trước và 2278 ảnh sau, gồm document và nested scrollers.
- 2222 khung đo chữ sau sửa; không còn candidate text-overlap hoặc text thoát khỏi button trong dữ liệu đã thu. Đây không phải chứng nhận pixel-perfect, browser zoom, WCAG hay mọi dữ liệu có thể có.
- Gallery: `evidence/ui-text-overlap/gallery.html`; PNG/metadata ở `evidence/ui-text-overlap/`; `findings.json` liên kết các ví dụ đã tái hiện. Gallery nhiều ảnh nên file tải lớn.

## Các lỗi đã xử lý

| Nhóm | Lỗi đã tái hiện | Sửa |
|---|---|---|
| Định vị sự cố | Tiêu đề nút nhiều dòng đè lên tọa độ/link phía dưới trong AI Flood Intelligence | Chiều cao theo nội dung; floor và padding suy từ token Ant theo size. Các size thông thường vẫn theo 24/32/40px. |
| Nhãn biểu đồ | Các dòng SVG “Thành phố Đà / Nẵng” quá sát nhau | Tick dùng lineHeight 1.5em, hàng có khoảng cách đủ; giữ nhãn rút gọn cũ và bảng tên đầy đủ. |
| Chi tiết sự cố | Chuỗi địa chỉ/nội dung dài vượt header/card | Intrinsic wrapping ở địa chỉ, mô tả báo cáo và phiên bản nội dung. Không cắt bỏ ký tự. |
| Tài liệu nguồn | Tiêu đề dài kéo document ra ngoài khung 320px | Section min-width:0 và overflow-wrap:anywhere. |
| Điều khiển bản đồ | Nhiệt độ/Áp suất đè nhau trong text-only stress 2× | Radio label wrap, icon không co, button tự cao theo nội dung. |
| Navigation / auth | Chiều cao header/tab và khoảng chừa cố định không thích ứng với chữ lớn | Đo offsetHeight bằng ResizeObserver; sidebar wrap với vùng bấm đủ cao; auth header wrap. |
| Bộ lọc | Hồi quy Button/Input lệch 8px trong stress 2× sau lần auto-height đầu | Padding theo token native; kiểm tra độ lệch tối đa 1px. |

Các sửa chỉ là presentation/reflow và kiểm thử. Không thay role guards, API callback, thao tác auth/tracking, xác nhận GPS/ảnh hoặc các quy tắc nhập địa chỉ thủ công.

## Kiểm thử thực tế

| Kiểm tra | Kết quả |
|---|---|
| Unit | 421/421 |
| Bộ E2E đầy đủ tại thời điểm chạy | 684 trường hợp: 680 pass; 4 cảnh báo giả của bộ đo |
| Chạy lại 4 cảnh báo sau tinh lọc phép đo | 4/4 pass |
| Detector classification sau bổ sung ca tooltip | 44/44 pass; 8 ca mới so với lần E2E đầy đủ |
| Inventory hiện tại | 692 test cases trong 8 spec; 400 ca visual audit tạo 456 render states |
| Năm bộ fixture UI QA | 291/291 |
| Build / TypeScript / scoped ESLint / git diff check | Đạt |
| Gallery | Đã thử tất cả route, lọc width/role/state, mở ảnh, đổi đoạn cuộn, zoom và đóng dialog bằng Chromium |

Bốn cảnh báo giả gồm: hai ca đo h1 thay vì container khi text 2× làm context text cao hơn; hai ca tooltip biểu đồ phủ lên SVG theo đúng thiết kế. Đã đổi mốc đo clearance sang workspace container và tách lớp tooltip pointer-transparent, đồng thời thêm ca dương để bảo đảm vẫn phát hiện chữ đè **bên trong** tooltip. Không sửa bằng cách giấu chữ hoặc bỏ qua mọi quan hệ rich-text.

Không mô tả các đợt chạy trên như một lượt 692/692 duy nhất. Các ca được xác minh qua full run, rerun bốn ca và bộ classification mở rộng; các số liệu native migration/vòng 1 ở phần lịch sử thuộc cây source khác.

## Phương pháp và giới hạn

- Đo Range font bounds cho text HTML lẫn SVG; tinh lọc giao nhau tới từ không rỗng và đối chiếu ảnh gốc. Font box không đồng nghĩa pixel ink.
- Phân loại riêng overlay có chủ đích, ellipsis trùng rect và giá trị input cuộn ngang; không kéo rộng input để chứa cả giá trị.
- Quét outer workspace, document, vùng tin nhắn, danh sách và map controls có scrollbar; chờ layout settle sau scroll. Các cảnh báo baseline ban đầu còn là raw candidates trước khi tinh lọc bộ phân loại, không dùng tổng đó như số lỗi UI.
- Native input/Select có thể cuộn hoặc ellipsis giá trị dài; nội dung đầy đủ vẫn qua thao tác control và nhãn accessibility. Không tuyên bố full WCAG.
- Dữ liệu localhost là fixture tổng hợp, socket peer giả lập và API whitelist. Không gửi báo cáo thật, sửa tài khoản thật, lấy GPS/ảnh thật hoặc xác minh AI/backend persistence.
- Public website được kiểm tra **chỉ đọc** ở landing/login/register: 12 ảnh, cả hai theme và hai độ rộng, trang chính đều HTTP 200 và không có uncaught pageerror. Không đăng nhập, chưa xác minh SHA deploy hoặc màn hình private trên production. Bằng chứng public nằm riêng tại `public-readonly/`, không trộn với localhost.

## Chạy lại

```sh
UI_AUDIT_OUTPUT="$PWD/docs/qa/evidence/ui-text-rerun" npm run test:e2e -- tests/e2e/ui-visual-audit.spec.ts --global-timeout=1500000
node scripts/qa/build-ui-visual-audit.cjs --before docs/qa/evidence/ui-text-overlap/before --after docs/qa/evidence/ui-text-rerun --output docs/qa/evidence/ui-text-rerun-gallery --require-paired
npm test
npx tsc --noEmit
npx eslint src tests/e2e scripts/qa/build-ui-visual-audit.cjs
npm run test:qa
```

<details>
<summary>Lịch sử vòng 1 — giữ nguyên để đối chiếu phạm vi cũ</summary>

# Rà soát giao diện VietFlood — Ant Design V6

## Phạm vi và bằng chứng

- Kiểm tra source đang làm việc, bao gồm các chỉnh sửa chưa commit; không phải audit production.
- **16 route**, **26 biến thể màn hình/vai trò**.
- Desktop 1440×1000 và mobile 390×1000 ở cả light/dark; bổ sung 320px và tablet 768px cho các nhóm màn hình có rủi ro.
- **136 trường hợp / 398 ảnh trước sửa**; **176 trường hợp / 506 ảnh sau sửa**. Số ảnh gồm viewport, toàn trang và các đoạn cuộn; không phải số route.
- Gallery: `evidence/ui-visual-audit/gallery.html` — bộ lọc route/theme/trạng thái, ảnh trái trước và phải sau, xem lớn và chọn đoạn cuộn. Gallery tự chứa bản WebP tối ưu; ảnh PNG gốc và metadata ở các thư mục `before/` và `after/` cạnh gallery.
- `evidence/ui-visual-audit/manifest.json` là manifest máy đọc được. Builder kiểm tra đủ toàn bộ route ở bốn project và sự tồn tại của từng ảnh.

## Lỗi xác nhận và đã sửa

| Mã | Màn hình | Trước sửa | Cách xử lý |
|---|---|---|---|
| UI-01 | Đăng nhập / đăng ký | Link bản đồ trắng trên nền trắng | Dùng màu link semantic, đọc được ở cả hai theme. |
| UI-02 | Card xác thực | Không có native Card header khi đi qua ranh giới server/client; tiêu đề và form thiếu tách biệt | Truyền title tường minh vào Ant Card, bổ sung khoảng cách bố cục và kiểm tra header thực trong browser. |
| UI-03 | Tracking / Hồ sơ / Chi tiết sự cố | Card header kế thừa nowrap, cắt mô tả và điều kiện chia sẻ vị trí | Cho title đa dòng; chia khoảng cách giữa tiêu đề và mô tả; giữ nguyên logic consent. |
| UI-04 | Người dùng / Tổng quan | Icon đồng bộ và icon tab không có kích thước, phóng lớn bất thường | Giới hạn kích thước SVG trong Tag và Tabs, giữ nguyên màu và skin Ant. |
| UI-05 | Các hàng bộ lọc | Form.Item lặp margin của grid, nút Làm mới lệch khỏi input/select | Đặt margin cuối field wrapper về 0 theo layout có sẵn; kiểm tra độ lệch tối đa 1px ở desktop. |
| UI-06 | Cứu trợ: địa điểm / khu vực / trạng thái | Button nhiều dòng vẫn cao 32px, chữ tràn và chồng các hàng | Chỉ các nút chứa nội dung nhiều dòng dùng height:auto; kiểm tra overflow dọc lẫn ngang. |
| UI-07 | Chat | Gợi ý và lịch sử hội thoại nhiều dòng tràn khỏi nút | Nút tự cao theo nội dung; prompt dùng outline Ant và layout nội dung rõ ràng. |
| UI-08 | Tài liệu nguồn | Header trong document flow bị cộng thêm offset của AppShell lần thứ hai | Đặt header vào lớp fixed tương tự các trang riêng tư, loại khoảng trống kép. |
| UI-09 | Chi tiết sự cố | Lịch sử rỗng thành card không có nội dung giải thích | Hiển thị Empty nguyên bản Ant với thông báo chưa có lịch sử xử lý. |
| UI-10 | Điều hướng mobile | Nhãn một/hai dòng làm icon và nhãn lệch hàng | Căn từ đầu và dành cùng vùng hai dòng cho mọi nhãn; không cắt tên mục. |

## Khoảng cách và background

Đã xem các biến thể sáng/tối của từng nhóm màn hình bằng contact sheet và ảnh gốc; đối chiếu thêm ảnh cuộn/drawer khi cần. Sau sửa kiểm tra lại DOM toàn bộ matrix: không còn overflow ngang của document, không còn clipping của các card/control được đo, không còn label tràn dọc khỏi button, icon Tag/Tab có giới hạn và nhãn navigation mobile căn hàng.

Giữ nền mặc định Ant: layout xám nhạt/card trắng ở light, layout đen/card xám đậm ở dark. Không đổi thành Skylearn, không ghi đè palette hoặc kích thước component toàn cục. Các thay đổi height:auto/white-space/margin chỉ dành cho nội dung nhiều dòng và bố cục, không thay skin.

Các nhận xét về density chưa coi là lỗi gồm: banner và thống kê đầu trang phân công dài trên mobile; vị trí báo cáo có khoảng trống khi dữ liệu không đủ; footer drawer cố định cách xa nội dung ngắn. Không xóa nội dung hay di chuyển thao tác nghiệp vụ chỉ để rút ngắn ảnh.

## Danh sách route

| Route theo source | Bao phủ |
|---|---|
| `/dang-ky` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/dang-nhap` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/bao-cao/[reportId]` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/bao-cao` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/chat` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/cuu-tro` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/ho-so` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/huong-dan` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/nguoi-dung` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/phan-cong` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/su-co/[id]` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/theo-doi` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/tong-quan` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/trang-chu` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/` | Đã có ảnh sáng/tối ở desktop và mobile |
| `/tro-ly/nguon/[documentId]/[version]` | Đã có ảnh sáng/tối ở desktop và mobile |

## Trạng thái bổ sung

- Cứu trợ: dữ liệu rỗng, lỗi, loading, drawer xem nhanh và popup lịch.
- Đăng nhập/đăng ký: validation với form chưa hoàn thành.
- Chat: hội thoại có câu trả lời và nguồn trích dẫn.
- 320px/768px: auth, tổng quan, người dùng, hồ sơ, theo dõi, chi tiết sự cố, cứu trợ và chat.

## Kết quả thực thi

| Kiểm tra | Kết quả |
|---|---|
| Unit tests | 420/420 |
| E2E toàn bộ, bao gồm audit mới | 424/424; không skip/flaky/unexpected |
| UI visual audit trong E2E | 176/176 |
| Năm bộ fixture UI regression | 291/291 |
| Production build | Thành công trong pipeline E2E và QA |
| TypeScript / ESLint / git diff check | Đạt |
| Gallery | Đã thử tất cả bộ lọc route, mở ảnh, đổi đoạn cuộn và đóng dialog bằng Chromium |

Lệnh: `npm test`, `npx tsc --noEmit`, `npx eslint src tests/e2e scripts/qa/build-ui-visual-audit.cjs`, `npm run test:e2e`, `npm run test:qa`.

Chụp một lượt mới mà không ghi đè bằng chứng gốc:

```sh
UI_AUDIT_OUTPUT="$PWD/docs/qa/evidence/ui-visual-rerun" npm run test:e2e -- tests/e2e/ui-visual-audit.spec.ts
node scripts/qa/build-ui-visual-audit.cjs --before docs/qa/evidence/ui-visual-audit/before --after docs/qa/evidence/ui-visual-rerun --output docs/qa/evidence/ui-visual-rerun-gallery
```

## Giới hạn

Tất cả dữ liệu là fixture tổng hợp; API đọc được whitelist và socket theo dõi chỉ nối peer giả lập. Không gửi báo cáo, sửa tài khoản, lấy GPS hay dùng dữ liệu cá nhân thật. Iframe Windy hiển thị nhãn fixture ngoại tuyến; ảnh không xác nhận dữ liệu/thao tác bản đồ live. Không kết luận backend persistence, AI correctness hoặc native-device behavior từ lượt kiểm tra này.

Các ngoại lệ tương phản của màu xanh/vàng Ant mặc định vẫn được ghi nhận trong test/`DESIGN.md`; đây không phải chứng nhận WCAG toàn bộ.

## Kiểm tra phạm vi chuẩn bị push

Theo yêu cầu push tiếp theo, chỉ đóng gói các sửa UI, fixture visual audit, builder và báo cáo này. Các chỉnh sửa auth/session/tracking độc lập vẫn giữ local; ảnh PNG, ZIP và gallery dung lượng lớn cũng giữ local, không đưa vào Git.

Đã kiểm tra riêng cây Git staged trong checkout cô lập: 414/414 unit tests; build, TypeScript và ESLint đạt; 291/291 fixture UI checks. E2E của cây này có 356 trường hợp: lượt đầu 340 đạt, 16 lỗi fixture do client tracking cũ dùng polling thay vì WebSocket. Fixture đã bổ sung trạng thái disconnected cho polling (abort kết nối, không đi ra server thật); chạy lại đủ 16 trường hợp lỗi đều đạt. Các số 420/424 ở trên thuộc working tree toàn bộ trước khi tách các thay đổi nghiệp vụ độc lập, không phải số test của commit UI.

Các thay đổi nghiệp vụ tồn tại trước audit được giữ nguyên, không được tự động đưa vào commit UI.

</details>
