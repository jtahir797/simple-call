# 13 · Multiple projects

| Feature | Project picker | Status | Live |
|---|---|---|---|

## Purpose

Most people run more than one client or opportunity. Each needs its own facts, guardrails and call style, and the answers on a call must come only from the project being discussed.

## Scope

- **In:** any number of projects per browser, each with its own knowledge, About you, guardrails, call mode, name and topics; pick the project before a call; new, switch and delete; the knowledge form fills the active project.
- **Out:** sharing projects between people or devices, cloud sync (see Open items).

## Functional requirements

| ID | Requirement |
|---|---|
| FR-13.1 | The Calls start screen shows every project as a card (name, client, call mode and a readiness bar: *Ready*, or *Add N essentials*); the Projects screen has a **Project** picker. |
| FR-13.2 | **New project** adds a blank project and opens the Projects screen. There is no limit on the number of projects. |
| FR-13.3 | Every agent, the pre-call brief, the report and History use only the active project. |
| FR-13.4 | Each project keeps its own call mode, so one can be a client status call and another presales or discovery. |
| FR-13.5 | **Delete** removes a project after confirmation. The last project is replaced by a blank one, never left empty. |
| FR-13.6 | The demo call and Instant replay always run on the fictional example project, switching to it if needed. *Open example project* brings it back if deleted. |
| FR-13.7 | A single workspace saved by an earlier version becomes the user's first project automatically. |

## Business rules

- BR-13.1 The project cannot be switched while captions or a demo are running.
- BR-13.2 Switching project clears the call on screen (after confirmation if it is not published), so answers never mix two projects. Published reports stay in History.
- BR-13.3 Projects are stored only in this browser. If the browser's storage is full, the user is told.

## Acceptance criteria

- **AC-13.1** Given two projects, when the user picks one and starts a call, then answers use only that project's knowledge.
- **AC-13.2** Given 30 projects, then all are listed and each keeps its own call mode.
- **AC-13.3** Given a running call, then the picker, New and Delete are disabled.
- **AC-13.4** Given the user is on their own project, when they choose *Instant replay*, then the app switches to the example project and plays the recording.
- **AC-13.5** Given a reload, then every project and the active one are restored.

## Open items

Share a project's knowledge with a team; sync projects across devices for a company deployment.
