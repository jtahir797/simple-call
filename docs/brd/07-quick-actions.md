# 07 · Quick actions

| Feature | Live call · action row | Status | Live |
|---|---|---|---|

## Purpose

Give the user help on demand, with one key, when the automatic flow is not enough.

## Functional requirements

| ID | Key | Action | Output |
|---|---|---|---|
| FR-07.1 | A | Answer now | Runs the full answer chain on the last client line |
| FR-07.2 | K | What did they mean? | One line: "They're asking..." |
| FR-07.3 | R | Recap | 3 or 4 bullets of the last few minutes |
| FR-07.4 | F | What to ask | 2 or 3 questions to ask the client now |
| FR-07.5 | Y | Copy | Copies the latest answer |
| FR-07.6 | V | Beside the call | Narrow view: answer and mood only |
| FR-07.7 | S | Sound | Beep on each new answer |
| FR-07.8 | P | Pop out | Opens a small always-on-top window (about 380 by 240) in a compact dark view with the verdict chip, the project name, a copy button, the question in small grey text, the latest answer (18px) and one mood line. It updates live |

Also: desktop notification when the tab is hidden (opt-in).

## Business rules

- BR-07.1 Assist replies are under 45 words, each bullet under 12 words.
- BR-07.2 Shortcuts are ignored while typing in a field.
- BR-07.3 Quick actions are disabled during a recorded replay.
- BR-07.4 Pop out uses the Document Picture-in-Picture API (Chrome and Edge 116 or later). If the browser does not support it, the Pop out button and the P shortcut are not offered, and the Desktop alert option remains.
- BR-07.5 The screen-sharing hint is always shown on the call screen (in the tooltip of the Pop out button and in the keys line): "When presenting, share only the meeting window or tab, not your entire screen." The window floats above all apps and would be visible in a full-screen share.
- BR-07.6 The pop-out window closes when the call ends or when the user leaves the live call screen, and its own close button closes it without affecting the call.
- BR-07.7 The pop-out window shows only what the live screen already shows. It sends nothing to the server and stores nothing.

## Acceptance criteria

- **AC-07.1** Given a call with lines, when the user presses **R**, then a recap card appears within 6 seconds.
- **AC-07.2** Given the cursor is in the transcript input, when the user types "a", then no action runs.
- **AC-07.3** Given a supported browser and a call in progress, when the user presses **P**, then within 1 second a small always-on-top window opens showing the latest answer, the verdict and one line about the client's mood, and it updates on each new answer without a refresh.
- **AC-07.4** Given the pop-out window is open, when the user presses **End call**, closes the window, or presses **P** again, then the window closes and the call continues unaffected (except for End call, which ends it).
- **AC-07.5** Given a browser without Document Picture-in-Picture, when the live call screen loads, then there is no Pop out button, **P** does nothing, and the Desktop alert option is still available.
- **AC-07.6** Given the Pop out button is visible, then the screen-sharing hint is visible on the call screen.
