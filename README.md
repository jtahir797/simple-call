<div align="center">

# Simple Call

**Know what to say on every client call.**

**[Open Simple Call](https://simple-call-nu.vercel.app)** · **[User guide](docs/USER-GUIDE.md)** · **[Features (BRDs)](docs/brd/README.md)** · **[Architecture](docs/ARCHITECTURE.md)** · **[Security](docs/SECURITY.md)**

![Tests](https://img.shields.io/badge/tests-49%20passing-2ea44f) ![Next.js 16](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6) ![Claude](https://img.shields.io/badge/Claude-Sonnet%20%2B%20Haiku-404040)

</div>

## What it is

Simple Call is a copilot that sits beside your Teams, Meet or Zoom call.

- **Before the call**, it tells you the 5 hardest questions the client is likely to ask, with answers.
- **During the call**, when the client asks something, it shows **one short, fact-checked answer you can say as it is**, how the client is feeling, and the risks and promises made.
- **After the call**, it writes the minutes, a RAID log and the recap email. You edit, approve and send.

No bot joins the call, nothing is recorded, and your project stays in your own browser.

![Simple Call during a client call](public/screenshots/live-call.png)

## Start in 3 minutes

No install, no account, no IT ticket. Works in Chrome or Edge on Windows, Mac and Linux.

| | Step | What you do |
|---|---|---|
| **1** | **Open it** | Go to **[simple-call-nu.vercel.app](https://simple-call-nu.vercel.app)**. Press **▶ Try the demo call** to watch a 90-second client call. |
| **2** | **Add your project** | On **Knowledge**, download the **knowledge form**, give it to Claude, ChatGPT or Copilot with your status report, and upload the filled form. Check the fields and confirm. |
| **3** | **Start your call** | Join Teams or Meet in the browser. In Simple Call press **▶ Start → Live captions** and share the meeting tab with audio. |
| **4** | **Say the answer** | When the client asks something, read the big answer. Green means safe to say, red **Defer** means do not promise. |
| **5** | **Send the report** | Press **End call → report**, fix anything, then **Approve & publish** and **Email draft**. |

**Want it like a desktop app?** Click **Install app** in the top bar: Simple Call gets its own icon and window. During a call press **P** to pop the answer into a small window that floats above Teams. When presenting, share only the meeting window, not your entire screen.

Full step-by-step: **[user guide](docs/USER-GUIDE.md)**. The public link is for fictional or public material; for real client data use [private mode](#private-mode-nothing-leaves-the-laptop).

## Why it helps

| When the client says | Without Simple Call | With Simple Call |
|---|---|---|
| **"Is the date still real?"** | The fact is in a status report or with someone else. The answer is slow or vague. | A 1 to 2 sentence answer from your project facts, in seconds. |
| **"What will it cost?" "Are you SOC 2?"** | A confident guess becomes a commercial or legal problem. | Every date and number is checked; pricing, legal and certification questions become a polite deferral with an owner and timeframe. |
| **"My leadership is asking why."** | Frustration and new risks are noticed late; the paperwork comes hours later. | The client's mood and how to respond, risks logged as they are said, and the report ready when you hang up. |

<table>
<tr>
<td width="50%"><img src="public/screenshots/live-answer.png" alt="Answer card"><br/><sub>One answer to say, fact-checked, with a US holiday warning</sub></td>
<td width="50%"><img src="public/screenshots/report.png" alt="After-call report"><br/><sub>After-call report, ready to edit and publish</sub></td>
</tr>
<tr>
<td width="50%"><img src="public/screenshots/knowledge.png" alt="Knowledge tab"><br/><sub>Add a project once, from documents you already have</sub></td>
<td width="50%"><img src="public/screenshots/agent-xray.png" alt="Agent steps"><br/><sub>Agent steps: see what each agent decided</sub></td>
</tr>
</table>

**Also included:** **any number of projects**, each with its own knowledge and call mode, picked before the call; six call modes (client status, presales, commercial, steering, standup, client interview), one-key quick actions (**A** answer, **K** clarify, **R** recap, **F** questions to ask, **Y** copy, **V** beside the call, **P** pop out), and History of published reports. Each feature has a short spec in **[docs/brd](docs/brd/README.md)**.

## Run it yourself

### On your laptop

Needs Node.js 22 or later.

```bash
git clone https://github.com/jtahir797/simple-call.git
cd simple-call
npm install
cp .env.example .env.local      # add your AI gateway address, key and model names
npm run build && npm start      # open http://localhost:3000
```

`.env.local` is git-ignored. Never commit a key. Run `node scripts/doctor.mjs` to check the key and models without printing them.

### Private mode (nothing leaves the laptop)

Install [Ollama](https://ollama.com), then:

```bash
ollama pull qwen2.5:7b && ollama pull llama3.2:3b
cp .env.private.example .env.local
npm install && npm run private  # open http://127.0.0.1:3000
```

### Deploy your own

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
