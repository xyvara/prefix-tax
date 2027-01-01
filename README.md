![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-yellow) ![Tests](https://img.shields.io/badge/tests-15%2F15-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue) ![No API key](https://img.shields.io/badge/API%20key-not%20needed-success)

# PREFIXTAX

### Find what breaks your LLM prompt cache — before it bills you

*Prompt caching cuts repeated input cost by 90–95%, but only for the identical prefix. One timestamp on line 1 of your system prompt and every token after it pays full price on every request. PrefixTax finds the exact break point, prices it per month, and exports a reordered prompt that actually caches.*

## The Problem We're Solving

Every serious LLM provider now discounts cached input heavily: cache reads bill at roughly **5–10% of base input price** across Anthropic, OpenAI and Google (checked 1 Jan 2027, sources below). A 5,000-token system prompt at $3/1M input and 10,000 requests/day costs **$150/day** uncached and roughly **$15/day** cache-read.

The catch is brutal and silent: the cache matches from character zero. The first value that changes between requests ends the match. And the most common first line in production prompts is exactly that:

```text
Today is 2027-01-01. Current time: 11:50:35 IST. Session id: 9f2c1a44-…
```

That one line quietly converts a 90% discount into a 0% discount — about **$4,050/month** in the example above. Nothing errors. Answers stay identical. Only the bill knows. Teams discover it months later in a cost review, if ever, because provider dashboards show cache-hit rates without showing *which line* broke the prefix.

## Why a Prefix Diff, Not a Dashboard

> Dashboards tell you the cache missed. A diff tells you where.

PrefixTax does two things no bill can:

1. **Rule scan** — finds volatile values (timestamps, dates, session/request/user ids, UUIDs, hashes, template placeholders, nonces) and reports the first one: that is your break point.
2. **Two-request diff** — paste the same prompt from two real requests. The first differing character is your true cacheable prefix, with zero guessing.

Then it reorders the prompt — stable instructions first, per-request values last — so the fix is a copy-paste, not a rewrite.

## Demo / Live Link

**https://prefix-tax.vercel.app** — free, no signup, no API key. Your prompt never leaves your browser.

The demo shows:

- Grade A–F with the cacheable share of your prompt
- Every volatile value with line number and position
- Monthly saving at your request volume and input price
- Two-request prefix diff with the exact divergence point
- One-click fixed ordering + Markdown report download
- Broken and clean samples built in

Pages: [Home](https://prefix-tax.vercel.app) · [Scanner](https://prefix-tax.vercel.app/scanner.html) · [Checks](https://prefix-tax.vercel.app/checks.html) · [Fix Guide](https://prefix-tax.vercel.app/fixes.html) · [Pricing](https://prefix-tax.vercel.app/pricing.html) · [Guide](https://prefix-tax.vercel.app/guide.html)

## System Architecture

```mermaid
graph LR
    A[Prompt A] --> C[Volatile rule scan]
    B[Prompt B optional] --> D[Prefix diff]
    C --> E[Break point + grade]
    D --> E
    E --> F[Cost model]
    E --> G[Reorder: stable first]
    F --> H[Report / saving]
    G --> I[Fixed prompt export]
    style C fill:#3a2a10,stroke:#f59e0b
    style D fill:#3a2a10,stroke:#f59e0b
    style H fill:#12351f,stroke:#4ade80
    style I fill:#12351f,stroke:#4ade80
```

## Data Flow: What Happens to a Single Prompt

```mermaid
sequenceDiagram
    participant U as You
    participant S as Scanner (browser)
    participant C as core.js
    U->>S: Paste prompt (+ optional second request)
    S->>C: analyzePrompt(text, volume, price)
    C->>C: findVolatile + findDuplicates
    C->>C: stable prefix = text before first volatile value
    C-->>S: grade, break line, $/day now vs fixed
    U->>S: Download fixed prompt / report
    Note over U,S: Nothing is uploaded. No API key exists to leak.
```

## Pipeline / How It Works Deep Dive

All logic lives in `src/core.js` — pure functions, zero dependencies, same code in browser and Node.

| Module | Operation | Key output |
|---|---|---|
| `estimateTokens` | Blends chars/4 with word count | Token estimate per block |
| `findVolatile` | 10 rule families, overlap-claimed, sorted | Type, line, position %, value |
| `findDuplicates` | Repeated paragraphs ≥60 chars | Wasted tokens per request |
| `analyzePrompt` | Stable prefix, grade, cost model | Grade A–F, $/day, $/month saving |
| `comparePrompts` | Longest common prefix of two requests | Divergence char/line, shared % |
| `reorderPrompt` | Volatile lines moved to a tail block | Fixed prompt, moved count |
| `buildReport` | Markdown summary | Shareable audit report |

### Volatile rules

| Type | Catches |
|---|---|
| timestamp / date / time | `2027-01-01T11:50:35Z`, `11:50:35 IST`, “Today is…” |
| uuid / hash / epoch | Session UUIDs, git SHAs, epoch numbers |
| id-field | `session_id:`, `request_id=`, `user_id:` … |
| placeholder | `{{user_name}}`, `${plan}`, `%s` |
| random | `nonce:`, `seed=`, `salt:` |

### Grading

| Grade | Cacheable share | Meaning |
|---|---|---|
| A | ≥90% | Ordering is right |
| B | ≥75% | Small tail paying full price |
| C | ≥55% | Real money leaking |
| D | ≥35% | Break is early |
| F | <35% | Cache is effectively off |

Duplicate blocks subtract up to 20 points; prompts under ~512 tokens are capped, since some providers only cache above a minimum prefix.

## Data / Corpus / Inputs

- Your prompt text (browser only), optional second-request prompt
- Request volume, input price $/1M, cache-read ratio (10% / 5% / 2.5%)
- Built-in broken + clean samples in `src/core.js`
- Research notes with sources in `data/research.md`

## Test Scenarios

15 tests, all passing (`npm test`, Node's built-in runner, CI on every push):

- Volatile-at-top sample grades F with <10% stable prefix
- Clean long prompt grades A, zero volatile values, zero saving claimed
- Two samples share <10% prefix; identical prompts diff as identical
- Reorder moves volatile lines last and lifts stable share above 80%
- Saving scales with volume; duplicates flagged; short prompts warn
- Empty input, placeholders, hashes, report contents, end-position volatile values

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Core | Vanilla ES modules | Same file in browser + Node, no build step |
| Site | Static HTML/CSS, 6 pages | Instant load, free hosting, nothing to breach |
| Tests | `node --test` | Zero dependencies |
| CLI | `run.js` | CI gate: exit 1 on grade D/F |
| Hosting | Vercel | Static deploy |

## Project Structure

```text
prefix-tax/
├── index.html          # Home
├── scanner.html        # The tool (imports src/core.js)
├── checks.html         # Every rule explained
├── fixes.html          # Stable-first fix guide
├── pricing.html        # The tax in numbers
├── guide.html          # How it works + limits
├── style.css
├── src/core.js         # All logic: scan, diff, grade, reorder, report
├── tests/core.test.js  # 15 tests
├── run.js              # CLI / CI gate
├── data/research.md    # Sources checked 1 Jan 2027
└── sample-output.txt   # Real CLI output on the broken sample
```

## Getting Started

Prerequisites: Node 20+ for tests/CLI. The website needs nothing.

```bash
git clone https://github.com/xyvara/prefix-tax
cd prefix-tax
npm test                 # 15/15
node run.js              # demo on the broken sample (exits 1: grade F)
node run.js prompt.txt   # audit your prompt file
node run.js req1.txt req2.txt   # diff two real requests
```

CI gate example: fail the build if a prompt file grades D/F.

## Sample Output

Real output on the built-in broken sample (`sample-output.txt`):

```text
# PrefixTax report

- Grade: **F** (1/100)
- Prompt size: ~297 tokens
- Cacheable prefix today: ~2 tokens (0.7%)
- Paying full price every request: ~295 tokens
- At 1,000 requests/day and $3/1M input: $0.89/day now → $0.29/day fixed
- **Saving: $0.59/day · $17.74/month**

## Volatile values found

- Line 1 (0.8% in): Calendar date — `2027-01-01`
- Line 1 (3% in): Clock time — `11:50:35 IST`
- Line 1 (5.1% in): UUID / request id — `9f2c1a44-7b3e-4d21-9a55-0123456789ab`

## Two-request comparison

- Shared prefix: ~10 tokens (3.4%)
- First difference: line 1, char 39
```

## What Makes PrefixTax Different

| | Provider dashboard | Cost calculators | PrefixTax |
|---|---|---|---|
| Shows cache-hit rate | Yes | No | Via diff |
| Shows **which line** breaks it | No | No | **Yes** |
| Works before you ship | No | Rough | **Yes** |
| Exports a fixed prompt | No | No | **Yes** |
| Needs API key / upload | Account | Sometimes | **Never** |
| Price | Bundled | Varies | **Free, MIT** |

GitHub check on 1 Jan 2027: “prompt cache analyzer cost” returned 8 repositories, the largest with 8 stars — the niche is real and almost empty. Sources in `data/research.md`.

## Roadmap

- JSON prompt support: detect unstable key order and tool-schema churn
- Provider presets with dated price tables
- GitHub Action wrapper for prompt files in repos
- Multi-request diff (N samples, worst break point wins)

## Team / Acknowledgments

Built by **Xyvara Labs** — independent product engineering studio. Cache pricing research checked 1 Jan 2027 against provider documentation summaries listed in `data/research.md`; rates change, so verify before budgeting. Token counts are estimates, not a provider tokenizer.

MIT License. Issues and PRs welcome — especially volatile patterns from real production prompts (redact your secrets first).
