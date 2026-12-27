export type TrainingMode =
  | 'smart_daily'
  | 'custom_tables'
  | 'time_attack_60s'
  | 'weak_spots';

export type MasteryLevel = 0 | 1 | 2 | 3 | 4;

export interface FactMastery {
  factorA: number;
  factorB: number;
  attempts: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  avgTimeMs: number;
  bestTimeMs: number | null;
  difficultyWeight: number;
  masteryLevel: MasteryLevel;
  lastPracticedAt: string;
}

export interface DailyProgressRecord {
  practiceDate: string; // YYYY-MM-DD in local timezone
  questionsAnswered: number;
  correctAnswers: number;
  xpEarned: number;
  timeSpentSeconds: number;
  sessionsCompleted: number;
  goalTarget: number;
  goalCompleted: boolean;
}

export interface PracticeSessionRecord {
  id: string;
  mode: TrainingMode;
  selectedTables: number[];
  questionsTotal: number;
  correctCount: number;
  wrongCount: number;
  accuracyPct: number;
  avgResponseMs: number;
  durationSeconds: number;
  xpEarned: number;
  bestCombo: number;
  practiceDate: string;
  completedAt: string;
}

export interface UserProfile {
  displayName: string;
  avatarUrl: string | null;
  dailyGoalQuestions: number;
  selectedTables: number[];
  maxMultiplier: 10 | 12;
  totalXp: number;
  currentStreak: number;
  bestStreak: number;
  bestTimeAttackScore: number;
  lastPracticeDate: string | null;
  soundEnabled: boolean;
}

export interface AppStateData {
  profile: UserProfile;
  facts: Record<string, FactMastery>;
  dailyHistory: Record<string, DailyProgressRecord>;
  sessions: PracticeSessionRecord[];
}

export interface MultiplicationQuestion {
  factorA: number;
  factorB: number;
  answer: number;
  choices: number[];
  reason: 'weak' | 'new' | 'review' | 'random';
}

export interface AnswerAttemptLog {
  factorA: number;
  factorB: number;
  expected: number;
  given: number;
  isCorrect: boolean;
  responseTimeMs: number;
}
