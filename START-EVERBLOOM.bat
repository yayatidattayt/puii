@echo off
setlocal
cd /d "%~dp0"
title Everbloom - The Midnight Garden

where node.exe >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 22.12 or newer, then run this launcher again.
  goto :failed
)
node -e "const [major,minor]=process.versions.node.split('.').map(Number); if(major<22 || (major===22 && minor<12)) process.exit(1)"
if errorlevel 1 (
  echo Everbloom needs Node.js 22.12 or newer.
  goto :failed
)
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo npm is missing. Reinstall Node.js with the npm option enabled.
  goto :failed
)
if not exist "node_modules\vite\package.json" (
  echo Installing the locked project dependencies...
  call npm.cmd ci
  if errorlevel 1 goto :failed
)
node scripts/launch.mjs
if errorlevel 1 goto :failed
exit /b 0

:failed
echo.
echo Everbloom could not start. See the message above.
pause
exit /b 1
