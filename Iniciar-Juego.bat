@echo off
setlocal
title Operacion Espectro - FIE

cd /d "%~dp0"
if errorlevel 1 goto :error

where npm >nul 2>nul
if errorlevel 1 (
  echo No se encontro npm. Instala Node.js desde https://nodejs.org y volve a ejecutar este archivo.
  goto :error
)

if not exist "node_modules\" (
  echo Instalando dependencias por primera vez...
  call npm install
  if errorlevel 1 goto :error
)

echo Iniciando el juego. Para cerrarlo, presiona Ctrl+C o cerra esta ventana.
call npm run dev -- --open
if errorlevel 1 goto :error

endlocal
exit /b 0

:error
echo.
echo No se pudo iniciar el juego. Revisa los mensajes anteriores.
pause
endlocal
exit /b 1
