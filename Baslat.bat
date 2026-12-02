@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js kurulu degil. https://nodejs.org adresinden kurup tekrar calistir. & pause & exit /b)
if not exist node_modules (echo Bagimliliklar kuruluyor... & call npm install)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server.js
pause
