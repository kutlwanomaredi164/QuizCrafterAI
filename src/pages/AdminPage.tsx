import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';

interface AdminUserRow {
  id: number;
  email: string;
  displayName: string | null;
  role: 'student' | 'admin';
  xp: number;
  level: number;
  streakDays: number;
  createdAt: string;
  subscription: {
    plan: 'free' | 'scholar' | 'institution';
    monthlyCreditsUsed: number;
    monthlyCreditsLimit: number;
  } | null;
}

interface AdminUsageLog {
  id: number;
  userId: number | null;
  operation: string;
  provider: string;
  model: string;
  estimatedTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  createdAt: string;
}

interface AdminOverview {
  summary: {
    totalUsers: number;
    totalMaterials: number;
    totalQuizzes: number;
    totalAttempts: number;
    totalTokens: number;
    totalCostUsd: number;
  };
  users: AdminUserRow[];
  recentUsageLogs: AdminUsageLog[];
}

export const AdminPage: React.FC = () => {
  const { apiFetch, profile } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiFetch<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleRoleChange = async (userId: number, role: 'student' | 'admin') => {
    try {
      await apiFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await loadOverview();
    } catch (err: any) {
      setError(err?.message || 'Role update failed.');
    }
  };

  const handlePlanChange = async (
    userId: number,
    plan: 'free' | 'scholar' | 'institution'
  ) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        body: JSON.stringify({ plan }),
      });
      await loadOverview();
    } catch (err: any) {
      setError(err?.message || 'Subscription update failed.');
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="border border-slate-200 rounded-xl bg-white p-10 text-center">
        <ShieldCheck className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900">
          Administrator Access Required
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Your account does not hold administrator privileges.
        </p>
      </div>
    );
  }

  if (loading) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Panel</h1>
        <p className="text-sm text-slate-600 mt-1">
          Manage platform users, subscription tiers, content ingestion volume, and AI token costs.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-6 border border-slate-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4">
              <div className="text-xs text-slate-500">Users</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-1">
                {data.summary.totalUsers}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">Study Materials</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-1">
                {data.summary.totalMaterials}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">Quizzes</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-1">
                {data.summary.totalQuizzes}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">Attempts</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-1">
                {data.summary.totalAttempts}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">AI Tokens</div>
              <div className="text-xl font-bold font-mono tabular-nums mt-1">
                {data.summary.totalTokens.toLocaleString()}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-500">Est. AI Cost</div>
              <div className="text-xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
                ${data.summary.totalCostUsd.toFixed(4)}
              </div>
            </div>
          </div>

          {/* Users & Subscriptions Table */}
          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Users &amp; Subscriptions
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">User</th>
                    <th className="py-3 px-4 font-medium">Role</th>
                    <th className="py-3 px-4 font-medium">Subscription</th>
                    <th className="py-3 px-4 font-medium text-right">Credits</th>
                    <th className="py-3 px-4 font-medium text-right">XP / Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">
                          {u.displayName || 'Scholar'}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(
                              u.id,
                              e.target.value as 'student' | 'admin'
                            )
                          }
                          className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                        >
                          <option value="student">student</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={u.subscription?.plan || 'free'}
                          onChange={(e) =>
                            handlePlanChange(
                              u.id,
                              e.target.value as 'free' | 'scholar' | 'institution'
                            )
                          }
                          className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
                        >
                          <option value="free">free</option>
                          <option value="scholar">scholar</option>
                          <option value="institution">institution</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                        {u.subscription?.monthlyCreditsUsed ?? 0} /{' '}
                        {u.subscription?.monthlyCreditsLimit ?? 100}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                        {u.xp} XP · L{u.level}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Cost & Usage Telemetry */}
          <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Recent AI Operations &amp; Cost Log
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">Operation</th>
                    <th className="py-3 px-4 font-medium">Provider / Model</th>
                    <th className="py-3 px-4 font-medium text-right">Tokens</th>
                    <th className="py-3 px-4 font-medium text-right">Latency</th>
                    <th className="py-3 px-4 font-medium text-right">Est. Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentUsageLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                        No AI operations recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.recentUsageLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 text-xs font-medium text-slate-900">
                          {log.operation}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 font-mono">
                          {log.provider} · {log.model}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs font-mono tabular-nums text-slate-700">
                          {log.estimatedTokens.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs font-mono tabular-nums text-slate-700">
                          {log.latencyMs}ms
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs font-mono tabular-nums text-slate-900">
                          ${log.estimatedCostUsd.toFixed(5)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
