import type {
  FactMastery,
  MasteryLevel,
  MultiplicationQuestion,
  TrainingMode,
  UserProfile,
} from '../types/app';

export function factKey(a: number, b: number): string {
  return `${a}x${b}`;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getDaysDifference(fromDateKey: string, toDateKey: string): number {
  const a = parseLocalDate(fromDateKey);
  const b = parseLocalDate(toDateKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getLastNDates(days: number, from: Date = new Date()): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(from);
    d.setDate(from.getDate() - i);
    result.push(getLocalDateKey(d));
  }
  return result;
}

export function getActiveStreak(profile: UserProfile, todayKey = getLocalDateKey()): number {
  if (!profile.lastPracticeDate) return 0;
  const diff = getDaysDifference(profile.lastPracticeDate, todayKey);
  if (diff === 0 || diff === 1) {
    return profile.currentStreak;
  }
  return 0;
}

export function computeUpdatedStreak(
  profile: UserProfile,
  todayKey = getLocalDateKey()
): { currentStreak: number; bestStreak: number; lastPracticeDate: string } {
  if (!profile.lastPracticeDate) {
    return {
      currentStreak: 1,
      bestStreak: Math.max(1, profile.bestStreak),
      lastPracticeDate: todayKey,
    };
  }

  const diff = getDaysDifference(profile.lastPracticeDate, todayKey);
  if (diff === 0) {
    const current = Math.max(1, profile.currentStreak);
    return {
      currentStreak: current,
      bestStreak: Math.max(current, profile.bestStreak),
      lastPracticeDate: todayKey,
    };
  }

  if (diff === 1) {
    const next = profile.currentStreak + 1;
    return {
      currentStreak: next,
      bestStreak: Math.max(next, profile.bestStreak),
      lastPracticeDate: todayKey,
    };
  }

  return {
    currentStreak: 1,
    bestStreak: Math.max(1, profile.bestStreak),
    lastPracticeDate: todayKey,
  };
}

export function computeMasteryLevel(
  attempts: number,
  correctCount: number,
  wrongCount: number,
  streak: number,
  avgTimeMs: number
): MasteryLevel {
  if (attempts === 0) return 0;
  const accuracy = correctCount / attempts;

  if (accuracy < 0.65 || (streak === 0 && wrongCount > 0) || avgTimeMs > 5500) {
    return 1; // Precisa treinar
  }
  if (attempts >= 3 && streak >= 3 && accuracy >= 0.9 && avgTimeMs <= 2300) {
    return 4; // Dominado
  }
  if (accuracy >= 0.82 && avgTimeMs <= 3500 && attempts >= 2) {
    return 3; // Bom ritmo
  }
  return 2; // Aprendendo
}

export function updateFactWithAttempt(
  existing: FactMastery | undefined,
  factorA: number,
  factorB: number,
  isCorrect: boolean,
  rawResponseTimeMs: number
): FactMastery {
  const clampedTime = Math.max(300, Math.min(15000, Math.round(rawResponseTimeMs)));
  const prevAttempts = existing?.attempts ?? 0;
  const attempts = prevAttempts + 1;
  const correctCount = (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0);
  const wrongCount = (existing?.wrongCount ?? 0) + (isCorrect ? 0 : 1);
  const streak = isCorrect ? (existing?.streak ?? 0) + 1 : 0;

  const avgTimeMs =
    prevAttempts === 0
      ? clampedTime
      : Math.round(existing!.avgTimeMs * 0.65 + clampedTime * 0.35);

  const bestTimeMs = isCorrect
    ? existing?.bestTimeMs != null
      ? Math.min(existing.bestTimeMs, clampedTime)
      : clampedTime
    : (existing?.bestTimeMs ?? null);

  let weight = existing?.difficultyWeight ?? naturalBaselineWeight(factorA, factorB);

  if (!isCorrect) {
    weight = Math.min(16, Number((weight * 1.8 + 2.4).toFixed(2)));
  } else if (clampedTime <= 2200) {
    weight = Math.max(0.25, Number((weight * 0.68).toFixed(2)));
  } else if (clampedTime <= 3800) {
    weight = Math.max(0.45, Number((weight * 0.85).toFixed(2)));
  } else {
    weight = Math.min(9, Math.max(1.2, Number((weight * 1.08).toFixed(2))));
  }

  const masteryLevel = computeMasteryLevel(attempts, correctCount, wrongCount, streak, avgTimeMs);

  return {
    factorA,
    factorB,
    attempts,
    correctCount,
    wrongCount,
    streak,
    avgTimeMs,
    bestTimeMs,
    difficultyWeight: weight,
    masteryLevel,
    lastPracticedAt: new Date().toISOString(),
  };
}

function naturalBaselineWeight(a: number, b: number): number {
  const hardNums = new Set([6, 7, 8, 9, 12]);
  if (a === 1 || b === 1 || a === 10 || b === 10) return 0.65;
  if (hardNums.has(a) && hardNums.has(b)) return 1.65;
  if (hardNums.has(a) || hardNums.has(b)) return 1.25;
  return 1.0;
}

export function generateChoices(factorA: number, factorB: number): number[] {
  const correct = factorA * factorB;
  const distractors = new Set<number>();

  const candidates = [
    factorA * (factorB + 1),
    factorA * Math.max(1, factorB - 1),
    (factorA + 1) * factorB,
    Math.max(1, factorA - 1) * factorB,
    correct + factorA,
    correct - factorB,
    correct + 2,
    correct - 2,
    correct + 10,
    Math.max(1, correct - 10),
  ];

  for (const c of candidates) {
    if (c > 0 && c !== correct) {
      distractors.add(c);
    }
  }

  const pool = Array.from(distractors);
  // Shuffle pool
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const chosen = pool.slice(0, 3);
  while (chosen.length < 3) {
    const fallback = correct + (chosen.length + 1) * 3;
    if (!chosen.includes(fallback) && fallback !== correct) {
      chosen.push(fallback);
    }
  }

  const all = [correct, ...chosen];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

export function pickNextQuestion(
  mode: TrainingMode,
  selectedTables: number[],
  maxMultiplier: 10 | 12,
  facts: Record<string, FactMastery>,
  recentKeys: string[] = []
): MultiplicationQuestion {
  const tables = selectedTables.length > 0 ? selectedTables : [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const recentSet = new Set(recentKeys.slice(-4));

  interface Candidate {
    a: number;
    b: number;
    key: string;
    weight: number;
    reason: MultiplicationQuestion['reason'];
  }

  const candidates: Candidate[] = [];
  const now = Date.now();

  for (const a of tables) {
    for (let b = 1; b <= maxMultiplier; b++) {
      const key = factKey(a, b);
      const record = facts[key];
      let weight = naturalBaselineWeight(a, b);
      let reason: MultiplicationQuestion['reason'] = 'new';

      if (mode === 'time_attack_60s') {
        // Balanced random distribution with slight preference to non-trivial facts
        weight = a === 1 || b === 1 ? 0.5 : 1.1;
        reason = 'random';
      } else if (record) {
        weight = record.difficultyWeight;
        const hoursSince =
          (now - new Date(record.lastPracticedAt).getTime()) / (1000 * 60 * 60);

        if (record.masteryLevel === 1 || record.wrongCount > record.correctCount) {
          weight *= 2.4;
          reason = 'weak';
        } else if (record.masteryLevel === 2) {
          weight *= 1.4;
          reason = 'review';
        } else if (hoursSince > 20) {
          weight += 0.65;
          reason = 'review';
        } else {
          reason = 'random';
        }

        if (mode === 'weak_spots') {
          if (record.masteryLevel === 1) weight *= 4.5;
          else if (record.masteryLevel === 2) weight *= 2.2;
          else if (record.masteryLevel === 4) weight *= 0.15;
        }
      } else {
        // Unseen fact
        weight = naturalBaselineWeight(a, b) * (mode === 'weak_spots' ? 1.2 : 1.45);
        reason = 'new';
      }

      if (recentSet.has(key)) {
        weight *= 0.04; // Strongly avoid immediate repeats
      }

      candidates.push({ a, b, key, weight, reason });
    }
  }

  const totalWeight = candidates.reduce((acc, c) => acc + c.weight, 0);
  let cursor = Math.random() * totalWeight;
  let picked = candidates[candidates.length - 1];

  for (const c of candidates) {
    cursor -= c.weight;
    if (cursor <= 0) {
      picked = c;
      break;
    }
  }

  return {
    factorA: picked.a,
    factorB: picked.b,
    answer: picked.a * picked.b,
    choices: generateChoices(picked.a, picked.b),
    reason: picked.reason,
  };
}

export function getWeakestFacts(
  facts: Record<string, FactMastery>,
  maxMultiplier: 10 | 12,
  limit = 6
): FactMastery[] {
  return Object.values(facts)
    .filter(
      (f) =>
        f.factorA <= maxMultiplier &&
        f.factorB <= maxMultiplier &&
        f.attempts > 0 &&
        (f.masteryLevel <= 2 || f.wrongCount > 0)
    )
    .sort((a, b) => {
      if (a.masteryLevel !== b.masteryLevel) return a.masteryLevel - b.masteryLevel;
      return b.difficultyWeight - a.difficultyWeight;
    })
    .slice(0, limit);
}

export function getMentalMathHint(a: number, b: number): string {
  const min = Math.min(a, b);
  const max = Math.max(a, b);
  const prod = a * b;

  if (min === 1) return `Qualquer número vezes 1 é ele mesmo: ${max}.`;
  if (min === 10 || max === 10) {
    const other = a === 10 ? b : a;
    return `Multiplicar por 10 é só colocar um zero no final de ${other} → ${prod}.`;
  }
  if (min === 2) return `Vezes 2 é o dobro: ${max} + ${max} = ${prod}.`;
  if (min === 4) {
    const double1 = max * 2;
    return `Dica do ×4 (dobre duas vezes): dobro de ${max} é ${double1}, e o dobro de ${double1} é ${prod}!`;
  }
  if (min === 5) {
    return `Dica do ×5: metade de (${max} × 10 = ${max * 10}) → ${prod}!`;
  }
  if ((a === 7 && b === 8) || (a === 8 && b === 7)) {
    return `Truque clássico em sequência: 5, 6, 7, 8 → 56 = 7 × 8!`;
  }
  if (max === 9 && min <= 10) {
    return `Truque do ×9: (${min} × 10) − ${min} = ${min * 10} − ${min} = ${prod}. (Os dígitos somam 9!)`;
  }
  if (min === 9 && max > 10) {
    return `Truque do ×9: (${max} × 10) − ${max} = ${max * 10} − ${max} = ${prod}.`;
  }
  if (max === 11 && min <= 9) {
    return `Truque do ×11: basta repetir o algarismo ${min} → ${prod}!`;
  }
  if (a === b) {
    return `Quadrado perfeito! Memorize ${a} × ${a} = ${prod} como uma âncora.`;
  }
  if (min === 6 && max % 2 === 0 && max <= 8) {
    return `Truque do 6 × par: termina em ${max} e começa com a metade (${max / 2}) → ${prod}!`;
  }
  // Decompose into x5 + remainder
  if (min > 5) {
    const fivePart = max * 5;
    const rem = min - 5;
    const remPart = max * rem;
    return `Quebre em partes fáceis: (${max} × 5 = ${fivePart}) + (${max} × ${rem} = ${remPart}) = ${prod}.`;
  }
  return `Pense em ${min} grupos de ${max}: ${prod - max} + ${max} = ${prod}.`;
}

export function getLevelFromXp(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const thresholds = [
    { xp: 0, title: 'Iniciante dos Números' },
    { xp: 150, title: 'Explorador da Tabuada' },
    { xp: 400, title: 'Calculista Ágil' },
    { xp: 800, title: 'Mestre dos Reflexos' },
    { xp: 1400, title: 'Relâmpago Matemático' },
    { xp: 2200, title: 'Guardião da Tabuada' },
    { xp: 3300, title: 'Grão-Mestre Mental' },
    { xp: 5000, title: 'Lenda da Multiplicação' },
  ];

  let idx = 0;
  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i].xp) idx = i;
  }

  const currentThreshold = thresholds[idx].xp;
  const nextThreshold =
    idx < thresholds.length - 1 ? thresholds[idx + 1].xp : currentThreshold + 2000;
  const span = nextThreshold - currentThreshold;
  const currentInSpan = xp - currentThreshold;
  const progressPct = Math.min(100, Math.round((currentInSpan / span) * 100));

  return {
    level: idx + 1,
    title: thresholds[idx].title,
    currentLevelXp: currentInSpan,
    nextLevelXp: span,
    progressPct,
  };
}
