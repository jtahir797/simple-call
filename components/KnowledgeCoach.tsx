"use client";

import { useMemo, useRef, useState } from "react";
import { download, streamPost } from "@/lib/client";
import { buildForm, CHECKLIST, coverage, FORM_START, parseFilled, reviewForm } from "@/lib/checklist";
import { DEMO_WORKSPACE } from "@/lib/demo";
import type { Workspace } from "@/lib/types";

type Panel = null | "ai" | "docs" | "self";

export default function KnowledgeCoach({ ws, setWs, aiReady, privateModel }: { ws: Workspace; setWs: (w: Workspace) => void; aiReady: boolean; privateModel: boolean }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [open, setOpen] = useState<string | null>(null);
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

  const apply = (next: Workspace, note: string) => {
    setUndo(ws);
    setWs(next);
    setMsg(note);
  };

  // Every import goes through a review step; nothing is saved until the user confirms.
  const propose = (next: Workspace, source: string) => {
    setMsg(null);
    setPending({ next, source });
  };
  const confirm = () => {
    if (!pending) return;
    apply(pending.next, "Saved. Check the fields below and edit or add anything.");
    setPending(null);
    setPasted("");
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

  const pct = Math.round((cov.score / cov.total) * 100);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-start gap-4 border-b border-slate-100 bg-brand-50 px-5 py-4">
        <div className="flex-1">
          <div className="text-sm font-bold text-brand-800">Better knowledge, better answers</div>
          <p className="mt-1 text-sm text-slate-700">
            A complete example project is loaded below so you can see what good looks like. To use your own project you do not have to write anything from scratch:
            download the knowledge form, let Claude, ChatGPT or Copilot fill it from your documents, and upload it back. Five minutes, once per project.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {privateModel
              ? "Private mode: documents you paste here are processed by the model on this machine."
              : "This is the public demo: paste only fictional or public material here. Use private mode for real client documents."}
          </p>
        </div>
        <div className="w-56">
          <div className="flex items-baseline justify-between text-xs font-semibold text-slate-600">
            <span>Knowledge score</span>
            <span className="text-lg font-black text-slate-900">{cov.score}/{cov.total}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded bg-white">
            <div className={`h-full ${cov.essentialsDone ? "bg-emerald-500" : "bg-amber-400"}`} style={{ width: `${pct}%` }} />
          </div>
          <div className={`mt-1 text-xs font-semibold ${cov.essentialsDone ? "text-emerald-700" : "text-amber-700"}`}>
            {cov.essentialsDone ? (cov.score === cov.total ? "Complete" : "Ready to start; fill the rest over time") : "Fill the 3 essentials to start"}
          </div>
        </div>
      </div>

      <div className="grid gap-3 px-5 py-4 md:grid-cols-3">
        {([
          ["ai", "1. Use the knowledge form (easiest)", "Download one file, give it to Claude, ChatGPT or Copilot with your documents, upload the filled file."],
          ["docs", "2. Paste documents here", "The Knowledge Builder agent structures your material and tells you what is missing."],
          ["self", "3. Answer the checklist yourself", "11 short topics with example answers. Only 3 are essential."],
        ] as [Panel, string, string][]).map(([id, t, d]) => (
          <button
            key={id}
            onClick={() => setPanel(panel === id ? null : id)}
            className={`rounded-lg border px-4 py-3 text-left transition hover:shadow ${panel === id ? "border-brand-400 bg-brand-50" : "border-slate-200 bg-white"}`}
          >
            <div className="text-sm font-bold text-slate-800">{t}</div>
            <div className="mt-0.5 text-xs text-slate-500">{d}</div>
          </button>
        ))}
      </div>

      {panel === "ai" && (
        <div className="border-t border-slate-100 px-5 py-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-lg bg-slate-50 px-4 py-3">
              <div className="text-sm font-bold text-slate-800">Step 1. Download the form</div>
              <p className="mt-1 text-xs text-slate-500">One file with the questions, examples and instructions your AI needs.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn btn-primary py-1.5 text-xs" onClick={() => download("simple-call-knowledge-form.md", buildForm())}>Download blank form</button>
                {!isExample && ws.knowledge.trim() && (
                  <button className="btn btn-ghost py-1.5 text-xs" onClick={() => download(fname(), buildForm(ws))} title="To update this project: the form comes pre-filled with what you have now">
                    With my current answers
                  </button>
                )}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-3">
              <div className="text-sm font-bold text-slate-800">Step 2. Give it to your AI</div>
              <p className="mt-1 text-xs text-slate-500">
                Attach the form and your status report, SOW or recent emails to Claude, ChatGPT or Copilot. Say <i>&quot;Fill this form from my documents&quot;</i>, answer its questions, and save the filled form it returns.
              </p>
              <button
                className="mt-2 text-xs font-semibold text-slate-600 underline"
                onClick={() => { navigator.clipboard.writeText(buildForm()); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              >
                {copied ? "Copied" : "Or copy the form as text"}
              </button>
            </div>
            <div className="rounded-lg bg-slate-50 px-4 py-3">
              <div className="text-sm font-bold text-slate-800">Step 3. Upload the filled form</div>
              <p className="mt-1 text-xs text-slate-500">Every field is filled for you to check. Nothing is saved until you confirm.</p>
              <button className="btn btn-primary mt-3 py-1.5 text-xs" onClick={() => fileRef.current?.click()}>Upload filled form</button>
              <input ref={fileRef} type="file" accept=".md,.txt,text/markdown,text/plain" className="hidden" onChange={(e) => onFormFile(e.target.files)} />
            </div>
          </div>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-semibold text-slate-500">Or paste the AI&apos;s reply instead of uploading</summary>
            <textarea className="input mt-2 h-40 font-mono text-[11px]" value={pasted} onChange={(e) => setPasted(e.target.value)} maxLength={120_000} placeholder="=== SIMPLE CALL ===&#10;PROJECT: ...&#10;--- PROFILE ---&#10;..." />
            <button className="btn btn-ghost mt-2 py-1.5 text-xs" disabled={pasted.trim().length < 50} onClick={() => readForm(pasted)}>Check the pasted form</button>
          </details>
          {formErr && <p className="mt-2 text-xs font-semibold text-rose-700">{formErr}</p>}
          <p className="mt-2 text-[11px] text-slate-400">Use your company-approved AI account for real client material.</p>
        </div>
      )}

      {pending && review && (
        <div className="pop border-t-2 border-brand-300 bg-white px-5 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1">
              <div className="text-sm font-bold text-slate-900">Check before saving</div>
              <div className="text-xs text-slate-500">From {pending.source}. Changed fields are marked. You can edit everything after saving.</div>
            </div>
            <span className={`chip ${review.essentialsDone ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>Knowledge score after saving: {review.score}/{review.total}</span>
          </div>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              {review.rows.map((r) => (
                <tr key={r.label}>
                  <td className="w-40 py-1.5 pr-3 text-xs font-semibold text-slate-500">{r.label}</td>
                  <td className="py-1.5 text-slate-800">{r.value || <span className="text-slate-400">empty</span>}</td>
                  <td className="w-20 py-1.5 text-right">{r.changed && <span className="chip bg-sky-100 text-sky-800">updated</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {review.todos > 0 && <p className="mt-2 text-xs text-amber-800">{review.todos} item{review.todos > 1 ? "s" : ""} still marked TODO. Fill them in after saving, or ask the person named.</p>}
          {!review.essentialsDone && <p className="mt-1 text-xs text-amber-800">Some essentials are missing: about you, milestones or current status.</p>}
          <div className="mt-3 flex gap-2">
            <button className="btn btn-primary" onClick={confirm}>Confirm and save</button>
            <button className="btn btn-ghost" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}

      {panel === "docs" && (
        <div className="border-t border-slate-100 px-5 py-4">
          <div className="label">Paste status reports, SOW, plan, recent client emails or meeting notes (up to 40,000 characters)</div>
          <textarea className="input h-48 text-xs" value={raw} onChange={(e) => setRaw(e.target.value)} maxLength={40_000} placeholder="Paste your project material here…" />
          <div className="mt-2 flex items-center gap-3">
            <button className="btn btn-primary" disabled={busy || raw.trim().length < 200 || !aiReady} onClick={build}>
              {busy ? <span className="blink">Knowledge Builder working…</span> : "Build my knowledge"}
            </button>
            <span className="text-xs text-slate-500">{raw.length.toLocaleString()} characters{!aiReady && " · live AI is off on this deployment"}</span>
          </div>
          {gaps.length > 0 && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
              <div className="font-semibold text-amber-900">Answer these to complete your knowledge (add them in the boxes below):</div>
              <ul className="mt-1 list-disc pl-5 text-amber-900">{gaps.map((g, i) => <li key={i}><b>{g.item}:</b> {g.question}</li>)}</ul>
            </div>
          )}
        </div>
      )}

      {panel === "self" && (
        <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          Click any topic in the checklist below to see its questions and an example answer, then write yours in the boxes underneath.
        </div>
      )}

      {msg && (
        <div className="flex items-center gap-3 border-t border-slate-100 bg-emerald-50 px-5 py-2 text-sm text-emerald-800">
          {msg}
          {undo && <button className="text-xs font-semibold underline" onClick={() => { setWs(undo); setUndo(null); setMsg("Undone."); }}>Undo</button>}
        </div>
      )}

      <div className="border-t border-slate-100 px-5 py-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Knowledge checklist · click a topic for its questions and an example</div>
        <div className="flex flex-wrap gap-1.5">
          {CHECKLIST.map((c) => {
            const ok = cov.done.has(c.id);
            return (
              <button
                key={c.id}
                onClick={() => setOpen(open === c.id ? null : c.id)}
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : c.essential ? "border-amber-300 bg-amber-50 text-amber-800" : "border-slate-200 bg-white text-slate-500"} ${open === c.id ? "ring-2 ring-brand-300" : ""}`}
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
            <div className="pop mt-3 grid gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm md:grid-cols-2">
              <div>
                <div className="label">Answer these (goes in {where})</div>
                <ul className="list-disc pl-5 text-slate-700">{c.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
                {c.field === "knowledge" && !cov.done.has(c.id) && (
                  <button className="btn btn-ghost mt-2 py-1 text-xs" onClick={() => setWs({ ...ws, knowledge: `${ws.knowledge.trim()}\n\n## ${c.heading}\n- ` })}>
                    Add this heading to my knowledge
                  </button>
                )}
              </div>
              <div>
                <div className="label">Example answer</div>
                <p className="whitespace-pre-line rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{c.sample}</p>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
