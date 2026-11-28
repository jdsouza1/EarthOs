@echo off
REM This file lives in scripts\win; the next line moves to the project folder.
cd /d "%~dp0..\.."
echo === Building a private preview of Earth OS (live site not touched) ===
call npx --yes vercel@latest deploy --yes > logs\preview.log 2>&1
type logs\preview.log
echo.
echo Done. Tell Claude "done".
pause
