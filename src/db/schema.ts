import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  username: text('username').notNull(),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').notNull().default('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userCollections = pgTable('user_collections', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  packsOpened: integer('packs_opened').notNull().default(0),
  lastPackOpenedAt: timestamp('last_pack_opened_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userCollectionCards = pgTable(
  'user_collection_cards',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    cardId: text('card_id').notNull(),
    characterId: text('character_id').notNull(),
    rarityId: text('rarity_id').notNull(),
    count: integer('count').notNull().default(1),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_collection_cards_user_card_idx').on(table.userId, table.cardId)],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  collection: one(userCollections, {
    fields: [users.id],
    references: [userCollections.userId],
  }),
  cards: many(userCollectionCards),
}));

export const userCollectionsRelations = relations(userCollections, ({ one }) => ({
  user: one(users, {
    fields: [userCollections.userId],
    references: [users.id],
  }),
}));

export const userCollectionCardsRelations = relations(userCollectionCards, ({ one }) => ({
  user: one(users, {
    fields: [userCollectionCards.userId],
    references: [users.id],
  }),
}));
