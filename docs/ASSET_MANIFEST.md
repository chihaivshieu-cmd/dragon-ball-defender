# ASSET MANIFEST — DRAGON BALL: TWO-SIDE DEFENDER

Báo cáo kiểm kê chi tiết toàn bộ tài nguyên trong `D:\GAME` sau khi giải nén các gói ZIP/RAR và phân tích từng sprite sheet (kích thước, alpha, hàng × cột, kích thước frame, FPS, giấy phép và trạng thái sử dụng).

---

## 1. HD VFX Sprite Sheets ĐÃ TÍCH HỢP VÀO GAMEPLAY (Non-Pixel, RGBA Transparent)

| Asset Name | Path (Structured) | Source | Sheet Size | Grid (Col×Row) | Frame Size | Frames | FPS | Loop | Alpha | License | Usage trong Game |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Energy Orb Loop | `assets/effects/energy/energy_orb_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 30 | Yes | RGBA | CC BY 4.0 | Tụ cầu năng lượng lõi khi tung **Chưởng Atomic** |
| Hover Pad Glow | `assets/effects/aura/hover_pad_glow_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 28 | Yes | RGBA | CC BY 4.0 | Vòng ánh sáng năng lượng dưới chân Goku |
| Ion Thruster | `assets/effects/punch/ion_thruster_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 40 | No (burst) | RGBA | CC BY 4.0 | Luồng xung lực tốc độ đúng hướng khi đấm trái/phải |
| Level Up Burst | `assets/effects/explosion/level_up_burst_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 61 | 36 | No | RGBA | CC BY 4.0 | Bùng nổ năng lượng vàng khi biến hình **Super Saiyan 1** & nâng cấp |
| Loading Ring | `assets/effects/energy/loading_ring_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 30 | Yes | RGBA | CC BY 4.0 | Vòng năng lượng xoay khi tụ chiêu |
| Notification Pulse | `assets/effects/energy/notification_pulse_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 32 | Yes | RGBA | CC BY 4.0 | Vòng cảnh báo đỏ khi Boss Frieza chuẩn bị tấn công / Kaioken |
| Plasma Bolt | `assets/effects/electricity/plasma_bolt_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 36 | Yes | RGBA | CC BY 4.0 | Tia điện cao áp bao quanh Goku khi biến hình & ở trạng thái **SSJ1** |
| Magic Missile | `assets/effects/projectile/magic_missile_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 32 | Yes | RGBA | CC BY 4.0 | Tia năng lượng tím phóng hai phía trong **Chưởng Atomic** |
| Fireball Projectile | `assets/effects/projectile/fireball_projectile_loop_sheet_2048.png` | Vinish.Dev | 2048×2048 | 8×8 | 256×256 | 64 | 32 | Yes | RGBA | CC BY 4.0 | Sẵn sàng cho kỹ năng đạn năng lượng mở rộng |
| Qi Aura Metal HD | `assets/effects/aura/Qi_Aura_Metal_sheet_8x4_512px.png` | Pixel Dreamer Studio | 4096×2048 | 8×4 | 512×512 | 32 | 30 | Yes | RGBA | Free Personal & Commercial | Hào quang Qi Anime 512px quanh Goku (SSJ1 / Charge) |
| Fire Loop HD | `assets/effects/aura/Fire_Loop_sheet_8x4_512x512px.png` | Pixel Dreamer Studio | 4096×2048 | 8×4 | 512×512 | 32 | 30 | Yes | RGBA | Free Personal & Commercial | Hào quang lửa đỏ 512px khi kích hoạt **Kaioken** |
| Explosion HD | `assets/effects/explosion/Explosion_sheet_8x4_512x512px.png` | Pixel Dreamer Studio | 4096×2048 | 8×4 | 512×512 | 27 | 30 | No | RGBA | Free Personal & Commercial | Hiệu ứng nổ 512px khi tiêu diệt quái & bùng nổ Atomic |
| Fireball Orange Hit HD | `assets/effects/punch/Fireball_Orange_Hit_sheet_8x5_512x512px.png` | Pixel Dreamer Studio | 4096×2560 | 8×5 | 512×512 | 38 | 36 | No | RGBA | Free Personal & Commercial | Hit spark / va chạm 512px khi đấm trúng quái & phản công Boss |
| Fireball Orange Fly HD | `assets/effects/projectile/Fireball_Orange_Fly_sheet_8x4_512x256px.png` | Pixel Dreamer Studio | 4096×1024 | 8×4 | 512×256 | 32 | 30 | Yes | RGBA | Free Personal & Commercial | Sóng năng lượng bay ngang khi đấm mạnh / Boss counter |

---

## 2. Gói Tài Nguyên Đã Giải Nén Nhưng KHÔNG Dùng Làm Nhân Vật (Do Là Pixel Art)

- **`Sprite Sheet.rar`** (đã giải nén tại `assets/extracted/Sprite_Sheet/`, 1.174 PNG): Chứa các sprite nhân vật Goku, Vegeta, Frieza, Broly, Piccolo kích thước ~32px (phong cách **Pixel Art GBA** đặt trong khung 200×200). **Không sử dụng cho nhân vật chính** theo đúng yêu cầu *"Không Pixel Art"*.
- **`PixelFX-Power-Effects-Free-Sample.zip`** (đã giải nén tại `assets/extracted/PixelFX-Power-Effects-Free-Sample/`, 31 PNG): Các hiệu ứng `32×32` và `64×64` phong cách pixel art — giữ nguyên làm kho dự phòng, ưu tiên dùng bộ **HD 256px & 512px** ở trên để đồng nhất phong cách Anime HD.
- **`PixelDreamer_Free_2D_Game_VFX/Pixel_Art_64px/`**: Các hiệu ứng 64px pixel art — không dùng, chỉ dùng nhánh `HD_512px` và `Xianxia_HD_512px`.

---

## 3. Tài Nguyên Nhân Vật & Background Hiện Có

| Asset Name | Path | Format | Resolution | Status |
|---|---|---|---|---|
| Goku Base Idle (Static) | `assets/characters/goku/base/idle.png` | PNG (RGBA) | 234×548 | Ảnh đơn tạm thời (từ `gukutocden.jpg`) — chờ sprite sheet 6–8 frame HD |
| Goku Base Punch (Static) | `assets/characters/goku/base/punch.png` | PNG (RGBA) | 1920×2878 | Ảnh đơn tạm thời (từ `tuthechiendaau.jpg`) — chờ sprite sheet 6–8 frame HD |
| Goku SSJ1 Idle (Static) | `assets/characters/goku/ssj1/idle.png` | PNG (RGBA) | 234×548 | Ảnh đơn tạm thời — chờ sprite sheet SSJ1 HD |
| Goku SSJ1 Punch (Static) | `assets/characters/goku/ssj1/punch.png` | PNG (RGBA) | 1920×2878 | Ảnh đơn tạm thời — chờ sprite sheet SSJ1 HD |
| Goku SSJ1 Splash | `assets/characters/goku/ssj1/splash.jpg` | JPG | 1920×1080 | Splash biến hình SSJ1 & icon nút Skill 3 |
| Frieza Soldier / Elite / Saibaman | `assets/enemies/*/idle.png` | PNG (RGBA) | 765×1655 | Quái thường tách nền từ `linh.jpg` |
| Boss Frieza Final Form | `assets/bosses/frieza/frieza.png` | PNG (RGBA) | 703×880 | Boss ải 10 |
| Planet Namek Stage | `assets/backgrounds/namek_stage.jpg` | JPG | 1376×768 | Background chiến trường & Main Menu |
| Chưởng Atomic Icon | `assets/skills/atomic_icon.png` | PNG (RGBA) | 1024×1024 | Icon nút tròn kỹ năng 1 (`Atomic`) |

---

## 4. Báo Cáo Chính Xác Tài Nguyên Goku 2D Animation HD Còn Thiếu

Hiện tại trong `D:\GAME` **chưa có bộ sprite sheet Goku 2D Anime HD (512–768px/frame, không pixel art)**. Các file cần bổ sung để hoàn thiện 100% animation đa frame (chỉ cần chép vào đúng thư mục và điền `cols`, `rows`, `frames` trong `animations.json` là game tự chạy ngay):

- **Goku Base (`assets/characters/goku/base/`)**:
  - `idle/` — 6–8 frame loop (thở, tóc & đai áo chuyển động nhẹ)
  - `turn_left/` & `turn_right/` — 3–5 frame quay hướng trái/phải
  - `punch_left/` & `punch_right/` — 6–8 frame đấm riêng biệt trái/phải (đánh dấu `hitFrame`)
  - `hit/` — 3–5 frame nhận sát thương
  - `skill/` — 8–12 frame tụ năng lượng & phóng Chưởng Atomic / Kamehameha
  - `victory/` — 5–8 frame tư thế chiến thắng
- **Goku Super Saiyan 1 (`assets/characters/goku/ssj1/`)**:
  - `idle/`, `punch_left/`, `punch_right/`, `transformation/` (8–12 frame biến hình tóc vàng), `skill/`

---

## 5. Hướng Dẫn Thêm Nhân Vật Mới Về Sau

1. Tạo thư mục `assets/characters/<ten_nv>/base/` (và `<ten_nv>/ssj1/` nếu có biến hình).
2. Đặt các sprite sheet PNG trong suốt (cùng kích thước frame, chân nhân vật cùng điểm neo `anchor: { x: 0.5, y: 1.0 }`) và tạo file `animations.json` theo mẫu của `assets/characters/goku/base/animations.json`.
3. Đăng ký thông số nhân vật mới trong `src/data/characters.js` (tên, chỉ số cơ bản, danh sách kỹ năng, đường dẫn `animationsJson`). `CharacterAnimationController` sẽ tự động tải và vận hành toàn bộ trạng thái mà không cần sửa `GameEngine`.
