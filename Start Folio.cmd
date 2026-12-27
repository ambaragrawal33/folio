@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title Folio - Local startup
echo Starting Folio on this computer...
if not exist ".env" goto config
set "FOLIO_MARKET_OVERRIDE="
if exist ".local\credentials\.env.market-data" set "FOLIO_MARKET_OVERRIDE=-f docker-compose.market-data.yml"
set "DOCKER_HOST="
set "DOCKER_CONTEXT=desktop-linux"
set "COMPOSE_PROFILES="
docker context inspect desktop-linux --format "{{.Endpoints.docker.Host}}" | findstr /b /i /l /c:"npipe://" >nul
if errorlevel 1 goto desktop
docker info >nul 2>&1
if errorlevel 1 (
  echo Waiting for Docker Desktop...
  docker desktop start --timeout 180
  if errorlevel 1 goto desktop
)
docker compose -p folio -f docker-compose.yml -f docker-compose.demo.yml -f docker-compose.fixture.yml -f docker-compose.jobs.yml %FOLIO_MARKET_OVERRIDE% up -d --wait --wait-timeout 240 mongo redis mailhog api worker web
if errorlevel 1 goto failed
curl.exe --fail --silent --max-time 12 http://127.0.0.1:3000/api/ready >nul || goto failed
curl.exe --fail --silent --max-time 12 http://localhost:5173/ >nul || goto failed
curl.exe --fail --silent --max-time 12 http://127.0.0.1:8025/ >nul || goto failed
echo Folio is ready at http://localhost:5173/dashboard
echo Verification inbox at http://127.0.0.1:8025/
if /i "%~1"=="--no-browser" exit /b 0
start "" "http://localhost:5173/dashboard"
exit /b 0
:config
echo Run node scripts/init-local-env.mjs once to create your local .env file.
goto error
:desktop
echo Open Docker Desktop with its local Linux engine, wait until ready and try again.
goto error
:failed
echo Folio could not start every service. Check Docker Desktop and the messages above.
:error
if /i not "%~1"=="--no-browser" pause
exit /b 1
