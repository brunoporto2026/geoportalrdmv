@echo off
chcp 65001 >nul
title Geo Portal Rio Doce Mais Vida - WebGIS Territorial e Ambiental

echo ========================================================
echo       Geo Portal Rio Doce Mais Vida - WebGIS
echo ========================================================
echo.
echo Iniciando o WebGIS no seu navegador padrao...
echo.

set NODE_PATH="%APPDATA%\Antigravity\bin\agy-node.cmd"

if exist %NODE_PATH% (
    echo Iniciando servidor local Node.js...
    %NODE_PATH% server.js
) else (
    echo Abrindo direto no navegador...
    start "" index.html
)

pause
