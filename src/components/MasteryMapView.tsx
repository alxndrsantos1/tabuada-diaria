import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { factKey, getMentalMathHint } from '../lib/engine';
import type { MasteryLevel, TrainingMode } from '../types/app';

interface MasteryMapViewProps {
  onStartPractice: (mode: TrainingMode, customTables?: number[]) => void;
}

const LEVEL_META: Record<
  MasteryLevel,
  { label: string; cellCls: string; swatchCls: string; tagCls: string }
> = {
  0: {
    label: 'Não vista',
    cellCls: 'bg-[#F4F1EA] border-[#E6E1D6] text-[#9C968B] hover:border-[#CEC7B8]',
    swatchCls: 'bg-[#E6E1D6]',
    tagCls: 'bg-[#F4F1EA] text-[#6B665C] border-[#E2DDD2]',
  },
  1: {
    label: 'Reforçar',
    cellCls: 'bg-[#FADCD4] border-[#F0B9AA] text-[#8F2815] hover:brightness-97',
    swatchCls: 'bg-[#E5532D]',
    tagCls: 'bg-[#FDF3F0] text-[#A13022] border-[#EABFB3]',
  },
  2: {
    label: 'Em ajuste',
    cellCls: 'bg-[#F9E8BE] border-[#EBD08B] text-[#7A5600] hover:brightness-97',
    swatchCls: 'bg-[#E2A922]',
    tagCls: 'bg-[#FBF5E6] text-[#7A5600] border-[#EBD08B]',
  },
  3: {
    label: 'Bom ritmo',
    cellCls: 'bg-[#CBEAD9] border-[#A3D9BC] text-[#125B3A] hover:brightness-97',
    swatchCls: 'bg-[#6CC496]',
    tagCls: 'bg-[#EAF6F0] text-[#125B3A] border-[#B6E2CA]',
  },
  4: {
    label: 'Dominada',
    cellCls: 'bg-[#1B8A5A] border-[#157048] text-white hover:brightness-105',
    swatchCls: 'bg-[#1B8A5A]',
    tagCls: 'bg-[#1B8A5A] text-white border-[#157048]',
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
    <div className="space-y-5 pb-10">
      {/* EDITORIAL PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#6B665C]">
            Mapa de fluência
          </span>
          <h1 className="text-2xl font-bold text-[#181715] tracking-tight mt-0.5">
            Tábua de Pitágoras
          </h1>
          <p className="text-xs sm:text-sm text-[#6B665C] mt-0.5">
            <span className="font-math font-semibold text-[#181715]">
              {statsSummary.counts[4]}
            </span>{' '}
            de{' '}
            <span className="font-math font-semibold text-[#181715]">
              {statsSummary.totalCells}
            </span>{' '}
            operações dominadas ({statsSummary.overallMasteryPct}%)
            {statsSummary.globalAvgMs > 0
              ? ` · ritmo médio ${(statsSummary.globalAvgMs / 1000)
                  .toFixed(1)
                  .replace('.', ',')}s`
              : ''}
          </p>
        </div>

        {/* Segmented Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex rounded-lg bg-[#EAE5DC] p-0.5 border border-[#DDD7CA]">
            <button
              type="button"
              onClick={() => setCellDisplay('product')}
              className={`whitespace-nowrap px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                cellDisplay === 'product'
                  ? 'bg-white text-[#181715] shadow-2xs'
                  : 'text-[#6B665C]'
              }`}
            >
              Produtos
            </button>
            <button
              type="button"
              onClick={() => setCellDisplay('time')}
              className={`whitespace-nowrap px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                cellDisplay === 'time'
                  ? 'bg-white text-[#181715] shadow-2xs'
                  : 'text-[#6B665C]'
              }`}
            >
              Tempo (s)
            </button>
          </div>

          <div className="inline-flex rounded-lg bg-[#EAE5DC] p-0.5 border border-[#DDD7CA]">
            {([10, 12] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => updatePreferences({ maxMultiplier: sz })}
                className={`font-math whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  gridSize === sz
                    ? 'bg-white text-[#181715] shadow-2xs'
                    : 'text-[#6B665C]'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2-COLUMN SPLIT: MATRIX LEFT, LIVE INSPECTOR RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* MATRIX CARD (8 cols) */}
        <section className="lg:col-span-8 surface-card rounded-2xl p-4 sm:p-6 overflow-x-auto">
          <div className="min-w-[330px]">
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${gridSize + 1}, minmax(0, 1fr))`,
              }}
            >
              {/* Top-left corner */}
              <div className="aspect-square rounded-md bg-[#181715] text-[#FAF8F4] font-math font-bold text-xs flex items-center justify-center">
                ×
              </div>

              {/* Column headers */}
              {numbers.map((col) => (
                <div
                  key={`col-${col}`}
                  className={`aspect-square rounded-md font-math font-bold text-xs flex items-center justify-center transition-colors ${
                    selectedCell.b === col
                      ? 'bg-[#181715] text-[#FAF8F4]'
                      : 'bg-[#ECE8DF] text-[#6B665C]'
                  }`}
                >
                  {col}
                </div>
              ))}

              {/* Rows */}
              {numbers.map((row) => (
                <div key={`row-group-${row}`} className="contents">
                  <div
                    className={`aspect-square rounded-md font-math font-bold text-xs flex items-center justify-center transition-colors ${
                      selectedCell.a === row
                        ? 'bg-[#181715] text-[#FAF8F4]'
                        : 'bg-[#ECE8DF] text-[#6B665C]'
                    }`}
                  >
                    {row}
                  </div>

                  {numbers.map((col) => {
                    const f = facts[factKey(row, col)];
                    const lvl: MasteryLevel = f ? f.masteryLevel : 0;
                    const isSelected =
                      selectedCell.a === row && selectedCell.b === col;
                    const timeLabel =
                      f && f.attempts > 0
                        ? `${(f.avgTimeMs / 1000).toFixed(1)}`
                        : '·';

                    return (
                      <button
                        key={`${row}x${col}`}
                        type="button"
                        onClick={() => setSelectedCell({ a: row, b: col })}
                        title={`${row} × ${col} = ${row * col} (${LEVEL_META[lvl].label})`}
                        className={`aspect-square rounded-md border font-math font-semibold text-[10px] sm:text-xs flex items-center justify-center transition-all ${
                          LEVEL_META[lvl].cellCls
                        } ${
                          isSelected
                            ? 'ring-2 ring-[#181715] ring-offset-1 z-10'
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

          {/* Minimal Legend Strip */}
          <div className="mt-5 pt-4 border-t border-[#ECE8DF] flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B665C]">
            <div className="flex flex-wrap items-center gap-3">
              {([0, 1, 2, 3, 4] as MasteryLevel[]).map((lvl) => (
                <div key={lvl} className="flex items-center gap-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-xs ${LEVEL_META[lvl].swatchCls}`}
                  />
                  <span>{LEVEL_META[lvl].label}</span>
                  <span className="font-math font-semibold text-[#181715]">
                    {statsSummary.counts[lvl]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* STICKY INSPECTOR PANEL (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#8C867B]">
              Inspeção
            </span>
            <span
              className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${LEVEL_META[selectedLevel].tagCls}`}
            >
              {LEVEL_META[selectedLevel].label}
            </span>
          </div>

          <div className="font-math text-3xl font-bold text-[#181715] mt-3">
            {selectedCell.a} × {selectedCell.b} ={' '}
            <span className="text-[#1B8A5A]">
              {selectedCell.a * selectedCell.b}
            </span>
          </div>

          {selectedFact && selectedFact.attempts > 0 ? (
            <dl className="mt-5 divide-y divide-[#ECE8DF] border-y border-[#ECE8DF] text-xs">
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#6B665C]">Precisão</dt>
                <dd className="font-math font-semibold text-[#181715]">
                  {selectedAccuracy}% ({selectedFact.correctCount}/
                  {selectedFact.attempts})
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#6B665C]">Tempo médio</dt>
                <dd className="font-math font-semibold text-[#181715]">
                  {(selectedFact.avgTimeMs / 1000).toFixed(2).replace('.', ',')}s
                </dd>
              </div>
              {selectedFact.bestTimeMs != null && (
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#6B665C]">Melhor tempo</dt>
                  <dd className="font-math font-semibold text-[#1B8A5A]">
                    {(selectedFact.bestTimeMs / 1000)
                      .toFixed(2)
                      .replace('.', ',')}
                    s
                  </dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between">
                <dt className="text-[#6B665C]">Acertos seguidos</dt>
                <dd className="font-math font-semibold text-[#181715]">
                  {selectedFact.streak}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-[#6B665C] mt-4 py-3 border-y border-[#ECE8DF]">
              Operação ainda não praticada nas suas sessões.
            </p>
          )}

          <div className="mt-4">
            <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#8C867B] block mb-1.5">
              Atalho mental
            </span>
            <p className="text-xs text-[#181715] leading-relaxed border-l-2 border-[#181715] pl-3 py-0.5">
              {getMentalMathHint(selectedCell.a, selectedCell.b)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartPractice('custom_tables', [selectedCell.a])}
            className="btn-ink w-full mt-6 py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2"
          >
            <span>Praticar tabuada do {selectedCell.a}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </aside>
      </div>
    </div>
  );
}
