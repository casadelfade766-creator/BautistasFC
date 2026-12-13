export interface Candidate {
  id: 'marmota' | 'canelones' | 'emperador' | 'calvo';
  order: string;
  name: string;
  party: string;
  slogan: string;
  proposals: string[];
  defaultImage: string;
}

export const CLUB_CREST_IMAGE = '/src/assets/images/bautistas_fc_crest_1796905559251.jpg';

export const CANDIDATES: Candidate[] = [
  {
    id: 'marmota',
    order: '01',
    name: 'MARMOTA',
    party: 'ERC (Erecciones Realmente Constantes)',
    slogan: 'Por el club, por el modo clubes, por la gloria. Un club, un dictador.',
    proposals: [
      'Ascender en el modo clubes',
      'Dominar el campo',
      'Hacer historia en FC27',
    ],
    defaultImage: '/src/assets/images/candidate_marmota_1796905558963.jpg',
  },
  {
    id: 'canelones',
    order: '02',
    name: 'CANELONES',
    party: 'Partido RESTAR',
    slogan: 'Si quesito que si, buenas tardes para todos. Porque el FIFA nos hace mejores.',
    proposals: [
      'Más torneos FIFA',
      'Apoyo a Bautistas FC',
      'Mejor conexión y servidores',
    ],
    defaultImage: '/src/assets/images/candidate_canelones_1796905558337.jpg',
  },
  {
    id: 'emperador',
    order: '03',
    name: 'EMPERADOR',
    party: 'Partido BOX',
    slogan: 'El fútbol nos une. Fuerza y unión.',
    proposals: [
      'Más torneos FIFA',
      'Apoyo a Bautistas FC',
      'Mejor conexión y servidores',
    ],
    defaultImage: '/src/assets/images/candidate_emperador_1796905559709.jpg',
  },
  {
    id: 'calvo',
    order: '04',
    name: 'CALVO',
    party: 'No Podemos',
    slogan: 'Menos políticos hablando y más pases de gol. De la política real a la victoria virtual.',
    proposals: [
      'Sin lag en las ideas',
      'Jugar en equipo sin toxicidad',
      'Ganar en Élite',
    ],
    defaultImage: '/src/assets/images/candidate_calvo_1796905559279.jpg',
  },
];

export interface VoteRecord {
  id: string;
  candidateId: Candidate['id'];
  candidateName: string;
  voterName: string | null;
  isAnonymous: boolean;
  timestamp: string;
}

export type VoteCounts = Record<Candidate['id'], number>;

export type CustomPhotos = Partial<Record<Candidate['id'], string>>;

export const INITIAL_VOTE_COUNTS: VoteCounts = {
  marmota: 0,
  canelones: 0,
  emperador: 0,
  calvo: 0,
};
