@echo off
echo ========================================
echo Starting Trading Platform Servers
echo ========================================
echo.

REM Start backend server in a new window
echo Starting Backend Server (Flask)...
start "Trading Platform - Backend" cmd /k "cd backend && python app.py"

REM Wait a bit for backend to start
timeout /t 3 /nobreak > nul

REM Start frontend server in a new window
echo Starting Frontend Server (HTTP)...
start "Trading Platform - Frontend" cmd /k "python serve_frontend.py"

echo.
echo ========================================
echo Both servers are starting!
echo.
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:8080
echo.
echo The frontend will open in your browser automatically
echo ========================================
echo.
echo Press any key to exit this window...
pause > nul
