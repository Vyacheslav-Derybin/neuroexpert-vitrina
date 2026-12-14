@echo off
setlocal
cd /d "%~dp0.."
where node >nul 2>&1 || goto deps
node -e "require.resolve('playwright')" 2>nul || goto deps
node scripts\refresh-cards-02.cjs
if errorlevel 1 goto review
node scripts\refresh-cards-02.cjs --check
:review
echo See docs\ASTRA-LOCAL-02.md. No publish or commit.
pause
exit /b
:deps
echo Please run this from the operator's existing Node + Playwright environment. Nothing installed.
pause
exit /b 1
