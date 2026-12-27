import { ArrowRight, Check } from 'lucide-react';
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
    if (exists && profile.selectedTables.length === 1) return;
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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-10">
      {/* LEFT PRIMARY COLUMN (7 cols) */}
      <div className="lg:col-span-7 space-y-5">
        {/* EDITORIAL DARK INK HERO CARD */}
        <section className="rounded-2xl bg-[#181715] text-[#FAF8F4] p-6 sm:p-7 shadow-sm">
          <div className="flex items-center justify-between gap-3 text-xs text-[#A39D91]">
            <span className="uppercase tracking-[0.08em] font-semibold">
              Meta diária
            </span>
            <span className="font-medium">
              Nível {levelInfo.level} · {levelInfo.title}
            </span>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white leading-snug">
                {todayProgress.goalCompleted
                  ? 'Meta de hoje concluída.'
                  : todayProgress.questionsAnswered === 0
                  ? 'Prática do dia pronta.'
                  : `Faltam ${remainingForGoal} questões hoje.`}
              </h1>
              <p className="text-sm text-[#A39D91] mt-1">
                {activeStreak > 0
                  ? `${activeStreak} ${
                      activeStreak === 1 ? 'dia consecutivo' : 'dias consecutivos'
                    } de prática registrada.`
                  : 'Sessões curtas de 15 contas adaptadas ao seu tempo de resposta.'}
              </p>
            </div>

            <div className="font-math text-right shrink-0">
              <span className="text-3xl sm:text-4xl font-bold text-white">
                {todayProgress.questionsAnswered}
              </span>
              <span className="text-lg text-[#7A756B]">
                /{profile.dailyGoalQuestions}
              </span>
            </div>
          </div>

          {/* Architectural hairline progress bar */}
          <div className="mt-5 h-2 rounded-full bg-[#2C2A26] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${goalPct}%`,
                backgroundColor: todayProgress.goalCompleted ? '#1B8A5A' : '#E5532D',
              }}
            />
          </div>

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onStartPractice('smart_daily')}
              className="btn-terracotta w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold text-sm"
            >
              <span>Iniciar sessão diária</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#8C867B] font-math">
              15 questões · ~90s
            </span>
          </div>

          {/* 7-Day Minimal Tracker */}
          <div className="mt-7 pt-5 border-t border-[#2A2824]">
            <div className="flex items-center justify-between text-[11px] text-[#8C867B] mb-3">
              <span className="uppercase tracking-[0.08em] font-semibold">
                Últimos 7 dias
              </span>
              <span className="font-math">
                Recorde: {profile.bestStreak}d
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2">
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
                    className={`rounded-xl py-2.5 px-1 flex flex-col items-center border transition-colors ${
                      goalHit
                        ? 'bg-[#1B8A5A]/15 border-[#1B8A5A]/50 text-white'
                        : practiced
                        ? 'bg-[#E5532D]/15 border-[#E5532D]/40 text-white'
                        : isToday
                        ? 'bg-[#22201D] border-[#3D3A34] text-[#E5E0D5]'
                        : 'bg-[#1E1C19] border-transparent text-[#6E6960]'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider">
                      {isToday ? 'Hoje' : label}
                    </span>
                    <div
                      className={`mt-1.5 w-6 h-6 rounded-md flex items-center justify-center font-math text-xs font-semibold ${
                        goalHit
                          ? 'bg-[#1B8A5A] text-white'
                          : practiced
                          ? 'bg-[#E5532D] text-white'
                          : 'text-current'
                      }`}
                    >
                      {practiced ? (
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      ) : (
                        dateObj.getDate()
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* TABLE SELECTOR CARD */}
        <section className="surface-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#181715] tracking-tight">
                Tabuadas incluídas
              </h2>
              <p className="text-xs text-[#6B665C] mt-0.5">
                Toque nos fatores que deseja praticar ou isolar
              </p>
            </div>

            {/* 10 vs 12 Segmented Switch */}
            <div className="inline-flex rounded-lg bg-[#F0ECE3] p-0.5 border border-[#E2DDD2]">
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
                      selectedTables:
                        filtered.length > 0 ? filtered : [2, 3, 4, 5, 6, 7, 8, 9, 10],
                    });
                  }}
                  className={`font-math px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                    profile.maxMultiplier === max
                      ? 'bg-white text-[#181715] shadow-2xs'
                      : 'text-[#6B665C] hover:text-[#181715]'
                  }`}
                >
                  1–{max}
                </button>
              ))}
            </div>
          </div>

          {/* Minimal Preset Filters */}
          <div className="flex flex-wrap items-center gap-1.5 mt-4">
            <button
              type="button"
              onClick={() => selectPreset(availableTables)}
              className="px-2.5 py-1 rounded-md bg-[#F4F1EA] hover:bg-[#EAE5DC] text-xs font-medium text-[#181715] transition-colors"
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => selectPreset([2, 3, 4, 5])}
              className="px-2.5 py-1 rounded-md bg-[#F4F1EA] hover:bg-[#EAE5DC] text-xs font-medium text-[#181715] transition-colors"
            >
              Base (2–5)
            </button>
            <button
              type="button"
              onClick={() => selectPreset([6, 7, 8, 9])}
              className="px-2.5 py-1 rounded-md bg-[#F4F1EA] hover:bg-[#EAE5DC] text-xs font-medium text-[#181715] transition-colors"
            >
              Intermediárias (6–9)
            </button>
            {maxTableNum === 12 && (
              <button
                type="button"
                onClick={() => selectPreset([7, 8, 9, 11, 12])}
                className="px-2.5 py-1 rounded-md bg-[#F4F1EA] hover:bg-[#EAE5DC] text-xs font-medium text-[#181715] transition-colors"
              >
                Avançadas (7–12)
              </button>
            )}
          </div>

          {/* Tactile Keycap Number Tiles */}
          <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 mt-4">
            {availableTables.map((num) => {
              const selected = profile.selectedTables.includes(num);
              const masteryPct = getTableMasteryPct(num);

              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => toggleTable(num)}
                  className={`relative overflow-hidden rounded-xl py-3 px-2 flex flex-col items-center justify-center border transition-all ${
                    selected
                      ? 'bg-[#FAF8F4] border-[#181715] text-[#181715] shadow-[0_2px_0_#181715] active:translate-y-0.5 active:shadow-none'
                      : 'bg-white border-[#E5E0D5] text-[#A8A296] hover:border-[#CEC7B8] hover:text-[#6B665C]'
                  }`}
                >
                  <span className="font-math text-base sm:text-lg font-bold leading-none">
                    ×{num}
                  </span>
                  <span className="font-math text-[10px] mt-1.5 text-[#8C867B]">
                    {masteryPct}%
                  </span>
                  {/* Bottom edge mastery bar */}
                  <div className="absolute bottom-0 inset-x-0 h-1 bg-[#EAE5DC]">
                    <div
                      className="h-full bg-[#1B8A5A] transition-all"
                      style={{ width: `${masteryPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-[#ECE8DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-[#6B665C]">
              Fatores ativos:{' '}
              <strong className="font-math text-[#181715]">
                {profile.selectedTables.length === maxTableNum
                  ? `1 a ${maxTableNum}`
                  : profile.selectedTables.join(', ')}
              </strong>
            </span>

            <button
              type="button"
              onClick={() => onStartPractice('custom_tables', profile.selectedTables)}
              className="btn-ink px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2"
            >
              <span>Treinar seleção</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* RIGHT SECONDARY COLUMN (5 cols) */}
      <div className="lg:col-span-5 space-y-5">
        {/* 60-SECOND SPEED SPRINT CARD */}
        <section className="surface-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B665C]">
                Velocidade
              </span>
              <span className="font-math text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F4F1EA] border border-[#E2DDD2] text-[#181715]">
                01:00
              </span>
            </div>

            <h2 className="text-lg font-bold text-[#181715] tracking-tight mt-2">
              Contra o relógio
            </h2>
            <p className="text-xs sm:text-sm text-[#6B665C] mt-1 leading-relaxed">
              Máximo de acertos em 60 segundos. No modo teclado, a resposta é validada no instante em que você completa o número correto.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#ECE8DF] flex items-end justify-between gap-4">
            <div>
              <span className="text-[11px] text-[#8C867B] block">
                Melhor marca
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-math text-2xl font-bold text-[#181715]">
                  {profile.bestTimeAttackScore}
                </span>
                <span className="text-xs text-[#6B665C]">acertos / min</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartPractice('time_attack_60s')}
              className="keycap px-4 py-2.5 rounded-xl text-xs font-semibold text-[#181715]"
            >
              Iniciar 60s
            </button>
          </div>
        </section>

        {/* SPACED REPETITION / WEAK SPOTS CARD */}
        <section className="surface-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B665C]">
                Repetição espaçada
              </span>
              <span className="font-math text-xs text-[#6B665C]">
                {weakestFacts.length > 0
                  ? `${weakestFacts.length} em revisão`
                  : 'Automático'}
              </span>
            </div>

            <h2 className="text-lg font-bold text-[#181715] tracking-tight mt-2">
              Pontos de atenção
            </h2>

            {weakestFacts.length > 0 ? (
              <div className="mt-3">
                <p className="text-xs text-[#6B665C] mb-2.5">
                  Contas com maior tempo de resposta ou erros recentes:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {weakestFacts.map((f) => (
                    <div
                      key={factKey(f.factorA, f.factorB)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF8F4] border border-[#E5E0D5]"
                    >
                      <span className="font-math text-sm font-bold text-[#181715]">
                        {f.factorA} × {f.factorB}
                      </span>
                      <span className="font-math text-[11px] text-[#8C867B]">
                        {(f.avgTimeMs / 1000).toFixed(1).replace('.', ',')}s
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-[#6B665C] mt-1 leading-relaxed">
                Conforme você completa sessões, o algoritmo identifica quais multiplicações exigem mais esforço e monta listas focadas nelas.
              </p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#ECE8DF] flex justify-end">
            <button
              type="button"
              onClick={() => onStartPractice('weak_spots')}
              className="keycap w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-[#181715]"
            >
              Revisar pontos difíceis
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
