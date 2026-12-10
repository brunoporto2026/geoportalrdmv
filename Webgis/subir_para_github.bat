@echo off
chcp 65001 >nul
title Publicar no GitHub - Geo Portal Rio Doce Mais Vida

echo ========================================================
echo   Publicando Webgis no GitHub: brunoporto2026/geoportalrdmv
echo ========================================================
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0sync_github.ps1"

echo.
pause
