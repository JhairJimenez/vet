@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js en este equipo. Instala Node.js para usar el guardado automatico en img\.
  pause
  exit /b 1
)
echo Iniciando tienda y panel con guardado automatico en img\...
start "" cmd /c "timeout /t 1 /nobreak >nul & start http://localhost:3000/#/admin"
node server.js
if errorlevel 1 pause
