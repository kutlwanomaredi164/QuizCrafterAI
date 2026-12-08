import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Network,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  ConceptMasteryItem,
  CourseItem,
  StudyMaterialItem,
} from '../types/quizcraft.ts';
import { KnowledgeGraphView } from '../components/KnowledgeGraphView.tsx';

const SAMPLE_TEMPLATES = [
  {
    label: 'Cloud Computing & Architecture',
    title: 'Cloud Computing Pillars & High Availability',
    content: `Cloud Computing Architecture
- Scalability: Ability of a system to handle increasing workloads by adding vertical or horizontal resources.
- Elasticity: Automated provisioning and de-provisioning of compute capacity in real time as demand fluctuates.
- Fault Tolerance: Property enabling a system to continue operating uninterrupted despite component failures.

Advantages of Multi-AZ Deployment:
- Eliminates single points of failure across isolated power and networking zones.
- Automates traffic failover with minimal recovery time.
Disadvantages of Multi-AZ Deployment:
- Increases inter-zone data transfer costs and architectural complexity.

Causes and Effects:
Cause: Sudden traffic surge without auto-scaling policies.
Effect: Request queue saturation and elevated HTTP 503 error rates.

Formula:
Availability = MTBF / (MTBF + MTTR)
Calculation: If MTBF is 990 hours and MTTR is 10 hours, Availability = 990 / 1000 = 99.0%.
Explanation: Measures total operational uptime relative to failure frequency and recovery duration.`,
  },
  {
    label: 'Labour Relations & LRA',
    title: 'Labour Relations Act, Unions & Workplace Forums',
    content: `Labour Relations Framework
- Labour Relations Act (LRA): Primary statutory legislation promoting collective bargaining, workplace democracy, and fair dispute resolution.
- Trade Unions: Collective employee associations formed to negotiate wages, benefits, and working conditions.
- Workplace Forums: Statutory joint consultation bodies designed to foster cooperative problem-solving on non-wage workplace efficiency matters.

Feature and Function:
Feature: CCMA (Commission for Conciliation, Mediation and Arbitration)
Function: Provides accessible statutory conciliation and arbitration to resolve unfair dismissal and workplace disputes without costly litigation.

Advantages of Workplace Forums:
- Encourages collaborative productivity improvements and early restructuring dialogue.
Disadvantages of Workplace Forums:
- Limited to workplaces exceeding 100 employees; cannot replace wage bargaining by recognized unions.

Question: What distinguishes protected strikes from unprotected strikes under the LRA?
Answer: Protected strikes comply with statutory referral and 48-hour notice procedures, shielding employees from dismissal for strike participation.`,
  },
];

export const StudyNotesPage: React.FC = () => {
  const { apiFetch, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as { selectedId?: number; courseId?: number } | null) || {};

  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<StudyMaterialItem | null>(null);
  const [selectedMastery, setSelectedMastery] = useState<ConceptMasteryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ingestion form
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [courseId, setCourseId] = useState<string>(
    navState.courseId ? String(navState.courseId) : ''
  );
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [ingesting, setIngesting] = useState(false);

  const [inspectorTab, setInspectorTab] = useState<'graph' | 'structures' | 'guide'>('graph');

  const loadData = useCallback(async () => {
    try {
      const [mats, crs] = await Promise.all([
        apiFetch<StudyMaterialItem[]>('/api/materials'),
        apiFetch<CourseItem[]>('/api/courses'),
      ]);
      const safeMats = Array.isArray(mats) ? mats : [];
      const safeCourses = Array.isArray(crs) ? crs : [];
      setMaterials(safeMats);
      setCourses(safeCourses);

      setSelectedMaterial((prev) => {
        if (navState.selectedId) {
          return safeMats.find((m) => m.id === navState.selectedId) || prev || safeMats[0] || null;
        }
        return prev || safeMats[0] || null;
      });
    } catch (err: any) {
      setError(err?.message || 'Failed to load study notes.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, navState.selectedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedMaterial) return;
    apiFetch<{ mastery: ConceptMasteryItem[] }>(`/api/materials/${selectedMaterial.id}`)
      .then((res) => setSelectedMastery(res.mastery || []))
      .catch(() => setSelectedMastery([]));
  }, [apiFetch, selectedMaterial]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB limit.');
      return;
    }
    setError(null);
    setFileName(file.name);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFileBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleIngest = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim()) {
      setError('Please provide a title for your study material.');
      return;
    }
    if (!content.trim() && !fileBase64) {
      setError('Please paste study notes or upload a PDF, DOCX, PPTX, TXT, or Markdown file.');
      return;
    }

    setIngesting(true);
    setError(null);
    try {
      const res = await apiFetch<{
        material: StudyMaterialItem;
        analysis: any;
      }>('/api/materials/ingest', {
        method: 'POST',
        body: JSON.stringify({
          title,
          content,
          courseId: courseId ? Number(courseId) : null,
          fileName,
          fileBase64,
        }),
      });

      if (!res?.material?.id) {
        throw new Error('Unexpected response from the study note ingestion service.');
      }

      const hydrated: StudyMaterialItem = {
        ...res.material,
        sourceType: res.material.sourceType || 'text',
        analysis: res.analysis,
      };
      setMaterials((prev) => [hydrated, ...prev]);
      setSelectedMaterial(hydrated);
      setTitle('');
      setContent('');
      setFileName(null);
      setFileBase64(null);
      await refreshProfile();
    } catch (err: any) {
      setError(err?.message || 'Ingestion failed.');
    } finally {
      setIngesting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await apiFetch(`/api/materials/${id}`, { method: 'DELETE' });
      const remaining = materials.filter((m) => m.id !== id);
      setMaterials(remaining);
      if (selectedMaterial?.id === id) {
        setSelectedMaterial(remaining[0] || null);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to delete study material.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Study Notes &amp; Ingestion Engine
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload PDFs, Word documents, PowerPoints, or paste structured notes. QuizCraft classifies structures A–H and builds a Concept Knowledge Graph.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          {(content.trim() || fileBase64) && title.trim() && !ingesting && (
            <button
              type="button"
              onClick={() => handleIngest()}
              className="px-3 py-1.5 bg-white border border-rose-300 hover:bg-rose-100 text-rose-900 text-xs font-semibold rounded-md transition-colors whitespace-nowrap"
            >
              Try Again
            </button>
          )}
        </div>
      )}

      {/* Ingestion Panel */}
      <form
        onSubmit={handleIngest}
        className="border border-slate-200 rounded-xl bg-white p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Ingest New Learning Material
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Supports PDF, DOCX, PPTX, TXT, MD, or pasted lecture notes
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SAMPLE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setTitle(tpl.title);
                  setContent(tpl.content);
                  setFileName(null);
                  setFileBase64(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors whitespace-nowrap"
              >
                Load Sample: {tpl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Material Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Week 4 Lecture: Cellular Respiration & ATP"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Course (optional)
            </label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Unassigned</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Upload Document
            </label>
            <label className="flex items-center justify-center gap-2 px-3.5 py-2 text-sm border border-dashed border-slate-300 hover:border-indigo-400 rounded-lg cursor-pointer bg-slate-50/70 text-slate-700 truncate">
              <Upload className="w-4 h-4 text-indigo-600 shrink-0" />
              <span className="truncate">{fileName || 'PDF / DOCX / PPTX / TXT'}</span>
              <input
                type="file"
                accept=".pdf,.docx,.pptx,.txt,.md,.markdown"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Study Notes Content
          </label>
          <textarea
            rows={6}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Paste definitions, bullet outlines, formulas, cause-effect notes, advantages/disadvantages, or exam memo points..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">
            Prompt-injection shielded · Automatically earns +50 XP
          </span>
          <button
            type="submit"
            disabled={ingesting}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            {ingesting ? 'Analyzing & Building Graph...' : 'Analyze & Build Knowledge Graph'}
          </button>
        </div>
      </form>

      {/* Library & Deep Knowledge Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 border border-slate-200 rounded-xl bg-white p-5 space-y-3">
          <div className="pb-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Library ({materials.length})
            </h3>
          </div>

          {loading ? (
            <div className="h-32 bg-slate-100 rounded-lg animate-pulse" />
          ) : materials.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Your ingested study notes will appear here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {materials.map((mat) => {
                const active = selectedMaterial?.id === mat.id;
                return (
                  <div
                    key={mat.id}
                    className={`py-3 flex items-start justify-between gap-2 ${
                      active ? 'bg-indigo-50/50 -mx-2 px-2 rounded-lg' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedMaterial(mat)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div
                        className={`text-sm font-semibold truncate ${
                          active ? 'text-indigo-700' : 'text-slate-900'
                        }`}
                      >
                        {mat.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {(mat.sourceType || 'text').toUpperCase()} ·{' '}
                        {mat.analysis?.concepts?.length ?? 0} concepts
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(mat.id)}
                      aria-label={`Delete ${mat.title}`}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-8">
          {selectedMaterial && selectedMaterial.analysis ? (
            <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">
                    {(selectedMaterial.sourceType || 'text').toUpperCase()} ·{' '}
                    {selectedMaterial.detectedStructures?.length ?? 0} structures classified
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                    {selectedMaterial.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/quizzes', {
                        state: { materialId: selectedMaterial.id, mode: 'quiz' },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Generate Quiz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/flashcards', {
                        state: { materialId: selectedMaterial.id },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Generate Flashcards</span>
                  </button>
                </div>
              </div>

              {/* Inspector Segmented Tabs */}
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setInspectorTab('graph')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inspectorTab === 'graph'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Network className="w-3.5 h-3.5" />
                  <span>Knowledge Graph</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('structures')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inspectorTab === 'structures'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Structures A–H</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('guide')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    inspectorTab === 'guide'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Study Guide &amp; Summary</span>
                </button>
              </div>

              {inspectorTab === 'graph' && (
                <KnowledgeGraphView
                  concepts={selectedMaterial.analysis.concepts}
                  relationships={selectedMaterial.analysis.relationships}
                  mastery={selectedMastery}
                  onPracticeConcept={() =>
                    navigate('/quizzes', {
                      state: { materialId: selectedMaterial.id, mode: 'mastery' },
                    })
                  }
                />
              )}

              {inspectorTab === 'structures' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-3">
                      Classified Note Structures
                    </h3>
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                      {(selectedMaterial.detectedStructures || []).map((st, idx) => (
                        <div key={idx} className="p-4 flex items-start justify-between gap-4">
                          <div>
                            <div className="text-xs font-mono text-indigo-600">
                              {st.code} · {st.label}
                            </div>
                            <p className="text-sm text-slate-700 mt-1">{st.sample}</p>
                          </div>
                          <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                            {st.count} items
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedMaterial.analysis.definitions.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-3">
                        Extracted Definitions
                      </h3>
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                        {selectedMaterial.analysis.definitions.map((def, i) => (
                          <div key={i} className="p-4">
                            <div className="text-sm font-semibold text-slate-900">
                              {def.term}
                            </div>
                            <div className="text-sm text-slate-600 mt-1">
                              {def.definition}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedMaterial.analysis.formulas.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-3">
                        Formulas &amp; Calculations
                      </h3>
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                        {selectedMaterial.analysis.formulas.map((f, i) => (
                          <div key={i} className="p-4 space-y-1.5">
                            <div className="text-sm font-semibold text-slate-900">
                              {f.name}
                            </div>
                            <div className="font-mono text-xs bg-slate-50 p-2.5 rounded border border-slate-200 text-indigo-800">
                              {f.formula}
                            </div>
                            <div className="text-xs text-slate-600">{f.calculation}</div>
                            <div className="text-xs text-slate-500">{f.explanation}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedMaterial.analysis.causeEffects.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-3">
                        Cause &amp; Effect Chains
                      </h3>
                      <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                        {selectedMaterial.analysis.causeEffects.map((ce, i) => (
                          <div key={i} className="p-4">
                            <div className="text-sm font-medium text-slate-900">
                              {ce.cause} → {ce.effect}
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{ce.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedMaterial.analysis.advantagesDisadvantages.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 mb-3">
                        Advantages &amp; Disadvantages
                      </h3>
                      <div className="space-y-3">
                        {selectedMaterial.analysis.advantagesDisadvantages.map((ad, i) => (
                          <div
                            key={i}
                            className="p-4 border border-slate-200 rounded-lg space-y-2"
                          >
                            <div className="text-sm font-semibold text-slate-900">
                              {ad.topic}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                              <div>
                                <div className="font-semibold text-emerald-700 mb-1">
                                  Advantages
                                </div>
                                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                                  {ad.advantages.map((a, idx) => (
                                    <li key={idx}>{a}</li>
                                  ))}
                                </ul>
                              </div>
                              <div>
                                <div className="font-semibold text-amber-700 mb-1">
                                  Disadvantages
                                </div>
                                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                                  {ad.disadvantages.map((d, idx) => (
                                    <li key={idx}>{d}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {inspectorTab === 'guide' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 mb-2">
                      Executive Summary
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {selectedMaterial.analysis.summary}
                    </p>
                  </div>

                  {selectedMaterial.analysis.learningObjectives.length > 0 && (
                    <div className="pt-4 border-t border-slate-200">
                      <h3 className="text-sm font-semibold text-slate-900 mb-2">
                        Learning Objectives
                      </h3>
                      <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                        {selectedMaterial.analysis.learningObjectives.map((obj, idx) => (
                          <li key={idx}>{obj}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-200">
                    <h3 className="text-sm font-semibold text-slate-900 mb-2">
                      Structured Study Guide
                    </h3>
                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {selectedMaterial.analysis.studyGuide}
                    </div>
                  </div>

                  {selectedMaterial.analysis.facts.length > 0 && (
                    <div className="pt-4 border-t border-slate-200">
                      <h3 className="text-sm font-semibold text-slate-900 mb-2">
                        Key Examable Facts
                      </h3>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                        {selectedMaterial.analysis.facts.map((fact, idx) => (
                          <li key={idx}>{fact}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl bg-white p-12 text-center text-sm text-slate-500">
              Select a study material from the library or ingest new notes above to inspect its Knowledge Graph.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
