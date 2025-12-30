@echo off
echo Starting Trading Platform Backend Server...
echo ========================================

cd /d C:\Desktop\NEXTLEVEL\TradingPlatform\backend

echo.
echo Installing required packages...
pip install -r ..\requirements.txt

echo.
echo Starting Flask server on http://127.0.0.1:5000
echo Press Ctrl+C to stop the server
echo.

set FLASK_APP=app.py
set FLASK_ENV=development
set FLASK_DEBUG=1

python app.py

pause
