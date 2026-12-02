# ==============================================================================
# SCRIPT MENJALANKAN DASHBOARD HYBRID TEXT SUMMARIZATION
# 1. Backend: FastAPI (port 8000)
# 2. Frontend: Next.js (port 3000)
# ==============================================================================

Write-Host "=================================================================" -ForegroundColor Cyan
Write-Host " 🚀 MEMULAI DASHBOARD HYBRID TEXT SUMMARIZATION (mT5 + TextRank) " -ForegroundColor Yellow
Write-Host " Penulis: Clay Justin Wowor (222 101 62)" -ForegroundColor White
Write-Host "=================================================================" -ForegroundColor Cyan

$env:Path = "C:\Program Files\nodejs;" + $env:Path
$pythonPath = "C:\Users\clyww\AppData\Local\Programs\Python\Python312\python.exe"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $scriptDir "backend"
$frontendDir = Join-Path $scriptDir "frontend"

Write-Host "`n[1/2] Menjalankan Backend FastAPI di http://127.0.0.1:8000..." -ForegroundColor Green
$backendProcess = Start-Process -FilePath $pythonPath -ArgumentList "main.py" -WorkingDirectory $backendDir -PassThru

Write-Host "[2/2] Menjalankan Frontend Next.js di http://localhost:3000..." -ForegroundColor Green
Write-Host "`nBuka browser Anda di: " -NoNewline
Write-Host "http://localhost:3000" -ForegroundColor Cyan -BackgroundColor DarkBlue
Write-Host "Dokumentasi API Swagger: http://127.0.0.1:8000/docs`n" -ForegroundColor DarkGray

Set-Location $frontendDir
& "C:\Program Files\nodejs\npm.cmd" run dev
