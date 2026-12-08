import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { subscriptions, userSettings, users } from './schema.ts';

const INITIAL_ADMIN_EMAIL = 'kutlwanomaredi164@gmail.com';

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  avatarUrl?: string | null;
}) {
  try {
    const isInitialAdmin =
      params.email.toLowerCase() === INITIAL_ADMIN_EMAIL.toLowerCase();

    const today = new Date().toISOString().slice(0, 10);

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    let userRecord;
    if (existing.length === 0) {
      const inserted = await db
        .insert(users)
        .values({
          uid: params.uid,
          email: params.email,
          displayName: params.displayName || params.email.split('@')[0],
          avatarUrl: params.avatarUrl || null,
          role: isInitialAdmin ? 'admin' : 'student',
          lastStudyDate: today,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: {
            email: params.email,
            displayName: params.displayName || undefined,
            avatarUrl: params.avatarUrl || undefined,
          },
        })
        .returning();
      userRecord = inserted[0];
    } else {
      const current = existing[0];
      let nextStreak = current.streakDays;
      if (current.lastStudyDate && current.lastStudyDate !== today) {
        const last = new Date(current.lastStudyDate);
        const curr = new Date(today);
        const diffDays = Math.round(
          (curr.getTime() - last.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays === 1) {
          nextStreak = current.streakDays + 1;
        } else if (diffDays > 1) {
          nextStreak = 1;
        }
      }
      const updated = await db
        .update(users)
        .set({
          email: params.email,
          displayName: params.displayName || current.displayName,
          avatarUrl: params.avatarUrl || current.avatarUrl,
          streakDays: nextStreak,
          lastStudyDate: today,
        })
        .where(eq(users.id, current.id))
        .returning();
      userRecord = updated[0];
    }

    await db
      .insert(userSettings)
      .values({ userId: userRecord.id })
      .onConflictDoNothing({ target: userSettings.userId });

    await db
      .insert(subscriptions)
      .values({
        userId: userRecord.id,
        plan: isInitialAdmin ? 'institution' : 'free',
        monthlyCreditsLimit: isInitialAdmin ? 10000 : 100,
      })
      .onConflictDoNothing({ target: subscriptions.userId });

    return userRecord;
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user profile.', { cause: error });
  }
}
