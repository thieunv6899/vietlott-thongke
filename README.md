# Thống kê Vietlott

Web tĩnh xem kết quả và thống kê Mega 6/45, Power 6/55. Không phải trang chính thức của Vietlott.

- `index.html`: toàn bộ giao diện web
- `scripts/update.mjs`: tải dữ liệu mới, kiểm tra rồi lưu; GitHub Actions chạy mỗi tối
- `scripts/bo-sung.json`: 197 kỳ Mega đầu tiên và 1 kỳ Power mà kho nguồn thiếu hoặc sai
- `data/*.json`: mỗi dòng một kỳ; `extra` là số đặc biệt của Power 6/55

Dữ liệu: [vietvudanh/vietlott-data](https://github.com/vietvudanh/vietlott-data) (giấy phép MIT, © vietvudanh).

Các kỳ quay là ngẫu nhiên và độc lập. Thống kê chỉ để tham khảo, không dự đoán được kỳ sau.
