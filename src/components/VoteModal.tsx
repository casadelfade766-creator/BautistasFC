import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, User, UserX, X } from 'lucide-react';
import type { Candidate } from '../data/candidates';

interface VoteModalProps {
  candidate: Candidate | null;
  imageSrc: string;
  onClose: () => void;
  onConfirmVote: (
    candidate: Candidate,
    mode: 'anonymous' | 'nickname',
    nickname: string
  ) => void;
}

export function VoteModal({
  candidate,
  imageSrc,
  onClose,
  onConfirmVote,
}: VoteModalProps) {
  const [mode, setMode] = useState<'anonymous' | 'nickname'>('anonymous');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!candidate) return;
    setMode('anonymous');
    setNickname('');
    setError('');
  }, [candidate]);

  useEffect(() => {
    if (!candidate) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [candidate, onClose]);

  useEffect(() => {
    if (mode === 'nickname' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [mode]);

  if (!candidate) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickname.trim();
    if (mode === 'nickname' && cleaned.length < 2) {
      setError('Introduce tu apodo o gamertag (mínimo 2 caracteres).');
      inputRef.current?.focus();
      return;
    }
    onConfirmVote(candidate, mode, cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070E]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vote-modal-title"
      onClick={onClose}
    >
      <div
        className="fc-gradient-border w-full max-w-md rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <form
          onSubmit={handleSubmit}
          className="rounded-[15px] bg-[#0B1221] p-6 text-slate-100"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={imageSrc}
                alt={candidate.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-lg object-cover object-top ring-1 ring-white/15"
              />
              <div>
                <p className="text-xs font-medium text-slate-400">
                  Confirmar papeleta · {candidate.party}
                </p>
                <h2
                  id="vote-modal-title"
                  className="font-display text-3xl font-extrabold tracking-tight text-white"
                >
                  Votar por {candidate.name}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-[#FF6B00]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="mt-4 text-sm text-slate-300">
            Elige cómo aparecerá tu voto en el historial público en directo del club:
          </p>

          <div className="mt-4 space-y-3" role="radiogroup" aria-label="Modalidad de voto">
            <label
              className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-3.5 transition-colors ${
                mode === 'anonymous'
                  ? 'border-[#1D6BFF] bg-[#1D6BFF]/10'
                  : 'border-slate-800 bg-[#0F192E]/70 hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name="voteMode"
                value="anonymous"
                checked={mode === 'anonymous'}
                onChange={() => {
                  setMode('anonymous');
                  setError('');
                }}
                className="mt-1 h-4 w-4 accent-[#1D6BFF]"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <UserX className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
                  <span>Votar en anónimo</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Se registrará como “🕵️ Voto Anónimo para {candidate.name}”.
                </p>
              </div>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-3.5 transition-colors ${
                mode === 'nickname'
                  ? 'border-[#FF6B00] bg-[#FF6B00]/10'
                  : 'border-slate-800 bg-[#0F192E]/70 hover:border-slate-700'
              }`}
            >
              <input
                type="radio"
                name="voteMode"
                value="nickname"
                checked={mode === 'nickname'}
                onChange={() => {
                  setMode('nickname');
                  setError('');
                }}
                className="mt-1 h-4 w-4 accent-[#FF6B00]"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <User className="h-4 w-4 text-[#FF8A00]" aria-hidden="true" />
                  <span>Votar con mi apodo</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Muestra tu nick o gamertag junto a tu elección en el marcador en vivo.
                </p>
              </div>
            </label>
          </div>

          {mode === 'nickname' && (
            <div className="mt-4">
              <label
                htmlFor="voter-nickname"
                className="block text-xs font-semibold text-slate-300"
              >
                Tu apodo / gamertag <span className="text-[#FF8A00]">*</span>
              </label>
              <input
                ref={inputRef}
                id="voter-nickname"
                type="text"
                maxLength={28}
                required
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Ej: JuanitoFIFA"
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FF6B00] focus:outline-none"
              />
              {error && (
                <p className="mt-1.5 text-xs font-medium text-[#FF7A45]" role="alert">
                  {error}
                </p>
              )}
            </div>
          )}

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#3B82F6]" aria-hidden="true" />
            <span>Un voto por navegador para garantizar la limpieza de la urna.</span>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="fc-btn-gradient min-h-[42px] cursor-pointer rounded-lg px-5 py-2 text-sm font-bold text-white shadow-lg shadow-[#FF6B00]/20 whitespace-nowrap"
            >
              Confirmar voto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
