import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  FileText,
  Flame,
  Target,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { AnalyticsData, QuizItem, StudyMaterialItem } from '../types/quizcraft.ts';

export const DashboardPage: React.FC = () => {
  const { apiFetch, profile, badges } = useAuth();
  const navigate = useNavigate();

  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<AnalyticsData>('/api/analytics'),
      apiFetch<StudyMaterialItem[]>('/api/materials'),
      apiFetch<QuizItem[]>('/api/quizzes'),
    ])
      .then(([aData, mData, qData]) => {
        if (!active) return;
        setAnalytics(aData);
        setMaterials(mData);
        setQuizzes(qData);
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [apiFetch]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {profile?.displayName || 'Scholar'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Level {profile?.level ?? 1} · {profile?.xp ?? 0} XP · Daily Goal{' '}
            {profile?.dailyGoalQuestions ?? 20} questions
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/notes')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Upload Study Material
          </button>
          <button
            type="button"
            onClick={() => navigate('/quizzes')}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Start Quiz
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Overall Accuracy</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {analytics?.overallAccuracy ?? 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Across {analytics?.totalAttempts ?? 0} assessments
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-slate-500">Concept Mastery</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
            {analytics?.conceptMasteryPct ?? 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Knowledge Graph nodes
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-slate-500">Questions Answered</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {analytics?.totalQuestionsAnswered ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Avg {Math.round((analytics?.avgResponseMs ?? 0) / 1000)}s / question
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <span>Study Streak</span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {analytics?.streakDays ?? 1} days
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {badges.length} badges earned
          </div>
        </div>
      </div>

      {/* Main Split: Adaptive Study Plan & Recent Library */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-white p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recommended Adaptive Study Plan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically prioritized from concept accuracy and response pacing
              </p>
            </div>
            <Target className="w-4 h-4 text-indigo-600" />
          </div>

          <div className="divide-y divide-slate-100">
            {(analytics?.studyPlan || []).map((rec, idx) => (
              <div
                key={idx}
                className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs font-medium text-indigo-600">
                    {rec.priority === 'high'
                      ? 'High Priority'
                      : rec.priority === 'medium'
                      ? 'Recommended'
                      : 'Next Milestone'}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {rec.title}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{rec.action}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (rec.targetMode === 'flashcards') {
                      navigate('/flashcards');
                    } else {
                      navigate('/quizzes', {
                        state: {
                          materialId: rec.materialId,
                          mode: rec.targetMode,
                        },
                      });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  <span>Start</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements & Badges */}
        <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Achievements &amp; Badges
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Earned through ingestion, precision, and recovery drills
              </p>
            </div>
            <Award className="w-4 h-4 text-purple-600" />
          </div>

          {badges.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">
              Ingest your first study notes or complete a quiz to unlock your first scholar badge.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {badges.map((b) => (
                <div key={b.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {b.title}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {b.description}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Study Materials & Quizzes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="border border-slate-200 rounded-xl bg-white p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>Recent Study Notes</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('/notes')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all
            </button>
          </div>

          {materials.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500 mb-4">
                No study materials uploaded yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('/notes')}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
              >
                Ingest First Material
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {materials.slice(0, 5).map((m) => (
                <div
                  key={m.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {m.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {(m.sourceType || 'text').toUpperCase()} ·{' '}
                      {m.analysis?.concepts?.length ?? 0} concepts
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/notes', { state: { selectedId: m.id } })}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-slate-200 rounded-xl bg-white p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-purple-600" />
              <span>Recent Assessments</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('/quizzes')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              View all
            </button>
          </div>

          {quizzes.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500 mb-4">
                No quizzes generated yet.
              </p>
              <button
                type="button"
                onClick={() => navigate('/quizzes')}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700"
              >
                Generate Assessment
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {quizzes.slice(0, 5).map((q) => (
                <div
                  key={q.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {q.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {q.examinerPersona} · {q.questionCount ?? 0} questions
                      {q.latestAccuracy !== null && q.latestAccuracy !== undefined
                        ? ` · ${q.latestAccuracy}%`
                        : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/quizzes', { state: { quizId: q.id } })}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
                  >
                    Launch
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Flashcards Prompt */}
      <div className="border border-slate-200 rounded-xl bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <BookOpen className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Spaced-Repetition Flashcard Studio
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Convert extracted definitions and formulas into active-recall cards with confidence scheduling.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate('/flashcards')}
          className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
        >
          Open Flashcards
        </button>
      </div>
    </div>
  );
};
