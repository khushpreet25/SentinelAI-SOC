@echo off
REM Opens 3 windows. MongoDB must already be running.
start "ML service" cmd /k "cd ml-service && python -m uvicorn app.main:app --port 8000"
start "Backend" cmd /k "cd backend && npm start"
start "Frontend" cmd /k "cd frontend && npm run dev"
