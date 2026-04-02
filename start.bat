@echo off
color 0A
title AI Background Remover Server

echo ===========================================
echo AI Background Remover Setup
echo ===========================================
echo.

echo Installing required packages (this might take a few seconds)...
call npm install

echo.
echo ===========================================
echo Server Component
echo ===========================================
echo.
echo Everything is ready!
echo.
echo LEAVE THIS BLACK WINDOW OPEN! 
echo If you close this, the site won't be able to connect to the background remover API.
echo.
echo Open this link in your browser:
echo http://localhost:3000
echo.

call npm start
pause
