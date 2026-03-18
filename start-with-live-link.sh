#!/bin/bash

# Task Manager - Live Deployment Script
# This script starts the Next.js dev server and creates a public ngrok tunnel

echo "Task Manager - Starting with Live Link..."
echo ""

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "ERROR: .env.local file not found"
    echo "Please create .env.local with the required environment variables"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed"
    exit 1
fi

# Check if ngrok is installed
if ! command -v ngrok &> /dev/null; then
    echo "ERROR: ngrok is not installed. Run: npm install -g ngrok"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    echo ""
fi

# Start Next.js dev server in background
echo "Starting Next.js dev server..."
npm run dev &
NEXT_PID=$!

# Wait for Next.js to start
sleep 5

# Start ngrok tunnel
echo ""
echo "Creating public tunnel with ngrok..."
ngrok http 3000

# Cleanup on exit
trap "kill $NEXT_PID" EXIT
