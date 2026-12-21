@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo 首次运行，正在安装前端依赖...
  call npm install
  if errorlevel 1 goto :error
)
echo 正在打开 CRYO ATLAS 三维图鉴...
call npm run dev -- --host 127.0.0.1 --open
goto :eof

:error
echo 依赖安装失败，请确认已安装 Node.js 20 或更高版本并检查网络。
pause
