# 🚀 Quick Start - BKTutor

## ✅ Lỗi đã được sửa!

**Vấn đề:** ConnectionError khi frontend chưa chạy
**Giải pháp:** Backend giờ đã xử lý gracefully khi frontend chưa khởi động

---

## 🎯 Chạy tất cả servers (1 lệnh)

```bash
cd /home/dosang/CNPM_BKTutor_HK252
./start_servers.sh
```

Script này sẽ tự động:
- Dừng các process cũ
- Khởi động CAS Server (port 8000)
- Khởi động Backend API (port 8080)  
- Khởi động Data Core (port 7999)
- Kiểm tra status

---

## 🎯 Hoặc chạy từng server thủ công:

### 1️⃣ CAS Server (Django)
```bash
cd sso_backend
source ../venv/bin/activate
python3 manage.py runserver
```
📍 http://127.0.0.1:8000

### 2️⃣ Backend API (Flask)
```bash
cd cnpm-bktutor/src/services
source ../../../venv/bin/activate
python3 api.py
```
📍 http://127.0.0.1:8080

### 3️⃣ Data Core (FastAPI)
```bash
cd cnpm-bktutor/HCMUT_LIBRARY
source ../../venv/bin/activate
uvicorn libcore_server:app --reload --port 7999
```
📍 http://127.0.0.1:7999

### 4️⃣ Frontend (Cần cài Node.js)
```bash
# Cài Node.js nếu chưa có
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Chạy frontend
cd cnpm-bktutor
npm install
npm run dev
```
📍 http://localhost:5173

---

## 🧪 Test APIs

### Quick Test:
```bash
# Test rooms
curl http://127.0.0.1:8080/api/rooms

# Test search
curl http://127.0.0.1:8080/api/search-sessions

# Test materials
curl http://127.0.0.1:8080/api/materials

# Test identity
curl http://127.0.0.1:8080/api/identity
```

### Test với Authentication:
```bash
# Tạo test cookie
curl http://127.0.0.1:8080/set-cookie

# Login qua browser
# http://127.0.0.1:8000/admin
# User: hac / Pass: 123
```

---

## 📊 Các chức năng đã thêm:

✅ **Rating System** - Đánh giá tutor
✅ **Search/Filter** - Tìm kiếm sessions nâng cao
✅ **Room Management** - CRUD phòng học (Admin)
✅ **Statistics** - Báo cáo thống kê (Admin)
✅ **Material Upload** - Upload/Download tài liệu
✅ **User Management** - Quản lý users (Admin)

---

## 📝 View Logs:

```bash
# Django logs
tail -f /tmp/django.log

# Flask logs
tail -f /tmp/flask.log

# FastAPI logs
tail -f /tmp/fastapi.log
```

---

## 🛑 Dừng servers:

```bash
pkill -f "manage.py runserver|api.py|uvicorn"
```

---

## 📚 Tài liệu:

- **DOCUMENTATION.md** - Tài liệu dự án đầy đủ
- **TEST_GUIDE.md** - Hướng dẫn test chi tiết
- **README.md** (file gốc) - Hướng dẫn cơ bản

---

## 🎉 Ready to Test!

Tất cả backend servers đang chạy và sẵn sàng!
Frontend cần Node.js để chạy (tùy chọn).

**APIs có thể test ngay:** ✅
**Giao diện web:** Cần cài Node.js
