import {
  CalendarDays,
  ChefHat,
  Clock,
  CloudSun,
  Monitor,
  Moon,
  Radio,
  SlidersHorizontal,
  StickyNote,
  Sun,
  SunMoon,
  Timer,
} from 'lucide-react';
import type { HubTimer, PageId, RadioStatus, ThemeMode } from '../types/hub';
import { formatTimerCompact } from '../utils/format';

interface NavTab {
  id: PageId;
  label: string;
  icon: typeof Clock;
}

const NAV_TABS: NavTab[] = [
  { id: 'clock', label: 'Clock', icon: Clock },
  { id: 'weather', label: 'Weather', icon: CloudSun },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'timers', label: 'Timers', icon: Timer },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
  { id: 'radio', label: 'Radio', icon: Radio },
];

interface BottomNavRailProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
  previewFrame: boolean;
  onTogglePreviewFrame: () => void;
  activeTimer: HubTimer | null;
  radioStationName?: string | null;
  radioStatus?: RadioStatus;
  weatherMode?: boolean;
  weatherPillBg?: string;
  weatherPillInk?: string;
}

export function BottomNavRail({
  activePage,
  onSelectPage,
  themeMode,
  onCycleTheme,
  onOpenSettings,
  previewFrame,
  onTogglePreviewFrame,
  activeTimer,
  radioStationName,
  radioStatus,
  weatherMode = false,
  weatherPillBg,
  weatherPillInk,
}: BottomNavRailProps) {
  const ThemeIcon = themeMode === 'auto' ? SunMoon : themeMode === 'day' ? Sun : Moon;
  const themeLabel =
    themeMode === 'auto' ? 'Auto theme' : themeMode === 'day' ? 'Day theme' : 'Warm night theme';

  const containerStyle = weatherMode
    ? {
        backgroundColor: 'rgba(12, 18, 28, 0.34)',
        borderTopColor: 'rgba(255, 255, 255, 0.14)',
      }
    : undefined;

  return (
    <nav
      aria-label="HearthHub pages"
      style={containerStyle}
      className={`relative z-30 flex h-[62px] shrink-0 items-center justify-between gap-2 px-3 backdrop-blur-md transition-colors duration-300 md:px-5 ${
        weatherMode
          ? 'border-t text-white'
          : 'border-t border-[var(--outline-subtle)] bg-[var(--nav-bg)] text-[var(--ink)]'
      }`}
    >
      {/* Left utility slot: active timer or live radio jump chip */}
      <div className="flex min-w-[44px] items-center gap-1.5">
        {activeTimer && activePage !== 'timers' ? (
          <button
            type="button"
            onClick={() => onSelectPage('timers')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 transition-transform active:scale-95 ${
              weatherMode
                ? 'bg-white/20 text-white'
                : 'bg-[#f6dfd6] text-[#5c2b1b] dark:bg-[#4c2e23] dark:text-[#fdd4c4]'
            }`}
            title="Jump to active timer"
          >
            <Timer className="h-3.5 w-3.5" />
            <span className="max-w-[72px] truncate hidden sm:inline">{activeTimer.label}</span>
            <span className="font-mono">
              {activeTimer.isComplete ? 'Done' : formatTimerCompact(activeTimer.remainingSeconds)}
            </span>
          </button>
        ) : radioStatus === 'playing' && radioStationName && activePage !== 'radio' ? (
          <button
            type="button"
            onClick={() => onSelectPage('radio')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95 ${
              weatherMode
                ? 'bg-white/20 text-white'
                : 'bg-[#fce2b8] text-[#452a05] dark:bg-[#493418] dark:text-[#fce7c0]'
            }`}
            title="Jump to live radio"
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="max-w-[88px] truncate hidden sm:inline">{radioStationName}</span>
          </button>
        ) : (
          <span className="hidden text-xs font-medium opacity-50 lg:inline whitespace-nowrap">
            HearthHub
          </span>
        )}
      </div>

      {/* Center Kitchen-Helper-style expanding pill tabs */}
      <div className="flex items-center justify-center gap-1 sm:gap-1.5">
        {NAV_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectPage(id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={label}
              style={
                isActive && weatherMode
                  ? { backgroundColor: weatherPillBg, color: weatherPillInk }
                  : undefined
              }
              className={`m3-spring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full transition-all duration-200 whitespace-nowrap shrink-0 active:scale-95 ${
                isActive
                  ? weatherMode
                    ? 'px-4 font-semibold shadow-sm'
                    : 'bg-[var(--nav-pill)] px-4 font-semibold text-[var(--nav-pill-ink)]'
                  : weatherMode
                    ? 'w-[44px] text-white/75 hover:bg-white/15 hover:text-white'
                    : 'w-[44px] text-[var(--nav-inactive)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="h-[19px] w-[19px] shrink-0" />
              {isActive && <span className="text-sm">{label}</span>}
            </button>
          );
        })}
      </div>

      {/* Right utilities: Theme cycle, desktop Nest Hub frame toggle, Cast & Settings */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onCycleTheme}
          title={themeLabel}
          aria-label={themeLabel}
          className={`inline-flex h-[42px] w-[42px] items-center justify-center rounded-full transition-colors ${
            weatherMode
              ? 'text-white/80 hover:bg-white/15 hover:text-white'
              : 'text-[var(--nav-inactive)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
          }`}
        >
          <ThemeIcon className="h-[18px] w-[18px]" />
        </button>

        <button
          type="button"
          onClick={onTogglePreviewFrame}
          title={previewFrame ? 'Exit 1024×600 Nest Hub frame' : 'Preview 1024×600 Nest Hub frame'}
          aria-label="Toggle 1024×600 Nest Hub preview frame"
          className={`hidden h-[42px] w-[42px] items-center justify-center rounded-full transition-colors xl:inline-flex ${
            previewFrame
              ? weatherMode
                ? 'bg-white/25 text-white'
                : 'bg-[var(--accent-container)] text-[var(--on-accent-container)]'
              : weatherMode
                ? 'text-white/80 hover:bg-white/15 hover:text-white'
                : 'text-[var(--nav-inactive)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
          }`}
        >
          <Monitor className="h-[18px] w-[18px]" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Settings & Pi 4 Cast Guide"
          aria-label="Open settings and Raspberry Pi 4 cast guide"
          className={`inline-flex h-[42px] w-[42px] items-center justify-center rounded-full transition-colors ${
            weatherMode
              ? 'text-white/80 hover:bg-white/15 hover:text-white'
              : 'text-[var(--nav-inactive)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
          }`}
        >
          <SlidersHorizontal className="h-[18px] w-[18px]" />
        </button>
      </div>
    </nav>
  );
}
