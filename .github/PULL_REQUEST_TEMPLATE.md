## Mô tả thay đổi
<!-- Mô tả ngắn gọn tính năng mới, sửa lỗi hoặc cải tiến -->

## Loại thay đổi
- [ ] Feature (tính năng mới)
- [ ] Bugfix (sửa lỗi)
- [ ] Refactor / Chore (tối ưu mã nguồn, cấu hình)
- [ ] Database Migration (có thêm EF Core migration)

## Kiểm tra trước khi merge
- [ ] Backend build thành công (`dotnet build backend/LibraryManagementSystem_BE.csproj`)
- [ ] Frontend lint & test pass (`cd frontend && npm run lint && node --test tests/*.test.mjs`)
- [ ] Không commit file `.env` hoặc thông tin nhạy cảm
- [ ] Đã cập nhật `.env.example` / `.env.docker.example` nếu có thêm biến môi trường mới
