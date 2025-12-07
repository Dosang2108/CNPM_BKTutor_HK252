#!/bin/bash

# Script để dừng tất cả các server

echo "Stopping all BKTutor servers..."

# Kill Python processes
pkill -f "manage.py runserver"
pkill -f "api.py"
pkill -f "uvicorn libcore_server"

# Kill Node.js (frontend) if running
pkill -f "vite"
pkill -f "npm run dev"

echo "All servers stopped!"
