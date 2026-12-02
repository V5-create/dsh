@echo off
setlocal
set "BRIDGE_ROOT=C:\Users\Administrator\Documents\deepseek-harness\default-workspace\wb-bridge\node_modules\workbuddy-connect"
set "STATE_DIR=C:\Users\Administrator\.workbuddy-connect"
set "WORKBUDDY_ELECTRON_PATH=E:\workbuddy\WorkBuddy.exe"

rem 端口已在监听说明桥已在运行，直接退出，避免重复启动
powershell -NoProfile -Command "(New-Object Net.Sockets.TcpClient).Connect('127.0.0.1',10108)" >nul 2>&1
if not errorlevel 1 exit /b 0

:loop
echo [%date% %time%] starting bridge >> "%STATE_DIR%\bridge.log"
node "%BRIDGE_ROOT%\bin\cli.mjs" serve >> "%STATE_DIR%\bridge.log" 2>&1
echo [%date% %time%] bridge exited (code %errorlevel%), restarting in 3s >> "%STATE_DIR%\bridge.log"
timeout /t 3 /nobreak >nul
goto loop
