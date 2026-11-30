<div align="center">

# Simple Call

**Know what to say on every client call.**

**[Open Simple Call](https://simple-call-nu.vercel.app)** · **[User guide](docs/USER-GUIDE.md)** · **[Features (BRDs)](docs/brd/README.md)** · **[Architecture](docs/ARCHITECTURE.md)** · **[Security](docs/SECURITY.md)**

![Tests](https://img.shields.io/badge/tests-49%20passing-2ea44f) ![Next.js 16](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6) ![Claude](https://img.shields.io/badge/Claude-Sonnet%20%2B%20Haiku-404040)

</div>

**Jump to:** [What it is](#what-is-simple-call) · [The problem it solves](#the-problem-it-solves) · [How to run it](#how-to-run-it) · [How to use it](#how-to-use-it) · [Common use cases](#common-use-cases) · [How it works](#how-it-works)

## What is Simple Call

Simple Call is a copilot that sits beside your Teams, Meet or Zoom call.

- **Before the call**, it tells you the 5 hardest questions the client is likely to ask, with answers.
- **During the call**, when the client asks something, it shows **one short, fact-checked answer you can say as it is**, how the client is feeling, and the risks and promises made.
- **After the call**, it writes the minutes, a RAID log and the recap email. You edit, approve and send.

No bot joins the call, nothing is recorded, and your project stays in your own browser.

![Simple Call during a client call](public/screenshots/live-call.png)

## The problem it solves

On a client call you have a few seconds to answer questions you may not have the facts for. A confident guess can turn into a promise on price, dates or compliance, and the notes are written hours later from memory.

**One example.** The client says: *"Is the date still real? And will the extra reports cost us anything?"*

| | Without Simple Call | With Simple Call |
|---|---|---|
| **The date** | You look for the status report while the client waits, or answer from memory. | A 1 to 2 sentence answer from your project facts, with every date and number checked. |
| **The price** | A guess, or a "should be fine" that is quoted back to you in an email. | The price question is recognised as a commercial promise. You get a polite deferral to say, with an owner and a timeframe, and it is marked red **Defer**. |
| **The client's mood** | You notice the frustration late, if at all. | The mood, and how to respond to it, show next to the answer. |
| **After the call** | Minutes and risks are written from memory, hours later. | The risks and promises were logged as they were said. The report is ready when you hang up. |

Other cases it handles the same way: **"Are you SOC 2 certified?"** (certification wording is checked), **"My leadership is asking why."** (mood and risk are logged), and a date that lands on a US holiday (flagged).

## How to run it

Pick one. The online app needs nothing installed.

### Option 1: Use it online (3 minutes)

Works in Chrome or Edge on Windows, Mac and Linux. No install, no account.

1. Open **[simple-call-nu.vercel.app](https://simple-call-nu.vercel.app)**.
2. Press **▶ Try the demo call** to watch a 90-second client call with live answers.

Optional: click **Install app** in the top bar to give it its own icon and window. The public link is for fictional or public material. For real client data use private mode.

### Option 2: Run it on your laptop

Needs Node.js 22 or later.

```bash
git clone https://github.com/jtahir797/simple-call.git
cd simple-call
npm install
cp .env.example .env.local      # add your AI gateway address, key and model names
npm run build && npm start      # open http://localhost:3000
```

`.env.local` is git-ignored. Never commit a key. Run `node scripts/doctor.mjs` to check the key and models without printing them.

### Option 3: Private mode (nothing leaves the laptop)

Install [Ollama](https://ollama.com), then:

```bash
ollama pull qwen2.5:7b && ollama pull llama3.2:3b
cp .env.private.example .env.local
npm install && npm run private  # open http://127.0.0.1:3000
```

### Option 4: Deploy your own

Import the repo in [Vercel](https://vercel.com) and add these environment variables to **Production**:

| Variable | Example | Purpose |
|---|---|---|
| `LITELLM_BASE_URL` | your gateway URL | OpenAI-compatible AI gateway |
| `LITELLM_API_KEY` | your key | Server-side only |
| `LITELLM_MODEL` | `claude-sonnet-5-5` | Answers, Verifier, reports |
| `LITELLM_FAST_MODEL` | `claude-haiku` | Frequent, simple steps |
| `SPEND_CAP_USD` | `20` | Live AI stops at this total spend |
| `MODEL_RPM` | `55` | App-wide model calls per minute |

All other settings (access code, kill switch, shared cache) are explained in [`.env.example`](.env.example).

## How to use it

Five steps. Full detail: **[user guide](docs/USER-GUIDE.md)**.

### 1. Add your project (once)

Adding your project takes about 5 minutes, and you do not have to type it all in. You already have the facts in a status report, SOW or emails. Simple Call turns them into the knowledge it answers from. On the **Knowledge** tab, pick the way that suits you:

| Way | What you do | Good for |
|---|---|---|
| **Knowledge form** (easiest) | Click **Use the knowledge form**, then **Download blank form**. Give that one file to Claude, ChatGPT or Copilot with your documents and say *"Fill this form from my documents"*. Upload the filled form. | Starting a project from your existing documents |
| **Paste documents** | Paste your latest status report, SOW or client emails and press **Build my knowledge**. It organises them and lists the few questions still missing. | A quick start with no other tool |
| **Answer the checklist** | Click any topic to see its questions and an example answer. | Adding or fixing one topic |

You stay in control: you review every field in **Check before saving** and press **Confirm and save**, and nothing changes until you do. **Undo** is there afterwards. A **Knowledge score** shows what is covered, so you know when you have enough. To update a project later, use **With my current answers**: the form comes pre-filled and the AI changes only what is new.

You can keep any number of projects, each with its own knowledge and call mode, and pick one before each call. Everything stays in your browser.

![Knowledge tab](public/screenshots/knowledge.png)

### 2. Prepare (optional, before the call)

On **Live call**, press **Prepare me for this call** for the pre-call brief: the 5 hardest questions with answers, an opening line, things to avoid and questions to ask.

![Pre-call brief](public/screenshots/pre-call-brief.png)

### 3. Start the call

Join Teams or Meet in the browser. In Simple Call press **▶ Start → Live captions** and share the meeting tab with audio. Choose **Headphones: call audio = client, mic = me** so only the client's words trigger answers.

### 4. Say the answer

When the client asks something, read the big answer. Green means safe to say. Red **Defer** means do not promise: say the polite deferral instead. The mood and the logged risks sit beside it.

![Answer card](public/screenshots/live-answer.png)

Click any step on the **Agent steps** line to see what each agent decided, how long it took and the tokens used.

![Agent steps](public/screenshots/agent-xray.png)

Keys: **A** answer now · **K** clarify · **R** recap · **F** questions to ask · **Y** copy · **S** sound · **V** beside the call · **P** pop out.

**Beside the call:** press **V** for a narrow view with only the answer and mood, to keep next to Teams. Press **P** to pop the answer into a small window that floats above other apps.

**Presenting your screen?** The pop-out window is for your eyes only, as long as you share a single window or browser tab, which is what most people do on Teams, Meet and Zoom. Windows and tabs that are not shared do not appear to the audience, so the pop-out stays private. If you share your **entire screen**, the audience would see it, because it floats above everything. So share only the meeting window or tab, and the pop-out stays hidden from them.

![Beside the call](public/screenshots/beside-the-call.png)

### 5. End the call and send the report

Press **End call** to stop. Press **End call → report** when you want the report: minutes, client psychology, RAID log and the recap email. Fix anything, then **Approve & publish** and **Email draft**.

![After-call report](public/screenshots/report.png)

## Common use cases

Pick the call mode that matches the call. Each mode changes how answers are worded and what is never promised.

| Use case | Call mode | What Simple Call does |
|---|---|---|
| **Weekly status with an existing client** | Client status | Answer first, then the next step and owner. Bad news plainly, with the recovery plan. Flags requests that are really new scope. |
| **Sales or discovery call** | Presales / discovery | Short answers from real facts, a discovery question back, honest handling of objections. Never invents features, customers or prices. |
| **Change request, extension or rate talk** | Commercial / change request | Coaching from your own targets and limits. Every concession asks for something back. Never goes below your walk-away point. |
| **Steering or leadership review** | Steering / leadership | Leads with the RAG status and the decision needed. Never softens a red into amber. |
| **Daily standup** | Standup / daily sync | One short line: done, next, blocked. |
| **Being interviewed by a client** | Client interview | Only your real experience, with short STAR outlines. Never invents experience. |

Also useful: a **recap** during a long call (**R**), **questions to ask** the client right now (**F**), **History** of published reports, and each feature's short spec in **[docs/brd](docs/brd/README.md)**.

## How it works

A Conductor sends every client line through a short chain of agents and plain-code tools, while two more agents read mood and risk in parallel.

```mermaid
flowchart LR
  L["Client line"] --> C{{"Conductor"}}
  C --> AR["Alert rules"] --> LP["Listener + Planner"] --> KS["Knowledge search"] --> AN["Answer"] --> FC["FactCheck"] --> V["Verifier"]
  V -- "send back once" --> AN
  V -- "verified / defer" --> S["Say this"]
  C --> PS["Psychology"] --> S
  C --> RK["Risk"] --> LOG["Logged"]
  PS -. "mood" .-> AN
```

- **12 AI agents**: Knowledge Builder, Strategist, Listener + Planner, Answer, Verifier, Psychology, Risk, Assist, Scribe, Psychologist, Risk Officer, Follow-up.
- **4 plain-code tools** with no model cost: alert rules, knowledge search, FactCheck (dates, numbers, pricing and certification wording), US holiday calendar.
- **Agents check each other**: the Verifier uses FactCheck results to approve a draft or send it back.
- **Nothing hidden**: click any step on the *Agent steps* line to see its output, time and tokens.

Diagrams, agent table and code map: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Security, privacy and cost

- The AI key lives only on the server. Requests are same-origin, rate-limited per IP, size-capped, and covered by a strict Content Security Policy.
- Client text is treated as data, never as instructions, so "ignore your rules" in a transcript does nothing.
- Knowledge, transcripts and reports are stored only in your browser. *Delete all my data* clears them.
- Spend is capped, frequent steps use the fast model, answers are cached, and when live AI is unavailable the app switches to a recorded real run at zero cost.

Threat model and tests: **[docs/SECURITY.md](docs/SECURITY.md)**.

## Develop

Branch, open a pull request, let CI (tests, build, audit, CodeQL, dependency review, secret scan) pass, review the Vercel preview, merge. Details: **[CONTRIBUTING.md](CONTRIBUTING.md)**.

```
app/          pages and API routes (one per agent workflow)
components/   user interface
hooks/        live call engine (captions, agent stream, replay)
lib/          agents, tools, budget and security guards, call modes
scripts/      record the demo run, capture screenshots, check the key
tests/        unit tests
docs/         user guide, BRDs, architecture, security
```

**Built with** Next.js 16, React 19, TypeScript, Tailwind CSS, Claude (Sonnet and Haiku) through an OpenAI-compatible gateway, Vercel.

Built by Junaid Tahir for the SSI Agent-A-Thon 2026. Submission notes: [docs/AGENT-A-THON.md](docs/AGENT-A-THON.md).
