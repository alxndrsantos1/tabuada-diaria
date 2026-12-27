import { Cloud, Flame, RefreshCw, Volume2, VolumeX, Zap } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getLocalDateKey } from '../lib/engine';

interface TopBarProps {
  onOpenProfileTab: () => void;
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

export function TopBar({ onOpenProfileTab }: TopBarProps) {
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
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b-2 border-slate-200">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#58CC02] border-b-4 border-[#46A302] flex items-center justify-center text-white font-black text-xl shrink-0 shadow-xs">
            ×
          </div>
          <div className="hidden sm:block leading-tight">
            <span className="font-black text-lg text-slate-800 tracking-tight block">
              Tabuada Diária
            </span>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Treino Mental
            </span>
          </div>
        </div>

        {/* Gamified Counters + Auth */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Streak Pill */}
          <button
            type="button"
            onClick={onOpenProfileTab}
            title={
              practicedToday
                ? `Ofensiva ativa: ${activeStreak} dia(s) seguido(s)!`
                : 'Pratique hoje para acender sua ofensiva!'
            }
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 font-extrabold text-sm transition-transform active:scale-95 ${
              practicedToday
                ? 'bg-orange-50 border-orange-200 text-orange-600'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <Flame
              className={`w-4 h-4 ${
                practicedToday ? 'text-orange-500 fill-orange-500' : 'text-slate-400'
              }`}
            />
            <span>{activeStreak}</span>
          </button>

          {/* XP Pill */}
          <button
            type="button"
            onClick={onOpenProfileTab}
            title="Total de XP acumulado"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-amber-200 bg-amber-50 text-amber-700 font-extrabold text-sm transition-transform active:scale-95"
          >
            <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
            <span>{state.profile.totalXp}</span>
            <span className="hidden md:inline text-xs font-bold text-amber-600">XP</span>
          </button>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() =>
              updatePreferences({ soundEnabled: !state.profile.soundEnabled })
            }
            aria-label={state.profile.soundEnabled ? 'Desativar sons' : 'Ativar sons'}
            title={state.profile.soundEnabled ? 'Sons ativados' : 'Sons desativados'}
            className="p-2 rounded-xl border-2 border-slate-200 bg-white text-slate-500 hover:bg-slate-50 active:translate-y-0.5 transition-all"
          >
            {state.profile.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-slate-600" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {/* Google Login / User Avatar */}
          {isAuthLoading ? (
            <div className="h-9 w-24 rounded-xl bg-slate-100 animate-pulse" />
          ) : user ? (
            <button
              type="button"
              onClick={onOpenProfileTab}
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border-2 border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 transition-all"
              title="Progresso salvo na nuvem com Google"
            >
              {state.profile.avatarUrl ? (
                <img
                  src={state.profile.avatarUrl}
                  alt={state.profile.displayName}
                  className="w-7 h-7 rounded-lg object-cover border border-emerald-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-emerald-500 text-white font-black text-xs flex items-center justify-center">
                  {state.profile.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="hidden sm:inline text-xs font-extrabold text-emerald-800 max-w-24 truncate">
                {state.profile.displayName.split(' ')[0]}
              </span>
              {isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border-2 border-slate-200 border-b-4 hover:bg-slate-50 active:border-b-2 active:translate-y-0.5 font-extrabold text-xs sm:text-sm text-slate-700 transition-all"
            >
              <GoogleIcon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Entrar com Google</span>
              <span className="sm:hidden">Entrar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
