import { RefreshCw, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateKey } from '../lib/engine';
import type { AppTab } from './BottomNav';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.275c0-.85-.075-1.675-.215-2.475H12v4.69h6.45c-.28 1.5-1.125 2.775-2.395 3.625v3.01h3.875c2.265-2.085 3.56-5.16 3.56-8.85z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.955-1.075 7.94-2.91l-3.875-3.01c-1.075.72-2.45 1.15-4.065 1.15-3.125 0-5.77-2.11-6.715-4.945H1.28v3.105C3.255 21.31 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.285 14.285A7.21 7.21 0 0 1 4.91 12c0-.795.135-1.565.375-2.285V6.61H1.28A11.995 11.995 0 0 0 0 12c0 1.935.465 3.765 1.28 5.39l4.005-3.105z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.605 4.585 1.795l3.435-3.435C17.95 1.19 15.235 0 12 0 7.31 0 3.255 2.69 1.28 6.61l4.005 3.105C6.23 6.88 8.875 4.77 12 4.77z"
      />
    </svg>
  );
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'train', label: 'Treino' },
  { id: 'map', label: 'Tábua' },
  { id: 'history', label: 'Progresso' },
];

export function TopBar({ activeTab, onSelectTab }: TopBarProps) {
  const {
    state,
    user,
    isAuthLoading,
    isSyncing,
    activeStreak,
    loginWithGoogle,
    updatePreferences,
  } = useApp();

  const practicedToday = state.profile.lastPracticeDate === getLocalDateKey();

  return (
    <header className="sticky top-0 z-30 bg-[#F4F1EA]/90 backdrop-blur-md border-b border-[#E2DDD2]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
        {/* Left: Monogram & Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('train')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-8 h-8 rounded-lg bg-[#181715] flex items-center justify-center relative shrink-0">
            <svg className="w-3.5 h-3.5 text-[#FAF8F4]" viewBox="0 0 16 16" fill="none">
              <path
                d="M3 3L13 13M13 3L3 13"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="square"
              />
            </svg>
            <span className="w-1.5 h-1.5 rounded-full bg-[#E5532D] absolute top-1.5 right-1.5" />
          </div>
          <span className="font-bold text-[15px] tracking-tight text-[#181715]">
            Tabuada
          </span>
        </button>

        {/* Center: Desktop Integrated Navigation */}
        <nav className="hidden sm:flex items-center bg-[#EAE5DC] p-1 rounded-xl border border-[#DDD7CA]">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-[#181715] shadow-2xs'
                    : 'text-[#6B665C] hover:text-[#181715]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Streak, Audio, Account */}
        <div className="flex items-center gap-2">
          {/* Minimal Streak Counter */}
          <button
            type="button"
            onClick={() => onSelectTab('history')}
            title={
              practicedToday
                ? `Sequência ativa: ${activeStreak} dia(s)`
                : 'Complete uma sessão hoje para manter a sequência'
            }
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DDD2] hover:border-[#CEC7B8] transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                practicedToday ? 'bg-[#E5532D]' : 'bg-[#CEC7B8]'
              }`}
            />
            <span className="font-math text-xs font-bold text-[#181715]">
              {activeStreak}d
            </span>
          </button>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() =>
              updatePreferences({ soundEnabled: !state.profile.soundEnabled })
            }
            aria-label={state.profile.soundEnabled ? 'Silenciar' : 'Ativar som'}
            title={state.profile.soundEnabled ? 'Som ativado' : 'Silencioso'}
            className="p-2 rounded-lg bg-white border border-[#E2DDD2] hover:border-[#CEC7B8] text-[#6B665C] hover:text-[#181715] transition-colors"
          >
            {state.profile.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#9C968B]" />
            )}
          </button>

          {/* Account */}
          {isAuthLoading ? (
            <div className="h-8 w-20 rounded-lg bg-[#E6E2D8] animate-pulse" />
          ) : user ? (
            <button
              type="button"
              onClick={() => onSelectTab('history')}
              className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg bg-white border border-[#E2DDD2] hover:border-[#CEC7B8] transition-colors"
              title="Conta sincronizada"
            >
              {state.profile.avatarUrl ? (
                <img
                  src={state.profile.avatarUrl}
                  alt={state.profile.displayName}
                  className="w-5 h-5 rounded-md object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-5 h-5 rounded-md bg-[#181715] text-[#FAF8F4] font-bold text-[10px] flex items-center justify-center">
                  {state.profile.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="hidden md:inline text-xs font-semibold text-[#181715] max-w-24 truncate">
                {state.profile.displayName.split(' ')[0]}
              </span>
              {isSyncing ? (
                <RefreshCw className="w-3 h-3 text-[#6B665C] animate-spin" />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B8A5A]" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="keycap flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#181715]"
            >
              <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Entrar com Google</span>
              <span className="sm:hidden">Entrar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
