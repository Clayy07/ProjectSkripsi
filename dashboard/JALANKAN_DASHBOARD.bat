@echo off
title Dashboard Hybrid Text Summarization - Clay Justin Wowor
echo =================================================================
echo  Menjalankan Dashboard Hybrid Text Summarization...
echo =================================================================
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0run_dashboard.ps1"
pause
