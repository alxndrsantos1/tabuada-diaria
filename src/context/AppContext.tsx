import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import type {
  AnswerAttemptLog,
  AppStateData,
  DailyProgressRecord,
  FactMastery,
  PracticeSessionRecord,
  TrainingMode,
  UserProfile,
} from '../types/app';
import {
  computeUpdatedStreak,
  factKey,
  getActiveStreak,
  getLocalDateKey,
  updateFactWithAttempt,
} from '../lib/engine';
import {
  createDefaultState,
  loadLocalState,
  pushDailyRecordsToCloud,
  pushFactsToCloud,
  pushProfileToCloud,
  pushSessionsToCloud,
  saveLocalState,
  syncPullAndMergeWithCloud,
} from '../lib/sync';
import { signInWithGoogle, signOutUser, supabase } from '../lib/supabase';

export interface CompletedSessionInput {
  mode: TrainingMode;
  selectedTables: number[];
  attempts: AnswerAttemptLog[];
  durationSeconds: number;
  bestCombo: number;
}

export interface CompletedSessionSummary {
  session: PracticeSessionRecord;
  dailyGoalJustCompleted: boolean;
  newTimeAttackRecord: boolean;
  activeStreak: number;
  streakIncremented: boolean;
  todayAnswered: number;
  dailyGoalTarget: number;
  missedFacts: Array<{ factorA: number; factorB: number; answer: number }>;
}

interface AppContextValue {
  state: AppStateData;
  user: User | null;
  isAuthLoading: boolean;
  isSyncing: boolean;
  authError: string | null;
  showGoogleSetupModal: boolean;
  setShowGoogleSetupModal: (open: boolean) => void;
  activeStreak: number;
  todayProgress: DailyProgressRecord;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  syncNow: () => Promise<void>;
  updatePreferences: (patch: Partial<Pick<UserProfile, 'dailyGoalQuestions' | 'selectedTables' | 'maxMultiplier' | 'soundEnabled'>>) => void;
  completeSession: (input: CompletedSessionInput) => CompletedSessionSummary;
  resetGuestData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppStateData>(() => loadLocalState());
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(Boolean(supabase));
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showGoogleSetupModal, setShowGoogleSetupModal] = useState<boolean>(false);

  // Sync helper
  const performCloudSync = useCallback(async (currentUser: User) => {
    setIsSyncing(true);
    try {
      const latestLocal = loadLocalState();
      const merged = await syncPullAndMergeWithCloud(currentUser, latestLocal);
      setState(merged);
    } catch (err) {
      console.error('Erro ao sincronizar com Supabase:', err);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    if (!supabase) {
      setIsAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const sessionUser = data.session?.user ?? null;
      setUser(sessionUser);
      setIsAuthLoading(false);
      if (sessionUser) {
        performCloudSync(sessionUser);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      if (event === 'SIGNED_IN' && sessionUser) {
        performCloudSync(sessionUser);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [performCloudSync]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    const res = await signInWithGoogle();
    if (res.needsProviderSetup) {
      setShowGoogleSetupModal(true);
      return;
    }
    if (res.error) {
      setAuthError(res.error);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setUser(null);
  }, []);

  const syncNow = useCallback(async () => {
    if (!user) return;
    await performCloudSync(user);
  }, [user, performCloudSync]);

  const updatePreferences = useCallback(
    (
      patch: Partial<
        Pick<
          UserProfile,
          'dailyGoalQuestions' | 'selectedTables' | 'maxMultiplier' | 'soundEnabled'
        >
      >
    ) => {
      setState((prev) => {
        const updatedProfile: UserProfile = {
          ...prev.profile,
          ...patch,
        };
        const todayKey = getLocalDateKey();
        const existingToday = prev.dailyHistory[todayKey];
        const updatedDaily = existingToday
          ? {
              ...prev.dailyHistory,
              [todayKey]: {
                ...existingToday,
                goalTarget: updatedProfile.dailyGoalQuestions,
                goalCompleted:
                  existingToday.goalCompleted ||
                  existingToday.questionsAnswered >= updatedProfile.dailyGoalQuestions,
              },
            }
          : prev.dailyHistory;

        const nextState: AppStateData = {
          ...prev,
          profile: updatedProfile,
          dailyHistory: updatedDaily,
        };
        saveLocalState(nextState);

        if (user) {
          pushProfileToCloud(user.id, updatedProfile).catch(console.error);
        }

        return nextState;
      });
    },
    [user]
  );

  const completeSession = useCallback(
    (input: CompletedSessionInput): CompletedSessionSummary => {
      const todayKey = getLocalDateKey();
      const questionsTotal = input.attempts.length;
      const correctCount = input.attempts.filter((a) => a.isCorrect).length;
      const wrongCount = questionsTotal - correctCount;
      const accuracyPct =
        questionsTotal > 0 ? Number(((correctCount / questionsTotal) * 100).toFixed(1)) : 0;
      const avgResponseMs =
        questionsTotal > 0
          ? Math.round(
              input.attempts.reduce((acc, a) => acc + a.responseTimeMs, 0) / questionsTotal
            )
          : 0;

      // Read latest state synchronously from localStorage/current reference to guarantee clean result
      const prev = loadLocalState();

      const updatedFacts: Record<string, FactMastery> = { ...prev.facts };
      const touchedFactsMap = new Map<string, FactMastery>();
      const missedMap = new Map<string, { factorA: number; factorB: number; answer: number }>();

      let fastAnswersCount = 0;
      for (const att of input.attempts) {
        const k = factKey(att.factorA, att.factorB);
        const updated = updateFactWithAttempt(
          updatedFacts[k],
          att.factorA,
          att.factorB,
          att.isCorrect,
          att.responseTimeMs
        );
        updatedFacts[k] = updated;
        touchedFactsMap.set(k, updated);

        if (att.isCorrect && att.responseTimeMs <= 2200) {
          fastAnswersCount++;
        }
        if (!att.isCorrect) {
          missedMap.set(k, {
            factorA: att.factorA,
            factorB: att.factorB,
            answer: att.expected,
          });
        }
      }

      const prevToday: DailyProgressRecord = prev.dailyHistory[todayKey] ?? {
        practiceDate: todayKey,
        questionsAnswered: 0,
        correctAnswers: 0,
        xpEarned: 0,
        timeSpentSeconds: 0,
        sessionsCompleted: 0,
        goalTarget: prev.profile.dailyGoalQuestions,
        goalCompleted: false,
      };

      const newTodayAnswered = prevToday.questionsAnswered + questionsTotal;
      const wasGoalDone = prevToday.goalCompleted;
      const isGoalDoneNow =
        wasGoalDone || newTodayAnswered >= prev.profile.dailyGoalQuestions;
      const dailyGoalJustCompleted = !wasGoalDone && isGoalDoneNow && questionsTotal > 0;

      // Gamified XP formula
      let xpEarned =
        correctCount * 4 +
        fastAnswersCount * 2 +
        Math.min(input.bestCombo, 25) * 2;

      if (wrongCount === 0 && correctCount >= 10) {
        xpEarned += 15; // Perfect accuracy bonus
      }
      if (dailyGoalJustCompleted) {
        xpEarned += 30; // Daily goal trophy bonus
      }

      const updatedToday: DailyProgressRecord = {
        practiceDate: todayKey,
        questionsAnswered: newTodayAnswered,
        correctAnswers: prevToday.correctAnswers + correctCount,
        xpEarned: prevToday.xpEarned + xpEarned,
        timeSpentSeconds: prevToday.timeSpentSeconds + input.durationSeconds,
        sessionsCompleted: prevToday.sessionsCompleted + 1,
        goalTarget: prev.profile.dailyGoalQuestions,
        goalCompleted: isGoalDoneNow,
      };

      const prevActiveStreak = getActiveStreak(prev.profile, todayKey);
      const streakUpdate =
        questionsTotal > 0
          ? computeUpdatedStreak(prev.profile, todayKey)
          : {
              currentStreak: prev.profile.currentStreak,
              bestStreak: prev.profile.bestStreak,
              lastPracticeDate: prev.profile.lastPracticeDate,
            };

      const streakIncremented =
        questionsTotal > 0 &&
        (prev.profile.lastPracticeDate !== todayKey || prevActiveStreak === 0);

      const newTimeAttackRecord =
        input.mode === 'time_attack_60s' &&
        correctCount > prev.profile.bestTimeAttackScore &&
        correctCount > 0;

      const updatedProfile: UserProfile = {
        ...prev.profile,
        totalXp: prev.profile.totalXp + xpEarned,
        currentStreak: streakUpdate.currentStreak,
        bestStreak: streakUpdate.bestStreak,
        lastPracticeDate: streakUpdate.lastPracticeDate,
        bestTimeAttackScore: newTimeAttackRecord
          ? correctCount
          : prev.profile.bestTimeAttackScore,
      };

      const sessionRecord: PracticeSessionRecord = {
        id:
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        mode: input.mode,
        selectedTables: input.selectedTables,
        questionsTotal,
        correctCount,
        wrongCount,
        accuracyPct,
        avgResponseMs,
        durationSeconds: input.durationSeconds,
        xpEarned,
        bestCombo: input.bestCombo,
        practiceDate: todayKey,
        completedAt: new Date().toISOString(),
      };

      const nextState: AppStateData = {
        profile: updatedProfile,
        facts: updatedFacts,
        dailyHistory: {
          ...prev.dailyHistory,
          [todayKey]: updatedToday,
        },
        sessions: [sessionRecord, ...prev.sessions].slice(0, 100),
      };

      saveLocalState(nextState);
      setState(nextState);

      if (user) {
        setIsSyncing(true);
        Promise.all([
          pushProfileToCloud(user.id, updatedProfile),
          pushFactsToCloud(user.id, Array.from(touchedFactsMap.values())),
          pushDailyRecordsToCloud(user.id, [updatedToday]),
          pushSessionsToCloud(user.id, [sessionRecord]),
        ])
          .catch((err) => console.error('Erro ao salvar sessão na nuvem:', err))
          .finally(() => setIsSyncing(false));
      }

      return {
        session: sessionRecord,
        dailyGoalJustCompleted,
        newTimeAttackRecord,
        activeStreak: updatedProfile.currentStreak,
        streakIncremented,
        todayAnswered: newTodayAnswered,
        dailyGoalTarget: updatedProfile.dailyGoalQuestions,
        missedFacts: Array.from(missedMap.values()),
      };
    },
    [user]
  );

  const resetGuestData = useCallback(() => {
    if (user) return;
    const fresh = createDefaultState();
    saveLocalState(fresh);
    setState(fresh);
  }, [user]);

  const todayKey = getLocalDateKey();
  const activeStreak = useMemo(
    () => getActiveStreak(state.profile, todayKey),
    [state.profile, todayKey]
  );

  const todayProgress: DailyProgressRecord = useMemo(
    () =>
      state.dailyHistory[todayKey] ?? {
        practiceDate: todayKey,
        questionsAnswered: 0,
        correctAnswers: 0,
        xpEarned: 0,
        timeSpentSeconds: 0,
        sessionsCompleted: 0,
        goalTarget: state.profile.dailyGoalQuestions,
        goalCompleted: false,
      },
    [state.dailyHistory, todayKey, state.profile.dailyGoalQuestions]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      user,
      isAuthLoading,
      isSyncing,
      authError,
      showGoogleSetupModal,
      setShowGoogleSetupModal,
      activeStreak,
      todayProgress,
      loginWithGoogle,
      logout,
      syncNow,
      updatePreferences,
      completeSession,
      resetGuestData,
    }),
    [
      state,
      user,
      isAuthLoading,
      isSyncing,
      authError,
      showGoogleSetupModal,
      activeStreak,
      todayProgress,
      loginWithGoogle,
      logout,
      syncNow,
      updatePreferences,
      completeSession,
      resetGuestData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
