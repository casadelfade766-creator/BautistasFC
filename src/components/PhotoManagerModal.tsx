import React, { useEffect } from 'react';
import { RotateCcw, Upload, X } from 'lucide-react';
import type { Candidate, CustomPhotos } from '../data/candidates';

interface PhotoManagerModalProps {
  isOpen: boolean;
  candidates: Candidate[];
  photos: Record<Candidate['id'], string>;
  customPhotos: CustomPhotos;
  onClose: () => void;
  onUpdatePhoto: (candidateId: Candidate['id'], dataUrl: string) => void;
  onResetPhotos: () => void;
}

export function PhotoManagerModal({
  isOpen,
  candidates,
  photos,
  customPhotos,
  onClose,
  onUpdatePhoto,
  onResetPhotos,
}: PhotoManagerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = (
    candidateId: Candidate['id'],
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdatePhoto(candidateId, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const hasAnyCustom = Object.keys(customPhotos).length > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#04070E]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-modal-title"
      onClick={onClose}
    >
      <div
        className="fc-gradient-border w-full max-w-xl rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-[15px] bg-[#0B1221] p-6 text-slate-100">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="photo-modal-title"
                className="font-display text-3xl font-extrabold tracking-tight text-white"
              >
                Personalizar fotos de candidatos
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Carga tus propias imágenes desde tu dispositivo en orden (se guardan localmente en este navegador).
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {candidates.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-[#0F192E]/60 p-3"
              >
                <img
                  src={photos[c.id]}
                  alt={c.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-12 shrink-0 rounded-lg object-cover object-top"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-bold text-white">
                    {c.order}. {c.name}
                  </p>
                  <label className="mt-1 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Elegir imagen</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => handleFileChange(c.id, e)}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            {hasAnyCustom ? (
              <button
                type="button"
                onClick={onResetPhotos}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restaurar imágenes originales
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                Usando retratos oficiales generados para el club.
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="fc-btn-gradient min-h-[40px] cursor-pointer rounded-lg px-5 py-2 text-sm font-bold text-white"
            >
              Listo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
