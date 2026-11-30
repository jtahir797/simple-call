# 09 · After-call report and history

| Feature | Report and History tabs | Status | Live |
|---|---|---|---|

## Purpose

Turn the call into the documents the PMO expects, in under 2 minutes, with the user in control of what is published.

## Functional requirements

| ID | Requirement |
|---|---|
| FR-09.1 | *Write the report* (after *End call* stops the call) runs 4 agents in parallel: Scribe (minutes, decisions, actions), Psychologist (emotional arc, drivers, next-call plan), Risk Officer (RAID with RAG status and escalations), Follow-up (recap email). |
| FR-09.2 | Minutes include the questions the client asked and the answers given. |
| FR-09.3 | Every section is editable in place. |
| FR-09.4 | The page shows a one-sentence headline, four stat cards (questions answered, safe to say first time, mood at the end versus the start, project status from the RAID RAG), the agent status dots, and four tabs: Minutes, Client mood, Risks and actions, Recap email. |
| FR-09.5 | Actions: Copy all, Approve and send recap (saves to History, then opens the mail app), and a More menu with Download .md, Print or save PDF and Regenerate. |
| FR-09.6 | Published reports are saved to History (last 25) in the browser; they can be reopened or deleted. |

## Business rules

- BR-09.1 Nothing is published without the user pressing *Approve and send recap*.
- BR-09.2 The report uses only what was said on the call and the knowledge. No new facts.
- BR-09.3 RAG status follows the worst of scope, schedule, budget and risk.

## Acceptance criteria

- **AC-09.1** Given a finished call, when the report is generated, then all 4 sections appear within 30 seconds.
- **AC-09.2** Given an edited section, when the user publishes, then History stores the edited text.
- **AC-09.3** Given *Approve and send recap*, then the report is saved to History and the mail app opens with subject and body filled.

## Open items

Publish to SharePoint, Teams or the PMO Portfolio Console; push actions to Jira or Azure DevOps.
