import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  Clock,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  DifficultyLevel,
  ExaminerPersona,
  QuestionItem,
  QuizItem,
  QuizMode,
  StudyMaterialItem,
} from '../types/quizcraft.ts';

const PERSONAS: ExaminerPersona[] = [
  'University Professor',
  'AWS Examiner',
  'Medical Board Examiner',
  'Software Engineer',
  'Law Examiner',
  'Business Studies Examiner',
  'Technical Interviewer',
  'Science Teacher',
  'Custom Persona',
];

const MODES: Array<{ id: QuizMode; label: string; desc: string }> = [
  { id: 'quiz', label: 'Quiz Mode', desc: 'Standard adaptive MCQs' },
  { id: 'exam', label: 'Exam Mode', desc: 'Timed full exam simulation' },
  {
    id: 'mastery',
    label: 'Concept Mastery',
    desc: 'Endless repeatless concept drilling',
  },
  {
    id: 'weakness_recovery',
    label: 'Weakness Recovery',
    desc: 'Targets missed and weak concepts',
  },
];

export const QuizzesPage: React.FC = () => {
  const { apiFetch, settings, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const navState =
    (location.state as {
      materialId?: number;
      mode?: QuizMode;
      quizId?: number;
    } | null) || {};

  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Generator controls
  const [materialId, setMaterialId] = useState<string>(
    navState.materialId ? String(navState.materialId) : ''
  );
  const [mode, setMode] = useState<QuizMode>(navState.mode || 'quiz');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [persona, setPersona] = useState<ExaminerPersona>(
    (settings?.preferredPersona as ExaminerPersona) || 'University Professor'
  );
  const [customPersonaPrompt, setCustomPersonaPrompt] = useState(
    settings?.customPersonaPrompt || ''
  );
  const [questionCount, setQuestionCount] = useState(6);
  const [generating, setGenerating] = useState(false);

  // Active Quiz Runner
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<QuestionItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState<
    Record<number, { selectedAnswer: string; responseTimeMs: number }>
  >({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [attemptResult, setAttemptResult] = useState<{
    attempt: { score: number; totalQuestions: number; accuracy: number };
    evaluatedAnswers: Array<{
      questionId: number;
      selectedAnswer: string;
      isCorrect: boolean;
    }>;
    xpEarned: number;
    newBadges: Array<{ title: string; description: string }>;
  } | null>(null);

  const questionStartRef = useRef<number>(Date.now());

  const loadAll = useCallback(async () => {
    try {
      const [mats, qzs] = await Promise.all([
        apiFetch<StudyMaterialItem[]>('/api/materials'),
        apiFetch<QuizItem[]>('/api/quizzes'),
      ]);
      setMaterials(mats);
      setQuizzes(qzs);
      if (!materialId && mats.length > 0) {
        setMaterialId(String(mats[0].id));
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load quizzes.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, materialId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const launchQuizById = useCallback(
    async (qId: number) => {
      setError(null);
      try {
        const data = await apiFetch<{ quiz: QuizItem; questions: QuestionItem[] }>(
          `/api/quizzes/${qId}`
        );
        setActiveQuiz(data.quiz);
        setActiveQuestions(data.questions);
        setCurrentIdx(0);
        setAnswersMap({});
        setAttemptResult(null);
        setSecondsLeft(data.quiz.timeLimitSeconds || null);
        questionStartRef.current = Date.now();
      } catch (err: any) {
        setError(err?.message || 'Failed to launch quiz.');
      }
    },
    [apiFetch]
  );

  useEffect(() => {
    if (navState.quizId) {
      launchQuizById(navState.quizId);
    }
  }, [navState.quizId, launchQuizById]);

  // Exam timer countdown
  useEffect(() => {
    if (secondsLeft === null || attemptResult || !activeQuiz) return;
    if (secondsLeft <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, attemptResult, activeQuiz]);

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!materialId) {
      setError('Please ingest study notes before generating an assessment.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await apiFetch<{ quiz: QuizItem; questions: QuestionItem[] }>(
        '/api/quizzes/generate',
        {
          method: 'POST',
          body: JSON.stringify({
            studyMaterialId: Number(materialId),
            mode,
            difficulty,
            examinerPersona: persona,
            customPersonaPrompt:
              persona === 'Custom Persona' ? customPersonaPrompt : undefined,
            questionCount,
          }),
        }
      );

      setQuizzes((prev) => [
        { ...res.quiz, questionCount: res.questions.length, attemptCount: 0 },
        ...prev,
      ]);
      setActiveQuiz(res.quiz);
      setActiveQuestions(res.questions);
      setCurrentIdx(0);
      setAnswersMap({});
      setAttemptResult(null);
      setSecondsLeft(res.quiz.timeLimitSeconds || null);
      questionStartRef.current = Date.now();
      await refreshProfile();
    } catch (err: any) {
      setError(err?.message || 'Quiz generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectOption = (questionId: number, option: string) => {
    if (attemptResult) return;
    const elapsed = Math.max(400, Date.now() - questionStartRef.current);
    setAnswersMap((prev) => ({
      ...prev,
      [questionId]: {
        selectedAnswer: option,
        responseTimeMs: prev[questionId]?.responseTimeMs || elapsed,
      },
    }));
  };

  const handleNextQuestion = () => {
    if (currentIdx < activeQuestions.length - 1) {
      setCurrentIdx((idx) => idx + 1);
      questionStartRef.current = Date.now();
    }
  };

  const handlePrevQuestion = () => {
    if (currentIdx > 0) {
      setCurrentIdx((idx) => idx - 1);
      questionStartRef.current = Date.now();
    }
  };

  const handleSubmitAttempt = async () => {
    if (!activeQuiz) return;
    setSubmitting(true);
    setError(null);
    try {
      const responses = activeQuestions.map((q) => ({
        questionId: q.id,
        selectedAnswer: answersMap[q.id]?.selectedAnswer || '',
        responseTimeMs: answersMap[q.id]?.responseTimeMs || 8000,
      }));
      const res = await apiFetch<any>(`/api/quizzes/${activeQuiz.id}/attempt`, {
        method: 'POST',
        body: JSON.stringify({ responses }),
      });
      setAttemptResult(res);
      await refreshProfile();
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to grade assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Active Runner View
  if (activeQuiz && activeQuestions.length > 0) {
    const currentQ = activeQuestions[currentIdx];
    const picked = answersMap[currentQ.id]?.selectedAnswer;
    const answeredCount = Object.keys(answersMap).length;
    const showImmediateFeedback = activeQuiz.mode !== 'exam' && picked !== undefined;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs text-indigo-600 font-medium">
              {activeQuiz.examinerPersona} · {activeQuiz.mode.replace('_', ' ')} ·{' '}
              {activeQuiz.difficulty.replace('_', ' ')}
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-0.5">
              {activeQuiz.title}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {secondsLeft !== null && !attemptResult && (
              <div className="inline-flex items-center gap-1.5 text-sm font-mono tabular-nums text-slate-800 px-3 py-1.5 bg-slate-100 rounded-lg">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveQuiz(null);
                setActiveQuestions([]);
                setAttemptResult(null);
              }}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 border border-slate-300 rounded-lg"
            >
              Exit Assessment
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
            {error}
          </div>
        )}

        {attemptResult ? (
          <div className="border border-slate-200 rounded-xl bg-white p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-6 border-b border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Score</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {attemptResult.attempt.score} / {attemptResult.attempt.totalQuestions}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Accuracy</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
                  {attemptResult.attempt.accuracy}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">XP Earned</div>
                <div className="text-3xl font-bold font-mono tabular-nums text-purple-700 mt-1">
                  +{attemptResult.xpEarned} XP
                </div>
              </div>
            </div>

            {attemptResult.newBadges.length > 0 && (
              <div className="p-4 rounded-lg bg-indigo-50 border border-indigo-200">
                <div className="text-xs font-semibold text-indigo-800">
                  New Badge Unlocked
                </div>
                {attemptResult.newBadges.map((b, i) => (
                  <div key={i} className="text-sm text-indigo-950 mt-1">
                    {b.title} — {b.description}
                  </div>
                ))}
              </div>
            )}

            <div className="divide-y divide-slate-200">
              {activeQuestions.map((q, idx) => {
                const chosen = answersMap[q.id]?.selectedAnswer || 'No answer';
                const isRight = chosen === q.correctAnswer;
                return (
                  <div key={q.id} className="py-5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500">
                        Q{idx + 1} · {q.conceptName} · {q.structureSource}
                      </span>
                      <span
                        className={`font-semibold ${
                          isRight ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {isRight ? 'Correct' : 'Missed'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {q.questionText}
                    </p>
                    <div className="text-xs text-slate-600">
                      Your answer: <span className="font-medium">{chosen}</span> ·
                      Correct: <span className="font-semibold text-emerald-700">{q.correctAnswer}</span>
                    </div>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => navigate('/analytics')}
                className="px-4 py-2 border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50"
              >
                View Analytics
              </button>

              <div className="flex items-center gap-3">
                {activeQuiz.mode === 'mastery' && (
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handleGenerate()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold rounded-lg"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{generating ? 'Generating...' : 'Next Mastery Round'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveQuiz(null);
                    setActiveQuestions([]);
                    setAttemptResult(null);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                >
                  Back to Quiz Studio
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl bg-white p-6 sm:p-8 space-y-6">
            {/* Progress & Question Index */}
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-mono tabular-nums">
                Question {currentIdx + 1} of {activeQuestions.length}
              </span>
              <span>
                {currentQ.conceptName} · {currentQ.structureSource}
              </span>
            </div>

            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 transition-all duration-200"
                style={{
                  width: `${((currentIdx + 1) / activeQuestions.length) * 100}%`,
                }}
              />
            </div>

            <h2 className="text-lg font-semibold text-slate-900 leading-relaxed">
              {currentQ.questionText}
            </h2>

            <div className="space-y-3">
              {currentQ.options.map((opt) => {
                const isPicked = picked === opt;
                const isCorrect = opt === currentQ.correctAnswer;
                let cls =
                  'border-slate-200 bg-white text-slate-800 hover:border-indigo-300';

                if (showImmediateFeedback) {
                  if (isCorrect) {
                    cls =
                      'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                  } else if (isPicked) {
                    cls = 'border-rose-400 bg-rose-50 text-rose-900';
                  }
                } else if (isPicked) {
                  cls = 'border-indigo-600 bg-indigo-50 text-indigo-950 font-medium';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, opt)}
                    className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 ${cls}`}
                  >
                    <span>{opt}</span>
                    {showImmediateFeedback && isCorrect && (
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    )}
                    {showImmediateFeedback && isPicked && !isCorrect && (
                      <X className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {showImmediateFeedback && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">Explanation: </span>
                {currentQ.explanation}
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={handlePrevQuestion}
                className="px-4 py-2 border border-slate-300 disabled:opacity-40 text-slate-700 text-xs font-semibold rounded-lg"
              >
                Previous
              </button>

              <div className="flex items-center gap-3">
                {currentIdx < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="inline-flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg"
                  >
                    <span>Next Question</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || answeredCount === 0}
                    onClick={handleSubmitAttempt}
                    className="px-5 py-2 bg-purple-700 hover:bg-purple-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
                  >
                    {submitting ? 'Grading...' : 'Submit Assessment'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Generator & Quiz Library View
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Quizzes &amp; Exam Studio
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure assessment mode, difficulty, and AI Examiner Persona grounded in your Knowledge Graph.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-6 space-y-5"
        >
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-200">
            Generate Adaptive Assessment
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Source Study Material
            </label>
            {materials.length === 0 ? (
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                No study materials found.{' '}
                <button
                  type="button"
                  onClick={() => navigate('/notes')}
                  className="text-indigo-600 font-semibold underline"
                >
                  Upload notes first
                </button>
              </div>
            ) : (
              <select
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Generation Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    mode === m.id
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-950'
                      : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold">{m.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="foundational">Foundational</option>
                <option value="intermediate">Intermediate</option>
                <option value="exam_rigor">Exam Rigor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Questions
              </label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white font-mono tabular-nums"
              >
                <option value={4}>4 questions</option>
                <option value={6}>6 questions</option>
                <option value={10}>10 questions</option>
                <option value={15}>15 questions</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              AI Examiner Persona
            </label>
            <select
              value={persona}
              onChange={(e) => setPersona(e.target.value as ExaminerPersona)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {PERSONAS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {persona === 'Custom Persona' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Custom Examiner Instructions
              </label>
              <textarea
                rows={3}
                value={customPersonaPrompt}
                onChange={(e) => setCustomPersonaPrompt(e.target.value)}
                placeholder="Describe questioning style, domain vocabulary, and grading rigor..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={generating || materials.length === 0}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {generating ? 'Synthesizing Questions...' : 'Generate Assessment'}
          </button>
        </form>

        {/* Saved Assessments List */}
        <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-white p-6">
          <div className="pb-4 border-b border-slate-200 flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Your Assessments ({quizzes.length})
            </h2>
          </div>

          {loading ? (
            <div className="h-40 bg-slate-100 rounded-lg animate-pulse" />
          ) : quizzes.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No assessments generated yet. Configure an AI Examiner Persona on the left to start.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {quizzes.map((q) => (
                <div
                  key={q.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {q.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      {q.examinerPersona} · {q.mode.replace('_', ' ')} ·{' '}
                      {q.questionCount ?? 0} questions
                      {q.latestAccuracy !== null && q.latestAccuracy !== undefined
                        ? ` · Best/Last ${q.latestAccuracy}%`
                        : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => launchQuizById(q.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Launch</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
