"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { useCopilot } from "@/hooks/useCopilot";
import { setAccessCode } from "@/lib/client";
import { getMode, MODES } from "@/lib/modes";
import type { Project } from "@/lib/projects";
import type { AgentEvent, AgentName, Brief, LogItem, Pulse, QuickAction, Suggestion, Workspace } from "@/lib/types";
import StartScreen from "./StartScreen";

// Calls screen. Design rule: one thing to read (the answer), everything else one click away.
// Before a call it shows "Who is your next call with?"; during and after a call it shows the live view.

type Copilot = ReturnType<typeof useCopilot>;
export interface Health {
  configured: boolean;
  model: string | null;
  accessCode: boolean;
  privateModel?: boolean;
  budget: { usedPct: number; exhausted: boolean };
  store: string;
}

const STEPS: { name: AgentName; label: string; tool?: boolean }[] = [
  { name: "Listener", label: "Listener" },
  { name: "Retriever", label: "Knowledge", tool: true },
  { name: "Answer", label: "Answer" },
  { name: "FactCheck", label: "FactCheck", tool: true },
  { name: "Verifier", label: "Verifier" },
  { name: "Revise", label: "Revise" },
  { name: "Pulse", label: "Psychology" },
  { name: "Risk", label: "Risk" },
];
const CHAIN: AgentName[] = ["Listener", "Retriever", "Answer", "FactCheck", "Verifier", "Revise"];

// Document Picture-in-Picture (Chrome and Edge 116+): a small always-on-top window that can hold real HTML.
// Not in the standard DOM types yet, so the little we use is declared here.
interface PipApi {
  requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window>;
}
const getPipApi = (): PipApi | null =>
  typeof window === "undefined" ? null : (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture ?? null;

const fmtTime = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

const flat = "rounded-2xl bg-white";

function Icon({ d, size = 16, sw = 2 }: { d: string; size?: number; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const I = {
  check: "M5 12l5 5 9-10",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z",
  pop: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM12 12h7v5h-7z",
  gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  cal: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4",
  copy: "M9 9h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM5 15V5a2 2 0 0 1 2-2h10",
};

export default function LiveCall(props: {
  ws: Workspace;
  setWs: (w: Workspace) => void;
  cp: Copilot;
  health: Health | null;
  slot: HTMLElement | null;
  projects: Project[];
  activeId: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onReport: () => void;
  onViewReport: () => void;
  onNewCall: () => void;
  hasReport: boolean;
  brief: Brief | null;
  briefState: "idle" | "loading" | "error";
  briefTokens: number | null;
  onBrief: (agenda: string) => void;
  onDemo: (kind: "demo" | "replay") => void;
  onWatchDemo: () => void;
}) {
  const { ws, cp, health } = props;
  const { call } = cp;
  const [now, setNow] = useState(Date.now());
  const [settings, setSettings] = useState(false);
  const [compact, setCompact] = useState(false);
  const [sound, setSound] = useState(false);
  const [notify, setNotify] = useState(false);
  const [code, setCode] = useState("");
  const [showSteps, setShowSteps] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const latestRef = useRef<Suggestion | undefined>(undefined);
  const latest = call.suggestions[call.suggestions.length - 1];
  latestRef.current = latest;

  // Pop-out answer window. `pip` is the open window (rendered into with a portal); the ref lets the
  // keyboard handler and the unmount cleanup see the current window without re-subscribing.
  const [pip, setPip] = useState<Window | null>(null);
  const [pipOk, setPipOk] = useState(false);
  const pipRef = useRef<Window | null>(null);
  const popRef = useRef<() => void>(() => {});

  useEffect(() => {
    setPipOk(Boolean(getPipApi())); // checked after mount so server and browser render the same HTML
    return () => {
      // Leaving the live call (End call, another tab) closes the window cleanly.
      pipRef.current?.close();
      pipRef.current = null;
    };
  }, []);

  const togglePop = async () => {
    if (pipRef.current) {
      pipRef.current.close();
      return;
    }
    const api = getPipApi();
    if (!api) return;
    try {
      const w = await api.requestWindow({ width: 380, height: 240 });
      if (pipRef.current) {
        w.close(); // a second request raced the first
        return;
      }
      w.document.title = "Simple Call";
      // The new window starts empty: copy the page's stylesheets so the same classes render there.
      document.head.querySelectorAll('link[rel="stylesheet"], style').forEach((n) => w.document.head.appendChild(n.cloneNode(true)));
      w.document.body.className = "m-0 antialiased";
      w.document.body.style.background = "#1C1C1C";
      w.addEventListener("pagehide", () => {
        if (pipRef.current === w) pipRef.current = null;
        setPip((cur) => (cur === w ? null : cur));
      });
      pipRef.current = w;
      setPip(w);
    } catch {
      /* the browser refused or the user dismissed it: nothing to do */
    }
  };
  popRef.current = togglePop;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // sound cue and desktop notification on each new answer
  useEffect(() => {
    const s = latestRef.current;
    if (!s) return;
    if (sound) beep();
    if (notify && document.hidden && "Notification" in window && Notification.permission === "granted") {
      new Notification(`They asked: ${s.question.slice(0, 80)}`, { body: s.sayThis.slice(0, 200), tag: "simplecall" });
    }
  }, [latest?.id, sound, notify]);

  // keyboard: C/M speaker, A/K/R/F quick actions, Y copy, S sound, V compact, P pop out
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "c") cp.mic.setSpeaker("client");
      if (k === "m") cp.mic.setSpeaker("me");
      if (k === "v") setCompact((x) => !x);
      if (k === "s") setSound((x) => !x);
      if (k === "p" && getPipApi()) popRef.current();
      if (k === "y" && latestRef.current) navigator.clipboard?.writeText(latestRef.current.sayThis);
      const qa: Record<string, QuickAction> = { a: "answer", k: "clarify", r: "recap", f: "followup" };
      if (qa[k]) cp.quickAction(qa[k]);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [cp]);

  const toggleNotify = async () => {
    if (notify) return setNotify(false);
    if (!("Notification" in window)) return;
    const p = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    setNotify(p === "granted");
  };

  const live = cp.demo.on || cp.mic.on;
  const aiReady = Boolean(health?.configured && !health.budget.exhausted);
  const kbEmpty = !ws.knowledge.trim();
  const elapsed = call.startedAt ? (call.endedAt ?? now) - call.startedAt : 0;
  const pulse = call.pulses[call.pulses.length - 1] ?? null;
  const lastRun = [...call.runs].reverse().find((r) => r.events.Listener?.status === "ok" || r.events.Answer) ?? call.runs[call.runs.length - 1];
  const inCall = live || call.lines.length > 0;
  const first = (ws.clientName.split(",")[0] || "The client").trim().split(" ")[0];

  const endOnly = () => {
    pipRef.current?.close();
    cp.endCall();
  };

  // What the agents did for the latest answer, for the line under the quick actions.
  const evs = Object.values(lastRun?.events ?? {}).filter((e): e is AgentEvent => Boolean(e) && e!.status === "ok");
  const chainMs = CHAIN.reduce((n, a) => n + (lastRun?.events[a]?.ms ?? 0), 0);

  const status = cp.demo.on ? (call.replay ? "Recorded run playing" : "Demo call live") : cp.mic.on ? "Listening" : "Call ended";

  // ── header pieces (rendered into the page header) ──
  const headerBits = (
    <>
      {inCall && (
        <span
          className="flex min-h-[44px] items-center gap-2 rounded-full border border-line2 bg-[#fafaf9] px-4 text-sm text-ink"
          title="The project is locked during the call"
          aria-label={`Project: ${ws.projectName || "Untitled project"}, ${getMode(ws.mode).label}. Locked during the call`}
        >
          <b>{ws.projectName || "Untitled project"}</b>
          <span className="hidden text-muted sm:inline">{getMode(ws.mode).label}</span>
          <span className="text-muted"><Icon d={I.lock} size={14} /></span>
        </span>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-3">
        {inCall && (
          <span className="flex items-center gap-2 text-sm text-[#3d3d3a]">
            <span className={`h-[9px] w-[9px] rounded-full ${live ? "blink bg-brand-600" : "bg-slate-300"}`} />
            {status} <span className="tabular-nums text-muted">{fmtTime(elapsed)}</span>
          </span>
        )}
        {live && pipOk && (
          <button className={`btn btn-ghost ${pip ? "bg-[#f1f1ee]" : ""}`} onClick={togglePop} title="Pop out the answer into a small always-on-top window (P). When presenting, share only the meeting window or tab.">
            <Icon d={I.pop} /> {pip ? "Close pop out" : "Pop out"}
          </button>
        )}
        <button className={`btn btn-ghost px-3 ${settings ? "bg-[#f1f1ee]" : ""}`} onClick={() => setSettings(!settings)} title="Call settings: captions, call mode, sound and alerts" aria-label="Call settings">
          <Icon d={I.gear} size={18} />
        </button>
        {live && (
          <button className="btn btn-dark" onClick={endOnly} title="Stop the call without writing a report. The transcript stays on screen.">
            End call
          </button>
        )}
        {!live && call.lines.length > 0 && (
          <>
            <button className="btn btn-ghost" onClick={props.onNewCall}>New call</button>
            {props.hasReport ? (
              <button className="btn btn-primary" onClick={props.onViewReport}>View report</button>
            ) : (
              <button className="btn btn-primary" onClick={props.onReport}>Write the report</button>
            )}
          </>
        )}
      </div>
    </>
  );

  const notices = (
    <>
      {!aiReady && health && !live && (
        <Notice tone="amber">
          Live AI is {health.configured ? "paused: the spend cap is reached" : "not configured on this deployment"}.
          {cp.recording ? <> Use <b>Instant replay</b> to see a recorded real run.</> : null}
        </Notice>
      )}
      {call.error && (
        <Notice tone={call.error.code === "fallback" ? "sky" : "rose"} onClose={cp.clearError}>
          {call.error.message}
          {call.error.code === "access_code" && (
            <span className="ml-2 inline-flex gap-2">
              <input className="input w-36 py-1" type="password" placeholder="Access code" value={code} onChange={(e) => setCode(e.target.value)} />
              <button className="btn btn-primary py-1" onClick={() => { setAccessCode(code); cp.clearError(); }}>Save</button>
            </span>
          )}
        </Notice>
      )}
    </>
  );

  const settingsPanel = settings && (
    <Settings
      ws={ws}
      setWs={props.setWs}
      cp={cp}
      compact={compact}
      setCompact={setCompact}
      sound={sound}
      setSound={setSound}
      notify={notify}
      toggleNotify={toggleNotify}
      stats={`${call.agentCalls} agent runs · ${call.tokens.toLocaleString()} tokens${call.cachedHits ? ` · ${call.cachedHits} cached` : ""}${call.replay ? " · recorded run, 0 tokens" : ""}`}
    />
  );

  // ── before the call ──
  if (!inCall) {
    return (
      <div className="mx-auto max-w-[1040px]">
        {props.slot && createPortal(headerBits, props.slot)}
        <div className="space-y-4">
          {settingsPanel}
          {notices}
        </div>
        <StartScreen
          projects={props.projects}
          activeId={props.activeId}
          onSelect={props.onSelect}
          onNew={props.onNew}
          onStart={() => cp.mic.start()}
          onPrepare={() => props.onBrief("")}
          onDemo={props.onWatchDemo}
          onReplay={cp.recording ? () => props.onDemo("replay") : null}
          canStart={!kbEmpty && aiReady && cp.mic.supported}
          canPrepare={!kbEmpty && (aiReady || Boolean(cp.recording))}
          preparing={props.briefState === "loading"}
          startHint={!cp.mic.supported ? "Live captions need Chrome or Edge. You can still watch the demo call." : kbEmpty ? "This project has no knowledge yet. Add it on the Projects screen first." : null}
        />
        {(props.brief || props.briefState !== "idle") && (
          <div className="mt-8">
            <BriefCard brief={props.brief} state={props.briefState} onBrief={props.onBrief} disabled={kbEmpty || (!aiReady && !cp.recording)} />
          </div>
        )}
      </div>
    );
  }

  const question = call.pending?.question ?? latest?.question ?? null;

  // ── during and after the call ──
  return (
    <div className={`mx-auto space-y-5 pb-8 pt-2 ${compact ? "max-w-xl" : "max-w-[860px]"} sm:pt-6`}>
      {props.slot && createPortal(headerBits, props.slot)}
      {settingsPanel}
      {notices}

      {question && (
        <p className="text-[15px] text-muted">
          {first} asked: <span className="text-ink">{question}</span>
        </p>
      )}

      <AnswerCard s={latest} pending={call.pending} live={live} interim={cp.interim?.speaker === "client" ? cp.interim.text : null} />

      <div className={`grid items-start gap-4 ${compact ? "" : "md:grid-cols-2"}`}>
        <MoodCard pulse={pulse} history={call.pulses} />
        {!compact && <RiskCard log={call.log} />}
      </div>

      {cp.interim?.speaker === "client" && cp.interim.text && latest && (
        <p className="flex items-center gap-2.5 text-[15px] italic text-muted">
          <span className="h-[7px] w-[7px] rounded-full bg-brand-600" />
          {first}: “{cp.interim.text}”
        </p>
      )}

      {!compact && (
        <>
          {call.assist && <AssistCard a={call.assist} onClose={cp.closeAssist} />}
          <QuickActions cp={cp} />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
            {latest && evs.length > 0 && (
              <span>
                {evs.length} agents worked on this answer{chainMs > 0 ? ` in ${(chainMs / 1000).toFixed(1)} s` : ""}
              </span>
            )}
            <button className="font-medium text-brand-600 hover:underline" onClick={() => setShowSteps(!showSteps)}>{showSteps ? "Hide steps" : "Show steps"}</button>
            <button className="font-medium text-brand-600 hover:underline" onClick={() => setShowTranscript(!showTranscript)}>Transcript ({call.lines.length})</button>
            {call.suggestions.length > 1 && (
              <button className="font-medium text-brand-600 hover:underline" onClick={() => setShowEarlier(!showEarlier)}>Earlier answers ({call.suggestions.length - 1})</button>
            )}
            <span className="ml-auto">Tell the client an AI note-taker is in use</span>
          </div>

          {showSteps && <AgentSteps run={lastRun} />}
          {showTranscript && (
            <div className={`${flat} px-5 py-4`}>
              <Transcript ws={ws} cp={cp} />
            </div>
          )}
          {showEarlier && call.suggestions.length > 1 && (
            <div className={`${flat} divide-y divide-line px-5 py-2`}>
              {call.suggestions.slice(0, -1).reverse().map((s) => (
                <div key={s.id} className="py-3">
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <Verdict v={s.verdict} small />
                    <span className="truncate">{s.question}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#3d3d3a]">{s.sayThis}</p>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-muted/80">
            Keys: A answer now · K what did they mean · R recap · F what to ask · Y copy · S sound · V beside the call{pipOk ? " · P pop out" : ""}.
            {pipOk && " When presenting, share only the meeting window or tab, not your entire screen."}
          </p>
        </>
      )}

      {pip &&
        createPortal(
          <PopOutView s={latest} pending={call.pending} pulse={pulse} project={ws.projectName} copy={(t) => (pip.navigator.clipboard ?? navigator.clipboard)?.writeText(t)} />,
          pip.document.body
        )}
    </div>
  );
}

// ─────────────────────────── pop-out window ───────────────────────────

const DARK: Record<Suggestion["verdict"], string> = {
  verified: "bg-[#18432B] text-[#9BE3B5]",
  revised: "bg-[#173553] text-[#9CC4F2]",
  caution: "bg-[#4A3410] text-[#F0C27A]",
  defer: "bg-[#5A1D22] text-[#F4A7AD]",
  pending: "bg-[#2C2C2B] text-[#B4B4AF]",
};

/** Compact dark view shown in the always-on-top window: the answer, the project and the client's mood. */
function PopOutView(p: { s?: Suggestion; pending: { question: string; intent: string } | null; pulse: Pulse | null; project: string; copy: (t: string) => void }) {
  const [copied, setCopied] = useState(false);
  const { s, pending, pulse } = p;
  const v: Suggestion["verdict"] = pending ? "pending" : s?.verdict ?? "pending";
  return (
    <div className="flex h-screen flex-col gap-2.5 overflow-hidden bg-[#1C1C1C] px-5 py-[18px] text-[#F5F5F3]">
      <div className="flex items-center gap-2">
        {pending || s ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-[9px] py-[3px] text-xs font-bold ${DARK[v]} ${pending ? "blink" : ""}`}>
            {!pending && v === "verified" && <Icon d={I.check} size={12} sw={3} />}
            {verdictLabel(v)}
          </span>
        ) : (
          <span className="text-xs font-semibold text-[#B4B4AF]">Simple Call</span>
        )}
        <span className="min-w-0 flex-1 truncate text-xs text-[#B4B4AF]">{p.project}</span>
        {s && !pending && (
          <button
            className="grid h-8 w-8 place-items-center rounded-lg bg-[#2C2C2B] text-[#F5F5F3] hover:bg-[#3a3a39]"
            aria-label="Copy answer"
            title={copied ? "Copied" : "Copy answer"}
            onClick={() => {
              p.copy(s.sayThis);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
          >
            <Icon d={copied ? I.check : I.copy} size={15} />
          </button>
        )}
      </div>

      <p className="truncate text-xs text-[#B4B4AF]">{pending ? pending.question : s ? s.question : "Listening for the next question…"}</p>

      <div className="min-h-0 flex-1 overflow-auto">
        {pending ? (
          <div className="space-y-2 pt-1"><div className="blink h-3.5 w-11/12 rounded bg-[#333]" /><div className="blink h-3.5 w-7/12 rounded bg-[#333]" /></div>
        ) : s ? (
          <p className="text-lg font-medium leading-[1.35] text-white">{s.sayThis}</p>
        ) : null}
      </div>

      <p className="text-[13px] text-[#F0C27A]">
        {pulse ? (
          <>
            Mood: <span className="lowercase">{pulse.emotion}</span>.{pulse.tip ? ` ${pulse.tip}` : ""}
          </>
        ) : (
          <span className="text-[#B4B4AF]">Client mood appears after they speak.</span>
        )}
      </p>
    </div>
  );
}

// ─────────────────────────── small building blocks ───────────────────────────

function Notice({ tone, children, onClose }: { tone: "amber" | "rose" | "sky"; children: React.ReactNode; onClose?: () => void }) {
  const cls = { amber: "bg-warn-bg text-warn-dk", rose: "bg-bad-bg text-bad", sky: "bg-info-bg text-info" }[tone];
  return (
    <div className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm ${cls}`}>
      <span className="flex-1">{children}</span>
      {onClose && <button className="text-xs underline" onClick={onClose}>dismiss</button>}
    </div>
  );
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`min-h-[44px] rounded-[10px] border px-3 text-sm font-medium ${on ? "border-charcoal bg-charcoal text-white" : "border-line2 bg-white text-ink"}`}>
      {children}
    </button>
  );
}

// ─────────────────────────── settings (captions, mode, alerts) ───────────────────────────

function Settings(p: {
  ws: Workspace;
  setWs: (w: Workspace) => void;
  cp: Copilot;
  compact: boolean;
  setCompact: (b: boolean) => void;
  sound: boolean;
  setSound: (b: boolean) => void;
  notify: boolean;
  toggleNotify: () => void;
  stats: string;
}) {
  const m = p.cp.mic;
  const speech =
    m.processing === "on-device" ? "Audio stays on this laptop" : m.processing ? "Using the browser's cloud speech" :
    m.localStatus === "available" ? "On-device speech ready" : m.localStatus === "downloadable" ? "Speech pack not downloaded" :
    m.localStatus === "unsupported" ? "No on-device speech in this browser" : "Not checked yet";
  return (
    <div className="card pop grid gap-5 px-5 py-5 text-sm md:grid-cols-3">
      <div className="space-y-2">
        <div className="label">Call mode</div>
        <select className="input" value={p.ws.mode ?? "client"} onChange={(e) => p.setWs({ ...p.ws, mode: e.target.value })}>
          {MODES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
        <p className="text-xs text-muted">{getMode(p.ws.mode).purpose}</p>
      </div>
      <div className="space-y-2">
        <div className="label">Live captions</div>
        <select className="input" value={m.source} disabled={m.on} onChange={(e) => m.setSource(e.target.value as typeof m.source)}>
          <option value="call+mic">Headphones: call audio = client, mic = me</option>
          <option value="call">Speakers: call audio only</option>
          <option value="mic">Mic only, I switch speakers (C / M)</option>
        </select>
        <label className="flex items-center gap-2 text-xs font-semibold text-ink">
          <input type="checkbox" className="h-4 w-4" checked={m.strictLocal} disabled={m.on} onChange={(e) => m.setStrictLocal(e.target.checked)} /> On-device only
          <span className="font-normal text-muted">· {speech}</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {m.localStatus === "unknown" && <button className="btn btn-ghost text-xs" onClick={m.checkLocal}>Check this browser</button>}
          {m.localStatus === "downloadable" && <button className="btn btn-ghost text-xs" onClick={m.installLocal}>Download speech pack</button>}
          {m.source === "mic" && (
            <span className="flex overflow-hidden rounded-[10px] border border-line2 text-sm font-medium">
              {(["client", "me"] as const).map((s) => (
                <button key={s} onClick={() => m.setSpeaker(s)} className={`min-h-[44px] px-3 ${m.speaker === s ? "bg-charcoal text-white" : "bg-white text-ink"}`}>
                  {s === "client" ? "Client (C)" : "Me (M)"}
                </button>
              ))}
            </span>
          )}
        </div>
      </div>
      <div className="space-y-2">
        <div className="label">Alerts and view</div>
        <div className="flex flex-wrap gap-2">
          <Toggle on={p.compact} onClick={() => p.setCompact(!p.compact)}>Beside the call (V)</Toggle>
          <Toggle on={p.sound} onClick={() => p.setSound(!p.sound)}>Sound (S)</Toggle>
          <Toggle on={p.notify} onClick={p.toggleNotify}>Desktop alert</Toggle>
        </div>
        <p className="text-xs text-muted">{p.stats}</p>
        <button className="min-h-[44px] text-sm font-medium text-muted hover:underline disabled:opacity-40" onClick={p.cp.resetCall} disabled={p.cp.demo.on || p.cp.mic.on || !p.cp.call.lines.length}>
          Clear this call
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────── pre-call brief ───────────────────────────

function BriefCard(props: { brief: Brief | null; state: string; onBrief: (agenda: string) => void; disabled: boolean }) {
  const [agenda, setAgenda] = useState("");
  const { brief } = props;
  return (
    <div className="card px-6 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-base font-bold">Before the call</div>
        <input className="input min-w-[16rem] flex-1" maxLength={2000} value={agenda} onChange={(e) => setAgenda(e.target.value)} placeholder="Optional: agenda and who is joining" />
        <button className="btn btn-ghost" onClick={() => props.onBrief(agenda)} disabled={props.disabled || props.state === "loading"}>
          {props.state === "loading" ? <span className="blink">Preparing…</span> : brief ? "Refresh brief" : "Prepare me for this call"}
        </button>
      </div>
      {props.state === "error" && <p className="mt-2 text-sm text-bad">The brief could not be prepared. Try again.</p>}
      {brief && (
        <div className="mt-4 grid gap-4 text-sm md:grid-cols-[1fr_1.4fr]">
          <div className="space-y-3">
            <div className="rounded-xl bg-charcoal px-4 py-3 text-white"><div className="text-[11px] font-semibold uppercase text-brand-300">Open with</div>{brief.openingLine}</div>
            <p><span className="label inline">Mood: </span>{brief.moodForecast}</p>
            {brief.landmines.length > 0 && <p><span className="label inline">Avoid: </span>{brief.landmines.join(" · ")}</p>}
          </div>
          <div>
            <div className="label">Likely hard questions</div>
            <ul className="space-y-2">
              {brief.likelyQuestions.map((q, i) => (
                <li key={i} className="rounded-xl bg-[#f7f7f5] px-3.5 py-2.5">
                  <b>{q.q}</b> {q.defer && <span className="chip ml-1 bg-bad-bg text-bad">defer</span>}
                  <div className="text-[#3d3d3a]">{q.answer}</div>
                </li>
              ))}
            </ul>
            {brief.questionsToAsk?.length > 0 && <p className="mt-3 text-sm text-[#3d3d3a]"><b>Ask them:</b> {brief.questionsToAsk.join(" · ")}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────── answer ───────────────────────────

const VERDICT: Record<Suggestion["verdict"], [string, string]> = {
  verified: ["Safe to say", "bg-ok-bg text-ok"],
  revised: ["Corrected, safe to say", "bg-info-bg text-info"],
  caution: ["Check before saying", "bg-warn-bg text-warn-dk"],
  defer: ["Don't promise, pass it on", "bg-bad-bg text-bad"],
  pending: ["Checking…", "bg-[#f1f1ee] text-muted blink"],
};
const verdictLabel = (v: Suggestion["verdict"]) => VERDICT[v][0];

function Verdict({ v, small }: { v: Suggestion["verdict"]; small?: boolean }) {
  const [label, cls] = VERDICT[v];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-bold ${cls} ${small ? "px-2 py-0.5 text-[11px]" : "px-3 py-[5px] text-[13px]"}`}>
      {(v === "verified" || v === "revised") && <Icon d={I.check} size={small ? 11 : 14} sw={2.5} />}
      {label}
    </span>
  );
}

function AnswerCard({ s, pending, live, interim }: { s?: Suggestion; pending: { question: string; intent: string } | null; live: boolean; interim: string | null }) {
  const [details, setDetails] = useState(false);
  const [copied, setCopied] = useState(false);

  if (pending) {
    return (
      <section className="card pop px-9 py-8" aria-label="Answer to say" data-shot="answer-pending">
        <div className="mb-4"><Verdict v="pending" /></div>
        <div className="space-y-2.5"><div className="blink h-5 w-10/12 rounded bg-[#ecece9]" /><div className="blink h-5 w-7/12 rounded bg-[#ecece9]" /></div>
      </section>
    );
  }
  if (!s) {
    return (
      <section className="card px-9 py-12 text-center" aria-label="Answer to say">
        {interim ? (
          <p className="text-lg italic text-muted">“{interim}”</p>
        ) : (
          <p className="text-base text-muted">{live ? "Listening for the next question…" : "No answer was needed on this call."}</p>
        )}
      </section>
    );
  }
  const c = s.check;
  return (
    <section key={s.id} data-shot="answer" className="card pop px-6 py-7 sm:px-9 sm:py-8" aria-label="Answer to say">
      <div className="mb-[18px] flex flex-wrap items-center gap-2.5">
        <Verdict v={s.verdict} />
        {c && <span className="text-[13px] text-muted">{c.total === 0 ? "No hard facts to check" : `${c.grounded} of ${c.total} facts checked`}</span>}
      </div>
      <p className="text-2xl font-medium leading-[1.35] tracking-[-0.01em] text-[#141414] sm:text-[30px]">{s.sayThis}</p>
      {s.verdict === "defer" && <p className="mt-3 text-sm text-bad">Don&apos;t commit on the call: pass it to the owner named above.</p>}
      <div className="mt-[22px] flex flex-wrap items-center gap-2">
        <button className="btn btn-ghost" onClick={() => { navigator.clipboard.writeText(s.sayThis); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? "Copied" : "Copy"}</button>
        <button className="btn btn-ghost" onClick={() => setDetails(!details)} aria-expanded={details}>{details ? "Hide details" : "Why this answer"}</button>
        {c && c.calendar.length > 0 && (
          <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] text-info">
            <Icon d={I.cal} size={15} />
            {c.calendar.map((x) => `${x.date}: ${x.issue}`).join("; ")}
          </span>
        )}
      </div>
      {details && (
        <div className="mt-4 space-y-2 border-t border-line pt-4 text-[15px] text-[#3d3d3a]">
          {s.keyPoints.length > 0 && <ul className="list-disc pl-5">{s.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>}
          {s.followUp && <p><b>Ask back:</b> {s.followUp}</p>}
          {s.issues.length > 0 && <p className="text-warn-dk"><b>Verifier:</b> {s.issues.join(" · ")}</p>}
          {s.original && <p className="text-muted line-through">{s.original}</p>}
          <p className="text-xs text-muted">Confidence {Math.round(s.confidence * 100)}%{s.sources.length ? ` · Sources: ${s.sources.slice(0, 3).join(", ")}` : ""}</p>
        </div>
      )}
    </section>
  );
}

// ─────────────────────────── mood and risks ───────────────────────────

const moodColor = (s: number) => (s <= -0.4 ? "#8e1720" : s < -0.1 ? "#a15c07" : s < 0.2 ? "#5f5f5b" : "#146c3a");

function MoodCard({ pulse, history }: { pulse: Pulse | null; history: Pulse[] }) {
  if (!pulse) return <section className={`${flat} px-[22px] py-[18px] text-sm text-muted`} aria-label="Client mood">Client mood appears after they speak.</section>;
  const pts = history.map((p) => p.score);
  const W = 96, H = 28;
  const path = pts.map((v, i) => `${i ? "L" : "M"}${pts.length === 1 ? W / 2 : 2 + (i / (pts.length - 1)) * (W - 4)},${H / 2 - (v * H) / 2.4}`).join(" ");
  return (
    <section key={pulse.lineId} className={`${flat} pop px-[22px] py-[18px]`} aria-label="Client mood">
      <div className="flex items-center gap-2.5">
        <span className="text-[13px] text-muted">Mood</span>
        <span className="text-base font-bold capitalize" style={{ color: moodColor(pulse.score) }}>{pulse.emotion}</span>
        <span className="text-xs text-muted">trust {pulse.trust}</span>
        {pts.length > 1 && (
          <svg viewBox={`0 0 ${W} ${H}`} className="ml-auto h-7 w-24" role="img" aria-label="Mood over the call">
            <path d={path} fill="none" stroke="#0E7490" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      {pulse.tip && <p className="mt-2 text-[15px] text-[#3d3d3a]">{pulse.tip}</p>}
    </section>
  );
}

const TYPE: Record<LogItem["type"], string> = { risk: "bg-bad-bg text-bad", issue: "bg-warn-bg text-warn-dk", action: "bg-ok-bg text-ok", commitment: "bg-info-bg text-info" };

function RiskCard({ log }: { log: LogItem[] }) {
  const [open, setOpen] = useState(false);
  const count = (t: LogItem["type"]) => log.filter((l) => l.type === t).length;
  return (
    <section className={`${flat} px-[22px] py-[18px]`} aria-label="Logged so far">
      <button className="flex w-full items-center text-left" onClick={() => setOpen(!open)} disabled={!log.length} aria-expanded={open}>
        <span className="text-[13px] text-muted">Logged so far</span>
        {log.length > 0 && <span className="ml-auto text-muted">{open ? "▾" : "▸"}</span>}
      </button>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {log.length === 0 && <span className="text-sm text-muted">Nothing yet</span>}
        {(["risk", "issue", "action", "commitment"] as const).map((t) => count(t) > 0 && <span key={t} className={`rounded-full px-2.5 py-1 text-[13px] font-medium ${TYPE[t]}`}>{count(t)} {t}{count(t) > 1 ? "s" : ""}</span>)}
      </div>
      {open && (
        <ul className="mt-3 max-h-60 space-y-1.5 overflow-auto text-sm">
          {[...log].reverse().map((i) => (
            <li key={i.id}><span className={`chip mr-1.5 ${TYPE[i.type]}`}>{i.type}</span>{i.title}{i.owner && <span className="text-xs text-muted"> · {i.owner}</span>}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─────────────────────────── quick actions ───────────────────────────

const QA: { a: QuickAction; label: string; key: string }[] = [
  { a: "answer", label: "Answer now", key: "A" },
  { a: "clarify", label: "What did they mean?", key: "K" },
  { a: "recap", label: "Recap", key: "R" },
  { a: "followup", label: "What to ask", key: "F" },
];

function QuickActions({ cp }: { cp: Copilot }) {
  const disabled = !cp.call.lines.length || cp.call.replay || (cp.call.assist?.busy ?? false);
  return (
    <nav className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" aria-label="Quick actions">
      {QA.map((q) => (
        <button key={q.a} className="min-h-12 rounded-xl border border-line2 bg-white px-2 text-sm text-ink transition hover:bg-[#f7f7f5] disabled:cursor-not-allowed disabled:opacity-40" disabled={disabled} onClick={() => cp.quickAction(q.a)}>
          {q.label} <span className="text-xs text-muted">{q.key}</span>
        </button>
      ))}
    </nav>
  );
}

function AssistCard({ a, onClose }: { a: NonNullable<Copilot["call"]["assist"]>; onClose: () => void }) {
  const title = { answer: "Answer", clarify: "What did they mean?", recap: "Recap: last 5 minutes", followup: "What to ask them" }[a.action];
  return (
    <div className={`${flat} pop px-6 py-4`}>
      <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
        <button className="normal-case text-muted hover:text-ink" onClick={onClose}>close</button>
      </div>
      <div className="whitespace-pre-line text-base text-ink">{a.busy ? <span className="blink text-muted">Thinking…</span> : a.text}</div>
    </div>
  );
}

// ─────────────────────────── agent steps (how the answer was made) ───────────────────────────

function AgentSteps({ run }: { run?: { events: Partial<Record<AgentName, AgentEvent>> } }) {
  const [sel, setSel] = useState<AgentName | null>(null);
  const ev = sel ? run?.events[sel] : undefined;
  return (
    <div className={`${flat} px-5 py-3`} data-shot="steps">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="mr-1 font-semibold text-muted">Agent steps</span>
        {STEPS.map((p) => {
          const st = run?.events[p.name]?.status;
          const dot = st === "ok" ? (p.tool ? "bg-sky-500" : "bg-emerald-500") : st === "running" ? "blink bg-brand-500" : st === "error" ? "bg-rose-500" : "bg-slate-200";
          return (
            <button key={p.name} onClick={() => setSel(sel === p.name ? null : p.name)} className={`flex min-h-8 items-center gap-1.5 rounded-full px-2.5 hover:bg-[#f1f1ee] ${sel === p.name ? "bg-[#f1f1ee] ring-1 ring-line2" : ""} ${st === "skipped" || !st ? "text-muted" : "text-ink"}`} title={run?.events[p.name]?.note}>
              <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
              {p.label}
            </button>
          );
        })}
        <span className="ml-auto text-[11px] text-muted">click a step to see what it decided</span>
      </div>
      {sel && (
        <div className="pop mt-2 rounded-xl bg-[#1c1c1c] text-slate-100">
          <div className="flex items-center justify-between border-b border-[#333] px-3 py-1.5 text-xs">
            <span className="font-semibold">Agent X-ray: {sel}{ev?.ms != null && <span className="ml-2 font-normal text-slate-400">{(ev.ms / 1000).toFixed(1)}s{ev.tokens != null ? ` · ${ev.tokens} tokens` : ""}{ev.cached ? " · cached" : ""}</span>}</span>
            <button className="text-slate-400 hover:text-white" onClick={() => setSel(null)}>close</button>
          </div>
          <pre className="max-h-56 overflow-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-emerald-200">
            {ev?.detail !== undefined ? JSON.stringify(ev.detail, null, 2) : ev?.note ?? "This step has not run for the latest line yet."}
          </pre>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────── transcript ───────────────────────────

function Transcript({ ws, cp }: { ws: Workspace; cp: Copilot }) {
  const { call, interim } = cp;
  const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [who, setWho] = useState<"client" | "me">("client");
  const first = (ws.clientName.split(",")[0] || "Client").split(" ")[0];
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [call.lines.length, interim?.text]);
  const submit = (direct: boolean) => {
    if (!text.trim()) return;
    cp.addLine(direct ? "client" : who, text, direct);
    setText("");
  };
  return (
    <div>
      <div ref={box} className="max-h-80 space-y-1.5 overflow-auto text-[15px]">
        {call.lines.length === 0 && <p className="text-muted">Nothing said yet.</p>}
        {call.lines.map((l) => (
          <p key={l.id}><b className={l.speaker === "client" ? "text-brand-700" : "text-muted"}>{l.speaker === "client" ? first : "You"}:</b> {l.text}</p>
        ))}
        {interim && <p className="italic text-muted"><b>{interim.speaker === "client" ? first : "You"}:</b> {interim.text}</p>}
      </div>
      <div className="mt-3 flex gap-2">
        <select className="input w-28 px-2" value={who} onChange={(e) => setWho(e.target.value as "client" | "me")}>
          <option value="client">{first}</option>
          <option value="me">You</option>
        </select>
        <input className="input" placeholder="Type what was said, Enter to add" maxLength={1200} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit(false)} />
        <button className="btn btn-ghost whitespace-nowrap" disabled={!text.trim()} onClick={() => submit(true)}>Ask</button>
      </div>
    </div>
  );
}

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.26);
  } catch {}
}
