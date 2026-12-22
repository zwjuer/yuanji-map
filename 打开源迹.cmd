@echo off
setlocal
cd /d "%~dp0"
if exist "yuanji-map\scripts\serve.mjs" cd /d "yuanji-map"
set "YUANJI_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%YUANJI_NODE%" set "YUANJI_NODE=node.exe"
if not exist "dist\index.html" goto missing
"%YUANJI_NODE%" scripts\serve.mjs 4193 --open
echo.
echo The preview stopped. If port 4193 is already in use, open:
echo http://127.0.0.1:4193/
pause
exit /b
:missing
echo Project files are missing. Extract the complete project before running.
pause
exit /b 1
