import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  avatarUrl: text('avatar_url'),
  role: text('role').notNull().default('student'),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  streakDays: integer('streak_days').notNull().default(1),
  lastStudyDate: text('last_study_date'),
  dailyGoalQuestions: integer('daily_goal_questions').notNull().default(20),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userSettings = pgTable('user_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  preferredPersona: text('preferred_persona').notNull().default('University Professor'),
  customPersonaPrompt: text('custom_persona_prompt'),
  aiProvider: text('ai_provider').notNull().default('gemini'),
  studyReminderEnabled: boolean('study_reminder_enabled').notNull().default(true),
  adaptiveDifficulty: boolean('adaptive_difficulty').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  plan: text('plan').notNull().default('free'),
  status: text('status').notNull().default('active'),
  monthlyCreditsUsed: integer('monthly_credits_used').notNull().default(0),
  monthlyCreditsLimit: integer('monthly_credits_limit').notNull().default(100),
  renewsAt: timestamp('renews_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  description: text('description'),
  colorAccent: text('color_accent').notNull().default('#4F46E5'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyMaterials = pgTable('study_materials', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  content: text('content').notNull(),
  sourceType: text('source_type').notNull().default('text'),
  fileName: text('file_name'),
  detectedStructures: jsonb('detected_structures').$type<
    Array<{ code: string; label: string; count: number; sample: string }>
  >(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const materialAnalysis = pgTable('material_analysis', {
  id: serial('id').primaryKey(),
  materialId: integer('material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  concepts: jsonb('concepts')
    .$type<
      Array<{
        id: string;
        name: string;
        category: string;
        parentId: string | null;
        description: string;
        importance: string;
      }>
    >()
    .notNull(),
  facts: jsonb('facts').$type<string[]>().notNull(),
  definitions: jsonb('definitions')
    .$type<Array<{ term: string; definition: string; structureType: string }>>()
    .notNull(),
  relationships: jsonb('relationships')
    .$type<Array<{ source: string; target: string; relationType: string; description: string }>>()
    .notNull(),
  formulas: jsonb('formulas')
    .$type<Array<{ name: string; formula: string; calculation: string; explanation: string }>>()
    .notNull(),
  advantagesDisadvantages: jsonb('advantages_disadvantages')
    .$type<Array<{ topic: string; advantages: string[]; disadvantages: string[] }>>()
    .notNull(),
  causeEffects: jsonb('cause_effects')
    .$type<Array<{ cause: string; effect: string; explanation: string }>>()
    .notNull(),
  learningObjectives: jsonb('learning_objectives').$type<string[]>().notNull(),
  studyGuide: text('study_guide').notNull(),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const conceptMastery = pgTable('concept_mastery', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  materialId: integer('material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull(),
  conceptName: text('concept_name').notNull(),
  masteryScore: integer('mastery_score').notNull().default(0),
  correctCount: integer('correct_count').notNull().default(0),
  incorrectCount: integer('incorrect_count').notNull().default(0),
  avgResponseMs: integer('avg_response_ms').notNull().default(0),
  lastReviewedAt: timestamp('last_reviewed_at').defaultNow().notNull(),
});

export const quizzes = pgTable('quizzes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  studyMaterialId: integer('study_material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  mode: text('mode').notNull().default('quiz'),
  difficulty: text('difficulty').notNull().default('intermediate'),
  examinerPersona: text('examiner_persona').notNull().default('University Professor'),
  timeLimitSeconds: integer('time_limit_seconds'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const questions = pgTable('questions', {
  id: serial('id').primaryKey(),
  quizId: integer('quiz_id')
    .references(() => quizzes.id, { onDelete: 'cascade' })
    .notNull(),
  questionText: text('question_text').notNull(),
  options: jsonb('options').$type<string[]>().notNull(),
  correctAnswer: text('correct_answer').notNull(),
  explanation: text('explanation').notNull(),
  conceptName: text('concept_name').notNull(),
  structureSource: text('structure_source').notNull().default('General Concept'),
  difficulty: text('difficulty').notNull().default('intermediate'),
});

export const attempts = pgTable('attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  quizId: integer('quiz_id')
    .references(() => quizzes.id, { onDelete: 'cascade' })
    .notNull(),
  score: integer('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  accuracy: real('accuracy').notNull(),
  avgTimeMs: integer('avg_time_ms').notNull().default(0),
  xpEarned: integer('xp_earned').notNull().default(0),
  completedAt: timestamp('completed_at').defaultNow().notNull(),
});

export const answers = pgTable('answers', {
  id: serial('id').primaryKey(),
  attemptId: integer('attempt_id')
    .references(() => attempts.id, { onDelete: 'cascade' })
    .notNull(),
  questionId: integer('question_id')
    .references(() => questions.id, { onDelete: 'cascade' })
    .notNull(),
  selectedAnswer: text('selected_answer').notNull(),
  isCorrect: boolean('is_correct').notNull(),
  responseTimeMs: integer('response_time_ms').notNull().default(0),
});

export const flashcards = pgTable('flashcards', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  studyMaterialId: integer('study_material_id')
    .references(() => studyMaterials.id, { onDelete: 'cascade' })
    .notNull(),
  conceptName: text('concept_name').notNull(),
  front: text('front').notNull(),
  back: text('back').notNull(),
  confidenceLevel: integer('confidence_level').notNull().default(0),
  nextReviewAt: timestamp('next_review_at').defaultNow().notNull(),
});

export const userBadges = pgTable('user_badges', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  badgeKey: text('badge_key').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  earnedAt: timestamp('earned_at').defaultNow().notNull(),
});

export const aiUsageLogs = pgTable('ai_usage_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  operation: text('operation').notNull(),
  provider: text('provider').notNull().default('gemini'),
  model: text('model').notNull(),
  estimatedTokens: integer('estimated_tokens').notNull().default(0),
  estimatedCostUsd: real('estimated_cost_usd').notNull().default(0),
  latencyMs: integer('latency_ms').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  settings: one(userSettings, { fields: [users.id], references: [userSettings.userId] }),
  subscription: one(subscriptions, { fields: [users.id], references: [subscriptions.userId] }),
  courses: many(courses),
  studyMaterials: many(studyMaterials),
  quizzes: many(quizzes),
  attempts: many(attempts),
  flashcards: many(flashcards),
  badges: many(userBadges),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  user: one(users, { fields: [courses.userId], references: [users.id] }),
  materials: many(studyMaterials),
}));

export const studyMaterialsRelations = relations(studyMaterials, ({ one, many }) => ({
  user: one(users, { fields: [studyMaterials.userId], references: [users.id] }),
  course: one(courses, { fields: [studyMaterials.courseId], references: [courses.id] }),
  analysis: one(materialAnalysis, {
    fields: [studyMaterials.id],
    references: [materialAnalysis.materialId],
  }),
  quizzes: many(quizzes),
  flashcards: many(flashcards),
}));

export const quizzesRelations = relations(quizzes, ({ one, many }) => ({
  user: one(users, { fields: [quizzes.userId], references: [users.id] }),
  studyMaterial: one(studyMaterials, {
    fields: [quizzes.studyMaterialId],
    references: [studyMaterials.id],
  }),
  questions: many(questions),
  attempts: many(attempts),
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  quiz: one(quizzes, { fields: [questions.quizId], references: [quizzes.id] }),
}));

export const attemptsRelations = relations(attempts, ({ one, many }) => ({
  user: one(users, { fields: [attempts.userId], references: [users.id] }),
  quiz: one(quizzes, { fields: [attempts.quizId], references: [quizzes.id] }),
  answers: many(answers),
}));

export const answersRelations = relations(answers, ({ one }) => ({
  attempt: one(attempts, { fields: [answers.attemptId], references: [attempts.id] }),
  question: one(questions, { fields: [answers.questionId], references: [questions.id] }),
}));
