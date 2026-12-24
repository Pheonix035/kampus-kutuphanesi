@echo off
cd /d "%~dp0sunucu"
if not exist ".venv\Scripts\python.exe" goto kurulum
if not exist "..\istemci\dist\index.html" goto kurulum
if not exist ".env" goto kurulum
echo Kampus Kutuphanesi - http://127.0.0.1:8081
echo Durdurmak icin Ctrl+C
.venv\Scripts\python.exe -m uvicorn app.yerel:app --host 127.0.0.1 --port 8081
if errorlevel 1 pause
exit /b
:kurulum
echo Once README.md icindeki kurulum ve derleme adimlarini tamamlayin.
pause
