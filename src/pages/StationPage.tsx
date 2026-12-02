import { useEffect, useRef, useState } from "react";
import { Activity, Camera, Cpu, Disc3, EyeOff, Gamepad2, GitBranch, ImagePlus, Lightbulb, Monitor, Palette, RefreshCw, Sliders, Sparkles, Thermometer, Timer, UploadCloud, Webhook, Zap } from "lucide-react";
import { DeskFlowClient } from "../lib/api";
import { WebSerialAndMonitorCard } from "../components/V24Modals";

const LED_EFFECTS = [
  ["solid", "Màu tĩnh / Sóng", "Static / Wave"],
  ["breathing", "Nhịp thở", "Breathing"],
  ["chase", "Sao băng đuổi", "Comet Chase"],
  ["police", "Cảnh sát", "Police"],
  ["sparkle", "Lấp lánh", "Sparkle"],
  ["fire", "Lửa trại", "Fire Flicker"],
  ["strobe", "Nháy Sàn", "Strobe"],
  ["clock", "Đồng hồ 24 LED (#76)", "Clock Ring 24-LED"],
];

function kelvinToHex(kelvin: number): string {
  const temp = Math.max(2000, Math.min(8000, kelvin)) / 100;
  let r: number, g: number, b: number;
  if (temp <= 66) {
    r = 255;
    g = Math.max(0, Math.min(255, 99.4708025861 * Math.log(temp) - 161.1195681661));
    b = temp <= 19 ? 0 : Math.max(0, Math.min(255, 138.5177312231 * Math.log(temp - 10) - 305.0447927307));
  } else {
    r = Math.max(0, Math.min(255, 329.698727446 * Math.pow(temp - 60, -0.1332047592)));
    g = Math.max(0, Math.min(255, 288.1221695283 * Math.pow(temp - 60, -0.0755148492)));
    b = 255;
  }
  const toH = (n: number) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

interface Props {
  isVi: boolean;
  client: DeskFlowClient;
  statusData: any;
  clockConfig: any;
  settings: any;
  onRefresh: () => void;
  onToast: (msg: string, isErr?: boolean) => void;
}

const VIEWS = [
  ["main", "Tổng quan", "Dashboard"],
  ["calendar", "Lịch Google", "Google Calendar"],
  ["tkb", "Thời khóa biểu", "Timetable"],
  ["clock", "Mặt đồng hồ", "Clock Face"],
  ["weather", "Thời tiết & AQI", "Weather & AQI"],
  ["lyrics", "Lời bài hát", "Lyrics"],
  ["vinyl", "Đĩa than Vinyl (#55)", "Spotify Vinyl"],
  ["notes", "Ghi chú", "Sticky Notes"],
  ["countdown", "Đếm ngược", "Countdown"],
  ["focus", "Tập trung", "Focus Mode"],
  ["stats", "Thông số", "System Stats"],
  ["matrix", "Matrix Rain (#51)", "Matrix Rain"],
  ["github", "GitHub CI (#57)", "GitHub CI"],
  ["formulas", "Công thức (#11)", "Formulas & Table"],
  ["game", "Arcade Hub (9 Game)", "Arcade Game Hub"],
];

const CLOCK_STYLES = [
  ["digital_classic", "Digital Classic"],
  ["digital_minimal", "Minimalist"],
  ["digital_neon", "Neon Cyber"],
  ["analog", "Analog Dial"],
  ["flip", "Flip Clock"],
  ["binary", "Binary Matrix"],
  ["word", "Word Clock"],
];

const LAMP_PRESETS = [
  ["Trắng", "#FFFFFF"],
  ["Đỏ", "#FF0000"],
  ["Xanh lá", "#00FF00"],
  ["Xanh dương", "#0000FF"],
  ["Vàng", "#FFFF00"],
  ["Tím", "#FF00FF"],
  ["Xanh ngọc", "#00FFFF"],
];

export function StationPage({ isVi, client, statusData, clockConfig, settings, onRefresh, onToast }: Props) {
  const [lampHex, setLampHex] = useState<string>(settings?.lamp_color || "#38BDF8");
  const [lampHex2, setLampHex2] = useState<string>(settings?.lamp_color2 || "#8B5CF6");
  const [ledGradient, setLedGradient] = useState<boolean>(Boolean(settings?.led_gradient));
  const [brightness, setBrightness] = useState<number>(settings?.led_brightness ?? 100);
  const [dkMode, setDkMode] = useState<string>(settings?.darkmode_mode ?? "off");
  const [dkStart, setDkStart] = useState<string>(settings?.darkmode_start ?? "22:00");
  const [dkEnd, setDkEnd] = useState<string>(settings?.darkmode_end ?? "06:00");

  const currentView = statusData?.station?.current_view || "main";
  const srv = statusData?.server || {};
  const lap = statusData?.laptop || {};
  const station = statusData?.station || {};
  const [pomoDur, setPomoDur] = useState("25m");
  const [pomoNote, setPomoNote] = useState("Tập trung học");
  const [ledEffect, setLedEffect] = useState<string>(settings?.led_effect === "rainbow" ? "solid" : (settings?.led_effect ?? "solid"));
  const [rgbMode, setRgbMode] = useState<boolean>(Boolean(settings?.led_rgb || settings?.led_effect === "rainbow"));
  const [ledSpeed, setLedSpeed] = useState<number>(settings?.led_speed ?? 50);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(Boolean(settings?.ambient_sync_enabled));
  const [bpmSyncEnabled, setBpmSyncEnabled] = useState<boolean>(Boolean(settings?.bpm_sync_enabled));
  const [gameMode, setGameMode] = useState<number>(Number(settings?.active_mini_game ?? 0));
  const [bootTitle, setBootTitle] = useState<string>(settings?.boot_logo?.title || "DESKFLOW");
  const [bootSub, setBootSub] = useState<string>(settings?.boot_logo?.sub || "STATION 24 LED");
  const [bootBitmap, setBootBitmap] = useState<string>(settings?.boot_logo?.bitmap || "");
  const [otaStatus, setOtaStatus] = useState<any>(null);
  const [otaVersion, setOtaVersion] = useState("2.3.0");
  const [otaBusy, setOtaBusy] = useState(false);
  const [checkUpdateInfo, setCheckUpdateInfo] = useState<any>(null);
  const [kelvinTemp, setKelvinTemp] = useState<number>(4500);
  const [shotUrl, setShotUrl] = useState<string>("");
  const [shotBusy, setShotBusy] = useState(false);
  const [ghUser, setGhUser] = useState<string>(settings?.github_username || "HenryYT13");
  const [ghData, setGhData] = useState<any>(settings?.github_stats || null);
  const dimTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!settings) return;
    if (settings.lamp_color) setLampHex(settings.lamp_color);
    if (settings.lamp_color2) setLampHex2(settings.lamp_color2);
    if (typeof settings.led_brightness === "number") setBrightness(settings.led_brightness);
    if (typeof settings.led_gradient === "boolean") setLedGradient(settings.led_gradient);
    if (typeof settings.led_rgb === "boolean") setRgbMode(settings.led_rgb);
    if (typeof settings.led_speed === "number") setLedSpeed(settings.led_speed);
    if (typeof settings.ambient_sync_enabled === "boolean") setAmbientEnabled(settings.ambient_sync_enabled);
    if (typeof settings.bpm_sync_enabled === "boolean") setBpmSyncEnabled(settings.bpm_sync_enabled);
    if (settings.led_effect) {
      setLedEffect(settings.led_effect === "rainbow" ? "solid" : settings.led_effect);
    }
  }, [settings]);

  const handleBootLogoImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, 32, 32);
        ctx.drawImage(img, 0, 0, 32, 32);
        const pixels = ctx.getImageData(0, 0, 32, 32).data;
        let hex = "";
        for (let y = 0; y < 32; y++) {
          for (let byteIdx = 0; byteIdx < 4; byteIdx++) {
            let b = 0;
            for (let bit = 0; bit < 8; bit++) {
              const x = byteIdx * 8 + bit;
              const p = (y * 32 + x) * 4;
              const lum = (pixels[p] + pixels[p + 1] + pixels[p + 2]) / 3;
              if (lum > 110 && pixels[p + 3] > 60) {
                b |= 1 << (7 - bit);
              }
            }
            hex += b.toString(16).padStart(2, "0").toUpperCase();
          }
        }
        setBootBitmap(hex);
        onToast(isVi ? "Đã nén ảnh thành 32x32 Bitmap!" : "Converted image to 32x32 Bitmap!");
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  useEffect(() => {
    client.getOtaStatus().then((r) => {
      if (r.ok && r.data?.data) setOtaStatus(r.data.data);
    });
  }, []);

  const handleOtaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOtaBusy(true);
    const r = await client.uploadOtaFirmware(file, otaVersion, false);
    setOtaBusy(false);
    e.target.value = "";
    if (r.ok) {
      setOtaStatus((prev: any) => ({ ...prev, ...(r.data?.ota || {}) }));
      onToast(isVi ? `Đã tải firmware ${file.name} lên server!` : `Uploaded ${file.name}!`);
    } else {
      onToast(r.error || "OTA upload failed", true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {isVi ? "Phần cứng & Trạm ESP32" : "Hardware & ESP32 Station"}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {isVi
              ? "Điều khiển màn hình ST7789 240×320, kiểu đồng hồ, đèn LED WS2812B, Pomodoro và Dark Mode."
              : "Control ST7789 240×320 display views, watch faces, WS2812B LED ring, Pomodoro and Dark Mode."}
          </p>
        </div>
        <button
          onClick={async () => {
            const r = await client.closeTkbDisplay();
            onToast(r.ok ? (isVi ? "Đã tắt TKB trên ESP32" : "Closed TKB overlay") : r.error || "Error", !r.ok);
            onRefresh();
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#111114] px-3 py-2 text-xs text-zinc-300 transition hover:border-zinc-600 hover:text-white active:scale-95"
        >
          <EyeOff className="h-3.5 w-3.5" />
          {isVi ? "Đóng TKB overlay" : "Close TKB Overlay"}
        </button>
      </div>

      {/* Live Telemetry Bar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="df-card-enter df-stagger-1 df-card-hover rounded-xl border border-[#222226] bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5" /> Server CPU & RAM</span>
            <span className="font-mono text-zinc-300">{srv.uptime || "--"}</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-3">
            <span className="font-mono text-xl font-bold text-white">{srv.cpu ?? "--"}%</span>
            <span className="text-xs text-zinc-400">RAM {srv.ram_pct ?? "--"}% ({srv.ram_used_mb ?? "--"} MB)</span>
          </div>
        </div>
        <div className="df-card-enter df-stagger-2 df-card-hover rounded-xl border border-[#222226] bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5"><Monitor className="h-3.5 w-3.5" /> Laptop Telemetry</span>
            <span className="font-mono text-zinc-300">{lap.battery ?? "--"}%</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-3">
            <span className="font-mono text-xl font-bold text-white">{lap.cpu ?? "--"}%</span>
            <span className="text-xs text-zinc-400">RAM {lap.ram_pct ?? "--"}%</span>
          </div>
        </div>
        <div className="df-card-enter df-stagger-3 df-card-hover rounded-xl border border-[#222226] bg-[#111114] p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" /> ESP32 Link</span>
            <span className="font-mono text-zinc-300">{station.wifi_rssi ? `${station.wifi_rssi} dBm` : "MQTT"}</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-3">
            <span className="font-mono text-xl font-bold text-white">{station.battery_pct ?? "--"}%</span>
            <span className="text-xs text-zinc-400">View: <span className="font-mono text-zinc-200">{currentView}</span></span>
          </div>
        </div>
      </div>

      {/* Screen Switcher */}
      <div className="rounded-xl border border-[#222226] bg-[#111114] p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Monitor className="h-4 w-4 text-zinc-400" />
          {isVi ? "Chuyển màn hình hiển thị ESP32" : "ESP32 Display View Switcher"}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {VIEWS.map(([id, vi, en]) => {
            const active = currentView === id;
            return (
              <button
                key={id}
                onClick={async () => {
                  const r = await client.switchDisplayView(id);
                  onToast(r.ok ? `ESP32 → ${isVi ? vi : en}` : r.error || "Error", !r.ok);
                  onRefresh();
                }}
                className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-[#222226] bg-[#0B0B0E] text-zinc-300 hover:border-zinc-600 hover:text-white"
                }`}
              >
                {isVi ? vi : en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clock Style & Accent */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sliders className="h-4 w-4 text-zinc-400" />
            {isVi ? "Mặt đồng hồ (7 kiểu)" : "Clock Face Studio (7 styles)"}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CLOCK_STYLES.map(([id, label]) => {
              const active = clockConfig?.style === id;
              return (
                <button
                  key={id}
                  onClick={async () => {
                    const r = await client.setClockStyle({ style: id });
                    onToast(r.ok ? `Clock → ${label}` : r.error || "Error", !r.ok);
                    onRefresh();
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    active ? "border-white bg-white text-black" : "border-[#222226] bg-[#0B0B0E] text-zinc-300 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-zinc-400">{isVi ? "Màu điểm nhấn:" : "Accent:"}</span>
            {["#38BDF8", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#FFFFFF"].map((hex) => (
              <button
                key={hex}
                onClick={async () => {
                  const r = await client.setClockStyle({ accent_color: hex });
                  onToast(r.ok ? `Accent → ${hex}` : r.error || "Error", !r.ok);
                  onRefresh();
                }}
                style={{ backgroundColor: hex }}
                className="h-6 w-6 rounded-full border border-white/25 transition hover:scale-110"
              />
            ))}
          </div>
        </div>

        {/* WS2812B LED Ring */}
        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Lightbulb className="h-4 w-4 text-zinc-400" />
              WS2812B NeoPixel LED
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={async () => {
                  const r = await client.controlLed("on");
                  onToast(r.ok ? "LED ON" : r.error || "Error", !r.ok);
                }}
                className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-black transition active:scale-95"
              >
                ON
              </button>
              <button
                onClick={async () => {
                  const r = await client.controlLed("blink");
                  onToast(r.ok ? "LED Blinking" : r.error || "Error", !r.ok);
                }}
                className="rounded-md border border-[#27272A] bg-[#0B0B0E] px-2.5 py-1 text-xs text-zinc-300 hover:text-white transition active:scale-95"
              >
                Blink
              </button>
              <button
                onClick={async () => {
                  const r = await client.turnLampOff();
                  onToast(r.ok ? "LED OFF" : r.error || "Error", !r.ok);
                }}
                className="rounded-md border border-[#27272A] bg-[#0B0B0E] px-2.5 py-1 text-xs text-zinc-300 hover:text-white transition active:scale-95"
              >
                OFF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {LAMP_PRESETS.map(([lbl, hex]) => {
              const active = !rgbMode && !ambientEnabled && lampHex.toUpperCase() === hex;
              return (
                <button
                  key={hex}
                  onClick={async () => {
                    setLampHex(hex);
                    setRgbMode(false);
                    setAmbientEnabled(false);
                    const r = await client.setLampEffect(ledEffect, ledSpeed, hex, false);
                    onToast(r.ok ? `LED → ${lbl} + ${ledEffect}` : r.error || "Error", !r.ok);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition active:scale-95 ${
                    active
                      ? "border-white bg-[#1B1B22] font-semibold text-white"
                      : "border-[#222226] bg-[#0B0B0E] text-zinc-200 hover:border-zinc-500"
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: hex }} />
                  {lbl}
                </button>
              );
            })}
            <button
              onClick={async () => {
                setRgbMode(true);
                setLedGradient(false);
                setAmbientEnabled(false);
                const r = await client.setLampEffect(ledEffect, ledSpeed, undefined, true, lampHex2, false);
                const effLabel = ledEffect === "solid" ? (isVi ? "Cầu vồng xoay" : "Rainbow Wave") : ledEffect;
                onToast(r.ok ? `LED → RGB + ${effLabel}` : r.error || "Error", !r.ok);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition active:scale-95 ${
                rgbMode && !ambientEnabled
                  ? "border-white bg-[#1B1B22] font-semibold text-white"
                  : "border-[#222226] bg-[#0B0B0E] text-zinc-200 hover:border-zinc-500"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-rose-500 via-emerald-400 to-sky-500" />
              RGB
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              value={lampHex}
              onChange={(e) => setLampHex(e.target.value)}
              className="h-8 w-10 cursor-pointer rounded border border-[#222226] bg-[#09090B]"
            />
            <input
              value={lampHex}
              onChange={(e) => setLampHex(e.target.value)}
              className="w-24 rounded-lg border border-[#222226] bg-[#09090B] px-2 py-1.5 font-mono text-xs text-white outline-none"
            />
            {ledGradient && (
              <>
                <span className="text-xs text-zinc-500">→</span>
                <input
                  type="color"
                  value={lampHex2}
                  onChange={(e) => setLampHex2(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-[#222226] bg-[#09090B]"
                />
                <input
                  value={lampHex2}
                  onChange={(e) => setLampHex2(e.target.value)}
                  className="w-24 rounded-lg border border-[#222226] bg-[#09090B] px-2 py-1.5 font-mono text-xs text-white outline-none"
                />
              </>
            )}
            <button
              onClick={async () => {
                const nextGrad = !ledGradient;
                setLedGradient(nextGrad);
                if (nextGrad) setRgbMode(false);
                const r = await client.setLampEffect(
                  ledEffect,
                  ledSpeed,
                  lampHex,
                  nextGrad ? false : rgbMode,
                  lampHex2,
                  nextGrad
                );
                onToast(r.ok ? (nextGrad ? "Gradient 24 LED ON" : "Gradient OFF") : r.error || "Error", !r.ok);
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                ledGradient
                  ? "border-white bg-white font-semibold text-black"
                  : "border-[#27272A] bg-[#0B0B0E] text-zinc-300 hover:text-white"
              }`}
            >
              Gradient (#31)
            </button>
            <button
              onClick={async () => {
                setRgbMode(false);
                setAmbientEnabled(false);
                const r = await client.setLampEffect(ledEffect, ledSpeed, lampHex, false, lampHex2, ledGradient);
                onToast(r.ok ? `LED → ${lampHex}${ledGradient ? `→${lampHex2}` : ""} + ${ledEffect}` : r.error || "Error", !r.ok);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#1A1A1F] px-3 py-1.5 text-xs text-white hover:bg-zinc-800"
            >
              <Palette className="h-3.5 w-3.5" />
              {isVi ? "Đặt màu" : "Apply"}
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5"><Thermometer className="h-3.5 w-3.5" /> {isVi ? "Nhiệt độ màu (2700K - 6500K) (#91)" : "Color Temperature (#91)"}</span>
              <span className="font-mono text-white">{kelvinTemp}K ({kelvinToHex(kelvinTemp)})</span>
            </div>
            <input
              type="range"
              min={2700}
              max={6500}
              step={100}
              value={kelvinTemp}
              onChange={(e) => {
                const k = Number(e.target.value);
                setKelvinTemp(k);
                setLampHex(kelvinToHex(k));
              }}
              onPointerUp={() => {
                const hex = kelvinToHex(kelvinTemp);
                setRgbMode(false);
                void client.setLampEffect(ledEffect, ledSpeed, hex, false, lampHex2, ledGradient);
              }}
              className="w-full accent-amber-300"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-zinc-400">
              <span>{isVi ? "Độ sáng LED" : "LED Brightness"}</span>
              <span className="font-mono text-white">{brightness}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={brightness}
              onChange={(e) => {
                const val = Number(e.target.value);
                setBrightness(val);
                if (dimTimerRef.current) window.clearTimeout(dimTimerRef.current);
                dimTimerRef.current = window.setTimeout(() => {
                  void client.setLampDim(val);
                }, 120);
              }}
              onPointerUp={(e) => {
                if (dimTimerRef.current) window.clearTimeout(dimTimerRef.current);
                const val = Number((e.target as HTMLInputElement).value);
                void client.setLampDim(val).then((r) => {
                  if (!r.ok) onToast(r.error || "Brightness error", true);
                });
              }}
              onKeyUp={(e) => {
                const val = Number((e.target as HTMLInputElement).value);
                void client.setLampDim(val);
              }}
              className="w-full accent-white"
            />
          </div>
        </div>
      </div>

      {/* Shopee LED Strip Effects + Ambient Spotify Cover Sync */}
      <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-zinc-400" />
            {isVi ? "Hiệu ứng LED Strip (Shopee RGB) & Ambient Cover Art" : "LED Strip Effects & Spotify Cover Ambient Sync"}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                const next = !bpmSyncEnabled;
                setBpmSyncEnabled(next);
                const r = await client.setLampBpmSync(next);
                onToast(r.ok ? (next ? "BPM LED Pulse: ON" : "BPM LED Pulse: OFF") : r.error || "Error", !r.ok);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 ${
                bpmSyncEnabled
                  ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
                  : "border-[#27272A] bg-[#0B0B0E] text-zinc-300 hover:text-white"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              {isVi ? "Đồng bộ nhịp BPM" : "Spotify BPM Pulse"}
            </button>
            <button
              onClick={async () => {
              const next = !ambientEnabled;
              setAmbientEnabled(next);
              if (next) setLedEffect("ambient");
              const r = await client.setAmbientSync(next);
              onToast(
                r.ok
                  ? next
                    ? isVi
                      ? "Đã bật Ambient Light theo bìa album Spotify!"
                      : "Spotify Cover Ambient Sync ON"
                    : isVi
                    ? "Đã tắt Ambient Sync"
                    : "Ambient Sync OFF"
                  : r.error || "Error",
                !r.ok
              );
              onRefresh();
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition active:scale-95 ${
              ambientEnabled
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-[#27272A] bg-[#0B0B0E] text-zinc-300 hover:text-white"
            }`}
          >
            <Disc3 className={`h-3.5 w-3.5 ${ambientEnabled ? "df-spin-slow" : ""}`} />
            {ambientEnabled
              ? isVi
                ? "Ambient Spotify: ĐANG BẬT"
                : "Cover Ambient: ON"
              : isVi
              ? "Đồng bộ bìa nhạc Spotify"
              : "Sync Spotify Cover"}
          </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LED_EFFECTS.map(([id, vi, en]) => {
            const active = ledEffect === id && !ambientEnabled;
            return (
              <button
                key={id}
                onClick={async () => {
                  setLedEffect(id);
                  setAmbientEnabled(false);
                  const r = await client.setLampEffect(
                    id,
                    ledSpeed,
                    rgbMode ? undefined : lampHex,
                    rgbMode,
                    lampHex2,
                    rgbMode ? false : ledGradient
                  );
                  const lbl = id === "solid" && rgbMode ? (isVi ? "Cầu vồng xoay" : "Rainbow Flow") : (isVi ? vi : en);
                  onToast(
                    r.ok
                      ? `LED → ${rgbMode ? "RGB" : lampHex} + ${lbl}`
                      : r.error || "Err",
                    !r.ok
                  );
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition active:scale-95 ${
                  active
                    ? "border-white bg-white text-black"
                    : "border-[#222226] bg-[#0B0B0E] text-zinc-300 hover:border-zinc-600 hover:text-white"
                }`}
              >
                {id === "solid" && rgbMode
                  ? (isVi ? "Cầu vồng xoay" : "Rainbow Flow")
                  : (isVi ? vi : en)}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-zinc-400">
            <span>
              {isVi ? "Tốc độ nháy hiệu ứng" : "Effect Speed"} •{" "}
              <span className="font-mono text-zinc-200">
                {ambientEnabled ? "Ambient" : `${rgbMode ? "RGB" : lampHex} + ${ledEffect}`}
              </span>
            </span>
            <span className="font-mono text-white">{ledSpeed}%</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            value={ledSpeed}
            onChange={(e) => setLedSpeed(Number(e.target.value))}
            onMouseUp={() => client.setLampEffect(ledEffect, ledSpeed, undefined, rgbMode, lampHex2, ledGradient)}
            onTouchEnd={() => client.setLampEffect(ledEffect, ledSpeed, undefined, rgbMode, lampHex2, ledGradient)}
            className="w-full accent-white"
          />
        </div>
      </div>

      {/* ESP32 Study Timer + Dark Mode Schedule */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Timer className="h-4 w-4 text-zinc-400" />
            {isVi ? "Pomodoro Timer trên ESP32" : "ESP32 Study Timer"}
          </div>
          <div className="flex flex-wrap gap-2">
            {["15m", "25m", "45m", "60m"].map((d) => (
              <button
                key={d}
                onClick={() => setPomoDur(d)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                  pomoDur === d
                    ? "border-white bg-white text-black font-semibold"
                    : "border-[#222226] bg-[#09090B] text-zinc-300 hover:text-white"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={pomoDur}
              onChange={(e) => setPomoDur(e.target.value)}
              placeholder="25m"
              className="w-20 rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white"
            />
            <input
              value={pomoNote}
              onChange={(e) => setPomoNote(e.target.value)}
              placeholder={isVi ? "Ghi chú phiên học..." : "Session note..."}
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            />
            <button
              onClick={async () => {
                const r = await client.startPomodoroTimer(pomoDur, pomoNote);
                onToast(r.ok ? `ESP32 Timer ${pomoDur}` : r.error || "Error", !r.ok);
                onRefresh();
              }}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition active:scale-95"
            >
              {isVi ? "Chạy" : "Start"}
            </button>
          </div>
        </div>

        {/* ESP32 Dark Mode schedule */}
        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="text-sm font-semibold text-white">
            {isVi ? "Lịch Dark Mode cho màn hình ESP32" : "ESP32 Display Dark Mode Schedule"}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={dkMode}
              onChange={(e) => setDkMode(e.target.value)}
              className="rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            >
              <option value="off">{isVi ? "Luôn sáng" : "Always Light"}</option>
              <option value="always_on">{isVi ? "Luôn tối" : "Always Dark"}</option>
              <option value="scheduled">{isVi ? "Theo lịch" : "Scheduled"}</option>
            </select>
            <input
              value={dkStart}
              onChange={(e) => setDkStart(e.target.value)}
              className="w-20 rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white"
            />
            <span className="text-xs text-zinc-500">→</span>
            <input
              value={dkEnd}
              onChange={(e) => setDkEnd(e.target.value)}
              className="w-20 rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white"
            />
            <button
              onClick={async () => {
                const r = await client.updateSettings({
                  darkmode_mode: dkMode,
                  darkmode_start: dkStart,
                  darkmode_end: dkEnd,
                });
                onToast(r.ok ? (isVi ? "Đã lưu Dark Mode trạm!" : "Saved station dark mode!") : r.error || "Error", !r.ok);
              }}
              className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition active:scale-95"
            >
              {isVi ? "Áp dụng" : "Apply"}
            </button>
          </div>
        </div>
      </div>

      {/* #23 Mini-Game Selector + #28 Custom Boot Logo Editor */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Gamepad2 className="h-4 w-4 text-zinc-400" />
            {isVi ? "Arcade Game Hub 9 Trò Chơi (#23, #58-#63)" : "Arcade Game Hub (9 Games)"}
          </div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Tất cả game nằm trong 1 trang Game Hub duy nhất: PREV/NEXT chỉ chọn & chơi game (không thoát nhầm view)."
              : "Unified single Game Hub view: PREV/NEXT strictly control and switch games without accidental view exits."}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              [0, "🦖 Dino"],
              [1, "🐦 Flappy"],
              [2, "🐍 Snake"],
              [3, "🧩 2048 (#58)"],
              [4, "🧱 Tetris (#59)"],
              [5, "👾 Invaders (#60)"],
              [6, "🏓 PingPong (#61)"],
              [7, "⚡ Reaction (#62)"],
              [8, "🎲 Lucky (#63)"],
            ].map(([idx, lbl]) => (
              <button
                key={idx}
                onClick={async () => {
                  const m = Number(idx);
                  setGameMode(m);
                  const r = await client.setGameMode(m);
                  await client.switchDisplayView("game");
                  onToast(r.ok ? `ESP32 Game → ${lbl}` : r.error || "Error", !r.ok);
                }}
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition active:scale-95 ${
                  gameMode === idx
                    ? "border-white bg-white font-semibold text-black"
                    : "border-[#222226] bg-[#0B0B0E] text-zinc-300 hover:border-zinc-500"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ImagePlus className="h-4 w-4 text-zinc-400" />
              {isVi ? "Custom Boot Logo ESP32 (#28)" : "ESP32 Custom Boot Logo"}
            </div>
            <label className="cursor-pointer rounded-lg border border-[#27272A] bg-[#0B0B0E] px-2.5 py-1 text-[11px] text-zinc-300 hover:text-white">
              {isVi ? "Chọn ảnh (32x32)" : "Upload 32x32 img"}
              <input type="file" accept="image/*" onChange={handleBootLogoImage} className="hidden" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={bootTitle}
              onChange={(e) => setBootTitle(e.target.value)}
              maxLength={16}
              placeholder="Title (e.g. DESKFLOW)"
              className="rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            />
            <input
              value={bootSub}
              onChange={(e) => setBootSub(e.target.value)}
              maxLength={20}
              placeholder="Subtitle"
              className="rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-zinc-500">
              {bootBitmap ? `Bitmap 32x32 (${bootBitmap.length} hex chars)` : isVi ? "Chưa chọn ảnh bitmap (tùy chọn)" : "Optional 32x32 bitmap"}
            </span>
            <button
              onClick={async () => {
                const r = await client.setBootLogo(bootTitle, bootSub, bootBitmap);
                onToast(r.ok ? (isVi ? "Đã lưu Boot Logo vào ESP32 NVS!" : "Saved Boot Logo to ESP32 NVS!") : r.error || "Err", !r.ok);
              }}
              className="rounded-lg bg-white px-4 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              {isVi ? "Nạp Boot Logo" : "Save Boot Logo"}
            </button>
          </div>
        </div>
      </div>

      {/* #75 ESP32 Screenshot Capture + #57 GitHub Stats + #157 Webhooks */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Camera className="h-4 w-4 text-zinc-400" />
              {isVi ? "Chụp màn hình ST7789 ESP32 (#75)" : "ESP32 Screenshot Capture (#75)"}
            </div>
            <button
              disabled={shotBusy}
              onClick={async () => {
                setShotBusy(true);
                const r = await client.captureStationScreenshot();
                setShotBusy(false);
                if (r.ok) {
                  setShotUrl(client.getLatestScreenshotUrl());
                  onToast(r.data?.ready ? (isVi ? "Đã chụp màn hình ESP32!" : "Screenshot ready!") : (isVi ? "Đã gửi lệnh chụp — đợi 1s rồi tải lại" : "Capture requested"));
                } else {
                  onToast(r.error || "Error", true);
                }
              }}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-40"
            >
              {shotBusy ? "..." : (isVi ? "Chụp ngay" : "Capture")}
            </button>
          </div>
          {shotUrl ? (
            <div className="flex items-center gap-4">
              <img src={shotUrl} alt="ESP32 Screen" className="h-40 w-30 rounded-lg border border-[#27272A] bg-black object-contain" />
              <div className="space-y-2 text-xs text-zinc-400">
                <p>{isVi ? "Ảnh RGB565 trực tiếp từ bộ đệm render của trạm ESP32." : "Direct RGB565 frame from ESP32 renderer."}</p>
                <a href={shotUrl} download="deskflow_esp32.png" className="inline-block rounded-lg border border-[#27272A] px-3 py-1.5 text-white hover:border-zinc-500">
                  Download .PNG
                </a>
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">{isVi ? "Nhấn 'Chụp ngay' hoặc dùng /screenshot trên Discord để chụp màn hình ESP32." : "Click Capture or run /screenshot on Discord."}</p>
          )}
        </div>

        <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <GitBranch className="h-4 w-4 text-zinc-400" />
            {isVi ? "GitHub Stats (#57) & CI Webhooks (#157)" : "GitHub Stats & CI Webhooks"}
          </div>
          <div className="flex gap-2">
            <input
              value={ghUser}
              onChange={(e) => setGhUser(e.target.value)}
              placeholder="GitHub Username"
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-1.5 text-xs text-white"
            />
            <button
              onClick={async () => {
                const r = await client.syncGithubStats(ghUser);
                if (r.ok && r.data) {
                  setGhData(r.data);
                  await client.switchDisplayView("github");
                  onToast(`GitHub @${ghUser} synced -> ESP32!`);
                } else {
                  onToast(r.error || "Err", true);
                }
              }}
              className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              Sync & Show
            </button>
          </div>
          {ghData && (
            <div className="font-mono text-[11px] text-zinc-300">
              @{ghData.username} • {ghData.repos} repos • {ghData.followers} followers • Latest: {ghData.latest_repo} ({ghData.ci_status})
            </div>
          )}
          <div className="rounded-lg border border-[#1E1E24] bg-[#09090B] p-2.5 text-[11px] text-zinc-400 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-300">
              <Webhook className="h-3 w-3" /> Webhook Endpoints (Nháy LED Xanh/Đỏ + Push)
            </div>
            <div className="font-mono truncate">POST {client.getRequestBaseUrl()}/api/webhooks/github</div>
            <div className="font-mono truncate">POST {client.getRequestBaseUrl()}/api/webhooks/vercel</div>
          </div>
        </div>
      </div>

      {/* ESP32 OTA Firmware Update */}
      <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <UploadCloud className="h-4 w-4 text-zinc-400" />
            {isVi ? "Cập nhật Firmware OTA không dây (ESP32)" : "Wireless OTA Firmware Update (ESP32)"}
          </div>
          <span className="rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 font-mono text-xs text-zinc-300">
            ESP32 FW: v{station.fw_version || otaStatus?.station_fw_version || "2.0.3"}
          </span>
        </div>
        <p className="text-xs text-zinc-400">
          {isVi
            ? "Chọn file .bin đã compile để đẩy lên server và ra lệnh ESP32 tự tải + nạp qua Wi-Fi HTTPS."
            : "Upload compiled .bin firmware to backend and flash ESP32 remotely over Wi-Fi HTTPS."}
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            disabled={otaBusy}
            onClick={async () => {
              setOtaBusy(true);
              const r = await client.checkAndPullOtaUpdate(true, true, false);
              setOtaBusy(false);
              if (r.ok && r.data) {
                const d = r.data.data || r.data;
                setCheckUpdateInfo(d);
                const st = await client.getOtaStatus();
                if (st.ok && st.data?.data) setOtaStatus(st.data.data);
                if (d.flashed) {
                  onToast(isVi ? `Đã pull v${d.latest_version} từ GitHub và đang nạp OTA ESP32!` : `Pulled v${d.latest_version} & flashing OTA!`);
                } else if (d.pulled) {
                  onToast(isVi ? `Đã pull v${d.latest_version} về server!` : `Pulled v${d.latest_version}!`);
                } else {
                  onToast(isVi ? `ESP32 đang ở bản mới nhất (v${d.latest_version})` : `Already up to date (v${d.latest_version})`);
                }
              } else {
                onToast(r.error || "Check update failed", true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 active:scale-95 disabled:opacity-40"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${otaBusy ? "animate-spin" : ""}`} />
            {otaBusy
              ? isVi
                ? "Đang kiểm tra & Pull..."
                : "Checking & Pulling..."
              : isVi
              ? "Check Update & Tự động Pull + Flash"
              : "Check & Pull Latest Update"}
          </button>

          <input
            value={otaVersion}
            onChange={(e) => setOtaVersion(e.target.value)}
            placeholder="2.2.1"
            className="w-20 rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white"
          />
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#0B0B0E] px-3 py-2 text-xs text-white hover:border-zinc-500">
            <UploadCloud className="h-3.5 w-3.5" />
            {isVi ? "Upload .bin thủ công" : "Upload .bin"}
            <input type="file" accept=".bin" onChange={handleOtaUpload} className="hidden" />
          </label>
          <button
            disabled={!otaStatus?.has_firmware || otaBusy}
            onClick={async () => {
              const r = await client.flashOtaFirmware();
              onToast(
                r.ok ? (isVi ? "Đã gửi lệnh nạp OTA xuống ESP32!" : "OTA flash command sent!") : r.error || "Err",
                !r.ok
              );
            }}
            className="rounded-lg border border-[#27272A] bg-[#1A1A1F] px-3.5 py-2 text-xs font-medium text-white transition hover:border-white active:scale-95 disabled:opacity-40"
          >
            {isVi ? "Flash lại bản Server" : "Flash Cached .bin"}
          </button>
          {otaStatus?.has_firmware && (
            <span className="font-mono text-[11px] text-zinc-400">
              Server: v{otaStatus.version} ({Math.round((otaStatus.size_bytes || 0) / 1024)} KB)
              {otaStatus.station_progress ? ` • ${otaStatus.station_progress}` : ""}
            </span>
          )}
        </div>
        {checkUpdateInfo && (
          <div className="rounded-lg border border-[#1E1E24] bg-[#09090B] px-3.5 py-2 font-mono text-[11px] text-zinc-300">
            GitHub Latest: {checkUpdateInfo.tag_name} ({checkUpdateInfo.asset_name}) • ESP32: v{checkUpdateInfo.current_esp_version} •{" "}
            {checkUpdateInfo.update_available ? (isVi ? "Có bản mới!" : "Update available!") : (isVi ? "Đang mới nhất" : "Up to date")}
          </div>
        )}
      </div>

      <WebSerialAndMonitorCard />
    </div>
  );
}
