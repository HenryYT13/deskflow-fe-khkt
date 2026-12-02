import { useEffect, useState } from "react";
import { CustomFormulasAndTeachersPanel, DragDropUploadBanner, SpotifyV24ExtrasPanel } from "../components/V24WorkspacePanels";
import {
  Activity,
  BarChart3,
  Bell,
  Bookmark,
  CheckCircle2,
  CloudRain,
  Copy,
  Disc3,
  Download,
  Edit3,
  History,
  Lock,
  Mic,
  Monitor,
  Music2,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  StickyNote,
  Timer,
  Trash2,
  Unlink,
  Upload,
  Volume2,
} from "lucide-react";
import { DEFAULT_API_URL, DeskFlowClient, StoredConfig } from "../lib/api";

const MORSE_MAP: Record<string, string> = {
  A: ".-",
  B: "-...",
  C: "-.-.",
  D: "-..",
  E: ".",
  F: "..-.",
  G: "--.",
  H: "....",
  I: "..",
  J: ".---",
  K: "-.-",
  L: ".-..",
  M: "--",
  N: "-.",
  O: "---",
  P: ".--.",
  Q: "--.-",
  R: ".-.",
  S: "...",
  T: "-",
  U: "..-",
  V: "...-",
  W: ".--",
  X: "-..-",
  Y: "-.--",
  Z: "--..",
  "0": "-----",
  "1": ".----",
  "2": "..---",
  "3": "...--",
  "4": "....-",
  "5": ".....",
  "6": "-....",
  "7": "--...",
  "8": "---..",
  "9": "----.",
};

function toMorsePattern(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^[.\-\s/]+$/.test(trimmed)) return trimmed;
  return trimmed
    .toUpperCase()
    .split(/\s+/)
    .map((word) =>
      word
        .split("")
        .map((ch) => MORSE_MAP[ch] || "")
        .filter(Boolean)
        .join(" ")
    )
    .filter(Boolean)
    .join(" / ");
}

export function TimetablePage({
  isVi,
  timetable,
  client,
  onToast,
}: {
  isVi: boolean;
  timetable: any;
  client: DeskFlowClient;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [tkbOverride, setTkbOverride] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [live, setLive] = useState<any>(null);
  const [formulas, setFormulas] = useState<any[]>([]);
  const [elements, setElements] = useState<any[]>([]);
  const [refTab, setRefTab] = useState<"none" | "formulas" | "periodic">("none");
  const activeTkb = tkbOverride || timetable;

  useEffect(() => {
    client.getTimetableStats().then((r) => {
      if (r.ok && r.data) {
        if (r.data.stats) setStats(r.data.stats);
        if (r.data.live) setLive(r.data.live);
      }
    });
    client.getFormulas().then((r) => {
      if (r.ok && r.data) {
        setFormulas(r.data.formulas || []);
        setElements(r.data.elements || []);
      }
    });
  }, []);

  const days = [
    { key: "today", title: isVi ? "Hôm nay" : "Today", data: activeTkb?.today },
    { key: "tomorrow", title: isVi ? "Ngày mai" : "Tomorrow", data: activeTkb?.tomorrow },
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            {isVi ? "Thời khóa biểu (TKB)" : "Class Timetable"}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {isVi
              ? `Tuần học: ${activeTkb?.week_number || "N/A"}`
              : `Current Week: ${activeTkb?.week_number || "N/A"}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#27272A] bg-[#111114] px-3.5 py-2 text-xs text-zinc-200 transition hover:border-zinc-500 active:scale-95">
            <Upload className="h-3.5 w-3.5" />
            {isVi ? "Import Excel (.xlsx) (#16)" : "Upload Excel (.xlsx)"}
            <input
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                const r = await client.uploadTimetableExcel(file);
                if (r.ok && r.data) {
                  if (r.data.data) setTkbOverride(r.data.data);
                  if (r.data.stats) setStats(r.data.stats);
                  onToast(isVi ? `Đã nhập TKB từ ${file.name}!` : `Imported ${file.name}!`);
                } else {
                  onToast(r.error || "Import failed", true);
                }
              }}
            />
          </label>
          <button
            onClick={async () => {
              const r = await client.clearCustomTimetable();
              if (r.ok && r.data?.data) setTkbOverride(r.data.data);
              const s = await client.getTimetableStats();
              if (s.ok && s.data?.stats) setStats(s.data.stats);
              onToast(isVi ? "Đã quay lại TKB PocketBase mặc định." : "Reverted to PocketBase TKB.");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#0B0B0E] px-3 py-2 text-xs text-zinc-400 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" /> {isVi ? "Dùng mặc định" : "Reset"}
          </button>
          <button
            onClick={async () => {
              const r = await client.switchDisplayView("tkb");
              onToast(r.ok ? "ESP32 → TKB" : r.error || "Error", !r.ok);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 active:scale-95"
          >
            <Monitor className="h-3.5 w-3.5" />
            {isVi ? "Hiện lên ESP32" : "Show on ESP32"}
          </button>
          <button
            onClick={async () => {
              const r = await client.closeTkbDisplay();
              onToast(r.ok ? (isVi ? "Đã đóng TKB ESP32" : "Closed TKB") : r.error || "Error", !r.ok);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#111114] px-3.5 py-2 text-xs text-zinc-300 transition hover:text-white active:scale-95"
          >
            {isVi ? "Đóng TKB" : "Close TKB"}
          </button>
        </div>
      </div>

      {/* #1 Live Period & Dismissal Countdown Banner */}
      {live && (
        <div className="df-card-enter rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Timer className="h-4 w-4 text-emerald-400" />
              <span>{live.label}</span>
              {live.current_subject && (
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs text-emerald-300">
                  {live.current_subject} • còn {live.minutes_left}p
                </span>
              )}
            </div>
            <div className="text-xs text-zinc-300">
              {live.next_subject ? `${isVi ? "Tiếp theo" : "Next"}: ${live.next_subject} (${live.next_time})` : isVi ? "Chưa tới ca học hoặc đã tan học" : "Outside class hours"}
            </div>
          </div>
          {live.dismissal_time && (
            <div className="rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-1.5 font-mono text-xs text-zinc-200">
              {isVi ? "Giờ ra về:" : "Dismissal:"} <strong className="text-white">{live.dismissal_time}</strong>
              {live.minutes_to_dismissal > 0 && ` (còn ${live.minutes_to_dismissal}p)`}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {days.map((d, idx) => (
          <div
            key={d.key}
            className={`df-card-enter df-card-hover ${
              idx === 0 ? "df-stagger-1" : "df-stagger-2"
            } rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3`}
          >
            <div className="flex items-center justify-between border-b border-[#1D1D22] pb-3">
              <span className="text-sm font-semibold text-white">
                {d.title} • {d.data?.display_day || d.data?.day || "--"}
              </span>
              <span className="rounded border border-[#27272A] bg-[#0B0B0E] px-2.5 py-0.5 text-xs text-zinc-300">
                {isVi ? "Đồng phục:" : "Uniform:"} {d.data?.dp_sang || "Tự do"}
              </span>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-zinc-500">
                {isVi ? "Buổi sáng" : "Morning"}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(d.data?.morning || []).length > 0 ? (
                  d.data.morning.map((subj: string, i: number) => (
                    <span
                      key={i}
                      className="rounded-md border border-[#222226] bg-[#09090B] px-2.5 py-1 text-xs text-zinc-200"
                    >
                      {subj}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-zinc-500">{isVi ? "Nghỉ sáng" : "Free"}</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-zinc-500">
                {isVi ? "Buổi chiều" : "Afternoon"}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {d.data?.has_afternoon && (d.data?.afternoon || []).length > 0 ? (
                  d.data.afternoon.map((subj: string, i: number) => (
                    <span
                      key={i}
                      className="rounded-md border border-[#222226] bg-[#09090B] px-2.5 py-1 text-xs text-zinc-200"
                    >
                      {subj}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-zinc-500">
                    {isVi ? "Không có tiết chiều" : "None"}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* #17 Weekly Per-Subject Hours Chart & #11 Quick Formulas / Periodic Table */}
      {stats && (
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <BarChart3 className="h-4 w-4 text-zinc-400" />
              {isVi ? "Thống kê số tiết & giờ học theo môn trong tuần (#17)" : "Weekly Subject Hours Breakdown"}
            </div>
            <span className="font-mono text-xs text-zinc-400">
              {stats.total_periods} {isVi ? "tiết" : "periods"} • {stats.total_hours}h
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(stats.subjects || []).map((s: any) => (
              <div key={s.subject} className="rounded-lg border border-[#1E1E24] bg-[#09090B] p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white truncate">{s.subject}</span>
                  <span className="font-mono text-zinc-400">{s.periods}T ({s.hours}h)</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#18181B]">
                  <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, (s.pct || 0) * 3)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-white">
            {isVi ? "Sổ tay Công thức Nhanh & Bảng Tuần Hoàn (#11)" : "Quick Formulas & Periodic Table"}
          </div>
          <div className="flex gap-2">
            {(["formulas", "periodic"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setRefTab(refTab === t ? "none" : t)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  refTab === t ? "border-white bg-white text-black" : "border-[#27272A] bg-[#0B0B0E] text-zinc-300"
                }`}
              >
                {t === "formulas" ? (isVi ? "Công thức Toán/Lý/Hóa" : "Formulas") : (isVi ? "Bảng tuần hoàn (20 nguyên tố)" : "Periodic Table")}
              </button>
            ))}
            <button
              onClick={() => client.switchDisplayView("formulas").then((r) => onToast(r.ok ? "ESP32 → Công thức" : r.error || "Err", !r.ok))}
              className="rounded-lg border border-[#27272A] bg-[#0B0B0E] px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
            >
              {isVi ? "Hiện trên ESP32" : "Send to ESP32"}
            </button>
          </div>
        </div>
        {refTab === "formulas" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {formulas.map((f) => (
              <div key={f.id} className="rounded-lg border border-[#1E1E24] bg-[#09090B] p-3">
                <div className="text-[11px] font-semibold text-zinc-400">{f.subject} • {f.title}</div>
                <div className="mt-1 font-mono text-xs text-white">{f.formula}</div>
              </div>
            ))}
          </div>
        )}
        {refTab === "periodic" && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {elements.map((el) => (
              <div key={el.z} className="rounded-lg border border-[#1E1E24] bg-[#09090B] p-2.5 text-xs">
                <div className="flex justify-between text-[10px] text-zinc-500"><span>Z={el.z}</span><span>M={el.mass}</span></div>
                <div className="mt-0.5 text-base font-bold text-white">{el.sym}</div>
                <div className="text-[11px] text-zinc-300">{el.name} ({el.val})</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <DragDropUploadBanner client={client} onUploaded={(m) => onToast(m)} />
      <CustomFormulasAndTeachersPanel client={client} />
    </div>
  );
}

export function FocusPage({
  isVi,
  client,
  focusState,
  onRefresh,
  onToast,
}: {
  isVi: boolean;
  client: DeskFlowClient;
  focusState: any;
  onRefresh: () => void;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [mins, setMins] = useState(25);
  const [reason, setReason] = useState("Deep Work");
  const [challenge, setChallenge] = useState<{ id: string; question: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [testUrl, setTestUrl] = useState("https://facebook.com");
  const [verdict, setVerdict] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [tickSec, setTickSec] = useState<number>(0);

  const active = Boolean(focusState?.focus_active || focusState?.enabled);

  useEffect(() => {
    setTickSec(Number(focusState?.remaining_seconds || 0));
  }, [focusState?.remaining_seconds, active]);

  useEffect(() => {
    if (!active || tickSec <= 0) return;
    const t = window.setInterval(() => {
      setTickSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [active, tickSec > 0]);

  useEffect(() => {
    client.getFocusHistory().then((r) => {
      if (r.ok && r.data) {
        setHistory(r.data.sessions || r.data.history || []);
      }
    });
  }, [active]);

  const remMin = Math.floor(tickSec / 60);
  const remSec = tickSec % 60;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {isVi ? "Chế độ tập trung & Chặn web" : "Focus Mode & Blocker"}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          {isVi
            ? "Hẹn giờ Pomodoro đồng bộ đa thiết bị, kiểm tra phân loại URL và giải toán mở khóa."
            : "Cross-device Focus lock timer, AI URL blocker classifier, and math unlock challenge."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter df-stagger-1 df-card-hover rounded-xl border border-[#222226] bg-[#111114] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              {active && (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
              )}
              <Timer className="h-4 w-4" />
              {active ? (isVi ? "ĐANG TẬP TRUNG" : "FOCUS ACTIVE") : "IDLE"}
            </span>
            <span className="font-mono text-3xl font-bold tracking-tight text-white">
              {active
                ? `${String(remMin).padStart(2, "0")}:${String(remSec).padStart(2, "0")}`
                : `${String(mins).padStart(2, "0")}:00`}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[15, 25, 45, 60, 90].map((m) => (
              <button
                key={m}
                onClick={() => setMins(m)}
                className={`rounded-md border px-2.5 py-1 font-mono text-xs transition ${
                  mins === m
                    ? "border-white bg-white text-black font-semibold"
                    : "border-[#222226] bg-[#09090B] text-zinc-400 hover:text-white"
                }`}
              >
                {m}m
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              min={1}
              max={180}
              value={mins}
              onChange={(e) => setMins(Number(e.target.value))}
              className="rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-sm text-white"
            />
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isVi ? "Mục tiêu phiên học..." : "Session reason..."}
              className="rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            onClick={async () => {
              const r = await client.enableFocus(mins, reason);
              onToast(
                r.ok ? (isVi ? "Đã bật Focus Mode!" : "Focus started!") : r.error || "Error",
                !r.ok
              );
              onRefresh();
            }}
            className="w-full rounded-lg bg-white py-2.5 text-xs font-semibold text-black transition hover:bg-zinc-200 active:scale-[0.99]"
          >
            {isVi ? "Bắt đầu phiên tập trung" : "Start Focus Session"}
          </button>
        </div>

        <div className="df-card-enter df-stagger-2 df-card-hover rounded-xl border border-[#222226] bg-[#111114] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Lock className="h-4 w-4" />
            {isVi ? "Mở khóa Focus (Giải toán)" : "Unlock Challenge"}
          </div>
          {!challenge ? (
            <div className="space-y-3">
              <p className="text-xs text-zinc-400">
                {isVi
                  ? "Khi đang khóa Focus, giải câu hỏi toán từ server để kết thúc phiên sớm."
                  : "Solve a server-generated math challenge to unlock Focus Mode early."}
              </p>
              <button
                onClick={async () => {
                  const r = await client.createFocusChallenge();
                  if (r.ok && r.data?.challenge_id) {
                    setChallenge({ id: r.data.challenge_id, question: r.data.question });
                  } else {
                    onToast(r.error || (isVi ? "Không có phiên Focus đang bật" : "No active focus session"), true);
                  }
                }}
                className="rounded-lg border border-[#27272A] bg-[#0B0B0E] px-4 py-2 text-xs font-medium text-white transition hover:border-zinc-500 hover:bg-zinc-800 active:scale-95"
              >
                {isVi ? "Lấy câu hỏi toán mở khóa" : "Request Unlock Challenge"}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-[#222226] bg-[#09090B] p-3 font-mono text-lg font-bold text-white">
                {challenge.question}
              </div>
              <div className="flex gap-2">
                <input
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      client.verifyFocusChallenge(challenge.id, answer).then((r) => {
                        if (r.ok && r.data?.unlocked !== false) {
                          setChallenge(null);
                          setAnswer("");
                          onToast(isVi ? "Đã mở khóa Focus Mode!" : "Focus unlocked!");
                          onRefresh();
                        } else {
                          onToast(r.error || (isVi ? "Sai đáp án" : "Wrong answer"), true);
                        }
                      });
                    }
                  }}
                  placeholder={isVi ? "Nhập đáp án số..." : "Numeric answer..."}
                  className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-sm text-white"
                />
                <button
                  onClick={async () => {
                    const r = await client.verifyFocusChallenge(challenge.id, answer);
                    if (r.ok && r.data?.unlocked !== false) {
                      setChallenge(null);
                      setAnswer("");
                      onToast(isVi ? "Đã mở khóa Focus Mode!" : "Focus unlocked!");
                      onRefresh();
                    } else {
                      onToast(r.error || (isVi ? "Sai đáp án" : "Wrong answer"), true);
                    }
                  }}
                  className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition active:scale-95"
                >
                  {isVi ? "Xác nhận" : "Verify"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* URL Classifier & Session History */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter df-stagger-3 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldAlert className="h-4 w-4 text-zinc-400" />
            {isVi ? "Kiểm tra URL Blocker AI" : "AI URL Classifier Tester"}
          </div>
          <div className="flex gap-2">
            <input
              value={testUrl}
              onChange={(e) => setTestUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
            />
            <button
              onClick={async () => {
                const r = await client.classifyUrl(testUrl, isVi ? "vi" : "en");
                if (r.ok) setVerdict(r.data);
                else onToast(r.error || "Classify error", true);
              }}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 active:scale-95"
            >
              {isVi ? "Kiểm tra" : "Check"}
            </button>
          </div>
          {verdict && (
            <div className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#09090B] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                {verdict.allowed === false || verdict.action === "block" ? (
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                )}
                <span className="font-medium text-white">
                  {verdict.allowed === false || verdict.action === "block"
                    ? isVi
                      ? "BỊ CHẶN"
                      : "BLOCKED"
                    : isVi
                    ? "CHO PHÉP"
                    : "ALLOWED"}
                </span>
              </div>
              <span className="text-zinc-400">
                {verdict.category || verdict.reason || "OK"}
              </span>
            </div>
          )}
        </div>

        <div className="df-card-enter df-stagger-4 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <History className="h-4 w-4 text-zinc-400" />
            {isVi ? "Lịch sử phiên Focus gần đây" : "Recent Focus History"}
          </div>
          <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
            {history.length === 0 ? (
              <div className="text-xs text-zinc-500">
                {isVi ? "Chưa có lịch sử phiên tập trung." : "No focus history yet."}
              </div>
            ) : (
              history.slice(0, 6).map((h: any, idx: number) => (
                <div
                  key={h.session_id || idx}
                  className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#09090B] px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-medium text-zinc-200">{h.reason || h.session_type || "Focus"}</div>
                    <div className="font-mono text-[11px] text-zinc-500">
                      {(h.started_at || h.created_at || "").slice(0, 16).replace("T", " ")}
                    </div>
                  </div>
                  <span className="rounded bg-[#18181D] px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                    {h.duration_minutes ? `${h.duration_minutes}m` : h.status || "done"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SpotifyPage({
  isVi,
  client,
  spotify,
  onRefresh,
  onToast,
}: {
  isVi: boolean;
  client: DeskFlowClient;
  spotify: any;
  onRefresh: () => void;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [vol, setVol] = useState<number>(spotify?.volume ?? 50);
  const [stats, setStats] = useState<any>(null);
  const [queue, setQueue] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [bpmSync, setBpmSync] = useState(false);

  useEffect(() => {
    if (typeof spotify?.volume === "number") setVol(spotify.volume);
  }, [spotify?.volume]);

  useEffect(() => {
    client.getSpotifyStats().then((r) => {
      if (r.ok && r.data) setStats(r.data?.data || r.data);
    });
    client.getSpotifyQueue().then((r) => {
      if (r.ok && r.data?.queue) setQueue(r.data.queue);
    });
    client.getSpotifyDevices().then((r) => {
      if (r.ok && r.data?.devices) setDevices(r.data.devices);
    });
  }, [spotify?.track]);

  const exportNowPlayingPng = () => {
    const c = document.createElement("canvas");
    c.width = 720;
    c.height = 360;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#09090B";
    ctx.fillRect(0, 0, 720, 360);
    ctx.strokeStyle = "#27272A";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 684, 324);
    ctx.fillStyle = spotify?.ambient_color || "#10B981";
    ctx.fillRect(42, 46, 8, 268);
    ctx.fillStyle = "#A1A1AA";
    ctx.font = "600 18px monospace";
    ctx.fillText("DESKFLOW // NOW PLAYING", 72, 82);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(String(spotify?.track || "DeskFlow Music").slice(0, 28), 72, 152);
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "22px sans-serif";
    ctx.fillText(String(spotify?.artist || "Spotify").slice(0, 40), 72, 194);
    ctx.fillStyle = "#71717A";
    ctx.font = "16px monospace";
    ctx.fillText(String(spotify?.lyric_curr || "").slice(0, 56), 72, 248);
    ctx.fillText(`${new Date().toLocaleDateString()} • DeskFlow KHKT`, 72, 298);
    const link = document.createElement("a");
    link.download = `deskflow-${(spotify?.track || "track").replace(/[^a-z0-9]/gi, "_")}.png`;
    link.href = c.toDataURL("image/png");
    link.click();
    onToast(isVi ? "Đã xuất thẻ Now Playing (.PNG)!" : "Exported Now Playing PNG!");
  };

  const playing = Boolean(spotify?.is_playing);
  const lyrics: string[] = spotify?.lyrics_window || [];
  const progressPct =
    spotify?.duration_ms > 0
      ? Math.min(100, Math.round(((spotify.progress_ms || 0) / spotify.duration_ms) * 100))
      : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-white">Spotify & Synced Lyrics</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={exportNowPlayingPng}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#111114] px-3 py-1.5 text-xs text-zinc-200 hover:border-zinc-500"
          >
            <Download className="h-3.5 w-3.5" /> {isVi ? "Xuất Card PNG (#137)" : "Export Card"}
          </button>
          <button
            onClick={() => client.switchDisplayView("vinyl").then((r) => onToast(r.ok ? "ESP32 → Vinyl" : r.error || "Err", !r.ok))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#111114] px-3 py-1.5 text-xs text-zinc-200 hover:border-zinc-500"
          >
            <Disc3 className="h-3.5 w-3.5" /> {isVi ? "Đĩa than ESP32" : "ESP32 Vinyl"}
          </button>
          {playing && (
            <div className="flex items-end gap-1 rounded-full border border-[#222226] bg-[#111114] px-3 py-1.5">
              <span className="h-3 w-1 rounded-full bg-emerald-400 df-eq-bar" />
              <span className="h-4 w-1 rounded-full bg-emerald-400 df-eq-bar" style={{ animationDelay: "180ms" }} />
              <span className="h-2.5 w-1 rounded-full bg-emerald-400 df-eq-bar" style={{ animationDelay: "340ms" }} />
              <span className="h-3.5 w-1 rounded-full bg-emerald-400 df-eq-bar" style={{ animationDelay: "520ms" }} />
              <span className="ml-1.5 text-[11px] font-medium text-emerald-400">Playing</span>
            </div>
          )}
        </div>
      </div>

      <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {spotify?.cover_url ? (
              <img
                src={spotify.cover_url}
                alt="Album cover"
                className="h-14 w-14 rounded-xl border border-[#27272A] object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#27272A] bg-[#09090B]">
                <Disc3 className={`h-7 w-7 text-white ${playing ? "df-spin-slow" : ""}`} />
              </div>
            )}
            <div>
              <div className="text-lg font-semibold text-white">
                {spotify?.track || (isVi ? "Chưa phát nhạc" : "Nothing playing")}
              </div>
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span>{spotify?.artist || "Spotify Desktop"}</span>
                {spotify?.ambient_color && (
                  <button
                    onClick={async () => {
                      await client.setAmbientSync(true);
                      await client.setLampColor(spotify.ambient_color);
                      onToast(`Ambient LED → ${spotify.ambient_color}`);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-[#0B0B0E] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 hover:text-white"
                    title={isVi ? "Đặt màu bìa lên LED" : "Apply cover color to LED"}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: spotify.ambient_color }} />
                    {spotify.ambient_color}
                  </button>
                )}
                {spotify?.bpm && (
                  <button
                    onClick={async () => {
                      const next = !bpmSync;
                      setBpmSync(next);
                      await client.setLampBpmSync(next);
                      onToast(next ? `BPM LED Pulse ON (${spotify.bpm} BPM)` : "BPM Sync OFF");
                    }}
                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] transition ${
                      bpmSync
                        ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
                        : "border-[#27272A] bg-[#0B0B0E] text-zinc-300 hover:text-white"
                    }`}
                  >
                    <Activity className="h-2.5 w-2.5" />
                    {Math.round(spotify.bpm)} BPM
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => client.spotifyPlayback("prev").then(onRefresh)}
              className="rounded-lg border border-[#27272A] bg-[#0B0B0E] p-2.5 text-white transition hover:bg-zinc-800 active:scale-95"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              onClick={() => client.spotifyPlayback(playing ? "pause" : "play").then(onRefresh)}
              className="rounded-lg bg-white p-3 text-black transition hover:bg-zinc-200 active:scale-95"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <button
              onClick={() => client.spotifyPlayback("next").then(onRefresh)}
              className="rounded-lg border border-[#27272A] bg-[#0B0B0E] p-2.5 text-white transition hover:bg-zinc-800 active:scale-95"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Track Progress */}
        <div className="space-y-1.5">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1D1D22]">
            <div
              className="h-full rounded-full bg-white transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center gap-3 pt-1">
            <Volume2 className="h-4 w-4 text-zinc-400" />
            <input
              type="range"
              min={0}
              max={100}
              value={vol}
              onChange={(e) => setVol(Number(e.target.value))}
              onMouseUp={() => client.setSpotifyVolume(vol).then(() => onToast(`Volume ${vol}%`))}
              onTouchEnd={() => client.setSpotifyVolume(vol).then(() => onToast(`Volume ${vol}%`))}
              className="flex-1 accent-white"
            />
            <span className="font-mono text-xs text-white">{vol}%</span>
          </div>
        </div>

        <div className="rounded-lg border border-[#1E1E24] bg-[#09090B] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
            <span>Synced Lyrics • Karaoke (#135)</span>
            <span className="font-mono text-[11px] text-emerald-400">{progressPct}%</span>
          </div>
          {lyrics.length > 0 ? (
            lyrics.map((line, i) => {
              const isAct = i === (spotify?.active_lyric_index ?? 2);
              return (
                <div
                  key={i}
                  className={`relative overflow-hidden rounded px-2 py-1 text-sm transition-all duration-300 ${
                    isAct ? "bg-white/10 font-semibold text-white" : "text-zinc-500"
                  }`}
                >
                  {isAct && (
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 bg-emerald-400/15 transition-all duration-500"
                      style={{ width: `${(progressPct * 3) % 100 || 55}%` }}
                    />
                  )}
                  <span className="relative">{line}</span>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-zinc-300">{spotify?.lyric_curr || "—"}</div>
          )}
        </div>
      </div>

      {/* #132 Spotify Queue + #140 Playback Device Switcher */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="text-sm font-semibold text-white">
            {isVi ? "Danh sách chờ phát tiếp (#132)" : "Upcoming Queue (#132)"}
          </div>
          <div className="max-h-56 space-y-1.5 overflow-y-auto">
            {queue.length === 0 ? (
              <div className="text-xs text-zinc-500">{isVi ? "Hàng chờ trống hoặc Spotify chưa phát." : "Queue empty."}</div>
            ) : (
              queue.slice(0, 8).map((q: any, i: number) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#09090B] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-white">{q.name}</div>
                    <div className="truncate text-[11px] text-zinc-400">{q.artist}</div>
                  </div>
                  <span className="ml-2 font-mono text-[10px] text-zinc-500">#{i + 1}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">{isVi ? "Thiết bị Spotify Connect (#140)" : "Playback Devices (#140)"}</span>
            <button
              onClick={() => client.getSpotifyDevices().then((r) => r.ok && r.data?.devices && setDevices(r.data.devices))}
              className="rounded border border-[#27272A] px-2 py-1 text-[11px] text-zinc-300 hover:text-white"
            >
              Refresh
            </button>
          </div>
          <div className="space-y-1.5">
            {devices.length === 0 ? (
              <div className="text-xs text-zinc-500">{isVi ? "Không có thiết bị Spotify đang mở." : "No active Spotify devices."}</div>
            ) : (
              devices.map((d: any) => (
                <button
                  key={d.id}
                  onClick={async () => {
                    const r = await client.transferSpotifyDevice(d.id);
                    onToast(r.ok ? `Spotify → ${d.name}` : r.error || "Err", !r.ok);
                    client.getSpotifyDevices().then((dr) => dr.ok && dr.data?.devices && setDevices(dr.data.devices));
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                    d.is_active ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200" : "border-[#1E1E24] bg-[#09090B] text-zinc-300 hover:border-zinc-500"
                  }`}
                >
                  <span className="truncate font-medium">{d.name} ({d.type})</span>
                  <span className="font-mono text-[10px]">{d.is_active ? "ACTIVE" : "Switch"}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* #58 & #138 Spotify Wrapped Mini */}
      {stats && (
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <BarChart3 className="h-4 w-4 text-zinc-400" />
              {isVi ? "Spotify Wrapped Mini (#58 & #138)" : "Spotify Wrapped Mini"}
            </div>
            <div className="flex flex-wrap gap-3 font-mono text-xs text-zinc-300">
              <span>{stats.total_plays || 0} plays</span>
              <span>• {stats.estimated_hours ?? 0}h ({stats.estimated_minutes || 0}p)</span>
              <span>• {stats.unique_tracks || 0} tracks</span>
              <span>• Peak: {stats.peak_hour || "N/A"}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Top 10 Tracks</div>
              {(stats.top_tracks || []).slice(0, 10).map((t: any, i: number) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#09090B] px-3 py-1.5 text-xs">
                  <span className="truncate text-zinc-200">{i + 1}. {t.track || t.name} — {t.artist}</span>
                  <span className="ml-2 font-mono text-zinc-400">{t.plays ?? t.count}x</span>
                </div>
              ))}
              {(!stats.top_tracks || stats.top_tracks.length === 0) && (
                <div className="text-xs text-zinc-500">{isVi ? "Hãy nghe nhạc để hệ thống ghi nhận thống kê." : "Play tracks to gather stats."}</div>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Top 5 Artists</div>
              {(stats.top_artists || []).slice(0, 5).map((a: any, i: number) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#09090B] px-3 py-1.5 text-xs">
                  <span className="truncate text-zinc-200">{i + 1}. {a.artist || a.name}</span>
                  <span className="ml-2 font-mono text-zinc-400">{a.plays ?? a.count}x</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <SpotifyV24ExtrasPanel
        client={client}
        track={spotify?.track}
        artist={spotify?.artist}
        lyric={spotify?.current_lyric}
        coverUrl={spotify?.cover_url}
        isPlaying={spotify?.is_playing}
        audioFeatures={spotify?.audio_features}
      />
    </div>
  );
}

export function NotesCountdownsPage({
  isVi,
  client,
  notes,
  countdowns,
  onRefresh,
  onToast,
}: {
  isVi: boolean;
  client: DeskFlowClient;
  notes: any[];
  countdowns: any[];
  onRefresh: () => void;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [noteTxt, setNoteTxt] = useState("");
  const [noteColor, setNoteColor] = useState("#38BDF8");
  const [cdTitle, setCdTitle] = useState("");
  const [cdDate, setCdDate] = useState("");
  const [topic, setTopic] = useState("học tập và kiên trì");
  const [generatedQuote, setGeneratedQuote] = useState<string>("");

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-white">
        {isVi ? "Ghi chú, Đếm ngược & Groq AI" : "Notes, Countdowns & Groq AI"}
      </h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter df-stagger-1 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold text-white">
              <StickyNote className="h-4 w-4" /> Sticky Notes
            </span>
            <button
              onClick={async () => {
                const r = await client.unpinNote();
                onToast(r.ok ? (isVi ? "Đã bỏ ghim ghi chú" : "Note unpinned") : r.error || "Err", !r.ok);
                onRefresh();
              }}
              className="rounded border border-[#27272A] px-2 py-0.5 text-[11px] text-zinc-400 hover:text-white"
            >
              {isVi ? "Bỏ ghim ESP32" : "Unpin"}
            </button>
            <a
              href={client.getNotesExportUrl()}
              target="_blank"
              rel="noreferrer"
              className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-300 hover:bg-cyan-500/20"
            >
              Export .md (#215)
            </a>
          </div>
          <div className="text-[11px] text-zinc-500">Hỗ trợ công thức LaTeX ($E=mc^2$, $\Delta = b^2 - 4ac$) (#188)</div>
          <div className="flex gap-2">
            <input
              value={noteTxt}
              onChange={(e) => setNoteTxt(e.target.value)}
              placeholder={isVi ? "Nội dung ghi chú..." : "Note content..."}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            />
            <input
              type="color"
              value={noteColor}
              onChange={(e) => setNoteColor(e.target.value)}
              className="h-8 w-9 cursor-pointer rounded border border-[#222226] bg-[#09090B]"
            />
            <button
              onClick={async () => {
                if (!noteTxt.trim()) return;
                await client.createNote(noteTxt, noteColor);
                setNoteTxt("");
                onRefresh();
              }}
              className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black transition active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {notes.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3 py-2 text-xs transition hover:border-zinc-700"
              >
                <span className="text-zinc-200">{n.content || n.text}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => client.pinNote(n.id).then(onRefresh)}
                    className={`rounded px-2 py-0.5 transition ${
                      n.is_pinned ? "bg-white text-black font-semibold" : "bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    Pin
                  </button>
                  <button
                    onClick={() => client.deleteNote(n.id).then(onRefresh)}
                    className="text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="df-card-enter df-stagger-2 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">Countdowns</div>
          <div className="flex gap-2">
            <input
              value={cdTitle}
              onChange={(e) => setCdTitle(e.target.value)}
              placeholder={isVi ? "Tên kỳ thi..." : "Exam title..."}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            />
            <input
              type="date"
              value={cdDate}
              onChange={(e) => setCdDate(e.target.value)}
              className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white"
            />
            <button
              onClick={async () => {
                if (!cdTitle.trim() || !cdDate.trim()) return;
                await client.createCountdown(cdTitle, cdDate);
                setCdTitle("");
                setCdDate("");
                onRefresh();
              }}
              className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black transition active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            {countdowns.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3 py-2 text-xs transition hover:border-zinc-700"
              >
                <span className="text-zinc-200">
                  {c.title} • <span className="font-mono text-white">{c.days_left}d</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => client.pinCountdown(c.id).then(onRefresh)}
                    className={`rounded px-2 py-0.5 transition ${
                      c.is_pinned ? "bg-white text-black font-semibold" : "bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    Pin
                  </button>
                  <button
                    onClick={() => client.deleteCountdown(c.id).then(onRefresh)}
                    className="text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="df-card-enter df-stagger-3 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Sparkles className="h-4 w-4 text-white" />
          <span className="text-sm font-semibold text-white">Groq AI Quote</span>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
          />
          <button
            onClick={async () => {
              const r = await client.generateQuote(topic, true);
              if (r.ok && r.data?.quote) setGeneratedQuote(r.data.quote);
              onToast(
                r.ok ? `Quote: ${r.data?.quote || "OK"}` : r.error || "Error",
                !r.ok
              );
              onRefresh();
            }}
            className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 active:scale-95"
          >
            {isVi ? "Sinh & Ghim ESP32" : "Generate & Pin"}
          </button>
        </div>
        {generatedQuote && (
          <div className="rounded-lg border border-[#1E1E24] bg-[#09090B] px-4 py-3 text-sm italic text-zinc-200">
            “{generatedQuote}”
          </div>
        )}
      </div>
    </div>
  );
}

const PIANO_KEYS: Array<{ note: string; freq: number; sharp?: boolean; keyHint: string }> = [
  { note: "C4", freq: 262, keyHint: "A" },
  { note: "C#4", freq: 277, sharp: true, keyHint: "W" },
  { note: "D4", freq: 294, keyHint: "S" },
  { note: "D#4", freq: 311, sharp: true, keyHint: "E" },
  { note: "E4", freq: 330, keyHint: "D" },
  { note: "F4", freq: 349, keyHint: "F" },
  { note: "F#4", freq: 370, sharp: true, keyHint: "T" },
  { note: "G4", freq: 392, keyHint: "G" },
  { note: "G#4", freq: 415, sharp: true, keyHint: "Y" },
  { note: "A4", freq: 440, keyHint: "H" },
  { note: "A#4", freq: 466, sharp: true, keyHint: "U" },
  { note: "B4", freq: 494, keyHint: "J" },
  { note: "C5", freq: 523, keyHint: "K" },
  { note: "C#5", freq: 554, sharp: true, keyHint: "O" },
  { note: "D5", freq: 587, keyHint: "L" },
  { note: "E5", freq: 659, keyHint: ";" },
];

function playBrowserTone(freq: number, ms = 180) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000);
    window.setTimeout(() => void ctx.close(), ms + 80);
  } catch {
    // ignore Web Audio errors
  }
}

export function AlarmsPage({
  isVi,
  client,
  alarms,
  onRefresh,
  onToast,
}: {
  isVi: boolean;
  client: DeskFlowClient;
  alarms: any[];
  onRefresh: () => void;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [timeStr, setTimeStr] = useState("06:00");
  const [label, setLabel] = useState("Báo thức sáng");
  const [morseText, setMorseText] = useState("SOS");
  const [morseUnitMs, setMorseUnitMs] = useState(80);
  const [morseFreq, setMorseFreq] = useState(2400);
  const [presets, setPresets] = useState<any[]>([]);
  const [savedMelodies, setSavedMelodies] = useState<any[]>([]);
  const [activeAlarm, setActiveAlarm] = useState<any>(null);
  const [alarmAns, setAlarmAns] = useState("");
  const [midiInspect, setMidiInspect] = useState<{ filename: string; base64: string; tracks: any[] } | null>(null);
  const [selectedTracks, setSelectedTracks] = useState<number[]>([]);
  const [pianoName, setPianoName] = useState("My Tune");
  const [pianoNotes, setPianoNotes] = useState<number[][]>([]);
  const [recordingPiano, setRecordingPiano] = useState(false);
  const [briefingText, setBriefingText] = useState("");
  const [presetSearch, setPresetSearch] = useState("");
  const [wakeupCaptchaInput, setWakeupCaptchaInput] = useState("");

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      const tag = (ev.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const ch = ev.key.toUpperCase();
      const match = PIANO_KEYS.find((k) => k.keyHint === ch);
      if (!match) return;
      playBrowserTone(match.freq, 220);
      if (recordingPiano) {
        setPianoNotes((prev) => [...prev, [match.freq, 220]]);
      } else {
        void client.playMelodyNotes(match.note, [[match.freq, 180]]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [recordingPiano, client]);

  useEffect(() => {
    client.getMelodyPresets().then((r) => {
      if (r.ok && r.data?.presets) setPresets(r.data.presets);
    });
    client.getMelodyLibrary().then((r) => {
      if (r.ok && r.data?.items) setSavedMelodies(r.data.items);
    });
    client.getActiveAlarm().then((r) => {
      if (r.ok && r.data) setActiveAlarm(r.data);
    });
  }, []);

  const convertedMorse = toMorsePattern(morseText);

  const handleMidiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin);

    const ins = await client.inspectMidiFile(file);
    e.target.value = "";
    if (ins.ok && Array.isArray(ins.data?.tracks) && ins.data.tracks.length > 1) {
      const lead = Number(ins.data.suggested_lead ?? ins.data.tracks[0].index);
      setMidiInspect({ filename: file.name, base64: b64, tracks: ins.data.tracks });
      setSelectedTracks([lead]);
      onToast(isVi ? `Phát hiện ${ins.data.tracks.length} track MIDI — hãy chọn track!` : `Detected ${ins.data.tracks.length} tracks!`);
      return;
    }

    const r = await client.playCustomMidi(b64, file.name);
    onToast(r.ok ? `Playing ${file.name}` : r.error || "Invalid MIDI", !r.ok);
  };

  const handlePlayMorningBriefing = async () => {
    const r = await client.getMorningBriefing();
    if (!r.ok || !r.data?.tts_text) {
      onToast(r.error || "Failed to build briefing", true);
      return;
    }
    const text = String(r.data.tts_text);
    setBriefingText(text);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = isVi ? "vi-VN" : "en-US";
      utt.rate = 1.0;
      window.speechSynthesis.speak(utt);
      onToast(isVi ? "Đang đọc Bản Tin Sáng!" : "Speaking Morning Briefing!");
    } else {
      onToast(isVi ? "Trình duyệt không hỗ trợ TTS, đã hiện văn bản." : "SpeechSynthesis unsupported; text shown.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">
          {isVi ? "Báo thức, Morse & Giai điệu ESP32" : "Alarms, Morse & Melodies"}
        </h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void handlePlayMorningBriefing()}
            className="rounded-lg border border-[#27272A] bg-[#141418] px-3.5 py-2 text-xs font-medium text-white transition hover:border-white active:scale-95"
          >
            <Mic className="mr-1.5 inline h-3.5 w-3.5" />
            {isVi ? "Đọc bản tin sáng (TTS)" : "Morning TTS Briefing"}
          </button>
          <button
            onClick={() =>
              client
                .buzz(250)
                .then((r) => onToast(r.ok ? "Buzzer OK!" : r.error || "Err", !r.ok))
            }
            className="rounded-lg border border-[#27272A] bg-[#141418] px-3.5 py-2 text-xs text-white transition hover:bg-zinc-800 active:scale-95"
          >
            <Bell className="mr-1.5 inline h-3.5 w-3.5" /> Test Buzz
          </button>
          <button
            onClick={() =>
              client
                .emergencyStopAlarm()
                .then((r) => {
                  onToast(r.ok ? "Emergency Stop OK" : r.error || "Err", !r.ok);
                  client.getActiveAlarm().then((ar) => ar.ok && setActiveAlarm(ar.data));
                })
            }
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 active:scale-95"
          >
            Emergency Stop
          </button>
        </div>
      </div>

      {briefingText && (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 text-xs text-zinc-200 leading-relaxed">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-zinc-400">
            <span>🎙️ {isVi ? "Bản tin sáng DeskFlow (#45)" : "Morning Briefing"}</span>
            <button
              onClick={() => {
                if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                setBriefingText("");
              }}
              className="text-zinc-500 hover:text-white"
            >
              Stop / Close
            </button>
          </div>
          {briefingText}
        </div>
      )}

      {/* Active Ringing Alarm Math Challenge */}
      {activeAlarm?.active && (
        <div className="df-card-enter rounded-xl border border-rose-500/40 bg-rose-500/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-rose-200">
              {isVi ? "Báo thức đang reo!" : "Alarm Ringing!"} — {activeAlarm.question || "Solve"}
            </span>
            <button
              onClick={() => client.cancelActiveAlarm(activeAlarm.session_id).then(() => setActiveAlarm(null))}
              className="rounded border border-rose-500/40 px-2.5 py-1 text-xs text-rose-200"
            >
              {isVi ? "Hủy" : "Cancel"}
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={alarmAns}
              onChange={(e) => setAlarmAns(e.target.value)}
              placeholder={isVi ? "Nhập đáp án tắt báo thức..." : "Numeric answer..."}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
            />
            <button
              onClick={async () => {
                const r = await client.solveActiveAlarm(activeAlarm.session_id, Number(alarmAns));
                if (r.ok) {
                  setActiveAlarm(null);
                  setAlarmAns("");
                  onToast(isVi ? "Đã tắt báo thức!" : "Alarm dismissed!");
                } else {
                  onToast(r.error || "Wrong answer", true);
                }
              }}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black"
            >
              {isVi ? "Tắt báo thức" : "Solve & Stop"}
            </button>
          </div>
        </div>
      )}

      {/* Anti-Oversleep Wakeup Verification Alert & Config (#102 Level 1/2 Captcha) */}
      {activeAlarm?.wakeup_pending && (
        <div className="df-card-enter rounded-xl border border-amber-500/50 bg-amber-500/15 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-amber-200">
              {isVi ? "Bạn còn thức chứ? Xác nhận ngay!" : "Are you awake? Confirm now!"}
            </div>
            <div className="text-xs text-amber-300/80">
              {activeAlarm.wakeup_captcha
                ? (isVi ? `Level 2 Captcha: Nhập chính xác mã "${activeAlarm.wakeup_captcha}" trong 45s` : `Enter code "${activeAlarm.wakeup_captcha}"`)
                : (isVi ? "Nếu không xác nhận trong 45s, báo thức sẽ tự động reo lại." : "Alarm will re-trigger if unconfirmed.")}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeAlarm.wakeup_captcha && (
              <input
                value={wakeupCaptchaInput}
                onChange={(e) => setWakeupCaptchaInput(e.target.value)}
                placeholder={activeAlarm.wakeup_captcha}
                className="w-28 rounded-lg border border-amber-400/50 bg-[#09090B] px-3 py-2 font-mono text-xs uppercase text-white"
              />
            )}
            <button
              onClick={async () => {
                const r = await client.confirmAwakeCaptcha(activeAlarm.wakeup_captcha ? wakeupCaptchaInput : undefined);
                onToast(r.ok ? (isVi ? "Đã xác nhận bạn đã dậy!" : "Confirmed awake!") : r.error || "Sai mã xác nhận!", !r.ok);
                setWakeupCaptchaInput("");
                client.getActiveAlarm().then((ar) => ar.ok && setActiveAlarm(ar.data));
              }}
              className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-black hover:bg-amber-300"
            >
              {isVi ? "Tôi đã dậy!" : "I'm Awake!"}
            </button>
          </div>
        </div>
      )}

      <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-zinc-300">
          <span className="font-semibold text-white">
            {isVi ? "Chống ngủ lại (Level 1 / Level 2 Captcha #102):" : "Anti-Oversleep Guard (#102):"}
          </span>{" "}
          {isVi ? "Level 2 yêu cầu nhập mã ngẫu nhiên chống bấm nhầm trong lúc mơ ngủ." : "Level 2 adds captcha code check."}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeAlarm?.anti_oversleep_level ?? 1}
            onChange={async (e) => {
              const lvl = Number(e.target.value);
              await client.setAntiOversleepConfig({ level: lvl });
              setActiveAlarm((p: any) => ({ ...(p || {}), anti_oversleep_level: lvl }));
              onToast(`Anti-oversleep Level ${lvl}`);
            }}
            className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-1.5 text-xs text-white"
          >
            <option value={1}>Level 1 (1-Tap)</option>
            <option value={2}>Level 2 (Captcha #102)</option>
          </select>
          <select
            value={activeAlarm?.anti_oversleep_delay_sec ?? 300}
            onChange={async (e) => {
              const sec = Number(e.target.value);
              await client.updateSettings({ anti_oversleep_delay_sec: sec });
              setActiveAlarm((p: any) => ({ ...(p || {}), anti_oversleep_delay_sec: sec }));
              onToast(isVi ? `Kiểm tra lại sau ${sec / 60} phút` : `Delay set to ${sec / 60}m`);
            }}
            className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-1.5 text-xs text-white"
          >
            <option value={60}>{isVi ? "Sau 1 phút" : "1 min"}</option>
            <option value={180}>{isVi ? "Sau 3 phút" : "3 min"}</option>
            <option value={300}>{isVi ? "Sau 5 phút" : "5 min"}</option>
            <option value={600}>{isVi ? "Sau 10 phút" : "10 min"}</option>
          </select>
          <button
            onClick={async () => {
              const next = !(activeAlarm?.anti_oversleep_enabled ?? true);
              await client.updateSettings({ anti_oversleep_enabled: next });
              setActiveAlarm((p: any) => ({ ...(p || {}), anti_oversleep_enabled: next }));
              onToast(next ? (isVi ? "Đã bật chống ngủ lại" : "Anti-oversleep ON") : (isVi ? "Đã tắt chống ngủ lại" : "Anti-oversleep OFF"));
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              activeAlarm?.anti_oversleep_enabled ?? true
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-[#27272A] bg-[#0B0B0E] text-zinc-400"
            }`}
          >
            {(activeAlarm?.anti_oversleep_enabled ?? true) ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter df-stagger-1 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="text-sm font-semibold text-white">
            {isVi ? "Danh sách báo thức" : "Persistent Alarms"}
          </div>
          <div className="flex gap-2">
            <input
              type="time"
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value)}
              className="w-28 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
            />
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            />
            <button
              onClick={async () => {
                await client.createAlarm({ time: timeStr, label, enabled: true });
                onRefresh();
              }}
              className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition active:scale-95"
            >
              {isVi ? "Thêm" : "Add"}
            </button>
          </div>
          <div className="space-y-2">
            {alarms.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3 py-2 text-xs transition hover:border-zinc-700"
              >
                <span className="font-mono text-white">
                  {a.time} — <span className="font-sans text-zinc-300">{a.label}</span>
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => client.toggleAlarm(a.id, !a.enabled).then(onRefresh)}
                    className={`rounded px-2 py-0.5 transition ${
                      a.enabled
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {a.enabled ? "ON" : "OFF"}
                  </button>
                  <button
                    onClick={() => client.deleteAlarm(a.id).then(onRefresh)}
                    className="text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="df-card-enter df-stagger-2 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="text-sm font-semibold text-white">Morse Studio</div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Nhập chữ (VD: HELLO, SOS) hoặc ký hiệu . - trực tiếp để phát qua còi ESP32."
              : "Type text (e.g. HELLO, SOS) or raw dots/dashes to buzz on ESP32."}
          </p>
          <div className="flex gap-2">
            <input
              value={morseText}
              onChange={(e) => setMorseText(e.target.value)}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
            />
            <button
              onClick={async () => {
                if (!convertedMorse) return;
                const r = await client.playMorse(convertedMorse, morseUnitMs, morseFreq);
                onToast(r.ok ? `Morse → ${convertedMorse}` : r.error || "Err", !r.ok);
              }}
              className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition active:scale-95"
            >
              Play
            </button>
            <button
              onClick={() => client.stopMorse()}
              className="rounded-lg border border-[#27272A] px-3 py-2 text-xs text-zinc-300 hover:text-white"
            >
              Stop
            </button>
          </div>
          <div className="rounded-lg border border-[#1E1E24] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-300">
            Pattern: {convertedMorse || "—"}
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs text-zinc-400">
            <label className="flex items-center justify-between gap-2">
              <span>Unit (ms): {morseUnitMs}</span>
              <input
                type="range"
                min={30}
                max={200}
                value={morseUnitMs}
                onChange={(e) => setMorseUnitMs(Number(e.target.value))}
                className="w-24 accent-white"
              />
            </label>
            <label className="flex items-center justify-between gap-2">
              <span>Freq (Hz): {morseFreq}</span>
              <input
                type="range"
                min={600}
                max={3500}
                step={100}
                value={morseFreq}
                onChange={(e) => setMorseFreq(Number(e.target.value))}
                className="w-24 accent-white"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Melody Presets & Custom MIDI */}
      <div className="df-card-enter df-stagger-3 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Music2 className="h-4 w-4 text-zinc-400" />
            {isVi ? `Kho 50+ Nhạc Chiptune (#110) & Custom MIDI` : "50+ Chiptune Presets & MIDI"}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={presetSearch}
              onChange={(e) => setPresetSearch(e.target.value)}
              placeholder={isVi ? "Tìm bài (Mario, Zelda, Anime...)" : "Search 50+ tunes..."}
              className="w-44 rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-1.5 text-xs text-white"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#0B0B0E] px-3 py-1.5 text-xs text-zinc-200 hover:border-zinc-500">
              <Upload className="h-3.5 w-3.5" />
              {isVi ? "Phát file .mid" : "Play .mid"}
              <input type="file" accept=".mid,.midi" onChange={handleMidiUpload} className="hidden" />
            </label>
            <button
              onClick={() => client.stopMelody().then(() => onToast("Stopped melody"))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
            >
              <Square className="h-3 w-3" /> Stop
            </button>
          </div>
        </div>
        <div className="max-h-60 overflow-y-auto grid grid-cols-2 gap-2 sm:grid-cols-4 pr-1">
          {presets.length === 0 ? (
            <div className="col-span-full text-xs text-zinc-500">
              {isVi ? "Chưa tải được danh sách giai điệu." : "No presets loaded."}
            </div>
          ) : (
            presets
              .filter((p: any) => !presetSearch.trim() || `${p.title} ${p.artist}`.toLowerCase().includes(presetSearch.trim().toLowerCase()))
              .map((p: any) => (
              <button
                key={p.id}
                onClick={async () => {
                  const r = await client.playMelody(p.id);
                  onToast(r.ok ? `Playing ${p.title}` : r.error || "Err", !r.ok);
                }}
                className="flex items-center justify-between rounded-lg border border-[#222226] bg-[#0B0B0E] px-3 py-2 text-xs text-zinc-200 transition hover:border-zinc-500 hover:text-white active:scale-95"
              >
                <span className="truncate">{p.title || p.id}</span>
                <Play className="h-3 w-3 shrink-0 text-zinc-400" />
              </button>
            ))
          )}
        </div>

        {/* #41 Multi-Track MIDI Selector Modal/Panel */}
        {midiInspect && (
          <div className="rounded-xl border border-zinc-700 bg-[#09090B] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white">
                🎹 Multi-Track MIDI Selector (#41): {midiInspect.filename}
              </div>
              <button
                onClick={() => setMidiInspect(null)}
                className="text-[11px] text-zinc-400 hover:text-white"
              >
                {isVi ? "Đóng" : "Close"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {midiInspect.tracks.map((tr: any) => {
                const checked = selectedTracks.includes(tr.index);
                return (
                  <label
                    key={tr.index}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      checked ? "border-white bg-[#141418] text-white" : "border-[#222226] text-zinc-400"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedTracks((prev) =>
                            checked ? prev.filter((x) => x !== tr.index) : [...prev, tr.index]
                          )
                        }
                        className="accent-white"
                      />
                      <span className="truncate">Track {tr.index}: {tr.name || "Untitled"}</span>
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {tr.note_count} notes
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={selectedTracks.length === 0}
                onClick={async () => {
                  const r = await client.playCustomMidi(
                    midiInspect.base64,
                    midiInspect.filename,
                    midiInspect.filename.replace(/\.mid$/i, ""),
                    selectedTracks
                  );
                  onToast(r.ok ? `Playing ${selectedTracks.length} track(s)!` : r.error || "Err", !r.ok);
                }}
                className="rounded-lg bg-white px-4 py-1.5 text-xs font-semibold text-black disabled:opacity-40"
              >
                {isVi ? "Phát Track đã chọn" : "Play Selected Tracks"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* #42 Saved Custom Melody Library + #44 Interactive Mini-Piano */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Bookmark className="h-4 w-4 text-zinc-400" />
              {isVi ? "Thư viện Giai điệu Đã Lưu (#42)" : "Saved Melody Library (#42)"}
            </div>
            <span className="font-mono text-[11px] text-zinc-500">{savedMelodies.length} saved</span>
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {savedMelodies.length === 0 ? (
              <div className="text-xs text-zinc-500">
                {isVi ? "Chưa có giai điệu tự thu. Dùng Mini-Piano bên cạnh để tạo!" : "No saved tunes yet. Record one with the Mini-Piano!"}
              </div>
            ) : (
              savedMelodies.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-white">{m.name}</div>
                    <div className="font-mono text-[10px] text-zinc-500">
                      {m.note_count} notes • {(Number(m.duration_ms || 0) / 1000).toFixed(1)}s
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => client.playSavedMelody(m.id).then((r) => onToast(r.ok ? `Playing ${m.name}` : r.error || "Err", !r.ok))}
                      className="rounded border border-[#27272A] px-2.5 py-1 text-zinc-200 hover:border-white hover:text-white"
                    >
                      <Play className="h-3 w-3" />
                    </button>
                    <button
                      onClick={async () => {
                        const r = await client.deleteSavedMelody(m.id);
                        if (r.ok && r.data?.items) setSavedMelodies(r.data.items);
                      }}
                      className="rounded border border-[#27272A] p-1 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Radio className="h-4 w-4 text-zinc-400" />
              {isVi ? "Mini-Piano (#44) • Gõ phím A-K (#113)" : "Mini-Piano • Keyboard A-K (#113)"}
            </div>
            <button
              onClick={() => setRecordingPiano((r) => !r)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                recordingPiano
                  ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                  : "border-[#27272A] bg-[#0B0B0E] text-zinc-300"
              }`}
            >
              {recordingPiano ? (isVi ? "● Đang thu..." : "● Recording") : isVi ? "Bật Thu âm" : "Record"}
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {PIANO_KEYS.map((k) => (
              <button
                key={k.note}
                onClick={() => {
                  playBrowserTone(k.freq, 220);
                  if (recordingPiano) {
                    setPianoNotes((prev) => [...prev, [k.freq, 220]]);
                  } else {
                    void client.playMelodyNotes(k.note, [[k.freq, 180]]);
                  }
                }}
                className={`flex h-16 flex-col items-center justify-between rounded-md border px-2 py-1.5 font-mono text-[10px] font-semibold transition active:scale-95 ${
                  k.sharp
                    ? "border-zinc-700 bg-[#09090B] text-zinc-300 hover:border-white"
                    : "border-[#2E2E36] bg-zinc-100 text-black hover:bg-white"
                }`}
              >
                <span>{k.note}</span>
                <span className="text-[9px] opacity-60">[{k.keyHint}]</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={pianoName}
              onChange={(e) => setPianoName(e.target.value)}
              placeholder={isVi ? "Tên giai điệu..." : "Tune name..."}
              className="w-36 rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-1.5 text-xs text-white"
            />
            <span className="font-mono text-[11px] text-zinc-400">{pianoNotes.length} notes</span>
            <button
              disabled={pianoNotes.length === 0}
              onClick={() => client.playMelodyNotes(pianoName, pianoNotes).then((r) => onToast(r.ok ? "Playing on ESP32!" : r.error || "Err", !r.ok))}
              className="rounded-lg border border-[#27272A] bg-[#0B0B0E] px-2.5 py-1.5 text-xs text-white disabled:opacity-40"
            >
              {isVi ? "Phát ESP32" : "Play ESP32"}
            </button>
            <button
              disabled={pianoNotes.length === 0}
              onClick={async () => {
                const r = await client.saveMelodyToLibrary(pianoName || "Piano Tune", pianoNotes, "piano");
                if (r.ok && r.data?.items) {
                  setSavedMelodies(r.data.items);
                  onToast(isVi ? "Đã lưu vào Thư viện!" : "Saved to Library!");
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-40"
            >
              <Save className="h-3 w-3" /> {isVi ? "Lưu" : "Save"}
            </button>
            {pianoNotes.length > 0 && (
              <button
                onClick={() => setPianoNotes([])}
                className="text-[11px] text-zinc-500 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WeatherPage({
  isVi,
  weather,
  client,
}: {
  isVi: boolean;
  weather: any;
  client?: DeskFlowClient;
}) {
  const [cityInput, setCityInput] = useState("");
  const [customWeather, setCustomWeather] = useState<any>(null);
  const [aqiUv, setAqiUv] = useState<any>(weather?.aqi_uv || null);
  const w = customWeather || weather;
  const intervals: any[] = w?.intervals || [];

  useEffect(() => {
    if (!aqiUv && client) {
      client.getWeatherAqi(w?.city).then((r) => {
        if (r.ok && r.data) setAqiUv(r.data);
      });
    }
  }, [client, w?.city]);

  const handleSearch = async () => {
    if (!client || !cityInput.trim()) return;
    const r = await client.getWeatherForecast(cityInput.trim());
    if (r.ok && r.data) {
      setCustomWeather(r.data);
      if (r.data.aqi_uv) setAqiUv(r.data.aqi_uv);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">
          {isVi ? "Dự báo thời tiết" : "Weather Forecast"} • {w?.city || "Ha Long"}
        </h1>
        {client && (
          <div className="flex gap-2">
            <input
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder={isVi ? "Đổi thành phố (VD: Hanoi)..." : "City (e.g. Hanoi)..."}
              className="rounded-lg border border-[#222226] bg-[#111114] px-3 py-1.5 text-xs text-white"
            />
            <button
              onClick={handleSearch}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* #69 Ha Long AQI & UV Index Cards */}
      {aqiUv && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#222226] bg-[#111114] p-4 space-y-1">
            <div className="text-xs text-zinc-400">AQI Index (#69)</div>
            <div className="text-2xl font-bold text-white">{aqiUv.aqi} / 5 • {aqiUv.aqi_label}</div>
            <div className="font-mono text-[11px] text-zinc-400">PM2.5: {aqiUv.pm2_5} • PM10: {aqiUv.pm10} µg/m³</div>
          </div>
          <div className="rounded-xl border border-[#222226] bg-[#111114] p-4 space-y-1">
            <div className="text-xs text-zinc-400">UV Index Hiện tại</div>
            <div className="text-2xl font-bold text-amber-300">{aqiUv.uv_index} • {aqiUv.uv_label}</div>
            <div className="text-[11px] text-zinc-400">{aqiUv.uv_index >= 6 ? "Nên đội mũ & che nắng!" : "Chỉ số UV an toàn."}</div>
          </div>
          <div className="rounded-xl border border-[#222226] bg-[#111114] p-4 space-y-1">
            <div className="text-xs text-zinc-400">UV theo giờ trong ngày</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(aqiUv.hourly_uv || []).slice(0, 6).map((h: any, idx: number) => (
                <span key={idx} className="rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
                  {h.time}: {h.uv}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {intervals.slice(0, 8).map((iv, idx) => (
          <div
            key={idx}
            className="df-card-enter df-card-hover rounded-xl border border-[#222226] bg-[#111114] p-4 space-y-1.5"
            style={{ animationDelay: `${idx * 35}ms` }}
          >
            <div className="font-mono text-xs text-zinc-400">
              {(iv.dt_txt || iv.time || "").slice(11, 16) || iv.time}
            </div>
            <div className="text-xl font-bold text-white">
              {Number(iv.temp || 0).toFixed(1)}°C
            </div>
            <div className="text-xs text-zinc-400">{iv.description || iv.weather_desc}</div>
            <div className="inline-flex items-center gap-1 text-[11px] text-zinc-300">
              <CloudRain className="h-3 w-3" /> {Math.round((iv.pop || 0) * 100)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DevicesSettingsPage({
  isVi,
  client,
  devices,
  selectedDevId,
  onRefresh,
  onUpdateConfig,
  onOpenPair,
  onToast,
}: {
  isVi: boolean;
  client: DeskFlowClient;
  devices: any[];
  selectedDevId: string;
  onRefresh: () => void;
  onUpdateConfig: (cfg: StoredConfig) => void;
  onOpenPair: () => void;
  onToast: (m: string, e?: boolean) => void;
}) {
  const [apiUrl, setApiUrl] = useState(client.cfg.apiUrl);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");
  const [ntfyTopic, setNtfyTopic] = useState("");
  const [notifPerm, setNotifPerm] = useState<string>(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  useEffect(() => {
    client.getSettings().then((r) => {
      const s = r.data?.data ?? r.data;
      if (s?.ntfy_topic) setNtfyTopic(s.ntfy_topic);
    });
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-white">
        {isVi ? "Thiết bị & Cài đặt hệ thống" : "Devices & System Settings"}
      </h1>

      <div className="df-card-enter df-stagger-1 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-white">API Endpoint & Browser Session</div>
          {client.cfg.deviceToken && (
            <button
              onClick={async () => {
                await client.unpairSelf();
                onUpdateConfig({ ...client.cfg, deviceToken: "", deviceId: "", scopes: [] });
                onToast(isVi ? "Đã ngắt ghép nối trình duyệt" : "Unpaired browser");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300 hover:bg-rose-500/20"
            >
              <Unlink className="h-3.5 w-3.5" />
              {isVi ? "Hủy ghép nối" : "Unpair"}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={apiUrl}
            onChange={(e) => setApiUrl(e.target.value)}
            className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
          />
          <button
            onClick={() => {
              onUpdateConfig({ ...client.cfg, apiUrl: apiUrl.trim().replace(/\/+$/, "") });
              onToast("Saved API URL");
            }}
            className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition active:scale-95"
          >
            {isVi ? "Lưu URL" : "Save"}
          </button>
          <button
            onClick={() => {
              setApiUrl(DEFAULT_API_URL);
              onUpdateConfig({ ...client.cfg, apiUrl: DEFAULT_API_URL });
              onToast("Reset API URL");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#0B0B0E] px-3 py-2 text-xs text-zinc-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            onClick={onOpenPair}
            className="rounded-lg border border-[#27272A] bg-[#1A1A1F] px-4 py-2 text-xs text-white hover:border-zinc-500"
          >
            {isVi ? "Ghép nối thiết bị" : "Pair Device"}
          </button>
        </div>
      </div>

      <div className="df-card-enter df-stagger-2 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-2.5">
        <div className="text-sm font-semibold text-white">
          {isVi ? "Thiết bị đã liên kết" : "Paired Devices"}
        </div>
        {devices.length === 0 ? (
          <div className="text-xs text-zinc-500">
            {isVi ? "Chưa có thiết bị nào." : "No devices connected."}
          </div>
        ) : (
          devices.map((d) => (
            <div
              key={d.device_id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3.5 py-2.5 text-xs transition hover:border-zinc-700"
            >
              <div className="min-w-0 flex-1">
                {editingId === d.device_id ? (
                  <div className="flex gap-1.5">
                    <input
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      className="rounded border border-[#27272A] bg-[#09090B] px-2 py-1 text-xs text-white"
                    />
                    <button
                      onClick={async () => {
                        await client.renameDevice(d.device_id, renameVal);
                        setEditingId(null);
                        onRefresh();
                      }}
                      className="rounded bg-white px-2 py-1 text-xs font-semibold text-black"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="font-medium text-white">
                      {d.device_name}{" "}
                      <span className="text-zinc-500">({d.platform || "client"})</span>
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500">{d.device_id}</div>
                  </>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    setEditingId(d.device_id);
                    setRenameVal(d.device_name || "");
                  }}
                  title={isVi ? "Đổi tên" : "Rename"}
                  className="rounded border border-[#27272A] p-1.5 text-zinc-400 hover:text-white"
                >
                  {editingId === d.device_id ? <Edit3 className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
                </button>
                <button
                  onClick={() => client.setSelectedDisplayDevice(d.device_id).then(onRefresh)}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 transition ${
                    selectedDevId === d.device_id
                      ? "bg-white text-black font-semibold"
                      : "border border-[#27272A] text-zinc-300 hover:text-white"
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />{" "}
                  {selectedDevId === d.device_id ? "Active" : "Select"}
                </button>
                <button
                  onClick={async () => {
                    await client.deleteDevice(d.device_id);
                    onToast(isVi ? "Đã gỡ thiết bị" : "Device removed");
                    onRefresh();
                  }}
                  className="rounded border border-[#27272A] p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Phone Push Notifications (Android App + ntfy.sh + Browser Push) */}
      <div className="df-card-enter df-stagger-3 rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Bell className="h-4 w-4 text-zinc-400" />
            {isVi ? "Thông báo về Điện thoại & Trình duyệt" : "Phone & Browser Push Alerts"}
          </div>
          {typeof Notification !== "undefined" && (
            <button
              onClick={async () => {
                const res = await Notification.requestPermission();
                setNotifPerm(res);
                onToast(`Browser Notifications: ${res}`);
              }}
              className={`rounded-lg border px-3 py-1 text-xs ${
                notifPerm === "granted"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-[#27272A] bg-[#0B0B0E] text-zinc-300"
              }`}
            >
              {isVi
                ? notifPerm === "granted"
                  ? "Web Push: ĐÃ BẬT"
                  : "Bật Web Push"
                : `Web Push: ${notifPerm}`}
            </button>
          )}
        </div>
        <p className="text-xs text-zinc-400">
          {isVi
            ? "App DeskFlow Android tự nhận thông báo khi chạy nền. Để nhận push ngay cả khi app tắt hoàn toàn, nhập topic app ntfy.sh (miễn phí trên Play Store/App Store)."
            : "DeskFlow Android receives alerts natively. Add an ntfy.sh topic for instant background mobile pushes anytime."}
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            value={ntfyTopic}
            onChange={(e) => setNtfyTopic(e.target.value)}
            placeholder={isVi ? "VD: deskflow-henry-alert" : "e.g. deskflow-henry-alert"}
            className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 font-mono text-xs text-white"
          />
          <button
            onClick={async () => {
              const r = await client.updateSettings({ ntfy_topic: ntfyTopic.trim() });
              onToast(r.ok ? (isVi ? "Đã lưu ntfy topic!" : "Saved ntfy topic!") : r.error || "Err", !r.ok);
            }}
            className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black"
          >
            {isVi ? "Lưu Topic" : "Save"}
          </button>
          <button
            onClick={async () => {
              const r = await client.sendTestNotification();
              onToast(r.ok ? (isVi ? "Đã gửi thông báo test!" : "Test alert sent!") : r.error || "Err", !r.ok);
            }}
            className="rounded-lg border border-[#27272A] bg-[#1A1A1F] px-3.5 py-2 text-xs text-white hover:border-zinc-500"
          >
            {isVi ? "Gửi Test về ĐT" : "Test Push"}
          </button>
        </div>
      </div>

      {/* #78 Shareable Public Status Badge + #80 1-Click Backup & Restore */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="text-sm font-semibold text-white">
            {isVi ? "Badge Trạng thái Public (GitHub README #78)" : "Public Live Status Badge (#78)"}
          </div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Nhúng trạng thái Spotify & thời tiết trạm DeskFlow lên GitHub profile hoặc blog (không lộ dữ liệu riêng tư)."
              : "Embed live station weather & Spotify track into your GitHub README."}
          </p>
          <div className="rounded-lg border border-[#1E1E24] bg-[#09090B] p-3">
            <img src={client.getPublicBadgeUrl()} alt="DeskFlow Live Badge" className="h-6" />
          </div>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={`[![DeskFlow Live](${client.getPublicBadgeUrl()})](https://deskflow-red.vercel.app)`}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-1.5 font-mono text-[11px] text-zinc-300"
            />
            <button
              onClick={() => {
                void navigator.clipboard.writeText(
                  `[![DeskFlow Live](${client.getPublicBadgeUrl()})](https://deskflow-red.vercel.app)`
                );
                onToast(isVi ? "Đã copy Markdown Badge!" : "Copied Markdown Badge!");
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black"
            >
              <Copy className="h-3.5 w-3.5" /> Copy
            </button>
          </div>
        </div>

        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="text-sm font-semibold text-white">
            {isVi ? "Sao lưu & Khôi phục 1-Click JSON (#80)" : "1-Click Backup & Restore JSON (#80)"}
          </div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Xuất toàn bộ Settings, Báo thức, Ghi chú, Đếm ngược & Thư viện giai điệu ra 1 file JSON duy nhất."
              : "Export or restore your full DeskFlow configuration, alarms, notes & melodies as JSON."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                const r = await client.exportBackup();
                if (!r.ok || !r.data) {
                  onToast(r.error || "Backup failed", true);
                  return;
                }
                const payload = r.data.backup || r.data;
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `deskflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                onToast(isVi ? "Đã tải file Backup JSON!" : "Downloaded JSON backup!");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              <Download className="h-3.5 w-3.5" />
              {isVi ? "Tải Backup (.json)" : "Export Backup"}
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#0B0B0E] px-4 py-2 text-xs text-white hover:border-white">
              <Upload className="h-3.5 w-3.5" />
              {isVi ? "Khôi phục từ JSON" : "Restore JSON"}
              <input
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const parsed = JSON.parse(await file.text());
                    const r = await client.restoreBackup(parsed);
                    if (r.ok) {
                      onToast(isVi ? "Đã khôi phục toàn bộ dữ liệu!" : "Backup restored!");
                      onRefresh();
                    } else {
                      onToast(r.error || "Restore failed", true);
                    }
                  } catch {
                    onToast(isVi ? "File JSON không hợp lệ" : "Invalid JSON file", true);
                  }
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
