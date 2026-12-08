# Đường Việt

Ứng dụng React + Vite ôn lý thuyết lái xe Việt Nam. Chạy tĩnh, không cần API hay tài khoản.

```powershell
npm.cmd install
npm.cmd run dev
```

Build bằng `npm.cmd run build`, thư mục xuất bản Netlify là `dist`.

### APK Android

Trên Windows, cài JDK, Android SDK Platform 35 và Android SDK Build-Tools 35.0.1. Sau khi chạy `npm.cmd ci`, dùng `pwsh -File android/build-apk.ps1 -SigningKey <keystore> -SigningPasswordFile <file-mật-khẩu>`. Truyền thêm `-SdkRoot` nếu SDK nằm ở thư mục riêng. Kết quả là APK trong `artifacts/`, với phiên bản lấy từ manifest Android.

APK dùng mã ứng dụng `vn.duongviet.onlaixe` và lưu tiến độ trong cùng vùng lưu trữ với bản 1.0.1. Hãy dùng khóa ký gốc để Android chấp nhận cài đè. Nội dung web, câu hỏi và hình ảnh được đóng gói sẵn để dùng offline.

## Dữ liệu và phạm vi

- Ngân hàng 600 câu của Cục CSGT, Hà Nội 2025. `src/questions.json` chứa câu hỏi, đáp án, mã câu điểm liệt và danh sách câu theo hạng. Hình biển báo và sa hình được trích từ PDF gốc và lưu WebP trong `public/figures`.
- Cấu trúc đề theo Công văn 2262/CSGT-P5. Thi thử hỗ trợ A1, A, B1 và B theo cấu trúc áp dụng trước 01/03/2027. Mỗi hạng có 10 đề mặc định, chế độ tạo lại cả bộ đề và chế độ lấy một đề ngẫu nhiên. Bộ đề tạo lại được lưu riêng cho từng hạng. Nút Đặt lại khôi phục đề mặc định của hạng đang chọn. Xóa toàn bộ dữ liệu học tập khôi phục đề mặc định của mọi hạng.
- Thống kê tính lượt chọn đáp án trong chế độ học và khi nộp bài thi. Câu bỏ trống làm mất điểm trong đề, nhưng không tăng số lần trả lời sai. Lịch sử ôn theo mã câu được chia sẻ giữa các hạng có câu trùng nhau. Thống kê đề thi theo hạng.
- Trình duyệt lưu lịch sử bằng localStorage. Sau này có thể thay nguồn JSON bằng Firestore và lưu lịch sử vào Firebase nếu cần đồng bộ.

Nguồn: [Cục CSGT](https://csgt.bocongan.gov.vn/van-ban/bo-600-cau-hoi-dung-cho-sat-hach-lai-xe-co-gioi-duong-bo), [Công văn 2262](https://csgt.bocongan.gov.vn/van-ban/cong-van-huong-dan-su-dung-bo-cau-hoi-sat-hach-gplx), [Thông tư 108/2026](https://csgt.bocongan.gov.vn/van-ban/thong-tu-108-2026).

## Từ điển lái xe

- `src/glossary.json` có giải thích, ví dụ hoặc gợi ý ghi nhớ, và điều luật liên quan khi áp dụng. Phần hạng bằng có đủ 15 hạng cấp theo hệ thống hiện hành.
- `src/signs.json` lưu danh mục nhóm biển theo mã, tên và ý nghĩa. Ảnh WebP nằm ở `public/signs`. Hình từ bản in Công báo có thể ở dạng đen trắng. Các mục có thể gộp nhiều biến thể biển.
- Nguồn: [55/VBHN-VPQH](https://vanban.chinhphu.vn/?classid=0&docid=217295&pageid=27160) và [QCVN 41:2024/BGTVT](https://congbao.chinhphu.vn/van-ban/thong-tu-so-51-2024-tt-bgtvt-43387/53155.htm).

### Kiểm chứng dữ liệu

- **Bộ 600 câu.** Nội dung câu, phương án và hình được trích từ PDF năm 2025 của Cục CSGT. Đáp án được nhận diện qua dấu gạch chân trong bản in. Hạng A1/A, B1, danh sách câu điểm liệt và cơ cấu đề lấy từ các phụ lục Công văn 2262/CSGT-P5. Đã kiểm tra đủ mã 1–600, không trùng mã, đáp án nằm trong các lựa chọn, các hình được tham chiếu có tệp, và đề thử đủ số câu theo cấu hình. Các trường hợp trích PDF bất thường được đối chiếu bằng hình, gồm các câu 204, 301, 302 và 352. Các phép kiểm tra cấu trúc không thay thế việc đọc đối chiếu từng câu một. [PDF bộ 600 câu](https://csgt.bocongan.gov.vn/upload/services/725823572_600%20c%C3%A2u%20h%E1%BB%8Fi%20d%C3%B9ng%20cho%20s%C3%A1t%20h%E1%BA%A1ch%20GPLX%20c%C6%A1%20gi%E1%BB%9Bi%20%C4%91%C6%B0%E1%BB%9Dng%20b%E1%BB%99.pdf)
- **Biển báo.** Mã và hình chủ yếu lấy từ bản Công báo của QCVN 41:2024/BGTVT. Mỗi nhóm biển ghi tập và trang nguồn trong `src/signs.json`. Một số hình màu được cắt từ bộ đề CSGT. Kiểm tra gồm mã nhóm duy nhất, tệp hình tồn tại và xem mẫu một số biển trên giao diện.
- **Từ điển.** Định nghĩa và gợi ý ghi nhớ là nội dung diễn giải. Các mục có `references` dẫn đến khoản, điều hoặc câu hỏi đã đối chiếu. Riêng nhóm 9 mục trước đây dẫn về Điều 2 đã được rà lại vào 27/11/2026. Dải phân cách dẫn tới mục 3.15 và Điều 79 của QCVN 41:2024/BGTVT. Khổ giới hạn dẫn tới câu 3 của bộ đề Cục CSGT. Các mục từ điển ngoài nhóm này chưa được rà soát từng mục trong lần cập nhật này.
