import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { CourseItem } from '../types/quizcraft.ts';

const ACCENTS = ['#4F46E5', '#7C3AED', '#0284C7', '#059669', '#D97706'];

export const CoursesPage: React.FC = () => {
  const { apiFetch } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [colorAccent, setColorAccent] = useState(ACCENTS[0]);
  const [creating, setCreating] = useState(false);

  const loadCourses = useCallback(async () => {
    try {
      const data = await apiFetch<CourseItem[]>('/api/courses');
      setCourses(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load courses.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const created = await apiFetch<CourseItem>('/api/courses', {
        method: 'POST',
        body: JSON.stringify({ title, subject, description, colorAccent }),
      });
      setCourses((prev) => [created, ...prev]);
      setTitle('');
      setSubject('');
      setDescription('');
    } catch (err: any) {
      setError(err?.message || 'Failed to create course.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/courses/${id}`, { method: 'DELETE' });
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch (err: any) {
      setError(err?.message || 'Failed to delete course.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Courses</h1>
        <p className="text-sm text-slate-600 mt-1">
          Organize study materials, knowledge graphs, and exam drills by academic subject.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 border border-slate-200 rounded-xl bg-white p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <Plus className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">New Course</h2>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Course Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Distributed Cloud Systems"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Subject / Discipline
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Computer Science"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key modules, exam dates, or learning goals..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Color Marker
            </label>
            <div className="flex items-center gap-2">
              {ACCENTS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColorAccent(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                    colorAccent === hex
                      ? 'border-slate-900 scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            {creating ? 'Creating...' : 'Create Course'}
          </button>
        </form>

        <div className="lg:col-span-8">
          {loading ? (
            <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ) : courses.length === 0 ? (
            <div className="border border-slate-200 rounded-xl bg-white p-12 text-center">
              <GraduationCap className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900">
                No courses created yet
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Create your first course on the left to group lecture notes and mastery drills.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="border border-slate-200 rounded-xl bg-white p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500">
                        {course.subject} · {course.materialCount} materials
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(course.id)}
                        aria-label={`Delete ${course.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-1">
                      {course.title}
                    </h3>
                    {course.description && (
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                        {course.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <span
                      className="inline-block w-10 h-1.5 rounded-full"
                      style={{ backgroundColor: course.colorAccent }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        navigate('/notes', { state: { courseId: course.id } })
                      }
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Add Study Material
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
