import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../game/assets';

interface AudioScriptModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AudioScriptModal({ isOpen, onClose }: AudioScriptModalProps) {
  const scriptUrl = assetUrl('GENESIS_COMPLETE_AUDIO_SCRIPT.txt');
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isOpen || content) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(scriptUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!cancelled) {
          setContent(text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load the script preview. Use the Download button above to save the text file.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, content, scriptUrl]);

  if (!isOpen) return null;

  const handleCopyAll = async () => {
    if (!content) return;
    let success = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(content);
        success = true;
      }
    } catch {
      success = false;
    }
    if (!success && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
      try {
        success = document.execCommand('copy');
      } catch {
        success = false;
      }
    }
    if (success) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0E0307]/92"
      data-testid="audio-script-modal"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audio-script-title"
        className="modal-card rounded-2xl w-full max-w-5xl h-[86vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#F4C4B2]/18 bg-[#1A080F] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#F3B474]">
              GENESIS_COMPLETE_AUDIO_SCRIPT.txt
            </div>
            <h2 id="audio-script-title" className="font-display text-xl sm:text-2xl font-bold text-[#FFF5F0]">
              Complete Medical &amp; Gameplay Audio Script
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="copy-script-btn"
              disabled={!content}
              onClick={handleCopyAll}
              className="px-4 py-2 rounded-lg bg-[#E59866] hover:bg-[#F0AB7B] disabled:opacity-45 text-[#1C090F] font-bold text-xs cursor-pointer transition-colors whitespace-nowrap"
            >
              {copied ? 'Copied Full Script!' : 'Copy All Text'}
            </button>

            <a
              href={scriptUrl}
              download="GENESIS_COMPLETE_AUDIO_SCRIPT.txt"
              data-testid="download-script-link"
              className="px-4 py-2 rounded-lg hud-panel hover:border-[#FCD34D]/60 text-[#FEF08A] font-semibold text-xs transition-colors whitespace-nowrap"
            >
              Download .txt
            </a>

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg hud-panel hover:border-[#F4C4B2]/55 text-[#FFF4EE] font-semibold text-xs cursor-pointer whitespace-nowrap"
            >
              Close
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 bg-[#12050A] flex flex-col min-h-0">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm text-[#F4C4B2]/80">
              Loading complete 56-day audio script...
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center text-sm text-[#FDA4AF] text-center px-6">
              {error}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              readOnly
              value={content}
              aria-label="Complete Genesis 56-Day Audio Script text"
              data-testid="audio-script-textarea"
              className="flex-1 w-full rounded-xl bg-[#18070D] border border-[#F4C4B2]/20 p-4 text-xs sm:text-sm font-mono text-[#FCEAE3] leading-relaxed resize-none focus:outline-none focus:border-[#FCD34D]/60 selection:bg-[#E59866] selection:text-[#1C090F]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
