import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Link2, Monitor, Plus, RefreshCw, Sparkles, Trash2, Unlink } from "lucide-react";
import { CalendarEvent, CalendarStatus, DeskFlowClient } from "../lib/api";

interface Props {
  isVi: boolean;
  client: DeskFlowClient;
  calStatus: CalendarStatus | null;
  onUpdated: (st: CalendarStatus) => void;
  onToast: (msg: string, isErr?: boolean) => void;
}

export function CalendarPage({ isVi, client, calStatus, onUpdated, onToast }: Props) {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1); // 1-12
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const [icalUrl, setIcalUrl] = useState(calStatus?.ical_url || "");
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(todayIso);
  const [newStart, setNewStart] = useState("09:00");
  const [newEnd, setNewEnd] = useState("10:00");
  const [newLoc, setNewLoc] = useState("");
  const [newAllDay, setNewAllDay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [quickText, setQuickText] = useState("");
  const [aiWeekOffset, setAiWeekOffset] = useState(0);
  const [aiAutoWeekly, setAiAutoWeekly] = useState(false);
  const [aiResult, setAiResult] = useState<string>("");

  useEffect(() => {
    if (calStatus?.ical_url && !icalUrl) {
      setIcalUrl(calStatus.ical_url);
    }
  }, [calStatus?.ical_url]);

  const events = calStatus?.events || [];
  const eventsByDate: Record<string, CalendarEvent[]> = {};
  for (const ev of events) {
    if (!eventsByDate[ev.date]) eventsByDate[ev.date] = [];
    eventsByDate[ev.date].push(ev);
  }

  const firstWd = new Date(viewYear, viewMonth - 1, 1).getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < firstWd; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso });
  }

  const selEvents = eventsByDate[selectedDate] || [];

  const handleSync = async () => {
    setBusy(true);
    const res = await client.syncCalendar();
    setBusy(false);
    if (res.ok && res.data) {
      onUpdated(res.data);
      onToast(isVi ? "Đã đồng bộ Google Calendar!" : "Google Calendar synced!");
    } else {
      onToast(res.error || "Sync failed", true);
    }
  };

  const handleOAuthStart = async () => {
    const res = await client.startCalendarOAuth();
    if (res.ok && res.data?.auth_url) {
      window.open(res.data.auth_url, "_blank", "noopener,noreferrer");
      onToast(isVi ? "Đã mở tab đăng nhập Google. Xong hãy bấm Đồng bộ!" : "Opened Google sign-in tab. Click Sync once done!");
    } else {
      onToast(res.error || "OAuth start failed", true);
    }
  };

  const handleSaveIcal = async () => {
    setBusy(true);
    const res = await client.updateCalendarConfig({ ical_url: icalUrl.trim() });
    setBusy(false);
    if (res.ok && res.data) {
      onUpdated(res.data);
      onToast(isVi ? "Đã lưu & đồng bộ iCal!" : "Saved & synced iCal!");
    } else {
      onToast(res.error || "Save failed", true);
    }
  };

  const handleCreateEvent = async () => {
    if (!newTitle.trim() || !newDate.trim()) return;
    setBusy(true);
    const res = await client.createCalendarEvent({
      title: newTitle.trim(),
      date: newDate.trim(),
      start_time: newStart,
      end_time: newEnd,
      all_day: newAllDay,
      location: newLoc.trim(),
    });
    setBusy(false);
    if (res.ok && res.data) {
      setNewTitle("");
      setNewLoc("");
      onUpdated(res.data);
      onToast(isVi ? "Đã tạo sự kiện lên Google Calendar!" : "Event created on Google Calendar!");
    } else {
      onToast(res.error || "Create failed (cần Google OAuth)", true);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {isVi ? "Lịch Google (Google Calendar)" : "Google Calendar"}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {isVi
              ? "Xem theo lưới tháng, kết nối Google OAuth 2 chiều hoặc Private iCal và đồng bộ ESP32."
              : "Browse your monthly calendar grid, connect Google OAuth 2.0 or iCal, and sync with ESP32."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => {
              await client.syncCalendar();
              const r = await client.switchDisplayView("calendar");
              onToast(r.ok ? (isVi ? "Đã chuyển ESP32 sang Lịch Google!" : "Switched ESP32 to Calendar!") : r.error || "Error", !r.ok);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200"
          >
            <Monitor className="h-3.5 w-3.5" />
            {isVi ? "Hiện lên ESP32" : "Show on ESP32"}
          </button>
          <button
            disabled={busy}
            onClick={handleSync}
            className="inline-flex items-center gap-2 rounded-lg border border-[#27272A] bg-[#141418] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
            {isVi ? "Đồng bộ" : "Sync"}
          </button>
        </div>
      </div>

      {/* Connection cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Google OAuth 2.0 (2 chiều)</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                calStatus?.oauth_connected
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {calStatus?.oauth_connected ? calStatus.connected_email || "Connected" : isVi ? "Chưa đăng nhập" : "Not connected"}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Client ID đã cấu hình sẵn trên server. Bấm nút bên dưới để đăng nhập Google và cấp quyền tạo/xóa lịch."
              : "Client ID is pre-configured on server. Click below to authorize Google Calendar read/write."}
          </p>

          {calStatus?.oauth_connected && calStatus.calendars.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-zinc-400">
                {isVi ? "Chọn nhiều lịch đồng bộ (#15):" : "Multi-Calendar Sync (#15):"}
              </div>
              <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-[#222226] bg-[#09090B] p-2">
                {calStatus.calendars.map((c) => {
                  const selIds =
                    calStatus.selected_calendar_ids && calStatus.selected_calendar_ids.length > 0
                      ? calStatus.selected_calendar_ids
                      : [calStatus.selected_calendar_id || "primary"];
                  const checked = selIds.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-zinc-200 hover:bg-[#141418]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={async () => {
                          const nextIds = checked
                            ? selIds.filter((x) => x !== c.id)
                            : [...selIds, c.id];
                          if (nextIds.length === 0) return;
                          const writablePick =
                            nextIds.find((id) => {
                              const info = calStatus.calendars.find((x) => x.id === id);
                              return info?.access_role === "owner" || info?.access_role === "writer";
                            }) || calStatus.selected_calendar_id || nextIds[0];
                          const res = await client.updateCalendarConfig({
                            selected_calendar_ids: nextIds,
                            selected_calendar_id: writablePick,
                          });
                          if (res.ok && res.data) {
                            onUpdated(res.data);
                            onToast(isVi ? `Đang đồng bộ ${nextIds.length} lịch!` : `Syncing ${nextIds.length} calendars!`);
                          }
                        }}
                        className="accent-white"
                      />
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.background_color || "#38BDF8" }}
                      />
                      <span className="truncate">{c.summary}</span>
                      {c.access_role !== "owner" && c.access_role !== "writer" && (
                        <span className="ml-auto shrink-0 text-[10px] text-zinc-500">
                          {isVi ? "(Chỉ xem)" : "(Read-only)"}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleOAuthStart}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              {calStatus?.oauth_connected ? (isVi ? "Đổi tài khoản Google" : "Switch Account") : (isVi ? "Đăng nhập Google" : "Connect Google")}
            </button>
            {calStatus?.oauth_connected && (
              <button
                onClick={async () => {
                  const res = await client.disconnectCalendarOAuth();
                  if (res.ok && res.data) {
                    onUpdated(res.data);
                    onToast(isVi ? "Đã ngắt Google OAuth." : "Disconnected OAuth.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/20"
              >
                <Unlink className="h-3.5 w-3.5" />
                {isVi ? "Ngắt OAuth" : "Disconnect"}
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Private iCal (.ics) URL</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                calStatus?.ical_connected ? "bg-emerald-500/15 text-emerald-400" : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {calStatus?.ical_connected ? "Active" : "Empty"}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Dán link Secret address in iCal format từ Google Calendar Settings để đồng bộ nhanh."
              : "Paste your Secret address in iCal format from Google Calendar Settings."}
          </p>
          <div className="flex gap-2">
            <input
              value={icalUrl}
              onChange={(e) => setIcalUrl(e.target.value)}
              placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
              className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white outline-none focus:border-zinc-500"
            />
            <button
              onClick={handleSaveIcal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#1A1A1F] px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
            >
              <Link2 className="h-3.5 w-3.5" />
              {isVi ? "Lưu" : "Save"}
            </button>
          </div>
        </div>
      </div>

      {/* AI Auto-Sync TKB -> Google Calendar */}
      <div className="df-card-enter rounded-xl border border-[#222226] bg-[#111114] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-white" />
            {isVi ? "AI Auto-Sync TKB → Google Calendar" : "AI Auto-Sync Timetable → Google Calendar"}
          </div>
          <p className="text-xs text-zinc-400">
            {isVi
              ? "Dùng Groq AI đọc TKB tuần từ PocketBase, tự động tạo sự kiện sáng/chiều kèm đồng phục lên Google Calendar (chống trùng lặp)."
              : "Uses Groq AI to sync active PocketBase school classes onto Google Calendar without duplicates."}
          </p>
          {aiResult && <div className="text-xs text-emerald-400">{aiResult}</div>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={aiWeekOffset}
            onChange={(e) => setAiWeekOffset(Number(e.target.value))}
            className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 text-xs text-white"
          >
            <option value={0}>{isVi ? "Tuần này" : "This week"}</option>
            <option value={1}>{isVi ? "Tuần tới" : "Next week"}</option>
          </select>
          <button
            onClick={async () => {
              const next = !aiAutoWeekly;
              setAiAutoWeekly(next);
              const r = await client.updateSettings({ tkb_auto_sync_gcal: next });
              onToast(
                r.ok
                  ? next
                    ? isVi
                      ? "Đã bật tự sync mỗi sáng Thứ 2 (06:00)!"
                      : "Auto Monday 06:00 enabled!"
                    : isVi
                    ? "Đã tắt tự sync T2."
                    : "Auto Monday disabled."
                  : r.error || "Err",
                !r.ok
              );
            }}
            className={`rounded-lg border px-3 py-2 text-xs transition ${
              aiAutoWeekly
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-[#27272A] bg-[#0B0B0E] text-zinc-300"
            }`}
          >
            {isVi ? (aiAutoWeekly ? "Auto T2: BẬT" : "Auto T2: TẮT") : aiAutoWeekly ? "Mon Cron: ON" : "Mon Cron: OFF"}
          </button>
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await client.aiSyncTkbToCalendar(aiWeekOffset, true);
              setBusy(false);
              if (r.ok && r.data) {
                const msg = isVi
                  ? `Đã tạo ${r.data.created} buổi học (bỏ qua ${r.data.skipped} trùng) tuần ${r.data.week_monday}`
                  : `Created ${r.data.created} events (${r.data.skipped} skipped) for ${r.data.week_monday}`;
                setAiResult(msg);
                onToast(msg);
                const st = await client.getCalendarStatus();
                if (st.ok && st.data) onUpdated(st.data);
              } else {
                onToast(
                  r.error === "oauth_not_connected"
                    ? isVi
                      ? "Cần đăng nhập Google OAuth ở trên để AI ghi lịch!"
                      : "Connect Google OAuth above first!"
                    : r.error || "Sync failed",
                  true
                );
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black transition hover:bg-zinc-200 active:scale-95 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isVi ? "AI Sync TKB ngay" : "AI Sync Now"}
          </button>
        </div>
      </div>

      {/* Month Grid + Selected Day Split */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-xl border border-[#222226] bg-[#111114] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              {isVi ? `Tháng ${String(viewMonth).padStart(2, "0")}/${viewYear}` : `${viewYear}-${String(viewMonth).padStart(2, "0")}`}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  if (viewMonth === 1) { setViewMonth(12); setViewYear((y) => y - 1); }
                  else setViewMonth((m) => m - 1);
                }}
                className="rounded-lg border border-[#222226] bg-[#09090B] p-1.5 text-zinc-300 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth() + 1);
                  setSelectedDate(todayIso);
                }}
                className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-white"
              >
                {isVi ? "Hôm nay" : "Today"}
              </button>
              <button
                onClick={() => {
                  if (viewMonth === 12) { setViewMonth(1); setViewYear((y) => y + 1); }
                  else setViewMonth((m) => m + 1);
                }}
                className="rounded-lg border border-[#222226] bg-[#09090B] p-1.5 text-zinc-300 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-zinc-500">
            {["CN", "T2", "T3", "T4", "T5", "T6", "T7"].map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-20 rounded-lg bg-[#0B0B0E]/40" />;
              }
              const list = eventsByDate[cell.iso] || [];
              const isSel = cell.iso === selectedDate;
              const isTodayCell = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedDate(cell.iso!)}
                  className={`flex h-20 flex-col justify-between rounded-lg border p-2 text-left transition ${
                    isSel
                      ? "border-white bg-[#1B1B22]"
                      : isTodayCell
                      ? "border-emerald-500/60 bg-[#12161A]"
                      : "border-[#1E1E24] bg-[#0B0B0E] hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold ${
                        isTodayCell
                          ? "rounded-full bg-white px-1.5 py-0.5 text-black"
                          : isSel
                          ? "text-white"
                          : "text-zinc-300"
                      }`}
                    >
                      {cell.day}
                    </span>
                    <span className="flex items-center gap-1">
                      {list.length > 0 && (
                        <span className="text-[10px] font-mono text-zinc-400">{list.length}</span>
                      )}
                      {(calStatus?.holidays || []).includes(cell.iso || "") && (
                        <span className="rounded bg-amber-500/20 px-1 text-[9px] font-bold text-amber-300">OFF</span>
                      )}
                    </span>
                  </div>
                  <div className="space-y-0.5 overflow-hidden">
                    {list.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center gap-1 truncate rounded bg-white/10 px-1 py-0.5 text-[10px] text-zinc-200"
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: ev.color || "#38BDF8" }}
                        />
                        <span className="truncate">
                          {ev.all_day ? ev.title : `${ev.start_time} ${ev.title}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda + Quick Create */}
        <div className="space-y-4">
          <div className="rounded-xl border border-[#222226] bg-[#111114] p-5">
            <div className="flex items-center justify-between border-b border-[#1D1D22] pb-3">
              <h3 className="text-sm font-semibold text-white">
                {selectedDate} ({selEvents.length} {isVi ? "việc" : "events"})
              </h3>
              <div className="flex items-center gap-2">
                {selectedDate === todayIso && (
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                    TODAY
                  </span>
                )}
                <button
                  onClick={async () => {
                    const r = await client.toggleCalendarHoliday(selectedDate);
                    if (r.ok) {
                      const s = await client.getCalendarStatus();
                      if (s.ok && s.data) onUpdated(s.data);
                      onToast(r.data?.is_holiday ? (isVi ? `Đã đánh dấu ${selectedDate} là Ngày nghỉ (tự bỏ qua báo thức)` : `${selectedDate} marked Holiday`) : (isVi ? `Đã bỏ ngày nghỉ ${selectedDate}` : `Cleared holiday ${selectedDate}`));
                    }
                  }}
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                    (calStatus?.holidays || []).includes(selectedDate)
                      ? "border-amber-400 bg-amber-400/20 text-amber-200"
                      : "border-[#27272A] bg-[#0B0B0E] text-zinc-400 hover:text-white"
                  }`}
                >
                  {(calStatus?.holidays || []).includes(selectedDate)
                    ? (isVi ? "Nghỉ lễ • Bỏ đánh dấu" : "Holiday ON")
                    : (isVi ? "Đánh dấu Ngày nghỉ (#18)" : "Mark Holiday (#18)")}
                </button>
              </div>
            </div>
            <div className="mt-3 space-y-2.5">
              {selEvents.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  {isVi ? "Ngày này trống lịch — không có việc nào." : "Free day — nothing scheduled."}
                </p>
              ) : (
                selEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#1E1E24] bg-[#0B0B0E] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-white">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: ev.color || "#38BDF8" }}
                        />
                        {ev.all_day ? (isVi ? "Cả ngày" : "All day") : `${ev.start_time} – ${ev.end_time}`}
                        {ev.calendar_name && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 font-sans text-[10px] font-normal text-zinc-300">
                            {ev.calendar_name}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-sm font-medium text-zinc-200">{ev.title}</div>
                      {ev.location && <div className="mt-0.5 text-xs text-zinc-500">@ {ev.location}</div>}
                    </div>
                    {ev.can_delete && (
                      <button
                        onClick={async () => {
                          const r = await client.deleteCalendarEvent(ev.id, ev.calendar_id);
                          if (r.ok && r.data) {
                            onUpdated(r.data);
                            onToast(isVi ? "Đã xóa sự kiện." : "Event deleted.");
                          }
                        }}
                        className="rounded p-1 text-zinc-500 hover:bg-red-500/15 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#222226] bg-[#111114] p-5 space-y-2.5">
            {/* #11 AI Natural Language Quick Add */}
            <div className="space-y-1.5 border-b border-[#1D1D22] pb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5 text-zinc-400" />
                {isVi ? "AI Quick Add (Ngôn ngữ tự nhiên)" : "AI Quick Add"}
              </div>
              <div className="flex gap-2">
                <input
                  value={quickText}
                  onChange={(e) => setQuickText(e.target.value)}
                  onKeyDown={async (e) => {
                    if (e.key !== "Enter" || !quickText.trim() || busy) return;
                    setBusy(true);
                    const r = await client.quickAddCalendarEvent(quickText.trim());
                    setBusy(false);
                    if (r.ok && r.data) {
                      setQuickText("");
                      onUpdated(r.data);
                      onToast(isVi ? "AI đã tạo lịch hẹn!" : "AI event added!");
                    } else {
                      onToast(r.error || "Quick add failed", true);
                    }
                  }}
                  placeholder={isVi ? "VD: Ôn Toán 19h tối mai 2 tiếng ở nhà" : "e.g. Study Math tomorrow 7pm for 2h"}
                  className="flex-1 rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white outline-none focus:border-zinc-500"
                />
                <button
                  disabled={busy || !quickText.trim()}
                  onClick={async () => {
                    setBusy(true);
                    const r = await client.quickAddCalendarEvent(quickText.trim());
                    setBusy(false);
                    if (r.ok && r.data) {
                      setQuickText("");
                      onUpdated(r.data);
                      onToast(isVi ? "AI đã tạo lịch hẹn!" : "AI event added!");
                    } else {
                      onToast(r.error || "Quick add failed", true);
                    }
                  }}
                  className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black disabled:opacity-40"
                >
                  AI
                </button>
              </div>
            </div>
            <h3 className="text-sm font-semibold text-white">
              {isVi ? "Thêm sự kiện (Google OAuth)" : "Create Event (Google OAuth)"}
            </h3>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={isVi ? "Tên sự kiện..." : "Event title..."}
              className="w-full rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white outline-none focus:border-zinc-500"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                placeholder="YYYY-MM-DD"
                className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white outline-none"
              />
              <input
                disabled={newAllDay}
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white outline-none disabled:opacity-40"
              />
              <input
                disabled={newAllDay}
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className="rounded-lg border border-[#222226] bg-[#09090B] px-2.5 py-2 font-mono text-xs text-white outline-none disabled:opacity-40"
              />
            </div>
            <input
              value={newLoc}
              onChange={(e) => setNewLoc(e.target.value)}
              placeholder={isVi ? "Địa điểm (tuỳ chọn)" : "Location (optional)"}
              className="w-full rounded-lg border border-[#222226] bg-[#09090B] px-3 py-2 text-xs text-white outline-none"
            />
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={newAllDay}
                  onChange={(e) => setNewAllDay(e.target.checked)}
                />
                {isVi ? "Cả ngày" : "All day"}
              </label>
              <button
                disabled={busy || !newTitle.trim()}
                onClick={handleCreateEvent}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {isVi ? "Thêm" : "Create"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
