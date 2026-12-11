# MotionLab AI — Photo to Video

Ứng dụng web biến ảnh tĩnh thành video AI bằng **MiniMax Video-01** trên Replicate.

## Chạy local
1. Cài Node.js 20+.
2. Chạy `npm install`.
3. Tạo file `.env.local`:
   ```env
   REPLICATE_API_TOKEN=r8_your_token_here
   ```
4. Chạy `npm run dev`, mở http://localhost:3000.

## Deploy
Deploy repository này lên Vercel, sau đó thêm biến môi trường `REPLICATE_API_TOKEN` trong Project Settings → Environment Variables rồi redeploy.

## Cách dùng
- Chọn ảnh JPG/PNG/WebP.
- Nhập chuyển động mong muốn (có thể viết tiếng Việt).
- Nhấn Tạo video. Ảnh được co/ nén ngay trên trình duyệt để gửi dưới dạng data URL.
- Máy chủ tạo tác vụ trên Replicate và giao diện tự kiểm tra trạng thái; video hoàn tất có thể xem và tải MP4.

## Chi phí & API
Cần tài khoản Replicate và API token. Model MiniMax Video-01 được tính phí theo video đầu ra; xem giá hiện hành tại https://replicate.com/minimax/video-01. API token chỉ được lưu ở biến môi trường server, không đưa vào trình duyệt hoặc Git.

## Bảo mật
Không commit `.env.local` hoặc API token. Bản mẫu chưa có đăng nhập, giới hạn lượt dùng hay lưu trữ lịch sử video lâu dài; nên bổ sung các lớp này trước khi mở công khai.
