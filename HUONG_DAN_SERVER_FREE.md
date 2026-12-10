# HƯỚNG DẪN TẠO SERVER RIÊNG MIỄN PHÍ 24/7 (PC + ĐIỆN THOẠI)

Dự án đã được cấu hình sẵn **Cảm ứng Mobile (chạm nửa trái/phải để đấm)**, **PWA (cài ra màn hình chính điện thoại)**, **`.gitignore` gọn nhẹ**, và nút **`CAP_NHAT.bat` 1-click**.

---

## BƯỚC 1: Tạo kho lưu trữ miễn phí trên GitHub (chỉ làm 1 lần, mất 1 phút)
1. Vào https://github.com/new (đăng nhập tài khoản GitHub miễn phí).
2. Đặt tên repo: **`dragon-ball-defender`** (chọn **Public** để dùng GitHub Pages miễn phí; hoặc **Private** nếu dùng Cloudflare Pages).
3. Bấm **Create repository**, sau đó copy đường link HTTPS có dạng:
   `https://github.com/<ten-tai-khoan>/dragon-ball-defender.git`

## BƯỚC 2: Nháy đúp `CAP_NHAT.bat` trong thư mục `D:\GAME`
1. Lần đầu chạy, dán đường link repo bạn vừa copy ở Bước 1 rồi nhấn **Enter**.
2. Script sẽ tự động đẩy toàn bộ game lên GitHub (đã tự lọc bỏ file `.zip`/`.rar` nặng).

## BƯỚC 3: Bật link chơi game miễn phí 24/7 (chọn 1 trong 2 cách)

### Cách A — GitHub Pages (Nhanh nhất, không cần tạo thêm tài khoản)
1. Trong repo GitHub vừa tạo, vào **Settings → Pages**.
2. Ở mục **Build and deployment → Branch**, chọn **`main`** và thư mục **`/ (root)`**, rồi bấm **Save**.
3. Chờ ~30 giây, bạn sẽ có link chơi game vĩnh viễn:
   `https://<ten-tai-khoan>.github.io/dragon-ball-defender/`

### Cách B — Cloudflare Pages (Nhanh, hỗ trợ cả repo Private)
1. Vào https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**.
2. Chọn repo `dragon-ball-defender`, để trống lệnh build, bấm **Save and Deploy**.
3. Bạn nhận ngay link `https://dragon-ball-defender.pages.dev`.

---

## CÁCH CẬP NHẬT VỀ SAU (1 CLICK)
- Mỗi lần bạn và mình sửa đồ họa / giao diện / thêm nhân vật trên máy tính:
- Chỉ cần nháy đúp **`CAP_NHAT.bat`** → chờ 20–30 giây → **điện thoại của bạn và bạn bè chỉ cần tải lại trang là tự động có bản mới nhất!**

## CÁCH CÀI NHƯ APP TRÊN ĐIỆN THOẠI
- **iPhone (Safari)**: Mở link game → bấm nút **Chia sẻ (Share)** → chọn **Thêm vào Màn hình chính (Add to Home Screen)**.
- **Android (Chrome)**: Mở link game → bấm menu **⋮** → chọn **Cài đặt ứng dụng / Thêm vào màn hình chính**.

## MẸO TEST NHANH QUA WI-FI NHÀ (KHÔNG CẦN ĐẨY LÊN MẠNG)
- Nháy đúp **`PLAY.bat`** trên máy tính, xem dòng **`Tren dien thoai (cung Wi-Fi): http://192.168.x.x:8090`** rồi mở đúng địa chỉ đó trên điện thoại cùng Wi-Fi để test ngay lập tức!
