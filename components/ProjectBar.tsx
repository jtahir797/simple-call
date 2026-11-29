"use client";

import { getMode } from "@/lib/modes";
import { projectLabel, type Project } from "@/lib/projects";

// Pick the project for this call. Each project keeps its own knowledge, guardrails and call mode.
export default function ProjectBar(props: {
  projects: Project[];
  active: Project;
  locked: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: () => void;
}) {
  const { active } = props;
  const sorted = [...props.projects].sort((a, b) => (a.projectName || "~").localeCompare(b.projectName || "~"));
  return (
    <div className="no-print mb-4 flex flex-wrap items-center gap-2 text-sm">
      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Project</span>
      <select
        className="input w-auto min-w-[16rem] max-w-[28rem] py-1.5 font-semibold"
        value={active.id}
        disabled={props.locked}
        title={props.locked ? "Stop the call to switch project" : "Choose the project for this call"}
        onChange={(e) => props.onSelect(e.target.value)}
        aria-label="Project"
      >
        {sorted.map((p) => (
          <option key={p.id} value={p.id}>{projectLabel(p)}</option>
        ))}
      </select>
      <button className="btn btn-ghost py-1.5 text-xs" onClick={props.onNew} disabled={props.locked}>+ New project</button>
      <button className="btn btn-ghost py-1.5 text-xs text-rose-600" onClick={props.onDelete} disabled={props.locked}>Delete</button>
      <span className="text-xs text-slate-500">
        {[active.clientName, active.clientCompany].filter(Boolean).join(" · ") || "No client set yet"}
        <span className="chip ml-2 bg-slate-100 text-slate-600">{getMode(active.mode).label}</span>
        <span className="ml-2 text-slate-400">{props.projects.length} project{props.projects.length === 1 ? "" : "s"}</span>
      </span>
    </div>
  );
}
