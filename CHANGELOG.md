# Changelog - Các Thay Đổi Đã Thực Hiện

## ✅ Bug Fixes

### 1. **Sửa bug `subscribe_session`**
- **Vấn đề**: Kiểm tra `f.tell() == 0` trên file append mode không đúng
- **Giải pháp**: Kiểm tra file tồn tại và size trước khi ghi header
- **Thêm**: Validation session tồn tại và kiểm tra đã subscribe chưa

### 2. **Sửa bug kiểm tra trùng lịch**
- **Vấn đề**: Logic `elif` trong vòng lặp sai, kiểm tra room nhiều lần không cần thiết
- **Giải pháp**: 
  - Di chuyển kiểm tra room ra ngoài vòng lặp
  - Chỉ kiểm tra overlap với sessions có status "upcoming"
  - Validate time range trước khi kiểm tra overlap

### 3. **Cải thiện `create_event`**
- **Thêm**: Validation đầy đủ các trường bắt buộc
- **Thêm**: Kiểm tra quyền tutor trước khi tạo event
- **Thêm**: Xử lý lỗi date format tốt hơn
- **Thêm**: Field `session_type` (online/offline/hybrid)

---

## 🆕 Chức Năng Mới

### 1. **Reschedule Session API**
- **Endpoint**: `PUT /api/reschedule-session/<sessionid>`
- **Chức năng**: Cho phép tutor đổi lịch buổi học (thời gian, phòng)
- **Validation**: 
  - Kiểm tra quyền tutor
  - Kiểm tra không trùng lịch với sessions khác
  - Validate time range

### 2. **Meeting Minutes (Biên Bản Buổi Học)**
- **Endpoints**:
  - `POST /api/minutes` - Tạo biên bản
  - `GET /api/minutes/<sessionid>` - Xem biên bản
  - `PUT /api/minutes/<minutesid>` - Cập nhật biên bản
- **Chức năng**:
  - Tutor tạo biên bản cho buổi học
  - Hỗ trợ draft/published status
  - Hỗ trợ attachments (file đính kèm)
  - Sinh viên đã đăng ký có thể xem biên bản đã published

### 3. **Session Type Support**
- **Field mới**: `session_type` trong sessions.csv
- **Giá trị**: `online`, `offline`, `hybrid`
- **Tích hợp**: Đã cập nhật `read_events` để trả về session_type

### 4. **Email Notification (Cơ Bản)**
- **Function**: `send_email_notification()`
- **Configuration**: Sử dụng environment variables
- **Tích hợp**: 
  - Tự động tạo notification khi tạo session
  - Tự động tạo notification khi đăng ký session
- **Note**: Cần cấu hình EMAIL_* environment variables để sử dụng

### 5. **Notification System**
- **Function**: `create_notification()`
- **Chức năng**: Tạo thông báo trong hệ thống
- **Fields**: userid, message, type, date, read status

### 6. **Tutor Availability Management**
- **Endpoints**:
  - `GET /api/availability?tutor_id=<id>` - Lấy lịch rảnh
  - `POST /api/availability` - Thiết lập lịch rảnh
  - `DELETE /api/availability/<availability_id>` - Xóa lịch rảnh
- **Chức năng**: Tutor có thể thiết lập các slot thời gian rảnh trong tuần

---

## 🔧 Cải Thiện Code Quality

### 1. **Logging System**
- **Thêm**: Python logging module
- **Cấu hình**: Ghi log vào file `api.log` và console
- **Sử dụng**: Log các thao tác quan trọng (tạo session, đăng ký, etc.)

### 2. **Error Handling**
- **Cải thiện**: Error messages rõ ràng hơn
- **Chuẩn hóa**: Response format nhất quán `{"success": bool, "error": "message"}`
- **HTTP Status Codes**: Sử dụng đúng status codes (400, 401, 403, 404, 500)

### 3. **Validation**
- **Thêm**: Validation đầy đủ cho tất cả APIs
- **Kiểm tra**: Authentication và authorization trước khi xử lý
- **Kiểm tra**: Required fields và data format

### 4. **Environment Variables**
- **Thêm**: Hỗ trợ environment variables cho:
  - Email configuration (EMAIL_*)
  - Flask debug mode (FLASK_DEBUG)
- **Lợi ích**: Dễ dàng cấu hình cho production

---

## 📝 File Structure Changes

### Files Created:
- `minutes.csv` - Lưu trữ biên bản buổi học
- `availability.csv` - Lưu trữ lịch rảnh của tutor
- `api.log` - Log file (tự động tạo)

### CSV Schema Updates:

**sessions.csv** - Thêm field:
- `session_type` (online/offline/hybrid)

**notifications.csv** - Thêm fields:
- `type` (info/success/warning/error)
- `read` (true/false)

**minutes.csv** - File mới với schema:
- `minutesid`, `sessionid`, `tutorid`, `content`, `attachments`, `status`, `created_at`, `updated_at`

**availability.csv** - File mới với schema:
- `availabilityid`, `tutorid`, `day_of_week`, `start_time`, `end_time`, `is_available`

---

## 🚀 Hướng Dẫn Sử Dụng

### 1. **Reschedule Session**
```bash
PUT /api/reschedule-session/<sessionid>
Body: {
  "start": "2025-12-10T10:00:00.000Z",
  "end": "2025-12-10T11:00:00.000Z",
  "room": "H1-201",
  "session_type": "online"  # optional
}
```

### 2. **Tạo Biên Bản**
```bash
POST /api/minutes
Body: {
  "sessionid": "uuid",
  "content": "Nội dung biên bản...",
  "attachments": "file1.pdf,file2.docx",  # optional
  "status": "draft"  # draft or published
}
```

### 3. **Thiết Lập Lịch Rảnh**
```bash
POST /api/availability
Body: {
  "day_of_week": "1",  # 0=Monday, 6=Sunday
  "start_time": "09:00",
  "end_time": "12:00",
  "is_available": "true"
}
```

### 4. **Cấu Hình Email (Optional)**
```bash
export EMAIL_ENABLED=true
export EMAIL_HOST=smtp.gmail.com
export EMAIL_PORT=587
export EMAIL_USER=your_email@gmail.com
export EMAIL_PASSWORD=your_app_password
export EMAIL_FROM=your_email@gmail.com
```

---

## ⚠️ Breaking Changes

1. **`subscribe_session`**: Response format thay đổi từ `{"status": "subscribed"}` thành `{"success": true, "status": "subscribed"}`
2. **`create_event`**: Bây giờ yêu cầu authentication và chỉ tutor mới có thể tạo
3. **`delete_session`**: Response format thay đổi, thêm validation

---

## 📋 TODO (Chưa Hoàn Thành)

1. **Waitlist System**: Chưa có hệ thống danh sách chờ khi session đầy
2. **Email Notification**: Chỉ có cơ bản, chưa có scheduler tự động
3. **SMS Notification**: Chưa có
4. **Push Notification**: Chưa có
5. **Tutor-Student Matching**: Chưa có hệ thống đề xuất tutor
6. **Profile Editing**: Chưa có UI để user chỉnh sửa profile mở rộng
7. **Advanced Material Search**: Chưa có tìm kiếm nâng cao với nhiều tiêu chí
8. **Public/Private Materials**: Chưa có phân loại riêng tư/công khai
9. **Community Features**: Forum, chat real-time chưa có
10. **Multi-language**: Chưa có hỗ trợ đa ngôn ngữ

---

## 🎯 Kết Luận

Đã hoàn thành:
- ✅ Sửa tất cả bug nghiêm trọng
- ✅ Thêm reschedule session
- ✅ Thêm biên bản buổi học
- ✅ Thêm session_type support
- ✅ Thêm email notification cơ bản
- ✅ Thêm tutor availability
- ✅ Cải thiện logging và error handling

Còn lại: Các chức năng phụ và nâng cao (xem TODO list)






