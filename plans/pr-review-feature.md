# Plan: PR Review Feature + Prompt Improvements

> Source PRD: conversation-based PRD from Smart Code Reviewer interview-prep project

## Architectural decisions

Durable decisions that apply across all phases:

- **Routes**: `POST /api/review` (code paste, exists), `POST /api/review-pr` (new — PR review)
- **Schema (code paste)**: Existing 6-category structure enhanced with `summary`, `designVerdict`, and `suggestion` per finding
- **Schema (PR review)**: `{ overallScore, summary, designVerdict, groups: [{ theme, findings[] }] }` — AI decides grouping themes
- **Key models**: `PRData { title, description, commits, files[] }`, `Batch { files[], totalLines }`, `ThemedGroup { theme, findings[] }`
- **Third-party boundaries**: GitHub REST API for PR data, AI providers reused via existing adapter pattern
- **Auth**: BYO-key for everything — GitHub token + AI API key entered in UI, never stored or logged
- **Batching strategy**: Files <200 lines batched together (≤2000 lines/batch), files ≥200 lines get individual calls, final synthesis call combines all results
- **File limits**: Default 50 files, optional full review checkbox for larger PRs

---

## Phase 1: Prompt & Schema Improvements

**User stories**: Improved review quality with executive summary, design-level feedback, and actionable suggestions in code paste mode

### What to build

Upgrade the existing code paste review flow end-to-end. Rewrite the system prompt to be sharper and less verbose. Add `summary` (2-3 sentence executive overview), `designVerdict` (high-level architecture assessment), and `suggestion` (concrete fix) fields to the output. Update both `reviewSchema` and `geminiSchema`. Update the frontend to render summary above categories, design verdict as a highlighted card, and suggestions inline with findings. The existing code paste flow should produce richer, more useful reviews after this phase.

### Acceptance criteria

- [ ] System prompt is rewritten: no persona fluff, compressed category guidance, context-awareness for code size, ordering instruction (most important first)
- [ ] `reviewSchema` and `geminiSchema` include `summary` (string), `designVerdict` (string), and `suggestion` (string per finding)
- [ ] Frontend renders `summary` as a text block above category cards
- [ ] Frontend renders `designVerdict` as a highlighted card between score and categories
- [ ] Frontend renders `suggestion` inside each finding (visually distinct from the message)
- [ ] All three providers (Claude, OpenAI, Gemini) return valid responses with the new fields
- [ ] Review depth adapts to code size (short snippet = fewer findings)

---

## Phase 2: GitHub PR Fetching

**User stories**: User pastes a GitHub PR URL and the app fetches PR metadata, commits, and changed files (public and private repos)

### What to build

A GitHub service module that parses a PR URL (e.g. `github.com/owner/repo/pull/123`), calls the GitHub REST API with the user's token, and returns structured PR data. A new `POST /api/review-pr` route that accepts `{ prUrl, githubToken, provider, apiKey, fullReview }`, validates inputs, and calls the GitHub service. A basic PR input form in the frontend (URL + GitHub token fields) that calls the new endpoint and displays the raw PR info (title, file count, commit count) as confirmation. No AI review yet — this phase proves the GitHub fetch pipeline works end-to-end.

### Acceptance criteria

- [ ] GitHub service parses PR URLs correctly (`github.com/owner/repo/pull/123` format)
- [ ] Fetches PR title, description, commit messages, and changed files list with patches
- [ ] Fetches full file content for each changed file (for context)
- [ ] Works with both public repos (token optional) and private repos (token required)
- [ ] Handles pagination for PRs with many files
- [ ] Respects 50-file default limit; fetches all when `fullReview` is true
- [ ] New route validates inputs and returns structured PR data
- [ ] Frontend has PR URL input + GitHub token input and displays fetched PR metadata
- [ ] Clear error messages for: invalid URL format, bad token, repo not found, PR not found

---

## Phase 3: PR Review — Single Batch (Small PRs)

**User stories**: Small PRs (under ~10 files) get a full AI-powered review with PR-level summary, design verdict, and intelligently themed finding groups

### What to build

A PR prompt engine that builds review prompts including PR description, commit messages, and file contents with diff markers. A PR review orchestrator that sends all files as a single batch to the AI provider and gets back themed findings. The AI prompt instructs the model to group findings by theme (e.g. "Error Handling", "Security", "Code Quality") rather than by file. The frontend renders PR review results: summary card, design verdict, and themed group cards where each finding references file + line.

### Acceptance criteria

- [ ] PR prompt includes PR title, description, commit messages, and full file contents with changed lines marked
- [ ] AI returns themed groups (not per-file) with findings referencing specific files and lines
- [ ] PR-level summary and design verdict are generated
- [ ] Overall score reflects the entire PR, not individual files
- [ ] Frontend renders themed group cards with file:line references per finding
- [ ] Each finding includes severity, message, and suggestion
- [ ] Works end-to-end: paste PR URL → fetch → review → themed results displayed

---

## Phase 4: Hybrid Batching for Large PRs

**User stories**: Large PRs (10-50+ files) are reviewed via intelligent batching with parallel AI calls, with an option for full review beyond the 50-file limit

### What to build

A file batcher that splits changed files into groups: small files (<200 lines) batched together up to ~2000 lines per batch, large files (≥200 lines) reviewed individually. The orchestrator fires all batch AI calls in parallel, then runs a synthesis call that combines batch-level results into the final themed output. Add a "Full review" checkbox to the UI that warns about increased token usage and time, enabling review of PRs beyond the 50-file default limit. Add progress indication showing batch completion status.

### Acceptance criteria

- [ ] File batcher correctly groups small files and isolates large files
- [ ] Batch AI calls run in parallel via `Promise.all()`
- [ ] Synthesis call combines all batch results into coherent themed groups without duplicates
- [ ] "Full review" checkbox appears when PR has 50+ files
- [ ] Checkbox shows warning text about token/time cost
- [ ] Progress indicator shows how many batches are complete out of total
- [ ] Results quality is comparable between single-batch and multi-batch reviews

---

## Phase 5: UI Polish & Deploy

**User stories**: PR review is the primary mode, code paste is secondary, app is deployed with a live URL

### What to build

Finalize the UI layout with PR review as the default view and a tab/link to switch to code paste mode. Polish the themed group cards, file references, severity badges, and responsive layout. Add the ASCII data flow diagram and updated usage docs to the README. Push to GitHub and deploy to Render with a live URL.

### Acceptance criteria

- [ ] PR review is the default/primary view on page load
- [ ] "Paste code instead" toggle switches to code paste mode (and back)
- [ ] Both modes share the provider/API key inputs
- [ ] UI is responsive and professional on mobile and desktop
- [ ] README includes ASCII data flow diagram
- [ ] README documents both PR review and code paste modes
- [ ] README documents GitHub token requirements
- [ ] App is deployed to Render with a working live URL
- [ ] All flows work on the deployed version (PR review + code paste)

### Data Flow Diagram (to add to README)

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
│                                                             │
│  ☑ Full review (50+ files — uses more tokens)               │
└─────────────────────────────────────────────────────────────┘
```
