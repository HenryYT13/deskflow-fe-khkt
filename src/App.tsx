import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlarmClock,
  BatteryCharging,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CloudSun,
  Disc3,
  Globe,
  GraduationCap,
  Link2,
  Menu,
  Monitor,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  StickyNote,
  Timer,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { AiCopilotWidget } from "./components/AiCopilotWidget";
import { CommandPalette, NavItemDef } from "./components/CommandPalette";
import { DeskFlowLogo } from "./components/DeskFlowLogo";
import { ChangelogModal, OnboardingTourModal, ThemeSwitcherBar } from "./components/V24Modals";
import { PairingModal } from "./components/PairingModal";
import { DeskFlowClient, StoredConfig, loadConfig, saveConfig } from "./lib/api";
import { CalendarPage } from "./pages/CalendarPage";
import { OverviewPage } from "./pages/OverviewPage";
import { StationPage } from "./pages/StationPage";
import {
  AlarmsPage,
  DevicesSettingsPage,
  FocusPage,
  NotesCountdownsPage,
  SpotifyPage,
  TimetablePage,
  WeatherPage,
} from "./pages/WorkspacePages";

type PageId =
  | "overview"
  | "station"
  | "calendar"
  | "tkb"
  | "focus"
  | "spotify"
  | "alarms"
  | "notes"
  | "weather"
  | "settings";

interface SidebarNavItem extends NavItemDef {
  id: PageId;
  icon: typeof Activity;
}

const NAV_GROUPS: { groupVi: string; groupEn: string; items: SidebarNavItem[] }[] = [
  {
    groupVi: "Tổng quan",
    groupEn: "Overview",
    items: [
      {
        id: "overview",
        labelVi: "Thống kê",
        labelEn: "Overview",
        groupVi: "Tổng quan",
        groupEn: "Overview",
        icon: Activity,
      },
      {
        id: "station",
        labelVi: "ESP32 Station",
        labelEn: "ESP32 Station",
        groupVi: "Tổng quan",
        groupEn: "Overview",
        icon: Monitor,
      },
    ],
  },
  {
    groupVi: "Lịch & Học tập",
    groupEn: "Schedule & Study",
    items: [
      {
        id: "calendar",
        labelVi: "Google Calendar",
        labelEn: "Google Calendar",
        groupVi: "Lịch & Học tập",
        groupEn: "Schedule & Study",
        icon: CalendarDays,
      },
      {
        id: "tkb",
        labelVi: "Thời khóa biểu",
        labelEn: "Timetable",
        groupVi: "Lịch & Học tập",
        groupEn: "Schedule & Study",
        icon: GraduationCap,
      },
      {
        id: "focus",
        labelVi: "Focus & Chặn web",
        labelEn: "Focus & Blocker",
        groupVi: "Lịch & Học tập",
        groupEn: "Schedule & Study",
        icon: Timer,
      },
    ],
  },
  {
    groupVi: "Tiện ích & Media",
    groupEn: "Media & Tools",
    items: [
      {
        id: "spotify",
        labelVi: "Spotify Player",
        labelEn: "Spotify Player",
        groupVi: "Tiện ích & Media",
        groupEn: "Media & Tools",
        icon: Disc3,
      },
      {
        id: "alarms",
        labelVi: "Báo thức & Morse",
        labelEn: "Alarms & Morse",
        groupVi: "Tiện ích & Media",
        groupEn: "Media & Tools",
        icon: AlarmClock,
      },
      {
        id: "notes",
        labelVi: "Ghi chú & Đếm ngược",
        labelEn: "Notes & Countdowns",
        groupVi: "Tiện ích & Media",
        groupEn: "Media & Tools",
        icon: StickyNote,
      },
      {
        id: "weather",
        labelVi: "Thời tiết",
        labelEn: "Weather",
        groupVi: "Tiện ích & Media",
        groupEn: "Media & Tools",
        icon: CloudSun,
      },
    ],
  },
  {
    groupVi: "Hệ thống",
    groupEn: "System",
    items: [
      {
        id: "settings",
        labelVi: "Thiết bị & Kết nối",
        labelEn: "Devices & Settings",
        groupVi: "Hệ thống",
        groupEn: "System",
        icon: Settings,
      },
    ],
  },
];

const FLAT_NAV_ITEMS: SidebarNavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const PAGE_PATHS: Record<PageId, string> = {
  overview: "/",
  station: "/station",
  calendar: "/calendar",
  tkb: "/tkb",
  focus: "/focus",
  spotify: "/spotify",
  alarms: "/alarms",
  notes: "/notes",
  weather: "/weather",
  settings: "/settings",
};

function resolvePageFromLocation(): PageId {
  if (typeof window === "undefined") return "overview";
  const clean = window.location.pathname.replace(/\/+$/, "") || "/";
  if (clean === "/" || clean === "/overview") return "overview";
  const found = (Object.keys(PAGE_PATHS) as PageId[]).find(
    (k) => PAGE_PATHS[k] === clean
  );
  return found || "overview";
}

export default function App() {
  const [config, setConfig] = useState<StoredConfig>(() => loadConfig());
  const [activePage, setActivePageState] = useState<PageId>(() => resolvePageFromLocation());

  const setActivePage = useCallback((nextPage: PageId) => {
    setActivePageState(nextPage);
    const targetPath = PAGE_PATHS[nextPage] || "/";
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ page: nextPage }, "", targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActivePageState(resolvePageFromLocation());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [rangeFilter, setRangeFilter] = useState<"today" | "week" | "month">("month");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [pairOpen, setPairOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; isErr?: boolean } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(() => !localStorage.getItem("df_tour_done"));
  const [backendOnline, setBackendOnline] = useState<boolean>(true);

  const [statusData, setStatusData] = useState<any>(null);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [clockConfig, setClockConfig] = useState<any>(null);
  const [calStatus, setCalStatus] = useState<any>(null);
  const [timetable, setTimetable] = useState<any>(null);
  const [focusState, setFocusState] = useState<any>(null);
  const [spotify, setSpotify] = useState<any>(null);
  const [notes, setNotes] = useState<any[]>([]);
  const [countdowns, setCountdowns] = useState<any[]>([]);
  const [alarms, setAlarms] = useState<any[]>([]);
  const [weather, setWeather] = useState<any>(null);
  const [devices, setDevices] = useState<any[]>([]);
  const [selectedDevId, setSelectedDevId] = useState<string>("");
  const [activeAlarmGlobal, setActiveAlarmGlobal] = useState<any>(null);
  const [lastNotifTs, setLastNotifTs] = useState<number>(() => Date.now() / 1000 - 30);

  const isVi = config.language !== "en";

  const showToast = useCallback((msg: string, isErr = false) => {
    setToast({ msg, isErr });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleUnauthorized = useCallback(() => {
    setConfig((prev) => {
      if (!prev.deviceToken) return prev;
      const next: StoredConfig = {
        ...prev,
        deviceToken: "",
        deviceId: "",
        scopes: [],
      };
      saveConfig(next);
      return next;
    });
  }, []);

  const client = useMemo(
    () => new DeskFlowClient(config, handleUnauthorized),
    [config, handleUnauthorized]
  );

  const updateConfig = useCallback((next: StoredConfig) => {
    saveConfig(next);
    setConfig(next);
  }, []);

  const refreshAll = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      const health = await client.checkHealth();
      setBackendOnline(health.ok);

      if (!config.deviceToken) {
        if (!silent) setRefreshing(false);
        return;
      }

      try {
        const [
          rStatus,
          rSettings,
          rClock,
          rCal,
          rTkb,
          rFocus,
          rSpotify,
          rNotes,
          rCountdowns,
          rAlarms,
          rWeather,
          rDevices,
          rSelectedDev,
          rActiveAlarm,
          rNotifs,
        ] = await Promise.all([
          client.getSystemStatus(),
          client.getSettings(),
          client.getClockStyle(),
          client.getCalendarStatus(),
          client.getTimetableToday(),
          client.getFocusStatus(),
          client.getSpotifyStatus(),
          client.getNotes(),
          client.getCountdowns(),
          client.getAlarms(),
          client.getWeatherForecast(),
          client.getDevices(),
          client.getSelectedDisplayDevice(),
          client.getActiveAlarm(),
          client.getNotifications(lastNotifTs),
        ]);

        if (rStatus.ok && rStatus.data) setStatusData(rStatus.data.data ?? rStatus.data);
        if (rSettings.ok && rSettings.data) setSettingsData(rSettings.data.data ?? rSettings.data);
        if (rClock.ok && rClock.data) setClockConfig(rClock.data.data ?? rClock.data);
        if (rCal.ok && rCal.data) setCalStatus(rCal.data);
        if (rTkb.ok && rTkb.data) setTimetable(rTkb.data.data ?? rTkb.data);
        if (rFocus.ok && rFocus.data) setFocusState(rFocus.data);
        if (rSpotify.ok && rSpotify.data) setSpotify(rSpotify.data);
        if (rNotes.ok && rNotes.data) setNotes(rNotes.data.notes || rNotes.data.data || []);
        if (rCountdowns.ok && rCountdowns.data) setCountdowns(rCountdowns.data.countdowns || rCountdowns.data.data || []);
        if (rAlarms.ok && rAlarms.data) setAlarms(rAlarms.data.alarms || []);
        if (rWeather.ok && rWeather.data) setWeather(rWeather.data);
        if (rDevices.ok && rDevices.data) setDevices(rDevices.data.devices || []);
        if (rSelectedDev.ok && rSelectedDev.data) {
          setSelectedDevId(rSelectedDev.data.device_id || "");
        }
        if (rActiveAlarm.ok && rActiveAlarm.data) {
          setActiveAlarmGlobal(rActiveAlarm.data);
        }
        if (rNotifs.ok && rNotifs.data?.notifications?.length) {
          let maxTs = lastNotifTs;
          for (const n of rNotifs.data.notifications) {
            if (n.timestamp > maxTs) maxTs = n.timestamp;
            showToast(`${n.title}: ${n.body}`);
            if (typeof Notification !== "undefined" && Notification.permission === "granted") {
              try {
                new Notification(n.title || "DeskFlow", { body: n.body });
              } catch {
                // ignore
              }
            }
          }
          setLastNotifTs(maxTs);
        }
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [client, config.deviceToken]
  );

  useEffect(() => {
    void refreshAll(false);
    const id = window.setInterval(() => {
      void refreshAll(true);
    }, 8000);

    let es: EventSource | null = null;
    if (config.deviceToken) {
      try {
        es = new EventSource(client.getSseStreamUrl());
        es.addEventListener("snapshot", (ev: any) => {
          try {
            const parsed = JSON.parse(ev.data);
            if (parsed.status) setStatusData((prev: any) => ({ ...(prev || {}), ...parsed.status }));
            if (parsed.settings) setSettingsData(parsed.settings);
          } catch {
            // ignore parse error
          }
        });
        es.addEventListener("notification", (ev: any) => {
          try {
            const parsed = JSON.parse(ev.data);
            if (parsed?.title) showToast(`${parsed.title}: ${parsed.body || ""}`);
          } catch {
            // ignore
          }
        });
      } catch {
        // fallback polling already active
      }
    }

    return () => {
      window.clearInterval(id);
      if (es) es.close();
    };
  }, [refreshAll, config.deviceToken, client, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handlePaired = (data: {
    device_token: string;
    device_id: string;
    device_name?: string;
    scopes?: string[];
  }) => {
    const next: StoredConfig = {
      ...config,
      deviceToken: data.device_token,
      deviceId: data.device_id,
      deviceName: data.device_name || config.deviceName || "DeskFlow Web",
      scopes: data.scopes || [],
    };
    updateConfig(next);
    setPairOpen(false);
    showToast(isVi ? "Đã ghép nối thành công!" : "Device paired!");
  };

  const handleSwitchEspView = async (view: string) => {
    const res = await client.switchDisplayView(view);
    if (res.ok) {
      showToast(
        isVi ? `Đã chuyển màn hình ESP32 -> ${view}` : `ESP32 switched -> ${view}`
      );
      void refreshAll(true);
    } else {
      showToast(res.error || "Failed to switch ESP32 view", true);
    }
  };

  const activeNav = FLAT_NAV_ITEMS.find((i) => i.id === activePage) || FLAT_NAV_ITEMS[0];
  const espOnline = Boolean(
    statusData?.station?.online ??
      statusData?.station?.connected ??
      statusData?.esp_connected
  );
  const rawBattery = statusData?.station?.battery_pct ?? statusData?.battery_pct;
  const batteryPct = typeof rawBattery === "number" ? rawBattery : null;

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Header - crisp white logo & wordmark per user request */}
        <div
          className={`flex h-14 items-center border-b border-[#1D1D22] ${
            compact ? "justify-center px-2" : "px-4"
          }`}
        >
          <button
            onClick={() => {
              setActivePage("overview");
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2.5 text-left transition hover:opacity-90"
          >
            <DeskFlowLogo size={28} />
            {!compact && (
              <span className="text-[17px] font-bold tracking-tight text-white">
                deskflow
              </span>
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="mt-3 space-y-5 px-2.5">
          {NAV_GROUPS.map((group) => (
            <div key={group.groupEn}>
              {!compact && (
                <div className="mb-1.5 px-2.5 text-[11px] font-medium tracking-wide text-zinc-500">
                  {isVi ? group.groupVi : group.groupEn}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActivePage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      title={isVi ? item.labelVi : item.labelEn}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition ${
                        active
                          ? "bg-[#19191E] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                          : "text-zinc-400 hover:bg-[#141418] hover:text-zinc-200"
                      } ${compact ? "justify-center px-2" : ""}`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-white" : "text-zinc-500"
                        }`}
                      />
                      {!compact && (
                        <span className="truncate">
                          {isVi ? item.labelVi : item.labelEn}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Device / Account Pill */}
      <div className="border-t border-[#1D1D22] p-2.5">
        {compact ? (
          <button
            onClick={() => setPairOpen(true)}
            title={config.deviceToken ? config.deviceName : "Pair device"}
            className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-[#222226] bg-[#111114] text-xs font-semibold text-white hover:border-zinc-600"
          >
            {config.deviceToken ? "DF" : <Link2 className="h-4 w-4" />}
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#222226] bg-[#111114] px-2.5 py-2">
            <button
              onClick={() => setActivePage("settings")}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1C1C22] text-xs font-semibold text-white">
                {config.deviceToken
                  ? (config.deviceName || "DF").slice(0, 2).toUpperCase()
                  : "--"}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-medium text-zinc-100">
                    {config.deviceToken
                      ? config.deviceName || "DeskFlow Web"
                      : isVi
                      ? "Chưa ghép nối"
                      : "Unpaired"}
                  </span>
                  <span className="rounded bg-[#1F1F25] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-300">
                    {config.deviceToken ? "LIVE" : "GUEST"}
                  </span>
                </div>
                <div className="truncate font-mono text-[11px] text-zinc-500">
                  {config.apiUrl.replace(/^https?:\/\//, "")}
                </div>
              </div>
            </button>
            <button
              onClick={() => setPairOpen(true)}
              title={isVi ? "Ghép nối thiết bị" : "Pair device"}
              className="rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090B] text-zinc-100">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#1D1D22] bg-[#0D0D10] transition-all duration-200 lg:block ${
          sidebarCollapsed ? "w-[68px]" : "w-[236px]"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(sidebarCollapsed)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-[#1D1D22] bg-[#0D0D10]">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3.5 rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar matching reference layout */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#1D1D22] bg-[#09090B]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-[#222226] bg-[#111114] p-1.5 text-zinc-400 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden rounded-lg border border-[#222226] bg-[#111114] p-1.5 text-zinc-400 hover:text-white lg:inline-flex"
              title={isVi ? "Thu gọn sidebar" : "Toggle sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-[#222226] bg-[#111114] px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200 sm:w-52"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <span className="hidden truncate sm:inline">
                {isVi ? "Tìm kiếm tính năng..." : "Search features..."}
              </span>
              <kbd className="ml-auto hidden rounded bg-[#1C1C22] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
                ⌘K
              </kbd>
            </button>

            <div className="hidden h-4 w-px bg-[#222226] md:block" />

            <div className="hidden items-center gap-1.5 text-xs md:flex">
              <span className="text-zinc-500">Dashboard</span>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-600" />
              <span className="font-medium text-white">
                {isVi ? activeNav.labelVi : activeNav.labelEn}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live ESP32 & Battery Pill (styled like the green status pill in screenshot) */}
            <button
              onClick={() => setActivePage("station")}
              className="flex items-center gap-2 rounded-lg border border-[#222226] bg-[#111114] px-2.5 py-1.5 text-xs transition hover:border-zinc-700"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  !backendOnline
                    ? "bg-rose-500"
                    : espOnline
                    ? "bg-emerald-500"
                    : "bg-amber-500"
                }`}
              />
              <span className="hidden text-zinc-400 sm:inline">ESP32:</span>
              <span className="font-semibold text-white">
                {!config.deviceToken
                  ? isVi
                    ? "Chưa pair"
                    : "Unpaired"
                  : espOnline
                  ? "Online"
                  : "Standby"}
              </span>
              {batteryPct !== null && (
                <span className="hidden items-center gap-1 border-l border-[#222226] pl-2 text-zinc-400 md:inline-flex">
                  <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="font-mono text-zinc-200">{batteryPct}%</span>
                </span>
              )}
            </button>

            {/* Pair Button */}
            {!config.deviceToken && (
              <button
                onClick={() => setPairOpen(true)}
                className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#09090B] transition hover:bg-zinc-200"
              >
                <Link2 className="h-3.5 w-3.5" />
                {isVi ? "Ghép nối" : "Pair"}
              </button>
            )}

            {/* Language Switch */}
            <button
              onClick={() =>
                updateConfig({ ...config, language: isVi ? "en" : "vi" })
              }
              className="flex items-center gap-1 rounded-lg border border-[#222226] bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              title="VI / EN"
            >
              <Globe className="h-3.5 w-3.5 text-zinc-400" />
              <span>{isVi ? "VI" : "EN"}</span>
            </button>

            <ThemeSwitcherBar />
            <button
              onClick={() => setChangelogOpen(true)}
              className="rounded-lg border border-[#222226] bg-[#111114] px-2 py-1 text-[11px] font-medium text-cyan-400 hover:border-cyan-500/40"
              title="Changelog v2.4.0 (#397)"
            >
              v2.4.0
            </button>
            <button
              onClick={() => setTourOpen(true)}
              className="rounded-lg border border-[#222226] bg-[#111114] px-2 py-1 text-[11px] font-medium text-zinc-300 hover:border-zinc-700"
              title="Onboarding Tour (#499)"
            >
              ?
            </button>

            {/* Refresh */}
            <button
              onClick={() => void refreshAll(false)}
              className="flex items-center justify-center rounded-lg border border-[#222226] bg-[#111114] p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-white"
              title={isVi ? "Làm mới dữ liệu" : "Refresh data"}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-white" : ""}`}
              />
            </button>
          </div>
        </header>

        {/* Unpaired Banner */}
        {!config.deviceToken && (
          <div className="border-b border-[#222226] bg-[#111114] px-4 py-3 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs text-zinc-300">
                {backendOnline ? (
                  <Wifi className="h-4 w-4 text-emerald-400" />
                ) : (
                  <WifiOff className="h-4 w-4 text-rose-400" />
                )}
                <span>
                  {isVi
                    ? `API ${config.apiUrl} ${
                        backendOnline ? "đang hoạt động" : "không phản hồi"
                      }. Hãy ghép nối thiết bị (mã 8 ký tự hoặc QR từ app/extension DeskFlow) để tải dữ liệu thực.`
                    : `API ${config.apiUrl} is ${
                        backendOnline ? "online" : "offline"
                      }. Pair this browser with your 8-char DeskFlow pairing code to load live data.`}
                </span>
              </div>
              <button
                onClick={() => setPairOpen(true)}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#09090B] hover:bg-zinc-200"
              >
                {isVi ? "Nhập mã ghép nối" : "Enter Pairing Code"}
              </button>
            </div>
          </div>
        )}

        {/* Urgent Global Alarm / Anti-Oversleep Wakeup Banner */}
        {(activeAlarmGlobal?.active || activeAlarmGlobal?.wakeup_pending) && (
          <div className="border-b border-amber-500/40 bg-amber-500/15 px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-200">
                {activeAlarmGlobal?.active
                  ? `${isVi ? "Báo thức đang reo" : "Alarm Ringing"}: ${activeAlarmGlobal.question}`
                  : isVi
                  ? "Chống ngủ lại: Bấm xác nhận bạn đã dậy trong 45s!"
                  : "Wake-up Check: Confirm you are awake!"}
              </span>
              <div className="flex gap-2">
                {activeAlarmGlobal?.wakeup_pending && (
                  <button
                    onClick={() => client.confirmAwake().then(() => void refreshAll(true))}
                    className="rounded-lg bg-amber-400 px-3 py-1 font-bold text-black hover:bg-amber-300"
                  >
                    {isVi ? "Tôi đã dậy!" : "I'm Awake!"}
                  </button>
                )}
                {activeAlarmGlobal?.active && (
                  <button
                    onClick={() => setActivePage("alarms")}
                    className="rounded-lg bg-white px-3 py-1 font-semibold text-black"
                  >
                    {isVi ? "Giải toán tắt" : "Solve Alarm"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main View */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <div key={activePage} className="df-page-enter">
          {activePage === "overview" && (
            <OverviewPage
              isVi={isVi}
              rangeFilter={rangeFilter}
              setRangeFilter={setRangeFilter}
              statusData={statusData}
              calStatus={calStatus}
              timetable={timetable}
              spotify={spotify}
              focusState={focusState}
              onNavigate={(p) => setActivePage(p as PageId)}
              onSwitchEspView={handleSwitchEspView}
            />
          )}

          {activePage === "station" && (
            <StationPage
              isVi={isVi}
              client={client}
              statusData={statusData}
              clockConfig={clockConfig}
              settings={settingsData}
              onRefresh={() => void refreshAll(true)}
              onToast={showToast}
            />
          )}

          {activePage === "calendar" && (
            <CalendarPage
              isVi={isVi}
              client={client}
              calStatus={calStatus}
              onUpdated={() => void refreshAll(true)}
              onToast={showToast}
            />
          )}

          {activePage === "tkb" && (
            <TimetablePage
              isVi={isVi}
              timetable={timetable}
              client={client}
              onToast={showToast}
            />
          )}

          {activePage === "focus" && (
            <FocusPage
              isVi={isVi}
              client={client}
              focusState={focusState}
              onRefresh={() => void refreshAll(true)}
              onToast={showToast}
            />
          )}

          {activePage === "spotify" && (
            <SpotifyPage
              isVi={isVi}
              client={client}
              spotify={spotify}
              onRefresh={() => void refreshAll(true)}
              onToast={showToast}
            />
          )}

          {activePage === "notes" && (
            <NotesCountdownsPage
              isVi={isVi}
              client={client}
              notes={notes}
              countdowns={countdowns}
              onRefresh={() => void refreshAll(true)}
              onToast={showToast}
            />
          )}

          {activePage === "alarms" && (
            <AlarmsPage
              isVi={isVi}
              client={client}
              alarms={alarms}
              onRefresh={() => void refreshAll(true)}
              onToast={showToast}
            />
          )}

          {activePage === "weather" && (
            <WeatherPage isVi={isVi} weather={weather} client={client} />
          )}

          {activePage === "settings" && (
            <DevicesSettingsPage
              isVi={isVi}
              client={client}
              devices={devices}
              selectedDevId={selectedDevId}
              onRefresh={() => void refreshAll(true)}
              onUpdateConfig={updateConfig}
              onOpenPair={() => setPairOpen(true)}
              onToast={showToast}
            />
          )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <CommandPalette
        open={cmdOpen}
        items={FLAT_NAV_ITEMS}
        isVi={isVi}
        onSelect={(id) => {
          setActivePage(id as PageId);
          setCmdOpen(false);
        }}
        onClose={() => setCmdOpen(false)}
      />

      <PairingModal
        open={pairOpen}
        client={client}
        isVi={isVi}
        onClose={() => setPairOpen(false)}
        onPaired={handlePaired}
      />

      {/* AI Copilot Floating Chat (#73) */}
      {config.deviceToken && (
        <AiCopilotWidget
          isVi={isVi}
          client={client}
          onExecuted={() => void refreshAll(true)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="df-toast-enter fixed bottom-5 right-20 z-50 flex items-center gap-2 rounded-xl border border-[#2A2A30] bg-[#16161B] px-4 py-2.5 text-xs font-medium text-white shadow-2xl">
          {toast.isErr ? (
            <X className="h-4 w-4 shrink-0 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}
      <ChangelogModal open={changelogOpen} onClose={() => setChangelogOpen(false)} />
      <OnboardingTourModal open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
