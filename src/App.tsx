import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, ImagePlus, RotateCcw, Trophy } from 'lucide-react';
import { CandidateCard } from './components/CandidateCard';
import { LiveResults } from './components/LiveResults';
import { PhotoManagerModal } from './components/PhotoManagerModal';
import { VoteModal } from './components/VoteModal';
import {
  CANDIDATES,
  CLUB_CREST_IMAGE,
  INITIAL_VOTE_COUNTS,
  type Candidate,
  type CustomPhotos,
  type VoteCounts,
  type VoteRecord,
} from './data/candidates';
import { downloadSingleFileHtml } from './utils/singleFileExport';

const STORAGE_KEYS = {
  votes: 'bautistas_fc_votes',
  history: 'bautistas_fc_history',
  votedCandidate: 'bautistas_fc_voted_candidate',
  customPhotos: 'bautistas_fc_custom_photos',
} as const;

function readInitialVotes(): VoteCounts {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.votes);
    if (!raw) return { ...INITIAL_VOTE_COUNTS };
    const parsed = JSON.parse(raw) as Partial<VoteCounts>;
    return {
      marmota: Number(parsed.marmota) || 0,
      canelones: Number(parsed.canelones) || 0,
      emperador: Number(parsed.emperador) || 0,
      calvo: Number(parsed.calvo) || 0,
    };
  } catch {
    return { ...INITIAL_VOTE_COUNTS };
  }
}

function readInitialHistory(): VoteRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readInitialVotedCandidate(): Candidate['id'] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.votedCandidate);
    if (
      raw === 'marmota' ||
      raw === 'canelones' ||
      raw === 'emperador' ||
      raw === 'calvo'
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

function readInitialCustomPhotos(): CustomPhotos {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customPhotos);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CustomPhotos;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [votes, setVotes] = useState<VoteCounts>(readInitialVotes);
  const [history, setHistory] = useState<VoteRecord[]>(readInitialHistory);
  const [votedCandidateId, setVotedCandidateId] = useState<Candidate['id'] | null>(
    readInitialVotedCandidate
  );
  const [customPhotos, setCustomPhotos] = useState<CustomPhotos>(
    readInitialCustomPhotos
  );

  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.votes, JSON.stringify(votes));
    } catch {
      // Ignore storage quota errors
    }
  }, [votes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      if (votedCandidateId) {
        localStorage.setItem(STORAGE_KEYS.votedCandidate, votedCandidateId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.votedCandidate);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [votedCandidateId]);

  useEffect(() => {
    try {
      if (Object.keys(customPhotos).length > 0) {
        localStorage.setItem(STORAGE_KEYS.customPhotos, JSON.stringify(customPhotos));
      } else {
        localStorage.removeItem(STORAGE_KEYS.customPhotos);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [customPhotos]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const resolvedPhotos = useMemo(() => {
    return {
      marmota: customPhotos.marmota || CANDIDATES[0].defaultImage,
      canelones: customPhotos.canelones || CANDIDATES[1].defaultImage,
      emperador: customPhotos.emperador || CANDIDATES[2].defaultImage,
      calvo: customPhotos.calvo || CANDIDATES[3].defaultImage,
    };
  }, [customPhotos]);

  const totalVotes = useMemo(
    () => Object.values(votes).reduce((sum, count) => sum + count, 0),
    [votes]
  );

  const leaderIds = useMemo(() => {
    if (totalVotes === 0) return [];
    const maxVotes = Math.max(...Object.values(votes));
    return CANDIDATES.filter((c) => votes[c.id] === maxVotes).map((c) => c.id);
  }, [votes, totalVotes]);

  const hasVoted = votedCandidateId !== null;

  const handleConfirmVote = (
    candidate: Candidate,
    mode: 'anonymous' | 'nickname',
    nickname: string
  ) => {
    if (hasVoted) return;

    const now = new Date().toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const record: VoteRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      candidateId: candidate.id,
      candidateName: candidate.name,
      voterName: mode === 'nickname' ? nickname : null,
      isAnonymous: mode === 'anonymous',
      timestamp: now,
    };

    setVotes((prev) => ({
      ...prev,
      [candidate.id]: prev[candidate.id] + 1,
    }));
    setHistory((prev) => [record, ...prev]);
    setVotedCandidateId(candidate.id);
    setSelectedCandidate(null);
    setFeedbackMessage(
      mode === 'anonymous'
        ? `Voto anónimo registrado para ${candidate.name}.`
        : `${nickname}, tu voto para ${candidate.name} ha quedado registrado.`
    );
  };

  const handleResetSurvey = () => {
    setVotes({ ...INITIAL_VOTE_COUNTS });
    setHistory([]);
    setVotedCandidateId(null);
    setSelectedCandidate(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.votes);
      localStorage.removeItem(STORAGE_KEYS.history);
      localStorage.removeItem(STORAGE_KEYS.votedCandidate);
    } catch {
      // Ignore storage errors
    }
    setFeedbackMessage('Encuesta reiniciada. Ya puedes volver a probar la votación.');
  };

  const handleUpdatePhoto = (candidateId: Candidate['id'], dataUrl: string) => {
    setCustomPhotos((prev) => ({ ...prev, [candidateId]: dataUrl }));
  };

  const handleResetPhotos = () => {
    setCustomPhotos({});
  };

  const votedCandidateName = votedCandidateId
    ? CANDIDATES.find((c) => c.id === votedCandidateId)?.name
    : null;

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-800/80 bg-[#070B14]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#inicio"
            className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <img
              src={CLUB_CREST_IMAGE}
              alt="Escudo Bautistas FC"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-md object-cover ring-1 ring-white/15"
            />
            <span>BAUTISTAS FC</span>
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#candidatos"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Candidatos
            </a>
            <a
              href="#resultados"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Resultados
            </a>
            <a
              href="#historial"
              className="transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              Historial
            </a>
          </nav>

          <a
            href={hasVoted ? '#resultados' : '#candidatos'}
            className="fc-btn-gradient inline-flex min-h-[40px] items-center justify-center rounded-lg px-4 py-2 text-xs font-bold text-white whitespace-nowrap shrink-0 sm:text-sm"
          >
            {hasVoted ? 'Ver resultados' : 'Ir a votar'}
          </a>
        </div>
      </header>

      {/* Hero Header */}
      <section
        id="inicio"
        className="fc-hero-bg border-b border-slate-800/80"
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <div className="fc-gradient-border hidden shrink-0 rounded-2xl sm:block">
                <img
                  src={CLUB_CREST_IMAGE}
                  alt="Escudo oficial de BAUTISTAS FC"
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 rounded-[15px] object-cover"
                />
              </div>

              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wide text-[#FF8A00]">
                  EA Sports FC · Elecciones Históricas del Club
                </p>
                <h1
                  className="mt-1.5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
                  style={{ textWrap: 'balance' }}
                >
                  Elige el rumbo de BAUTISTAS FC
                </h1>
                <p className="mt-3 text-base leading-relaxed text-slate-300">
                  Cuatro candidaturas oficiales compiten por liderar el vestuario en el modo clubes y hacia FC27. Tu voto actualiza el escrutinio al instante.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                    <Trophy className="h-3.5 w-3.5 text-[#FF8A00]" aria-hidden="true" />
                    4 candidatos oficiales
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {totalVotes} {totalVotes === 1 ? 'voto registrado' : 'votos registrados'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {hasVoted
                      ? `Voto emitido por ${votedCandidateName}`
                      : 'Urna abierta en este navegador'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {feedbackMessage && (
            <div
              role="status"
              className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#1D6BFF]/40 bg-[#1D6BFF]/10 px-4 py-3 text-sm font-medium text-slate-100"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#60A5FA]" aria-hidden="true" />
              <span>{feedbackMessage}</span>
            </div>
          )}
        </div>
      </section>

      {/* Candidates Section */}
      <main>
        <section
          id="candidatos"
          aria-labelledby="candidatos-heading"
          className="mx-auto max-w-6xl px-4 pt-12 pb-4 sm:px-6 lg:px-8"
        >
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#60A5FA]">
                Papeleta oficial
              </p>
              <h2
                id="candidatos-heading"
                className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
              >
                Candidatos a la presidencia
              </h2>
            </div>
            <p className="text-sm text-slate-400">
              {hasVoted
                ? 'Ya has participado desde este navegador.'
                : 'Pulsa en tu candidato favorito para votar en anónimo o con tu apodo.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
            {CANDIDATES.map((candidate) => {
              const count = votes[candidate.id];
              const pct = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
              const isLeader = totalVotes > 0 && leaderIds.includes(candidate.id);
              return (
                <CandidateCard
                  key={candidate.id}
                  candidate={candidate}
                  imageSrc={resolvedPhotos[candidate.id]}
                  votes={count}
                  percentage={pct}
                  isLeader={isLeader}
                  hasVoted={hasVoted}
                  isVotedCandidate={votedCandidateId === candidate.id}
                  onSelectVote={setSelectedCandidate}
                />
              );
            })}
          </div>
        </section>

        {/* Always-Visible Live Results & Vote History */}
        <LiveResults
          candidates={CANDIDATES}
          votes={votes}
          history={history}
          photos={resolvedPhotos}
          totalVotes={totalVotes}
          leaderIds={leaderIds}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070B14] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>BAUTISTAS FC · Portal oficial de elecciones del club</p>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setIsPhotoModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-slate-400 transition-colors hover:text-white"
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cambiar fotos</span>
            </button>

            <button
              type="button"
              onClick={() => void downloadSingleFileHtml(resolvedPhotos)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-slate-400 transition-colors hover:text-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Descargar HTML único</span>
            </button>

            <button
              type="button"
              onClick={handleResetSurvey}
              className="inline-flex cursor-pointer items-center gap-1.5 text-slate-400 transition-colors hover:text-[#FF8A00]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reiniciar encuesta</span>
            </button>
          </div>
        </div>
      </footer>

      <VoteModal
        candidate={selectedCandidate}
        imageSrc={
          selectedCandidate
            ? resolvedPhotos[selectedCandidate.id]
            : CANDIDATES[0].defaultImage
        }
        onClose={() => setSelectedCandidate(null)}
        onConfirmVote={handleConfirmVote}
      />

      <PhotoManagerModal
        isOpen={isPhotoModalOpen}
        candidates={CANDIDATES}
        photos={resolvedPhotos}
        customPhotos={customPhotos}
        onClose={() => setIsPhotoModalOpen(false)}
        onUpdatePhoto={handleUpdatePhoto}
        onResetPhotos={handleResetPhotos}
      />
    </div>
  );
}
