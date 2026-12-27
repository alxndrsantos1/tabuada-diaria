import {
  BarChart3,
  Calendar,
  Cloud,
  Flame,
  History,
  LogOut,
  RefreshCw,
  Settings2,
  Timer,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getLastNDates,
  getLevelFromXp,
  parseLocalDate,
} from '../lib/engine';
import type { TrainingMode } from '../types/app';
import { GoogleIcon } from './TopBar';

const MODE_LABELS: Record<TrainingMode, { label: string; cls: string }> = {
  smart_daily: {
    label: 'Treino Diário',
    cls: 'bg-emerald-100 text-emerald-800',
  },
  custom_tables: {
    label: 'Personalizado',
    cls: 'bg-sky-100 text-sky-800',
  },
  time_attack_60s: {
    label: 'Desafio 60s',
    cls: 'bg-amber-100 text-amber-800',
  },
  weak_spots: {
    label: 'Pontos Fracos',
    cls: 'bg-rose-100 text-rose-800',
  },
};

const GOAL_OPTIONS = [
  { value: 15, label: 'Leve', desc: '15 contas/dia' },
  { value: 30, label: 'Regular', desc: '30 contas/dia' },
  { value: 50, label: 'Intenso', desc: '50 contas/dia' },
  { value: 100, label: 'Insano', desc: '100 contas/dia' },
];

export function HistoryProfileView() {
  const {
    state,
    user,
    isSyncing,
    authError,
    activeStreak,
    loginWithGoogle,
    logout,
    syncNow,
    updatePreferences,
    resetGuestData,
    setShowGoogleSetupModal,
  } = useApp();

  const { profile, dailyHistory, sessions, facts } = state;
  const levelInfo = getLevelFromXp(profile.totalXp);
  const last14Dates = getLastNDates(14);

  const maxDailyAnswered = Math.max(
    profile.dailyGoalQuestions,
    ...last14Dates.map((d) => dailyHistory[d]?.questionsAnswered ?? 0),
    10
  );

  // Aggregate lifetime totals
  const factList = Object.values(facts);
  const totalAttempts = factList.reduce((acc, f) => acc + f.attempts, 0);
  const totalCorrect = factList.reduce((acc, f) => acc + f.correctCount, 0);
  const lifetimeAccuracy =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* GOOGLE ACCOUNT & CLOUD SYNC CARD */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-emerald-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-[#58CC02] text-white font-black text-2xl flex items-center justify-center">
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-black text-slate-800">
                    {profile.displayName}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-extrabold">
                    <Cloud className="w-3 h-3" />
                    Nuvem ativa
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-500">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-xs font-extrabold text-rose-600 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-xs font-extrabold">
                <Cloud className="w-3.5 h-3.5" />
                Backup Automático no Supabase
              </span>
              <h1 className="text-xl font-black text-slate-800">
                Salve seu histórico com o Google
              </h1>
              <p className="text-sm font-semibold text-slate-500 max-w-lg">
                Entre com sua conta Google para manter sua ofensiva, seu mapa de domínio e todo o histórico sincronizados entre o celular e o computador.
              </p>
              {authError && (
                <p className="text-xs font-bold text-rose-600 mt-1">{authError}</p>
              )}
              <button
                type="button"
                onClick={() => setShowGoogleSetupModal(true)}
                className="text-xs font-extrabold text-sky-600 hover:underline pt-1 inline-block"
              >
                Como configurar o provedor Google OAuth no Supabase?
              </button>
            </div>

            <button
              type="button"
              onClick={loginWithGoogle}
              className="shrink-0 flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-2xl bg-white border-2 border-slate-200 border-b-4 hover:bg-slate-50 active:border-b-2 active:translate-y-0.5 text-slate-800 font-black text-sm transition-all shadow-xs"
            >
              <GoogleIcon className="w-5 h-5" />
              Entrar com Google
            </button>
          </div>
        )}
      </section>

      {/* LEVEL & LIFETIME STATS GRID */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-2">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600">
              Nível {levelInfo.level}
            </span>
            <h2 className="text-lg font-black text-slate-800">
              {levelInfo.title}
            </h2>
          </div>
          <span className="text-xs font-extrabold text-slate-500">
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP p/ próximo nível
          </span>
        </div>
        <div className="h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200 mb-6">
          <div
            className="h-full bg-[#58CC02] rounded-full transition-all duration-500"
            style={{ width: `${levelInfo.progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border-2 border-orange-200 bg-orange-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-orange-600 text-xs font-extrabold">
              <Flame className="w-4 h-4 fill-orange-500" />
              Ofensiva Atual
            </div>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {activeStreak}{' '}
              <span className="text-xs font-bold text-slate-500">dias</span>
            </p>
            <span className="text-[11px] font-bold text-orange-700">
              Recorde: {profile.bestStreak}d
            </span>
          </div>

          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-amber-700 text-xs font-extrabold">
              <Zap className="w-4 h-4 fill-amber-400 text-amber-500" />
              XP Acumulado
            </div>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {profile.totalXp}
            </p>
            <span className="text-[11px] font-bold text-amber-700">
              {sessions.length} sessões
            </span>
          </div>

          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-extrabold">
              <BarChart3 className="w-4 h-4" />
              Precisão Geral
            </div>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {lifetimeAccuracy}%
            </p>
            <span className="text-[11px] font-bold text-emerald-700">
              {totalCorrect}/{totalAttempts} acertos
            </span>
          </div>

          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-sky-700 text-xs font-extrabold">
              <Timer className="w-4 h-4" />
              Recorde 60s
            </div>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {profile.bestTimeAttackScore}
            </p>
            <span className="text-[11px] font-bold text-sky-700">
              acertos em 1 min
            </span>
          </div>
        </div>
      </section>

      {/* 14-DAY EVOLUTION CHART */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-black text-slate-800">
              Evolução nos Últimos 14 Dias
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-400">
            Meta: {profile.dailyGoalQuestions} contas/dia
          </span>
        </div>

        <div className="h-40 flex items-end gap-1.5 sm:gap-2 pt-4">
          {last14Dates.map((dateKey) => {
            const rec = dailyHistory[dateKey];
            const count = rec?.questionsAnswered ?? 0;
            const heightPct =
              count > 0 ? Math.max(12, Math.round((count / maxDailyAnswered) * 100)) : 5;
            const d = parseLocalDate(dateKey);
            const dayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(
              d.getMonth() + 1
            ).padStart(2, '0')}`;
            const hitGoal = count >= profile.dailyGoalQuestions;

            return (
              <div
                key={dateKey}
                className="flex-1 flex flex-col items-center justify-end h-full group"
                title={`${dayLabel}: ${count} questões respondidas`}
              >
                <span className="text-[10px] font-extrabold text-slate-500 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {count}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      hitGoal
                        ? 'bg-[#58CC02]'
                        : count > 0
                        ? 'bg-sky-400'
                        : 'bg-slate-100'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 mt-1.5">
                  {d.getDate()}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* DAILY GOAL SETTINGS */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <Settings2 className="w-5 h-5 text-slate-600" />
          <h2 className="text-lg font-black text-slate-800">
            Meta Diária de Treino
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {GOAL_OPTIONS.map((opt) => {
            const active = profile.dailyGoalQuestions === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => updatePreferences({ dailyGoalQuestions: opt.value })}
                className={`p-3.5 rounded-2xl border-2 border-b-4 text-left transition-all active:border-b-2 active:translate-y-0.5 ${
                  active
                    ? 'bg-emerald-50 border-[#58CC02] text-emerald-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm">{opt.label}</span>
                  {active && <Trophy className="w-4 h-4 text-[#58CC02]" />}
                </div>
                <span className="text-xs font-bold text-slate-500 block mt-0.5">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>

        {!user && sessions.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    'Tem certeza que deseja zerar os dados locais deste dispositivo?'
                  )
                ) {
                  resetGuestData();
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-400 hover:text-rose-600 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Zerar progresso local (convidado)
            </button>
          </div>
        )}
      </section>

      {/* SESSION HISTORY LIST */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <History className="w-5 h-5 text-sky-600" />
            <h2 className="text-lg font-black text-slate-800">
              Histórico de Sessões
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {sessions.length} registrada(s)
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="text-center py-8 px-4 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200">
            <p className="text-sm font-extrabold text-slate-500">
              Nenhum treino concluído ainda.
            </p>
            <p className="text-xs font-semibold text-slate-400 mt-1">
              Complete seu primeiro treino diário para ver o histórico detalhado aqui!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {sessions.map((sess) => {
              const meta = MODE_LABELS[sess.mode] ?? MODE_LABELS.smart_daily;
              const dt = new Date(sess.completedAt);
              const dateFormatted = dt.toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              const avgSec = (sess.avgResponseMs / 1000)
                .toFixed(1)
                .replace('.', ',');

              return (
                <div
                  key={sess.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border-2 border-slate-100 hover:border-slate-200 bg-slate-50/50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold ${meta.cls}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-bold text-slate-400">
                        {dateFormatted}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-700 mt-1">
                      {sess.correctCount}/{sess.questionsTotal} acertos (
                      {sess.accuracyPct}%) · {avgSec}s/conta
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-black text-xs">
                      +{sess.xpEarned} XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
