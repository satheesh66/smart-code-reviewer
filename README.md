# Smart Code Reviewer

AI-powered code review tool that analyzes GitHub PRs and code snippets for readability, structure, maintainability, efficiency, and potential bugs — before human review.

## Features

- **GitHub PR Review** — Paste a PR URL to get a full AI-powered review with themed finding groups
- **Code Paste Review** — Paste code snippets for quick reviews with 6 categories
- **Private repo support** — Bring your own GitHub token for private repositories
- **Multi-provider** — Claude (Anthropic), GPT (OpenAI), Gemini (Google)
- **Intelligent batching** — Large PRs are split into batches for parallel review, then synthesized
- **Severity levels** — Info, Warning, Critical with color-coded badges
- **Actionable feedback** — Every finding includes a concrete suggestion for how to fix it
- **Bring your own key** — API keys entered in the UI, never stored or logged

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

#### PR Review (Primary Mode)

1. Paste a GitHub PR URL (e.g. `https://github.com/owner/repo/pull/123`)
2. Enter a GitHub token (required for private repos, optional for public)
3. Select an AI provider and enter your API key
4. Click **Review PR**
5. View the themed review with summary, design verdict, and grouped findings

#### Code Paste (Secondary Mode)

1. Click the **Paste Code** tab
2. Paste your code and select the language
3. Select an AI provider and enter your API key
4. Click **Review Code**
5. View the review with 6 categories, suggestions, and an overall score

## API Keys

You'll need an API key from at least one AI provider:

| Provider | Get a key |
|----------|-----------|
| Anthropic (Claude) | https://console.anthropic.com/ |
| OpenAI (GPT) | https://platform.openai.com/api-keys |
| Google (Gemini) | https://aistudio.google.com/apikey |

For private repos, you also need a **GitHub Personal Access Token** with `repo` scope:
- Create one at https://github.com/settings/tokens

All keys are sent directly to their respective APIs over HTTPS. They are **never stored, logged, or sent anywhere else**.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                             │
│                                                             │
│  PR URL + GitHub Token + Provider + API Key                 │
│         │                                                   │
│         ▼                                                   │
│  ┌─────────────┐    toggle    ┌──────────────┐              │
│  │  PR Review   │◄───────────►│  Code Paste   │             │
│  │  (primary)   │             │  (secondary)  │             │
│  └──────┬──────┘              └──────┬───────┘              │
│         │                            │                      │
└─────────┼────────────────────────────┼──────────────────────┘
          │ POST /api/review-pr        │ POST /api/review
          ▼                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      EXPRESS SERVER                          │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                  PR Review Route                      │   │
│  │                                                      │   │
│  │  1. Validate inputs (prUrl, githubToken, provider)   │   │
│  │  2. Call GitHub Service                              │   │
│  │  3. Call File Batcher                                │   │
│  │  4. Call PR Review Orchestrator                      │   │
│  └──────┬───────────────────────────────────────────────┘   │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────────┐                                       │
│  │  GitHub Service   │──── GitHub REST API ────►  GitHub    │
│  │                   │                                      │
│  │  Fetches:         │◄── PR metadata, commits,             │
│  │  - PR title/desc  │    file list, file contents,         │
│  │  - Commit msgs    │    diff hunks                        │
│  │  - Changed files  │                                      │
│  │  - Full file src  │                                      │
│  └──────┬───────────┘                                       │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────────┐                                       │
│  │  File Batcher     │                                      │
│  │                   │                                      │
│  │  Small files      │──► Batch together (≤2000 lines)      │
│  │  (<200 lines)     │                                      │
│  │                   │                                      │
│  │  Large files      │──► Individual calls                  │
│  │  (≥200 lines)     │                                      │
│  └──────┬───────────┘                                       │
│         │                                                   │
│         ▼                                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              PR Review Orchestrator                    │   │
│  │                                                      │   │
│  │  Step 1: Parallel AI calls per batch                 │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐                │   │
│  │  │ Batch 1 │ │ Batch 2 │ │ File N  │  ◄── parallel  │   │
│  │  │ (small  │ │ (small  │ │ (large  │                 │   │
│  │  │  files) │ │  files) │ │  file)  │                 │   │
│  │  └────┬────┘ └────┬────┘ └────┬────┘                │   │
│  │       │           │           │                      │   │
│  │       ▼           ▼           ▼                      │   │
│  │  Step 2: Synthesis call                              │   │
│  │  ┌──────────────────────────────────────┐            │   │
│  │  │  Combines all batch results into:    │            │   │
│  │  │  - PR-level summary + score          │            │   │
│  │  │  - Design verdict                    │            │   │
│  │  │  - Themed finding groups             │            │   │
│  │  │    (e.g. "Error Handling",           │            │   │
│  │  │     "Security", "Naming")            │            │   │
│  │  └──────────────────────────────────────┘            │   │
│  └──────┬───────────────────────────────────────────────┘   │
│         │                                                   │
│         │         ┌─────────────────────────┐               │
│         │         │   Provider Adapters      │               │
│         ├────────►│   (reused as-is)        │               │
│         │         │                         │               │
│         │         │  ┌───────────────────┐  │               │
│         │         │  │ Anthropic (Claude) │  │               │
│         │         │  ├───────────────────┤  │               │
│         │         │  │ OpenAI (GPT)      │  │               │
│         │         │  ├───────────────────┤  │               │
│         │         │  │ Google (Gemini)   │  │               │
│         │         │  └───────────────────┘  │               │
│         │         └─────────────────────────┘               │
│         │                                                   │
└─────────┼───────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────┐
│                     FRONTEND RESULTS                         │
│                                                             │
│  ┌─────────────────────────────────────────┐                │
│  │  PR Summary Card                        │                │
│  │  Score: 7/10 | "Solid PR with minor..." │                │
│  └─────────────────────────────────────────┘                │
│                                                             │
│  ┌─────────────────────────────────────────┐                │
│  │  Design Verdict                          │                │
│  │  "Overall approach is sound, but..."    │                │
│  └─────────────────────────────────────────┘                │
│                                                             │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │  Error Handling   │  │  Security        │                 │
│  │  ┌─────────────┐ │  │  ┌─────────────┐ │                 │
│  │  │⚠ auth.js:42 │ │  │  │✖ api.js:15  │ │                 │
│  │  │⚠ utils.js:8 │ │  │  │ℹ config.js  │ │                 │
│  │  └─────────────┘ │  │  └─────────────┘ │                 │
│  └──────────────────┘  └──────────────────┘                 │
│                                                             │
│  ┌──────────────────┐  ┌──────────────────┐                 │
│  │  Code Quality     │  │  Positive Notes  │                 │
│  │  ┌─────────────┐ │  │  ┌─────────────┐ │                 │
│  │  │ℹ index.js:3 │ │  │  │ℹ Clean auth │ │                 │
│  │  └─────────────┘ │  │  │ℹ Good tests │ │                 │
│  └──────────────────┘  │  └─────────────┘ │                 │
│                        └──────────────────┘                 │
└─────────────────────────────────────────────────────────────┘
```

## Deployment (Render)

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → **New** → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
5. Click **Create Web Service**

No environment variables are needed — users provide their own keys in the UI.

> **Note:** Render's free tier sleeps after 15 minutes of inactivity. The first request after sleeping takes ~30 seconds to cold start.

## Tech Stack

- **Backend:** Node.js, Express
- **Frontend:** Vanilla HTML, CSS, JavaScript (no build step)
- **AI SDKs:** @anthropic-ai/sdk, openai, @google/genai
- **GitHub Integration:** GitHub REST API (no SDK, native fetch)

## Project Structure

```
├── server.js                      # Express entry point
├── src/
│   ├── routes/
│   │   ├── review.js              # POST /api/review (code paste)
│   │   └── reviewPR.js            # POST /api/review-pr (PR review)
│   ├── providers/
│   │   ├── index.js               # Provider factory
│   │   ├── anthropic.js           # Claude adapter
│   │   ├── openai.js              # OpenAI adapter
│   │   └── gemini.js              # Gemini adapter
│   ├── github/
│   │   ├── fetchPR.js             # GitHub API service
│   │   └── batchFiles.js          # Intelligent file batching
│   ├── services/
│   │   └── reviewPR.js            # PR review orchestrator
│   └── prompt/
│       ├── buildPrompt.js         # Code paste prompt + schemas
│       └── buildPRPrompt.js       # PR review prompts + schemas
├── public/
│   ├── index.html                 # Single-page UI
│   ├── style.css                  # Styles
│   └── app.js                     # Frontend logic
└── package.json
```
