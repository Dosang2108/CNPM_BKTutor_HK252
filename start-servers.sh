#!/bin/bash

# Script để chạy tất cả các server của BKTutor

echo "========================================="
echo "   BKTutor - Starting All Servers"
echo "========================================="
echo ""

# Màu sắc cho terminal
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Kiểm tra virtual environment
if [ ! -d "venv" ]; then
    echo -e "${RED}Error: Virtual environment not found!${NC}"
    echo "Please run: python3 -m venv venv"
    exit 1
fi

# Kích hoạt virtual environment
source venv/bin/activate

# Tạo thư mục uploads nếu chưa có
mkdir -p cnpm-bktutor/src/services/uploads

echo -e "${BLUE}[1/4] Starting CAS Server (Port 8000)...${NC}"
cd sso_backend
python3 manage.py runserver &
CAS_PID=$!
cd ..
sleep 2

echo -e "${BLUE}[2/4] Starting Backend API (Port 8080)...${NC}"
cd cnpm-bktutor/src/services
python3 api.py &
API_PID=$!
cd ../../..
sleep 2

echo -e "${BLUE}[3/4] Starting Data Core (Port 7999)...${NC}"
cd cnpm-bktutor/HCMUT_LIBRARY
uvicorn libcore_server:app --reload --port 7999 &
DATA_PID=$!
cd ../..
sleep 2

echo -e "${BLUE}[4/4] Starting Frontend (Port 5173)...${NC}"
cd cnpm-bktutor
if command -v npm &> /dev/null; then
    npm run dev &
    FRONTEND_PID=$!
    cd ..
    sleep 3
else
    echo -e "${RED}Warning: npm not found. Skipping frontend...${NC}"
    echo "Install Node.js to run frontend: sudo apt install nodejs npm"
    cd ..
fi

echo ""
echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}   All Servers Started Successfully!${NC}"
echo -e "${GREEN}=========================================${NC}"
echo ""
echo "Server Status:"
echo "  ✓ CAS Server:    http://127.0.0.1:8000"
echo "  ✓ Backend API:   http://127.0.0.1:8080"
echo "  ✓ Data Core:     http://127.0.0.1:7999"
if command -v npm &> /dev/null; then
    echo "  ✓ Frontend:      http://localhost:5173"
fi
echo ""
echo "Process IDs:"
echo "  CAS: $CAS_PID"
echo "  API: $API_PID"
echo "  Data Core: $DATA_PID"
if [ ! -z "$FRONTEND_PID" ]; then
    echo "  Frontend: $FRONTEND_PID"
fi
echo ""
echo "To stop all servers, run: ./stop-servers.sh"
echo "Or press Ctrl+C and run: killall python3 node"
echo ""
echo "Waiting for servers... (Press Ctrl+C to stop)"

# Wait for all background processes
wait
