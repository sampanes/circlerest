@echo off
rem Stops the local server, if it is running.
taskkill /FI "WINDOWTITLE eq circlerest-server*" /T /F >nul 2>&1
exit /b 0
