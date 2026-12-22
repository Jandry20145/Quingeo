@echo off
setlocal
title SoftPediaCare
cd /d "%~dp0"

echo.
echo   SoftPediaCare
echo   -------------
echo.

docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Falta Docker Desktop. Instalelo desde:
    echo         https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)

docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Desktop no esta en marcha. Abralo y vuelva a ejecutar este archivo.
    pause
    exit /b 1
)

set "NUEVO="
if not exist ".env" (
    set "NUEVO=1"
    powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\crear-env.ps1"
    if errorlevel 1 (
        echo [ERROR] No se pudo crear la configuracion ^(.env^).
        pause
        exit /b 1
    )
    echo Configuracion creada con claves propias en el archivo .env
)

echo Iniciando. La primera vez puede tardar varios minutos...
echo.
docker compose up -d --build --wait
if errorlevel 1 (
    echo.
    echo [ERROR] No se pudo iniciar. Vea el detalle con: docker compose logs
    pause
    exit /b 1
)

set "PUERTO=80"
for /f "tokens=2 delims==" %%p in ('findstr /b "FRONTEND_PORT=" .env') do set "PUERTO=%%p"

echo.
echo Listo: http://localhost:%PUERTO%
if defined NUEVO (
    echo.
    echo Usuario y contrasena iniciales ^(cambiela al entrar^):
    findstr /b "HCE_ADMIN_USERNAME= HCE_ADMIN_PASSWORD=" .env
)
echo.
echo Para detenerlo: docker compose down
start "" "http://localhost:%PUERTO%"
echo.
pause
