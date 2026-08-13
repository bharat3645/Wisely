# Wisely 🚀

<a href="https://github.com/bharat3645/wisely">
  <img src="/images/app-image.png" alt="wisely banner" width="100%" />
</a>

---

[![Open Source](https://img.shields.io/badge/Open%20Source-❤️-blue)](https://github.com/bharat3645/wisely)
[![Tauri](https://img.shields.io/badge/Built%20with-Tauri-orange)](https://tauri.app/)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-blue)](https://reactjs.org/)
[![License](https://img.shields.io/badge/License-GPL%20v3-blue.svg)](LICENSE)
[![Fork](https://img.shields.io/badge/Fork%20of-iamsrikanthnani%2Fwisely-lightgrey?logo=github)](#credits--upstream-project)

> ### 🔀 This is a fork
>
> `bharat3645/wisely` is a **fork** of the original Wisely project created by **[Srikanth Nani](https://www.srikanthnani.com/)**, kept under the same GPL-3.0 license. It has no affiliation with, and isn't endorsed by, the upstream author or any `wisely.com` infrastructure — see [Credits & Upstream Project](#credits--upstream-project) for full attribution.
>
> What this fork actually adds on top of the original codebase is **[Interview Mode](#what-interview-mode-actually-adds)** — real-time screen reading plus a LeetCode / system-design / company-prep knowledge base for coding interviews.

> **The Open Source Alternative to Cluely** - A lightning-fast, privacy-first AI assistant that works seamlessly during meetings, interviews, and conversations without anyone knowing.

This is the **open source version** of the $15M company [Cluely](https://cluely.com/) 🎯. Experience the same powerful real-time AI assistance, but with complete transparency, privacy, and customization control.

## 📥 **Download Wisely**

<div align="center">

### 🚧 **No pre-built binaries yet — build from source**

This fork doesn't run any download infrastructure — `wisely.com` belongs to the upstream author and this repo has no access to it or equivalent hosting of its own.

[![GitHub Release](https://img.shields.io/github/v/release/bharat3645/wisely?style=for-the-badge&logo=github&label=Latest%20Release)](https://github.com/bharat3645/wisely/releases)

That badge reflects this fork's actual [Releases page](https://github.com/bharat3645/wisely/releases), which is currently empty: the automated `publish` CI workflow is blocked on missing Tauri code-signing secrets that only the repo owner can provision (see [Actions](https://github.com/bharat3645/wisely/actions)). Until that's resolved, build it yourself — see [Installation & Setup](#installation--setup) below.

**Target formats once builds are unblocked:** `.dmg` (macOS) • `.msi` (Windows) • `.exe` (Windows) • `.deb` (Linux) • `.rpm` (Linux) • `.AppImage` (Linux)

</div>

---

## ⚡ **The Ultimate Lightweight AI Companion**

<div align="center">

### 🎯 **Just 10MB • Always On Display • One Click Away**

**The world's most efficient AI assistant that lives on your desktop**

|       🪶 **Ultra Lightweight**       |         📺 **Always Visible**         |          ⚡ **Instant Access**          |
| :----------------------------------: | :-----------------------------------: | :-------------------------------------: |
|    **Only ~10MB** total app size     | **Translucent overlay** on any window | **One click** to activate AI assistance |
| **27x smaller** than Cluely (~270MB) |    Always on top, never intrusive     | Overlaps seamlessly with your workflow  |
|   **50% less compute power** usage   |      Perfect transparency level       |       Ready when you need it most       |

</div>

#### 📊 **Wisely vs Original Cluely**

|       Feature       |   🟢 **Wisely (Open Source)**   |      🔴 **Original Cluely**       |
| :-----------------: | :-----------------------------: | :-------------------------------: |
|    **App Size**     |          **~10MB** ⚡           |           **~270MB** 🐌           |
| **Size Difference** |       **27x Smaller** 🪶        | Bloated with unnecessary overhead |
|  **Compute Usage**  |     **50% Less CPU/RAM** 💚     |    Heavy resource consumption     |
|  **Startup Time**   |          **<100ms** ⚡          |          Several seconds          |
|     **Privacy**     | **100% Local with your LLM** 🔒 |       Data sent to servers        |
|      **Cost**       |    **Free & Open Source** 💝    |    **$15M company pricing** 💸    |

---

## What Interview Mode Actually Adds

This is the one part of the app that isn't in the upstream codebase — a dedicated screen for real-time coding-interview assistance, built as its own page/component (`src/components/InterviewMode`, `src/pages/interview-mode`) and reachable from the sidebar (**Interview Mode**, bottom item) or directly at `/interview-mode`. Open the dashboard with `Cmd+Shift+D` / `Ctrl+Shift+D` to get there.

Concretely, it's three pieces of new code working together:

**1. A screen-reading loop** (`src/lib/functions/screen-reader.function.ts`). While active, it captures the screen every 2 seconds via the same Tauri capture command the rest of the app uses, then does two things with each frame:
- Runs OCR entirely client-side with [Tesseract.js](https://github.com/naptha/tesseract.js).
- Separately sends the screenshot to whichever AI provider you've already configured in Dev Space (through the app's existing `universalAI` abstraction), asking it to describe any visible code, questions, or diagrams. There's no bundled/local vision model — quality, cost, and latency depend entirely on the provider you pick (a local Ollama vision model, OpenAI, Anthropic, etc.).

**2. Heuristic question/pattern detection**, also in `screen-reader.function.ts`. The OCR text and the AI's description are run through a set of hand-written regexes that tag matches as `coding` / `system-design` / `behavioral`, guess a difficulty (easy/medium/hard) from keyword hits, and guess a likely algorithm pattern (two pointers, sliding window, BFS/DFS, DP, etc.) the same way. **This part is plain keyword/regex matching in TypeScript, not a trained classifier or an LLM call** — it will miss or mislabel phrasing it doesn't recognize.

**3. A static interview knowledge base** (`src/lib/knowledge/coding-knowledge.ts`), bundled into the app and used to turn a detected pattern into an actual hint card: 13 LeetCode patterns (two pointers, sliding window, binary search, DFS, BFS, DP, backtracking, hash map, heap, trie, union-find, monotonic stack, graph algorithms) each with a description, time/space complexity, a Python template, tips, and example problem numbers; 7 system-design pattern write-ups (load balancing, caching, database design, message queues, microservices, CDN, rate limiting); and interview profiles for 5 companies (Google, Meta, Amazon, Microsoft, Apple) covering focus areas, typical rounds, and behavioral tips.

The `InterviewMode` UI ties these together: a **Start/Stop** toggle that kicks off the screen-reading loop and also asks the Tauri backend to monitor for screen sharing and optionally auto-hide the window when a share is detected; a manual **Capture Now** button for a one-off analysis without continuous polling; a feed of detected questions and generated hint cards; an always-visible pattern quick-reference grid; and clickable company-prep badges.

**Known limitations, stated plainly:**
- Detection is heuristic (regex/keyword-based), not semantic — treat suggestions as a prompt for your own judgment, not a verified answer.
- Vision quality/latency is whatever your configured AI provider gives you; there's no local vision model shipped with the app.
- This is new, actively-developed fork code that hasn't had the scrutiny of the shared upstream codebase — expect rough edges.

The repo also ships [`QUICK_START_INTERVIEW_MODE.md`](QUICK_START_INTERVIEW_MODE.md), a longer walkthrough for setting up local Ollama models and system prompts around this feature. Treat it as a usage/configuration guide rather than API documentation — it's written as a prep playbook, not a spec of what ships by default.

---

# Features

## Invisibility Mode

Wisely operates with complete stealth during sensitive scenarios. The application features a translucent overlay window that sits above all other applications, making it invisible in video calls, screen shares, and recordings. The window is designed to be screenshot-proof and undetectable in meeting platforms like Zoom, Google Meet, Microsoft Teams, and Slack Huddles. When sharing your screen or recording, Wisely remains invisible to your audience while providing you with real-time AI assistance.

## System Audio Capture

Capture and transcribe system audio in real-time. The system audio feature allows you to record audio directly from your computer's output, perfect for meetings, presentations, or any audio playing on your system. The captured audio is processed through your selected speech-to-text provider and can be automatically sent to the AI for analysis or transcription.

**Keyboard Shortcut:** `Cmd+Shift+M` (macOS) / `Ctrl+Shift+M` (Windows/Linux)

The system audio capture includes voice activity detection, real-time audio visualization, and automatic processing status indicators. Configure your preferred audio input devices in the Audio Settings page.

## Voice Input

Record your voice and convert it to text using advanced speech-to-text providers. The voice input feature supports multiple STT providers including OpenAI Whisper, ElevenLabs, Groq Whisper, and custom providers. Voice activity detection automatically identifies when you're speaking and processes your audio accordingly.

**Keyboard Shortcut:** `Cmd+Shift+A` (macOS) / `Ctrl+Shift+A` (Windows/Linux)

Voice input can be used in the main overlay window or within chat conversations for hands-free interaction with AI.

## Screenshot Capture

Capture screenshots and send them to AI for visual analysis. Wisely offers two screenshot modes:

**Screenshot Mode:** Capture the entire screen with a single click. The full screen is captured instantly and can be processed by AI.

**Selection Mode:** Click and drag to select a specific area of your screen to capture. This mode allows precise control over what you want the AI to analyze.

**Keyboard Shortcut:** `Cmd+Shift+S` (macOS) / `Ctrl+Shift+S` (Windows/Linux)

**Processing Modes:**

**Manual Mode:** Screenshots are captured and automatically added to your attached files. You can capture multiple screenshots and submit them later with your own prompt. This gives you full control over when and how screenshots are sent to the AI.

**Auto Mode:** Screenshots are automatically submitted to AI using your custom prompt. Configure a default prompt in Screenshot Settings that will be used every time a screenshot is captured. Only one screenshot can be submitted at a time in auto mode, providing instant AI analysis without manual intervention.

Configure your preferred screenshot mode and processing behavior in the Screenshot Settings page.

## File Attachments

Attach files to your AI conversations for analysis, review, or context. Wisely supports attaching multiple files at once, allowing you to send documents, images, code files, or any text-based content to the AI. Files are displayed as chips with file type indicators and can be removed individually or cleared all at once.

Drag and drop files directly into the input area, or use the file attachment button to browse and select files from your system. Attached files are processed and sent alongside your text prompt to provide context for AI responses.

# Wisely Dashboard

The Wisely Dashboard provides comprehensive access to all features and settings through an intuitive sidebar navigation. Access the dashboard using the keyboard shortcut `Cmd+Shift+D` (macOS) / `Ctrl+Shift+D` (Windows/Linux).

## Dashboard

The main dashboard displays your Wisely license status and usage statistics. Activate your license key to unlock faster AI responses, premium features, and priority support. View your token usage and API activity over time with detailed charts showing daily consumption patterns. Refresh your activity data to see real-time updates of your API usage.

## Chats

View and manage all your conversation history. Conversations are organized by date with searchable titles and message counts. Each conversation displays the number of messages and the last update time. Search through your conversations to quickly find specific topics or discussions.

**View Conversation:** Click any conversation to open the detailed view page where you can:

- Read the complete message history with timestamps
- Continue the conversation by sending new messages
- Attach files, screenshots, and voice recordings to extend the conversation
- Download the entire conversation as a markdown file
- Open the conversation in the overlay window for quick reference
- Delete conversations you no longer need

The view page supports continuous chat, allowing you to maintain context across multiple messages with the AI. All messages display with user and AI avatars, proper formatting, and timestamps grouped by date.

## System Prompts

Create, manage, and organize custom system prompts to control AI behavior. System prompts define how the AI responds and behaves across all interactions. The page displays all prompts in a grid layout with search functionality to quickly find specific prompts.

**Features:**

- Create new system prompts with custom names and instructions
- Edit existing prompts to refine AI behavior
- Delete prompts you no longer need
- Select active prompt that will be used for all AI interactions
- Search prompts by name or content
- AI-powered prompt generation to help create effective system prompts
- Visual indicators show which prompt is currently selected

Each system prompt card displays the prompt name, content preview, creation date, and action menu for editing or deleting. The selected prompt is highlighted with a green checkmark and colored border.

## App Settings

Configure core application behavior and appearance:

**Theme Settings:** Switch between light, dark, and system themes. The theme applies globally across the entire application including the overlay window and dashboard.

**Autostart:** Enable or disable automatic launch when your system starts. When enabled, Wisely launches silently in the background and is ready to use immediately.

**App Icon Visibility:** Control whether the Wisely icon appears in your dock or taskbar. Hide the icon for maximum stealth during sensitive scenarios, or keep it visible for easy access.

**Always On Top Mode:** Control whether the overlay window stays above all other applications. When enabled, Wisely remains visible regardless of which application you're using. Disable to allow the window to behave like normal applications.

## Responses

Customize how AI generates and displays responses:

**Response Length:** Control how detailed AI responses should be. Choose from:

- Short: Concise answers with essential information only
- Medium: Balanced responses with moderate detail
- Long: Comprehensive answers with thorough explanations
- Auto: Let the AI decide based on your question complexity

**Response Language:** Select the language for AI responses from over 50 supported languages. The language setting applies globally to all providers and conversations. Language support may vary depending on your selected LLM provider.

**Auto-Scroll Control:** Enable or disable automatic scrolling to the latest message. When enabled, the chat view automatically scrolls to show new responses as they arrive. Disable to maintain your current scroll position.

## Screenshot Settings

Configure screenshot capture behavior with granular control:

**Capture Method:**

- Screenshot Mode: Quickly capture the entire screen with one click
- Selection Mode: Click and drag to select a specific area to capture

**Processing Mode:**

- Manual Mode: Screenshots are captured and added to attached files for later submission with your own prompt. Capture multiple screenshots before submitting.
- Auto Mode: Screenshots are automatically submitted to AI using your custom prompt. Configure the auto prompt that will be used for instant analysis.

**Auto Prompt Configuration:** When auto mode is selected, specify the default prompt used for automatic screenshot analysis. This prompt is sent to the AI along with the screenshot without requiring manual input.

## Audio Settings

Configure audio input and output devices for voice interaction and system audio capture. Select your preferred microphone for voice recording and configure system audio capture devices. The page displays all available audio devices detected by your system with real-time device status.

## Cursor & Shortcuts

Manage cursor visibility and customize keyboard shortcuts:

**Cursor Settings:**

- Invisible: Completely hide the cursor when hovering over Wisely (not supported on Linux)
- Default: Standard cursor appearance
- Auto: Cursor automatically changes based on context (pointer, text cursor, or default)

**Keyboard Shortcuts:** Customize all global keyboard shortcuts:

- **Toggle Dashboard:** Open or close the dashboard window (Default: `Cmd+Shift+D` / `Ctrl+Shift+D`)
- **Toggle Window:** Show or hide the main overlay window (Default: `Cmd+\` / `Ctrl+\`)
- **Refocus Input Box:** Bring Wisely forward and focus the input area (Default: `Cmd+Shift+I` / `Ctrl+Shift+I`)
- **Move Window:** Hold modifier key and use arrow keys to move the overlay window continuously (Default: `Cmd` / `Ctrl`)
- **System Audio:** Toggle system audio capture on or off (Default: `Cmd+Shift+M` / `Ctrl+Shift+M`)
- **Voice Input:** Start voice recording for speech-to-text (Default: `Cmd+Shift+A` / `Ctrl+Shift+A`)
- **Screenshot:** Capture screenshot using configured mode (Default: `Cmd+Shift+S` / `Ctrl+Shift+S`)

All shortcuts can be customized to your preferred key combinations. The shortcut manager displays current bindings and allows you to record new shortcuts by pressing your desired key combination.

## Dev Space

The Dev Space provides advanced configuration for developers and power users to integrate custom AI providers and speech-to-text services.

**AI Providers:**

Configure AI language model providers from a comprehensive list of pre-configured services or create your own custom providers. Supported providers include OpenAI, Anthropic Claude, Google Gemini, xAI Grok, Mistral AI, Cohere, Perplexity, Groq, and Ollama.

**Custom AI Provider Setup:**

Add any LLM provider using curl commands. Wisely supports full streaming and non-streaming capabilities with complete flexibility:

1. Enter your curl command with the API endpoint and request structure
2. Configure authentication using Bearer tokens, API keys, or custom headers
3. Specify the response path to extract content from API responses (e.g., `choices[0].message.content`)
4. Toggle streaming support for real-time response generation
5. Create custom variables using `{{VARIABLE_NAME}}` format in your curl command

**Dynamic Variables:** Wisely automatically replaces these variables in your requests:

- `{{TEXT}}` - User's text input
- `{{IMAGE}}` - Base64 encoded image data
- `{{SYSTEM_PROMPT}}` - System instructions
- `{{MODEL}}` - AI model name
- `{{API_KEY}}` - API authentication key

**Example Custom Provider:**

```bash
curl -X POST https://api.example.com/v1/chat/completions \
  -H "Authorization: Bearer {{API_KEY}}" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "{{MODEL}}",
    "messages": [
      {"role": "system", "content": "{{SYSTEM_PROMPT}}"},
      {"role": "user", "content": "{{TEXT}}"}
    ]
  }'
```

**STT Providers:**

Configure speech-to-text providers from pre-configured services including OpenAI Whisper, ElevenLabs STT, Groq Whisper, Google Speech-to-Text, Deepgram, Azure Speech-to-Text, Speechmatics, Rev.ai, and IBM Watson STT.

**Custom STT Provider Setup:**

Add any speech-to-text provider using curl commands with complete control:

1. Enter your curl command with the API endpoint and audio data structure
2. Configure authentication and headers
3. Specify the response path to extract transcription text (e.g., `text` or `results[0].transcript`)
4. Support for various audio formats and sample rates
5. Create custom variables for flexible configuration

**Dynamic Variables for STT:**

- `{{AUDIO}}` - Audio file or blob data
- `{{API_KEY}}` - API authentication key
- `{{LANGUAGE}}` - Target transcription language
- Custom variables you define in your curl command

**Example Custom STT Provider:**

```bash
curl -X POST https://api.example.com/v1/audio/transcriptions \
  -H "Authorization: Bearer {{API_KEY}}" \
  -H "Content-Type: multipart/form-data" \
  -F "file={{AUDIO}}" \
  -F "model=whisper-1"
```

The Dev Space allows complete flexibility to integrate any AI or STT service that exposes a REST API, giving you unlimited options beyond pre-configured providers.

---

## Why Wisely?

Wisely redefines what an AI assistant can be. Built from the ground up with privacy, performance, and discretion in mind, it delivers enterprise-grade capabilities without compromising your data security or system resources.

## Complete Invisibility

Wisely operates with absolute stealth. The application features a translucent overlay window that sits seamlessly above all other applications, making it invisible to everyone except you.

**Undetectable Everywhere:**

The overlay window is designed to be invisible in video calls, screen shares, recordings, and screenshots. When you share your screen in Zoom, Google Meet, Microsoft Teams, or any other meeting platform, Wisely remains completely hidden from your audience. The translucent design makes it extremely difficult to capture in screenshots, and it won't appear on projectors or shared screens.

**Perfect Stealth Design:**

The window transparency can be adjusted to your preference, allowing you to see through it while keeping it functional. You can instantly show or hide the window using keyboard shortcuts, and move it anywhere on your screen with arrow keys. The always-on-top mode ensures it's accessible when you need it, while the hide feature makes it disappear completely when you don't.

**Critical Use Cases:**

Use Wisely confidently during job interviews to get real-time information without detection. Access product details instantly during sales calls while maintaining professionalism. Reference documentation during technical meetings without breaking your flow. Get learning assistance during educational presentations that's completely invisible to your audience. Analyze screenshots and get suggestions during design reviews without anyone knowing. Debug code and get syntax help during live coding sessions in complete stealth.

## Privacy-First Architecture

Your data stays yours. Wisely is engineered with privacy as the foundation, not an afterthought.

**Local Storage:**

All your conversations are stored locally in a SQLite database on your device. Chat history, messages, and attachments never leave your computer. The database is stored in your application data directory with full transaction safety and data integrity checks. Your conversations can be exported as markdown files and deleted anytime you want.

**Settings and Configuration:**

All application settings, AI provider configurations, custom system prompts, keyboard shortcuts, and preferences are stored in your browser's localStorage. This data remains on your device and is never transmitted anywhere. You have complete control over your configuration data.

**Secure Credentials:**

License keys and sensitive credentials are stored in encrypted secure storage in your application data directory, separate from other application data. API keys for AI providers are stored in localStorage and never sent to any server except directly to your chosen AI provider.

**Zero Server Dependency:**

Wisely makes API calls directly from your device to your chosen AI provider. There are no proxy servers, no middleware, and no data collection. Your conversations go straight from your device to OpenAI, Anthropic, Google, or whichever provider you choose. You can inspect every network request in your browser's developer tools to verify this claim.

**No Telemetry:**

Wisely has no analytics, no usage tracking, no data collection, and no telemetry of any kind. Your usage patterns, conversations, and behavior remain completely private. The application doesn't phone home, doesn't report statistics, and doesn't collect any information about how you use it.

**Offline Capability:**

The application works without an internet connection for all local features. You only need internet when making API calls to AI providers for responses. Everything else, including the interface, settings, chat history, and system prompts, works completely offline.

## Blazing Fast Performance

Built with Tauri and Rust, Wisely delivers native desktop performance that puts web-based alternatives to shame.

**Lightweight Binary:**

The entire application is approximately 10MB in size, making it 27 times smaller than the original Cluely and significantly smaller than Electron-based alternatives. Despite its tiny footprint, it includes a full React frontend, Rust backend, SQLite database, and all features.

**Instant Startup:**

Wisely launches in under 100 milliseconds. There's no splash screen, no loading spinner, and no waiting. Click the icon and it's ready to use immediately. This instant startup makes it perfect for quick queries and impromptu assistance.

**Native Performance:**

Built on Tauri, Wisely runs as a native application using your system's webview. There's no embedded Chromium, no browser overhead, and no unnecessary resource consumption. It uses 50% less RAM compared to Electron apps and has minimal CPU impact even during active use.

**Efficient Resource Usage:**

The application typically uses less than 50MB of RAM during normal operation. System audio capture, voice recording, and screenshot processing are optimized for performance. Multiple conversations, attached files, and chat history don't slow down the application.

**Cross-Platform:**

Wisely runs natively on macOS, Windows, and Linux with platform-specific optimizations. The same codebase delivers optimal performance on all three platforms, using native system APIs and respecting platform conventions.

## Complete Control

Own your AI experience. Wisely gives you unprecedented control over every aspect of the application.

**Any AI Provider:**

Connect to any LLM provider using simple curl commands. OpenAI, Anthropic, Google, xAI, Mistral, Cohere, Perplexity, Groq, Ollama, or your own custom endpoint. Switch providers anytime without losing your chat history or configuration. Use multiple providers for different use cases.

**Any STT Provider:**

Integrate any speech-to-text service using curl commands. OpenAI Whisper, ElevenLabs, Groq, Deepgram, Azure, Google, or custom providers. Full control over audio format, sample rate, and processing parameters. Test providers instantly to find the best accuracy for your voice and language.

**Custom System Prompts:**

Create unlimited system prompts to control AI behavior. Define personas, writing styles, response formats, and specialized knowledge domains. Switch between prompts instantly to adapt the AI to different scenarios. Use AI-powered generation to create effective prompts automatically.

**Flexible Configuration:**

Customize keyboard shortcuts for all actions. Adjust window transparency and always-on-top behavior. Configure screenshot capture modes and processing options. Set response length, language, and auto-scroll preferences. Choose audio input devices and capture settings. Everything is configurable to match your workflow.

**Open Source:**

The entire codebase is open source under GPL v3. You can inspect every line of code, verify privacy claims, audit security measures, and modify the application to suit your needs. Build it yourself, contribute improvements, or fork it for custom requirements.

## Always Ready

Wisely sits quietly on your desktop, consuming minimal resources while remaining instantly accessible.

**One-Click Access:**

Use keyboard shortcuts to instantly show or hide the window, open the dashboard, start voice recording, capture screenshots, or toggle system audio. The overlay window is always available when you need it and out of sight when you don't.

**Persistent History:**

All conversations are saved locally in SQLite with full context. Return to previous conversations anytime, continue where you left off, and search through your history. Export conversations as markdown for documentation or reference.

**Background Operation:**

Wisely can run silently in the background with the overlay hidden. Enable autostart to launch it automatically when your system boots. Hide the dock icon for maximum stealth while keeping the application running and accessible via keyboard shortcuts.

**Zero Maintenance:**

No subscriptions to manage, no accounts to maintain, and no services to configure beyond your AI provider. Once set up, Wisely just works. Updates are delivered automatically when available, and you control when to install them.

---

## 📋 Prerequisites & Dependencies

**Important**: Before installing the app, ensure all required system dependencies are installed for your platform:

👉 **[Tauri Prerequisites & Dependencies](https://v2.tauri.app/start/prerequisites/)**

This includes essential packages like WebKitGTK (Linux), system libraries, and other dependencies required for Tauri applications to run properly on your operating system.

---

## Installation & Setup

### Prerequisites

- **Node.js** (v18 or higher)
- **Rust** (latest stable)
- **npm** or **yarn**

### Windows Setup

For Windows users, we provide an automated setup script to streamline the installation process:

```powershell
# Run the automated setup script
.\scripts\setup-windows.ps1
```

This script will:
- Check for required dependencies (Node.js, Rust, Visual Studio Build Tools)
- Install npm dependencies
- Create `.env` file from template
- Provide guidance for missing dependencies

#### Manual Windows Setup

If you prefer manual setup or encounter issues:

1. **Install Visual Studio Build Tools**
   - Download from: [Visual Studio Downloads](https://visualstudio.microsoft.com/downloads/)
   - Install "Desktop development with C++" workload
   - This is required for compiling Rust dependencies

2. **Install Rust**
   - Download from: [https://rustup.rs/](https://rustup.rs/)
   - Follow the installation wizard
   - Restart your terminal after installation

3. **Install Node.js**
   - Download from: [https://nodejs.org/](https://nodejs.org/)
   - Choose the LTS version (v18 or higher)

4. **Configure Environment**
   - Use the provided `start-tauri.ps1` script for automatic environment configuration
   - Or manually add Rust to your PATH

#### Windows Troubleshooting

**Build Errors:**
- Ensure Visual Studio Build Tools are installed with C++ workload
- Try switching between MSVC and GNU toolchains: `rustup default stable-msvc` or `rustup default stable-gnu`
- Check that Windows SDK is installed

**Path Issues:**
- Run `start-tauri.ps1` which automatically configures paths
- Manually add `%USERPROFILE%\.cargo\bin` to PATH if needed

**Permission Errors:**
- Run PowerShell as Administrator
- Enable script execution: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`

### Quick Start

```bash
# Clone the repository
git clone https://github.com/bharat3645/wisely.git
cd wisely

# Install dependencies
npm install

# Start development server
npm run tauri dev
```

### Environment Variables

Wisely requires certain environment variables to be set for building from source. These variables are used for API communication, license validation, and optional analytics.

> **Note on `APP_ENDPOINT` / `API_ACCESS_KEY`:** these point at a license-validation backend (`api.wisely.com`) that belongs to the upstream author, not this fork. This fork doesn't operate that backend and has no access keys to hand out for it. To build and run this fork, skip straight to **Development Mode** below and set `SKIP_LICENSE_CHECK=true`.

#### Required Variables

Create a `.env` file in the project root (copy from `.env.example`):

```bash
cp .env.example .env
```

The template defines:

- **`APP_ENDPOINT`** - Backend API endpoint for license and API management (upstream infrastructure this fork doesn't run — see note above)
- **`API_ACCESS_KEY`** - Authentication key for that backend (this fork cannot issue these)

#### Optional Variables

- **`POSTHOG_API_KEY`** - PostHog API key for anonymous usage analytics
  - Optional: Leave empty to disable analytics
  - Get your key from: [https://posthog.com/](https://posthog.com/)

#### Development Mode

For local development, and to run this fork without upstream's license backend, set:

```bash
SKIP_LICENSE_CHECK=true
DEV_MODE=true
```

Some license-gated UI (activation status, premium-tier messaging) will simply reflect "no license" in this mode — the rest of the app, including Interview Mode, doesn't depend on it.

> **⚠️ Security Note**: Never commit your `.env` file to version control. It's already included in `.gitignore`.

### Build for Production

```bash
# Build the application
npm run tauri build
```

This creates platform-specific installers in `src-tauri/target/release/bundle/`:

- **macOS**: `.dmg`
- **Windows**: `.msi`, `.exe`
- **Linux**: `.deb`, `.rpm`, `.AppImage`

---

## Contributing

We keep contributions focused so Wisely stays lean and reliable.

- ✅ We currently accept bug-fix pull requests and improvements to existing functionality.
- ❌ We are not accepting feature requests, new AI/STT providers, or large UI overhauls via PR.

This fork doesn't run a paid-license bounty program — that was specific to the upstream project's own infrastructure (`wisely.com/contribute`, `support@wisely.com`), which this repository has no access to or control over.

### How to Contribute

1. Check [open issues](https://github.com/bharat3645/wisely/issues) on this repo, or open a new one describing the bug or improvement.
2. Fork the repository and create a feature branch.
3. Fix the bug, add tests where applicable, and submit a clear PR description.

### **Contributing Guidelines**

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

---

## 📄 License

This project is licensed under the **GNU General Public License v3.0** - see the [LICENSE](LICENSE) file for details.

---

## Credits & Upstream Project

`bharat3645/wisely` is a fork of **Wisely**, originally created by **[Srikanth Nani](https://www.srikanthnani.com/)** ([@iamsrikanthnani](https://github.com/iamsrikanthnani)) and released under the GNU GPL-3.0 license — this fork is distributed under that same license, per its terms.

The `iamsrikanthnani/wisely` repository this fork originally branched from is no longer available at that URL; its author has since continued the project under a new name, **Pluely** ([github.com/iamsrikanthnani/pluely](https://github.com/iamsrikanthnani/pluely), [pluely.com](https://pluely.com/)). If you're looking for the original author's actively maintained version, official releases, support channel, or a way to support their work directly, that's the right place — this fork doesn't operate `wisely.com` or any equivalent infrastructure of its own, which is why those links have been removed from this README rather than left pointing at pages this fork doesn't control.

What this fork adds on top of the original codebase is documented above in [What Interview Mode Actually Adds](#what-interview-mode-actually-adds).

---

## 🙏 Acknowledgments

- **[Cluely](https://cluely.com/)** - Inspiration for this open source alternative
- **[Tauri](https://tauri.app/)** - Amazing desktop framework
- **[tauri-nspanel](https://github.com/ahkohd/tauri-nspanel)** - macOS native panel integration for Tauri
- **[shadcn/ui](https://ui.shadcn.com/)** - Beautiful UI components
- **[@ricky0123/vad-react](https://github.com/ricky0123/vad)** - Voice Activity Detection
- **[OpenAI](https://openai.com/)** - GPT models and Whisper API
- **[Anthropic](https://anthropic.com/)** - Claude AI models
- **[xAI](https://x.ai/)** - Grok AI models
- **[Google](https://gemini.google.com/)** - Gemini AI models

---

## 🔗 Links

- **This fork**: [github.com/bharat3645/wisely](https://github.com/bharat3645/wisely)
- **Issues**: [GitHub Issues](https://github.com/bharat3645/wisely/issues)
- **Upstream project**: `iamsrikanthnani/wisely` — the repo this was forked from; that URL no longer resolves, as its author has since continued the project as **Pluely**: [github.com/iamsrikanthnani/pluely](https://github.com/iamsrikanthnani/pluely) · [pluely.com](https://pluely.com/) (see [Credits & Upstream Project](#credits--upstream-project))
- **Cluely** (inspiration for the category): [cluely.com](https://cluely.com/)

---

### 🌐 **This Fork**

[![GitHub](https://img.shields.io/badge/GitHub-bharat3645-black?style=for-the-badge&logo=github)](https://github.com/bharat3645)&nbsp;
[![Repo](https://img.shields.io/badge/Repo-bharat3645%2Fwisely-black?style=for-the-badge&logo=github)](https://github.com/bharat3645/wisely)&nbsp;
[![License](https://img.shields.io/badge/License-GPL%20v3-black?style=for-the-badge&logo=gnu&logoColor=white)](LICENSE)

---

**This fork is maintained by [bharat3645](https://github.com/bharat3645).** The original Wisely was created by **[Srikanth Nani](https://www.srikanthnani.com/)** and is now developed under the name **[Pluely](https://github.com/iamsrikanthnani/pluely)**.

_Experience the power of Cluely, but with complete transparency and control over your data._
