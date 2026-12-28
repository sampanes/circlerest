@echo off
rem Restarts the local server and opens the game.
cd /d "%~dp0"
call "%~dp0stop.bat"
start "circlerest-server" /min node tools\serve.mjs --open
