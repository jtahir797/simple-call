"use client";

import { CHECKLIST, coverage } from "@/lib/checklist";
import { getMode } from "@/lib/modes";
import type { Project } from "@/lib/projects";

// The first screen of Calls: pick the project, then start. Answers come only from the picked project.

function readiness(p: Project) {
  const cov = coverage(p);
  const missing = CHECKLIST.filter((c) => c.essential && !cov.done.has(c.id)).length;
  const essentials = CHECKLIST.filter((c) => c.essential).length;
  return { ready: cov.essentialsDone, missing, pct: Math.round(((essentials - missing) / essentials) * 100) };
}

export default function StartScreen(props: {
  projects: Project[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onStart: () => void;
  onPrepare: () => void;
  onDemo: () => void;
  onReplay: (() => void) | null;
  canStart: boolean;
  canPrepare: boolean;
  preparing: boolean;
  startHint: string | null;
}) {
  const sorted = [...props.projects].sort((a, b) => (a.projectName || "~").localeCompare(b.projectName || "~"));
  return (
    <div className="space-y-7 pt-6 sm:pt-12">
      <div>
        <h1 className="text-[32px] font-bold leading-tight tracking-[-0.02em] sm:text-[40px]">Who is your next call with?</h1>
        <p className="mt-2.5 text-[17px] text-muted">Pick the project. Answers come only from its knowledge.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label="Project">
        {sorted.map((p) => {
          const r = readiness(p);
          const on = p.id === props.activeId;
          return (
            <button
              key={p.id}
              role="radio"
              aria-checked={on}
              onClick={() => props.onSelect(p.id)}
              className={`flex flex-col gap-2.5 rounded-2xl border-2 bg-white p-[22px] text-left text-ink transition hover:shadow-md ${on ? "border-brand-600" : "border-line"}`}
            >
              <span className="flex items-center gap-2">
                <span className="text-[18px] font-bold">{p.projectName || "Untitled project"}</span>
                {on && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B91F2A" strokeWidth="2.5" className="ml-auto" aria-hidden="true">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
              </span>
              <span className="text-sm text-muted">{[p.clientName, p.clientCompany].filter(Boolean).join(" · ") || "No client set yet"}</span>
              <span className="self-start rounded-full bg-[#f1f1ee] px-2.5 py-[3px] text-xs text-[#3d3d3a]">{getMode(p.mode).label}</span>
              {r.ready ? (
                <span className="flex items-center gap-2 text-[13px] text-ok">
                  <span className="h-1 flex-1 rounded bg-[#1e8e4e]" />
                  Ready
                </span>
              ) : (
                <span className="flex items-center gap-2 text-[13px] text-warn-dk">
                  <span className="flex h-1 flex-1 rounded bg-line">
                    <span className="rounded bg-[#d98b1e]" style={{ width: `${Math.max(r.pct, 8)}%` }} />
                  </span>
                  Add {r.missing} essential{r.missing === 1 ? "" : "s"}
                </span>
              )}
            </button>
          );
        })}
        <button
          onClick={props.onNew}
          className="flex min-h-[150px] items-center gap-3 rounded-2xl border-2 border-dashed border-[#d6d6d2] bg-transparent p-[22px] text-left text-[#3d3d3a] transition hover:bg-white"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span>
            <span className="block text-base font-bold">New project</span>
            <span className="text-[13px] text-muted">Ready in about 3 minutes</span>
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          className="inline-flex min-h-[56px] items-center gap-2.5 rounded-[14px] bg-brand-600 px-8 text-[17px] font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          onClick={props.onStart}
          disabled={!props.canStart}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
          Start the call
        </button>
        <button
          className="min-h-[56px] rounded-[14px] border border-line2 bg-white px-6 text-base font-medium text-ink transition hover:bg-[#f7f7f5] disabled:cursor-not-allowed disabled:opacity-40"
          onClick={props.onPrepare}
          disabled={!props.canPrepare || props.preparing}
        >
          {props.preparing ? <span className="blink">Preparing…</span> : "Prepare me first"}
        </button>
        <span className="ml-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
          <button className="font-medium text-brand-600 hover:text-brand-700 hover:underline" onClick={props.onDemo}>
            or watch a 90-second demo call
          </button>
          {props.onReplay && (
            <button className="text-sm text-muted hover:underline" onClick={props.onReplay} title="A recorded real run on the example project. No AI cost.">
              Instant replay
            </button>
          )}
        </span>
      </div>
      <p className="text-sm text-muted">{props.startHint ?? "Join the meeting in Chrome or Edge, then share the meeting tab with audio. No bot joins, nothing is recorded."}</p>
    </div>
  );
}
