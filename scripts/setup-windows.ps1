# Wisely Windows Setup Script
# This script automates the setup process for Wisely on Windows

param(
    [switch]$SkipRust,
    [switch]$SkipNode,
    [switch]$Help
)

if ($Help) {
    Write-Host "Wisely Windows Setup Script" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Usage: .\scripts\setup-windows.ps1 [options]" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Options:" -ForegroundColor Yellow
    Write-Host "  -SkipRust    Skip Rust installation check"
    Write-Host "  -SkipNode    Skip Node.js installation check"
    Write-Host "  -Help        Show this help message"
    Write-Host ""
    exit 0
}

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Wisely - Windows Setup Script" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if running as administrator
function Test-Administrator {
    $currentUser = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    return $currentUser.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Function to check if a command exists
function Test-CommandExists {
    param($command)
    $null = Get-Command $command -ErrorAction SilentlyContinue
    return $?
}

# Check if running as administrator
if (-not (Test-Administrator)) {
    Write-Host "⚠ This script is not running as Administrator" -ForegroundColor Yellow
    Write-Host "  Some features may require administrator privileges" -ForegroundColor Gray
    Write-Host ""
}

# Step 1: Check Node.js
if (-not $SkipNode) {
    Write-Host "[1/5] Checking Node.js..." -ForegroundColor Yellow
    if (Test-CommandExists "node") {
        $nodeVersion = node --version
        Write-Host "✓ Node.js is installed: $nodeVersion" -ForegroundColor Green
        
        # Check version (should be v18 or higher)
        $versionNumber = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
        if ($versionNumber -lt 18) {
            Write-Host "⚠ Node.js version is below v18. Please upgrade." -ForegroundColor Yellow
            Write-Host "  Download from: https://nodejs.org/" -ForegroundColor Gray
        }
    }
    else {
        Write-Host "✗ Node.js is not installed" -ForegroundColor Red
        Write-Host "  Please install Node.js v18 or higher from:" -ForegroundColor Yellow
        Write-Host "  https://nodejs.org/" -ForegroundColor Gray
        Write-Host ""
        $install = Read-Host "Would you like to open the download page? (y/n)"
        if ($install -eq 'y') {
            Start-Process "https://nodejs.org/"
        }
        Write-Host ""
    }
}
else {
    Write-Host "[1/5] Skipping Node.js check" -ForegroundColor Gray
}

# Step 2: Check Rust
if (-not $SkipRust) {
    Write-Host "[2/5] Checking Rust..." -ForegroundColor Yellow
    if (Test-CommandExists "cargo") {
        $rustVersion = rustc --version
        Write-Host "✓ Rust is installed: $rustVersion" -ForegroundColor Green
    }
    else {
        Write-Host "✗ Rust is not installed" -ForegroundColor Red
        Write-Host "  Please install Rust from:" -ForegroundColor Yellow
        Write-Host "  https://rustup.rs/" -ForegroundColor Gray
        Write-Host ""
        $install = Read-Host "Would you like to open the download page? (y/n)"
        if ($install -eq 'y') {
            Start-Process "https://rustup.rs/"
        }
        Write-Host ""
    }
}
else {
    Write-Host "[2/5] Skipping Rust check" -ForegroundColor Gray
}

# Step 3: Check Visual Studio Build Tools
Write-Host "[3/5] Checking Visual Studio Build Tools..." -ForegroundColor Yellow
$vsWhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
if (Test-Path $vsWhere) {
    $vsInstallations = & $vsWhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($vsInstallations) {
        Write-Host "✓ Visual Studio Build Tools found" -ForegroundColor Green
    }
    else {
        Write-Host "⚠ Visual Studio Build Tools not found" -ForegroundColor Yellow
        Write-Host "  Tauri requires C++ build tools for Windows" -ForegroundColor Gray
        Write-Host "  Download from: https://visualstudio.microsoft.com/downloads/" -ForegroundColor Gray
        Write-Host "  Install 'Desktop development with C++' workload" -ForegroundColor Gray
    }
}
else {
    Write-Host "⚠ Visual Studio Installer not found" -ForegroundColor Yellow
    Write-Host "  Tauri requires C++ build tools for Windows" -ForegroundColor Gray
    Write-Host "  Download from: https://visualstudio.microsoft.com/downloads/" -ForegroundColor Gray
}
Write-Host ""

# Step 4: Install npm dependencies
Write-Host "[4/5] Installing npm dependencies..." -ForegroundColor Yellow
if (Test-CommandExists "npm") {
    try {
        npm install
        Write-Host "✓ npm dependencies installed successfully" -ForegroundColor Green
    }
    catch {
        Write-Host "✗ Failed to install npm dependencies" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Red
    }
}
else {
    Write-Host "✗ npm not found, skipping dependency installation" -ForegroundColor Red
}
Write-Host ""

# Step 5: Setup environment file
Write-Host "[5/5] Setting up environment file..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "✓ Created .env file from .env.example" -ForegroundColor Green
        Write-Host ""
        Write-Host "IMPORTANT: Please edit .env and configure your environment variables" -ForegroundColor Yellow
        Write-Host "For development without license, set:" -ForegroundColor Gray
        Write-Host "  SKIP_LICENSE_CHECK=true" -ForegroundColor Gray
        Write-Host "  DEV_MODE=true" -ForegroundColor Gray
    }
    else {
        Write-Host "⚠ .env.example not found" -ForegroundColor Yellow
    }
}
else {
    Write-Host "✓ .env file already exists" -ForegroundColor Green
}
Write-Host ""

# Summary
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Edit .env file with your configuration" -ForegroundColor Gray
Write-Host "  2. Run: .\start-tauri.ps1" -ForegroundColor Gray
Write-Host "  3. Or run: npm run tauri dev" -ForegroundColor Gray
Write-Host ""
Write-Host "For more information, see:" -ForegroundColor Yellow
Write-Host "  https://github.com/iamsrikanthnani/wisely" -ForegroundColor Gray
Write-Host ""
