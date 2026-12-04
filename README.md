# Mê Truyện Các — Nền Tảng Đọc & Sáng Tác Truyện Chữ

Dự án Web Truyện Chữ hiện đại xây dựng trên nền tảng **TanStack Start + React 19 + Tailwind CSS v4 + Supabase**.

## Tính năng chính

- **Khám phá & Đọc truyện chữ**:
  - Trang chủ tâm điểm đề cử, bảng xếp hạng lượt đọc, truyện mới cập nhật chương, truyện đã hoàn thành (Full) và phân loại 14 thể loại (*Tiên Hiệp, Huyền Huyễn, Đô Thị, Ngôn Tình, Kiếm Hiệp, Hệ Thống...*).
  - Trình đọc truyện chữ tuỳ biến chuyên sâu: 5 chế độ màu nền (*Vàng Cổ Điển Sepia, Trắng Sáng, Xanh Dịu Mắt, Đêm Mực, Đen OLED*), 4 phông chữ sách in, tuỳ chỉnh cỡ chữ, giãn dòng, khổ trang và phím tắt chuyển chương (`←` / `→`).
  - Tủ truyện cá nhân & Lịch sử đọc tự động đồng bộ giữa trình duyệt và Supabase.
  - Chấm điểm 1–5 sao và Bình luận thời gian thực (Supabase Realtime).
- **Studio Tác Giả & Quản Trị (`/admin`)**:
  - Đăng ký quyền Tác giả / Dịch giả (`/apply`) và trang xét duyệt dành cho Admin (`/admin-applications`).
  - Tạo/chỉnh sửa truyện, tải ảnh bìa trực tiếp lên Supabase Storage (`novel-covers`), quản lý quyển/chương, tự động đếm số chữ từng chương và lưu bản nháp/xuất bản.

## Cài đặt & Khởi chạy

1. **Cài đặt thư viện**:
   ```bash
   npm install
   ```

2. **Khởi tạo Database Supabase**:
   - Mở SQL Editor trên Supabase Dashboard của project (`vmyrmzuiaavoyjtlzuae`).
   - Sao chép toàn bộ nội dung file [`supabase/schema_full.sql`](./supabase/schema_full.sql) và nhấn **Run**.
   - Tài khoản đầu tiên đăng ký tại `/login` sẽ tự động được cấp quyền **Admin + Tác giả**.

3. **Chạy môi trường phát triển**:
   ```bash
   npm run dev
   ```

4. **Build sản phẩm**:
   ```bash
   npm run build
   ```
