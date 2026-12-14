@echo off
setlocal
cd /d "%~dp0"
py -3 -c "import sys; sys.exit(sys.version_info < (3,8))" >nul 2>&1
if not errorlevel 1 (
  py -3 preview_local.py
  goto done
)
python -c "import sys; sys.exit(sys.version_info < (3,8))" >nul 2>&1
if not errorlevel 1 (
  python preview_local.py
  goto done
)
echo Python 3.8 or newer not found. Please install Python 3 or check PATH.
:done
pause
