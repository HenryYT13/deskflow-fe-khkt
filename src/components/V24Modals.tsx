import React, { useEffect, useState } from "react";
import { DeskFlowClient, loadConfig } from "../lib/api";

const getClient = () => new DeskFlowClient(loadConfig());

export const WEB_THEMES = [
  { id: "default", label: "Obsidian (Default)" },
  { id: "cyberpunk", label: "Cyberpunk" },
  { id: "minimalist", label: "Minimalist" },
  { id: "catppuccin", label: "Catppuccin" },
  { id: "nord", label: "Nord" },
  { id: "gruvbox", label: "Gruvbox" },
];

export function ThemeSwitcherBar() {
  const [theme, setTheme] = useState(() => localStorage.getItem("df_theme") || "default");

  useEffect(() => {
    if (theme === "default") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme);
    }
    localStorage.setItem("df_theme", theme);
  }, [theme]);

  return (
    <select
      aria-label="Theme (#368)"
      value={theme}
      onChange={(e) => setTheme(e.target.value)}
      className="rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1.5 text-xs text-zinc-200 outline-none focus:border-cyan-500"
    >
      {WEB_THEMES.map((t) => (
        <option key={t.id} value={t.id}>
          Theme: {t.label}
        </option>
      ))}
    </select>
  );
}

export function ChangelogModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [data, setData] = useState<{ version?: string; date?: string; highlights?: string[] }>({});

  useEffect(() => {
    if (open) {
      getClient().getChangelog().then((r: any) => setData(r?.data || r || {})).catch(() => {});
    }
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-cyan-400">
            DeskFlow v{data.version || "2.4.0"} Changelog (#397)
          </h3>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800">
            Đóng
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">Ngày phát hành: {data.date || "2026-11-25"}</p>
        <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto text-sm text-zinc-200">
          {(data.highlights || []).map((h, idx) => (
            <li key={idx} className="rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-2">
              {h}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const TOUR_STEPS = [
  { title: "1. Chào mừng tới DeskFlow v2.4.0", desc: "Hệ sinh thái quản lý học tập, ESP32 Station 24 LED, Spotify và Google Calendar đồng bộ realtime." },
  { title: "2. ESP32 Station & WebSerial", desc: "Điều khiển 24 LED, 10 mini-games (gồm Cookie Clicker #133), xem Serial Log trực tiếp và cấu hình Wi-Fi qua USB (#371-#373)." },
  { title: "3. TKB, Công thức Custom & Giáo viên", desc: "Import Excel, thêm công thức riêng của bạn, lưu danh bạ giáo viên (#167), và nhận cảnh báo báo thức 7h15 (#207)." },
  { title: "4. Kéo thả & Giao diện", desc: "Hỗ trợ kéo thả file Excel/MIDI (#366), 6 Theme màu (#368) và cài đặt thành ứng dụng PWA (#365)." },
];

export function OnboardingTourModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  if (!open) return null;
  const cur = TOUR_STEPS[step];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/40 bg-zinc-950 p-6 shadow-2xl">
        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
          Interactive Onboarding Tour (#499) • {step + 1}/{TOUR_STEPS.length}
        </div>
        <h3 className="mt-2 text-lg font-bold text-white">{cur.title}</h3>
        <p className="mt-2 text-sm text-zinc-300">{cur.desc}</p>
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => {
              localStorage.setItem("df_tour_done", "1");
              onClose();
            }}
            className="text-xs text-zinc-400 hover:text-zinc-200"
          >
            Bỏ qua
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200"
              >
                Trước
              </button>
            )}
            {step < TOUR_STEPS.length - 1 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-zinc-950"
              >
                Tiếp theo
              </button>
            ) : (
              <button
                onClick={() => {
                  localStorage.setItem("df_tour_done", "1");
                  onClose();
                }}
                className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-zinc-950"
              >
                Hoàn tất
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WebSerialAndMonitorCard() {
  const [serialLines, setSerialLines] = useState<string[]>([]);
  const [mqttLogs, setMqttLogs] = useState<{ ts: number; line: string }[]>([]);
  const [ssid, setSsid] = useState("");
  const [pass, setPass] = useState("");
  const [portObj, setPortObj] = useState<any>(null);
  const [statusMsg, setStatusMsg] = useState("");

  const refreshMqttLogs = async () => {
    try {
      const res: any = await getClient().getSerialLogs();
      setMqttLogs(res?.data?.logs || res?.logs || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    refreshMqttLogs();
  }, []);

  const connectWebSerial = async () => {
    const nav = navigator as any;
    if (!nav.serial) {
      setStatusMsg("Trình duyệt chưa hỗ trợ WebSerial (hãy dùng Chrome/Edge desktop).");
      return;
    }
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 115200 });
      setPortObj(port);
      setStatusMsg("Đã kết nối ESP32 qua USB WebSerial (115200 baud).");
      const decoder = new TextDecoderStream();
      port.readable.pipeTo(decoder.writable);
      const reader = decoder.readable.getReader();
      (async () => {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) setSerialLines((prev) => [...prev.slice(-80), value]);
        }
      })();
    } catch (e: any) {
      setStatusMsg(`Lỗi WebSerial: ${e?.message || e}`);
    }
  };

  const sendWifiOverSerial = async () => {
    if (!portObj?.writable || !ssid.trim()) return;
    const writer = portObj.writable.getWriter();
    const cmd = `WIFI_CFG:${ssid.trim()}|${pass}\n`;
    await writer.write(new TextEncoder().encode(cmd));
    writer.releaseLock();
    setStatusMsg(`Đã gửi cấu hình Wi-Fi "${ssid}" xuống ESP32 qua USB.`);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">WebSerial & Live Serial Monitor (#371, #372, #373)</h3>
          <p className="text-xs text-zinc-400">Kết nối USB trực tiếp từ Chrome/Edge để xem log, cấu hình Wi-Fi hoặc xem log từ xa qua MQTT.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={connectWebSerial} className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-zinc-950">
            Kết nối USB WebSerial
          </button>
          <button onClick={refreshMqttLogs} className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-200">
            Làm mới Log MQTT
          </button>
        </div>
      </div>

      {statusMsg && <div className="rounded-lg bg-zinc-950 px-3 py-2 text-xs text-cyan-300">{statusMsg}</div>}

      <div className="grid gap-2 sm:grid-cols-3">
        <input
          value={ssid}
          onChange={(e) => setSsid(e.target.value)}
          placeholder="Tên Wi-Fi (SSID) (#372)"
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
        />
        <input
          type="password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          placeholder="Mật khẩu Wi-Fi"
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
        />
        <button
          onClick={sendWifiOverSerial}
          disabled={!portObj}
          className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 disabled:opacity-40"
        >
          Gửi Wi-Fi qua USB
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="h-40 overflow-y-auto rounded-xl border border-zinc-800 bg-black p-3 font-mono text-[11px] text-emerald-400">
          <div className="mb-1 text-zinc-500">[USB WebSerial Output]</div>
          {serialLines.length === 0 ? "Chưa có dữ liệu USB..." : serialLines.join("")}
        </div>
        <div className="h-40 overflow-y-auto rounded-xl border border-zinc-800 bg-black p-3 font-mono text-[11px] text-amber-300">
          <div className="mb-1 text-zinc-500">[MQTT Remote Serial Log (#373)]</div>
          {mqttLogs.length === 0
            ? "Chưa có log MQTT..."
            : mqttLogs.map((l, idx) => <div key={idx}>{l.line}</div>)}
        </div>
      </div>
    </div>
  );
}

export function generateNowPlayingCardPng(track: string, artist: string, lyric: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const grad = ctx.createLinearGradient(0, 0, 720, 360);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(1, "#083344");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 360);

  ctx.fillStyle = "#22d3ee";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("DESKFLOW NOW PLAYING (#265)", 36, 48);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText((track || "Spotify Offline").slice(0, 34), 36, 120);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "22px sans-serif";
  ctx.fillText((artist || "Unknown Artist").slice(0, 44), 36, 162);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "italic 20px sans-serif";
  ctx.fillText(`"${(lyric || "Chilling with DeskFlow").slice(0, 52)}"`, 36, 240);

  const link = document.createElement("a");
  link.download = "deskflow-now-playing.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
