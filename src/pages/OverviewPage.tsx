import { Activity, CalendarDays, Cpu, Disc3, Monitor, Zap } from "lucide-react";
import { CalendarStatus } from "../lib/api";

interface Props {
  isVi: boolean;
  rangeFilter: "today" | "week" | "month";
  setRangeFilter: (r: "today" | "week" | "month") => void;
  statusData: any;
  calStatus: CalendarStatus | null;
  timetable: any;
  spotify: any;
  focusState: any;
  onNavigate: (tab: string) => void;
  onSwitchEspView: (view: string) => void;
}

export function OverviewPage({
  isVi,
  rangeFilter,
  setRangeFilter,
  statusData,
  calStatus,
  timetable,
  spotify,
  focusState,
  onNavigate,
  onSwitchEspView,
}: Props) {
  const station = statusData?.station || {};
  const srv = statusData?.server || {};
  const todayEvs = (calStatus?.events || []).filter((e) => e.is_today);
  const filteredEvents = (calStatus?.events || []).filter((e) => {
    if (rangeFilter === "today") return Boolean(e.is_today);
    if (rangeFilter === "week") {
      const diff = (new Date(e.date).getTime() - Date.now()) / 86400000;
      return diff >= -7 && diff <= 7;
    }
    return true;
  });
  const totalEvents = filteredEvents.length;

  // Build 12-month heatmap grid (52 weeks x 7 days) reflecting scheduled events density
  const eventCountByDate: Record<string, number> = {};
  (calStatus?.events || []).forEach((e) => {
    eventCountByDate[e.date] = (eventCountByDate[e.date] || 0) + 1;
  });

  const now = new Date();
  const weeks: Array<Array<{ date: string; count: number }>> = [];
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - 51 * 7 - ((startDate.getDay() + 6) % 7));

  for (let w = 0; w < 52; w++) {
    const col: Array<{ date: string; count: number }> = [];
    for (let d = 0; d < 7; d++) {
      const cur = new Date(startDate);
      cur.setDate(startDate.getDate() + w * 7 + d);
      const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(
        cur.getDate()
      ).padStart(2, "0")}`;
      col.push({ date: iso, count: eventCountByDate[iso] || 0 });
    }
    weeks.push(col);
  }

  const monthLabels: string[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthLabels.push(isVi ? `Tháng ${d.getMonth() + 1}` : d.toLocaleString("en-US", { month: "short" }));
  }

  const tkbToday = timetable?.today || {};
  const tkbClasses = [...(tkbToday.morning || []), ...(tkbToday.afternoon || [])];

  return (
    <div className="space-y-5">
      {/* Header row matching reference screenshot */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {isVi ? "Tổng quan hệ sinh thái" : "Ecosystem Overview"}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {isVi
              ? "Trạng thái thời gian thực từ trạm ESP32, máy chủ và Google Calendar của bạn."
              : "Real-time telemetry from your ESP32 station, companion server, and Google Calendar."}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#222226] bg-[#111114] p-1 text-xs">
          {(
            [
              ["today", isVi ? "Hôm nay" : "Today"],
              ["week", isVi ? "7 ngày" : "7 days"],
              ["month", isVi ? "12 tháng" : "12 months"],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setRangeFilter(k)}
              className={`rounded-md px-3 py-1.5 font-medium transition ${
                rangeFilter === k
                  ? "bg-[#1F1F25] text-white shadow-sm"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          onClick={() => onNavigate("station")}
          className="df-card-enter df-stagger-1 df-card-hover cursor-pointer rounded-xl border border-[#222226] bg-[#111114] p-5"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Zap className="h-3.5 w-3.5 text-zinc-400" />
            <span>{isVi ? "Pin & Màn hình ESP32" : "ESP32 Battery & View"}</span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-white">
            {station.battery_pct !== undefined ? `${station.battery_pct}%` : "—"}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {isVi ? "Đang hiện:" : "View:"}{" "}
            <span className="font-mono text-zinc-300">{station.current_view || "main"}</span> •{" "}
            {station.wifi_rssi ? `${station.wifi_rssi} dBm` : "MQTT"}
          </div>
        </div>

        <div
          onClick={() => onNavigate("station")}
          className="df-card-enter df-stagger-2 df-card-hover cursor-pointer rounded-xl border border-[#222226] bg-[#111114] p-5"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Cpu className="h-3.5 w-3.5 text-zinc-400" />
            <span>{isVi ? "Máy chủ Companion" : "Companion Server"}</span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-white">
            {srv.cpu !== undefined ? `${srv.cpu}% CPU` : "—"}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            RAM {srv.ram_pct ?? "—"}% • Uptime {srv.uptime || "—"}
          </div>
        </div>

        <div
          onClick={() => onNavigate("calendar")}
          className="df-card-enter df-stagger-3 df-card-hover cursor-pointer rounded-xl border border-[#222226] bg-[#111114] p-5"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <CalendarDays className="h-3.5 w-3.5 text-zinc-400" />
            <span>{isVi ? "Google Calendar" : "Google Calendar"}</span>
          </div>
          <div className="mt-3 text-2xl font-bold tracking-tight text-white">
            {todayEvs.length} {isVi ? "việc hôm nay" : "today"}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {totalEvents} {isVi ? "sự kiện đã đồng bộ" : "synced events"} •{" "}
            {calStatus?.connected ? (isVi ? "Đã kết nối" : "Connected") : isVi ? "Chưa nối" : "Offline"}
          </div>
        </div>

        <div
          onClick={() => onNavigate("spotify")}
          className="df-card-enter df-stagger-4 df-card-hover cursor-pointer rounded-xl border border-[#222226] bg-[#111114] p-5"
        >
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Disc3
              className={`h-3.5 w-3.5 text-zinc-400 ${
                spotify?.is_playing ? "df-spin-slow text-emerald-400" : ""
              }`}
            />
            <span>{isVi ? "Spotify & Focus Mode" : "Spotify & Focus Mode"}</span>
          </div>
          <div className="mt-3 truncate text-xl font-bold tracking-tight text-white">
            {spotify?.track || (focusState?.focus_active ? "Focus Active" : "Idle")}
          </div>
          <div className="mt-1 truncate text-xs text-zinc-500">
            {spotify?.artist || (focusState?.focus_active ? `${Math.ceil((focusState.remaining_seconds || 0) / 60)}m` : isVi ? "Sẵn sàng" : "Ready")}
          </div>
        </div>
      </div>

      {/* 12-month Contribution / Schedule Density Heatmap Card */}
      <div className="df-card-enter df-stagger-2 rounded-xl border border-[#222226] bg-[#111114] p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div className="text-sm text-zinc-400">
            <span className="font-semibold text-white">{totalEvents}</span>{" "}
            {isVi ? "sự kiện Google Calendar được lập lịch trong chu kỳ hiện tại" : "scheduled Google Calendar events in active window"}
          </div>
          <button
            onClick={() => onNavigate("calendar")}
            className="text-xs font-medium text-zinc-300 underline-offset-4 hover:text-white hover:underline"
          >
            {isVi ? "Mở Lịch tháng →" : "Open Month Grid →"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[740px]">
            <div className="mb-2 ml-8 grid grid-cols-12 text-[11px] text-zinc-500">
              {monthLabels.map((m, i) => (
                <span key={i}>{m}</span>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="flex flex-col justify-between py-0.5 text-[10px] text-zinc-500">
                <span>T2</span>
                <span>T4</span>
                <span>T6</span>
                <span>CN</span>
              </div>
              <div className="grid flex-1 grid-cols-[repeat(52,minmax(0,1fr))] gap-[3px]">
                {weeks.map((col, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-[3px]">
                    {col.map((cell) => {
                      const c = cell.count;
                      const cls =
                        c === 0
                          ? "bg-[#18181C]"
                          : c === 1
                          ? "bg-white/30"
                          : c === 2
                          ? "bg-white/60"
                          : "bg-white";
                      return (
                        <div
                          key={cell.date}
                          title={`${cell.date}: ${c} events`}
                          className={`aspect-square w-full rounded-[2px] transition-transform duration-150 hover:scale-125 ${cls}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-zinc-500">
              <span>{isVi ? "Ít việc" : "Less"}</span>
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#18181C]" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-white/30" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-white/60" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-white" />
              <span>{isVi ? "Nhiều việc" : "More"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Split Panels (matching screenshot) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Today Schedule & TKB */}
        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5">
          <div className="flex items-center justify-between border-b border-[#1D1D22] pb-3.5">
            <h2 className="text-sm font-semibold text-white">
              {isVi ? "Lịch học & Sự kiện hôm nay" : "Today's Schedule & Events"}
            </h2>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-emerald-400">● {todayEvs.length} Google</span>
              <span className="text-zinc-400">● {tkbClasses.length} TKB</span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {todayEvs.length === 0 && tkbClasses.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm font-medium text-zinc-300">
                  {isVi ? "Hôm nay chưa có sự kiện nào" : "No events scheduled today"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {isVi
                    ? "Các sự kiện Google Calendar & TKB sẽ tự cập nhật realtime."
                    : "Google Calendar events and school classes sync here automatically."}
                </p>
              </div>
            ) : (
              <>
                {todayEvs.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{ev.title}</div>
                      <div className="text-xs text-zinc-500">
                        {ev.all_day ? (isVi ? "Cả ngày" : "All day") : `${ev.start_time} – ${ev.end_time}`}
                        {ev.location ? ` • @ ${ev.location}` : ""}
                      </div>
                    </div>
                    <span className="rounded-md border border-[#27272A] bg-[#16161B] px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                      Google
                    </span>
                  </div>
                ))}
                {tkbToday.day && (
                  <div className="rounded-lg border border-[#1E1E24] bg-[#0B0B0E] px-3.5 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-300">
                        TKB • {tkbToday.display_day || tkbToday.day}
                      </span>
                      <span className="text-[11px] text-zinc-500">
                        {isVi ? "Đồng phục:" : "Uniform:"} {tkbToday.dp_sang || "Tự do"}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-zinc-400">
                      {tkbClasses.length > 0 ? tkbClasses.join(" • ") : isVi ? "Nghỉ học" : "No classes"}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right: ESP32 Live Control Panel */}
        <div className="df-card-enter df-stagger-3 rounded-xl border border-[#222226] bg-[#111114] p-5">
          <div className="flex items-center justify-between border-b border-[#1D1D22] pb-3.5">
            <h2 className="text-sm font-semibold text-white">
              {isVi ? "Chuyển màn hình trạm ESP32" : "ESP32 Station Screen Switcher"}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Live
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              ["main", isVi ? "Tổng quan" : "Dashboard"],
              ["calendar", isVi ? "Lịch Google" : "Calendar"],
              ["tkb", isVi ? "Thời khóa biểu" : "Timetable"],
              ["clock", isVi ? "Mặt đồng hồ" : "Clock"],
              ["weather", isVi ? "Thời tiết" : "Weather"],
              ["lyrics", isVi ? "Lời bài hát" : "Lyrics"],
              ["notes", isVi ? "Ghi chú" : "Notes"],
              ["countdown", isVi ? "Đếm ngược" : "Countdown"],
              ["focus", isVi ? "Tập trung" : "Focus"],
              ["game", isVi ? "Mini Game" : "Mini Game"],
            ].map(([vKey, vLbl]) => {
              const active = station.current_view === vKey;
              return (
                <button
                  key={vKey}
                  onClick={() => onSwitchEspView(vKey)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "border-white bg-white text-black"
                      : "border-[#222226] bg-[#0B0B0E] text-zinc-300 hover:border-zinc-600 hover:text-white"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{vLbl}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
