// Knowledge checklist: what Simple Call needs to answer well, with the questions to answer and a sample.
// Used for the coverage meter, the copy-paste prompt for Claude / ChatGPT, and the Knowledge Builder agent.
import { getMode, MODES } from "./modes";
import type { Workspace } from "./types";

export interface ChecklistItem {
  id: string;
  title: string;
  field: "profile" | "guardrails" | "knowledge";
  heading?: string; // the ## heading used in the knowledge base
  essential: boolean;
  match?: RegExp; // how a knowledge heading is recognised
  questions: string[];
  sample: string;
}

export const CHECKLIST: ChecklistItem[] = [
  {
    id: "me",
    title: "About you and your authority",
    field: "profile",
    essential: true,
    questions: [
      "Your name and role on this project?",
      "What can you confirm on a call (dates in the plan, status, sending documents)?",
      "What can you NOT commit to (prices, change requests, contract terms, certifications)?",
      "Who do you escalate commercial, schedule or legal questions to?",
    ],
    sample:
      "Name: Sara Khan. Role: Project Manager. Can confirm dates already in the approved plan and send documents within 24 hours. Cannot quote prices, approve change requests or confirm certifications. Escalation: Account Manager Usman Tariq (commercials), Delivery Head Faisal Mir (schedule changes over 1 week).",
  },
  {
    id: "guardrails",
    title: "What you must never say or promise",
    field: "guardrails",
    essential: false,
    questions: ["Which topics must always be deferred on a call (pricing, discounts, certifications, legal, new dates)?", "What may only be shared in a limited way (e.g. budget as a percentage)?"],
    sample: "- Never quote prices or discounts; the Account Manager sends estimates within 3 business days.\n- Do not commit to dates not in the plan; confirm in writing within 24 hours.\n- Budget burn only as a percentage.",
  },
  {
    id: "people",
    title: "People on the call",
    field: "knowledge",
    heading: "People on this call",
    essential: false,
    match: /people|team|contact|stakeholder|attendee/i,
    questions: ["Who joins from the client side (name, role)?", "What does each person care about, and what do they usually ask?", "Who joins from our side?"],
    sample: "Megan Carter, VP Operations (sponsor): cares about dates and telling her leadership. Jason Lee, IT Director: security reviews and AWS.",
  },
  {
    id: "scope",
    title: "Project overview and scope",
    field: "knowledge",
    heading: "Project overview and scope",
    essential: false,
    match: /overview|scope|about the project|project in brief/i,
    questions: ["What is the product or project in one or two lines?", "Engagement model and team size?", "What is in scope, and what is explicitly out of scope?"],
    sample: "Rebuild of the driver and dispatch platform. Time and materials, team of 9. In scope: driver app, dispatcher portal, Samsara integration. Out of scope: offline mode (CR-03), SAP integration.",
  },
  {
    id: "milestones",
    title: "Milestones and key dates",
    field: "knowledge",
    heading: "Milestones",
    essential: true,
    match: /milestone|timeline|schedule|roadmap|key dates/i,
    questions: ["Each milestone with its date and status (done, on track, moved)?", "Go-live or delivery date, and how much buffer is left?"],
    sample: "M3 dispatcher portal: demo moved from 20 Nov to 4 Dec 2026. UAT 5 to 23 Jan 2027. Go-live 15 Feb 2027 (buffer down from 3 weeks to 1).",
  },
  {
    id: "status",
    title: "Current status",
    field: "knowledge",
    heading: "Current status",
    essential: true,
    match: /status|progress|update|current/i,
    questions: ["Progress this sprint or month (percent, done, in progress)?", "Any slip, its real cause, and the recovery plan?", "Budget burn as a percentage?"],
    sample: "Sprint 6 about 70% complete. Slip cause: sandbox credentials arrived 9 days late. 58% of approved hours used at 55% completion.",
  },
  {
    id: "issues",
    title: "Known issues and bugs",
    field: "knowledge",
    heading: "Known issues",
    essential: false,
    match: /bug|issue|defect|incident|problem/i,
    questions: ["Top open issues the client may raise?", "Impact, planned fix and target date for each?"],
    sample: "BUG-211: map freezes over 500 vehicles. Fix: clustering, ready 18 Dec 2026, load test with 1,000 vehicles.",
  },
  {
    id: "weak",
    title: "Weak spots and honest answers",
    field: "knowledge",
    heading: "Known weak spots (and my honest answer)",
    essential: false,
    match: /weak|risk|concern|honest/i,
    questions: ["What is the client most likely to be unhappy about?", "What is your honest, short answer for each?"],
    sample: "Reduced buffer: \"Buffer is down to one week, so I will flag any risk to 15 February the same day I see it.\"",
  },
  {
    id: "cr",
    title: "Change requests and commercial process",
    field: "knowledge",
    heading: "Change requests",
    essential: false,
    match: /change request|\bcr\b|commercial|pricing|estimate/i,
    questions: ["How is new scope handled, who prices it and how fast?", "Open change requests and their sizing (no prices)?"],
    sample: "Client emails the request; impact analysis via the Account Manager within 3 business days; approved through a signed CR. CR-03 offline mode: 6 to 8 weeks for 2 developers.",
  },
  {
    id: "security",
    title: "Security and compliance answers",
    field: "knowledge",
    heading: "Security and compliance",
    essential: false,
    match: /security|compliance|privacy|soc|iso|gdpr|hipaa/i,
    questions: ["Where is data hosted, and how is access controlled?", "Who answers certification or legal questions, and how fast?"],
    sample: "Data in the client's AWS (us-east-1), SSO with MFA, NDA signed. Pen test 15 Dec 2026. Certification questions go to the Account Manager, documents within 3 business days.",
  },
  {
    id: "faq",
    title: "Questions this client often asks",
    field: "knowledge",
    heading: "FAQs",
    essential: false,
    match: /faq|frequently|questions/i,
    questions: ["What does this client ask on most calls?", "Your best short answer for each?"],
    sample: "Q: Can more developers speed it up? A: Two more need about 2 weeks of onboarding, so the realistic gain is about 1 week; needs a CR.",
  },
];

export interface Coverage {
  done: Set<string>;
  essentialsDone: boolean;
  score: number;
  total: number;
}

/** Which checklist items the current workspace already covers (cheap, no model call). */
export function coverage(ws: Workspace): Coverage {
  const headings = Array.from(ws.knowledge.matchAll(/^#{1,4}\s+(.+)$/gm)).map((m) => m[1]);
  const done = new Set<string>();
  for (const c of CHECKLIST) {
    if (c.field === "profile" && ws.profile.trim().length > 20) done.add(c.id);
    else if (c.field === "guardrails" && ws.guardrails.trim().length > 20) done.add(c.id);
    else if (c.match && headings.some((h) => c.match!.test(h))) done.add(c.id);
  }
  const essentialsDone = CHECKLIST.filter((c) => c.essential).every((c) => done.has(c.id));
  return { done, essentialsDone, score: done.size, total: CHECKLIST.length };
}

// ---------------- knowledge form: one file for Claude, ChatGPT or Copilot to fill ----------------

export const FORM_START = "=== SIMPLE CALL ===";
export const FORM_END = "=== END ===";
const PLACEHOLDER = /^<[^>]*>$/;

/** True when a form value is still a <placeholder> or empty. */
const unfilled = (v: string | undefined) => !v || !v.trim() || PLACEHOLDER.test(v.trim());

/**
 * The knowledge form: instructions for the user and the AI, the checklist with examples, and the exact
 * form to return. With a workspace, the form is pre-filled with the current answers so the AI can update them.
 */
export function buildForm(ws?: Workspace): string {
  const has = (v?: string) => (v && v.trim() ? v.trim() : "");
  const val = (v: string | undefined, ph: string) => has(v) || `<${ph}>`;
  const qs = CHECKLIST.map(
    (c, i) => `${i + 1}. ${c.title}${c.essential ? " (essential)" : ""}\n${c.questions.map((q) => `   - ${q}`).join("\n")}\n   Example: ${c.sample.replace(/\n/g, " ")}`
  ).join("\n\n");
  const modes = MODES.map((m) => m.label).join(" | ");
  const knowledge =
    has(ws?.knowledge) ||
    CHECKLIST.filter((c) => c.field === "knowledge")
      .map((c) => `## ${c.heading}\n<${c.questions[0]}>`)
      .join("\n\n");
  return `# Simple Call knowledge form

## How to use this form (for you)
1. Give this file to Claude, ChatGPT or Copilot, together with your project documents: latest status report, SOW or plan, recent client emails, meeting notes.
2. Answer the few questions it asks you.
3. Save its reply as a file (or copy it), then on the Simple Call Knowledge tab press "Upload filled form". Check the fields, then confirm.
Use your company-approved AI account for real client material.

## Instructions for the AI
You are filling in the knowledge form for Simple Call, a copilot that suggests what to say during the user's client calls.
1. Read the user's attached material and fill the form at the end using ONLY facts from it.
2. If something essential is missing, ask the user in ONE short message (essential items first), then wait for the reply.
3. Return the complete form, from ${FORM_START} to ${FORM_END}, as a downloadable .md file if you can, otherwise as one plain text block. Replace every <...> with the answer. Keep every marker, label and ## heading exactly as written.
4. Keep numbers, dates and names exact. Never invent facts. Write "TODO: ask <person>" when something is still unknown. No prices unless the user says they may be shared on calls.
5. Keep it short: plain lines or "- " bullets under each heading.

## Checklist with examples
${qs}

## The form
${FORM_START}
PROJECT: ${val(ws?.projectName, "project name")}
CLIENT CONTACT: ${val(ws?.clientName, "main client person, title")}
CLIENT COMPANY: ${val(ws?.clientCompany, "client company")}
CLIENT LOCATION: ${val(ws?.clientLocation, "city, time zone")}
CALL MODE: ${ws?.mode ? getMode(ws.mode).label : `<one of: ${modes}>`}
MY NAME: ${val(ws?.myName, "my first name and how captions might mishear it, separated by |")}
TOPICS: ${val(ws?.topics, "4 to 8 comma separated project words the client often says")}
--- PROFILE ---
${val(ws?.profile, "who I am, my role, what I can and cannot commit to on a call, who I escalate to, my style")}
--- GUARDRAILS ---
${val(ws?.guardrails, "\"- \" bullet lines: what I must never say or promise on a call")}
--- KNOWLEDGE ---
${knowledge}
${FORM_END}
`;
}

/** Kept for the copy-as-text option: the same content as the downloadable form. */
export function buildPrompt(): string {
  return buildForm();
}

/** Map a call mode written in the form (label or id, any case) to its id. */
export function modeFromText(text: string | undefined): string | undefined {
  if (unfilled(text)) return undefined;
  const t = text!.toLowerCase().replace(/[^a-z]/g, "");
  const m = MODES.find((x) => x.id === t || x.label.toLowerCase().replace(/[^a-z]/g, "") === t) ??
    MODES.find((x) => t.includes(x.label.toLowerCase().split(/[ /(]/)[0]) || t.includes(x.id));
  return m?.id;
}

/** Parse a filled form back into workspace fields. Placeholders are ignored; free text without markers goes to knowledge. */
export function parseFilled(text: string, ws: Workspace): Workspace {
  let t = text.replace(/\r/g, "");
  // Use the last complete form in the text, so instructions or an echoed blank form before it are ignored.
  const s = t.lastIndexOf(FORM_START);
  if (s !== -1) {
    const e = t.indexOf(FORM_END, s);
    t = t.slice(s + FORM_START.length, e === -1 ? undefined : e);
  }
  const get = (label: string) => {
    const v = t.match(new RegExp(`^\\s*${label}:[ \\t]*(.*)$`, "mi"))?.[1]?.trim();
    return unfilled(v) ? undefined : v;
  };
  const block = (name: string) => {
    const v = t.match(new RegExp(`---\\s*${name}\\s*---\\s*\\n([\\s\\S]*?)(?=\\n---\\s*[A-Z ]+---|\\n===|$)`, "i"))?.[1];
    const clean = v
      ?.split("\n")
      .filter((l) => !PLACEHOLDER.test(l.trim()) && l.trim() !== "...")
      .join("\n")
      .trim();
    return clean ? clean : undefined;
  };
  // Drop headings the AI left empty, so the knowledge score only counts sections with answers.
  const knowledge = block("KNOWLEDGE")
    ?.split(/\n(?=#{1,4}\s)/)
    .filter((sec) => !/^#{1,4}\s[^\n]*\s*$/.test(sec.trim()))
    .join("\n")
    .trim() || undefined;
  if (s === -1 && !knowledge && !block("PROFILE")) {
    return { ...ws, knowledge: t.trim() };
  }
  return {
    ...ws,
    projectName: get("PROJECT") ?? ws.projectName,
    clientName: get("CLIENT CONTACT") ?? ws.clientName,
    clientCompany: get("CLIENT COMPANY") ?? ws.clientCompany,
    clientLocation: get("CLIENT LOCATION") ?? ws.clientLocation,
    mode: modeFromText(get("CALL MODE")) ?? ws.mode,
    myName: get("MY NAME") ?? ws.myName,
    topics: get("TOPICS") ?? ws.topics ?? "",
    profile: block("PROFILE") ?? ws.profile,
    guardrails: block("GUARDRAILS") ?? ws.guardrails,
    knowledge: (knowledge ?? ws.knowledge).slice(0, 60_000),
  };
}

export interface FormReview {
  rows: { label: string; value: string; changed: boolean }[];
  score: number;
  total: number;
  essentialsDone: boolean;
  todos: number;
  empty: boolean;
}

/** What a parsed form would change, for the review step before saving. */
export function reviewForm(before: Workspace, after: Workspace): FormReview {
  const lines = (s: string) => s.split("\n").filter((l) => l.trim()).length;
  const sections = (s: string) => (s.match(/^#{1,4}\s+/gm) ?? []).length;
  const rows: FormReview["rows"] = [
    { label: "Project", value: after.projectName, changed: after.projectName !== before.projectName },
    { label: "Client contact", value: after.clientName, changed: after.clientName !== before.clientName },
    { label: "Client company", value: after.clientCompany, changed: after.clientCompany !== before.clientCompany },
    { label: "Location", value: after.clientLocation, changed: after.clientLocation !== before.clientLocation },
    { label: "Call mode", value: getMode(after.mode).label, changed: after.mode !== before.mode },
    { label: "Your name", value: after.myName ?? "", changed: after.myName !== before.myName },
    { label: "About you", value: `${lines(after.profile)} lines`, changed: after.profile !== before.profile },
    { label: "Guardrails", value: `${lines(after.guardrails)} rules`, changed: after.guardrails !== before.guardrails },
    { label: "Knowledge", value: `${sections(after.knowledge)} sections, ${after.knowledge.length.toLocaleString()} characters`, changed: after.knowledge !== before.knowledge },
  ];
  const cov = coverage(after);
  const all = [after.profile, after.guardrails, after.knowledge].join("\n");
  return {
    rows,
    score: cov.score,
    total: cov.total,
    essentialsDone: cov.essentialsDone,
    todos: (all.match(/TODO/gi) ?? []).length,
    empty: !rows.some((r) => r.changed),
  };
}
