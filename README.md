# Thiệp cưới Thành Đạt & Tố Uyên — NHÀ GÁI

Bản riêng dựa trên ZIP đang dùng và CSS/JS của bản FIX RSVP & Typography trước đó (ZIP mới thiếu hai thư mục này). Không thay đổi project hoặc Apps Script nhà trai.

**LƯU Ý TRƯỚC KHI GỬI THIỆP:** Đồ họa `docs/assets/images/thiep-cuoi.webp` và `wedding-share.png` vẫn là thiết kế cũ: Lễ thành hôn ngày 03/01/2027, 09h tại tư gia, tiệc 11h tại Nhà Văn Hoá, thôn Vĩnh Lợi, xã Vĩnh Định, Quảng Trị. Chưa có thông tin/thiết kế tiệc nhà gái nên không tự sửa nội dung. Hãy thay artwork và banner nhà gái nếu khác. Giữ kích thước 1521 × 5414 của artwork và vị trí các vùng tương tác, nếu không phải căn lại CSS. Banner cũ 1201 × 631; nếu thay kích thước/định dạng hãy cập nhật thẻ OG trong index.html. Map tạm thời chưa có URL để tránh chỉ nhầm địa điểm. QR giữ cả hai, mặc định cô dâu.

## 1. Google Sheets nhà gái
https://docs.google.com/spreadsheets/d/15Jd6wGFIUC7HQQ4mnd8R_GZ0udPYa9_C1TvRwFPGpzA/edit

Mở đúng file nhà gái > Tiện ích mở rộng > Apps Script. Dán toàn bộ `google-apps-script/Code.gs` vào Code.gs, lưu, chọn `setupWedding` rồi Run/cấp quyền. Hàm tự tạo tiêu đề cho hai tab đang trống và giữ dữ liệu cũ nếu đúng cấu trúc. Không chạy trong project Apps Script nhà trai. Deploy > New deployment > Web app > Execute as Me > Anyone > Deploy. Copy URL /exec mới, mở URL kèm `?action=health` để kiểm tra phải có `ok:true`, `version:"wedding-v6-nha-gai"`, `site` đúng URL nhà gái bên dưới. Không dùng URL /exec của nhà trai.

## 2. Visual Studio Code
Mở thư mục project mới. Chép bốn file font gốc từ thư mục assets/fonts của nhà trai vào `docs/assets/fonts` theo README.txt (các font không được đóng gói lại). Mở `docs/js/config.js`, dán URL /exec mới vào `apiUrl`. Điền `mapUrl` của tiệc nhà gái sau khi xác nhận. Mở `docs/index.html` bằng Live Server, thêm `?demo=1` để test UI không ghi Sheet. Nếu chưa có URL API, demo mở khi không có id. Nhạc vẫn thử phát sau intro và tăng âm lượng; Chrome/Safari có thể chặn đến lần tương tác đầu tiên.

## 3. Tạo repository GitHub riêng
Tên đề xuất: `nguyentienthanhdat-nguyenphamtouyen-nha-gai` (chưa tạo trên GitHub). Tạo repo Public mới, trống (không README), trong tài khoản Wickdy13-STEM. Không sử dụng repo nhà trai. Chạy từ thư mục project mới:

```bash
git init
git add docs README.md .gitignore
git commit -m "Wedding invitation - nha gai"
git branch -M main
git remote add origin https://github.com/Wickdy13-STEM/nguyentienthanhdat-nguyenphamtouyen-nha-gai.git
git push -u origin main
```

Settings > Pages: Deploy from a branch > main > /docs > Save. Kiểm tra Actions thành công và mở https://wickdy13-stem.github.io/nguyentienthanhdat-nguyenphamtouyen-nha-gai/. Nếu chọn repo tên khác, sửa SITE trong Code.gs và URL og:image trong index.html tương ứng, chạy generateGuestLinks, Deploy New version. Chỉ đưa docs lên GitHub, không đăng danh sách khách mời, không công khai Sheet. Kiểm tra quyền sử dụng font/nhạc trước khi đăng công khai.

## 4. Kiểm tra trước khi gửi hàng loạt
Nhập một tên thử vào cột B (NAME) tab DANH SÁCH. onEdit tự tạo link C, token D, giới hạn 3 ở E. Nhập nhiều tên cùng lúc cũng được. Mở link thử, xác nhận 2 người, kiểm tra tab XÁC NHẬN THAM GIA nhà gái có đúng dữ liệu. Gửi lại 3 người: cập nhật dòng cũ. Xác nhận thử link nhà trai vẫn hoạt động riêng. Không gửi link thật cho khách đến khi artwork, ngày giờ và địa điểm nhà gái đã đúng. Không đổi token đã gửi.

Bản này chưa được triển khai lên GitHub hoặc Apps Script thật; cần thực hiện bước 1–3 một lần. Không cần sửa lại code khi nhập khách mới. Các ứng dụng nhắn tin có thể không hiển thị preview dù OG đúng.
