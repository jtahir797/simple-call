import { strict as assert } from "node:assert";
import { test } from "node:test";
import { buildForm, buildPrompt, CHECKLIST, coverage, modeFromText, parseFilled, reviewForm } from "../lib/checklist";
import { DEMO_WORKSPACE, EMPTY_WORKSPACE } from "../lib/demo";

test("the example project covers the whole checklist", () => {
  const c = coverage(DEMO_WORKSPACE);
  assert.equal(c.score, CHECKLIST.length);
  assert.ok(c.essentialsDone);
});

test("an empty workspace is not ready", () => {
  const c = coverage(EMPTY_WORKSPACE);
  assert.equal(c.score, 0);
  assert.ok(!c.essentialsDone);
});

test("the prompt lists every topic and the exact output markers", () => {
  const p = buildPrompt();
  CHECKLIST.forEach((c) => assert.ok(p.includes(c.title), c.title));
  ["=== SIMPLE CALL ===", "--- PROFILE ---", "--- GUARDRAILS ---", "--- KNOWLEDGE ---", "=== END ==="].forEach((m) => assert.ok(p.includes(m)));
});

test("an AI's filled answer is parsed back into the right fields", () => {
  const filled = `Sure, here it is:
=== SIMPLE CALL ===
PROJECT: Atlas CRM
CLIENT CONTACT: Dana Fox, CTO
CLIENT COMPANY: Northpeak (fictional)
CLIENT LOCATION: Denver, Mountain Time
MY NAME: Ali|Ollie
--- PROFILE ---
Name: Ali. PM. Cannot quote prices.
--- GUARDRAILS ---
- Never quote prices.
--- KNOWLEDGE ---
## Milestones
- Beta 10 March 2027

## Current status
- 40% complete
=== END ===`;
  const ws = parseFilled(filled, EMPTY_WORKSPACE);
  assert.equal(ws.projectName, "Atlas CRM");
  assert.equal(ws.clientCompany, "Northpeak (fictional)");
  assert.equal(ws.myName, "Ali|Ollie");
  assert.match(ws.profile, /Cannot quote prices/);
  assert.equal(ws.guardrails, "- Never quote prices.");
  assert.match(ws.knowledge, /^## Milestones/);
  assert.ok(!ws.knowledge.includes("=== END"));
  assert.ok(coverage(ws).essentialsDone);
});

test("free text without markers goes into knowledge", () => {
  const ws = parseFilled("## Current status\n- fine", EMPTY_WORKSPACE);
  assert.equal(ws.knowledge, "## Current status\n- fine");
});

test("the downloadable form holds instructions, every topic, all call modes and the markers", () => {
  const f = buildForm();
  CHECKLIST.forEach((c) => assert.ok(f.includes(c.title), c.title));
  ["=== SIMPLE CALL ===", "CALL MODE:", "--- PROFILE ---", "--- GUARDRAILS ---", "--- KNOWLEDGE ---", "=== END ===", "Instructions for the AI"].forEach((m) => assert.ok(f.includes(m), m));
  assert.ok(f.includes("Presales / discovery"));
});

test("a blank form uploaded back changes nothing", () => {
  const ws = parseFilled(buildForm(), DEMO_WORKSPACE);
  assert.deepEqual(ws, { ...DEMO_WORKSPACE, topics: DEMO_WORKSPACE.topics ?? "" });
  assert.ok(reviewForm(DEMO_WORKSPACE, ws).empty);
});

test("a filled form fills every field, including call mode, and ignores the instructions before it", () => {
  const blank = buildForm();
  const filled = blank.slice(0, blank.lastIndexOf("=== SIMPLE CALL ===")) + `Here is your form:
=== SIMPLE CALL ===
PROJECT: Atlas CRM
CLIENT CONTACT: Dana Fox, CTO
CLIENT COMPANY: Northpeak (fictional)
CLIENT LOCATION: Denver, Mountain Time
CALL MODE: Steering / leadership review
MY NAME: Ali|Ollie
TOPICS: UAT, go-live
--- PROFILE ---
Ali, PM. Cannot quote prices.
--- GUARDRAILS ---
- Never quote prices.
--- KNOWLEDGE ---
## People on this call
- Dana Fox, CTO

## Milestones
- Beta 10 March 2027

## Current status
- 40% complete. TODO: ask Sam about QA

## Known issues
<What bugs or problems is the client aware of?>
=== END ===`;
  const ws = parseFilled(filled, EMPTY_WORKSPACE);
  assert.equal(ws.projectName, "Atlas CRM");
  assert.equal(ws.mode, "steering");
  assert.equal(ws.topics, "UAT, go-live");
  assert.equal(ws.guardrails, "- Never quote prices.");
  assert.ok(!ws.knowledge.includes("Known issues"), "empty sections are dropped");
  assert.ok(!ws.knowledge.includes("<"));
  const r = reviewForm(EMPTY_WORKSPACE, ws);
  assert.ok(r.essentialsDone);
  assert.equal(r.todos, 1);
  assert.ok(!r.empty);
});

test("call modes are recognised by label or id", () => {
  assert.equal(modeFromText("Presales / discovery"), "presales");
  assert.equal(modeFromText("presales"), "presales");
  assert.equal(modeFromText("Standup / daily sync"), "standup");
  assert.equal(modeFromText("<one of: ...>"), undefined);
});

test("a form pre-filled with current answers parses back to the same workspace", () => {
  const ws = parseFilled(buildForm(DEMO_WORKSPACE), EMPTY_WORKSPACE);
  assert.equal(ws.projectName, DEMO_WORKSPACE.projectName);
  assert.equal(ws.guardrails, DEMO_WORKSPACE.guardrails.trim());
  assert.equal(coverage(ws).score, CHECKLIST.length);
});
