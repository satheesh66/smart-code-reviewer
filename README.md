# Smart Code Reviewer

AI-powered code review tool that analyzes your code for readability, structure, maintainability, efficiency, and potential bugs — before human review.

## Features

- **Multi-language support** — JavaScript, TypeScript, Python
- **Multi-provider support** — Claude (Anthropic), GPT (OpenAI), Gemini (Google)
- **6 review categories** — Readability, Structure, Maintainability, Efficiency, Bug Risks, Positive Notes
- **Severity levels** — Info, Warning, Critical with color-coded badges
- **Overall score** — 1-10 quality rating with visual indicator
- **Bring your own key** — API keys are entered in the UI, never stored or logged

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v20 or higher

### Installation

```bash
git clone https://github.com/satheesh66/smart-code-reviewer.git
cd smart-code-reviewer
npm install
```

### Running Locally

```bash
node server.js
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Usage

1. Paste your code into the editor
2. Select the language (JavaScript, TypeScript, or Python)
3. Select an AI provider (Claude, GPT, or Gemini)
4. Enter your API key for the selected provider
5. Click **Review Code**
6. View the structured review with severity-coded findings and an overall score

## API Keys

You'll need an API key from at least one provider:

| Provider | Get a key |
|----------|-----------|
| Anthropic (Claude) | https://console.anthropic.com/ |
| OpenAI (GPT) | https://platform.openai.com/api-keys |
| Google (Gemini) | https://aistudio.google.com/apikey |

Keys are sent directly from the server to the selected provider over HTTPS. They are **never stored, logged, or sent anywhere else**.

## Deployment (Render)

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → **New** → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
5. Click **Create Web Service**

No environment variables are needed — users provide their own API keys in the UI.

> **Note:** Render's free tier sleeps after 15 minutes of inactivity. The first request after sleeping takes ~30 seconds to cold start.

## Tech Stack

- **Backend:** Node.js, Express
- **Frontend:** Vanilla HTML, CSS, JavaScript (no build step)
- **AI SDKs:** @anthropic-ai/sdk, openai, @google/genai

## Project Structure

```
├── server.js                  # Express entry point
├── src/
│   ├── routes/
│   │   └── review.js          # POST /api/review endpoint
│   ├── providers/
│   │   ├── index.js           # Provider factory
│   │   ├── anthropic.js       # Claude adapter
│   │   ├── openai.js          # OpenAI adapter
│   │   └── gemini.js          # Gemini adapter
│   └── prompt/
│       └── buildPrompt.js     # Prompt builder + JSON schemas
├── public/
│   ├── index.html             # Single-page UI
│   ├── style.css              # Styles
│   └── app.js                 # Frontend logic
└── package.json
```

## How It Works

1. User submits code via the frontend
2. The server prepends line numbers to the code and builds a structured prompt
3. The prompt is sent to the selected AI provider with instructions to return JSON
4. The AI returns a structured review with findings per category, severity levels, and line references
5. The frontend renders the review as color-coded cards with an overall score
