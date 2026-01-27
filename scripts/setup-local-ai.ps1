# Pluely Local AI Setup - Windows
# PowerShell script to set up Ollama for local AI

Write-Host "🚀 Pluely Local AI Setup for Windows" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Green
Write-Host ""

# Check if Ollama is installed
$ollamaPath = Get-Command ollama -ErrorAction SilentlyContinue

if ($ollamaPath) {
    Write-Host "✅ Ollama is already installed" -ForegroundColor Green
    ollama --version
} else {
    Write-Host "📦 Installing Ollama..." -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please install Ollama from: https://ollama.com/download/windows" -ForegroundColor Cyan
    Write-Host "Or run: winget install Ollama.Ollama" -ForegroundColor Cyan
    Write-Host ""
    
    # Try winget installation
    $wingetPath = Get-Command winget -ErrorAction SilentlyContinue
    if ($wingetPath) {
        $response = Read-Host "Install using winget? (y/n)"
        if ($response -eq "y") {
            winget install Ollama.Ollama
        }
    }
    
    # Verify installation
    $ollamaPath = Get-Command ollama -ErrorAction SilentlyContinue
    if (-not $ollamaPath) {
        Write-Host "❌ Ollama installation failed" -ForegroundColor Red
        Write-Host "Please install manually from: https://ollama.com/download/windows" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""
Write-Host "🧠 Downloading optimal model for interviews..." -ForegroundColor Yellow
Write-Host ""

# Download fastest model
Write-Host "Downloading llama3.2:3b (fastest model - recommended)..." -ForegroundColor Cyan
ollama pull llama3.2:3b

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next steps:" -ForegroundColor Yellow
Write-Host "1. Ollama should auto-start (check system tray)"
Write-Host "2. Open Pluely"
Write-Host "3. Go to Settings → Dev Space"
Write-Host "4. Select provider: Ollama"
Write-Host "5. Set model: llama3.2:3b"
Write-Host "6. Test: Ask any question!"
Write-Host ""
Write-Host "🎯 For interviews:" -ForegroundColor Cyan
Write-Host "  - Preload model: ollama run llama3.2:3b"
Write-Host "  - Expected latency: 10-50ms"
Write-Host "  - No internet required!"
Write-Host ""
Write-Host "📖 Full guide: See LOCAL_AI_SETUP.md" -ForegroundColor Yellow
Write-Host ""
Write-Host "🚀 Ready! Good luck with your interview!" -ForegroundColor Green
