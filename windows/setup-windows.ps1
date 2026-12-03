# RetailMan ERP & POS - Windows 10/11 Setup & Desktop Shortcut Script
$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

Write-Host "=== RetailMan ERP Windows Installer ===" -ForegroundColor Cyan

# Check Node.js version
$nodeVer = & node -v 2>$null
if (-not $nodeVer) {
    Write-Error "Node.js 22+ is not installed. Please install Node.js LTS from https://nodejs.org/"
}
Write-Host "Detected Node.js: $nodeVer" -ForegroundColor Green

if (-not (Test-Path "$ProjectRoot\node_modules")) {
    Write-Host "Installing npm packages..." -ForegroundColor Yellow
    & npm install
}

Write-Host "Building production frontend bundle..." -ForegroundColor Yellow
& npm run build

# Create Desktop Shortcut to start-retailman.bat
$DesktopPath = [Environment]::GetFolderPath("Desktop")
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut("$DesktopPath\RetailMan ERP.lnk")
$Shortcut.TargetPath = "$ProjectRoot\windows\start-retailman.bat"
$Shortcut.WorkingDirectory = $ProjectRoot
$Shortcut.Description = "Launch RetailMan ERP & POS System"
$Shortcut.Save()

Write-Host "Desktop shortcut 'RetailMan ERP.lnk' created on Desktop!" -ForegroundColor Green
Write-Host "To run as a native desktop window: npm install -D electron && npx electron electron/main.cjs" -ForegroundColor Cyan
