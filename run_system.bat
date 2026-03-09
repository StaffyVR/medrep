@echo off
start cmd /k "cd server && node index.js"
start cmd /k "npm run dev"
echo TRIFINITY EMS System Starting...
echo.
echo Server running on http://localhost:5000
echo Frontend will open shortly.
