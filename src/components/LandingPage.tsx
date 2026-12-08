import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Layers,
  Network,
  RotateCw,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { KnowledgeGraphView } from './KnowledgeGraphView.tsx';

interface DemoShowcase {
  title: string;
  detectedStructures: Array<{
    code: string;
    label: string;
    count: number;
    sample: string;
  }>;
  concepts: any[];
  relationships: any[];
  sampleQuiz: Array<{
    questionText: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
    conceptName: string;
    structureSource: string;
  }>;
  sampleFlashcards: Array<{
    conceptName: string;
    front: string;
    back: string;
  }>;
}

const STRUCTURE_SPECS = [
  {
    code: 'Structure A',
    title: 'Term: Definition',
    example: 'Elasticity: Automated horizontal provisioning matching real-time workload fluctuations.',
    output: 'Converts directly into precision recall items, distractor pairs, and active-recall flashcards.',
  },
  {
    code: 'Structure B',
    title: 'Heading + Bullet Hierarchy',
    example: 'Cloud Pillars\n- Scalability\n- Elasticity\n- Fault Tolerance',
    output: 'Constructs parent-child branches inside your Concept Knowledge Graph.',
  },
  {
    code: 'Structure C',
    title: 'Advantages & Disadvantages',
    example: 'Workplace Forums — Advantage: Collaborative restructuring · Disadvantage: Narrow bargaining scope.',
    output: 'Generates evaluative scenario stems comparing trade-offs.',
  },
  {
    code: 'Structure D',
    title: 'Causes & Effects',
    example: 'Multi-AZ replication → Automated zone failover → Zero single-point outage.',
    output: 'Synthesizes causal chain questions and diagnostic clinical/system vignettes.',
  },
  {
    code: 'Structure E',
    title: 'Feature & Function',
    example: 'Load Balancer — Distributes incoming traffic across healthy compute instances.',
    output: 'Maps architectural components to operational responsibilities.',
  },
  {
    code: 'Structure F',
    title: 'Question & Answer Pairs',
    example: 'Q: What threshold triggers a statutory Workplace Forum? A: Workplaces exceeding 100 employees.',
    output: 'Preserves examiner intent while generating novel application distractors.',
  },
  {
    code: 'Structure G',
    title: 'Formula, Calculation & Explanation',
    example: 'Availability = MTBF / (MTBF + MTTR) — Measures uptime ratio over failure and recovery cycles.',
    output: 'Creates quantitative problem-solving drills with step-by-step explanations.',
  },
  {
    code: 'Structure H',
    title: 'Exam Memo Style Notes',
    example: 'Marking Rubric: Award 2 marks for statutory citation + 2 marks for procedural compliance.',
    output: 'Calibrates Exam Mode rubrics and AI Examiner Persona grading depth.',
  },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    firebaseUser,
    signInWithGoogle,
    signInWithMicrosoft,
    signInWithEmail,
    signUpWithEmail,
    authError,
    clearAuthError,
  } = useAuth();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeStructureIdx, setActiveStructureIdx] = useState(0);
  const [demo, setDemo] = useState<DemoShowcase | null>(null);
  const [demoTab, setDemoTab] = useState<'graph' | 'quiz' | 'flashcards'>('graph');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [graphImgFailed, setGraphImgFailed] = useState(false);
  const [studioImgFailed, setStudioImgFailed] = useState(false);

  useEffect(() => {
    fetch('/api/demo/showcase')
      .then((r) => r.json())
      .then((data) => setDemo(data))
      .catch((err) => console.error('Demo load failed:', err));
  }, []);

  const handleStartLearning = () => {
    if (firebaseUser) {
      navigate('/dashboard');
    } else {
      clearAuthError();
      setAuthModalOpen(true);
    }
  };

  const handleViewDemo = () => {
    const el = document.getElementById('demo');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
      setAuthModalOpen(false);
      navigate('/dashboard');
    } catch {
      // authError displays in modal
    } finally {
      setSubmitting(false);
    }
  };

  const handleMicrosoftLogin = async () => {
    setSubmitting(true);
    try {
      await signInWithMicrosoft();
      setAuthModalOpen(false);
      navigate('/dashboard');
    } catch {
      // authError displays in modal
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (authTab === 'signin') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, displayName);
      }
      setAuthModalOpen(false);
      navigate('/dashboard');
    } catch {
      // authError displays in modal
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            QuizCraft AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#ingestion"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0"
            >
              Note Engine
            </a>
            <a
              href="#knowledge-graph"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0"
            >
              Knowledge Graph
            </a>
            <a
              href="#demo"
              className="hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0"
            >
              Interactive Demo
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartLearning}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Open Workspace' : 'Start Learning'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="text-sm font-medium text-indigo-600 mb-3">
                Learning Intelligence Platform · Gemini-Powered Mastery
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-900 leading-[1.08] text-balance">
                Master Any Subject with AI
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Upload study material and instantly generate quizzes, flashcards,
                study notes, and mastery drills.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleStartLearning}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Start Learning</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleViewDemo}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>View Demo</span>
                </button>
              </div>

              <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-3 gap-6">
                <div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    8 Types
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Note structures parsed
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    9 Personas
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Board &amp; exam voices
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    5 Modes
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Adaptive study engines
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_learning_intelligence_1796647547000.jpg"
                    alt="Academic study workspace with structured textbook diagrams, laptop, and index cards"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-indigo-50 via-white to-purple-50 text-center">
                    <Network className="w-12 h-12 text-indigo-600 mb-3" />
                    <div className="text-base font-semibold text-slate-900">
                      QuizCraft Learning Intelligence Studio
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities / Features Section */}
        <section id="capabilities" className="border-t border-slate-200 bg-slate-50/50 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-14">
              <div className="text-sm font-medium text-indigo-600 mb-2">
                Platform Capabilities
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Built beyond simple question generation
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every uploaded syllabus, slide deck, or lecture transcript is decomposed into
                verifiable concepts, relationships, and examable structures.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
              <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-white overflow-hidden grid grid-cols-1 md:grid-cols-2">
                <div className="p-8 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-mono text-indigo-600 mb-2">
                      01 · Knowledge Graph Engine
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">
                      Concept Mastery &amp; Relational Mapping
                    </h3>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      Constructs a hierarchical concept map linking root themes to sub-principles.
                      Distractors are synthesized from sibling concepts rather than guesswork.
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
                    Powers Quiz Mode · Weakness Recovery · Mastery %
                  </div>
                </div>
                <div className="bg-slate-100 min-h-[240px]">
                  {!graphImgFailed ? (
                    <img
                      src="/src/assets/images/feature_knowledge_graph_1796647546567.jpg"
                      alt="Isometric scientific concept knowledge graph with indigo connections"
                      referrerPolicy="no-referrer"
                      onError={() => setGraphImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-indigo-50 p-6">
                      <Network className="w-10 h-10 text-indigo-600" />
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 border border-slate-200 rounded-xl bg-white overflow-hidden flex flex-col">
                <div className="h-48 bg-slate-100">
                  {!studioImgFailed ? (
                    <img
                      src="/src/assets/images/feature_exam_studio_1796647547366.jpg"
                      alt="Organized study notes, comparison tables, and printed flashcards"
                      referrerPolicy="no-referrer"
                      onError={() => setStudioImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-purple-50">
                      <BookOpen className="w-10 h-10 text-purple-700" />
                    </div>
                  )}
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-mono text-purple-700 mb-2">
                      02 · 9 Examiner Personas
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">
                      Exam Preparation &amp; Study Guides
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      Simulate AWS certification scenarios, Medical Board vignettes, Law issue-spotting,
                      or University Professor rigor with timed full-exam pacing.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean 6-Capability Editorial Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-slate-200 rounded-xl bg-white divide-y md:divide-y-0 md:divide-x divide-slate-200">
              <div className="p-7 border-b border-slate-200">
                <div className="text-xs font-mono text-slate-400 mb-2">01</div>
                <h3 className="text-base font-semibold text-slate-900">AI Quiz Generation</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Multiple-choice assessments anchored to exact definitions, formulas, and causal chains from your notes.
                </p>
              </div>
              <div className="p-7 border-b border-slate-200">
                <div className="text-xs font-mono text-slate-400 mb-2">02</div>
                <h3 className="text-base font-semibold text-slate-900">Adaptive Learning</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Tracks accuracy, response latency, and repeated mistakes to prescribe automated Weakness Recovery drills.
                </p>
              </div>
              <div className="p-7 border-b border-slate-200">
                <div className="text-xs font-mono text-slate-400 mb-2">03</div>
                <h3 className="text-base font-semibold text-slate-900">Concept Mastery</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Endless repeatless Concept Mastery drills evolve question framing until every node reaches 100%.
                </p>
              </div>
              <div className="p-7">
                <div className="text-xs font-mono text-slate-400 mb-2">04</div>
                <h3 className="text-base font-semibold text-slate-900">Exam Preparation</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Full timed exam simulations tuned to AWS, Medical, Law, Software Engineering, or custom rubrics.
                </p>
              </div>
              <div className="p-7">
                <div className="text-xs font-mono text-slate-400 mb-2">05</div>
                <h3 className="text-base font-semibold text-slate-900">Learning Analytics</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Inspect weakest vs. strongest concepts, improvement curves, daily goals, XP levels, and study streaks.
                </p>
              </div>
              <div className="p-7">
                <div className="text-xs font-mono text-slate-400 mb-2">06</div>
                <h3 className="text-base font-semibold text-slate-900">Flashcards</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Spaced-repetition active-recall decks generated from definitions, formulas, and key concepts.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Intelligent Study Note Ingestion Engine (Structures A - H) */}
        <section id="ingestion" className="py-20 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <div className="text-sm font-medium text-indigo-600 mb-2">
                Intelligent Study Note Ingestion Engine
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Understands eight academic note structures before generating a single question
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Upload PDF, DOCX, PowerPoint slides, Markdown, or raw lecture notes. QuizCraft classifies each structure so definitions, formulas, and cause-effect chains stay intact.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 grid grid-cols-2 gap-2">
                {STRUCTURE_SPECS.map((spec, idx) => (
                  <button
                    key={spec.code}
                    type="button"
                    onClick={() => setActiveStructureIdx(idx)}
                    className={`text-left px-4 py-3 rounded-lg border transition-colors ${
                      activeStructureIdx === idx
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div
                      className={`text-xs font-mono ${
                        activeStructureIdx === idx ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {spec.code}
                    </div>
                    <div className="text-sm font-semibold mt-0.5 truncate">
                      {spec.title}
                    </div>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-7 border border-slate-200 rounded-xl bg-slate-50/70 p-8">
                <div className="text-xs font-mono text-indigo-600">
                  {STRUCTURE_SPECS[activeStructureIdx].code}
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">
                  {STRUCTURE_SPECS[activeStructureIdx].title}
                </h3>

                <div className="mt-6 space-y-5">
                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-2">
                      Detected Source Pattern
                    </div>
                    <pre className="p-4 rounded-lg bg-white border border-slate-200 font-mono text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {STRUCTURE_SPECS[activeStructureIdx].example}
                    </pre>
                  </div>

                  <div className="pt-4 border-t border-slate-200">
                    <div className="text-xs font-semibold text-slate-500 mb-1.5">
                      Learning Engine Transformation
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {STRUCTURE_SPECS[activeStructureIdx].output}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Demo & Knowledge Graph Section */}
        <section id="demo" className="py-20 border-t border-slate-200 bg-slate-50/60">
          <div id="knowledge-graph" className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <div className="text-sm font-medium text-indigo-600 mb-2">
                  Live Interactive Preview
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  Explore a live Knowledge Graph, Quiz, and Flashcard Deck
                </h2>
                <p className="mt-2 text-base text-slate-600">
                  Inspect how QuizCraft maps Cloud Computing and Labour Relations notes into interactive study artifacts.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setDemoTab('graph')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    demoTab === 'graph'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Knowledge Graph
                </button>
                <button
                  type="button"
                  onClick={() => setDemoTab('quiz')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    demoTab === 'quiz'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sample Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setDemoTab('flashcards')}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    demoTab === 'flashcards'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Flashcards
                </button>
              </div>
            </div>

            {demo ? (
              <div className="border border-slate-200 rounded-xl bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-slate-200">
                  <div>
                    <div className="text-xs text-slate-500">
                      Sample Course Material · {demo.detectedStructures.length} Structures Classified
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                      {demo.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartLearning}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 whitespace-nowrap shrink-0"
                  >
                    <span>Upload your own notes</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {demoTab === 'graph' && (
                  <KnowledgeGraphView
                    concepts={demo.concepts}
                    relationships={demo.relationships}
                  />
                )}

                {demoTab === 'quiz' && (
                  <div className="space-y-8">
                    {demo.sampleQuiz.map((q, qIdx) => {
                      const picked = selectedAnswers[qIdx];
                      const answered = picked !== undefined;
                      return (
                        <div
                          key={qIdx}
                          className="pb-8 border-b border-slate-200 last:border-b-0 last:pb-0"
                        >
                          <div className="text-xs text-slate-500 mb-2">
                            Question {qIdx + 1} · {q.conceptName} · {q.structureSource}
                          </div>
                          <p className="text-base font-semibold text-slate-900 mb-4">
                            {q.questionText}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {q.options.map((opt) => {
                              const isCorrect = opt === q.correctAnswer;
                              const isPicked = picked === opt;
                              let cls =
                                'border-slate-200 bg-white text-slate-800 hover:border-indigo-300';
                              if (answered) {
                                if (isCorrect) {
                                  cls =
                                    'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                                } else if (isPicked) {
                                  cls = 'border-rose-400 bg-rose-50 text-rose-900';
                                }
                              }
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() =>
                                    setSelectedAnswers((prev) => ({
                                      ...prev,
                                      [qIdx]: opt,
                                    }))
                                  }
                                  className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors ${cls}`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span>{opt}</span>
                                    {answered && isCorrect && (
                                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          {answered && (
                            <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700">
                              <span className="font-semibold text-slate-900">
                                {picked === q.correctAnswer ? 'Correct — ' : 'Explanation — '}
                              </span>
                              {q.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {demoTab === 'flashcards' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {demo.sampleFlashcards.map((card, idx) => {
                      const flipped = !!flippedCards[idx];
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setFlippedCards((prev) => ({
                              ...prev,
                              [idx]: !prev[idx],
                            }))
                          }
                          className="text-left p-6 rounded-xl border border-slate-200 bg-slate-50/60 hover:border-indigo-300 transition-colors min-h-[200px] flex flex-col justify-between"
                        >
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>{card.conceptName}</span>
                            <span className="inline-flex items-center gap-1 font-medium text-indigo-600">
                              <RotateCw className="w-3.5 h-3.5" />
                              {flipped ? 'Answer' : 'Prompt'}
                            </span>
                          </div>
                          <div className="my-4 text-base font-medium text-slate-900 leading-relaxed">
                            {flipped ? card.back : card.front}
                          </div>
                          <div className="text-xs text-slate-400">
                            Click card to flip
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl bg-white p-12 text-center text-sm text-slate-500">
                Loading interactive showcase...
              </div>
            )}

            {/* Claim-to-Proof Testimonial */}
            <div className="mt-12 border border-slate-200 rounded-xl bg-white p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
              <img
                src="/src/assets/images/avatar_scholar_portrait_1796647548790.jpg"
                alt="Dr. Elena Vance, Senior Lecturer in Distributed Systems"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="flex-1">
                <p className="text-base text-slate-800 leading-relaxed">
                  &ldquo;Before QuizCraft AI, students spent hours rereading slides without discovering blind spots. After adopting concept-graph drills across our Distributed Systems module, cohort midterm mastery climbed from 64% to 87% in four weeks.&rdquo;
                </p>
                <div className="mt-3 text-xs text-slate-500">
                  Dr. Elena Vance · Senior Lecturer in Distributed Systems, Imperial Informatics Faculty
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="font-semibold text-slate-800">QuizCraft AI</div>
          <div>Learning Intelligence Platform · Built for Concept Mastery</div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AnimatePresence>
        {authModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16 }}
              className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-7 shadow-xl relative"
            >
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close sign in dialog"
                className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="text-xs font-medium text-indigo-600">QuizCraft AI</div>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">
                {authTab === 'signin' ? 'Sign in to your workspace' : 'Create your scholar account'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Your courses, knowledge graphs, quizzes, and mastery analytics sync automatically.
              </p>

              {authError && (
                <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {authError}
                </div>
              )}

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleLogin}
                  className="w-full py-2.5 px-4 border border-slate-300 hover:border-slate-400 bg-white text-slate-900 text-sm font-medium rounded-lg flex items-center justify-center gap-2.5 transition-colors"
                >
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Continue with Google</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleMicrosoftLogin}
                  className="w-full py-2.5 px-4 border border-slate-300 hover:border-slate-400 bg-white text-slate-900 text-sm font-medium rounded-lg flex items-center justify-center gap-2.5 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-purple-700" />
                  <span>Continue with Microsoft</span>
                </button>
              </div>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400">or with email</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-4">
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setAuthTab('signin');
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    authTab === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setAuthTab('signup');
                  }}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    authTab === 'signup'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                {authTab === 'signup' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ada Lovelace"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  {submitting
                    ? 'Authenticating...'
                    : authTab === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
