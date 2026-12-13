import { useState } from 'react';
import { Check, Crown, UserCheck } from 'lucide-react';
import type { Candidate } from '../data/candidates';

interface CandidateCardProps {
  candidate: Candidate;
  imageSrc: string;
  votes: number;
  percentage: number;
  isLeader: boolean;
  hasVoted: boolean;
  isVotedCandidate: boolean;
  onSelectVote: (candidate: Candidate) => void;
}

export function CandidateCard({
  candidate,
  imageSrc,
  votes,
  percentage,
  isLeader,
  hasVoted,
  isVotedCandidate,
  onSelectVote,
}: CandidateCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <article
      className={`rounded-xl transition-transform duration-200 ${
        isLeader ? 'fc-gradient-border-leader' : 'fc-gradient-border'
      }`}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[11px] bg-[#0B1221]">
        {/* Portrait */}
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0F192E]">
          {!imgError ? (
            <img
              src={imageSrc}
              alt={`Retrato oficial de ${candidate.name} (${candidate.party})`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-top transition-transform duration-300 hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0F1E3D] via-[#0B1221] to-[#2B1509] p-6 text-center">
              <span className="font-display text-5xl font-extrabold tracking-tight text-white/90">
                {candidate.name.slice(0, 2)}
              </span>
              <span className="mt-2 text-xs text-slate-400">{candidate.name}</span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1221] via-[#0B1221]/35 to-transparent" />

          {/* Clean unboxed top-left/bottom metadata overlay */}
          <div className="absolute inset-x-0 bottom-0 p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-300">
              <span className="truncate">
                {candidate.order} <span aria-hidden="true">·</span> {candidate.party}
              </span>
              {isLeader && (
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#FF8A00]">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  Líder
                </span>
              )}
            </div>
            <h3 className="mt-1 font-display text-4xl font-extrabold tracking-tight text-white">
              {candidate.name}
            </h3>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col justify-between p-5 pt-3">
          <div>
            <blockquote className="text-sm leading-relaxed text-slate-200 italic">
              “{candidate.slogan}”
            </blockquote>

            <div className="my-4 h-px w-full bg-gradient-to-r from-[#1D6BFF]/40 via-slate-700/50 to-[#FF6B00]/40" />

            <p className="text-xs font-semibold tracking-wide text-slate-400">
              Propuestas principales
            </p>
            <ul className="mt-2.5 space-y-2">
              {candidate.proposals.map((proposal) => (
                <li
                  key={proposal}
                  className="flex items-start gap-2.5 text-sm leading-snug text-slate-300"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#FF7A1A]"
                    aria-hidden="true"
                  />
                  <span>{proposal}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 pt-2">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span>Escrutinio actual</span>
              <span className="font-mono font-semibold text-slate-200 tabular-nums">
                {votes} {votes === 1 ? 'voto' : 'votos'} · {percentage.toFixed(1)}%
              </span>
            </div>

            {isVotedCandidate ? (
              <button
                type="button"
                disabled
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#FF6B00]/60 bg-[#FF6B00]/15 px-4 py-2.5 text-sm font-semibold text-[#FF9B4D] whitespace-nowrap"
              >
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                Tu voto · {candidate.name}
              </button>
            ) : (
              <button
                type="button"
                disabled={hasVoted}
                onClick={() => onSelectVote(candidate)}
                className={`w-full min-h-[44px] rounded-lg px-4 py-2.5 text-sm font-bold text-white whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B00] ${
                  hasVoted
                    ? 'cursor-not-allowed border border-slate-800 bg-slate-900/70 text-slate-500'
                    : 'fc-btn-gradient cursor-pointer shadow-lg shadow-[#1D6BFF]/20'
                }`}
              >
                {hasVoted ? 'Votación cerrada en este navegador' : `Votar por ${candidate.name}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
