import { useMemo, useState } from 'react';
import { Clock, Grid3x3, Lightbulb, Play, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { factKey, getMentalMathHint } from '../lib/engine';
import type { MasteryLevel, TrainingMode } from '../types/app';

interface MasteryMapViewProps {
  onStartPractice: (mode: TrainingMode, customTables?: number[]) => void;
}

const LEVEL_META: Record<
  MasteryLevel,
  { label: string; cellCls: string; badgeCls: string }
> = {
  0: {
    label: 'Não praticada',
    cellCls: 'bg-slate-100 border-slate-200 text-slate-400 hover:bg-slate-200/70',
    badgeCls: 'bg-slate-100 text-slate-600 border-slate-200',
  },
  1: {
    label: 'Precisa treinar',
    cellCls: 'bg-rose-100 border-rose-300 text-rose-800 hover:bg-rose-200/80',
    badgeCls: 'bg-rose-100 text-rose-700 border-rose-200',
  },
  2: {
    label: 'Aprendendo',
    cellCls: 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200/80',
    badgeCls: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  3: {
    label: 'Bom ritmo',
    cellCls: 'bg-lime-200 border-lime-400 text-lime-950 hover:bg-lime-300/80',
    badgeCls: 'bg-lime-100 text-lime-800 border-lime-300',
  },
  4: {
    label: 'Dominada',
    cellCls: 'bg-[#58CC02] border-[#46A302] text-white hover:brightness-105',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
};

export function MasteryMapView({ onStartPractice }: MasteryMapViewProps) {
  const { state, updatePreferences } = useApp();
  const { facts, profile } = state;

  const gridSize = profile.maxMultiplier;
  const numbers = useMemo(
    () => Array.from({ length: gridSize }, (_, i) => i + 1),
    [gridSize]
  );

  const [cellDisplay, setCellDisplay] = useState<'product' | 'time'>('product');
  const [selectedCell, setSelectedCell] = useState<{ a: number; b: number }>({
    a: 7,
    b: 8,
  });

  const statsSummary = useMemo(() => {
    const counts: Record<MasteryLevel, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };
    let totalTimeSum = 0;
    let practicedCount = 0;

    for (let a = 1; a <= gridSize; a++) {
      for (let b = 1; b <= gridSize; b++) {
        const f = facts[factKey(a, b)];
        const lvl: MasteryLevel = f ? f.masteryLevel : 0;
        counts[lvl]++;
        if (f && f.attempts > 0) {
          totalTimeSum += f.avgTimeMs;
          practicedCount++;
        }
      }
    }

    const totalCells = gridSize * gridSize;
    const weightedPoints =
      counts[4] * 1 + counts[3] * 0.75 + counts[2] * 0.4 + counts[1] * 0.15;
    const overallMasteryPct = Math.round((weightedPoints / totalCells) * 100);
    const globalAvgMs =
      practicedCount > 0 ? Math.round(totalTimeSum / practicedCount) : 0;

    return {
      counts,
      totalCells,
      overallMasteryPct,
      globalAvgMs,
      practicedCount,
    };
  }, [facts, gridSize]);

  const selectedFact = facts[factKey(selectedCell.a, selectedCell.b)];
  const selectedLevel: MasteryLevel = selectedFact ? selectedFact.masteryLevel : 0;
  const selectedAccuracy =
    selectedFact && selectedFact.attempts > 0
      ? Math.round((selectedFact.correctCount / selectedFact.attempts) * 100)
      : null;

  return (
    <div className="space-y-6 pb-8">
      {/* HEADER SUMMARY CARD */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 border-b-4 border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <Grid3x3 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-800">
                Mapa de Domínio {gridSize}×{gridSize}
              </h1>
              <p className="text-xs sm:text-sm font-bold text-slate-500">
                {statsSummary.counts[4]} de {statsSummary.totalCells} contas dominadas
                {statsSummary.globalAvgMs > 0
                  ? ` · Tempo médio geral: ${(statsSummary.globalAvgMs / 1000)
                      .toFixed(1)
                      .replace('.', ',')}s`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* Display mode toggle */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => setCellDisplay('product')}
                className={`whitespace-nowrap px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                  cellDisplay === 'product'
                    ? 'bg-white text-slate-800 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Resultados
              </button>
              <button
                type="button"
                onClick={() => setCellDisplay('time')}
                className={`whitespace-nowrap flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                  cellDisplay === 'time'
                    ? 'bg-white text-slate-800 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                Tempo (s)
              </button>
            </div>

            {/* 10x10 vs 12x12 */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 shrink-0">
              {([10, 12] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => updatePreferences({ maxMultiplier: sz })}
                  className={`whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all ${
                    gridSize === sz
                      ? 'bg-white text-slate-800 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {sz}×{sz}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mastery Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs font-extrabold mb-1.5">
            <span className="text-slate-500">Domínio Total da Tabuada</span>
            <span className="text-emerald-600">{statsSummary.overallMasteryPct}%</span>
          </div>
          <div className="h-3.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <div
              className="h-full bg-[#58CC02] rounded-full transition-all duration-500"
              style={{ width: `${statsSummary.overallMasteryPct}%` }}
            />
          </div>
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-2 text-xs font-extrabold">
          {([4, 3, 2, 1, 0] as MasteryLevel[]).map((lvl) => (
            <div
              key={lvl}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl border ${LEVEL_META[lvl].badgeCls}`}
            >
              <span>{LEVEL_META[lvl].label}:</span>
              <span>{statsSummary.counts[lvl]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE HEATMAP MATRIX */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-4 sm:p-6 overflow-x-auto">
        <div className="min-w-[340px]">
          <div
            className="grid gap-1 sm:gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${gridSize + 1}, minmax(0, 1fr))`,
            }}
          >
            {/* Corner cell */}
            <div className="aspect-square rounded-lg bg-slate-800 text-white font-black text-xs sm:text-sm flex items-center justify-center">
              ×
            </div>

            {/* Top header row */}
            {numbers.map((col) => (
              <div
                key={`col-${col}`}
                className={`aspect-square rounded-lg font-black text-xs sm:text-sm flex items-center justify-center ${
                  selectedCell.b === col
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {col}
              </div>
            ))}

            {/* Rows */}
            {numbers.map((row) => (
              <div key={`row-group-${row}`} className="contents">
                {/* Row header */}
                <div
                  className={`aspect-square rounded-lg font-black text-xs sm:text-sm flex items-center justify-center ${
                    selectedCell.a === row
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {row}
                </div>

                {/* Cells */}
                {numbers.map((col) => {
                  const f = facts[factKey(row, col)];
                  const lvl: MasteryLevel = f ? f.masteryLevel : 0;
                  const isSelected =
                    selectedCell.a === row && selectedCell.b === col;
                  const timeLabel =
                    f && f.attempts > 0
                      ? `${(f.avgTimeMs / 1000).toFixed(1)}`
                      : '—';

                  return (
                    <button
                      key={`${row}x${col}`}
                      type="button"
                      onClick={() => setSelectedCell({ a: row, b: col })}
                      title={`${row} × ${col} = ${row * col} (${LEVEL_META[lvl].label})`}
                      className={`aspect-square rounded-lg border font-extrabold text-[10px] sm:text-xs flex items-center justify-center tabular-nums transition-all ${
                        LEVEL_META[lvl].cellCls
                      } ${
                        isSelected
                          ? 'ring-2 ring-sky-500 ring-offset-1 scale-105 z-10'
                          : ''
                      }`}
                    >
                      {cellDisplay === 'product' ? row * col : timeLabel}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p className="text-[11px] font-bold text-slate-400 mt-3 text-center">
          Toque em qualquer célula da matriz para inspecionar seu tempo médio, precisão e dica mental.
        </p>
      </section>

      {/* SELECTED CELL INSPECTOR CARD */}
      <section className="rounded-3xl bg-white border-2 border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl sm:text-3xl font-black text-slate-800">
                {selectedCell.a} × {selectedCell.b} ={' '}
                <span className="text-[#58CC02]">
                  {selectedCell.a * selectedCell.b}
                </span>
              </span>
              <span
                className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold flex items-center gap-1 ${LEVEL_META[selectedLevel].badgeCls}`}
              >
                {selectedLevel === 4 && <Star className="w-3.5 h-3.5 fill-current" />}
                {LEVEL_META[selectedLevel].label}
              </span>
            </div>

            {selectedFact && selectedFact.attempts > 0 ? (
              <div className="flex flex-wrap gap-4 mt-3 text-xs sm:text-sm font-bold text-slate-600">
                <span>
                  Precisão:{' '}
                  <strong className="text-slate-800">{selectedAccuracy}%</strong> (
                  {selectedFact.correctCount}/{selectedFact.attempts})
                </span>
                <span>
                  Tempo médio:{' '}
                  <strong className="text-slate-800">
                    {(selectedFact.avgTimeMs / 1000).toFixed(2).replace('.', ',')}s
                  </strong>
                </span>
                {selectedFact.bestTimeMs != null && (
                  <span>
                    Melhor tempo:{' '}
                    <strong className="text-emerald-600">
                      {(selectedFact.bestTimeMs / 1000).toFixed(2).replace('.', ',')}s
                    </strong>
                  </span>
                )}
                <span>
                  Sequência atual:{' '}
                  <strong className="text-slate-800">{selectedFact.streak}</strong>
                </span>
              </div>
            ) : (
              <p className="text-sm font-semibold text-slate-500 mt-2">
                Você ainda não respondeu esta multiplicação nos treinos.
              </p>
            )}

            <div className="mt-3 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm font-bold text-amber-900 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{getMentalMathHint(selectedCell.a, selectedCell.b)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onStartPractice('custom_tables', [selectedCell.a])}
            className="shrink-0 flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#1899D6] hover:brightness-105 active:border-b-0 active:translate-y-1 text-white font-black text-xs sm:text-sm uppercase tracking-wide transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            Treinar Tabuada do {selectedCell.a}
          </button>
        </div>
      </section>
    </div>
  );
}
