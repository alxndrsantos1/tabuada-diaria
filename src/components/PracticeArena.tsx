import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Delete,
  Flame,
  Grid2x2,
  Keyboard,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  type CompletedSessionSummary,
  useApp,
} from '../context/AppContext';
import {
  factKey,
  generateChoices,
  getMentalMathHint,
  pickNextQuestion,
} from '../lib/engine';
import {
  playCelebrationSound,
  playCorrectSound,
  playCountdownTick,
  playWrongSound,
} from '../lib/sound';
import type {
  AnswerAttemptLog,
  MultiplicationQuestion,
  TrainingMode,
} from '../types/app';

interface PracticeArenaProps {
  mode: TrainingMode;
  customTables?: number[];
  onExit: () => void;
  onRestart: (mode: TrainingMode, customTables?: number[]) => void;
}

const LESSON_TARGET_QUESTIONS = 15;
const TIME_ATTACK_SECONDS = 60;

type InputMethod = 'numpad' | 'choices';

interface FeedbackState {
  isCorrect: boolean;
  givenAnswer: number;
  correctAnswer: number;
  hint: string;
}

export function PracticeArena({
  mode,
  customTables,
  onExit,
  onRestart,
}: PracticeArenaProps) {
  const { state, completeSession, updatePreferences } = useApp();
  const { profile, facts } = state;

  const activeTables = useMemo(
    () =>
      customTables && customTables.length > 0
        ? customTables
        : profile.selectedTables,
    [customTables, profile.selectedTables]
  );

  const isTimeAttack = mode === 'time_attack_60s';

  const [inputMethod, setInputMethod] = useState<InputMethod>('numpad');
  const [typedValue, setTypedValue] = useState<string>('');
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [attempts, setAttempts] = useState<AnswerAttemptLog[]>([]);
  const [retryQueue, setRetryQueue] = useState<MultiplicationQuestion[]>([]);
  const [isRetryQuestion, setIsRetryQuestion] = useState<boolean>(false);
  const [completedMainCount, setCompletedMainCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [floatingXp, setFloatingXp] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(TIME_ATTACK_SECONDS);
  const [summary, setSummary] = useState<CompletedSessionSummary | null>(null);

  const recentKeysRef = useRef<string[]>([]);
  const sessionStartMsRef = useRef<number>(Date.now());
  const questionStartMsRef = useRef<number>(Date.now());
  const hasFinishedRef = useRef<boolean>(false);
  const attemptsRef = useRef<AnswerAttemptLog[]>([]);
  const bestComboRef = useRef<number>(0);

  const [currentQuestion, setCurrentQuestion] = useState<MultiplicationQuestion>(() => {
    const initial = pickNextQuestion(
      mode,
      activeTables,
      profile.maxMultiplier,
      facts,
      []
    );
    recentKeysRef.current = [factKey(initial.factorA, initial.factorB)];
    return initial;
  });

  // Finalize session once
  const finishSession = useCallback(
    (finalAttempts: AnswerAttemptLog[], finalBestCombo: number) => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - sessionStartMsRef.current) / 1000)
      );
      const result = completeSession({
        mode,
        selectedTables: activeTables,
        attempts: finalAttempts,
        durationSeconds: isTimeAttack ? TIME_ATTACK_SECONDS : durationSeconds,
        bestCombo: finalBestCombo,
      });
      playCelebrationSound(profile.soundEnabled);
      setSummary(result);
    },
    [activeTables, completeSession, isTimeAttack, mode, profile.soundEnabled]
  );

  // 60s Time Attack Countdown
  useEffect(() => {
    if (!isTimeAttack || summary) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          finishSession(attemptsRef.current, bestComboRef.current);
          return 0;
        }
        const next = prev - 1;
        if (next <= 5 && next > 0) {
          playCountdownTick(profile.soundEnabled);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [finishSession, isTimeAttack, profile.soundEnabled, summary]);

  const advanceToNextQuestion = useCallback(
    (
      nextMainCount: number,
      nextRetryQueue: MultiplicationQuestion[],
      latestAttempts: AnswerAttemptLog[],
      latestBestCombo: number
    ) => {
      setFeedback(null);
      setTypedValue('');

      if (!isTimeAttack && nextMainCount >= LESSON_TARGET_QUESTIONS) {
        if (nextRetryQueue.length > 0) {
          const [retryHead, ...rest] = nextRetryQueue;
          setRetryQueue(rest);
          setIsRetryQuestion(true);
          setCurrentQuestion({
            ...retryHead,
            choices: generateChoices(retryHead.factorA, retryHead.factorB),
          });
          questionStartMsRef.current = Date.now();
          return;
        }
        finishSession(latestAttempts, latestBestCombo);
        return;
      }

      setIsRetryQuestion(false);
      const nextQ = pickNextQuestion(
        mode,
        activeTables,
        profile.maxMultiplier,
        facts,
        recentKeysRef.current
      );
      recentKeysRef.current = [
        ...recentKeysRef.current.slice(-5),
        factKey(nextQ.factorA, nextQ.factorB),
      ];
      setCurrentQuestion(nextQ);
      questionStartMsRef.current = Date.now();
    },
    [activeTables, facts, finishSession, isTimeAttack, mode, profile.maxMultiplier]
  );

  const submitNumericAnswer = useCallback(
    (givenNumber: number) => {
      if (summary || feedback) return;
      if (Number.isNaN(givenNumber)) return;

      const responseTimeMs = Date.now() - questionStartMsRef.current;
      const isCorrect = givenNumber === currentQuestion.answer;

      const newAttempt: AnswerAttemptLog = {
        factorA: currentQuestion.factorA,
        factorB: currentQuestion.factorB,
        expected: currentQuestion.answer,
        given: givenNumber,
        isCorrect,
        responseTimeMs,
      };

      const updatedAttempts = [...attemptsRef.current, newAttempt];
      attemptsRef.current = updatedAttempts;
      setAttempts(updatedAttempts);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const nextBestCombo = Math.max(bestComboRef.current, nextCombo);
      bestComboRef.current = nextBestCombo;
      setCombo(nextCombo);
      setBestCombo(nextBestCombo);

      const nextMainCount = isRetryQuestion
        ? completedMainCount
        : completedMainCount + 1;
      if (!isRetryQuestion) {
        setCompletedMainCount(nextMainCount);
      }

      let updatedRetryQueue = retryQueue;
      if (!isTimeAttack && !isCorrect) {
        updatedRetryQueue = [...retryQueue, currentQuestion];
        setRetryQueue(updatedRetryQueue);
      }

      if (isCorrect) {
        playCorrectSound(nextCombo, profile.soundEnabled);
        const gainedXp = responseTimeMs <= 2200 ? 6 : 4;
        setFloatingXp(gainedXp);
        setTimeout(() => setFloatingXp(null), 650);

        if (isTimeAttack) {
          advanceToNextQuestion(
            nextMainCount,
            updatedRetryQueue,
            updatedAttempts,
            nextBestCombo
          );
        } else {
          setFeedback({
            isCorrect: true,
            givenAnswer: givenNumber,
            correctAnswer: currentQuestion.answer,
            hint: '',
          });
          setTimeout(() => {
            advanceToNextQuestion(
              nextMainCount,
              updatedRetryQueue,
              updatedAttempts,
              nextBestCombo
            );
          }, 360);
        }
      } else {
        playWrongSound(profile.soundEnabled);
        if (isTimeAttack) {
          // Brief red shake without blocking the 60s clock
          setFeedback({
            isCorrect: false,
            givenAnswer: givenNumber,
            correctAnswer: currentQuestion.answer,
            hint: '',
          });
          setTimeout(() => {
            advanceToNextQuestion(
              nextMainCount,
              updatedRetryQueue,
              updatedAttempts,
              nextBestCombo
            );
          }, 420);
        } else {
          setFeedback({
            isCorrect: false,
            givenAnswer: givenNumber,
            correctAnswer: currentQuestion.answer,
            hint: getMentalMathHint(
              currentQuestion.factorA,
              currentQuestion.factorB
            ),
          });
        }
      }
    },
    [
      advanceToNextQuestion,
      combo,
      completedMainCount,
      currentQuestion,
      feedback,
      isRetryQuestion,
      isTimeAttack,
      profile.soundEnabled,
      retryQueue,
      summary,
    ]
  );

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (summary || feedback) return;
      setTypedValue((prev) => {
        if (prev.length >= 3) return prev;
        const next = prev === '0' ? digit : prev + digit;
        // Auto-submit in Time Attack when exact answer digits match for lightning speed!
        if (isTimeAttack && Number(next) === currentQuestion.answer) {
          setTimeout(() => submitNumericAnswer(Number(next)), 0);
        }
        return next;
      });
    },
    [currentQuestion.answer, feedback, isTimeAttack, submitNumericAnswer, summary]
  );

  const handleBackspace = useCallback(() => {
    if (summary || feedback) return;
    setTypedValue((prev) => prev.slice(0, -1));
  }, [feedback, summary]);

  const handleContinueAfterWrong = useCallback(() => {
    if (!feedback || feedback.isCorrect || isTimeAttack) return;
    advanceToNextQuestion(
      completedMainCount,
      retryQueue,
      attemptsRef.current,
      bestComboRef.current
    );
  }, [advanceToNextQuestion, completedMainCount, feedback, isTimeAttack, retryQueue]);

  // Physical Keyboard Support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary) return;
      if (e.key === 'Escape') {
        onExit();
        return;
      }
      if (feedback && !feedback.isCorrect && !isTimeAttack) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleContinueAfterWrong();
        }
        return;
      }
      if (feedback) return;

      if (inputMethod === 'choices') {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const val = currentQuestion.choices[idx];
          if (val !== undefined) {
            submitNumericAnswer(val);
          }
        }
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Enter' && typedValue.length > 0) {
        e.preventDefault();
        submitNumericAnswer(Number(typedValue));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentQuestion.choices,
    feedback,
    handleBackspace,
    handleContinueAfterWrong,
    handleDigitPress,
    inputMethod,
    isTimeAttack,
    onExit,
    submitNumericAnswer,
    summary,
    typedValue,
  ]);

  // VICTORY / SUMMARY SCREEN
  if (summary) {
    const { session } = summary;
    const avgSec = (session.avgResponseMs / 1000).toFixed(1).replace('.', ',');

    return (
      <div className="min-h-dvh bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border-2 border-slate-200 p-6 sm:p-7 shadow-sm animate-pop">
          <div className="flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-3xl bg-amber-100 border-b-4 border-amber-300 flex items-center justify-center mb-4">
              <Trophy className="w-11 h-11 text-amber-500 fill-amber-400" />
            </div>

            {summary.newTimeAttackRecord && (
              <span className="mb-2 px-3 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-xs uppercase tracking-wider">
                ⚡ Novo Recorde de 60s!
              </span>
            )}
            {summary.dailyGoalJustCompleted && (
              <span className="mb-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black text-xs uppercase tracking-wider">
                🎯 Meta Diária Concluída (+30 XP Bônus!)
              </span>
            )}

            <h1 className="text-2xl sm:text-3xl font-black text-slate-800">
              {isTimeAttack ? 'Tempo Esgotado!' : 'Treino Concluído!'}
            </h1>
            <p className="text-sm font-bold text-slate-500 mt-1">
              {summary.streakIncremented
                ? `Sua ofensiva subiu para ${summary.activeStreak} dia(s)! 🔥`
                : `Progresso diário: ${summary.todayAnswered}/${summary.dailyGoalTarget} questões hoje`}
            </p>
          </div>

          {/* 4 Gamified Stat Boxes */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-3.5 text-center">
              <span className="text-[11px] font-extrabold uppercase text-amber-700 block">
                XP Ganho
              </span>
              <span className="text-2xl font-black text-amber-600 flex items-center justify-center gap-1 mt-0.5">
                <Zap className="w-5 h-5 fill-amber-400" />+{session.xpEarned}
              </span>
            </div>

            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3.5 text-center">
              <span className="text-[11px] font-extrabold uppercase text-emerald-700 block">
                {isTimeAttack ? 'Acertos em 60s' : 'Precisão'}
              </span>
              <span className="text-2xl font-black text-emerald-600 block mt-0.5">
                {isTimeAttack ? session.correctCount : `${session.accuracyPct}%`}
              </span>
            </div>

            <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-3.5 text-center">
              <span className="text-[11px] font-extrabold uppercase text-sky-700 block">
                Tempo Médio
              </span>
              <span className="text-2xl font-black text-sky-600 block mt-0.5">
                {avgSec}s
              </span>
            </div>

            <div className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-3.5 text-center">
              <span className="text-[11px] font-extrabold uppercase text-orange-700 block">
                Melhor Combo
              </span>
              <span className="text-2xl font-black text-orange-600 flex items-center justify-center gap-1 mt-0.5">
                <Flame className="w-5 h-5 fill-orange-500" />
                {bestCombo}x
              </span>
            </div>
          </div>

          {summary.missedFacts.length > 0 && (
            <div className="mt-5 p-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200">
              <span className="text-xs font-extrabold uppercase text-slate-400 block mb-2">
                Reforçadas na repetição inteligente:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {summary.missedFacts.map((m) => (
                  <span
                    key={`${m.factorA}x${m.factorB}`}
                    className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700"
                  >
                    {m.factorA} × {m.factorB} = {m.answer}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => onRestart(mode, customTables)}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] hover:brightness-105 active:border-b-0 active:translate-y-1 text-white font-black text-sm uppercase tracking-wide transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              Treinar Novamente
            </button>
            <button
              type="button"
              onClick={onExit}
              className="w-full py-3.5 px-5 rounded-2xl bg-white border-2 border-slate-200 border-b-4 hover:bg-slate-50 active:border-b-2 active:translate-y-0.5 text-slate-700 font-black text-sm uppercase tracking-wide transition-all"
            >
              Voltar ao Painel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // PROGRESS CALCULATION
  const lessonProgressPct = isTimeAttack
    ? Math.round((secondsLeft / TIME_ATTACK_SECONDS) * 100)
    : Math.min(
        100,
        Math.round(
          ((completedMainCount - retryQueue.length * 0.25) /
            LESSON_TARGET_QUESTIONS) *
            100
        )
      );

  const reasonBadge = isRetryQuestion
    ? { text: 'Revisão do Erro 🔄', cls: 'bg-rose-100 text-rose-700' }
    : isTimeAttack
    ? { text: 'Contra o Relógio ⚡', cls: 'bg-amber-100 text-amber-800' }
    : currentQuestion.reason === 'weak'
    ? { text: 'Ponto Fraco 🎯', cls: 'bg-rose-100 text-rose-700' }
    : currentQuestion.reason === 'new'
    ? { text: 'Conta Nova ✨', cls: 'bg-sky-100 text-sky-700' }
    : { text: 'Fixação 🧠', cls: 'bg-emerald-100 text-emerald-700' };

  const correctCountSoFar = attempts.filter((a) => a.isCorrect).length;

  return (
    <div className="min-h-dvh bg-slate-50 flex flex-col justify-between select-none">
      {/* TOP BAR */}
      <div className="max-w-xl w-full mx-auto px-4 pt-4 pb-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Sair do treino"
          className="p-2 rounded-xl text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Progress or Timer Bar */}
        <div className="flex-1 h-4 bg-slate-200 rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isTimeAttack
                ? secondsLeft <= 10
                  ? 'bg-rose-500'
                  : secondsLeft <= 20
                  ? 'bg-amber-400'
                  : 'bg-[#58CC02]'
                : 'bg-[#58CC02]'
            }`}
            style={{ width: `${Math.max(4, lessonProgressPct)}%` }}
          />
        </div>

        {/* Right Metric: Timer or Question Counter */}
        {isTimeAttack ? (
          <div
            className={`flex items-center gap-1 px-3 py-1 rounded-xl font-black text-sm ${
              secondsLeft <= 10
                ? 'bg-rose-100 text-rose-600 animate-pulse'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            <Timer className="w-4 h-4" />
            {secondsLeft}s
          </div>
        ) : (
          <span className="text-xs font-black text-slate-500 tabular-nums">
            {Math.min(completedMainCount, LESSON_TARGET_QUESTIONS)}/{LESSON_TARGET_QUESTIONS}
          </span>
        )}

        <button
          type="button"
          onClick={() => updatePreferences({ soundEnabled: !profile.soundEnabled })}
          className="p-2 rounded-xl text-slate-400 hover:bg-slate-200/60"
        >
          {profile.soundEnabled ? (
            <Volume2 className="w-5 h-5 text-slate-600" />
          ) : (
            <VolumeX className="w-5 h-5 text-slate-400" />
          )}
        </button>
      </div>

      {/* QUESTION ARENA */}
      <div className="max-w-md w-full mx-auto px-4 flex-1 flex flex-col justify-center py-2">
        {/* Status row: Reason badge + Combo + Input mode toggle */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`px-3 py-1 rounded-xl text-xs font-extrabold ${reasonBadge.cls}`}
          >
            {reasonBadge.text}
          </span>

          <div className="flex items-center gap-2">
            {isTimeAttack && (
              <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-700 text-xs font-black">
                ✓ {correctCountSoFar}
              </span>
            )}
            {combo >= 2 && (
              <span className="px-2.5 py-1 rounded-xl bg-orange-100 text-orange-600 text-xs font-black flex items-center gap-1 animate-pop">
                <Flame className="w-3.5 h-3.5 fill-orange-500" />
                {combo}x
              </span>
            )}

            <button
              type="button"
              onClick={() =>
                setInputMethod((m) => (m === 'numpad' ? 'choices' : 'numpad'))
              }
              title={
                inputMethod === 'numpad'
                  ? 'Mudar para Múltipla Escolha'
                  : 'Mudar para Teclado Numérico'
              }
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white border-2 border-slate-200 text-xs font-extrabold text-slate-600 hover:bg-slate-100"
            >
              {inputMethod === 'numpad' ? (
                <>
                  <Grid2x2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">4 Opções</span>
                </>
              ) : (
                <>
                  <Keyboard className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Teclado</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Big Multiplication Card */}
        <div
          className={`relative rounded-3xl bg-white border-2 p-6 sm:p-8 text-center shadow-xs transition-colors ${
            feedback
              ? feedback.isCorrect
                ? 'border-[#58CC02] bg-emerald-50/40 animate-pop'
                : 'border-rose-400 bg-rose-50/40 animate-shake'
              : 'border-slate-200'
          }`}
        >
          {floatingXp !== null && (
            <div className="absolute right-5 top-4 px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 font-black text-xs animate-float-up">
              +{floatingXp} XP
            </div>
          )}

          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
            Quanto é?
          </p>

          <div className="flex items-center justify-center gap-3 sm:gap-4 text-5xl sm:text-6xl font-black text-slate-800 tracking-tight">
            <span>{currentQuestion.factorA}</span>
            <span className="text-[#58CC02]">×</span>
            <span>{currentQuestion.factorB}</span>
            <span className="text-slate-300">=</span>
            <span
              className={`min-w-20 px-3 py-1 rounded-2xl border-2 border-b-4 tabular-nums ${
                feedback
                  ? feedback.isCorrect
                    ? 'border-[#58CC02] bg-emerald-100 text-emerald-700'
                    : 'border-rose-400 bg-rose-100 text-rose-700'
                  : typedValue
                  ? 'border-[#1CB0F6] bg-sky-50 text-[#0B84C4]'
                  : 'border-slate-200 bg-slate-50 text-slate-300'
              }`}
            >
              {feedback
                ? feedback.givenAnswer
                : inputMethod === 'numpad'
                ? typedValue || '?'
                : '?'}
            </span>
          </div>
        </div>

        {/* INPUT CONTROLS */}
        <div className="mt-4">
          {inputMethod === 'choices' ? (
            <div className="grid grid-cols-2 gap-3">
              {currentQuestion.choices.map((choice, idx) => {
                const isSelectedWrong =
                  feedback && !feedback.isCorrect && feedback.givenAnswer === choice;
                const isActualCorrect =
                  feedback && currentQuestion.answer === choice;

                return (
                  <button
                    key={`${choice}-${idx}`}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => submitNumericAnswer(choice)}
                    className={`relative py-5 px-4 rounded-2xl border-2 border-b-4 font-black text-3xl tabular-nums transition-all active:border-b-2 active:translate-y-0.5 ${
                      isActualCorrect
                        ? 'bg-[#58CC02] border-[#46A302] text-white'
                        : isSelectedWrong
                        ? 'bg-rose-500 border-rose-700 text-white'
                        : 'bg-white border-slate-200 hover:border-[#1CB0F6] hover:bg-sky-50/40 text-slate-800'
                    }`}
                  >
                    <span className="absolute top-2 left-3 text-[11px] font-bold text-slate-300">
                      {idx + 1}
                    </span>
                    {choice}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleDigitPress(digit)}
                  className="py-3.5 sm:py-4 rounded-2xl bg-white border-2 border-slate-200 border-b-4 hover:bg-slate-50 active:border-b-2 active:translate-y-0.5 font-black text-2xl text-slate-800 transition-all"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                disabled={Boolean(feedback) || typedValue.length === 0}
                onClick={handleBackspace}
                aria-label="Apagar"
                className="py-3.5 sm:py-4 rounded-2xl bg-slate-100 border-2 border-slate-200 border-b-4 hover:bg-slate-200/70 active:border-b-2 active:translate-y-0.5 flex items-center justify-center text-slate-600 disabled:opacity-40 transition-all"
              >
                <Delete className="w-6 h-6" />
              </button>

              <button
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => handleDigitPress('0')}
                className="py-3.5 sm:py-4 rounded-2xl bg-white border-2 border-slate-200 border-b-4 hover:bg-slate-50 active:border-b-2 active:translate-y-0.5 font-black text-2xl text-slate-800 transition-all"
              >
                0
              </button>

              <button
                type="button"
                disabled={Boolean(feedback) || typedValue.length === 0}
                onClick={() => submitNumericAnswer(Number(typedValue))}
                className="py-3.5 sm:py-4 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] hover:brightness-105 active:border-b-0 active:translate-y-1 font-black text-base uppercase tracking-wide text-white disabled:opacity-40 transition-all"
              >
                OK
              </button>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM FEEDBACK BANNER FOR WRONG ANSWER IN LESSON MODES */}
      {feedback && !feedback.isCorrect && !isTimeAttack ? (
        <div className="bg-rose-100 border-t-2 border-rose-200 p-4 sm:p-5 animate-pop">
          <div className="max-w-md mx-auto space-y-3">
            <div className="flex items-start gap-3">
              <XCircle className="w-7 h-7 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-rose-800 text-base">
                  Resposta correta: {currentQuestion.factorA} ×{' '}
                  {currentQuestion.factorB} = {feedback.correctAnswer}
                </p>
                <p className="text-xs sm:text-sm font-bold text-rose-700 mt-1 flex items-start gap-1.5">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{feedback.hint}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleContinueAfterWrong}
              className="w-full py-3.5 rounded-2xl bg-[#FF4B4B] border-b-4 border-[#DF3636] text-white font-black text-sm uppercase tracking-wide hover:brightness-105 active:border-b-0 active:translate-y-1 transition-all"
            >
              Entendi, Continuar
            </button>
          </div>
        </div>
      ) : feedback && feedback.isCorrect && !isTimeAttack ? (
        <div className="bg-emerald-100 border-t-2 border-emerald-200 py-3 px-4">
          <div className="max-w-md mx-auto flex items-center gap-2 text-emerald-800 font-black">
            <CheckCircle2 className="w-6 h-6 text-[#58CC02]" />
            <span>Mandou bem!</span>
            <Sparkles className="w-4 h-4 text-amber-500 ml-auto" />
          </div>
        </div>
      ) : (
        <div className="py-2 text-center text-[11px] font-bold text-slate-400">
          Dica: no computador, você também pode digitar os números e apertar Enter.
        </div>
      )}
    </div>
  );
}
