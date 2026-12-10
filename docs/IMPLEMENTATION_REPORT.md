# UI REDESIGN & IMPLEMENTATION REPORT (V3.0)

## 1. Các lỗi giao diện đã khắc phục triệt để
- **Upgrade Screen (`SAIYAN ARMORY — POWER EVOLUTION CENTER`)**:
  - Sửa hoàn toàn lỗi bóp chiều rộng card và xuống dòng từng chữ bằng lưới `225px minmax(0, 1fr) 310px` ở `>=1200px`, tự động chuyển sang 2 cột (`195px minmax(0, 1fr)`) ở `1024–1199px` và thanh ngang 1 cột ở `<820px` / Mobile.
  - Khắc phục tràn ngang (`overflow-x: hidden`, `min-width: 0` trên toàn bộ grid items) — nút **Quay lại**, **Gold Counter** và **Right Character Preview** hiển thị trọn vẹn, không bị cắt cạnh phải.
  - Bổ sung **Chỉ số Sức mạnh (Power Level)** tính động theo nâng cấp & dạng biến hình, hỗ trợ di chuột vào từng dạng Saiyan để xem trước trực tiếp (Base, SSJ1, SSJ2, SSJ3, SSJ4, SSG Red, SSB Blue, Ultra Instinct).
- **Hệ thống Tiến hóa Super Saiyan 7 Cấp (Giữ trạng thái đến cuối trận)**:
  - Biến hình **SSJ1 → SSJ2 → SSJ3 → SSJ4 → SSG Red → SSB Blue → Ultra Instinct** duy trì **vĩnh viễn đến hết màn chơi** (không bị hết giờ tụt về Base giữa trận).
  - Nút Skill 3 tự động hiển thị tên, màu vòng năng lượng và lượng Ki của cấp biến hình kế tiếp (`SSJ 1`, `SSJ 2`, `SSG RED`, `SSB BLUE`, `ULTRA INSTINCT`, `MAX`).
- **Level-Up Cinematic theo từng nhánh**:
  - Có khóa chống double-click (`isPurchasing`), đổi màu chủ đạo theo nhánh (**Sinh lực**: Đỏ/Hồng, **Sức mạnh**: Cam/Vàng, **Kỹ năng**: Cyan, **Super Saiyan**: Màu hào quang đúng dạng tiến hóa), chạy hiệu ứng 61-frame `level_up_burst` + 64-frame `plasma_bolt` trực tiếp trên Canvas.

## 2. Báo cáo trung thực về Model 3D (Three.js / GLB)
- Hiện tại trong thư mục dự án `D:\GAME` **chưa có file model 3D Goku `.glb`/`.gltf` có xương (rigged skeleton & animations)**.
- Theo đúng nguyên tắc không giả lập ảnh tĩnh thành 3D giả, hệ thống vẫn sử dụng bộ sprite 2D HD riêng biệt cho cả **8 trạng thái (Base + 7 cấp Saiyan)** kết hợp hoạt ảnh thở/đấm/hitstop/zoom-punch/aura HD 512px, và giữ kiến trúc sẵn sàng để cắm thêm renderer Three.js khi bạn bổ sung file `.glb` Goku hợp lệ.
