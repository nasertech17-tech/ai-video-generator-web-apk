import { Download, Play, Trash2 } from 'lucide-react';
import { STYLE_META } from '../shared/plans';
import type { GeneratedClip } from '../types/studio';

interface LibraryViewProps {
  clips: GeneratedClip[];
  onOpenClip: (clip: GeneratedClip) => void;
  onDeleteClip: (clipId: string) => void;
  onCreateNew: () => void;
}

export function LibraryView({
  clips,
  onOpenClip,
  onDeleteClip,
  onCreateNew,
}: LibraryViewProps) {
  if (clips.length === 0) {
    return (
      <div className="rounded-2xl border border-white/[0.08] bg-[#151922] p-10 text-center space-y-4">
        <h2 className="font-display text-xl font-semibold text-white">No saved renders yet</h2>
        <p className="mx-auto max-w-md text-sm text-slate-400">
          Generate your first video in Text-to-Video or Image-to-Video mode to build your mobile
          export library.
        </p>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Open Video Studio
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">Render Library</h1>
          <p className="mt-1 text-sm text-slate-400 tabular-nums">
            {clips.length} {clips.length === 1 ? 'clip' : 'clips'} saved on this device
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="min-h-[44px] rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
        >
          New Generation
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {clips.map((clip) => (
          <article
            key={clip.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#151922]"
          >
            <div className="relative aspect-video bg-[#0B0D11] overflow-hidden">
              <img
                src={clip.posterUrl}
                alt={clip.prompt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end justify-between p-3">
                <span className="text-[11px] font-mono text-slate-200 tabular-nums">
                  {clip.aspectRatio} · {clip.duration} · {clip.resolution.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenClip(clip)}
                  aria-label="Open clip in studio player"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-100 transition-colors"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Load
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
              <div className="space-y-1.5">
                <p className="text-xs text-slate-400 tabular-nums">
                  {STYLE_META[clip.style].label} · {clip.engine === 'live' ? 'Veo Live' : 'Demo'} ·{' '}
                  {clip.watermarked ? 'Watermarked' : 'Clean Export'}
                </p>
                <p className="text-sm text-slate-100 line-clamp-2 leading-snug">{clip.prompt}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                <a
                  href={clip.videoUrl || clip.posterUrl}
                  download={`reelcraft-${clip.id}.${clip.videoUrl ? 'webm' : 'jpg'}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </a>
                <button
                  type="button"
                  onClick={() => onDeleteClip(clip.id)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
