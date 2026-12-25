# Thống kê Vietlott

Kết quả Mega 6/45 và Power 6/55, lấy từ trang kết quả của vietlott.vn và tự cập nhật mỗi tối bằng GitHub Actions.

- `scripts/update.mjs`: tải kỳ mới, kiểm tra rồi lưu
- `scripts/parse.mjs`: đọc trang kết quả và kiểm tra dữ liệu
- `data/*.json`: mỗi dòng một kỳ; `extra` là số đặc biệt của Power 6/55

Chạy trên máy: cài Node.js 20 trở lên, rồi gõ `node scripts/update.mjs`.

Các kỳ quay là ngẫu nhiên và độc lập. Thống kê chỉ để tham khảo, không dự đoán được kỳ sau.
