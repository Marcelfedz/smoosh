@echo off
rem Double-click to play. Needs Node.js 23.6 or newer; the first run installs and builds.
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist dist\index.html call npm run build
node node_modules\vite\bin\vite.js preview --port 4610 --open
