@echo off
title JAUNDICE CARE AI
echo Starting JAUNDICE CARE AI...
echo.
if not exist "node_modules" (
  echo Installing dependencies first time...
  call npm install
)
echo Launching web app in your browser...
start "" http://localhost:5173
call npm run dev
pause
