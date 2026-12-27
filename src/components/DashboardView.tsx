import {
  AlertTriangle,
  Award,
  Check,
  Flame,
  Play,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  factKey,
  getLastNDates,
  getLevelFromXp,
  getLocalDateKey,
  getWeakestFacts,
  parseLocalDate,
} from '../lib/engine';
import type { TrainingMode } from '../types/app';

interface DashboardViewProps {
  onStartPractice: (mode: TrainingMode, customTables?: number[]) => void;
}

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function DashboardView({ onStartPractice }: DashboardViewProps) {
  const { state, todayProgress, activeStreak, updatePreferences } = useApp();
  const { profile, facts, dailyHistory } = state;

  const todayKey = getLocalDateKey();
  const last7Dates = getLastNDates(7);
  const goalPct = Math.min(
    100,
    Math.round((todayProgress.questionsAnswered / profile.dailyGoalQuestions) * 100)
  );
  const remainingForGoal = Math.max(
    0,
    profile.dailyGoalQuestions - todayProgress.questionsAnswered
  );

  const weakestFacts = getWeakestFacts(facts, profile.maxMultiplier, 6);
  const levelInfo = getLevelFromXp(profile.totalXp);

  const maxTableNum = profile.maxMultiplier;
  const availableTables = Array.from({ length: maxTableNum }, (_, i) => i + 1);

  const toggleTable = (num: number) => {
    const exists = profile.selectedTables.includes(num);
    if (exists && profile.selectedTables.length === 1) {
      return; // Keep at least 1 selected
    }
    const next = exists
      ? profile.selectedTables.filter((n) => n !== num)
      : [...profile.selectedTables, num].sort((a, b) => a - b);
    updatePreferences({ selectedTables: next });
  };

  const selectPreset = (tables: number[]) => {
    updatePreferences({ selectedTables: tables });
  };

  const getTableMasteryPct = (tableNum: number): number => {
    let score = 0;
    for (let b = 1; b <= maxTableNum; b++) {
      const f = facts[factKey(tableNum, b)];
      if (!f) continue;
      if (f.masteryLevel === 4) score += 1;
      else if (f.masteryLevel === 3) score += 0.75;
      else if (f.masteryLevel === 2) score += 0.4;
      else if (f.masteryLevel === 1) score += 0.15;
    }
    return Math.round((score / maxTableNum) * 100);
  };

  // SVG Ring calculation
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (goalPct / 100) * circumference;

  return (
    <div className="space-y-6 pb-8">
      {/* HERO DAILY GOAL & STREAK CARD */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Circular Daily Progress + Status */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative w-26 h-26 shrink-0 flex items-center justify-center">
              <svg className="w-26 h-26 -rotate-90" viewBox="0 0 108 108">
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="10"
                />
                <circle
                  cx="54"
                  cy="54"
                  r={radius}
                  fill="none"
                  stroke={todayProgress.goalCompleted ? '#FFC800' : '#58CC02'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                {todayProgress.goalCompleted ? (
                  <Trophy className="w-7 h-7 text-amber-500 fill-amber-400 animate-pop" />
                ) : (
                  <>
                    <span className="text-xl font-black text-slate-800 leading-none">
                      {todayProgress.questionsAnswered}
                    </span>
                    <span className="text-[11px] font-extrabold text-slate-400">
                      /{profile.dailyGoalQuestions}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                <Award className="w-3.5 h-3.5" />
                Nível {levelInfo.level} · {levelInfo.title}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-800 leading-tight">
                {todayProgress.goalCompleted
                  ? 'Meta diária concluída! 🎉'
                  : todayProgress.questionsAnswered === 0
                  ? 'Pronto para o treino de hoje?'
                  : `Faltam só ${remainingForGoal} contas para a meta!`}
              </h1>
              <p className="text-sm font-bold text-slate-500">
                {activeStreak > 0
                  ? `Você está em uma ofensiva de ${activeStreak} ${
                      activeStreak === 1 ? 'dia seguido' : 'dias seguidos'
                    }!`
                  : 'Complete uma sessão hoje para iniciar sua ofensiva diária.'}
              </p>
            </div>
          </div>

          {/* Primary Smart Daily CTA */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onStartPractice('smart_daily')}
              className="w-full md:w-64 flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] hover:brightness-105 active:border-b-0 active:translate-y-1 text-white font-black text-base tracking-wide uppercase transition-all shadow-xs"
            >
              <Play className="w-5 h-5 fill-white" />
              Treino Diário
            </button>
            <span className="text-center text-xs font-bold text-slate-400">
              15 questões · Repetição inteligente
            </span>
          </div>
        </div>

        {/* 7-Day Streak Strip */}
        <div className="mt-6 pt-5 border-t-2 border-slate-100">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Últimos 7 dias
            </span>
            <span className="text-xs font-extrabold text-orange-600 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
              Recorde: {profile.bestStreak} {profile.bestStreak === 1 ? 'dia' : 'dias'}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
            {last7Dates.map((dateKey) => {
              const dayRecord = dailyHistory[dateKey];
              const practiced = (dayRecord?.questionsAnswered ?? 0) > 0;
              const goalHit = Boolean(dayRecord?.goalCompleted);
              const isToday = dateKey === todayKey;
              const dateObj = parseLocalDate(dateKey);
              const label = WEEKDAY_SHORT[dateObj.getDay()];

              return (
                <div
                  key={dateKey}
                  className={`flex flex-col items-center py-2 px-1 rounded-2xl border-2 transition-all ${
                    goalHit
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : practiced
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : isToday
                      ? 'bg-slate-50 border-slate-300 border-dashed text-slate-700'
                      : 'bg-slate-50/60 border-slate-100 text-slate-400'
                  }`}
                >
                  <span className="text-[11px] font-extrabold uppercase">
                    {isToday ? 'Hoje' : label}
                  </span>
                  <div
                    className={`mt-1.5 w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${
                      goalHit
                        ? 'bg-amber-400 text-white'
                        : practiced
                        ? 'bg-[#58CC02] text-white'
                        : 'bg-slate-200/70 text-slate-400'
                    }`}
                  >
                    {goalHit ? (
                      <Trophy className="w-4 h-4 fill-white" />
                    ) : practiced ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      dateObj.getDate()
                    )}
                  </div>
                  <span className="mt-1 text-[10px] font-bold">
                    {dayRecord?.questionsAnswered
                      ? `${dayRecord.questionsAnswered}q`
                      : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SPECIAL MODES GRID: 60s TIME ATTACK & WEAK SPOTS */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 60s Time Attack Card */}
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 border-b-4 border-amber-200 text-amber-600 flex items-center justify-center">
                <Timer className="w-6 h-6" />
              </div>
              <span className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-extrabold">
                Recorde: {profile.bestTimeAttackScore} acertos
              </span>
            </div>
            <h2 className="text-lg font-black text-slate-800">
              Contra o Relógio · 60s
            </h2>
            <p className="text-sm font-semibold text-slate-500 mt-1">
              Responda o máximo de multiplicações que conseguir em 60 segundos e supere seu recorde!
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartPractice('time_attack_60s')}
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FFC800] border-b-4 border-[#E5B400] hover:brightness-105 active:border-b-0 active:translate-y-1 text-amber-950 font-black text-sm uppercase tracking-wide transition-all"
          >
            <Timer className="w-4 h-4" />
            Desafio 60 Segundos
          </button>
        </div>

        {/* Weak Spots / Smart Error Focus Card */}
        <div className="rounded-3xl bg-white border-2 border-slate-200 p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-100 border-b-4 border-rose-200 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <span className="px-3 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold">
                {weakestFacts.length > 0
                  ? `${weakestFacts.length} em foco`
                  : 'IA Adaptativa'}
              </span>
            </div>
            <h2 className="text-lg font-black text-slate-800">
              Foco nas Mais Difíceis
            </h2>
            {weakestFacts.length > 0 ? (
              <div className="mt-2">
                <p className="text-xs font-bold text-slate-400 mb-1.5">
                  Contas que mais pedem reforço agora:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {weakestFacts.map((f) => (
                    <span
                      key={factKey(f.factorA, f.factorB)}
                      className="px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-extrabold text-xs"
                    >
                      {f.factorA} × {f.factorB}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm font-semibold text-slate-500 mt-1">
                Treino intensivo focado nas contas em que você mais erra ou demora para responder.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onStartPractice('weak_spots')}
            className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#FF4B4B] border-b-4 border-[#DF3636] hover:brightness-105 active:border-b-0 active:translate-y-1 text-white font-black text-sm uppercase tracking-wide transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Treinar Pontos Fracos
          </button>
        </div>
      </section>

      {/* TABLE SELECTOR CARD (1 to 10 or up to 12) */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-100 border-b-4 border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800">
                Seleção de Tabuadas
              </h2>
              <p className="text-xs font-bold text-slate-500">
                Escolha quais números incluir nos seus treinos ({profile.selectedTables.length} selecionadas)
              </p>
            </div>
          </div>

          {/* 10 vs 12 toggle */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start sm:self-auto">
            {([10, 12] as const).map((max) => (
              <button
                key={max}
                type="button"
                onClick={() => {
                  const filtered =
                    max === 10
                      ? profile.selectedTables.filter((n) => n <= 10)
                      : profile.selectedTables;
                  updatePreferences({
                    maxMultiplier: max,
                    selectedTables: filtered.length > 0 ? filtered : [2, 3, 4, 5, 6, 7, 8, 9, 10],
                  });
                }}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                  profile.maxMultiplier === max
                    ? 'bg-white text-slate-800 shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Até ×{max}
              </button>
            ))}
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => selectPreset(availableTables)}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-colors"
          >
            Todas (1 a {maxTableNum})
          </button>
          <button
            type="button"
            onClick={() => selectPreset([2, 3, 4, 5])}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-colors"
          >
            Base (2 a 5)
          </button>
          <button
            type="button"
            onClick={() => selectPreset([6, 7, 8, 9])}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-colors"
          >
            Clássicas Difíceis (6 a 9)
          </button>
          {maxTableNum === 12 && (
            <button
              type="button"
              onClick={() => selectPreset([7, 8, 9, 11, 12])}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 transition-colors"
            >
              Desafio Avançado (7, 8, 9, 11, 12)
            </button>
          )}
        </div>

        {/* Number Tiles Grid */}
        <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 mb-5">
          {availableTables.map((num) => {
            const selected = profile.selectedTables.includes(num);
            const masteryPct = getTableMasteryPct(num);

            return (
              <button
                key={num}
                type="button"
                onClick={() => toggleTable(num)}
                className={`relative flex flex-col items-center justify-center py-3 px-2 rounded-2xl border-2 border-b-4 font-black transition-all active:border-b-2 active:translate-y-0.5 ${
                  selected
                    ? 'bg-sky-50 border-[#1CB0F6] text-[#0B84C4]'
                    : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                }`}
              >
                <span className="text-lg sm:text-xl leading-none">×{num}</span>
                <div className="w-full max-w-12 h-1.5 bg-slate-200/80 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full bg-[#58CC02] rounded-full transition-all"
                    style={{ width: `${masteryPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-400 mt-1">
                  {masteryPct}%
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onStartPractice('custom_tables', profile.selectedTables)}
          className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1899D6] hover:brightness-105 active:border-b-0 active:translate-y-1 text-white font-black text-sm uppercase tracking-wide transition-all"
        >
          <Play className="w-4 h-4 fill-white" />
          Praticar Tabuadas Selecionadas (
          {profile.selectedTables.length === maxTableNum
            ? `1 a ${maxTableNum}`
            : profile.selectedTables.join(', ')}
          )
        </button>
      </section>
    </div>
  );
}
