@echo off
setlocal
title Operacion Espectro - Modo tablet/celular (Tailscale)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-tailscale.ps1"
if errorlevel 1 (
  echo.
  echo No se pudo iniciar el modo tablet/celular. Revisa los mensajes anteriores.
  pause
  endlocal
  exit /b 1
)
endlocal
exit /b 0
