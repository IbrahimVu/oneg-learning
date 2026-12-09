# ONE-G Learning

Website tự học Giá trị cốt lõi & Khung năng lực G-Group cho **nhân viên** và **quản lý**, triển khai tĩnh trên GitHub Pages.

## Nội dung

- Bài học ngắn, tình huống và so sánh hai cấp độ hành vi.
- Hai lộ trình có tiến độ riêng: 7 bài cho nhân viên và 9 bài cho quản lý.
- Thẻ ghi nhớ và lịch ôn cách quãng.
- 73 câu tự luyện do site biên soạn: nhân viên truy cập 62 câu, quản lý truy cập 73 câu.
- Lượt học 5 câu, bài 15 câu/5 phút, giải thích và sổ câu sai.
- Ghi chú, cam kết hành động và xuất/khôi phục tiến độ JSON.

Tiến độ được lưu trong trình duyệt, không tự đồng bộ giữa các thiết bị. Câu hỏi tự luyện không phải ngân hàng câu hỏi chính thức của hệ thống mẫu.

## Tệp khóa học và triển khai

Nguồn chính là [`course/ONE-G_Hoc_tap_On_luyen.html`](course/ONE-G_Hoc_tap_On_luyen.html). Workflow chọn rõ tệp này, kể cả khi thư mục có các trang HTML khác. Bản lưu trang Library không phải khóa học và không được dùng để triển khai.

Workflow `.github/workflows/pages.yml` chạy khi nội dung hoặc cấu hình thay đổi trên nhánh `main`. Nguồn Pages cần đặt là **Settings → Pages → Source → GitHub Actions**.

Chạy trên máy phát triển với Node.js 22 trở lên và Python 3:

```sh
npm run prepare-site -- course/ONE-G_Hoc_tap_On_luyen.html
npm run preview
```

Mở `http://localhost:3000`. Thư mục `site/` là kết quả sinh ra để triển khai, không commit vào repository. Lệnh chuẩn bị kiểm tra cấu trúc HTML và từ chối trang đăng nhập hoặc trang bao ngoài.

## PDF và video gốc

Các liên kết Library riêng của ChatGPT không thể dùng làm liên kết tài liệu công khai. Hai PDF gốc đã được đính kèm trong repository. Video gốc và bốn phần đã được đưa lên GitHub; dữ liệu hình/tiếng được giữ nguyên, mỗi phần nhỏ hơn 25 MiB. Trình duyệt cần hỗ trợ HEVC/H.265 để phát hình; có nút tải về khi chưa hỗ trợ. Khi thiếu tệp, trang **Tài liệu gốc** ghi rõ tình trạng và dẫn đến nội dung bài học đã có trên site.

Để bổ sung bản gốc, tải các tệp vào [`course/assets/`](course/assets/) với đúng tên:

| Nội dung | Tệp |
| --- | --- |
| Tài liệu ôn luyện GTCL + KNL, 30 trang | `review.pdf` |
| Quyết định 160/2026/QĐTGĐ-GGROUP, 8 trang | `decision.pdf` |
| Video GTCL & KNL đầy đủ | `video.mp4` |
| Bốn phần video giữ nguyên dữ liệu | `video-1.mp4` đến `video-4.mp4` |

Workflow tự sao chép các tệp này vào website và bật nút mở tương ứng. Các trích dẫn PDF dẫn đến đúng trang qua `#page=N`. Chỉ tải tài liệu được phép xuất bản lên GitHub Pages công khai.

Nội dung PDF quyết định bản quét và video chưa được đối chiếu đầy đủ. Phần đã có trên site không thay thế toàn văn tài liệu gốc.

## Chia video thành 4 phần trên trình duyệt

Trang `/chia-video/` xử lý tệp MP4 ngay trên máy người học; không gửi nội dung video đến máy chủ hay dịch vụ khác. Công cụ dùng stream copy tại keyframe, giữ codec, độ phân giải và thông số âm thanh. Các gói dữ liệu hình/tiếng của 4 phần được đối chiếu bằng SHA-256 với gốc trước khi hiện nút tải.

Chọn giới hạn 25 MiB/tệp cho giao diện web GitHub hoặc 100 MiB/tệp cho Git/GitHub Desktop. Nếu không thể chia thành đúng 4 phần vừa giới hạn mà giữ nguyên dữ liệu, công cụ dừng và báo rõ; không tự giảm chất lượng.

```sh
npm ci
npm run prepare-site -- course/ONE-G_Hoc_tap_On_luyen.html
npm run test:splitter
npm run build-splitter
npm run preview
```

Mở `http://localhost:3000/chia-video/`. Mã nguồn ở `tools/video-splitter/`; bộ xử lý được phục vụ cùng website trên GitHub Pages. Thời lượng từng phần có thể khác nhau theo vị trí keyframe.

## Nguồn tham chiếu

- Cuộc trò chuyện “Tạo site học tập”.
- Tệp HTML khóa học do chủ dự án tải lên.
- [Trang ôn luyện mẫu G-Group](https://script.google.com/a/macros/gapo.com.vn/s/AKfycbx_JUjwkmM0oz22Mq_fRTSlp0Rvez5386hSXGdr7gRaGCRgBspW-oYE4j_Vfe14HpWa/exec?view=onluyen).
