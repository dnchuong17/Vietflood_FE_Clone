# Native Ant Design V6 — hoàn tất control còn sót (rev 19)

## Phạm vi đã hoàn tất

- Theo dõi: ô mã xác minh dùng shared Ant Input; form giữ state cục bộ theo session, submit chuỗi nguyên văn và xóa sau submit. Giữ validation đúng 6 chữ số, số 0 đầu, autocomplete off và focus sau Enter. Không đổi store, namespace, quyền hoặc điều kiện consent/GPS.
- Cứu trợ: gỡ forced min-height 44px khỏi input/button trong toolbar. Giữ responsive grid, address clear-button clearance, draft/apply/reset, ngày và role scope.
- Bản đồ: Radio.Group/Radio.Button giữ lựa chọn overlay, font/border/radius mặc định Ant. Chỉ thêm flow wrapping/auto-height và floor theo token để đọc nhãn dài; giữ Switch và callbacks.
- Peer tracking localhost được tách sang `tests/e2e/tracking-fixture.ts`, không đổi giao thức. Hai spec tracking-consent và native-finish cùng dùng peer này.

## Số đo thực tế (390px light; các độ rộng/theme khác cũng đạt)

| Control | Trước | Sau |
|---|---:|---:|
| Radio overlay | 44px | 32px |
| Query / province / ward | 44px | 32px |
| DatePicker shells | 54px | 32px |
| Status / Apply | 32px | 32px |
| Mã xác minh | 44px | 32px |
| Nút xác minh | 32px | 32px |

Chiều cao native medium lấy từ Ant. Native small/large và các ngoại lệ nội dung nhiều dòng ở vòng trước vẫn giữ nguyên. Không áp palette/font/skin mới.

## Kiểm thử thực thi

- Unit: **426/426** (69 test files).
- Focused E2E: **116/116**, một lượt hoàn chỉnh sau sửa cuối (12 native control tests, 24 consent tests, 80 report-relief tests).
- Map visual/reflow + analytics: **16/16**, bao gồm text-only enlargement 2×; không phải chứng nhận browser zoom hay WCAG.
- Fixture QA: **291/291** (report relief 100, address 35, enhancement 109, chat 29, attachment confirm 18).
- Production build, TypeScript, ESLint và diff whitespace checks: đạt.
- Gallery: Chromium xác minh 30 cặp, filter tracking có 10 cặp, mở/decode ảnh và đóng dialog hoạt động.

Lượt thử đầu phát hiện Radio inline baseline tạo height 35px khi bỏ forced height; đã đổi nội dung về flex flow và đo lại về 32px. Một ca detail-route timeout trong lượt dừng sớm đã chạy lại, sau đó đạt trong lượt đầy đủ 116/116; không gán nguyên nhân không có bằng chứng. Fixture native đầu tiên gửi session code trực tiếp bị từ chối đúng state machine; test đã thực hiện request → pending → code như consent thật. Không nới state machine để test xanh.

## Bằng chứng

`docs/qa/evidence/native-ant-finish/gallery.html`: gallery tự chứa PNG trước/sau, **30 cặp control states** = ba nhóm × năm độ rộng (320/390/768/1024/1440px) × hai theme. Có 60 ảnh mỗi phase (viewport + crop), tổng 120 PNG.

`manifest.json` chứa metadata/số đo, text bounds và tên ảnh; không có candidate chữ đè hoặc button text escaping trong các ca sau sửa.

Dữ liệu tổng hợp localhost; iframe Windy có nhãn ngoại tuyến, chỉ kiểm URL/callback chứ không xác minh thời tiết live. Synthetic GPS nằm trong browser fixture; không truy cập GPS thiết bị hay backend thật. Không chứng nhận production deployment hoặc full-app regression của các thay đổi khác bằng bộ focused này.

## Lệnh tái chạy

```sh
npm test
npx tsc --noEmit
npx eslint src tests/e2e
NATIVE_UI_PHASE=after NATIVE_UI_OUTPUT="$PWD/docs/qa/evidence/native-ant-rerun" npm run test:e2e -- tests/e2e/ui-native-finish.spec.ts tests/e2e/tracking-consent.spec.ts tests/e2e/report-relief.spec.ts
npm run test:e2e -- tests/e2e/ui-visual-audit.spec.ts --grep map
npm run test:qa
```

Các thay đổi auth/tracking/overlap tồn tại trước rev 19 được giữ nguyên. Chưa commit/push/deploy trong lượt này theo plan đã duyệt.
## Xác minh riêng phạm vi publication

Sau yêu cầu push, đã tách phần UI/overlap và rev 19 khỏi các chỉnh sửa auth/chat độc lập. Cây staged được xuất sang checkout cô lập và chạy lại: **419/419 unit**, **160/160 E2E chức năng + detector**, **120/120 visual default/deep**, **291/291 fixture QA**; build, TypeScript và ESLint đạt. Các số 426/116 ở trên thuộc working tree toàn bộ trước khi tách phạm vi, không mô tả số test của commit được push.

Commit gồm code, tests và báo cáo; PNG/ZIP/gallery dung lượng lớn vẫn để local. Không khẳng định production đã deploy chỉ từ Git push.
