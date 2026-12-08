import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  aiUsageLogs,
  answers,
  attempts,
  conceptMastery,
  courses,
  flashcards,
  materialAnalysis,
  questions,
  quizzes,
  studyMaterials,
  subscriptions,
  userBadges,
  userSettings,
  users,
} from './src/db/schema.ts';
import {
  AuthRequest,
  createRateLimiter,
  requireAdmin,
  requireAuth,
} from './src/middleware/auth.ts';
import { parseUploadedDocument } from './src/services/documentParser.ts';
import {
  DifficultyLevel,
  ExaminerPersona,
  getAIProvider,
  QuizMode,
} from './src/services/aiProvider.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODES = new Set<QuizMode>(['quiz', 'exam', 'mastery', 'weakness_recovery']);
const ALLOWED_DIFFICULTIES = new Set<DifficultyLevel>([
  'foundational',
  'intermediate',
  'exam_rigor',
]);
const ALLOWED_PERSONAS = new Set<ExaminerPersona>([
  'AWS Examiner',
  'Medical Board Examiner',
  'Software Engineer',
  'University Professor',
  'Law Examiner',
  'Business Studies Examiner',
  'Technical Interviewer',
  'Science Teacher',
  'Custom Persona',
]);

async function awardBadgeIfNew(
  userId: number,
  badgeKey: string,
  title: string,
  description: string
) {
  const existing = await db
    .select()
    .from(userBadges)
    .where(and(eq(userBadges.userId, userId), eq(userBadges.badgeKey, badgeKey)))
    .limit(1);
  if (existing.length === 0) {
    const inserted = await db
      .insert(userBadges)
      .values({ userId, badgeKey, title, description })
      .returning();
    return inserted[0];
  }
  return null;
}

function buildDemoShowcase() {
  return {
    title: 'Cloud Computing Architecture & Labour Relations Foundations',
    detectedStructures: [
      { code: 'Structure A', label: 'Term: Definition', count: 6, sample: 'Elasticity: Automated horizontal scaling matching real-time demand.' },
      { code: 'Structure B', label: 'Heading + Bullets', count: 4, sample: 'Cloud Computing Pillars — Scalability, Elasticity, Fault Tolerance' },
      { code: 'Structure C', label: 'Advantages / Disadvantages', count: 3, sample: 'Workplace Forums: Cooperative dispute prevention vs. limited bargaining scope.' },
      { code: 'Structure D', label: 'Causes / Effects', count: 3, sample: 'Multi-AZ replication → automatic failover during zone outage.' },
      { code: 'Structure G', label: 'Formula / Calculation', count: 2, sample: 'Availability = MTBF / (MTBF + MTTR)' },
    ],
    concepts: [
      { id: 'c1', name: 'Cloud Computing', category: 'Architecture', parentId: null, description: 'On-demand delivery of compute, storage, and networking resources.', importance: 'core' },
      { id: 'c2', name: 'Scalability', category: 'Architecture', parentId: 'c1', description: 'Capacity to handle growing workload via vertical or horizontal expansion.', importance: 'core' },
      { id: 'c3', name: 'Elasticity', category: 'Architecture', parentId: 'c1', description: 'Dynamic provisioning and de-provisioning as traffic fluctuates.', importance: 'core' },
      { id: 'c4', name: 'Fault Tolerance', category: 'Reliability', parentId: 'c1', description: 'Continued uninterrupted operation despite component failure.', importance: 'high' },
      { id: 'c5', name: 'Labour Relations', category: 'Governance', parentId: null, description: 'Framework governing employer, employee, and union interactions.', importance: 'core' },
      { id: 'c6', name: 'Labour Relations Act (LRA)', category: 'Statute', parentId: 'c5', description: 'Statutory mechanism promoting collective bargaining and fair dispute resolution.', importance: 'core' },
      { id: 'c7', name: 'Trade Unions', category: 'Representation', parentId: 'c5', description: 'Collective associations negotiating wages and working conditions.', importance: 'high' },
      { id: 'c8', name: 'Workplace Forums', category: 'Participation', parentId: 'c5', description: 'Joint consultation bodies advancing workplace efficiency and restructuring dialogue.', importance: 'medium' },
    ],
    relationships: [
      { source: 'Scalability', target: 'Elasticity', relationType: 'enables', description: 'Scalable pools allow elastic auto-scaling policies.' },
      { source: 'Fault Tolerance', target: 'Cloud Computing', relationType: 'protects', description: 'Redundant multi-AZ architecture eliminates single points of failure.' },
      { source: 'Labour Relations Act (LRA)', target: 'Trade Unions', relationType: 'empowers', description: 'Grants organizational rights and protected collective bargaining.' },
      { source: 'Labour Relations Act (LRA)', target: 'Workplace Forums', relationType: 'establishes', description: 'Provides statutory thresholds for workplace consultation forums.' },
    ],
    sampleQuiz: [
      {
        questionText: 'A high-traffic retail API must automatically shed idle compute nodes overnight to lower expenditure while absorbing sudden daytime spikes. Which cloud property directly fulfills this behavior?',
        options: [
          'Elasticity',
          'Static vertical scaling',
          'Single-AZ cold standby',
          'Manual provisioning',
        ],
        correctAnswer: 'Elasticity',
        explanation: 'Elasticity automatically acquires and releases resources in response to real-time demand, preventing over-provisioning costs during off-peak hours.',
        conceptName: 'Elasticity',
        structureSource: 'Structure A: Term-Definition',
      },
      {
        questionText: 'Under the Labour Relations framework, what distinguishes a Workplace Forum from a Trade Union?',
        options: [
          'Workplace Forums focus on joint consultation and efficiency rather than adversarial wage bargaining',
          'Workplace Forums replace statutory courts in all unfair dismissal appeals',
          'Trade Unions are prohibited from representing employees inside industrial sectors',
          'Workplace Forums exclusively represent executive shareholders',
        ],
        correctAnswer: 'Workplace Forums focus on joint consultation and efficiency rather than adversarial wage bargaining',
        explanation: 'Workplace Forums foster cooperative problem-solving on non-wage workplace matters, complementing rather than replacing Trade Union collective bargaining.',
        conceptName: 'Workplace Forums',
        structureSource: 'Structure C: Advantages / Disadvantages',
      },
    ],
    sampleFlashcards: [
      {
        conceptName: 'Fault Tolerance',
        front: 'How is Fault Tolerance achieved without manual operator intervention?',
        back: 'Through redundant components across isolated failure domains (e.g., Multi-AZ) paired with automated health checks and traffic failover.',
      },
      {
        conceptName: 'Availability Formula',
        front: 'State the standard system Availability formula using MTBF and MTTR.',
        back: 'Availability = MTBF / (MTBF + MTTR), where MTBF is Mean Time Between Failures and MTTR is Mean Time To Recovery.',
      },
    ],
  };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '12mb' }));

  const apiLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 120,
    keyPrefix: 'api',
  });
  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 20,
    keyPrefix: 'ai',
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'quizcraft-ai' });
  });

  app.get('/api/demo/showcase', (_req, res) => {
    res.json(buildDemoShowcase());
  });

  // Current Authenticated Profile + Settings + Subscription + Badges
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const [settingsRow] = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, user.id))
        .limit(1);
      const [subRow] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.userId, user.id))
        .limit(1);
      const badges = await db
        .select()
        .from(userBadges)
        .where(eq(userBadges.userId, user.id))
        .orderBy(desc(userBadges.earnedAt));

      res.json({
        user,
        settings: settingsRow || null,
        subscription: subRow || null,
        badges,
      });
    } catch (error) {
      console.error('Failed to fetch /api/me:', error);
      res.status(500).json({ error: 'Failed to load user profile.' });
    }
  });

  app.patch('/api/settings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const {
        preferredPersona,
        customPersonaPrompt,
        aiProvider,
        studyReminderEnabled,
        adaptiveDifficulty,
        dailyGoalQuestions,
        displayName,
      } = req.body ?? {};

      if (preferredPersona && !ALLOWED_PERSONAS.has(preferredPersona)) {
        return res.status(400).json({ error: 'Invalid examiner persona selected.' });
      }
      if (aiProvider && !['gemini', 'openai-compatible'].includes(aiProvider)) {
        return res.status(400).json({ error: 'Invalid AI provider.' });
      }

      if (typeof dailyGoalQuestions === 'number' && dailyGoalQuestions >= 5 && dailyGoalQuestions <= 200) {
        await db
          .update(users)
          .set({
            dailyGoalQuestions: Math.round(dailyGoalQuestions),
            displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 80) : user.displayName,
          })
          .where(eq(users.id, user.id));
      } else if (typeof displayName === 'string' && displayName.trim()) {
        await db
          .update(users)
          .set({ displayName: displayName.trim().slice(0, 80) })
          .where(eq(users.id, user.id));
      }

      const [updatedSettings] = await db
        .update(userSettings)
        .set({
          preferredPersona: preferredPersona || undefined,
          customPersonaPrompt:
            typeof customPersonaPrompt === 'string'
              ? customPersonaPrompt.slice(0, 1000)
              : undefined,
          aiProvider: aiProvider || undefined,
          studyReminderEnabled:
            typeof studyReminderEnabled === 'boolean' ? studyReminderEnabled : undefined,
          adaptiveDifficulty:
            typeof adaptiveDifficulty === 'boolean' ? adaptiveDifficulty : undefined,
          updatedAt: new Date(),
        })
        .where(eq(userSettings.userId, user.id))
        .returning();

      const [freshUser] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);

      res.json({ user: freshUser, settings: updatedSettings });
    } catch (error) {
      console.error('Failed to update settings:', error);
      res.status(500).json({ error: 'Failed to update settings.' });
    }
  });

  // Courses CRUD
  app.get('/api/courses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const userCourses = await db
        .select()
        .from(courses)
        .where(eq(courses.userId, user.id))
        .orderBy(desc(courses.createdAt));

      const materials = await db
        .select({
          id: studyMaterials.id,
          courseId: studyMaterials.courseId,
          title: studyMaterials.title,
          sourceType: studyMaterials.sourceType,
          createdAt: studyMaterials.createdAt,
        })
        .from(studyMaterials)
        .where(eq(studyMaterials.userId, user.id));

      const enriched = userCourses.map((c) => ({
        ...c,
        materialCount: materials.filter((m) => m.courseId === c.id).length,
      }));

      res.json(enriched);
    } catch (error) {
      console.error('Failed to list courses:', error);
      res.status(500).json({ error: 'Failed to load courses.' });
    }
  });

  app.post('/api/courses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { title, subject, description, colorAccent } = req.body ?? {};
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Course title is required.' });
      }
      if (typeof subject !== 'string' || !subject.trim()) {
        return res.status(400).json({ error: 'Course subject is required.' });
      }

      const safeAccent =
        typeof colorAccent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(colorAccent)
          ? colorAccent
          : '#4F46E5';

      const [created] = await db
        .insert(courses)
        .values({
          userId: user.id,
          title: title.trim().slice(0, 120),
          subject: subject.trim().slice(0, 80),
          description: typeof description === 'string' ? description.trim().slice(0, 500) : null,
          colorAccent: safeAccent,
        })
        .returning();

      res.status(201).json({ ...created, materialCount: 0 });
    } catch (error) {
      console.error('Failed to create course:', error);
      res.status(500).json({ error: 'Failed to create course.' });
    }
  });

  app.delete('/api/courses/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const courseId = Number(req.params.id);
      if (!Number.isInteger(courseId) || courseId <= 0) {
        return res.status(400).json({ error: 'Invalid course ID.' });
      }

      const deleted = await db
        .delete(courses)
        .where(and(eq(courses.id, courseId), eq(courses.userId, user.id)))
        .returning();

      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Course not found.' });
      }
      res.json({ deletedId: courseId });
    } catch (error) {
      console.error('Failed to delete course:', error);
      res.status(500).json({ error: 'Failed to delete course.' });
    }
  });

  // Study Materials & Intelligent Ingestion Engine
  app.get('/api/materials', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const rows = await db
        .select()
        .from(studyMaterials)
        .where(eq(studyMaterials.userId, user.id))
        .orderBy(desc(studyMaterials.createdAt));

      const materialIds = rows.map((r) => r.id);
      const analyses =
        materialIds.length > 0
          ? await db
              .select()
              .from(materialAnalysis)
              .where(inArray(materialAnalysis.materialId, materialIds))
          : [];

      const enriched = rows.map((m) => ({
        ...m,
        analysis: analyses.find((a) => a.materialId === m.id) || null,
      }));

      res.json(enriched);
    } catch (error) {
      console.error('Failed to list study materials:', error);
      res.status(500).json({ error: 'Failed to load study materials.' });
    }
  });

  app.get('/api/materials/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const materialId = Number(req.params.id);
      if (!Number.isInteger(materialId) || materialId <= 0) {
        return res.status(400).json({ error: 'Invalid material ID.' });
      }

      const [material] = await db
        .select()
        .from(studyMaterials)
        .where(and(eq(studyMaterials.id, materialId), eq(studyMaterials.userId, user.id)))
        .limit(1);

      if (!material) {
        return res.status(404).json({ error: 'Study material not found.' });
      }

      const [analysis] = await db
        .select()
        .from(materialAnalysis)
        .where(eq(materialAnalysis.materialId, material.id))
        .limit(1);

      const mastery = await db
        .select()
        .from(conceptMastery)
        .where(and(eq(conceptMastery.userId, user.id), eq(conceptMastery.materialId, material.id)));

      res.json({ material, analysis: analysis || null, mastery });
    } catch (error) {
      console.error('Failed to fetch study material:', error);
      res.status(500).json({ error: 'Failed to load study material.' });
    }
  });

  app.post('/api/materials/ingest', requireAuth, aiLimiter, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { title, content, courseId, fileName, fileBase64 } = req.body ?? {};

      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Study material title is required.' });
      }

      let validCourseId: number | null = null;
      if (courseId !== undefined && courseId !== null && courseId !== '') {
        const cid = Number(courseId);
        if (!Number.isInteger(cid) || cid <= 0) {
          return res.status(400).json({ error: 'Invalid course ID.' });
        }
        const [courseRow] = await db
          .select()
          .from(courses)
          .where(and(eq(courses.id, cid), eq(courses.userId, user.id)))
          .limit(1);
        if (!courseRow) {
          return res.status(404).json({ error: 'Selected course does not exist.' });
        }
        validCourseId = cid;
      }

      let extractedText = typeof content === 'string' ? content.trim() : '';
      let sourceType: 'text' | 'pdf' | 'docx' | 'pptx' | 'markdown' = 'text';
      let pdfBase64: string | undefined;

      if (typeof fileName === 'string' && typeof fileBase64 === 'string' && fileBase64.trim()) {
        const parsedDoc = await parseUploadedDocument({
          fileName: fileName.trim(),
          base64Data: fileBase64,
        });
        sourceType = parsedDoc.sourceType;
        pdfBase64 = parsedDoc.pdfBase64;
        if (!extractedText) {
          extractedText = parsedDoc.text;
        } else {
          extractedText = `${extractedText}\n\n${parsedDoc.text}`;
        }
      }

      if (!extractedText && !pdfBase64) {
        return res.status(400).json({
          error: 'Please paste study notes or upload a PDF, DOCX, PPTX, TXT, or Markdown file.',
        });
      }

      const [settingsRow] = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, user.id))
        .limit(1);
      const aiProvider = getAIProvider(settingsRow?.aiProvider || 'gemini');

      const analysisResult = await aiProvider.analyzeMaterial({
        title: title.trim().slice(0, 160),
        content: extractedText,
        pdfBase64,
      });

      const finalContent = analysisResult.extractedText?.trim()
        ? analysisResult.extractedText.trim()
        : extractedText;

      const [createdMaterial] = await db
        .insert(studyMaterials)
        .values({
          userId: user.id,
          courseId: validCourseId,
          title: title.trim().slice(0, 160),
          content: finalContent.slice(0, 150000),
          sourceType,
          fileName: typeof fileName === 'string' ? fileName.slice(0, 200) : null,
          detectedStructures: analysisResult.detectedStructures,
        })
        .returning();

      const [createdAnalysis] = await db
        .insert(materialAnalysis)
        .values({
          materialId: createdMaterial.id,
          concepts: analysisResult.concepts,
          facts: analysisResult.facts,
          definitions: analysisResult.definitions,
          relationships: analysisResult.relationships,
          formulas: analysisResult.formulas,
          advantagesDisadvantages: analysisResult.advantagesDisadvantages,
          causeEffects: analysisResult.causeEffects,
          learningObjectives: analysisResult.learningObjectives,
          studyGuide: analysisResult.studyGuide,
          summary: analysisResult.summary,
        })
        .returning();

      if (analysisResult.concepts.length > 0) {
        await db.insert(conceptMastery).values(
          analysisResult.concepts.slice(0, 30).map((concept) => ({
            userId: user.id,
            materialId: createdMaterial.id,
            conceptName: concept.name,
            masteryScore: 0,
            correctCount: 0,
            incorrectCount: 0,
            avgResponseMs: 0,
          }))
        );
      }

      await db.insert(aiUsageLogs).values({
        userId: user.id,
        operation: 'ingest_analysis',
        provider: analysisResult.usage.provider,
        model: analysisResult.usage.model,
        estimatedTokens: analysisResult.usage.estimatedTokens,
        estimatedCostUsd: analysisResult.usage.estimatedCostUsd,
        latencyMs: analysisResult.usage.latencyMs,
      });

      await db
        .update(subscriptions)
        .set({ monthlyCreditsUsed: sql`${subscriptions.monthlyCreditsUsed} + 1` })
        .where(eq(subscriptions.userId, user.id));

      // Award Knowledge Architect XP & badge
      const nextXp = user.xp + 50;
      const nextLevel = Math.floor(nextXp / 250) + 1;
      await db
        .update(users)
        .set({ xp: nextXp, level: nextLevel })
        .where(eq(users.id, user.id));

      await awardBadgeIfNew(
        user.id,
        'knowledge_architect',
        'Knowledge Architect',
        'Built your first AI Knowledge Graph from study notes.'
      );

      res.status(201).json({
        material: createdMaterial,
        analysis: createdAnalysis,
        xpEarned: 50,
      });
    } catch (error: any) {
      const status = typeof error?.statusCode === 'number' ? error.statusCode : 500;
      if (status >= 500 && status !== 503) {
        console.error('Ingest material error:', error);
      }
      res.status(status).json({
        error: error?.message || 'Failed to analyze study material.',
      });
    }
  });

  app.delete('/api/materials/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const materialId = Number(req.params.id);
      if (!Number.isInteger(materialId) || materialId <= 0) {
        return res.status(400).json({ error: 'Invalid material ID.' });
      }

      const deleted = await db
        .delete(studyMaterials)
        .where(and(eq(studyMaterials.id, materialId), eq(studyMaterials.userId, user.id)))
        .returning();

      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Study material not found.' });
      }
      res.json({ deletedId: materialId });
    } catch (error) {
      console.error('Failed to delete material:', error);
      res.status(500).json({ error: 'Failed to delete study material.' });
    }
  });

  // Quizzes & Assessment Generation
  app.get('/api/quizzes', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const userQuizzes = await db
        .select()
        .from(quizzes)
        .where(eq(quizzes.userId, user.id))
        .orderBy(desc(quizzes.createdAt));

      const quizIds = userQuizzes.map((q) => q.id);
      const userQuestions =
        quizIds.length > 0
          ? await db
              .select({ id: questions.id, quizId: questions.quizId })
              .from(questions)
              .where(inArray(questions.quizId, quizIds))
          : [];

      const userAttempts =
        quizIds.length > 0
          ? await db
              .select()
              .from(attempts)
              .where(and(eq(attempts.userId, user.id), inArray(attempts.quizId, quizIds)))
              .orderBy(desc(attempts.completedAt))
          : [];

      const enriched = userQuizzes.map((q) => {
        const qAttempts = userAttempts.filter((a) => a.quizId === q.id);
        return {
          ...q,
          questionCount: userQuestions.filter((item) => item.quizId === q.id).length,
          attemptCount: qAttempts.length,
          latestAccuracy: qAttempts[0]?.accuracy ?? null,
        };
      });

      res.json(enriched);
    } catch (error) {
      console.error('Failed to fetch quizzes:', error);
      res.status(500).json({ error: 'Failed to load quizzes.' });
    }
  });

  app.get('/api/quizzes/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const quizId = Number(req.params.id);
      if (!Number.isInteger(quizId) || quizId <= 0) {
        return res.status(400).json({ error: 'Invalid quiz ID.' });
      }

      const [quiz] = await db
        .select()
        .from(quizzes)
        .where(and(eq(quizzes.id, quizId), eq(quizzes.userId, user.id)))
        .limit(1);

      if (!quiz) {
        return res.status(404).json({ error: 'Quiz not found.' });
      }

      const quizQuestions = await db
        .select()
        .from(questions)
        .where(eq(questions.quizId, quiz.id));

      const quizAttempts = await db
        .select()
        .from(attempts)
        .where(and(eq(attempts.quizId, quiz.id), eq(attempts.userId, user.id)))
        .orderBy(desc(attempts.completedAt));

      res.json({ quiz, questions: quizQuestions, attempts: quizAttempts });
    } catch (error) {
      console.error('Failed to fetch quiz details:', error);
      res.status(500).json({ error: 'Failed to load quiz.' });
    }
  });

  app.post('/api/quizzes/generate', requireAuth, aiLimiter, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const {
        studyMaterialId,
        mode = 'quiz',
        difficulty = 'intermediate',
        examinerPersona = 'University Professor',
        customPersonaPrompt,
        questionCount = 8,
        title,
      } = req.body ?? {};

      const matId = Number(studyMaterialId);
      if (!Number.isInteger(matId) || matId <= 0) {
        return res.status(400).json({ error: 'Valid studyMaterialId is required.' });
      }
      if (!ALLOWED_MODES.has(mode)) {
        return res.status(400).json({ error: 'Unsupported quiz mode.' });
      }
      if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
        return res.status(400).json({ error: 'Unsupported difficulty level.' });
      }
      if (!ALLOWED_PERSONAS.has(examinerPersona)) {
        return res.status(400).json({ error: 'Unsupported examiner persona.' });
      }

      const count = Math.min(25, Math.max(3, Number(questionCount) || 8));

      const [material] = await db
        .select()
        .from(studyMaterials)
        .where(and(eq(studyMaterials.id, matId), eq(studyMaterials.userId, user.id)))
        .limit(1);

      if (!material) {
        return res.status(404).json({ error: 'Study material not found.' });
      }

      const [analysis] = await db
        .select()
        .from(materialAnalysis)
        .where(eq(materialAnalysis.materialId, material.id))
        .limit(1);

      if (!analysis) {
        return res.status(400).json({ error: 'Study material analysis is missing.' });
      }

      const masteryRows = await db
        .select()
        .from(conceptMastery)
        .where(and(eq(conceptMastery.userId, user.id), eq(conceptMastery.materialId, material.id)));

      const weakConcepts = masteryRows
        .filter((m) => m.masteryScore < 70 || m.incorrectCount > m.correctCount)
        .sort((a, b) => a.masteryScore - b.masteryScore)
        .map((m) => m.conceptName);

      const [settingsRow] = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, user.id))
        .limit(1);

      const aiProvider = getAIProvider(settingsRow?.aiProvider || 'gemini');

      const generated = await aiProvider.generateQuestions({
        title: material.title,
        summary: analysis.summary,
        concepts: analysis.concepts,
        definitions: analysis.definitions,
        relationships: analysis.relationships,
        formulas: analysis.formulas,
        causeEffects: analysis.causeEffects,
        advantagesDisadvantages: analysis.advantagesDisadvantages,
        mode,
        difficulty,
        persona: examinerPersona,
        customPersonaPrompt: customPersonaPrompt || settingsRow?.customPersonaPrompt,
        questionCount: count,
        weakConcepts,
      });

      const modeLabelMap: Record<QuizMode, string> = {
        quiz: 'Quiz',
        exam: 'Exam Simulation',
        mastery: 'Concept Mastery Drill',
        weakness_recovery: 'Weakness Recovery Drill',
      };

      const quizTitle =
        typeof title === 'string' && title.trim()
          ? title.trim().slice(0, 140)
          : `${material.title} — ${modeLabelMap[mode as QuizMode]}`;

      const timeLimitSeconds = mode === 'exam' ? count * 90 : null;

      const [createdQuiz] = await db
        .insert(quizzes)
        .values({
          userId: user.id,
          studyMaterialId: material.id,
          title: quizTitle,
          mode,
          difficulty,
          examinerPersona,
          timeLimitSeconds,
        })
        .returning();

      const insertedQuestions = await db
        .insert(questions)
        .values(
          generated.questions.map((q) => ({
            quizId: createdQuiz.id,
            questionText: q.questionText,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            conceptName: q.conceptName,
            structureSource: q.structureSource,
            difficulty: q.difficulty,
          }))
        )
        .returning();

      await db.insert(aiUsageLogs).values({
        userId: user.id,
        operation: 'quiz_generation',
        provider: generated.usage.provider,
        model: generated.usage.model,
        estimatedTokens: generated.usage.estimatedTokens,
        estimatedCostUsd: generated.usage.estimatedCostUsd,
        latencyMs: generated.usage.latencyMs,
      });

      await db
        .update(subscriptions)
        .set({ monthlyCreditsUsed: sql`${subscriptions.monthlyCreditsUsed} + 1` })
        .where(eq(subscriptions.userId, user.id));

      res.status(201).json({
        quiz: createdQuiz,
        questions: insertedQuestions,
      });
    } catch (error: any) {
      const status = typeof error?.statusCode === 'number' ? error.statusCode : 500;
      if (status >= 500 && status !== 503) {
        console.error('Quiz generation error:', error);
      }
      res.status(status).json({ error: error?.message || 'Failed to generate quiz.' });
    }
  });

  // Submit Quiz Attempt & Adaptive Mastery Update
  app.post('/api/quizzes/:id/attempt', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const quizId = Number(req.params.id);
      if (!Number.isInteger(quizId) || quizId <= 0) {
        return res.status(400).json({ error: 'Invalid quiz ID.' });
      }

      const { responses } = req.body ?? {};
      if (!Array.isArray(responses) || responses.length === 0) {
        return res.status(400).json({ error: 'Attempt responses are required.' });
      }

      const [quiz] = await db
        .select()
        .from(quizzes)
        .where(and(eq(quizzes.id, quizId), eq(quizzes.userId, user.id)))
        .limit(1);

      if (!quiz) {
        return res.status(404).json({ error: 'Quiz not found.' });
      }

      const quizQuestions = await db
        .select()
        .from(questions)
        .where(eq(questions.quizId, quiz.id));

      const questionMap = new Map(quizQuestions.map((q) => [q.id, q]));

      let score = 0;
      let totalTimeMs = 0;
      const evaluatedAnswers: Array<{
        questionId: number;
        selectedAnswer: string;
        isCorrect: boolean;
        responseTimeMs: number;
        conceptName: string;
      }> = [];

      for (const resp of responses) {
        const qId = Number(resp.questionId);
        const qRow = questionMap.get(qId);
        if (!qRow) continue;

        const selected = String(resp.selectedAnswer ?? '');
        const isCorrect = selected === qRow.correctAnswer;
        const responseTimeMs = Math.max(0, Math.min(600000, Number(resp.responseTimeMs) || 5000));

        if (isCorrect) score += 1;
        totalTimeMs += responseTimeMs;

        evaluatedAnswers.push({
          questionId: qRow.id,
          selectedAnswer: selected,
          isCorrect,
          responseTimeMs,
          conceptName: qRow.conceptName,
        });
      }

      const totalQuestions = Math.max(1, evaluatedAnswers.length);
      const accuracy = Math.round((score / totalQuestions) * 1000) / 10;
      const avgTimeMs = Math.round(totalTimeMs / totalQuestions);
      const xpEarned = score * 25 + (accuracy >= 85 ? 50 : accuracy >= 60 ? 20 : 10);

      const [createdAttempt] = await db
        .insert(attempts)
        .values({
          userId: user.id,
          quizId: quiz.id,
          score,
          totalQuestions,
          accuracy,
          avgTimeMs,
          xpEarned,
        })
        .returning();

      if (evaluatedAnswers.length > 0) {
        await db.insert(answers).values(
          evaluatedAnswers.map((a) => ({
            attemptId: createdAttempt.id,
            questionId: a.questionId,
            selectedAnswer: a.selectedAnswer,
            isCorrect: a.isCorrect,
            responseTimeMs: a.responseTimeMs,
          }))
        );
      }

      // Update Concept Mastery per concept
      for (const item of evaluatedAnswers) {
        const [existingMastery] = await db
          .select()
          .from(conceptMastery)
          .where(
            and(
              eq(conceptMastery.userId, user.id),
              eq(conceptMastery.materialId, quiz.studyMaterialId),
              eq(conceptMastery.conceptName, item.conceptName)
            )
          )
          .limit(1);

        if (!existingMastery) {
          await db.insert(conceptMastery).values({
            userId: user.id,
            materialId: quiz.studyMaterialId,
            conceptName: item.conceptName,
            masteryScore: item.isCorrect ? 80 : 25,
            correctCount: item.isCorrect ? 1 : 0,
            incorrectCount: item.isCorrect ? 0 : 1,
            avgResponseMs: item.responseTimeMs,
          });
        } else {
          const nextCorrect = existingMastery.correctCount + (item.isCorrect ? 1 : 0);
          const nextIncorrect = existingMastery.incorrectCount + (item.isCorrect ? 0 : 1);
          const totalSeen = nextCorrect + nextIncorrect;
          const nextScore = Math.round((nextCorrect / totalSeen) * 100);
          const nextAvgMs = Math.round(
            (existingMastery.avgResponseMs * (totalSeen - 1) + item.responseTimeMs) / totalSeen
          );
          await db
            .update(conceptMastery)
            .set({
              masteryScore: nextScore,
              correctCount: nextCorrect,
              incorrectCount: nextIncorrect,
              avgResponseMs: nextAvgMs,
              lastReviewedAt: new Date(),
            })
            .where(eq(conceptMastery.id, existingMastery.id));
        }
      }

      // Update user XP and level
      const nextXp = user.xp + xpEarned;
      const nextLevel = Math.floor(nextXp / 250) + 1;
      await db
        .update(users)
        .set({ xp: nextXp, level: nextLevel })
        .where(eq(users.id, user.id));

      // Award Badges
      const newBadges = [];
      const b1 = await awardBadgeIfNew(
        user.id,
        'first_assessment',
        'First Milestone',
        'Completed your first adaptive QuizCraft assessment.'
      );
      if (b1) newBadges.push(b1);

      if (accuracy === 100) {
        const b2 = await awardBadgeIfNew(
          user.id,
          'perfect_score',
          'Precision Scholar',
          'Achieved 100% accuracy on an assessment.'
        );
        if (b2) newBadges.push(b2);
      }

      if (quiz.mode === 'weakness_recovery' && accuracy >= 75) {
        const b3 = await awardBadgeIfNew(
          user.id,
          'weakness_slayer',
          'Weakness Recovery',
          'Scored 75%+ on a Weakness Recovery drill.'
        );
        if (b3) newBadges.push(b3);
      }

      if (nextLevel >= 3) {
        const b4 = await awardBadgeIfNew(
          user.id,
          'mastery_titan',
          'Mastery Scholar',
          'Reached Level 3 across QuizCraft learning drills.'
        );
        if (b4) newBadges.push(b4);
      }

      res.status(201).json({
        attempt: createdAttempt,
        evaluatedAnswers,
        xpEarned,
        totalXp: nextXp,
        level: nextLevel,
        newBadges,
      });
    } catch (error) {
      console.error('Failed to submit attempt:', error);
      res.status(500).json({ error: 'Failed to submit quiz attempt.' });
    }
  });

  // Flashcards
  app.get('/api/flashcards', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const cards = await db
        .select()
        .from(flashcards)
        .where(eq(flashcards.userId, user.id))
        .orderBy(desc(flashcards.id));

      res.json(cards);
    } catch (error) {
      console.error('Failed to load flashcards:', error);
      res.status(500).json({ error: 'Failed to load flashcards.' });
    }
  });

  app.post('/api/flashcards/generate', requireAuth, aiLimiter, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const { studyMaterialId, count = 10 } = req.body ?? {};
      const matId = Number(studyMaterialId);
      if (!Number.isInteger(matId) || matId <= 0) {
        return res.status(400).json({ error: 'Valid studyMaterialId is required.' });
      }

      const [material] = await db
        .select()
        .from(studyMaterials)
        .where(and(eq(studyMaterials.id, matId), eq(studyMaterials.userId, user.id)))
        .limit(1);

      if (!material) {
        return res.status(404).json({ error: 'Study material not found.' });
      }

      const [analysis] = await db
        .select()
        .from(materialAnalysis)
        .where(eq(materialAnalysis.materialId, material.id))
        .limit(1);

      if (!analysis) {
        return res.status(400).json({ error: 'Material analysis not found.' });
      }

      const [settingsRow] = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, user.id))
        .limit(1);

      const aiProvider = getAIProvider(settingsRow?.aiProvider || 'gemini');
      const cardCount = Math.min(24, Math.max(4, Number(count) || 10));

      const result = await aiProvider.generateFlashcards({
        title: material.title,
        concepts: analysis.concepts,
        definitions: analysis.definitions,
        formulas: analysis.formulas,
        count: cardCount,
      });

      const inserted = await db
        .insert(flashcards)
        .values(
          result.flashcards.map((c) => ({
            userId: user.id,
            studyMaterialId: material.id,
            conceptName: c.conceptName,
            front: c.front,
            back: c.back,
            confidenceLevel: 0,
          }))
        )
        .returning();

      await db.insert(aiUsageLogs).values({
        userId: user.id,
        operation: 'flashcard_generation',
        provider: result.usage.provider,
        model: result.usage.model,
        estimatedTokens: result.usage.estimatedTokens,
        estimatedCostUsd: result.usage.estimatedCostUsd,
        latencyMs: result.usage.latencyMs,
      });

      res.status(201).json(inserted);
    } catch (error: any) {
      const status = typeof error?.statusCode === 'number' ? error.statusCode : 500;
      if (status >= 500 && status !== 503) {
        console.error('Flashcard generation error:', error);
      }
      res.status(status).json({ error: error?.message || 'Failed to generate flashcards.' });
    }
  });

  app.patch('/api/flashcards/:id/review', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;
      const cardId = Number(req.params.id);
      const { confidenceDelta } = req.body ?? {};
      if (!Number.isInteger(cardId) || cardId <= 0) {
        return res.status(400).json({ error: 'Invalid flashcard ID.' });
      }

      const [card] = await db
        .select()
        .from(flashcards)
        .where(and(eq(flashcards.id, cardId), eq(flashcards.userId, user.id)))
        .limit(1);

      if (!card) {
        return res.status(404).json({ error: 'Flashcard not found.' });
      }

      const delta = Number(confidenceDelta) >= 0 ? 1 : -1;
      const nextConfidence = Math.max(0, Math.min(5, card.confidenceLevel + delta));
      const daysUntilNext = [0, 1, 3, 7, 14, 30][nextConfidence];
      const nextReviewAt = new Date(Date.now() + daysUntilNext * 24 * 60 * 60 * 1000);

      const [updated] = await db
        .update(flashcards)
        .set({
          confidenceLevel: nextConfidence,
          nextReviewAt,
        })
        .where(eq(flashcards.id, card.id))
        .returning();

      await db
        .update(users)
        .set({ xp: user.xp + 5, level: Math.floor((user.xp + 5) / 250) + 1 })
        .where(eq(users.id, user.id));

      res.json(updated);
    } catch (error) {
      console.error('Flashcard review error:', error);
      res.status(500).json({ error: 'Failed to update flashcard review.' });
    }
  });

  // Adaptive Learning Analytics Dashboard
  app.get('/api/analytics', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser!;

      const userAttempts = await db
        .select()
        .from(attempts)
        .where(eq(attempts.userId, user.id))
        .orderBy(attempts.completedAt);

      const masteryRows = await db
        .select()
        .from(conceptMastery)
        .where(eq(conceptMastery.userId, user.id));

      const userMaterials = await db
        .select({ id: studyMaterials.id, title: studyMaterials.title })
        .from(studyMaterials)
        .where(eq(studyMaterials.userId, user.id));

      const userFlashcards = await db
        .select()
        .from(flashcards)
        .where(eq(flashcards.userId, user.id));

      const totalQuestionsAnswered = userAttempts.reduce(
        (sum, a) => sum + a.totalQuestions,
        0
      );
      const totalCorrect = userAttempts.reduce((sum, a) => sum + a.score, 0);
      const overallAccuracy =
        totalQuestionsAnswered > 0
          ? Math.round((totalCorrect / totalQuestionsAnswered) * 1000) / 10
          : 0;

      const avgResponseMs =
        userAttempts.length > 0
          ? Math.round(
              userAttempts.reduce((sum, a) => sum + a.avgTimeMs, 0) /
                userAttempts.length
            )
          : 0;

      const conceptMasteryPct =
        masteryRows.length > 0
          ? Math.round(
              masteryRows.reduce((sum, m) => sum + m.masteryScore, 0) /
                masteryRows.length
            )
          : 0;

      const weakestConcepts = [...masteryRows]
        .filter((m) => m.incorrectCount > 0 || m.masteryScore < 70)
        .sort((a, b) => a.masteryScore - b.masteryScore)
        .slice(0, 6);

      const strongestConcepts = [...masteryRows]
        .filter((m) => m.correctCount > 0 && m.masteryScore >= 70)
        .sort((a, b) => b.masteryScore - a.masteryScore)
        .slice(0, 6);

      const improvementTrend = userAttempts.slice(-12).map((a, idx) => ({
        index: idx + 1,
        accuracy: a.accuracy,
        score: a.score,
        totalQuestions: a.totalQuestions,
        avgTimeSec: Math.round((a.avgTimeMs / 1000) * 10) / 10,
        date: new Date(a.completedAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
      }));

      // Adaptive Study Plan Engine
      const studyPlan: Array<{
        priority: 'high' | 'medium' | 'low';
        title: string;
        action: string;
        targetMode: string;
        materialId?: number;
      }> = [];

      if (weakestConcepts.length > 0) {
        const topWeak = weakestConcepts[0];
        studyPlan.push({
          priority: 'high',
          title: `Repair ${topWeak.conceptName} (${topWeak.masteryScore}% mastery)`,
          action: `Launch a Weakness Recovery drill focusing on ${weakestConcepts
            .slice(0, 3)
            .map((c) => c.conceptName)
            .join(', ')}.`,
          targetMode: 'weakness_recovery',
          materialId: topWeak.materialId,
        });
      }

      const dueFlashcards = userFlashcards.filter(
        (c) => new Date(c.nextReviewAt).getTime() <= Date.now()
      );
      if (dueFlashcards.length > 0) {
        studyPlan.push({
          priority: 'medium',
          title: `Review ${dueFlashcards.length} due spaced-repetition flashcards`,
          action: 'Active recall intervals are ready to reinforce long-term retention.',
          targetMode: 'flashcards',
        });
      }

      if (userMaterials.length > 0 && userAttempts.length === 0) {
        studyPlan.push({
          priority: 'high',
          title: `Start diagnostic quiz for "${userMaterials[0].title}"`,
          action: 'Establish a baseline mastery score across extracted concepts.',
          targetMode: 'quiz',
          materialId: userMaterials[0].id,
        });
      }

      if (avgResponseMs > 25000) {
        studyPlan.push({
          priority: 'medium',
          title: 'Build recall fluency under exam pacing',
          action: `Current average time per question is ${Math.round(
            avgResponseMs / 1000
          )}s. Practice a timed Exam Simulation.`,
          targetMode: 'exam',
          materialId: userMaterials[0]?.id,
        });
      }

      if (studyPlan.length === 0) {
        studyPlan.push({
          priority: 'low',
          title: 'Expand your Knowledge Graph',
          action: 'Upload your next lecture notes or start a Concept Mastery drill.',
          targetMode: 'mastery',
        });
      }

      res.json({
        overallAccuracy,
        conceptMasteryPct,
        totalQuestionsAnswered,
        totalAttempts: userAttempts.length,
        avgResponseMs,
        streakDays: user.streakDays,
        dailyGoalQuestions: user.dailyGoalQuestions,
        xp: user.xp,
        level: user.level,
        weakestConcepts,
        strongestConcepts,
        improvementTrend,
        studyPlan,
      });
    } catch (error) {
      console.error('Failed to compute analytics:', error);
      res.status(500).json({ error: 'Failed to load learning analytics.' });
    }
  });

  // Admin Panel (RBAC protected)
  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const allUsers = await db
        .select()
        .from(users)
        .orderBy(desc(users.createdAt));
      const allSubs = await db.select().from(subscriptions);
      const usageLogs = await db
        .select()
        .from(aiUsageLogs)
        .orderBy(desc(aiUsageLogs.createdAt))
        .limit(100);

      const [{ count: materialCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(studyMaterials);
      const [{ count: quizCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(quizzes);
      const [{ count: attemptCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(attempts);

      const totalTokens = usageLogs.reduce((sum, l) => sum + l.estimatedTokens, 0);
      const totalCostUsd = Number(
        usageLogs.reduce((sum, l) => sum + l.estimatedCostUsd, 0).toFixed(4)
      );

      const usersWithSubs = allUsers.map((u) => ({
        ...u,
        subscription: allSubs.find((s) => s.userId === u.id) || null,
      }));

      res.json({
        summary: {
          totalUsers: allUsers.length,
          totalMaterials: materialCount,
          totalQuizzes: quizCount,
          totalAttempts: attemptCount,
          totalTokens,
          totalCostUsd,
        },
        users: usersWithSubs,
        recentUsageLogs: usageLogs.slice(0, 30),
      });
    } catch (error) {
      console.error('Admin overview failed:', error);
      res.status(500).json({ error: 'Failed to load admin overview.' });
    }
  });

  app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const targetId = Number(req.params.id);
      const { role } = req.body ?? {};
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ error: 'Invalid user ID.' });
      }
      if (!['student', 'admin'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role.' });
      }
      if (targetId === req.dbUser!.id && role !== 'admin') {
        return res.status(400).json({ error: 'You cannot revoke your own admin role.' });
      }

      const [updated] = await db
        .update(users)
        .set({ role })
        .where(eq(users.id, targetId))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'User not found.' });
      }
      res.json(updated);
    } catch (error) {
      console.error('Failed to update user role:', error);
      res.status(500).json({ error: 'Failed to update user role.' });
    }
  });

  app.patch('/api/admin/users/:id/subscription', requireAuth, requireAdmin, async (req, res) => {
    try {
      const targetId = Number(req.params.id);
      const { plan } = req.body ?? {};
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return res.status(400).json({ error: 'Invalid user ID.' });
      }
      if (!['free', 'scholar', 'institution'].includes(plan)) {
        return res.status(400).json({ error: 'Invalid subscription plan.' });
      }
      const limitMap: Record<string, number> = {
        free: 100,
        scholar: 2000,
        institution: 10000,
      };

      const [updated] = await db
        .update(subscriptions)
        .set({ plan, monthlyCreditsLimit: limitMap[plan] })
        .where(eq(subscriptions.userId, targetId))
        .returning();

      if (!updated) {
        return res.status(404).json({ error: 'Subscription not found.' });
      }
      res.json(updated);
    } catch (error) {
      console.error('Failed to update subscription:', error);
      res.status(500).json({ error: 'Failed to update subscription.' });
    }
  });

  // Vite Dev Middleware or Static Production Build
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QuizCraft AI server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
