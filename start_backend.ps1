Write-Host "Starting Trading Platform Backend Server..." -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green

# Navigate to backend directory
Set-Location -Path "C:\Desktop\NEXTLEVEL\TradingPlatform\backend"

Write-Host "`nInstalling required packages..." -ForegroundColor Yellow
pip install -r ..\requirements.txt

Write-Host "`nStarting Flask server on http://127.0.0.1:5000" -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the server`n" -ForegroundColor Yellow

# Set environment variables
$env:FLASK_APP = "app.py"
$env:FLASK_ENV = "development"
$env:FLASK_DEBUG = "1"

# Start the Flask app
python app.py
