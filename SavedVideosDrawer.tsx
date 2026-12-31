import React from 'react';
import { Download, Film, Trash2, X } from 'lucide-react';
import type { SavedVideoRecord } from '../utils/localVideoStorage';
import { formatTimecode } from '../utils/timeline';
import type { UiStrings } from '../utils/i18n';

interface SavedVideosDrawerProps {
  isOpen: boolean;
  savedVideos: SavedVideoRecord[];
  onDelete: (id: string) => void;
  onClose: () => void;
  ui: UiStrings;
}

export const SavedVideosDrawer: React.FC<SavedVideosDrawerProps> = ({
  isOpen,
  savedVideos,
  onDelete,
  onClose,
  ui,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-videos-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-s border-[#1D3028] bg-[#0F1B16] p-6 text-start shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1D3028] pb-4">
          <div className="flex items-center gap-2">
            <Film className="h-5 w-5 text-[#E7C873]" aria-hidden="true" />
            <h2 id="saved-videos-title" className="text-base font-bold text-[#F4F1EA]">
              {ui.savedDrawerTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ui.closeBtn}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#9BA8A1] hover:bg-[#13221C] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto py-4">
          {savedVideos.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center space-y-2 text-center text-[#9BA8A1]">
              <Film className="h-10 w-10 text-[#2E483D]" aria-hidden="true" />
              <p className="text-sm font-medium">{ui.noSavedVideos}</p>
              <p className="text-xs text-[#7C8B83]">{ui.noSavedVideosHint}</p>
            </div>
          ) : (
            savedVideos.map((vid) => (
              <div
                key={vid.id}
                className="space-y-3 rounded-xl border border-[#1D3028] bg-[#0B1511] p-4 transition-colors hover:border-[#1E8A6B]/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#F4F1EA]">{vid.title}</h3>
                    <p className="mt-0.5 text-xs text-[#9BA8A1]">{vid.details}</p>
                  </div>
                  <span className="rounded-md border border-[#1D3028] bg-[#13221C] px-2 py-1 font-mono text-[10px] font-bold text-[#66D1B0]">
                    {vid.aspectRatio}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-[#1D3028] pt-2.5 text-xs text-[#9BA8A1]">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-[#E7C873] tabular-nums">
                      {formatTimecode(vid.durationMs)}
                    </span>
                    <span>{vid.dateStr}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDelete(vid.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-red-400 hover:bg-red-950/50"
                      aria-label={ui.cancelBtn}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <a
                      href={vid.blobUrl}
                      download={`${vid.title.replace(/\s+/g, '_')}.mp4`}
                      className="flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#0B1511] hover:bg-[#E7C873]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ui.downloadShort}</span>
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[#1D3028] pt-4 text-center">
          <p className="text-[11px] text-[#9BA8A1]">{ui.savedLocallyNote}</p>
        </div>
      </div>
    </div>
  );
};
