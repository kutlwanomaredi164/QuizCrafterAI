import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Flame, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { AnalyticsData } from '../types/quizcraft.ts';

export const AnalyticsPage: React.FC = () => {
  const { apiFetch, badges } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    apiFetch<AnalyticsData>('/api/analytics')
      .then((res) => setData(res))
      .catch((err: any) => setError(err?.message || 'Failed to load analytics.'))
      .finally(() => setLoading(false));
  }, [apiFetch]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
        {error || 'Analytics unavailable.'}
      </div>
    );
  }

  const trend = data.improvementTrend;
  const chartW = 720;
  const chartH = 220;
  const padX = 44;
  const padY = 24;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = trend.map((pt, idx) => {
    const x =
      trend.length === 1
        ? padX + innerW / 2
        : padX + (idx / Math.max(1, trend.length - 1)) * innerW;
    const y = padY + innerH - (pt.accuracy / 100) * innerH;
    return { ...pt, x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Learning Analytics &amp; Mastery Intelligence
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Real-time tracking of accuracy, concept mastery, response speed, and weakness recovery priorities.
        </p>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Overall Accuracy</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {data.overallAccuracy}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {data.totalAttempts} completed attempts
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Concept Mastery</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
            {data.conceptMasteryPct}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Mean node proficiency
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Questions Answered</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {data.totalQuestionsAnswered}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Avg {Math.round(data.avgResponseMs / 1000)}s per item
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <span>Study Streak</span>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {data.streakDays} days
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Level {data.level} · {data.xp} XP
          </div>
        </div>
      </div>

      {/* Interactive Improvement Trend SVG Chart */}
      <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              <span>Improvement Trend</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Accuracy progression across your recent quizzes and exams
            </p>
          </div>
          {hoveredPoint && (
            <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              Attempt {hoveredPoint.index} ({hoveredPoint.date}): {hoveredPoint.accuracy}% ·{' '}
              {hoveredPoint.score}/{hoveredPoint.totalQuestions} · {hoveredPoint.avgTimeSec}s/q
            </div>
          )}
        </div>

        {points.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Complete at least one quiz or exam simulation to visualize your accuracy trend.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full min-w-[540px] h-56"
              role="img"
              aria-label="Accuracy improvement trend chart"
            >
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = padY + innerH - (tick / 100) * innerH;
                return (
                  <g key={tick}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth="2.5"
                  points={polylinePoints}
                />
              )}

              {points.map((pt, idx) => (
                <g
                  key={idx}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === idx ? 6 : 4.5}
                    fill={hoveredIdx === idx ? '#7C3AED' : '#4F46E5'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={chartH - 4}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    #{pt.index}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
      </div>

      {/* Weakest vs Strongest Concepts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-4">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Weakest Concepts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Prioritized for Weakness Recovery drills
            </p>
          </div>

          {data.weakestConcepts.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              No weak concepts flagged yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.weakestConcepts.map((c) => (
                <div
                  key={c.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900 truncate">
                        {c.conceptName}
                      </span>
                      <span className="font-mono tabular-nums text-xs text-amber-700 font-semibold">
                        {c.masteryScore}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600"
                        style={{ width: `${c.masteryScore}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/quizzes', {
                        state: {
                          materialId: c.materialId,
                          mode: 'weakness_recovery',
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg shrink-0"
                  >
                    <span>Recover</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-4">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Strongest Concepts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              High accuracy and rapid recall fluency
            </p>
          </div>

          {data.strongestConcepts.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Complete assessments to surface mastered concepts.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.strongestConcepts.map((c) => (
                <div key={c.id} className="py-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900 truncate">
                      {c.conceptName}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-emerald-700 font-semibold">
                      {c.masteryScore}% · {c.correctCount} correct
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600"
                      style={{ width: `${c.masteryScore}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Gamification Badges Summary */}
      <div className="border border-slate-200 rounded-xl bg-white p-6">
        <div className="pb-3 border-b border-slate-200 mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Earned Achievements ({badges.length})
          </h2>
        </div>
        {badges.length === 0 ? (
          <p className="text-sm text-slate-500">
            Ingest notes and complete quizzes to unlock milestone badges.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {badges.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-lg border border-slate-200 bg-slate-50/70"
              >
                <div className="text-sm font-semibold text-slate-900">
                  {b.title}
                </div>
                <div className="text-xs text-slate-600 mt-1">{b.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
