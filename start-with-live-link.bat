@echo off
REM Task Manager - Live Deployment Script (Windows)
REM This script starts the Next.js dev server and creates a public ngrok tunnel

echo Task Manager - Starting with Live Link...
echo.

REM Check if .env.local exists
if not exist ".env.local" (
    echo ERROR: .env.local file not found
    echo Please create .env.local with the required environment variables
    exit /b 1
)

REM Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed
    exit /b 1
)

REM Check if ngrok is installed
where ngrok >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: ngrok is not installed. Run: npm install -g ngrok
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo 📦 Installing dependencies...
    call npm install
    echo.
)

REM Start Next.js dev server in background
echo Starting Next.js dev server on http://localhost:3000...
start "Next.js Dev Server" cmd /k npm run dev

REM Wait for Next.js to start
timeout /t 5 /nobreak

REM Start ngrok tunnel
cls
echo Creating public tunnel with ngrok...
echo Your project will be accessible at the ngrok URL shown below
echo.
ngrok http 3000
