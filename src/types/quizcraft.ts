export type ExaminerPersona =
  | 'AWS Examiner'
  | 'Medical Board Examiner'
  | 'Software Engineer'
  | 'University Professor'
  | 'Law Examiner'
  | 'Business Studies Examiner'
  | 'Technical Interviewer'
  | 'Science Teacher'
  | 'Custom Persona';

export type QuizMode = 'quiz' | 'exam' | 'mastery' | 'weakness_recovery';
export type DifficultyLevel = 'foundational' | 'intermediate' | 'exam_rigor';

export interface CourseItem {
  id: number;
  userId: number;
  title: string;
  subject: string;
  description: string | null;
  colorAccent: string;
  materialCount: number;
  createdAt: string;
}

export interface DetectedStructure {
  code: string;
  label: string;
  count: number;
  sample: string;
}

export interface ConceptNode {
  id: string;
  name: string;
  category: string;
  parentId: string | null;
  description: string;
  importance: string;
}

export interface ConceptRelationship {
  source: string;
  target: string;
  relationType: string;
  description: string;
}

export interface MaterialAnalysisData {
  id: number;
  materialId: number;
  concepts: ConceptNode[];
  facts: string[];
  definitions: Array<{ term: string; definition: string; structureType: string }>;
  relationships: ConceptRelationship[];
  formulas: Array<{
    name: string;
    formula: string;
    calculation: string;
    explanation: string;
  }>;
  advantagesDisadvantages: Array<{
    topic: string;
    advantages: string[];
    disadvantages: string[];
  }>;
  causeEffects: Array<{
    cause: string;
    effect: string;
    explanation: string;
  }>;
  learningObjectives: string[];
  studyGuide: string;
  summary: string;
}

export interface StudyMaterialItem {
  id: number;
  userId: number;
  courseId: number | null;
  title: string;
  content: string;
  sourceType: 'text' | 'pdf' | 'docx' | 'pptx' | 'markdown';
  fileName: string | null;
  detectedStructures: DetectedStructure[] | null;
  createdAt: string;
  analysis: MaterialAnalysisData | null;
}

export interface ConceptMasteryItem {
  id: number;
  userId: number;
  materialId: number;
  conceptName: string;
  masteryScore: number;
  correctCount: number;
  incorrectCount: number;
  avgResponseMs: number;
  lastReviewedAt: string;
}

export interface QuizItem {
  id: number;
  userId: number;
  studyMaterialId: number;
  title: string;
  mode: QuizMode;
  difficulty: DifficultyLevel;
  examinerPersona: ExaminerPersona;
  timeLimitSeconds: number | null;
  createdAt: string;
  questionCount?: number;
  attemptCount?: number;
  latestAccuracy?: number | null;
}

export interface QuestionItem {
  id: number;
  quizId: number;
  questionText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  conceptName: string;
  structureSource: string;
  difficulty: DifficultyLevel;
}

export interface FlashcardItem {
  id: number;
  userId: number;
  studyMaterialId: number;
  conceptName: string;
  front: string;
  back: string;
  confidenceLevel: number;
  nextReviewAt: string;
}

export interface AnalyticsData {
  overallAccuracy: number;
  conceptMasteryPct: number;
  totalQuestionsAnswered: number;
  totalAttempts: number;
  avgResponseMs: number;
  streakDays: number;
  dailyGoalQuestions: number;
  xp: number;
  level: number;
  weakestConcepts: ConceptMasteryItem[];
  strongestConcepts: ConceptMasteryItem[];
  improvementTrend: Array<{
    index: number;
    accuracy: number;
    score: number;
    totalQuestions: number;
    avgTimeSec: number;
    date: string;
  }>;
  studyPlan: Array<{
    priority: 'high' | 'medium' | 'low';
    title: string;
    action: string;
    targetMode: string;
    materialId?: number;
  }>;
}
