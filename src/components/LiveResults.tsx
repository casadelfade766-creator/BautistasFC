import { BarChart3, Crown, History } from 'lucide-react';
import type { Candidate, VoteCounts, VoteRecord } from '../data/candidates';

interface LiveResultsProps {
  candidates: Candidate[];
  votes: VoteCounts;
  history: VoteRecord[];
  photos: Record<Candidate['id'], string>;
  totalVotes: number;
  leaderIds: Candidate['id'][];
}

export function LiveResults({
  candidates,
  votes,
  history,
  photos,
  totalVotes,
  leaderIds,
}: LiveResultsProps) {
  const sortedCandidates = [...candidates].sort((a, b) => votes[b.id] - votes[a.id]);
  const hasSingleLeader = leaderIds.length === 1 && totalVotes > 0;
  const isTied = leaderIds.length > 1 && totalVotes > 0;

  return (
    <section
      id="resultados"
      aria-labelledby="resultados-heading"
      className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#FF8A00]">
            Escrutinio oficial en directo
          </p>
          <h2
            id="resultados-heading"
            className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
          >
            Resultados e historial en tiempo real
          </h2>
        </div>

        <div className="flex items-center gap-3 text-sm text-slate-300">
          <span className="font-mono font-bold text-white tabular-nums">
            {totalVotes} {totalVotes === 1 ? 'voto emitido' : 'votos emitidos'}
          </span>
          {hasSingleLeader && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-medium text-[#FF8A00]">
                Líder: {candidates.find((c) => c.id === leaderIds[0])?.name}
              </span>
            </>
          )}
          {isTied && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-medium text-[#60A5FA]">Empate en cabeza</span>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Progress Bars Panel */}
        <div className="fc-gradient-border rounded-xl lg:col-span-7">
          <div className="h-full rounded-[11px] bg-[#0B1221] p-6">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
                <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                  Porcentaje por candidatura
                </h3>
              </div>
              <span className="text-xs text-slate-400">Actualización instantánea</span>
            </div>

            <div className="space-y-5">
              {sortedCandidates.map((candidate) => {
                const count = votes[candidate.id];
                const pct = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
                const isCandidateLeader = totalVotes > 0 && leaderIds.includes(candidate.id);

                return (
                  <div
                    key={candidate.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      isCandidateLeader
                        ? 'border-[#FF6B00]/55 bg-gradient-to-r from-[#1D6BFF]/10 to-[#FF6B00]/10'
                        : 'border-slate-800/90 bg-[#0F192E]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={photos[candidate.id]}
                          alt={candidate.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 shrink-0 rounded-lg object-cover object-top ring-1 ring-white/10"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
                              {candidate.name}
                            </span>
                            {isCandidateLeader && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF8A00]">
                                <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                                {isTied ? 'Colíder' : 'Líder actual'}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-400">
                            {candidate.party}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div className="font-mono text-lg font-bold text-white tabular-nums">
                          {pct.toFixed(1)}%
                        </div>
                        <div className="font-mono text-xs text-slate-400 tabular-nums">
                          {count} {count === 1 ? 'voto' : 'votos'}
                        </div>
                      </div>
                    </div>

                    {/* GPU-composited progress bar */}
                    <div
                      className="mt-3 h-3 w-full overflow-hidden rounded-full bg-[#070B14] ring-1 ring-white/5"
                      role="progressbar"
                      aria-valuenow={Math.round(pct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Votos para ${candidate.name}`}
                    >
                      <div
                        className="fc-progress-bar h-full w-full origin-left rounded-full"
                        style={{
                          transform: `scaleX(${Math.max(pct / 100, count > 0 ? 0.02 : 0)})`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Vote History Panel */}
        <div
          id="historial"
          className="fc-gradient-border rounded-xl lg:col-span-5"
        >
          <div className="flex h-full flex-col rounded-[11px] bg-[#0B1221] p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-[#FF8A00]" aria-hidden="true" />
                <h3 className="font-display text-2xl font-bold tracking-tight text-white">
                  Historial de votos en directo
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {history.length}
              </span>
            </div>

            {history.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-[#070B14]/60 p-8 text-center">
                <p className="text-sm font-medium text-slate-300">
                  La urna está abierta y esperando el primer voto.
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  Cada voto emitido aparecerá aquí al instante con el apodo del jugador o en modo anónimo.
                </p>
              </div>
            ) : (
              <ul
                aria-live="polite"
                className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1"
              >
                {history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-[#0F192E]/60 px-3.5 py-3 text-sm"
                  >
                    <p className="min-w-0 text-slate-200">
                      {entry.isAnonymous ? (
                        <>
                          <span aria-hidden="true">🕵️ </span>
                          <span className="font-medium text-slate-300">Voto Anónimo</span>
                          {' para '}
                          <span className="font-bold text-white">{entry.candidateName}</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">🔥 </span>
                          <span className="font-bold text-[#FF9B4D]">{entry.voterName}</span>
                          {' ha votado por '}
                          <span className="font-bold text-white">{entry.candidateName}</span>
                        </>
                      )}
                    </p>
                    <time className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                      {entry.timestamp}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
