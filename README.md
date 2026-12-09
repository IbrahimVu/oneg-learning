# ONE-G Learning

Dự án website tự học và ôn luyện Giá trị cốt lõi & Năng lực cốt lõi cho hai đối tượng: **nhân viên** và **quản lý**. Website được chuẩn bị để chạy tĩnh trên GitHub Pages, không cần máy chủ riêng.

## Trạng thái

**Đã có repository và cấu hình triển khai. Đang chờ tệp HTML khóa học gốc. Website chưa được xuất bản.**

Kết nối GitHub hiện tại ghi được mã nguồn nhưng trả lỗi `403 Resource not accessible by integration` khi bật Pages qua API. Chủ repository cần vào **Settings → Pages → Build and deployment → Source → GitHub Actions** một lần.

Cuộc trò chuyện tham chiếu mô tả một website gồm bài học ngắn, thẻ ghi nhớ, ôn cách quãng, 73 câu tự luyện có giải thích, bài 15 câu/5 phút, sổ câu sai và tiến độ cá nhân. Những chức năng và nội dung này chỉ có thể kiểm tra sau khi nhận được tệp HTML gốc; repository hiện chưa chứa bài học hoặc ngân hàng câu hỏi.

Liên kết Library yêu cầu đăng nhập, còn bản xem trước cuộc trò chuyện không kèm nội dung các tệp. Dự án không thay thế nội dung còn thiếu bằng câu hỏi hoặc đáp án tự tạo.

## Nhập nội dung

### Tải trực tiếp trên GitHub

1. Bật **Settings → Pages → Source → GitHub Actions**.
2. Tải tệp HTML gốc từ Library về máy.
3. Mở thư mục [`course/`](course/), chọn **Add file → Upload files**, tải đúng một tệp `.html` và commit vào `main`.
4. Mở **Actions → Deploy learning website to GitHub Pages** để theo dõi. Workflow tự nhập tệp và triển khai. Khi chưa có tệp HTML, workflow bỏ qua xuất bản và ghi rõ trạng thái chờ nội dung.

Bạn cũng có thể đính kèm tệp HTML vào chat để Codex kiểm tra nội dung, giao diện và chức năng trước khi xuất bản.

### Nhập trên máy phát triển

Tải **tệp HTML gốc** từ Library, sau đó chạy với Node.js 22 trở lên:

```sh
npm run import -- /đường/dẫn/website-học-tập.html
npm run check
npm run preview
```

Mở `http://localhost:3000` để kiểm tra. Lệnh nhập sao chép nguyên nội dung vào `site/index.html`, giữ nguyên ngân hàng câu hỏi và khóa lưu tiến độ của tệp gốc. Tệp HTML cần tự chứa tài nguyên; nếu có ảnh, CSS hoặc JavaScript rời thì cần bổ sung chúng vào `site/` và kiểm tra đường dẫn tương đối.

## Triển khai

Sau khi kiểm tra bài học, đáp án, lưu tiến độ và giao diện điện thoại:

```sh
git add site
git commit -m "Add original ONE-G learning website"
git push origin main
```

Workflow `.github/workflows/pages.yml` tự nhập tệp HTML nguồn trong `course/` hoặc thư mục gốc, rồi triển khai thư mục `site/` khi nội dung thay đổi trên nhánh `main`. Nếu đã có `site/index.html`, workflow dùng tệp đó. Trong **Settings → Pages**, chọn **GitHub Actions** làm nguồn triển khai. Lần triển khai đầu tiên chỉ được thực hiện khi đã có nội dung khóa học; không xuất bản trang trống.

GitHub Pages phục vụ nội dung công khai. Các tính năng lưu tiến độ trong trình duyệt của tệp gốc cần được kiểm tra thực tế; GitHub Pages không tự cung cấp tài khoản, đồng bộ tiến độ hoặc cơ sở dữ liệu.

## Nguồn tham chiếu

- Cuộc trò chuyện “Tạo site học tập”, ngày 09/12/2026.
- Tệp HTML khóa học do chủ dự án cung cấp từ ChatGPT Library (đang chờ).
- [Trang ôn luyện gốc](https://script.google.com/a/macros/gapo.com.vn/s/AKfycbx_JUjwkmM0oz22Mq_fRTSlp0Rvez5386hSXGdr7gRaGCRgBspW-oYE4j_Vfe14HpWa/exec?view=onluyen).

Tài liệu PDF bản quét và video trong cuộc trò chuyện gốc chưa có trong repository này.
