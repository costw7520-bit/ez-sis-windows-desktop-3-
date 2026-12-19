@echo off
setlocal
title EZ Student Information System

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if %errorlevel% neq 0 (
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo Building app files...
  call npm run build:electron
  if %errorlevel% neq 0 (
    pause
    exit /b 1
  )
)

echo Launching EZ Student Information System desktop app...
call npm run electron:start
