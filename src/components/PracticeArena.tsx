import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Delete,
  RotateCcw,
  Volume2,
  VolumeX,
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
        setTimeout(() => setFloatingXp(null), 600);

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
          }, 320);
        }
      } else {
        playWrongSound(profile.soundEnabled);
        if (isTimeAttack) {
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
          }, 380);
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

  // EDITORIAL POST-SESSION SCORECARD
  if (summary) {
    const { session } = summary;
    const avgSec = (session.avgResponseMs / 1000).toFixed(1).replace('.', ',');

    return (
      <div className="min-h-dvh bg-[#F4F1EA] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full surface-card rounded-2xl p-6 sm:p-8 animate-pop">
          <div className="border-b border-[#ECE8DF] pb-5">
            <div className="flex items-center justify-between text-xs text-[#6B665C]">
              <span className="uppercase tracking-[0.08em] font-semibold">
                Resumo da sessão
              </span>
              {summary.newTimeAttackRecord ? (
                <span className="font-semibold text-[#E5532D]">
                  Novo recorde pessoal
                </span>
              ) : summary.dailyGoalJustCompleted ? (
                <span className="font-semibold text-[#1B8A5A]">
                  Meta diária atingida
                </span>
              ) : (
                <span className="font-math">
                  {summary.todayAnswered}/{summary.dailyGoalTarget} hoje
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-[#181715] tracking-tight mt-2">
              {isTimeAttack ? 'Tempo encerrado.' : 'Sessão concluída.'}
            </h1>
            <p className="text-sm text-[#6B665C] mt-1">
              {summary.streakIncremented
                ? `Sequência diária atualizada para ${summary.activeStreak} ${
                    summary.activeStreak === 1 ? 'dia' : 'dias'
                  }.`
                : `${session.correctCount} acertos em ${session.questionsTotal} questões respondidas.`}
            </p>
          </div>

          {/* Clean 2x2 Architectural Metrics Grid */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[#ECE8DF] border-b border-[#ECE8DF]">
            <div className="py-4 pr-4">
              <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
                {isTimeAttack ? 'Acertos (60s)' : 'Precisão'}
              </span>
              <span className="font-math text-2xl font-bold text-[#181715] mt-1 block">
                {isTimeAttack ? session.correctCount : `${session.accuracyPct}%`}
              </span>
            </div>

            <div className="py-4 pl-4">
              <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
                Tempo médio
              </span>
              <span className="font-math text-2xl font-bold text-[#181715] mt-1 block">
                {avgSec}s
              </span>
            </div>

            <div className="py-4 pr-4">
              <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
                Maior sequência
              </span>
              <span className="font-math text-2xl font-bold text-[#181715] mt-1 block">
                {bestCombo}×
              </span>
            </div>

            <div className="py-4 pl-4">
              <span className="text-[11px] uppercase tracking-wider text-[#8C867B] block">
                Experiência
              </span>
              <span className="font-math text-2xl font-bold text-[#1B8A5A] mt-1 block">
                +{session.xpEarned} XP
              </span>
            </div>
          </div>

          {summary.missedFacts.length > 0 && (
            <div className="mt-5">
              <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[#8C867B] block mb-2">
                Incluídas para reforço futuro
              </span>
              <div className="flex flex-wrap gap-1.5">
                {summary.missedFacts.map((m) => (
                  <span
                    key={`${m.factorA}x${m.factorB}`}
                    className="font-math px-2.5 py-1 rounded-md bg-[#F4F1EA] border border-[#E2DDD2] text-xs font-semibold text-[#181715]"
                  >
                    {m.factorA} × {m.factorB} = {m.answer}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => onRestart(mode, customTables)}
              className="btn-terracotta w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-semibold text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Nova sessão
            </button>
            <button
              type="button"
              onClick={onExit}
              className="keycap w-full py-3 px-5 rounded-xl text-[#181715] font-semibold text-sm"
            >
              Voltar ao painel
            </button>
          </div>
        </div>
      </div>
    );
  }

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

  const stageLabel = isRetryQuestion
    ? { text: 'Correção', dot: 'bg-[#E5532D]' }
    : isTimeAttack
    ? { text: '60 segundos', dot: 'bg-[#E5532D]' }
    : currentQuestion.reason === 'weak'
    ? { text: 'Ponto de atenção', dot: 'bg-[#E5532D]' }
    : currentQuestion.reason === 'new'
    ? { text: 'Nova conta', dot: 'bg-[#181715]' }
    : { text: 'Fixação', dot: 'bg-[#1B8A5A]' };

  const correctCountSoFar = attempts.filter((a) => a.isCorrect).length;
  const formattedClock = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <div className="min-h-dvh bg-[#F4F1EA] bg-math-grid flex flex-col justify-between select-none">
      {/* PRECISION TOP BAR */}
      <header className="bg-[#F4F1EA]/90 backdrop-blur-xs border-b border-[#E2DDD2]">
        <div className="max-w-xl w-full mx-auto px-4 h-14 flex items-center gap-4">
          <button
            type="button"
            onClick={onExit}
            aria-label="Sair do treino"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DDD2] hover:border-[#CEC7B8] text-xs font-semibold text-[#181715] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sair</span>
          </button>

          {/* Hairline progress meter */}
          <div className="flex-1 h-1.5 bg-[#E2DDD2] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isTimeAttack && secondsLeft <= 10
                  ? 'bg-[#E5532D]'
                  : 'bg-[#181715]'
              }`}
              style={{ width: `${Math.max(3, lessonProgressPct)}%` }}
            />
          </div>

          {isTimeAttack ? (
            <span
              className={`font-math text-sm font-bold px-2.5 py-1 rounded-md border ${
                secondsLeft <= 10
                  ? 'bg-[#FDF3F0] border-[#EABFB3] text-[#C93B2B]'
                  : 'bg-white border-[#E2DDD2] text-[#181715]'
              }`}
            >
              {formattedClock}
            </span>
          ) : (
            <span className="font-math text-xs font-semibold text-[#6B665C]">
              {String(Math.min(completedMainCount, LESSON_TARGET_QUESTIONS)).padStart(
                2,
                '0'
              )}
              /{LESSON_TARGET_QUESTIONS}
            </span>
          )}

          <button
            type="button"
            onClick={() => updatePreferences({ soundEnabled: !profile.soundEnabled })}
            aria-label={profile.soundEnabled ? 'Silenciar' : 'Ativar som'}
            className="p-2 rounded-lg bg-white border border-[#E2DDD2] text-[#6B665C] hover:text-[#181715]"
          >
            {profile.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-[#9C968B]" />
            )}
          </button>
        </div>
      </header>

      {/* CENTRAL STAGE */}
      <div className="max-w-md w-full mx-auto px-4 flex-1 flex flex-col justify-center py-4">
        {/* Equation Card */}
        <div
          className={`relative surface-card rounded-2xl p-6 sm:p-8 transition-colors ${
            feedback
              ? feedback.isCorrect
                ? '!border-[#1B8A5A] animate-pop'
                : '!border-[#C93B2B] animate-shake'
              : ''
          }`}
        >
          {/* Card top meta */}
          <div className="flex items-center justify-between gap-2 mb-6">
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-1.5 rounded-full ${stageLabel.dot}`} />
              <span className="text-xs font-medium text-[#6B665C]">
                {stageLabel.text}
              </span>
              {isTimeAttack && (
                <span className="font-math text-xs font-semibold text-[#1B8A5A] ml-1">
                  · {correctCountSoFar} certas
                </span>
              )}
              {combo >= 3 && (
                <span className="font-math text-xs font-semibold text-[#E5532D] ml-1">
                  · {combo}× seguidas
                </span>
              )}
            </div>

            {/* Segmented Input Mode Switch */}
            <div className="inline-flex rounded-lg bg-[#F4F1EA] p-0.5 border border-[#E2DDD2]">
              <button
                type="button"
                onClick={() => setInputMethod('numpad')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                  inputMethod === 'numpad'
                    ? 'bg-white text-[#181715] shadow-2xs'
                    : 'text-[#6B665C]'
                }`}
              >
                Teclado
              </button>
              <button
                type="button"
                onClick={() => setInputMethod('choices')}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-all ${
                  inputMethod === 'choices'
                    ? 'bg-white text-[#181715] shadow-2xs'
                    : 'text-[#6B665C]'
                }`}
              >
                Opções
              </button>
            </div>
          </div>

          {floatingXp !== null && (
            <div className="font-math absolute right-6 top-14 text-xs font-bold text-[#1B8A5A] animate-float-up">
              +{floatingXp} XP
            </div>
          )}

          {/* Architectural Equation Display */}
          <div className="py-4 flex items-center justify-center gap-3 sm:gap-4 font-math text-5xl sm:text-6xl font-bold text-[#181715] tracking-tight">
            <span>{currentQuestion.factorA}</span>
            <span className="text-[#9C968B] font-normal">×</span>
            <span>{currentQuestion.factorB}</span>
            <span className="text-[#9C968B] font-normal">=</span>
            <span
              className={`min-w-22 px-3 py-1 rounded-xl border-b-2 text-center transition-colors ${
                feedback
                  ? feedback.isCorrect
                    ? 'bg-[#EAF6F0] border-[#1B8A5A] text-[#1B8A5A]'
                    : 'bg-[#FDF3F0] border-[#C93B2B] text-[#C93B2B]'
                  : typedValue
                  ? 'bg-[#F4F1EA] border-[#181715] text-[#181715]'
                  : 'bg-[#FAF8F4] border-[#D6D0C3] text-[#C5BFB2]'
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

        {/* INLINE EXPLANATION WHEN WRONG (OR KEYPAD WHEN ANSWERING) */}
        {feedback && !feedback.isCorrect && !isTimeAttack ? (
          <div className="mt-4 rounded-2xl bg-[#FDF3F0] border border-[#E8BEB2] p-5 animate-pop">
            <div className="flex items-baseline justify-between">
              <span className="text-xs uppercase tracking-[0.08em] font-semibold text-[#A13022]">
                Resposta esperada
              </span>
              <span className="font-math text-xl font-bold text-[#181715]">
                {currentQuestion.factorA} × {currentQuestion.factorB} ={' '}
                {feedback.correctAnswer}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#5C3A33] mt-2.5 leading-relaxed border-l-2 border-[#C93B2B] pl-3">
              {feedback.hint}
            </p>

            <button
              type="button"
              onClick={handleContinueAfterWrong}
              className="btn-ink w-full mt-4 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
            >
              <span>Continuar</span>
              <span className="font-math text-[11px] text-[#A39D91]">↵</span>
            </button>
          </div>
        ) : (
          <div className="mt-4">
            {inputMethod === 'choices' ? (
              <div className="grid grid-cols-2 gap-2.5">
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
                      className={`relative py-5 px-4 rounded-xl font-math font-bold text-2xl sm:text-3xl transition-all ${
                        isActualCorrect
                          ? 'bg-[#1B8A5A] text-white border border-[#157048]'
                          : isSelectedWrong
                          ? 'bg-[#C93B2B] text-white border border-[#A12D20]'
                          : 'keycap text-[#181715]'
                      }`}
                    >
                      <span className="absolute top-2 left-3 text-[10px] font-medium text-[#9C968B]">
                        {idx + 1}
                      </span>
                      {choice}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handleDigitPress(digit)}
                    className="keycap py-3.5 rounded-xl font-math font-semibold text-xl sm:text-2xl text-[#181715]"
                  >
                    {digit}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={Boolean(feedback) || typedValue.length === 0}
                  onClick={handleBackspace}
                  aria-label="Apagar"
                  className="keycap py-3.5 rounded-xl flex items-center justify-center text-[#6B665C] disabled:opacity-40"
                >
                  <Delete className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleDigitPress('0')}
                  className="keycap py-3.5 rounded-xl font-math font-semibold text-xl sm:text-2xl text-[#181715]"
                >
                  0
                </button>

                <button
                  type="button"
                  disabled={Boolean(feedback) || typedValue.length === 0}
                  onClick={() => submitNumericAnswer(Number(typedValue))}
                  className="btn-ink py-3.5 rounded-xl font-semibold text-sm tracking-wide disabled:opacity-35"
                >
                  Confirmar
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SUBTLE KEYBOARD FOOTER */}
      <footer className="py-3 text-center text-[11px] text-[#8C867B]">
        <span className="hidden sm:inline">
          Atalhos: digite com as teclas numéricas · Enter confirma · Esc encerra
        </span>
      </footer>
    </div>
  );
}
