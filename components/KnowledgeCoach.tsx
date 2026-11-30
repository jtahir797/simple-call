"use client";

import { useMemo, useRef, useState } from "react";
import { download, streamPost } from "@/lib/client";
import { buildForm, CHECKLIST, coverage, FORM_START, parseFilled, reviewForm } from "@/lib/checklist";
import { DEMO_WORKSPACE } from "@/lib/demo";
import { getMode } from "@/lib/modes";
import type { Workspace } from "@/lib/types";

// Add or update a project in 3 steps: download the form, give it to your AI, upload the filled form.
// Every import goes through "Check before saving"; nothing is saved until the user confirms.

const short = (t: string, n = 110) => {
  const x = t.replace(/\s+/g, " ").trim();
  return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x || "Not set";
};
const rulesOf = (g: string) => g.split("\n").map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim()).filter((l) => l.length > 2);
const sectionsOf = (k: string) => Array.from(k.matchAll(/^#{2,4}\s+(.+)$/gm)).map((m) => m[1].trim());

function Check({ done, n, active }: { done: boolean; n: number; active: boolean }) {
  return (
    <span className={`grid h-8 w-8 place-items-center rounded-full font-bold text-white ${done ? "bg-[#1e8e4e]" : active ? "bg-brand-600" : "bg-[#c9c9c4]"}`}>
      {done ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
      ) : (
        n
      )}
    </span>
  );
}

export default function KnowledgeCoach({ ws, setWs, aiReady, privateModel, onEditFields }: { ws: Workspace; setWs: (w: Workspace) => void; aiReady: boolean; privateModel: boolean; onEditFields: () => void }) {
  const [stage, setStage] = useState(0); // 0 start, 1 downloaded, 2 uploaded (checking), 3 saved
  const [fileName, setFileName] = useState<string | null>(null);
  const [showDocs, setShowDocs] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState("");
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [gaps, setGaps] = useState<{ item: string; question: string }[]>([]);
  const [undo, setUndo] = useState<Workspace | null>(null);
  const [pending, setPending] = useState<{ next: Workspace; source: string } | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cov = useMemo(() => coverage(ws), [ws]);
  const review = useMemo(() => (pending ? reviewForm(ws, pending.next) : null), [ws, pending]);
  const isExample = ws.projectName === DEMO_WORKSPACE.projectName && ws.knowledge === DEMO_WORKSPACE.knowledge;
  const complete = cov.essentialsDone;

  const apply = (next: Workspace, note: string) => {
    setUndo(ws);
    setWs(next);
    setMsg(note);
  };

  const propose = (next: Workspace, source: string) => {
    setMsg(null);
    setStage(2);
    setPending({ next, source });
  };
  const confirm = () => {
    if (!pending) return;
    apply(pending.next, "Saved. Your project is ready for calls. Check the fields under Edit fields if you like.");
    setPending(null);
    setPasted("");
    setStage(3);
  };

  const fname = () => `simple-call-knowledge-form${ws.projectName && !isExample ? "-" + ws.projectName.replace(/\W+/g, "-").toLowerCase() : ""}.md`;
  const readForm = (text: string) => {
    setFormErr(null);
    if (!text.includes(FORM_START)) {
      setFormErr("This file has no Simple Call form in it. Upload the file your AI returned, or paste its reply below.");
      return;
    }
    const next = parseFilled(text, ws);
    if (reviewForm(ws, next).empty) {
      setFormErr("The form is still blank. Give it to Claude, ChatGPT or Copilot with your documents first, then upload its reply.");
      return;
    }
    propose(next, "the filled form");
  };
  const onFormFile = async (files: FileList | null) => {
    const f = files?.[0];
    if (fileRef.current) fileRef.current.value = "";
    if (!f) return;
    if (f.size > 400_000) return setFormErr("That file is too large for a knowledge form (over 400 KB).");
    setFileName(f.name);
    readForm(await f.text());
  };

  const build = async () => {
    setBusy(true);
    setMsg(null);
    setGaps([]);
    let done = false;
    await streamPost("/api/knowledge", { raw, ws }, (m) => {
      if (m.type === "knowledge") {
        done = true;
        const d = m.data;
        propose({ ...ws, ...d, knowledge: d.knowledge || ws.knowledge }, "the Knowledge Builder");
        setGaps(d.gaps);
      }
      if (m.type === "error") setMsg(m.message);
    });
    if (!done) setMsg((x) => x ?? "The Knowledge Builder could not finish. Try a shorter paste.");
    setBusy(false);
  };

  const saved = stage >= 3;
  const done1 = stage >= 1;
  const done2 = stage >= 2;
  const current = saved ? 4 : stage >= 2 ? 3 : stage + 1;

  const n = pending?.next;
  const rules = n ? rulesOf(n.guardrails) : [];
  const sections = n ? sectionsOf(n.knowledge) : [];
  const rows: [string, string][] = n
    ? [
        ["Project", n.projectName || "Not set"],
        ["Client", [n.clientName, n.clientCompany].filter(Boolean).join(" · ") || "Not set"],
        ["Call type", getMode(n.mode).label],
        ["About you", short(n.profile)],
        ["Never say", rules.length ? `${rules.length} rule${rules.length === 1 ? "" : "s"}, including ${short(rules[0], 60).toLowerCase()}` : "Not set"],
        ["Knowledge", sections.length ? `${sections.length} section${sections.length === 1 ? "" : "s"}: ${sections.slice(0, 4).join(", ")}${sections.length > 4 ? " and more" : ""}` : "Not set"],
      ]
    : [];

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.02em] sm:text-4xl">
          {complete && !pending ? ws.projectName || "Your project" : "Add your project in 3 steps"}
        </h1>
        <p className="mt-2.5 text-[17px] text-muted">
          {complete && !pending
            ? "Ready for calls. To update it, download the form with your current answers, let your AI change what is new, and upload it back."
            : "No typing. Your AI assistant fills the form from documents you already have."}
        </p>
      </div>

      <ol className="grid gap-4 md:grid-cols-3">
        <li className={`card-step flex flex-col gap-2.5 rounded-2xl bg-white p-[22px] ${current === 1 ? "outline outline-2 outline-brand-600" : ""}`}>
          <Check done={done1} n={1} active={current === 1} />
          <span className="text-[17px] font-bold">Download the form</span>
          <span className="text-sm text-muted">One file with every question and instructions for the AI.</span>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn btn-ghost"
              onClick={() => {
                download("simple-call-knowledge-form.md", buildForm());
                setStage((s) => Math.max(s, 1));
              }}
            >
              {done1 ? "Download again" : "Download blank form"}
            </button>
            {!isExample && ws.knowledge.trim() && (
              <button
                className="btn btn-ghost"
                onClick={() => {
                  download(fname(), buildForm(ws));
                  setStage((s) => Math.max(s, 1));
                }}
                title="To update this project: the form comes pre-filled with what you have now"
              >
                With my current answers
              </button>
            )}
          </div>
        </li>
        <li className={`flex flex-col gap-2.5 rounded-2xl bg-white p-[22px] ${current === 2 ? "outline outline-2 outline-brand-600" : ""}`}>
          <Check done={done2} n={2} active={current === 2} />
          <span className="text-[17px] font-bold">Give it to your AI</span>
          <span className="text-sm text-muted">
            Attach it with your status report to Claude, ChatGPT or Copilot and say <i>&quot;Fill this form from my documents&quot;</i>.
          </span>
          <button
            className="self-start text-sm font-medium text-brand-600 underline"
            onClick={() => {
              navigator.clipboard.writeText(buildForm());
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? "Copied" : "Or copy the form as text"}
          </button>
        </li>
        <li className={`flex flex-col gap-2.5 rounded-2xl bg-white p-[22px] ${current === 3 ? "outline outline-2 outline-brand-600" : ""}`}>
          <Check done={saved} n={3} active={current === 3} />
          <span className="text-[17px] font-bold">Upload the filled form</span>
          <span className="text-sm text-muted">Pick the file your AI gave back. Every field fills in for you to check.</span>
          <button className="btn btn-primary self-start" onClick={() => fileRef.current?.click()}>Upload filled form</button>
          <input ref={fileRef} type="file" accept=".md,.txt,text/markdown,text/plain" className="hidden" onChange={(e) => onFormFile(e.target.files)} />
          {fileName && (
            <span className="flex items-center gap-2 rounded-[10px] bg-[#f1f1ee] px-3 py-2.5 text-[13px] text-[#3d3d3a]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg>
              <span className="truncate">{fileName}</span>
            </span>
          )}
        </li>
      </ol>

      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-muted">Or paste the AI&apos;s reply instead of uploading</summary>
        <textarea className="input mt-2 h-40 font-mono text-[11px]" value={pasted} onChange={(e) => setPasted(e.target.value)} maxLength={120_000} placeholder="=== SIMPLE CALL ===&#10;PROJECT: ...&#10;--- PROFILE ---&#10;..." />
        <button className="btn btn-ghost mt-2" disabled={pasted.trim().length < 50} onClick={() => readForm(pasted)}>Check the pasted form</button>
      </details>
      {formErr && <p className="text-sm font-semibold text-bad">{formErr}</p>}

      {pending && review && n && (
        <section className="card pop px-6 py-7 sm:px-8" aria-label="Check before saving">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold">Check before saving</h2>
            <span className="text-sm text-muted">From {pending.source}. Nothing is saved until you press Save project.</span>
            <span className={`chip ml-auto px-3 py-[5px] text-[13px] font-bold ${review.essentialsDone ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn-dk"}`}>
              {review.essentialsDone ? `Ready for calls: ${review.score} of ${review.total} topics` : `Not ready yet: ${review.score} of ${review.total} topics`}
            </span>
          </div>
          <dl className="mt-[18px] grid grid-cols-1 gap-x-4 gap-y-3 text-[15px] sm:grid-cols-[180px_minmax(0,1fr)]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="m-0">{v}</dd>
              </div>
            ))}
          </dl>
          {review.todos > 0 && <p className="mt-4 text-sm text-warn-dk">{review.todos} item{review.todos > 1 ? "s" : ""} still marked TODO. Fill them in after saving, or ask the person named.</p>}
          {!review.essentialsDone && <p className="mt-1 text-sm text-warn-dk">Some essentials are missing: about you, milestones or current status.</p>}
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-muted">Show every field that changes</summary>
            <table className="mt-2 w-full text-sm">
              <tbody className="divide-y divide-line">
                {review.rows.map((r) => (
                  <tr key={r.label}>
                    <td className="w-40 py-1.5 pr-3 text-xs font-semibold text-muted">{r.label}</td>
                    <td className="py-1.5">{r.value || <span className="text-muted">empty</span>}</td>
                    <td className="w-20 py-1.5 text-right">{r.changed && <span className="chip bg-info-bg text-info">updated</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button className="min-h-12 rounded-xl bg-brand-600 px-6 text-base font-bold text-white hover:bg-brand-700" onClick={confirm}>Save project</button>
            <button className="min-h-12 rounded-xl border border-line2 bg-white px-5 text-[15px] hover:bg-[#f7f7f5]" onClick={() => setPending(null)}>Cancel</button>
            <button
              className="ml-2 text-sm font-medium text-brand-600 hover:underline"
              onClick={() => {
                confirm();
                onEditFields();
              }}
            >
              Edit fields first
            </button>
          </div>
        </section>
      )}

      {msg && (
        <div className="flex items-center gap-3 rounded-xl bg-ok-bg px-5 py-3 text-sm text-ok">
          {msg}
          {undo && <button className="text-sm font-semibold underline" onClick={() => { setWs(undo); setUndo(null); setMsg("Undone."); setStage(0); }}>Undo</button>}
        </div>
      )}

      <p className="text-sm text-muted">
        Prefer to paste a status report instead?{" "}
        <button className="font-medium text-brand-600 hover:underline" onClick={() => setShowDocs(!showDocs)} aria-expanded={showDocs}>Paste documents</button>.{" "}
        {privateModel ? "Private mode: documents you paste are processed by the model on this machine. " : "This is the public demo: paste only fictional or public material. "}
        Stored only in this browser.
      </p>

      {showDocs && (
        <section className="card pop px-6 py-6">
          <div className="label">Paste status reports, SOW, plan, recent client emails or meeting notes (up to 40,000 characters)</div>
          <textarea className="input h-48 text-sm" value={raw} onChange={(e) => setRaw(e.target.value)} maxLength={40_000} placeholder="Paste your project material here…" />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button className="btn btn-primary" disabled={busy || raw.trim().length < 200 || !aiReady} onClick={build}>
              {busy ? <span className="blink">Knowledge Builder working…</span> : "Build my knowledge"}
            </button>
            <span className="text-sm text-muted">{raw.length.toLocaleString()} characters{!aiReady && " · live AI is off on this deployment"}</span>
          </div>
          {gaps.length > 0 && (
            <div className="mt-4 rounded-xl bg-warn-bg px-5 py-4 text-sm">
              <div className="font-semibold text-warn-dk">Answer these to complete your knowledge (add them under Edit fields):</div>
              <ul className="mt-1 list-disc pl-5 text-warn-dk">{gaps.map((g, i) => <li key={i}><b>{g.item}:</b> {g.question}</li>)}</ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

// The topic checklist with questions and an example answer for each. Shown under "Edit fields".
export function KnowledgeChecklist({ ws, setWs }: { ws: Workspace; setWs: (w: Workspace) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const cov = useMemo(() => coverage(ws), [ws]);
  const pct = Math.round((cov.score / cov.total) * 100);
  return (
    <div className="card px-6 py-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-[14rem] flex-1">
          <div className="text-base font-bold">Knowledge score</div>
          <div className={`text-sm font-medium ${cov.essentialsDone ? "text-ok" : "text-warn-dk"}`}>
            {cov.essentialsDone ? (cov.score === cov.total ? "Complete" : "Ready to start; fill the rest over time") : "Fill the 3 essentials to start"}
          </div>
        </div>
        <div className="w-56">
          <div className="flex items-baseline justify-between text-xs font-semibold text-muted">
            <span>Topics covered</span>
            <span className="text-lg font-black text-ink">{cov.score}/{cov.total}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded bg-[#ecece9]">
            <div className={`h-full ${cov.essentialsDone ? "bg-[#1e8e4e]" : "bg-[#d98b1e]"}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      <div className="mb-2 mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">Knowledge checklist · click a topic for its questions and an example</div>
      <div className="flex flex-wrap gap-2">
        {CHECKLIST.map((c) => {
          const ok = cov.done.has(c.id);
          return (
            <button
              key={c.id}
              onClick={() => setOpen(open === c.id ? null : c.id)}
              className={`min-h-9 rounded-full border px-3 text-[13px] font-medium ${ok ? "border-[#b9e2c8] bg-ok-bg text-ok" : c.essential ? "border-[#f0cf99] bg-warn-bg text-warn-dk" : "border-line2 bg-white text-muted"} ${open === c.id ? "ring-2 ring-brand-300" : ""}`}
            >
              {ok ? "✓" : "○"} {c.title}{c.essential && !ok ? " (essential)" : ""}
            </button>
          );
        })}
      </div>
      {open && (() => {
        const c = CHECKLIST.find((x) => x.id === open)!;
        const where = c.field === "profile" ? "the “About you” box" : c.field === "guardrails" ? "the “Guardrails” box" : `the project knowledge under “## ${c.heading}”`;
        return (
          <div className="pop mt-4 grid gap-4 rounded-xl bg-[#f7f7f5] px-5 py-4 text-sm md:grid-cols-2">
            <div>
              <div className="label">Answer these (goes in {where})</div>
              <ul className="list-disc pl-5 text-[#3d3d3a]">{c.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
              {c.field === "knowledge" && !cov.done.has(c.id) && (
                <button className="btn btn-ghost mt-3" onClick={() => setWs({ ...ws, knowledge: `${ws.knowledge.trim()}\n\n## ${c.heading}\n- ` })}>
                  Add this heading to my knowledge
                </button>
              )}
            </div>
            <div>
              <div className="label">Example answer</div>
              <p className="whitespace-pre-line rounded-xl bg-white px-4 py-3 text-[13px] text-[#3d3d3a]">{c.sample}</p>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
