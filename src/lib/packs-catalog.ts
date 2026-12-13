import crypto from 'node:crypto';

export const PACK_SIZE = 5;
export const PACK_COOLDOWN_MS = 5 * 60 * 60 * 1000;

export const CHARACTER_IDS = [
  'canelones',
  'marmota',
  'dorayaki',
  'calvo',
  'emperador',
  'david',
] as const;

export type CharacterId = (typeof CHARACTER_IDS)[number];

export interface RarityWeight {
  id:
    | 'comun'
    | 'normal'
    | 'epico'
    | 'legendario'
    | 'exotico'
    | 'leyenda'
    | 'lider';
  probability: number;
}

export const RARITY_WEIGHTS: readonly RarityWeight[] = [
  { id: 'comun', probability: 40 },
  { id: 'normal', probability: 27 },
  { id: 'epico', probability: 16 },
  { id: 'legendario', probability: 9 },
  { id: 'exotico', probability: 4.5 },
  { id: 'leyenda', probability: 2.5 },
  { id: 'lider', probability: 1 },
] as const;

export interface ServerCardSpec {
  cardId: string;
  characterId: CharacterId;
  rarityId: RarityWeight['id'];
}

const VALID_CARDS_MAP = new Map<string, ServerCardSpec>();
for (const characterId of CHARACTER_IDS) {
  for (const rarity of RARITY_WEIGHTS) {
    const cardId = `${characterId}_${rarity.id}`;
    VALID_CARDS_MAP.set(cardId, {
      cardId,
      characterId,
      rarityId: rarity.id,
    });
  }
}

export function getValidServerCard(cardId: string): ServerCardSpec | null {
  return VALID_CARDS_MAP.get(cardId) ?? null;
}

function rollWeightedRarity(): RarityWeight['id'] {
  const total = RARITY_WEIGHTS.reduce((sum, r) => sum + r.probability, 0);
  const roll = (crypto.randomInt(0, 1_000_000) / 1_000_000) * total;
  let acc = 0;
  for (const r of RARITY_WEIGHTS) {
    acc += r.probability;
    if (roll <= acc) return r.id;
  }
  return 'comun';
}

export function rollPackCardsServer(): ServerCardSpec[] {
  const pulled: ServerCardSpec[] = [];
  for (let i = 0; i < PACK_SIZE; i += 1) {
    const rarityId = rollWeightedRarity();
    const characterId = CHARACTER_IDS[crypto.randomInt(0, CHARACTER_IDS.length)];
    pulled.push({
      cardId: `${characterId}_${rarityId}`,
      characterId,
      rarityId,
    });
  }
  return pulled;
}
