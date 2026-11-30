"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Markdown from "./Markdown";
import { download, fullReport } from "@/lib/client";
import type { AgentEvent, AgentName, ReportSections } from "@/lib/types";
import type { CallState } from "@/hooks/useCopilot";

const SECTIONS: { key: keyof ReportSections; tab: string; title: string; agent: AgentName }[] = [
  { key: "minutes", tab: "Minutes", title: "Meeting minutes", agent: "Scribe" },
  { key: "psychology", tab: "Client mood", title: "Client sentiment and psychology", agent: "Psychologist" },
  { key: "raid", tab: "Risks and actions", title: "Risks, issues and commitments", agent: "RiskOfficer" },
  { key: "email", tab: "Recap email", title: "Follow-up email", agent: "FollowUp" },
];

const tone = {
  ok: "text-ok",
  warn: "text-warn",
  bad: "text-bad",
  muted: "text-ink",
};

export default function Report(props: {
  call: CallState;
  slot: HTMLElement | null;
  projectName: string;
  clientName: string;
  clientCompany: string;
  clientFirst: string;
  report: ReportSections | null;
  setReport: (r: ReportSections) => void;
  events: Partial<Record<AgentName, AgentEvent>>;
  generating: boolean;
  error: string | null;
  published: boolean;
  onGenerate: () => void;
  onPublish: () => void;
}) {
  const { call, report, events, generating } = props;
  const [tab, setTab] = useState<keyof ReportSections>("minutes");
  const [editing, setEditing] = useState<Partial<Record<keyof ReportSections, boolean>>>({});
  const [copied, setCopied] = useState(false);
  const [more, setMore] = useState(false);

  const dur = call.startedAt ? Math.round(((call.endedAt ?? Date.now()) - call.startedAt) / 1000) : 0;
  const mins = Math.max(1, Math.round(dur / 60));
  const total = call.suggestions.length;
  const safe = call.suggestions.filter((s) => s.verdict === "verified").length;
  const firstPulse = call.pulses[0];
  const lastPulse = call.pulses[call.pulses.length - 1];
  const delta = firstPulse && lastPulse ? lastPulse.score - firstPulse.score : null;
  const mood = delta == null ? null : delta > 0.15 ? "Calmer" : delta < -0.15 ? "Tenser" : "Steady";
  const rag = report?.raid.match(/Project RAG after this call:\*\*\s*([A-Za-z]+)/)?.[1]?.toLowerCase();
  const ragLabel = rag === "green" ? "Green" : rag === "amber" ? "Amber" : rag === "red" ? "Red" : null;

  const summary = report?.minutes.match(/### Summary\n([\s\S]*?)(?:\n###|\n\n|$)/)?.[1]?.trim() ?? "";
  const firstSentence = summary.split(/(?<=[.!?])\s/)[0]?.trim();
  const headline = report ? firstSentence || "Your report is ready to check." : generating ? "Your report is being written." : "Your report is not ready yet.";

  const text = report ? fullReport(report) : "";
  const fname = `${(props.projectName || "call").replace(/\W+/g, "-")}-${new Date(call.startedAt ?? Date.now()).toISOString().slice(0, 10)}.md`;

  const openEmail = () => {
    if (!report) return;
    const subj = report.email.match(/\*\*Subject:\*\*\s*(.*)/)?.[1] ?? "Follow-up";
    const body = report.email.replace(/^##.*\n/, "").replace(/\*\*Subject:\*\*.*\n/, "").trim();
    window.location.href = `mailto:?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  };
  // Approve saves the report to History (once), then opens the recap email for you to send.
  const approve = () => {
    if (!props.published) props.onPublish();
    openEmail();
  };

  if (!call.lines.length) {
    return <div className="card mx-auto max-w-[1040px] px-6 py-16 text-center text-sm text-muted">No call yet. Start a call or watch the demo, then come back here for the report.</div>;
  }

  const bits = (
    <>
      <span className="hidden text-sm text-muted lg:inline">
        {[props.projectName, props.clientFirst ? `Call with ${props.clientFirst}` : "", `${mins} min`].filter(Boolean).join(" · ")}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2.5">
        <button className="btn btn-ghost" disabled={!report} onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
          {copied ? "Copied" : "Copy all"}
        </button>
        <div className="relative">
          <button className="btn btn-ghost px-3" onClick={() => setMore(!more)} aria-expanded={more} aria-label="More" title="More">More ⋯</button>
          {more && (
            <div className="pop absolute right-0 top-12 z-20 w-48 overflow-hidden rounded-xl border border-line bg-white py-1 text-sm shadow-xl" onClick={() => setMore(false)}>
              <button className="block min-h-[44px] w-full px-4 text-left hover:bg-[#f7f7f5] disabled:opacity-40" disabled={!report} onClick={() => download(fname, text)}>Download .md</button>
              <button className="block min-h-[44px] w-full px-4 text-left hover:bg-[#f7f7f5] disabled:opacity-40" disabled={!report} onClick={() => window.print()}>Print or save PDF</button>
              <button className="block min-h-[44px] w-full px-4 text-left hover:bg-[#f7f7f5] disabled:opacity-40" disabled={generating} onClick={props.onGenerate}>{report ? "Regenerate" : "Generate"}</button>
            </div>
          )}
        </div>
        <button className="btn btn-primary" disabled={!report || generating} onClick={approve}>
          {props.published ? "Open recap email" : "Approve and send recap"}
        </button>
      </div>
    </>
  );

  const cur = SECTIONS.find((s) => s.key === tab)!;
  const val = report?.[tab] ?? "";
  const isEdit = Boolean(editing[tab]);
  const ev = events[cur.agent];

  const stat = (value: string, label: string, color: keyof typeof tone = "muted") => (
    <div className="rounded-[14px] bg-white px-[18px] py-4">
      <div className={`text-[26px] font-bold ${tone[color]}`}>{value}</div>
      <div className="text-[13px] text-muted">{label}</div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1040px] space-y-6 pt-2 sm:pt-8">
      {props.slot && createPortal(bits, props.slot)}

      <div className="no-print space-y-6">
        <div>
          <p className="text-sm font-medium text-ok">{generating ? "4 agents are writing your report..." : "Written by 4 agents while you hung up"}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {SECTIONS.map((s) => {
              const e = events[s.agent];
              const dot = e?.status === "running" ? "blink bg-brand-500" : e?.status === "ok" ? "bg-emerald-500" : e?.status === "error" ? "bg-rose-500" : "bg-slate-200";
              return (
                <span key={s.agent} className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-muted" title={e?.note}>
                  <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                  {s.agent === "RiskOfficer" ? "Risk Officer" : s.agent === "FollowUp" ? "Follow-up" : s.agent}
                  {e?.ms != null && <span className="font-mono text-[10px]">{(e.ms / 1000).toFixed(1)}s</span>}
                </span>
              );
            })}
          </div>
          <h1 className="mt-3 text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[34px]">{headline}</h1>
        </div>

        {props.error && <div className="rounded-xl bg-bad-bg px-4 py-2.5 text-sm text-bad">{props.error}</div>}

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stat(String(total), "questions answered")}
          {stat(total ? `${safe} of ${total}` : "-", "safe to say first time")}
          {stat(mood ?? "-", firstPulse ? `${firstPulse.emotion.toLowerCase()} at the start` : "client mood", mood === "Calmer" ? "ok" : mood === "Tenser" ? "bad" : "muted")}
          {stat(ragLabel ?? "-", "project status (RAG)", ragLabel === "Green" ? "ok" : ragLabel === "Amber" ? "warn" : ragLabel === "Red" ? "bad" : "muted")}
        </div>

        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-1 border-b border-line px-3.5 py-2.5" role="tablist" aria-label="Report sections">
            {SECTIONS.map((s) => {
              const e = events[s.agent];
              return (
                <button
                  key={s.key}
                  role="tab"
                  aria-selected={tab === s.key}
                  onClick={() => setTab(s.key)}
                  className={`min-h-[44px] rounded-lg px-3.5 text-sm ${tab === s.key ? "bg-[#f1f1ee] font-bold text-ink" : "text-muted hover:bg-[#f7f7f5]"}`}
                >
                  {s.tab}
                  {e?.status === "running" && <span className="blink ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-brand-500" />}
                </button>
              );
            })}
            {val && (
              <button className="ml-auto min-h-[44px] px-3.5 text-sm text-brand-600 hover:underline" onClick={() => setEditing({ ...editing, [tab]: !isEdit })}>
                {isEdit ? "Done" : "Edit"}
              </button>
            )}
          </div>
          <div className="px-5 py-6 sm:px-8" role="tabpanel">
            {!val ? (
              <div className="py-12 text-center text-sm text-muted">
                {ev?.status === "running" ? <span className="blink">{cur.title} is being written…</span> : ev?.status === "error" ? "This agent failed. Use More, then Regenerate." : generating ? <span className="blink">Waiting for the agent…</span> : "Not generated yet."}
              </div>
            ) : isEdit ? (
              <textarea className="input h-[420px] font-mono text-xs leading-relaxed" value={val} onChange={(e) => props.setReport({ ...(report as ReportSections), [tab]: e.target.value })} />
            ) : (
              <Markdown text={val} />
            )}
          </div>
        </section>

        <p className="text-sm text-muted">
          Nothing is sent until you approve. Saved to History in this browser.
          {report && !props.published && " This is a draft: review and edit, then approve."}
        </p>
      </div>

      {/* Printing writes all four sections, not just the open tab. */}
      {report && (
        <div className="print-only">
          {SECTIONS.map((s) => (
            <div key={s.key} className="mb-6">
              <Markdown text={report[s.key]} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
