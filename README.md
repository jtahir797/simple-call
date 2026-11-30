<div align="center">

# Simple Call

**Know what to say on every client call.**

**[Open Simple Call](https://simple-call-nu.vercel.app)** · **[User guide](docs/USER-GUIDE.md)** · **[Features (BRDs)](docs/brd/README.md)** · **[Architecture](docs/ARCHITECTURE.md)** · **[Security](docs/SECURITY.md)**

![Tests](https://img.shields.io/badge/tests-49%20passing-2ea44f) ![Next.js 16](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6) ![Claude](https://img.shields.io/badge/Claude-Sonnet%20%2B%20Haiku-404040)

</div>

**Jump to:** [What it is](#what-is-simple-call) · [The problem it solves](#the-problem-it-solves) · [How to run it](#how-to-run-it) · [How to use it](#how-to-use-it) · [Common use cases](#common-use-cases) · [How it works](#how-it-works)

## What is Simple Call

Think of it as a quiet colleague who sits beside your Teams, Meet or Zoom call and whispers the right answer.

- **Before the call**, it shows the 5 toughest questions the client is likely to ask, with answers ready.
- **During the call**, when the client asks something, you get **one short, fact-checked answer you can say as it is**. You also see how the client is feeling, and which risks and promises came up.
- **After the call**, the minutes, the RAID log and the recap email are already written. You tweak, approve and send.

No bot joins your call, nothing is recorded, and your project stays in your own browser.

![Simple Call during a client call](public/screenshots/live-call.png)

## The problem it solves

On a client call you get a few seconds to answer, often without the facts in front of you. One confident guess about price, a date or compliance can turn into a promise you never meant to make. Then the notes get written hours later, from memory.

**Here is a real moment.** The client asks: *"Is the date still real? And will the extra reports cost us anything?"*

| | Without Simple Call | With Simple Call |
|---|---|---|
| **The date** | You hunt for the status report while the client waits, or go from memory. | A one or two line answer from your project facts, with every date and number checked. |
| **The price** | A guess, or a "should be fine" that comes back to you in an email. | It spots a pricing promise and gives you a polite line to say instead, with an owner and a timeframe. It shows red **Defer**. |
| **The client's mood** | You notice the frustration late, if at all. | The mood and how to respond show up next to the answer. |
| **After the call** | You write minutes and risks from memory. | Risks and promises were logged as they were said. The report is ready when you hang up. |

It handles the same way: **"Are you SOC 2 certified?"** (certification wording is checked), **"My leadership is asking why."** (mood and risk get logged), and a date that lands on a US holiday (flagged).

## How to run it

Pick whichever suits you. The online one needs nothing installed.

### Option 1: Use it online (3 minutes)

Works in Chrome or Edge, on Windows, Mac or Linux. No install, no account.

1. Open **[simple-call-nu.vercel.app](https://simple-call-nu.vercel.app)**.
2. On the start screen, press **or watch a 90-second demo call** to see a client call with live answers.

Want it in its own window? Click **Install app** in the top bar. The public link is for made-up or public material only. For real client data, use private mode.

### Option 2: Run it on your laptop

You need Node.js 22 or later.

```bash
git clone https://github.com/jtahir797/simple-call.git
cd simple-call
npm install
cp .env.example .env.local      # add your AI gateway address, key and model names
npm run build && npm start      # open http://localhost:3000
```

`.env.local` stays off GitHub, so never commit a key. To check your key and models without printing them, run `node scripts/doctor.mjs`.

### Option 3: Private mode (nothing leaves your laptop)

Install [Ollama](https://ollama.com), then:

```bash
ollama pull qwen2.5:7b && ollama pull llama3.2:3b
cp .env.private.example .env.local
npm install && npm run private  # open http://127.0.0.1:3000
```

### Option 4: Deploy your own

Import the repo in [Vercel](https://vercel.com) and add these to **Production**:

| Variable | Example | What it does |
|---|---|---|
| `LITELLM_BASE_URL` | your gateway URL | OpenAI-compatible AI gateway |
| `LITELLM_API_KEY` | your key | Stays on the server |
| `LITELLM_MODEL` | `claude-sonnet-5-5` | Answers, Verifier, reports |
| `LITELLM_FAST_MODEL` | `claude-haiku` | Quick, simple steps |
| `SPEND_CAP_USD` | `20` | Live AI stops at this total spend |
| `MODEL_RPM` | `55` | App-wide model calls per minute |

Everything else (access code, kill switch, shared cache) is explained in [`.env.example`](.env.example).

## How to use it

Five easy steps. The full walkthrough is in the **[user guide](docs/USER-GUIDE.md)**.

### 1. Add your project (once, about 5 minutes)

You already have the facts: a status report, a SOW, a few emails. Simple Call turns them into the knowledge it answers from, so you never start from a blank page. Open the **Projects** tab. It shows the 3 steps, plus two other ways.

**1. Use the knowledge form (we recommend this one).** Download the form, give it to Claude along with your project details, and ask it to fill the form in. Tweak whatever you like, then upload it back on the Projects tab. Your project is set up.

![Add your project in 3 steps](public/screenshots/knowledge.png)

**2. Paste your documents.** Drop in your latest status report, SOW or client emails and press **Build my knowledge** (click the **Paste documents** link first). It organises them and tells you what is still missing.

![Paste documents](public/screenshots/knowledge-paste.png)

**3. Answer the checklist yourself.** Open **Edit fields**, then click any topic to see its questions and an example answer. Good for fixing one small thing.

![Answer the checklist](public/screenshots/knowledge-checklist.png)

You are always in charge. Before anything is saved you see every field in **Check before saving**, and nothing changes until you press **Save project**. **Undo** is there afterwards. A **Knowledge score** tells you when you have enough. Later, **With my current answers** gives you the form pre-filled, so your AI only changes what is new.

You can keep as many projects as you like, each with its own knowledge and call mode. Pick one before each call. It all stays in your browser.

### 2. Get ready (optional)

On **Calls**, press **Prepare me first**. You get the 5 toughest questions with answers, an opening line, things to avoid and questions to ask.

![Pre-call brief](public/screenshots/pre-call-brief.png)

### 3. Start the call

Join Teams or Meet in your browser. In Simple Call, pick your project and press **Start the call**, then share the meeting tab with audio. Choose **Headphones: call audio = client, mic = me**, so only the client's words trigger answers and yours do not.

![Pick the project and start the call](public/screenshots/start-screen.png)

### 4. Say the answer

When the client asks something, read the big answer out loud. Green means safe to say. Red **Don't promise, pass it on** means do not promise: say the polite line instead. The client's mood and the logged risks sit right beside it.

![Answer card](public/screenshots/live-answer.png)

Curious how it got there? Click **Show steps**, then any step, to see what each agent decided, how long it took and what it cost in tokens.

![Agent steps](public/screenshots/agent-xray.png)

Handy keys: **A** answer now · **K** what did they mean · **R** recap · **F** what to ask · **Y** copy · **S** sound · **V** beside the call · **P** pop out.

Press **V** for a slim view with just the answer and mood, to park next to Teams. Press **P** to pop the answer into a small window that floats above your other apps.

**Sharing your screen?** The pop-out is just for you, as long as you share one window or browser tab, which is what most people do. Windows you are not sharing stay private. If you share your **entire screen**, everyone sees the pop-out too, because it floats above everything. So share only the meeting window or tab.

![Beside the call](public/screenshots/beside-the-call.png)

### 5. End the call and send the report

Press **End call** to stop. If you want the write-up, press **Write the report**: you get the minutes, client psychology, RAID log and recap email. Fix anything you like, then **Approve and send recap**.

![After-call report](public/screenshots/report.png)

## Common use cases

Pick the call mode that matches your call. Each one changes how answers are worded and what is never promised.

| When you have | Call mode | What Simple Call does |
|---|---|---|
| **A weekly status call with a client** | Client status | Answer first, then the next step and who owns it. Bad news said plainly, with the recovery plan. Flags requests that are really new scope. |
| **A sales or discovery call** | Presales / discovery | Short answers from real facts, plus a good question back. Honest with objections. Never invents features, customers or prices. |
| **A change request, extension or rate talk** | Commercial / change request | Coaching from your own targets and limits. Every concession asks for something in return. Never goes below your walk-away point. |
| **A steering or leadership review** | Steering / leadership | Leads with the RAG status and the decision you need. Never softens a red into amber. |
| **A daily standup** | Standup / daily sync | One short line: done, next, blocked. |
| **An interview with a client** | Client interview | Only your real experience, with short STAR outlines. Never invents any. |

Also handy: a **recap** during a long call (**R**), **what to ask** the client right now (**F**), **History** of your published reports, and a short spec for every feature in **[docs/brd](docs/brd/README.md)**.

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
