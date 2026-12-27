import type { User } from '@supabase/supabase-js';
import type {
  AppStateData,
  DailyProgressRecord,
  FactMastery,
  MasteryLevel,
  PracticeSessionRecord,
  TrainingMode,
  UserProfile,
} from '../types/app';
import { factKey } from './engine';
import { supabase } from './supabase';

const STORAGE_KEY = 'tabuada_diaria_state_v1';

export function createDefaultState(): AppStateData {
  return {
    profile: {
      displayName: 'Estudante',
      avatarUrl: null,
      dailyGoalQuestions: 30,
      selectedTables: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      maxMultiplier: 10,
      totalXp: 0,
      currentStreak: 0,
      bestStreak: 0,
      bestTimeAttackScore: 0,
      lastPracticeDate: null,
      soundEnabled: true,
    },
    facts: {},
    dailyHistory: {},
    sessions: [],
  };
}

export function loadLocalState(): AppStateData {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppStateData>;
    const defaults = createDefaultState();
    return {
      profile: {
        ...defaults.profile,
        ...(parsed.profile ?? {}),
      },
      facts: parsed.facts ?? {},
      dailyHistory: parsed.dailyHistory ?? {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return createDefaultState();
  }
}

export function saveLocalState(state: AppStateData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export async function syncPullAndMergeWithCloud(
  user: User,
  localState: AppStateData
): Promise<AppStateData> {
  if (!supabase) return localState;

  const metaName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split('@')[0] ||
    localState.profile.displayName;
  const metaAvatar =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined) ||
    localState.profile.avatarUrl;

  const [profileRes, factsRes, dailyRes, sessionsRes] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('fact_mastery').select('*').eq('user_id', user.id),
    supabase
      .from('daily_progress')
      .select('*')
      .eq('user_id', user.id)
      .order('practice_date', { ascending: false })
      .limit(90),
    supabase
      .from('practice_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('completed_at', { ascending: false })
      .limit(100),
  ]);

  const cloudProfile = profileRes.data;
  const cloudFactsRows = factsRes.data ?? [];
  const cloudDailyRows = dailyRes.data ?? [];
  const cloudSessionRows = sessionsRes.data ?? [];

  // Merge facts (keep entry with higher attempts or more recent timestamp)
  const mergedFacts: Record<string, FactMastery> = { ...localState.facts };
  const dirtyLocalFacts: FactMastery[] = [];

  const cloudFactMap = new Map<string, FactMastery>();
  for (const row of cloudFactsRows) {
    const k = factKey(row.factor_a, row.factor_b);
    const mapped: FactMastery = {
      factorA: row.factor_a,
      factorB: row.factor_b,
      attempts: row.attempts,
      correctCount: row.correct_count,
      wrongCount: row.wrong_count,
      streak: row.streak,
      avgTimeMs: row.avg_time_ms,
      bestTimeMs: row.best_time_ms,
      difficultyWeight: Number(row.difficulty_weight),
      masteryLevel: Math.min(4, Math.max(0, row.mastery_level)) as MasteryLevel,
      lastPracticedAt: row.last_practiced_at,
    };
    cloudFactMap.set(k, mapped);

    const localFact = localState.facts[k];
    if (!localFact || mapped.attempts >= localFact.attempts) {
      mergedFacts[k] = mapped;
    } else {
      dirtyLocalFacts.push(localFact);
    }
  }

  for (const [k, localFact] of Object.entries(localState.facts)) {
    if (!cloudFactMap.has(k)) {
      dirtyLocalFacts.push(localFact);
    }
  }

  // Merge sessions by UUID
  const cloudSessionIds = new Set(cloudSessionRows.map((s) => s.id));
  const mappedCloudSessions: PracticeSessionRecord[] = cloudSessionRows.map((s) => ({
    id: s.id,
    mode: s.mode as TrainingMode,
    selectedTables: s.selected_tables,
    questionsTotal: s.questions_total,
    correctCount: s.correct_count,
    wrongCount: s.wrong_count,
    accuracyPct: Number(s.accuracy_pct),
    avgResponseMs: s.avg_response_ms,
    durationSeconds: s.duration_seconds,
    xpEarned: s.xp_earned,
    bestCombo: s.best_combo,
    practiceDate: s.practice_date,
    completedAt: s.completed_at,
  }));

  const unsyncedLocalSessions = localState.sessions.filter((s) => !cloudSessionIds.has(s.id));
  const mergedSessions = [...unsyncedLocalSessions, ...mappedCloudSessions]
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .slice(0, 100);

  // Merge daily progress
  const mergedDaily: Record<string, DailyProgressRecord> = { ...localState.dailyHistory };
  const cloudDailyDates = new Set<string>();
  const dirtyDailyRecords: DailyProgressRecord[] = [];

  for (const row of cloudDailyRows) {
    cloudDailyDates.add(row.practice_date);
    const mapped: DailyProgressRecord = {
      practiceDate: row.practice_date,
      questionsAnswered: row.questions_answered,
      correctAnswers: row.correct_answers,
      xpEarned: row.xp_earned,
      timeSpentSeconds: row.time_spent_seconds,
      sessionsCompleted: row.sessions_completed,
      goalTarget: row.goal_target,
      goalCompleted: row.goal_completed,
    };
    const localDay = localState.dailyHistory[row.practice_date];
    if (!localDay || mapped.questionsAnswered >= localDay.questionsAnswered) {
      mergedDaily[row.practice_date] = mapped;
    } else {
      dirtyDailyRecords.push(localDay);
    }
  }

  for (const [dateKey, localDay] of Object.entries(localState.dailyHistory)) {
    if (!cloudDailyDates.has(dateKey)) {
      dirtyDailyRecords.push(localDay);
    }
  }

  // Merge profile
  const mergedLastDate =
    [cloudProfile?.last_practice_date, localState.profile.lastPracticeDate]
      .filter((d): d is string => Boolean(d))
      .sort()
      .pop() ?? null;

  const mergedProfile: UserProfile = cloudProfile
    ? {
        displayName: metaName || cloudProfile.display_name || 'Estudante',
        avatarUrl: metaAvatar || cloudProfile.avatar_url,
        dailyGoalQuestions: cloudProfile.daily_goal_questions,
        selectedTables:
          cloudProfile.selected_tables.length > 0
            ? cloudProfile.selected_tables
            : localState.profile.selectedTables,
        maxMultiplier: cloudProfile.max_multiplier === 12 ? 12 : 10,
        totalXp: Math.max(Number(cloudProfile.total_xp), localState.profile.totalXp),
        currentStreak: Math.max(cloudProfile.current_streak, localState.profile.currentStreak),
        bestStreak: Math.max(cloudProfile.best_streak, localState.profile.bestStreak),
        bestTimeAttackScore: Math.max(
          cloudProfile.best_time_attack_score,
          localState.profile.bestTimeAttackScore
        ),
        lastPracticeDate: mergedLastDate,
        soundEnabled: cloudProfile.sound_enabled,
      }
    : {
        ...localState.profile,
        displayName: metaName || 'Estudante',
        avatarUrl: metaAvatar || null,
      };

  // Push profile & any local guest data that was not in cloud yet
  await Promise.all([
    pushProfileToCloud(user.id, mergedProfile),
    dirtyLocalFacts.length > 0 ? pushFactsToCloud(user.id, dirtyLocalFacts) : Promise.resolve(),
    dirtyDailyRecords.length > 0
      ? pushDailyRecordsToCloud(user.id, dirtyDailyRecords)
      : Promise.resolve(),
    unsyncedLocalSessions.length > 0
      ? pushSessionsToCloud(user.id, unsyncedLocalSessions)
      : Promise.resolve(),
  ]);

  const mergedState: AppStateData = {
    profile: mergedProfile,
    facts: mergedFacts,
    dailyHistory: mergedDaily,
    sessions: mergedSessions,
  };

  saveLocalState(mergedState);
  return mergedState;
}

export async function pushProfileToCloud(userId: string, profile: UserProfile): Promise<void> {
  if (!supabase) return;
  await supabase.from('user_profiles').upsert(
    {
      user_id: userId,
      display_name: profile.displayName,
      avatar_url: profile.avatarUrl,
      daily_goal_questions: profile.dailyGoalQuestions,
      selected_tables: profile.selectedTables,
      max_multiplier: profile.maxMultiplier,
      total_xp: profile.totalXp,
      current_streak: profile.currentStreak,
      best_streak: profile.bestStreak,
      best_time_attack_score: profile.bestTimeAttackScore,
      last_practice_date: profile.lastPracticeDate,
      sound_enabled: profile.soundEnabled,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
}

export async function pushFactsToCloud(userId: string, facts: FactMastery[]): Promise<void> {
  if (!supabase || facts.length === 0) return;
  await supabase.from('fact_mastery').upsert(
    facts.map((f) => ({
      user_id: userId,
      factor_a: f.factorA,
      factor_b: f.factorB,
      attempts: f.attempts,
      correct_count: f.correctCount,
      wrong_count: f.wrongCount,
      streak: f.streak,
      avg_time_ms: f.avgTimeMs,
      best_time_ms: f.bestTimeMs,
      difficulty_weight: f.difficultyWeight,
      mastery_level: f.masteryLevel,
      last_practiced_at: f.lastPracticedAt,
    })),
    { onConflict: 'user_id,factor_a,factor_b' }
  );
}

export async function pushDailyRecordsToCloud(
  userId: string,
  records: DailyProgressRecord[]
): Promise<void> {
  if (!supabase || records.length === 0) return;
  await supabase.from('daily_progress').upsert(
    records.map((r) => ({
      user_id: userId,
      practice_date: r.practiceDate,
      questions_answered: r.questionsAnswered,
      correct_answers: r.correctAnswers,
      xp_earned: r.xpEarned,
      time_spent_seconds: r.timeSpentSeconds,
      sessions_completed: r.sessionsCompleted,
      goal_target: r.goalTarget,
      goal_completed: r.goalCompleted,
      updated_at: new Date().toISOString(),
    })),
    { onConflict: 'user_id,practice_date' }
  );
}

export async function pushSessionsToCloud(
  userId: string,
  sessions: PracticeSessionRecord[]
): Promise<void> {
  if (!supabase || sessions.length === 0) return;
  await supabase.from('practice_sessions').upsert(
    sessions.map((s) => ({
      id: s.id,
      user_id: userId,
      mode: s.mode,
      selected_tables: s.selectedTables,
      questions_total: s.questionsTotal,
      correct_count: s.correctCount,
      wrong_count: s.wrongCount,
      accuracy_pct: s.accuracyPct,
      avg_response_ms: s.avgResponseMs,
      duration_seconds: s.durationSeconds,
      xp_earned: s.xpEarned,
      best_combo: s.bestCombo,
      practice_date: s.practiceDate,
      completed_at: s.completedAt,
    })),
    { onConflict: 'id', ignoreDuplicates: true }
  );
}
