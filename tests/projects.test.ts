import { strict as assert } from "node:assert";
import { test } from "node:test";
import { DEMO_WORKSPACE, EMPTY_WORKSPACE } from "../lib/demo";
import { activeProject, addProject, EXAMPLE_ID, initStore, removeProject, setActive, switchToExample, updateActive } from "../lib/projects";

test("a first visit starts with the example project", () => {
  const s = initStore(null, null);
  assert.equal(s.list.length, 1);
  assert.equal(activeProject(s).id, EXAMPLE_ID);
  assert.equal(activeProject(s).projectName, DEMO_WORKSPACE.projectName);
});

test("a single workspace from an older version becomes the user's first project, with the example kept", () => {
  const s = initStore(null, { ...EMPTY_WORKSPACE, projectName: "Atlas CRM", knowledge: "## Current status\n- fine" });
  assert.equal(s.list.length, 2);
  assert.equal(activeProject(s).projectName, "Atlas CRM");
  assert.ok(s.list.some((p) => p.id === EXAMPLE_ID));
});

test("projects can be added without a limit, each keeps its own call mode, and edits stay in the active one", () => {
  let s = initStore(null, null);
  for (let i = 0; i < 30; i++) s = addProject(s, { ...EMPTY_WORKSPACE, projectName: `P${i}`, mode: i % 2 ? "presales" : "client" });
  assert.equal(s.list.length, 31);
  assert.equal(activeProject(s).projectName, "P29");
  s = updateActive(s, { ...activeProject(s), knowledge: "## Milestones\n- x" });
  assert.equal(activeProject(s).knowledge, "## Milestones\n- x");
  s = setActive(s, s.list[1].id);
  assert.equal(activeProject(s).projectName, "P0");
  assert.equal(activeProject(s).mode, "client");
  assert.equal(s.list.find((p) => p.projectName === "P1")!.mode, "presales");
  assert.equal(s.list.find((p) => p.projectName === "P29")!.knowledge, "## Milestones\n- x");
});

test("deleting projects never leaves the user with none, and the example can always come back", () => {
  let s = initStore(null, null);
  s = removeProject(s, EXAMPLE_ID);
  assert.equal(s.list.length, 1);
  assert.equal(activeProject(s).projectName, "");
  s = switchToExample(s);
  assert.equal(activeProject(s).id, EXAMPLE_ID);
  assert.equal(activeProject(s).knowledge, DEMO_WORKSPACE.knowledge);
});

test("a saved store is restored, and a broken one falls back safely", () => {
  const s = addProject(initStore(null, null), { ...EMPTY_WORKSPACE, projectName: "Saved" });
  const back = initStore(JSON.parse(JSON.stringify(s)), null);
  assert.equal(activeProject(back).projectName, "Saved");
  assert.equal(activeProject(initStore({ list: [{ nope: 1 }] }, null)).id, EXAMPLE_ID);
});
