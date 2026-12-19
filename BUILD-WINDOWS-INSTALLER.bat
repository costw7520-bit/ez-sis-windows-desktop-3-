@echo off
setlocal
title EZ Student Information System - Windows Installer Builder

echo ========================================================
echo   EZ Student Information System - Build Windows Setup
echo ========================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js is not installed on this computer.
  echo Please install Node.js LTS from https://nodejs.org/ and run this script again.
  echo.
  pause
  exit /b 1
)

echo [1/3] Checking Node.js version...
node -v
echo.

echo [2/3] Installing dependencies (first run takes a few minutes)...
call npm install
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed. Check your internet connection and try again.
  pause
  exit /b 1
)
echo.

echo [3/3] Building Windows installer (.exe) and portable app...
call npm run dist:win
if %errorlevel% neq 0 (
  echo [ERROR] Build failed. See the error messages above.
  pause
  exit /b 1
)

echo.
echo ========================================================
echo   SUCCESS! Your Windows installer is ready in: release\
echo ========================================================
echo.
if exist "release" start "" "release"
pause
