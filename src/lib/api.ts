export const DEFAULT_API_URL = "http://127.0.0.1:8787";

export interface StoredConfig {
  apiUrl: string;
  deviceToken: string;
  deviceId: string;
  deviceName: string;
  scopes: string[];
  language: "vi" | "en";
}

const STORAGE_KEY = "deskflow_web_config_v1";

export function loadConfig(): StoredConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        apiUrl: (parsed.apiUrl || DEFAULT_API_URL).replace(/\/+$/, ""),
        deviceToken: parsed.deviceToken || "",
        deviceId: parsed.deviceId || "",
        deviceName: parsed.deviceName || "DeskFlow Web (Vercel)",
        scopes: Array.isArray(parsed.scopes) ? parsed.scopes : [],
        language: parsed.language === "en" ? "en" : "vi",
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    apiUrl: DEFAULT_API_URL,
    deviceToken: "",
    deviceId: "",
    deviceName: "DeskFlow Web (Vercel)",
    scopes: [],
    language: "vi",
  };
}

export function saveConfig(cfg: StoredConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export interface ApiResult<T = any> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  all_day: boolean;
  is_today: boolean;
  is_ongoing: boolean;
  is_upcoming: boolean;
  location: string;
  description?: string;
  source: string;
  can_delete: boolean;
  calendar_id: string;
  color?: string;
  calendar_name?: string;
}

export interface CalendarStatus {
  connected: boolean;
  oauth_connected: boolean;
  ical_connected: boolean;
  ical_url: string;
  google_client_id: string;
  has_google_client_secret: boolean;
  oauth_configured: boolean;
  google_redirect_uri: string;
  connected_email: string;
  selected_calendar_id: string;
  selected_calendar_ids?: string[];
  selected_calendar_name: string;
  calendars: Array<{
    id: string;
    summary: string;
    primary?: boolean;
    access_role?: string;
    background_color?: string;
  }>;
  last_sync_at?: string | null;
  last_error?: string | null;
  holidays?: string[];
  is_today_holiday?: boolean;
  events: CalendarEvent[];
  today_count: number;
}

export class DeskFlowClient {
  cfg: StoredConfig;
  onUnauthorized?: () => void;

  constructor(cfg: StoredConfig, onUnauthorized?: () => void) {
    this.cfg = cfg;
    this.onUnauthorized = onUnauthorized;
  }

  public getRequestBaseUrl(): string {
    return this.cfg.apiUrl.replace(/\/+$/, "");
  }

  async request<T = any>(
    method: string,
    path: string,
    body?: unknown,
    authenticated = true
  ): Promise<ApiResult<T>> {
    const url = `${this.getRequestBaseUrl()}${path}`;
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (authenticated && this.cfg.deviceToken) {
      headers["Authorization"] = `Bearer ${this.cfg.deviceToken}`;
    }

    try {
      const res = await fetch(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const text = await res.text();
      let json: any = null;
      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        json = { raw: text };
      }

      if (res.status === 401 && authenticated && path.startsWith("/api/app/devices")) {
        this.onUnauthorized?.();
      }

      if (!res.ok) {
        const errCode =
          json?.error?.code || json?.error || json?.message || `HTTP ${res.status}`;
        return { ok: false, status: res.status, data: json, error: String(errCode) };
      }
      return { ok: true, status: res.status, data: json as T };
    } catch (e: any) {
      return {
        ok: false,
        status: 0,
        error: e?.message || "Network unreachable",
      };
    }
  }

  // Health & Pairing
  checkHealth() {
    return this.request("GET", "/api/app/health", undefined, false);
  }

  pairWithCode(code: string, deviceName?: string) {
    const clean = code.trim().toUpperCase();
    return this.request(
      "POST",
      "/api/focus/pair",
      {
        pairing_code: clean,
        code: clean,
        device_name: deviceName || this.cfg.deviceName,
        platform: "web",
        client_version: "2.0.3",
      },
      false
    );
  }

  // System & Station Control
  getSystemStatus() {
    return this.request("GET", "/api/app/control/status", undefined, Boolean(this.cfg.deviceToken));
  }

  getSettings() {
    return this.request("GET", "/api/app/control/settings");
  }

  updateSettings(payload: Record<string, unknown>) {
    return this.request("POST", "/api/app/control/settings", payload);
  }

  switchDisplayView(view: string) {
    return this.request("POST", "/api/app/control/display/view", { view }, false);
  }

  closeTkbDisplay() {
    return this.request("POST", "/api/app/control/display/close-tkb", {}, false);
  }

  setTheme(theme: string) {
    return this.request("POST", "/api/app/control/theme", { theme });
  }

  getClockStyle() {
    return this.request("GET", "/api/app/control/clock-style", undefined, false);
  }

  setClockStyle(payload: Record<string, unknown>) {
    return this.request("POST", "/api/app/control/clock-style", payload, false);
  }

  setLampColor(color: string, color2?: string, gradient?: boolean) {
    return this.request("POST", "/api/app/control/lamp/color", { color, hex2: color2, gradient });
  }

  setLampDim(brightness: number) {
    return this.request("POST", "/api/app/control/lamp/dim", {
      led: brightness,
      led_brightness: brightness,
      brightness,
    });
  }

  turnLampOff() {
    return this.request("POST", "/api/app/control/lamp/off", {});
  }

  controlLed(action: "on" | "off" | "toggle" | "blink") {
    return this.request("POST", "/api/app/control/led", { action });
  }

  setLampEffect(
    effect: string,
    speed?: number,
    color?: string,
    rgb?: boolean,
    color2?: string,
    gradient?: boolean
  ) {
    return this.request("POST", "/api/app/control/lamp/effect", {
      effect,
      speed,
      color,
      rgb,
      color2,
      gradient,
    });
  }

  setAmbientSync(enabled: boolean) {
    return this.request("POST", "/api/app/control/lamp/ambient", { enabled });
  }

  setLampBpmSync(enabled: boolean) {
    return this.request("POST", "/api/app/control/lamp/bpm-sync", { enabled });
  }

  setBootLogo(title: string, sub: string, bitmap: string) {
    return this.request("POST", "/api/app/control/boot-logo", { title, sub, bitmap });
  }

  setGameMode(mode: number) {
    return this.request("POST", "/api/app/control/game/mode", { mode });
  }

  confirmAwake() {
    return this.request("POST", "/api/app/control/alarm/confirm-awake", {});
  }

  getNotifications(since = 0) {
    return this.request("GET", `/api/app/control/notifications?since=${encodeURIComponent(String(since))}`);
  }

  sendTestNotification(title?: string, body?: string) {
    return this.request("POST", "/api/app/control/notify/test", { title, body });
  }

  getOtaStatus() {
    return this.request("GET", "/api/app/control/ota/status");
  }

  async uploadOtaFirmware(file: File, version: string, autoFlash = false): Promise<ApiResult<any>> {
    const url = `${this.getRequestBaseUrl()}/api/app/control/ota/upload?version=${encodeURIComponent(version)}&flash=${autoFlash ? "1" : "0"}`;
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/octet-stream",
      "X-Filename": file.name,
    };
    if (this.cfg.deviceToken) {
      headers["Authorization"] = `Bearer ${this.cfg.deviceToken}`;
    }
    try {
      const buf = await file.arrayBuffer();
      const res = await fetch(url, { method: "POST", headers, body: buf });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: res.status, error: data?.error?.code || `HTTP ${res.status}`, data };
      return { ok: true, status: res.status, data };
    } catch (e: any) {
      return { ok: false, status: 0, error: e?.message || "Upload failed" };
    }
  }

  flashOtaFirmware() {
    return this.request("POST", "/api/app/control/ota/flash", {});
  }

  checkAndPullOtaUpdate(autoPull = true, autoFlash = true, force = false) {
    return this.request("POST", "/api/app/control/ota/check-update", {
      auto_pull: autoPull,
      auto_flash: autoFlash,
      force,
    });
  }

  // Google Calendar
  getCalendarStatus() {
    return this.request<CalendarStatus>("GET", "/api/app/calendar/status");
  }

  syncCalendar() {
    return this.request<CalendarStatus>("POST", "/api/app/calendar/sync", {});
  }

  updateCalendarConfig(payload: {
    ical_url?: string;
    google_client_id?: string;
    google_client_secret?: string;
    google_redirect_uri?: string;
    selected_calendar_id?: string;
    selected_calendar_ids?: string[];
  }) {
    return this.request<CalendarStatus>("POST", "/api/app/calendar/config", payload);
  }

  quickAddCalendarEvent(text: string) {
    return this.request<CalendarStatus>("POST", "/api/app/calendar/quick-add", { text });
  }

  startCalendarOAuth() {
    return this.request<{ success: boolean; auth_url: string }>(
      "POST",
      "/api/app/calendar/oauth/start",
      {}
    );
  }

  disconnectCalendarOAuth() {
    return this.request<CalendarStatus>("POST", "/api/app/calendar/oauth/disconnect", {});
  }

  aiSyncTkbToCalendar(weekOffset = 0, useAi = true) {
    return this.request("POST", "/api/app/calendar/ai-sync-tkb", {
      week_offset: weekOffset,
      use_ai: useAi,
    });
  }

  createCalendarEvent(payload: {
    title: string;
    date: string;
    start_time: string;
    end_time: string;
    all_day: boolean;
    location: string;
  }) {
    return this.request<CalendarStatus>("POST", "/api/app/calendar/events", payload);
  }

  deleteCalendarEvent(eventId: string, calendarId?: string) {
    const q = calendarId ? `?calendar_id=${encodeURIComponent(calendarId)}` : "";
    return this.request<CalendarStatus>(
      "DELETE",
      `/api/app/calendar/events/${encodeURIComponent(eventId)}${q}`
    );
  }

  // Timetable
  getTimetableToday() {
    return this.request("GET", "/api/app/control/timetable/today", undefined, Boolean(this.cfg.deviceToken));
  }

  // Focus Mode
  getFocusStatus() {
    return this.request("GET", "/api/focus/status");
  }

  getFocusSession() {
    return this.request("GET", "/api/focus/session");
  }

  getFocusHistory() {
    return this.request("GET", "/api/focus/history");
  }

  classifyUrl(url: string, language = "vi", title?: string) {
    return this.request("POST", "/api/focus/classify-url", {
      url,
      language,
      title,
    });
  }

  enableFocus(durationMinutes: number, reason: string) {
    return this.request("POST", "/api/focus/enable", {
      duration_minutes: durationMinutes,
      reason,
      session_type: "timed",
      language: this.cfg.language,
    });
  }

  startPomodoroTimer(duration: string, note: string) {
    return this.request("POST", "/api/app/control/timer/start", { duration, note });
  }

  createFocusChallenge() {
    return this.request("POST", "/api/focus/challenge", {
      language: this.cfg.language,
    });
  }

  verifyFocusChallenge(challengeId: string, answer: number | string) {
    return this.request("POST", "/api/focus/verify", {
      challenge_id: challengeId,
      answer: Number(answer),
    });
  }

  // Spotify
  getSpotifyStatus() {
    return this.request("GET", "/api/app/spotify/status", undefined, Boolean(this.cfg.deviceToken));
  }

  spotifyPlayback(command: "play" | "pause" | "next" | "prev") {
    return this.request("POST", "/api/app/spotify/playback", { command });
  }

  setSpotifyVolume(volume: number) {
    return this.request("POST", "/api/app/spotify/volume", { volume });
  }

  // Notes & Countdowns & Quotes
  getNotes() {
    return this.request("GET", "/api/app/control/notes");
  }

  createNote(text: string, color = "#38BDF8") {
    return this.request("POST", "/api/app/control/notes", { text, content: text, color });
  }

  deleteNote(id: string) {
    return this.request("DELETE", `/api/app/control/notes/${encodeURIComponent(id)}`);
  }

  pinNote(id: string) {
    return this.request("POST", `/api/app/control/notes/${encodeURIComponent(id)}/pin`, {});
  }

  unpinNote() {
    return this.request("POST", "/api/app/control/notes/unpin", {});
  }

  getCountdowns() {
    return this.request("GET", "/api/app/control/countdowns");
  }

  createCountdown(title: string, targetDate: string) {
    return this.request("POST", "/api/app/control/countdowns", {
      title,
      name: title,
      target_date: targetDate,
    });
  }

  deleteCountdown(id: string) {
    return this.request("DELETE", `/api/app/control/countdowns/${encodeURIComponent(id)}`);
  }

  pinCountdown(id: string) {
    return this.request("POST", `/api/app/control/countdowns/${encodeURIComponent(id)}/pin`, {});
  }

  generateQuote(topic: string, pin = true) {
    return this.request("POST", "/api/app/control/quote/generate", {
      topic,
      limit: 75,
      pin,
    });
  }

  // Alarms, Buzz, Morse, Melodies
  getActiveAlarm() {
    return this.request("GET", "/api/app/control/alarm/active");
  }

  solveActiveAlarm(sessionId: string, answer: number) {
    return this.request("POST", "/api/app/control/alarm/solve", {
      session_id: sessionId,
      answer,
    });
  }

  cancelActiveAlarm(sessionId?: string) {
    return this.request("POST", "/api/app/control/alarm/cancel", {
      session_id: sessionId,
    });
  }

  emergencyStopAlarm() {
    return this.request("POST", "/api/app/control/alarm/emergency-stop", {});
  }

  getAlarms() {
    return this.request("GET", "/api/app/control/alarms");
  }

  createAlarm(payload: {
    time: string;
    label: string;
    enabled: boolean;
    repeat_days?: string[];
  }) {
    return this.request("POST", "/api/app/control/alarms", payload);
  }

  updateAlarm(id: string, payload: Record<string, unknown>) {
    return this.request("PUT", `/api/app/control/alarms/${encodeURIComponent(id)}`, payload);
  }

  toggleAlarm(id: string, enabled: boolean) {
    return this.request("POST", `/api/app/control/alarms/${encodeURIComponent(id)}/toggle`, { enabled });
  }

  deleteAlarm(id: string) {
    return this.request("DELETE", `/api/app/control/alarms/${encodeURIComponent(id)}`);
  }

  buzz(duration = 250) {
    return this.request("POST", "/api/app/control/alarm/buzz", { duration });
  }

  playMorse(pattern: string, unitMs = 80, freq = 2400) {
    return this.request("POST", "/api/app/control/morse/play", {
      pattern,
      unit_ms: unitMs,
      freq,
    });
  }

  stopMorse() {
    return this.request("POST", "/api/app/control/morse/stop", {});
  }

  getMelodyPresets() {
    return this.request("GET", "/api/app/control/melody/presets");
  }

  playMelody(presetId: string) {
    return this.request("POST", "/api/app/control/melody/play", { preset_id: presetId });
  }

  playCustomMidi(midiBase64: string, filename: string, title?: string, selectedTracks?: number[]) {
    return this.request("POST", "/api/app/control/melody/play", {
      midi_base64: midiBase64,
      filename,
      title: title || filename,
      selected_tracks: selectedTracks,
    });
  }

  playMelodyNotes(title: string, notes: number[][]) {
    return this.request("POST", "/api/app/control/melody/play", { title, notes });
  }

  async inspectMidiFile(file: File): Promise<ApiResult<any>> {
    const url = `${this.getRequestBaseUrl()}/api/app/control/melody/inspect`;
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/octet-stream",
      "X-Filename": file.name,
    };
    if (this.cfg.deviceToken) headers["Authorization"] = `Bearer ${this.cfg.deviceToken}`;
    try {
      const buf = await file.arrayBuffer();
      const res = await fetch(url, { method: "POST", headers, body: buf });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: res.status, error: data?.error?.code || `HTTP ${res.status}`, data };
      return { ok: true, status: res.status, data };
    } catch (e: any) {
      return { ok: false, status: 0, error: e?.message || "Inspect failed" };
    }
  }

  getMelodyLibrary() {
    return this.request("GET", "/api/app/control/melody/library");
  }

  saveMelodyToLibrary(name: string, notes: number[][], source = "piano") {
    return this.request("POST", "/api/app/control/melody/library", { name, notes, source });
  }

  deleteSavedMelody(id: string) {
    return this.request("DELETE", `/api/app/control/melody/library/${encodeURIComponent(id)}`);
  }

  playSavedMelody(id: string) {
    return this.request("POST", `/api/app/control/melody/library/${encodeURIComponent(id)}/play`, {});
  }

  getMorningBriefing() {
    return this.request("GET", "/api/app/control/briefing");
  }

  getSpotifyStats() {
    return this.request("GET", "/api/app/spotify/stats");
  }

  sendAiCopilotMessage(message: string) {
    return this.request("POST", "/api/app/ai/chat", { message });
  }

  exportBackup() {
    return this.request("GET", "/api/app/control/backup");
  }

  restoreBackup(backup: Record<string, unknown>) {
    return this.request("POST", "/api/app/control/restore", { backup });
  }

  getSseStreamUrl() {
    return `${this.getRequestBaseUrl()}/api/app/stream?token=${encodeURIComponent(this.cfg.deviceToken)}`;
  }

  getPublicBadgeUrl() {
    return `${DEFAULT_API_URL}/api/public/badge.svg`;
  }

  stopMelody() {
    return this.request("POST", "/api/app/control/melody/stop", {});
  }

  // Weather & Devices
  getWeatherForecast(city?: string) {
    const q = city ? `?city=${encodeURIComponent(city)}` : "";
    return this.request("GET", `/api/app/control/weather/forecast${q}`, undefined, Boolean(this.cfg.deviceToken));
  }

  getDevices() {
    return this.request("GET", "/api/focus/devices");
  }

  renameDevice(id: string, name: string) {
    return this.request("POST", `/api/app/control/device/${encodeURIComponent(id)}/rename`, { name });
  }

  getSelectedDisplayDevice() {
    return this.request("GET", "/api/app/control/device/selected");
  }

  setSelectedDisplayDevice(deviceId: string) {
    return this.request("POST", "/api/app/control/device/selected", { device_id: deviceId });
  }

  revokeDevice(deviceId: string) {
    return this.request("POST", "/api/focus/devices/revoke", { device_id: deviceId });
  }

  deleteDevice(deviceId: string) {
    return this.request("DELETE", `/api/focus/devices/${encodeURIComponent(deviceId)}`);
  }

  unpairSelf() {
    return this.request("POST", "/api/focus/unpair", {});
  }

  // v2.3.0 Extensions (#1, #11, #16, #17, #18, #57, #69, #75, #102, #132, #140)
  async uploadTimetableExcel(file: File): Promise<ApiResult<any>> {
    const url = `${this.getRequestBaseUrl()}/api/app/control/timetable/upload-excel`;
    const form = new FormData();
    form.append("file", file);
    const headers: Record<string, string> = {};
    if (this.cfg.deviceToken) headers["Authorization"] = `Bearer ${this.cfg.deviceToken}`;
    try {
      const res = await fetch(url, { method: "POST", headers, body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, status: res.status, error: data?.error?.code || data?.error || `HTTP ${res.status}`, data };
      return { ok: true, status: res.status, data };
    } catch (e: any) {
      return { ok: false, status: 0, error: e?.message || "Upload failed" };
    }
  }

  clearCustomTimetable() {
    return this.request("DELETE", "/api/app/control/timetable/custom");
  }

  getTimetableStats() {
    return this.request("GET", "/api/app/control/timetable/stats");
  }

  getFormulas() {
    return this.request("GET", "/api/app/control/formulas", undefined, false);
  }

  toggleCalendarHoliday(date: string, isHoliday?: boolean) {
    return this.request("POST", "/api/app/control/calendar/holiday", {
      date,
      is_holiday: isHoliday,
    });
  }

  getWeatherAqi(city?: string) {
    const q = city ? `?city=${encodeURIComponent(city)}` : "";
    return this.request("GET", `/api/app/control/weather/aqi${q}`, undefined, false);
  }

  captureStationScreenshot() {
    return this.request("POST", "/api/app/control/screenshot/capture", {});
  }

  getLatestScreenshotUrl() {
    return `${this.getRequestBaseUrl()}/api/app/control/screenshot/latest?t=${Date.now()}`;
  }

  syncGithubStats(username?: string) {
    return this.request("POST", "/api/app/control/github/sync", username ? { username } : {});
  }

  confirmAwakeCaptcha(captcha?: string) {
    return this.request("POST", "/api/app/control/alarm/confirm-awake", captcha ? { captcha } : {});
  }

  setAntiOversleepConfig(payload: { enabled?: boolean; delay_sec?: number; level?: number }) {
    return this.request("POST", "/api/app/control/alarm/anti-oversleep", payload);
  }

  getSpotifyQueue() {
    return this.request("GET", "/api/app/spotify/queue");
  }

  getSpotifyDevices() {
    return this.request("GET", "/api/app/spotify/devices");
  }

  transferSpotifyDevice(deviceId: string) {
    return this.request("POST", "/api/app/spotify/transfer", { device_id: deviceId });
  }

  getSpotifyHistory() {
    return this.request("GET", "/api/app/spotify/history");
  }

  addCustomFormula(payload: { subject: string; title: string; formula: string; note?: string }) {
    return this.request("POST", "/api/app/control/formulas/custom", payload);
  }

  deleteCustomFormula(id: string) {
    return this.request("DELETE", `/api/app/control/formulas/custom/${id}`);
  }

  getTeachers() {
    return this.request("GET", "/api/app/timetable/teachers");
  }

  addTeacher(payload: { name: string; subject: string; phone?: string; zalo?: string; email?: string; note?: string }) {
    return this.request("POST", "/api/app/timetable/teachers", payload);
  }

  deleteTeacher(id: string) {
    return this.request("DELETE", `/api/app/timetable/teachers/${id}`);
  }

  getNotesExportUrl() {
    return `${this.getRequestBaseUrl()}/api/app/control/notes/export`;
  }

  checkTomorrowAlarm() {
    return this.request("GET", "/api/app/control/alarm/check-tomorrow", undefined, false);
  }

  getGithubRepos() {
    return this.request("GET", "/api/app/github/repos");
  }

  addGithubRepo(repo: string) {
    return this.request("POST", "/api/app/github/repos", { repo });
  }

  deleteGithubRepo(repo: string) {
    return this.request("DELETE", "/api/app/github/repos", { repo });
  }

  getSerialLogs() {
    return this.request("GET", "/api/app/station/serial-logs");
  }

  getChangelog() {
    return this.request("GET", "/api/app/changelog", undefined, false);
  }

  getPhoneBattery() {
    return this.request("GET", "/api/app/device/battery", undefined, false);
  }
}
