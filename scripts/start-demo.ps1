<#
  AquaPure 1-Click Local Demo Launcher (for Mandatory Screen Recording)
  Launches Firebase Emulators, seeds 56 products + demo accounts, starts Next.js Admin (:3000)
  and Expo Mobile (:8081), and opens both side-by-side in the browser.
#>
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:PATH = "C:\Program Files\Android\Android Studio\jbr\bin;" + $env:PATH

Write-Host "1/4 Starting Firebase Auth + Firestore Emulators..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\firebase'; `$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'; `$env:PATH='C:\Program Files\Android\Android Studio\jbr\bin;' + `$env:PATH; npx -y firebase-tools@latest emulators:start --only auth,firestore --project aquapure-demo-local"

Start-Sleep -Seconds 8
Write-Host "2/4 Seeding 56 products and demo Customer/Dealer/Admin accounts..." -ForegroundColor Cyan
node "$root\scripts\seed-firestore.mjs" --emulator

Write-Host "3/4 Starting Next.js Admin Dashboard on http://127.0.0.1:3000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\admin'; npm run start"

Write-Host "4/4 Starting Expo Mobile App on http://127.0.0.1:8081..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\mobile'; npx expo start --web --port 8081"

Start-Sleep -Seconds 6
Start-Process "http://127.0.0.1:3000"
Start-Process "http://127.0.0.1:8081"

Write-Host "`nDemo stack launched! Login credentials (Emulator):" -ForegroundColor Green
Write-Host "  Admin   : admin@aquapure.in / AquaAdmin!2026"
Write-Host "  Customer: customer@aquapure.in / AquaUser!2026"
Write-Host "  Dealer  : dealer@aquapure.in / AquaDealer!2026"
