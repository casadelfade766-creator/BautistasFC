import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { userCollectionCards, userCollections, users } from './schema.ts';
import {
  PACK_COOLDOWN_MS,
  PACK_SIZE,
  getValidServerCard,
  rollPackCardsServer,
  type ServerCardSpec,
} from '../lib/packs-catalog.ts';

export class AuthConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConflictError';
  }
}

export interface CollectionStateDto {
  user: {
    uid: string;
    email: string;
    username: string;
    provider: string;
  };
  cards: Record<string, number>;
  packsOpened: number;
  lastPackOpenedAt: number | null;
  serverNow: number;
}

export interface PulledCardDto {
  cardId: string;
  characterId: string;
  rarityId: string;
  countAfterPull: number;
  isNew: boolean;
}

export type PackMutationResult =
  | {
      cooldownLocked: true;
      lastPackOpenedAt: number;
      remainingMs: number;
      serverNow: number;
    }
  | {
      cooldownLocked: false;
      pulledCards: PulledCardDto[];
      collection: CollectionStateDto;
    };

function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { code?: unknown; cause?: unknown };
  if (errObj.code === '23505') return true;
  if (errObj.cause && typeof errObj.cause === 'object') {
    return (errObj.cause as { code?: unknown }).code === '23505';
  }
  return false;
}

export async function registerPasswordUser(params: {
  uid: string;
  email: string;
  username: string;
  passwordHash: string;
}) {
  try {
    return await db.transaction(async (tx) => {
      const existingEmail = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, params.email))
        .limit(1);

      if (existingEmail.length > 0) {
        throw new AuthConflictError('Este correo electrónico ya está registrado.');
      }

      const [created] = await tx
        .insert(users)
        .values({
          uid: params.uid,
          email: params.email,
          username: params.username,
          passwordHash: params.passwordHash,
          authProvider: 'password',
        })
        .returning();

      await tx
        .insert(userCollections)
        .values({
          userId: created.id,
          packsOpened: 0,
          lastPackOpenedAt: null,
        })
        .onConflictDoNothing();

      return created;
    });
  } catch (error) {
    if (error instanceof AuthConflictError) throw error;
    if (isPgUniqueViolation(error)) {
      throw new AuthConflictError('Este correo electrónico ya está registrado.');
    }
    console.error('Database error in registerPasswordUser:', error);
    throw new Error('No se pudo completar el registro. Inténtalo de nuevo.', { cause: error });
  }
}

export async function findUserByEmail(email: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database error in findUserByEmail:', error);
    throw new Error('Error al consultar la cuenta.', { cause: error });
  }
}

export async function upsertGoogleUser(params: {
  uid: string;
  email: string;
  username: string;
}) {
  try {
    return await db.transaction(async (tx) => {
      const byUid = await tx
        .select()
        .from(users)
        .where(eq(users.uid, params.uid))
        .limit(1);

      if (byUid[0]) {
        const [updated] = await tx
          .update(users)
          .set({
            email: params.email || byUid[0].email,
            username: params.username || byUid[0].username,
            updatedAt: new Date(),
          })
          .where(eq(users.id, byUid[0].id))
          .returning();

        await tx
          .insert(userCollections)
          .values({ userId: updated.id, packsOpened: 0, lastPackOpenedAt: null })
          .onConflictDoNothing();
        return updated;
      }

      if (params.email) {
        const byEmail = await tx
          .select()
          .from(users)
          .where(eq(users.email, params.email))
          .limit(1);

        if (byEmail[0] && byEmail[0].authProvider === 'password') {
          throw new AuthConflictError(
            'Ya existe una cuenta registrada con este correo. Inicia sesión con tu contraseña.',
          );
        }
      }

      const [created] = await tx
        .insert(users)
        .values({
          uid: params.uid,
          email: params.email,
          username: params.username,
          passwordHash: null,
          authProvider: 'google',
        })
        .returning();

      await tx
        .insert(userCollections)
        .values({ userId: created.id, packsOpened: 0, lastPackOpenedAt: null })
        .onConflictDoNothing();

      return created;
    });
  } catch (error) {
    if (error instanceof AuthConflictError) throw error;
    console.error('Database error in upsertGoogleUser:', error);
    throw new Error('No se pudo sincronizar la cuenta.', { cause: error });
  }
}

export async function getCollectionStateByUid(uid: string): Promise<CollectionStateDto | null> {
  try {
    const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const user = userRows[0];
    if (!user) return null;

    await db
      .insert(userCollections)
      .values({ userId: user.id, packsOpened: 0, lastPackOpenedAt: null })
      .onConflictDoNothing();

    const colRows = await db
      .select()
      .from(userCollections)
      .where(eq(userCollections.userId, user.id))
      .limit(1);

    const cardRows = await db
      .select({
        cardId: userCollectionCards.cardId,
        count: userCollectionCards.count,
      })
      .from(userCollectionCards)
      .where(eq(userCollectionCards.userId, user.id));

    const cards: Record<string, number> = {};
    for (const row of cardRows) {
      if (row.count > 0) {
        cards[row.cardId] = row.count;
      }
    }

    const colRow = colRows[0];
    return {
      user: {
        uid: user.uid,
        email: user.email,
        username: user.username,
        provider: user.authProvider,
      },
      cards,
      packsOpened: colRow?.packsOpened ?? 0,
      lastPackOpenedAt: colRow?.lastPackOpenedAt ? colRow.lastPackOpenedAt.getTime() : null,
      serverNow: Date.now(),
    };
  } catch (error) {
    console.error('Database error in getCollectionStateByUid:', error);
    throw new Error('Error al cargar tu álbum oficial.', { cause: error });
  }
}

async function applyPackCardsInTransaction(
  uid: string,
  specsToApply: ServerCardSpec[],
): Promise<PackMutationResult> {
  return await db.transaction(async (tx) => {
    const userRows = await tx.select().from(users).where(eq(users.uid, uid)).limit(1);
    const user = userRows[0];
    if (!user) {
      throw new Error('Cuenta de usuario no encontrada.');
    }

    await tx
      .insert(userCollections)
      .values({ userId: user.id, packsOpened: 0, lastPackOpenedAt: null })
      .onConflictDoNothing();

    const lockedColRows = await tx
      .select()
      .from(userCollections)
      .where(eq(userCollections.userId, user.id))
      .for('update');

    const colRow = lockedColRows[0];
    const nowMs = Date.now();
    if (colRow?.lastPackOpenedAt) {
      const elapsed = nowMs - colRow.lastPackOpenedAt.getTime();
      if (elapsed < PACK_COOLDOWN_MS) {
        return {
          cooldownLocked: true,
          lastPackOpenedAt: colRow.lastPackOpenedAt.getTime(),
          remainingMs: PACK_COOLDOWN_MS - elapsed,
          serverNow: nowMs,
        };
      }
    }

    const existingRows = await tx
      .select({
        cardId: userCollectionCards.cardId,
        count: userCollectionCards.count,
      })
      .from(userCollectionCards)
      .where(eq(userCollectionCards.userId, user.id));

    const runningCounts: Record<string, number> = {};
    for (const r of existingRows) {
      if (r.count > 0) runningCounts[r.cardId] = r.count;
    }

    const nowDate = new Date(nowMs);
    const pulledCards: PulledCardDto[] = [];
    const increments = new Map<string, { spec: ServerCardSpec; qty: number }>();

    for (const spec of specsToApply) {
      const prev = runningCounts[spec.cardId] ?? 0;
      const next = prev + 1;
      runningCounts[spec.cardId] = next;
      pulledCards.push({
        cardId: spec.cardId,
        characterId: spec.characterId,
        rarityId: spec.rarityId,
        countAfterPull: next,
        isNew: next === 1,
      });

      const curr = increments.get(spec.cardId);
      if (curr) curr.qty += 1;
      else increments.set(spec.cardId, { spec, qty: 1 });
    }

    for (const { spec, qty } of increments.values()) {
      await tx
        .insert(userCollectionCards)
        .values({
          userId: user.id,
          cardId: spec.cardId,
          characterId: spec.characterId,
          rarityId: spec.rarityId,
          count: qty,
          updatedAt: nowDate,
        })
        .onConflictDoUpdate({
          target: [userCollectionCards.userId, userCollectionCards.cardId],
          set: {
            count: sql`${userCollectionCards.count} + ${qty}`,
            updatedAt: nowDate,
          },
        });
    }

    const [updatedCol] = await tx
      .update(userCollections)
      .set({
        packsOpened: sql`${userCollections.packsOpened} + 1`,
        lastPackOpenedAt: nowDate,
        updatedAt: nowDate,
      })
      .where(eq(userCollections.userId, user.id))
      .returning();

    return {
      cooldownLocked: false,
      pulledCards,
      collection: {
        user: {
          uid: user.uid,
          email: user.email,
          username: user.username,
          provider: user.authProvider,
        },
        cards: runningCounts,
        packsOpened: updatedCol.packsOpened,
        lastPackOpenedAt: updatedCol.lastPackOpenedAt
          ? updatedCol.lastPackOpenedAt.getTime()
          : nowMs,
        serverNow: nowMs,
      },
    };
  });
}

export async function openPackForUid(uid: string): Promise<PackMutationResult> {
  try {
    const specs = rollPackCardsServer();
    return await applyPackCardsInTransaction(uid, specs);
  } catch (error) {
    console.error('Database error in openPackForUid:', error);
    throw new Error('No se pudo abrir y registrar el sobre en la nube.', { cause: error });
  }
}

export async function claimGuestPackForUid(
  uid: string,
  cardIds: string[],
): Promise<PackMutationResult> {
  if (!Array.isArray(cardIds) || cardIds.length !== PACK_SIZE) {
    throw new Error('El sobre pendiente debe contener exactamente 5 cartas válidas.');
  }

  const specs: ServerCardSpec[] = [];
  for (const id of cardIds) {
    if (typeof id !== 'string') {
      throw new Error('Identificador de carta inválido.');
    }
    const spec = getValidServerCard(id);
    if (!spec) {
      throw new Error('Carta desconocida en el sobre.');
    }
    specs.push(spec);
  }

  try {
    return await applyPackCardsInTransaction(uid, specs);
  } catch (error) {
    console.error('Database error in claimGuestPackForUid:', error);
    throw new Error('No se pudieron guardar las 5 cartas en tu cuenta.', { cause: error });
  }
}
