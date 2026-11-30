"use client";

import { getMode } from "@/lib/modes";
import { projectLabel, type Project } from "@/lib/projects";

// Pick the project to view or edit. Each project keeps its own knowledge, guardrails and call mode.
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
    <div className="no-print mb-6 flex flex-wrap items-center gap-3 text-sm">
      <span className="text-[13px] font-medium text-muted">Project</span>
      <select
        className="input w-auto min-w-[16rem] max-w-[28rem] font-bold"
        value={active.id}
        disabled={props.locked}
        title={props.locked ? "Stop the call to switch project" : "Choose the project to view or edit"}
        onChange={(e) => props.onSelect(e.target.value)}
        aria-label="Project"
      >
        {sorted.map((p) => (
          <option key={p.id} value={p.id}>{projectLabel(p)}</option>
        ))}
      </select>
      <button className="btn btn-ghost" onClick={props.onNew} disabled={props.locked}>+ New project</button>
      <button className="btn btn-ghost text-bad" onClick={props.onDelete} disabled={props.locked}>Delete</button>
      <span className="text-[13px] text-muted">
        {[active.clientName, active.clientCompany].filter(Boolean).join(" · ") || "No client set yet"}
        <span className="chip ml-2 bg-[#f1f1ee] font-medium text-[#3d3d3a]">{getMode(active.mode).label}</span>
        <span className="ml-2">{props.projects.length} project{props.projects.length === 1 ? "" : "s"}</span>
      </span>
    </div>
  );
}
