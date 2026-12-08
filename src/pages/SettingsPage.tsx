import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { ExaminerPersona } from '../types/quizcraft.ts';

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

export const SettingsPage: React.FC = () => {
  const { profile, settings, subscription, apiFetch, refreshProfile } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [dailyGoalQuestions, setDailyGoalQuestions] = useState(
    profile?.dailyGoalQuestions || 20
  );
  const [preferredPersona, setPreferredPersona] = useState<string>(
    settings?.preferredPersona || 'University Professor'
  );
  const [customPersonaPrompt, setCustomPersonaPrompt] = useState(
    settings?.customPersonaPrompt || ''
  );
  const [aiProvider, setAiProvider] = useState(settings?.aiProvider || 'gemini');
  const [adaptiveDifficulty, setAdaptiveDifficulty] = useState(
    settings?.adaptiveDifficulty ?? true
  );
  const [studyReminderEnabled, setStudyReminderEnabled] = useState(
    settings?.studyReminderEnabled ?? true
  );

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setDailyGoalQuestions(profile.dailyGoalQuestions);
    }
    if (settings) {
      setPreferredPersona(settings.preferredPersona);
      setCustomPersonaPrompt(settings.customPersonaPrompt || '');
      setAiProvider(settings.aiProvider);
      setAdaptiveDifficulty(settings.adaptiveDifficulty);
      setStudyReminderEnabled(settings.studyReminderEnabled);
    }
  }, [profile, settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedBanner(false);
    setError(null);
    try {
      await apiFetch('/api/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName,
          dailyGoalQuestions: Number(dailyGoalQuestions),
          preferredPersona,
          customPersonaPrompt,
          aiProvider,
          adaptiveDifficulty,
          studyReminderEnabled,
        }),
      });
      await refreshProfile();
      setSavedBanner(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-600 mt-1">
          Configure your scholar profile, default AI Examiner Persona, adaptive engine, and subscription tier.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {savedBanner && (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Settings saved to your PostgreSQL profile.</span>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="border border-slate-200 rounded-xl bg-white p-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Daily Study Goal (Questions / Day)
            </label>
            <input
              type="number"
              min={5}
              max={200}
              value={dailyGoalQuestions}
              onChange={(e) => setDailyGoalQuestions(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default AI Examiner Persona
            </label>
            <select
              value={preferredPersona}
              onChange={(e) => setPreferredPersona(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {PERSONAS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Pluggable AI Model Adapter
            </label>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="gemini">Google Gemini (Primary Engine)</option>
              <option value="openai-compatible">
                OpenAI-Compatible Adapter (Server Configured)
              </option>
            </select>
          </div>
        </div>

        {preferredPersona === 'Custom Persona' && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Custom Persona Rubric
            </label>
            <textarea
              rows={3}
              value={customPersonaPrompt}
              onChange={(e) => setCustomPersonaPrompt(e.target.value)}
              placeholder="Define your examiner tone, clinical/legal/technical framing, and distractor style..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        )}

        <div className="pt-5 border-t border-slate-200 space-y-3">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-slate-900">
                Adaptive Difficulty Scaling
              </div>
              <div className="text-xs text-slate-500">
                Automatically prioritize weak concepts in recommended study plans
              </div>
            </div>
            <input
              type="checkbox"
              checked={adaptiveDifficulty}
              onChange={(e) => setAdaptiveDifficulty(e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-slate-900">
                Daily Streak &amp; Review Reminders
              </div>
              <div className="text-xs text-slate-500">
                Surface due spaced-repetition flashcards on your dashboard
              </div>
            </div>
            <input
              type="checkbox"
              checked={studyReminderEnabled}
              onChange={(e) => setStudyReminderEnabled(e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Subscription Card */}
      <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Subscription Plan</div>
            <h2 className="text-lg font-bold text-slate-900 capitalize mt-0.5">
              {subscription?.plan || 'free'} Tier · {subscription?.status || 'active'}
            </h2>
          </div>
          <div className="text-right font-mono tabular-nums">
            <div className="text-sm font-semibold text-slate-900">
              {subscription?.monthlyCreditsUsed ?? 0} /{' '}
              {subscription?.monthlyCreditsLimit ?? 100}
            </div>
            <div className="text-xs text-slate-500">Monthly AI generations</div>
          </div>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600"
            style={{
              width: `${Math.min(
                100,
                ((subscription?.monthlyCreditsUsed ?? 0) /
                  Math.max(1, subscription?.monthlyCreditsLimit ?? 100)) *
                  100
              )}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
