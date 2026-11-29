// Several projects per user, each with its own knowledge, profile, guardrails and call mode.
// Pure functions so they can be unit-tested; the page stores the result in the browser (localStorage).
import { DEMO_WORKSPACE, EMPTY_WORKSPACE } from "./demo";
import { getMode } from "./modes";
import type { Workspace } from "./types";

export interface Project extends Workspace {
  id: string;
}

export interface ProjectStore {
  active: string;
  list: Project[];
}

/** The fictional example project used by the demo call and Instant replay. */
export const EXAMPLE_ID = "example";

let seq = 0;
export const newId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const isExample = (w: Workspace) => w.projectName === DEMO_WORKSPACE.projectName && w.knowledge === DEMO_WORKSPACE.knowledge;

/** First load: keep an existing single workspace from older versions, otherwise start with the example project. */
export function initStore(saved: unknown, legacy: Workspace | null): ProjectStore {
  const s = saved as ProjectStore | null;
  if (s && Array.isArray(s.list) && s.list.length && s.list.every((p) => p && typeof p.id === "string" && typeof p.knowledge === "string")) {
    const list = s.list.map((p) => ({ ...EMPTY_WORKSPACE, ...p }));
    return { list, active: list.some((p) => p.id === s.active) ? s.active : list[0].id };
  }
  if (legacy && typeof legacy.knowledge === "string" && !isExample({ ...DEMO_WORKSPACE, ...legacy })) {
    const mine: Project = { ...EMPTY_WORKSPACE, ...legacy, id: newId() };
    return { active: mine.id, list: [mine, { ...DEMO_WORKSPACE, id: EXAMPLE_ID }] };
  }
  return { active: EXAMPLE_ID, list: [{ ...DEMO_WORKSPACE, id: EXAMPLE_ID }] };
}

export function activeProject(s: ProjectStore): Project {
  return s.list.find((p) => p.id === s.active) ?? s.list[0];
}

export function updateActive(s: ProjectStore, w: Workspace): ProjectStore {
  return { ...s, list: s.list.map((p) => (p.id === s.active ? { ...w, id: p.id } : p)) };
}

export function setActive(s: ProjectStore, id: string): ProjectStore {
  return s.list.some((p) => p.id === id) ? { ...s, active: id } : s;
}

/** Add a project (blank unless a workspace is given) and make it active. No limit on the number of projects. */
export function addProject(s: ProjectStore, w: Workspace = EMPTY_WORKSPACE): ProjectStore {
  const p: Project = { ...EMPTY_WORKSPACE, ...w, id: newId() };
  return { active: p.id, list: [...s.list, p] };
}

/** Switch to the example project, adding it back if it was deleted, and restore its original content. */
export function switchToExample(s: ProjectStore): ProjectStore {
  const list = s.list.some((p) => p.id === EXAMPLE_ID)
    ? s.list.map((p) => (p.id === EXAMPLE_ID ? { ...DEMO_WORKSPACE, id: EXAMPLE_ID } : p))
    : [...s.list, { ...DEMO_WORKSPACE, id: EXAMPLE_ID }];
  return { active: EXAMPLE_ID, list };
}

/** Delete a project. The last project is never left empty-handed: a blank one takes its place. */
export function removeProject(s: ProjectStore, id: string): ProjectStore {
  const list = s.list.filter((p) => p.id !== id);
  if (!list.length) {
    const blank: Project = { ...EMPTY_WORKSPACE, id: newId() };
    return { active: blank.id, list: [blank] };
  }
  return { list, active: s.active === id ? list[0].id : s.active };
}

export function projectLabel(p: Workspace): string {
  const name = p.projectName.trim() || "Untitled project";
  return `${name} · ${getMode(p.mode).label}`;
}
