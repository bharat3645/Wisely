# Pluely Tauri Development Launcher for Windows
# This script configures the environment and starts the Tauri development server

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Pluely - Tauri Development Server" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if a command exists
function Test-CommandExists {
    param($command)
    $null = Get-Command $command -ErrorAction SilentlyContinue
    return $?
}

# Check for required dependencies
Write-Host "Checking dependencies..." -ForegroundColor Yellow

$missingDeps = @()

if (-not (Test-CommandExists "node")) {
    $missingDeps += "Node.js"
}

if (-not (Test-CommandExists "npm")) {
    $missingDeps += "npm"
}

if (-not (Test-CommandExists "cargo")) {
    $missingDeps += "Rust (cargo)"
}

if ($missingDeps.Count -gt 0) {
    Write-Host ""
    Write-Host "ERROR: Missing required dependencies:" -ForegroundColor Red
    foreach ($dep in $missingDeps) {
        Write-Host "  - $dep" -ForegroundColor Red
    }
    Write-Host ""
    Write-Host "Please install the missing dependencies:" -ForegroundColor Yellow
    Write-Host "  Node.js: https://nodejs.org/" -ForegroundColor Gray
    Write-Host "  Rust: https://rustup.rs/" -ForegroundColor Gray
    Write-Host ""
    Write-Host "For complete setup instructions, see:" -ForegroundColor Yellow
    Write-Host "  https://v2.tauri.app/start/prerequisites/" -ForegroundColor Gray
    Write-Host ""
    pause
    exit 1
}

Write-Host "[OK] All required dependencies found" -ForegroundColor Green
Write-Host ""

# Configure environment paths
Write-Host "Configuring environment..." -ForegroundColor Yellow

# Merge system and user PATH
$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

# Add MinGW tools path if it exists
$mingwPath = "$env:USERPROFILE\.rustup\toolchains\stable-x86_64-pc-windows-gnu\lib\rustlib\x86_64-pc-windows-gnu\bin\self-contained"
if (Test-Path $mingwPath) {
    $env:Path += ";$mingwPath"
    Write-Host "[OK] MinGW tools path added: $mingwPath" -ForegroundColor Green
}
else {
    Write-Host "[WARN] MinGW tools not found at: $mingwPath" -ForegroundColor Yellow
    Write-Host "  This is normal if you're using MSVC toolchain" -ForegroundColor Gray
}

Write-Host ""

# Check for .env file
if (-not (Test-Path ".env")) {
    Write-Host "[WARN] No .env file found" -ForegroundColor Yellow
    Write-Host "  Creating from .env.example..." -ForegroundColor Gray
    if (Test-Path ".env.example") {
        Copy-Item ".env.example" ".env"
        Write-Host "[OK] Created .env file" -ForegroundColor Green
        Write-Host ""
        Write-Host "IMPORTANT: Please edit .env and configure your environment variables" -ForegroundColor Yellow
        Write-Host "Or set SKIP_LICENSE_CHECK=true for development without license" -ForegroundColor Gray
        Write-Host ""
    }
    else {
        Write-Host "  .env.example not found, continuing anyway..." -ForegroundColor Gray
    }
}

# Display environment info
Write-Host "Environment Information:" -ForegroundColor Cyan
Write-Host "  Node.js: $(node --version)" -ForegroundColor Gray
Write-Host "  npm: $(npm --version)" -ForegroundColor Gray
Write-Host "  Rust: $(rustc --version)" -ForegroundColor Gray
Write-Host ""

# Start Tauri development server
Write-Host "Starting Tauri development server..." -ForegroundColor Cyan
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Gray
Write-Host ""

try {
    npm run tauri dev
}
catch {
    Write-Host ""
    Write-Host "ERROR: Failed to start Tauri development server" -ForegroundColor Red
    Write-Host "Error details: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting tips:" -ForegroundColor Yellow
    Write-Host "  1. Ensure all dependencies are installed: npm install" -ForegroundColor Gray
    Write-Host "  2. Check Tauri prerequisites: https://v2.tauri.app/start/prerequisites/" -ForegroundColor Gray
    Write-Host "  3. Try running: npm run build" -ForegroundColor Gray
    Write-Host ""
    pause
    exit 1
}
