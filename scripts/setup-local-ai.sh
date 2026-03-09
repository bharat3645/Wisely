#!/bin/bash
# Wisely Local AI Quick Setup Script
# Installs Ollama and downloads optimal model for interviews

set -e

echo "🚀 Wisely Local AI Setup"
echo "========================"
echo ""

# Detect OS
OS="$(uname -s)"
case "${OS}" in
    Linux*)     MACHINE=Linux;;
    Darwin*)    MACHINE=Mac;;
    CYGWIN*|MINGW*|MSYS*)    MACHINE=Windows;;
    *)          MACHINE="UNKNOWN:${OS}"
esac

echo "Detected OS: $MACHINE"
echo ""

# Check if Ollama is installed
if command -v ollama &> /dev/null; then
    echo "✅ Ollama is already installed"
    ollama --version
else
    echo "📦 Installing Ollama..."
    
    if [ "$MACHINE" = "Linux" ]; then
        curl -fsSL https://ollama.com/install.sh | sh
    elif [ "$MACHINE" = "Mac" ]; then
        echo "Please install Ollama from: https://ollama.com/download/mac"
        echo "Or run: brew install ollama"
        exit 1
    else
        echo "Please install Ollama from: https://ollama.com/download"
        exit 1
    fi
fi

echo ""
echo "🧠 Downloading optimal model for interviews..."
echo ""

# Download fastest model
echo "Downloading llama3.2:3b (fastest model - recommended)..."
ollama pull llama3.2:3b

echo ""
echo "✅ Setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Start Ollama: ollama serve"
echo "2. Open Wisely"
echo "3. Go to Settings → Dev Space"
echo "4. Select provider: Ollama"
echo "5. Set model: llama3.2:3b"
echo "6. Test: Ask any question!"
echo ""
echo "🎯 For interviews:"
echo "  - Preload model: ollama run llama3.2:3b"
echo "  - Expected latency: 10-50ms"
echo "  - No internet required!"
echo ""
echo "📖 Full guide: See LOCAL_AI_SETUP.md"
echo ""
echo "🚀 Ready! Good luck with your interview!"
