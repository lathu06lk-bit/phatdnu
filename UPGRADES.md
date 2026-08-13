# Phat-Craft — Nâng cấp trải nghiệm Mobile & Desktop

## 🆕 Bản mở rộng: Lưu thế giới & Thú cưng nâng cao
- **Sửa lỗi mất tiến trình thế giới khi tải lại trang.** Trước đây world chỉ lưu qua `worldSeed`
  nên cây đã chặt, đá đã đào, ruộng đã cày, hạt đã gieo, rương chiến lợi phẩm từ Boss... đều bị
  "hồi sinh" mỗi khi tải lại trang — chỉ nhân vật/đồ/level là giữ được. Giờ engine theo dõi từng ô
  đã thay đổi (`dirtyTiles`) và lưu một bản diff nhỏ gọn trong save, áp lại đúng vị trí khi tải —
  nông trại, khu vực đã đào, rương đã hiện vẫn y nguyên sau khi refresh hay đóng/mở lại game.
- **Đặt tên thú cưng**: bấm nút 🐾 trên toolbar để mở bảng Thú Cưng, có nút "✏️ Đổi tên" — tên tùy
  chỉnh hiện trên khung HUD, toast, và số liệu bay lên khi lên cấp.
- **Cho thú cưng ăn để tăng gắn kết**: nút "🍖 Cho ăn" trong bảng Thú Cưng dùng món ăn tốt nhất
  trong túi đồ, cho thú cưng thêm XP ngay lập tức (không cần chờ đánh quái) — cách chủ động hơn để
  nuôi lớn thú cưng. Thành tựu mới "Người Bạn Thân Thiết" khi cho ăn đủ 10 lần.
- **Thú cưng tiến hóa ở cấp 10**: tăng vĩnh viễn +60% sát thương, có hào quang vàng nhẹ nhàng quanh
  thân và biểu tượng 👑 trên đầu + trên khung HUD. Thành tựu mới "Tiến Hóa Hoàn Mỹ".
- **Cài đặt đồ họa (Cao/Thấp)** trong Settings: chọn "Mượt (Thấp)" để giảm ~55% số lượng hạt hiệu
  ứng (particle) — hữu ích cho máy yếu hay bị giật lag, đặc biệt khi đánh boss/hiệu ứng dày đặc.

## Chưa làm (gợi ý cho lần sau)
- Lưu luôn các thay đổi trên world đã xong (xem mục trên) — vẫn còn: nén dữ liệu diff tốt hơn nếu
  người chơi đào/trồng trên diện rất rộng (hiện dùng mảng phẳng, đủ dùng cho phiên chơi thông thường).
- Gamepad support.
- Thêm sinh vật/biome hoàn toàn mới.
- Thú cưng "tiến hóa" hình dạng pixel-art riêng (hiện chỉ đổi màu hào quang + icon vương miện, chưa
  vẽ lại sprite).

## 🐞 Fix quan trọng
- **Chế tạo vũ khí & giáp giờ dùng được ngay.** Trước đây chế tạo xong Kiếm Gỗ/Kiếm Sắt/Cung/Súng/
  Đũa Phép/Nón/Giáp/Nhẫn... vẫn chỉ nằm im trong túi đồ, phải tự mở Inventory rồi bấm vào mới
  trang bị được — nhiều người không biết nên tưởng đồ "không dùng được". Giờ **chế tạo xong là tự
  động trang bị luôn**, có toast (🗡️ vũ khí / ⛑️ nón / 🛡️ giáp / 💍 trang sức) xác nhận, sẵn sàng
  chiến đấu ngay. Riêng rìu/cuốc/cào/búa (công cụ, không phải vũ khí) thì **không** tự trang bị đè
  lên vũ khí đang cầm, để không làm gián đoạn combat khi bạn chỉ đang chế cuốc để đi đào.
- Sửa luôn lỗi liên quan: thanh Kiếm huyền thoại (phần thưởng đánh Boss) trước đây bị thiếu trong
  danh sách vật phẩm có thể trang bị nên bấm vào không có tác dụng gì — giờ trang bị bình thường.
- **Nhặt đồ / nhận thưởng cũng tự động trang bị.** Không chỉ chế tạo — vũ khí & giáp rơi ra từ quái,
  rương báu, phần thưởng nhiệm vụ NPC, và thanh Kiếm huyền thoại thưởng khi hạ Boss giờ cũng tự
  động mặc/cầm lên ngay khi nhặt được, có toast xác nhận y như khi chế tạo. Để tránh việc một món
  đồ thường (common) từ quái yếu vô tình "đá" mất giáp/kiếm xịn bạn đang mặc, phần tự-trang-bị khi
  NHẶT (khác với khi CHẾ TẠO) chỉ áp dụng nếu ô đó đang trống hoặc món mới có độ hiếm bằng/cao hơn
  món đang mặc.
- **Sửa lỗi mất tiến trình khi tải lại trang.** Trước đây `loadSave()` luôn `return false`
  nên dữ liệu autosave không bao giờ được đọc lại. Giờ `autoSave()` lưu đầy đủ player + seed
  thế giới + thời gian, và `loadSave()`/`continueGame()` khôi phục lại chính xác. Lưu ý: vì
  world được tái tạo từ seed (deterministic) chứ không lưu từng ô đã đào, các tài nguyên bạn
  đã khai thác trước đó sẽ hồi lại — nhưng nhân vật, đồ, level, XP, kỹ năng, thành tựu thì giữ
  nguyên 100%.
- Game giờ tự lưu khi bấm Pause, khi chuyển tab (`visibilitychange`) và trước khi đóng trang
  (`beforeunload`), không chỉ theo chu kỳ 30s như trước.
- Màn hình Start hiện nút **↻ CONTINUE** nếu có save, nút PLAY cũ chuyển thành "New Game".

## 🖥️ Desktop
- **Điều khiển chuột**: click trái để tấn công theo hướng con trỏ (không chỉ theo phím WASD
  cuối cùng nữa).
- **Zoom bằng lăn chuột** (`wheel` event), giới hạn 0.6x–2.2x mức zoom mặc định.
- **Nút Fullscreen** cạnh nút Pause + trong Settings.
- Chặn menu chuột phải trên canvas (`contextmenu`) để không phá trải nghiệm khi click nhanh.

## 📱 Mobile / PWA
- Thêm `manifest.json` + icon 192/512px + các meta tag Apple → có thể **"Add to Home Screen"**
  và chạy như app native (ẩn thanh địa chỉ trình duyệt).
- Thêm **Service Worker** (`public/sw.js`) cache lại trang để chơi được cả khi mất mạng.
- Thêm `viewport-fit=cover` + biến CSS `--safe-top/bottom/left/right` (dựa trên
  `env(safe-area-inset-*)`) — joystick, nút tấn công, toolbar giờ không bị tai thỏ/thanh cử chỉ
  che mất trên iPhone/Android viền cong.
- **Rung phản hồi (haptics)** qua `navigator.vibrate()` khi bị đánh trúng, mine vỡ đá, hoặc boss
  gầm — chỉ kích hoạt khi thiết bị hỗ trợ và không tắt tiếng.
- Nút toolbar mobile to hơn (36px → 40px) và có hiệu ứng nhấn (`active:scale-90`) để dễ bấm hơn.

## ⚙️ Cả hai nền tảng
- **Settings menu mới**: chỉnh âm lượng (slider), tắt/bật tiếng, toggle fullscreen — mở được từ
  màn hình Start lẫn khi Pause. Lưu lựa chọn vào `localStorage` nên nhớ giữa các lần chơi.
- Âm lượng & mute giờ áp dụng cho toàn bộ `audio.ts` (mọi SFX đều nhân với `masterVolume`).

## 🎒 Hotbar (mới)
- Thanh **Hotbar 9 ô** hiện cố định ở giữa cạnh dưới màn hình khi đang chơi (tự ẩn khi mở
  Inventory/Craft/Skills/hội thoại), ánh xạ trực tiếp tới 9 ô đầu tiên trong túi đồ.
- Nhấn phím **1-9** (desktop) hoặc chạm vào ô trên Hotbar (mobile) để dùng/trang bị vật phẩm
  ngay lập tức — dùng chung logic `useItem()` với bảng Inventory (ăn nếu là thức ăn, trang bị
  nếu là vũ khí/giáp).

## Chưa làm (gợi ý cho lần sau)
- Lưu luôn các thay đổi trên world (cây đã chặt, đá đã đào) — cần nén dữ liệu vì world 120×120 ô.
- Gamepad support.
- Menu chọn chất lượng đồ họa (giảm particle) cho máy yếu.

## 📖 Cốt truyện & Nhân vật (mới)
- **Đặt tên nhân vật**: khi bấm "New Game"/"Play" sẽ hiện ô nhập tên trước khi vào game.
  Tên được lưu trong save và hiển thị ở góc trên bên trái HUD.
- **4 NPC cố định có cốt truyện nối tiếp nhau**, luôn xuất hiện gần điểm xuất phát bất kể seed
  thế giới nào: Trưởng Lão Bân → Thợ Rèn Kiên → Thương Nhân Lam → Hiệp Sĩ Vũ.
  - Mỗi NPC giao một nhiệm vụ (mang gỗ/quặng sắt/pha lê), nhiệm vụ cuối là đánh bại Rồng Boss.
  - Nhấn **T** (hoặc nút "💬 Nói chuyện" hiện ra khi đứng gần trên mobile) để mở hội thoại.
  - Icon `!` màu vàng nổi trên đầu NPC khi có nhiệm vụ, chuyển `✓` xanh khi đủ điều kiện trả,
    và dấu chấm mờ khi nhiệm vụ đã xong.
  - Hoàn thành toàn bộ chuỗi mở khóa thành tựu "👑 Người Hùng Của Làng".
- **Nút Lưu Game thủ công**: trong màn hình Pause có nút "💾 LƯU GAME" (bên cạnh autosave có sẵn),
  hiện chữ "✓ ĐÃ LƯU!" xác nhận trong 1.8 giây.

## 🆕 Bản mở rộng: Cốt truyện & Linh Dược
- **2 chương cốt truyện mới sau khi hạ Rồng**: Nhà Giả Kim Elara (dạy pha chế Linh Dược Cổ Đại)
  → Nữ Hoàng Băng Giá (chương cuối, yêu cầu đánh bại Titan Băng hoặc Chúa Tể Bóng Tối để có
  cái kết thật sự "huyền thoại").
- **Hệ thống Bình/Linh Dược mới**: Bình Máu (hồi máu), Bình Tốc Độ, Bình Sức Mạnh (buff tạm thời
  15 giây), và Linh Dược Cổ Đại (hồi đầy máu + cả 2 buff cùng lúc 20 giây) — pha chế tại bếp lửa
  (campfire) bằng nguyên liệu đá quý đã có sẵn trong game.
- **3 thành tựu mới**: Nhà Giả Kim (pha chế bình đầu tiên), Chinh Phục Bóng Tối (hạ Titan
  Băng/Chúa Tể Bóng Tối), Huyền Thoại Bất Tử (hoàn thành toàn bộ cốt truyện mở rộng).
- **Chọn màu áo nhân vật**: màn hình đặt tên giờ có 4 màu để chọn trước khi vào game, lưu trong
  save và hiển thị luôn trên nhân vật.

## Chưa làm (bỏ do giới hạn thời gian — gợi ý cho lần sau)
- Thêm sinh vật/biome hoàn toàn mới.
- Đặt tên riêng cho thú cưng.
- Thú cưng "tiến hóa" hình dạng ở mốc cấp cao (ví dụ cấp 10).
- Vật phẩm vuốt ve/cho ăn để tăng bond thay vì chỉ nhận XP từ đánh quái.

## 🐾 Thú cưng đồng hành (mới)
- **Cách nhận**: nói chuyện lần đầu với Trưởng Lão Bân (villager đầu tiên gặp trong game) sẽ
  ngẫu nhiên tặng 1 trong 3 thú cưng: 🦊 Cáo Lửa, 🐺 Sói Bạc, 🐲 Rồng Con — kèm hiệu ứng particle,
  toast, và số liệu bay lên trên đầu nhân vật.
- **Di chuyển**: bám theo người chơi với offset mượt theo hướng đang quay mặt, tự "bắt kịp" nếu bị
  bỏ lại quá xa (ví dụ vướng vật cản), có **trail hạt lấp lánh** theo màu riêng từng loại thú khi
  đang di chuyển.
- **Chiến đấu**: tự phát hiện quái trong bán kính ~42-46px quanh nó, tự xông vào tấn công (không
  cần điều khiển), gây sát thương + knockback + số damage bay lên, quái chết vẫn rớt đồ/thêm điểm/XP
  như bình thường.
- **Lên cấp**: mỗi lần hạ quái thú cưng nhận XP riêng, đủ mốc thì lên cấp (sát thương tăng dần theo
  cấp), có hiệu ứng + âm thanh + toast riêng khi lên cấp.
- **HUD**: khung nhỏ góc trên phải hiển thị tên + cấp độ + thanh XP của thú cưng.
- **Lưu game**: loại thú, cấp độ, XP được lưu trong save của người chơi (dùng chung cơ chế autosave
  sẵn có, không cần đổi định dạng save).
- **2 thành tựu mới**: "Bạn Đồng Hành" (nhận thú cưng lần đầu), "Tri Kỷ" (thú cưng đạt cấp 5).
