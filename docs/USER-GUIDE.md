# Simple Call user guide

For project managers, delivery leads, presales and engineers. No technical knowledge needed.

## What it does

Simple Call sits next to your Teams, Meet or Zoom call. When the client asks something, it shows you a short, fact-checked answer to say. It tells you how the client feels and how to respond, keeps a list of risks and promises, and writes the minutes and recap email when the call ends.

Use **Google Chrome** or **Microsoft Edge**.

## Install it as an app (optional, 30 seconds)

Simple Call can run in its own window, like any desktop app, with its own icon in your Start menu or Applications folder.

1. Open Simple Call in Chrome or Edge.
2. Click **Install app** in the top bar. (If you do not see it, click the install icon at the right end of the address bar, or open the browser menu and choose **Install Simple Call**.)
3. Confirm. Simple Call opens in its own window. Next time, start it from the Start menu, the taskbar or the desktop.

The app always loads the latest version and needs an internet connection, like the website. Installing is optional: everything also works in a normal browser tab.

## More than one project?

On **Calls**, pick the project from the cards before you start. **New project** adds one; there is no limit. On **Projects**, the **Project** picker lets you view or edit any of them. Each project keeps its own knowledge, About you, guardrails and call mode, so one can be a client status call and another a presales call. Before a call, pick the project: every answer then comes only from that project. You cannot switch during a call.

## Step 1. Give it your project (once, about 5 minutes)

Open the **Projects** tab. An example project is already loaded so you can see what good looks like. Replace it with your own. The page shows the 3 steps; there are two other ways too:

1. **Use the knowledge form** (easiest):
   1. Click **Download blank form**. It is one file with every question, examples, and instructions for the AI.
   2. Give the file to Claude, ChatGPT or Copilot together with your status report, SOW or recent emails. Say *"Fill this form from my documents"* and answer the few questions it asks.
   3. Save the filled form it returns, then click **Upload filled form**.
   4. Check the fields in **Check before saving** and press **Save project**. Nothing changes until you save, and **Undo** is there afterwards.

   To update a project later, use **With my current answers**: the form comes pre-filled, so the AI only changes what is new.
2. **Paste documents**: click the **Paste documents** link under the steps, paste your latest status report, SOW or client emails and press **Build my knowledge**. Simple Call organises it, lists the few questions still missing, and shows the same check before saving.
3. **Answer the checklist yourself**: open **Edit fields**, then click any topic to see its questions and an example answer.

Under **Edit fields**, the **Knowledge score** shows what is covered. Three topics are essential: about you and your authority, milestones, and current status.

Also set:
- **Call mode**: client status call, presales, commercial / change request, steering, standup, or client interview.
- **Your name** (and how captions might mishear it), so questions addressed to you are never missed.

> On the public demo link, use made-up information only. For real clients, use private mode (see the end of this guide).

## Step 2. Before the call (1 minute)

On **Calls**, press **Prepare me first**. A card opens where you can type the agenda and who is joining, then press **Refresh brief**. You get the five questions the client is most likely to ask, with answers, things to avoid, and a strong opening line.

## Step 3. During the call

1. Tell the client an AI note-taker is in use.
2. Click **⚙** (call settings) in the top bar once and choose the captions source:
   - **Headphones**: *call audio = client, mic = me*.
   - **Speakers**: *call audio only*.
3. Pick your project, press **Start the call** and share your Teams or Meet tab with **Share tab audio** ticked. (Teams desktop app on Windows: share the entire screen with system audio.)
4. Press **V** for the *beside the call* view and place it next to your call.
5. Or press **P** (or **Pop out** in the top bar) to float the answer in a small window that stays on top of everything. See *Pop out* below.

What to look at:

| On screen | Meaning |
|---|---|
| **The big answer** | Say it as it is: 1 or 2 sentences, answer first. *Why this answer* shows key points and sources |
| Green **Safe to say** | The answer is checked. Say it as it is |
| Blue **Corrected, safe to say** | The checker corrected the first draft; say the new version |
| Red **Don't promise, pass it on** | Do not commit; it gives you a polite way to pass it to the right person |
| Amber **Check before saying** | Some facts could not be confirmed; check before you say it |
| **US calendar** note | A date you are about to promise is a US holiday or weekend |
| **Mood** | How they feel, their trust level, and how to respond right now |
| **Logged** | Risks, issues, actions and commitments, captured as the call goes. Click to see the list |
| **Show steps** | What each agent did for the latest answer. Click a step for details |

Keyboard shortcuts: **A** answer the last question · **K** what did they mean · **R** recap the last 5 minutes · **F** what to ask them · **Y** copy the answer · **S** sound cue · **V** beside the call · **P** pop out.

### Pop out: the answer in a small window that stays on top

Press **P** or click **Pop out** in the top bar. A small dark window (about 380 by 240 pixels) opens and stays on top of your Teams, Meet or Zoom window. It shows:

- the latest answer in large text, with its verdict label (**Safe to say**, **Corrected, safe to say**, **Check before saying** or **Don't promise, pass it on**), the project name and a copy button
- the question that was asked, in small grey text
- one line about the client's mood and how to respond

It updates by itself as the call goes on. Drag it next to your call. Close it with its **X**, with **Pop out** or **P** again, or by pressing **End call**.

> **When presenting, share only the meeting window or tab, not your entire screen.** The pop-out window floats above everything, so a full-screen share would show it to the client. Sharing one window or one tab keeps Simple Call private.

Pop out needs Chrome or Edge 116 or later. If you do not see the **Pop out** button, your browser does not support it: use **V** (beside the call) and the **Desktop alert** option in **⚙** instead.

If captions miss something, open **Transcript** and type the line. **Ask** sends it straight to the answer agents.

## Step 4. After the call (2 minutes)

1. Press **End call** to stop. If you do not need a report you are done: the transcript stays on screen. For a report, press **Write the report**.
2. Four agents write the minutes, the client sentiment read, the risk log (with RAG status) and the recap email.
3. Click **Edit** on any section to change it, then **Approve and send recap**.
4. **Approve and send recap** saves the report to History and opens the recap in your mail app. **More** has *Download .md*, *Print or save PDF* and *Regenerate*.

Published reports are kept under **History** in your browser.

## Private mode (for real client calls)

Everything stays on your laptop: speech, knowledge and the AI model. Ask your IT or PMO contact to do this once:

1. Install Node.js (nodejs.org) and Ollama (ollama.com), then download the models: `ollama pull qwen2.5:7b` and `ollama pull llama3.2:3b`.
2. In the Simple Call folder: copy `.env.private.example` to `.env.local`, run `npm install`, then `npm run private`.
3. Open **http://127.0.0.1:3000** in Chrome or Edge. The header shows **Private mode**.

## Questions

- **No captions?** Use Chrome or Edge, allow the microphone, and press *Download speech pack* if asked.
- **The client's voice is missing?** Share the call tab again and tick *Share tab audio*.
- **"Live AI is paused"?** The demo's AI budget is protected; use **Instant replay** on the start screen to see a recorded run.
- **Where is my data?** Only in this browser. *Delete all my data* on the Projects screen removes it.
