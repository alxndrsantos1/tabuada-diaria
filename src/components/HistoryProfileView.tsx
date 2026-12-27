import { LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  getLastNDates,
  getLevelFromXp,
  parseLocalDate,
} from '../lib/engine';
import type { TrainingMode } from '../types/app';
import { GoogleIcon } from './TopBar';

const MODE_LABELS: Record<TrainingMode, string> = {
  smart_daily: 'Sessão diária',
  custom_tables: 'Seleção personalizada',
  time_attack_60s: 'Contra o relógio (60s)',
  weak_spots: 'Pontos de atenção',
};

const GOAL_OPTIONS = [
  { value: 15, label: '15', desc: 'Leve · ~1 min' },
  { value: 30, label: '30', desc: 'Regular · ~3 min' },
  { value: 50, label: '50', desc: 'Intenso · ~5 min' },
  { value: 100, label: '100', desc: 'Maratona · ~10 min' },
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
  } = useApp();

  const { profile, dailyHistory, sessions, facts } = state;
  const levelInfo = getLevelFromXp(profile.totalXp);
  const last14Dates = getLastNDates(14);

  const maxDailyAnswered = Math.max(
    profile.dailyGoalQuestions,
    ...last14Dates.map((d) => dailyHistory[d]?.questionsAnswered ?? 0),
    10
  );

  const factList = Object.values(facts);
  const totalAttempts = factList.reduce((acc, f) => acc + f.attempts, 0);
  const totalCorrect = factList.reduce((acc, f) => acc + f.correctCount, 0);
  const lifetimeAccuracy =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return (
    <div className="space-y-5 pb-10">
      {/* ACCOUNT & CLOUD SYNC */}
      <section className="surface-card rounded-2xl p-6">
        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="w-12 h-12 rounded-xl object-cover border border-[#E2DDD2]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-[#181715] text-[#FAF8F4] font-bold text-lg flex items-center justify-center">
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold text-[#181715] tracking-tight">
                    {profile.displayName}
                  </h1>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#EAF6F0] text-[#125B3A] text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1B8A5A]" />
                    Sincronizado
                  </span>
                </div>
                <p className="text-xs text-[#6B665C] mt-0.5">{user.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={syncNow}
                disabled={isSyncing}
                className="keycap inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#181715]"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                {isSyncing ? 'Atualizando...' : 'Atualizar'}
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2DDD2] hover:bg-[#FDF3F0] hover:border-[#EABFB3] text-xs font-semibold text-[#6B665C] hover:text-[#A13022] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sair
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B665C]">
                Conta e histórico
              </span>
              <h1 className="text-xl font-bold text-[#181715] tracking-tight mt-0.5">
                Mantenha seu histórico em qualquer tela
              </h1>
              <p className="text-xs sm:text-sm text-[#6B665C] mt-1 max-w-lg leading-relaxed">
                Conecte sua conta Google para salvar sua sequência diária, tempos de resposta e progresso da tábua na nuvem.
              </p>
              {authError && (
                <p className="text-xs font-semibold text-[#C93B2B] mt-2">
                  {authError}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={loginWithGoogle}
              className="keycap shrink-0 inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold text-[#181715]"
            >
              <GoogleIcon className="w-4 h-4" />
              Continuar com Google
            </button>
          </div>
        )}
      </section>

      {/* UNIFIED ARCHITECTURAL METRICS STRIP (NO RAINBOW BOXES) */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-[#ECE8DF]">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
            <div>
              <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#8C867B]">
                Nível {levelInfo.level}
              </span>
              <h2 className="text-base font-bold text-[#181715]">
                {levelInfo.title}
              </h2>
            </div>
            <span className="font-math text-xs text-[#6B665C]">
              {profile.totalXp} XP total · {levelInfo.currentLevelXp}/
              {levelInfo.nextLevelXp} p/ nível {levelInfo.level + 1}
            </span>
          </div>
          <div className="h-1.5 bg-[#ECE8DF] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#181715] rounded-full transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[#ECE8DF]">
          <div className="p-5">
            <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
              Sequência
            </span>
            <span className="font-math text-2xl sm:text-3xl font-bold text-[#181715] mt-1 block">
              {activeStreak}d
            </span>
            <span className="font-math text-xs text-[#6B665C] mt-0.5 block">
              Recorde: {profile.bestStreak}d
            </span>
          </div>

          <div className="p-5">
            <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
              Precisão geral
            </span>
            <span className="font-math text-2xl sm:text-3xl font-bold text-[#181715] mt-1 block">
              {lifetimeAccuracy}%
            </span>
            <span className="font-math text-xs text-[#6B665C] mt-0.5 block">
              {totalCorrect}/{totalAttempts} contas
            </span>
          </div>

          <div className="p-5">
            <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
              Marca em 60s
            </span>
            <span className="font-math text-2xl sm:text-3xl font-bold text-[#181715] mt-1 block">
              {profile.bestTimeAttackScore}
            </span>
            <span className="text-xs text-[#6B665C] mt-0.5 block">
              acertos / min
            </span>
          </div>

          <div className="p-5">
            <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
              Sessões
            </span>
            <span className="font-math text-2xl sm:text-3xl font-bold text-[#181715] mt-1 block">
              {sessions.length}
            </span>
            <span className="text-xs text-[#6B665C] mt-0.5 block">
              concluídas
            </span>
          </div>
        </div>
      </section>

      {/* 2-COLUMN BOTTOM: 14-DAY ACTIVITY + SESSIONS LEFT, GOAL CONFIG RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          {/* 14-Day Chart */}
          <section className="surface-card rounded-2xl p-6">
            <div className="flex items-baseline justify-between mb-5">
              <h2 className="text-base font-bold text-[#181715] tracking-tight">
                Volume nos últimos 14 dias
              </h2>
              <span className="font-math text-xs text-[#8C867B]">
                Meta: {profile.dailyGoalQuestions}/dia
              </span>
            </div>

            <div className="h-36 flex items-end gap-1.5 pt-4">
              {last14Dates.map((dateKey) => {
                const rec = dailyHistory[dateKey];
                const count = rec?.questionsAnswered ?? 0;
                const heightPct =
                  count > 0
                    ? Math.max(10, Math.round((count / maxDailyAnswered) * 100))
                    : 4;
                const d = parseLocalDate(dateKey);
                const dayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(
                  d.getMonth() + 1
                ).padStart(2, '0')}`;
                const hitGoal = count >= profile.dailyGoalQuestions;

                return (
                  <div
                    key={dateKey}
                    className="flex-1 flex flex-col items-center justify-end h-full group"
                    title={`${dayLabel}: ${count} questões`}
                  >
                    <span className="font-math text-[10px] font-semibold text-[#6B665C] mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {count}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-sm transition-all duration-500 ${
                          hitGoal
                            ? 'bg-[#1B8A5A]'
                            : count > 0
                            ? 'bg-[#181715]'
                            : 'bg-[#ECE8DF]'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="font-math text-[10px] text-[#8C867B] mt-1.5">
                      {String(d.getDate()).padStart(2, '0')}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Session Log */}
          <section className="surface-card rounded-2xl p-6">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-base font-bold text-[#181715] tracking-tight">
                Registro de sessões
              </h2>
              <span className="font-math text-xs text-[#8C867B]">
                {sessions.length} total
              </span>
            </div>

            {sessions.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[#DDD7CA] rounded-xl bg-[#FAF8F4]">
                <p className="text-xs font-medium text-[#6B665C]">
                  Nenhuma sessão registrada até o momento.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#ECE8DF] max-h-96 overflow-y-auto">
                {sessions.map((sess) => {
                  const modeTitle =
                    MODE_LABELS[sess.mode] ?? MODE_LABELS.smart_daily;
                  const dt = new Date(sess.completedAt);
                  const dateFormatted = dt.toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const avgSec = (sess.avgResponseMs / 1000)
                    .toFixed(1)
                    .replace('.', ',');

                  return (
                    <div
                      key={sess.id}
                      className="py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#181715]">
                            {modeTitle}
                          </span>
                          <span className="font-math text-[#8C867B]">
                            {dateFormatted}
                          </span>
                        </div>
                        <p className="font-math text-[#6B665C] mt-0.5">
                          {sess.correctCount}/{sess.questionsTotal} acertos (
                          {sess.accuracyPct}%) · {avgSec}s/conta
                        </p>
                      </div>

                      <span className="font-math font-semibold text-[#1B8A5A] shrink-0">
                        +{sess.xpEarned} XP
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: DAILY GOAL CADENCE */}
        <section className="lg:col-span-5 surface-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#181715] tracking-tight">
            Meta diária
          </h2>
          <p className="text-xs text-[#6B665C] mt-0.5 mb-4">
            Quantidade de questões por dia para completar o objetivo diário
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            {GOAL_OPTIONS.map((opt) => {
              const active = profile.dailyGoalQuestions === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    updatePreferences({ dailyGoalQuestions: opt.value })
                  }
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'bg-[#181715] border-[#181715] text-[#FAF8F4]'
                      : 'bg-white border-[#E2DDD2] text-[#181715] hover:border-[#CEC7B8]'
                  }`}
                >
                  <span className="font-math text-xl font-bold block">
                    {opt.label}
                  </span>
                  <span
                    className={`text-[11px] block mt-0.5 ${
                      active ? 'text-[#A39D91]' : 'text-[#6B665C]'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>

          {!user && sessions.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[#ECE8DF]">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Deseja apagar os dados locais salvos neste navegador?'
                    )
                  ) {
                    resetGuestData();
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C867B] hover:text-[#C93B2B] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar dados locais deste navegador
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
