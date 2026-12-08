import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Film,
  ImagePlus,
  Lock,
  Play,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PLAN_TIERS,
  STYLE_META,
  calculateCreditCost,
  isDurationAllowed,
  isResolutionAllowed,
  type AspectRatio,
  type DurationOption,
  type GenerationEngine,
  type GenerationMode,
  type PlanId,
  type ResolutionOption,
  type VideoStyle,
} from '../shared/plans';
import { PRESET_IMAGES } from '../lib/presets';
import { renderDemoVideoClip } from '../lib/demoRenderer';
import type { GeneratedClip } from '../types/studio';

interface VideoStudioViewProps {
  planId: PlanId;
  creditsRemaining: number;
  liveKeyConfigured: boolean;
  activeClip: GeneratedClip;
  onSelectClip: (clip: GeneratedClip) => void;
  onClipCreated: (clip: GeneratedClip) => void;
  onDeductCredits: (amount: number) => void;
  onNavigatePricing: () => void;
}

const ASPECT_OPTIONS: { value: AspectRatio; label: string; detail: string }[] = [
  { value: '16:9', label: '16:9', detail: 'Widescreen' },
  { value: '9:16', label: '9:16', detail: 'Vertical Reel' },
];

const DURATION_OPTIONS: DurationOption[] = ['5s', '10s', '15s'];
const RESOLUTION_OPTIONS: ResolutionOption[] = ['360p', '720p', '1080p', '4k'];

export function VideoStudioView({
  planId,
  creditsRemaining,
  liveKeyConfigured,
  activeClip,
  onSelectClip,
  onClipCreated,
  onDeductCredits,
  onNavigatePricing,
}: VideoStudioViewProps) {
  const [mode, setMode] = useState<GenerationMode>('text-to-video');
  const [engine, setEngine] = useState<GenerationEngine>('demo');
  const [prompt, setPrompt] = useState(STYLE_META.cinematic.samplePrompt);
  const [style, setStyle] = useState<VideoStyle>('cinematic');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState<DurationOption>('5s');
  const [resolution, setResolution] = useState<ResolutionOption>('720p');

  const [refImagePreview, setRefImagePreview] = useState<string>('');
  const [refImageBase64, setRefImageBase64] = useState<string>('');
  const [refImageMime, setRefImageMime] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isRenderingSample, setIsRenderingSample] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentPlan = PLAN_TIERS[planId];
  const creditCost = calculateCreditCost(duration, resolution);
  const hasEnoughCredits = creditsRemaining >= creditCost;

  // Keep selected duration & resolution valid if the user downgrades plans
  useEffect(() => {
    if (!isDurationAllowed(planId, duration)) {
      setDuration(currentPlan.maxDuration);
    }
    if (!isResolutionAllowed(planId, resolution)) {
      setResolution(currentPlan.maxResolution);
    }
  }, [planId, duration, resolution, currentPlan.maxDuration, currentPlan.maxResolution]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPEG, or WebP reference image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Reference image must be 10MB or smaller.');
      return;
    }

    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      if (commaIndex !== -1) {
        setRefImagePreview(result);
        setRefImageBase64(result.slice(commaIndex + 1));
        setRefImageMime(file.type);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearReferenceImage = () => {
    setRefImagePreview('');
    setRefImageBase64('');
    setRefImageMime('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleStylePick = (nextStyle: VideoStyle) => {
    setStyle(nextStyle);
    const isUsingPresetPrompt = Object.values(STYLE_META).some(
      (meta) => meta.samplePrompt === prompt.trim()
    );
    if (!prompt.trim() || isUsingPresetPrompt) {
      setPrompt(STYLE_META[nextStyle].samplePrompt);
    }
    if (nextStyle === 'talking-avatar' || nextStyle === 'social-edit') {
      setAspectRatio('9:16');
    } else if (nextStyle === 'cinematic' || nextStyle === 'atmospheric') {
      setAspectRatio('16:9');
    }
  };

  const handleGenerate = async () => {
    setErrorMsg('');

    if (!prompt.trim()) {
      setErrorMsg('Enter a scene description before generating.');
      return;
    }

    if (mode === 'image-to-video' && !refImageBase64) {
      setErrorMsg('Upload a reference image for Image-to-Video mode.');
      return;
    }

    if (!hasEnoughCredits) {
      setErrorMsg(
        `This render requires ${creditCost} credits, but you have ${creditsRemaining} remaining. Upgrade your plan or top up demo credits in Plans.`
      );
      return;
    }

    setIsGenerating(true);
    setProgressPct(10);
    setStatusText(
      engine === 'live'
        ? 'Sending job to Gemini Veo (gemini-omni-1.2-flash)...'
        : 'Preparing studio motion pass...'
    );

    try {
      const response = await fetch('/api/videos/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          engine,
          prompt: prompt.trim(),
          aspectRatio,
          duration,
          resolution,
          style,
          tier: planId,
          imageData: mode === 'image-to-video' ? refImageBase64 : undefined,
          imageMimeType: mode === 'image-to-video' ? refImageMime : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Video generation failed.');
      }

      const posterUrl =
        mode === 'image-to-video' && refImagePreview ? refImagePreview : PRESET_IMAGES[style];

      let videoUrl = data.videoDataUrl || data.videoUri || '';
      let mimeType = data.mimeType || 'video/mp4';

      if (engine === 'demo') {
        setStatusText('Synthesizing playable preview stream...');
        const rendered = await renderDemoVideoClip({
          imageUrl: posterUrl,
          aspectRatio,
          duration,
          style,
          prompt: prompt.trim(),
          watermarked: Boolean(data.watermarked),
          onProgress: (pct) => setProgressPct(Math.max(20, pct)),
        });
        videoUrl = rendered.videoUrl;
        mimeType = rendered.mimeType;
      } else {
        setProgressPct(100);
      }

      const newClip: GeneratedClip = {
        id: data.jobId || `clip_${Date.now()}`,
        prompt: prompt.trim(),
        mode,
        engine,
        aspectRatio,
        duration,
        resolution,
        style,
        watermarked: Boolean(data.watermarked),
        creditCost,
        createdAt: new Date().toISOString(),
        posterUrl,
        videoUrl,
        mimeType,
      };

      onDeductCredits(creditCost);
      onClipCreated(newClip);
      onSelectClip(newClip);
      setStatusText('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to complete generation.';
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
      setProgressPct(0);
    }
  };

  const handleRenderSamplePreview = async () => {
    if (isRenderingSample || !activeClip.posterUrl) return;
    setIsRenderingSample(true);
    try {
      const rendered = await renderDemoVideoClip({
        imageUrl: activeClip.posterUrl,
        aspectRatio: activeClip.aspectRatio,
        duration: activeClip.duration,
        style: activeClip.style,
        prompt: activeClip.prompt,
        watermarked: activeClip.watermarked,
      });
      if (rendered.videoUrl) {
        onSelectClip({
          ...activeClip,
          videoUrl: rendered.videoUrl,
          mimeType: rendered.mimeType,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Preview synthesis failed.');
    } finally {
      setIsRenderingSample(false);
    }
  };

  const handleDownloadClip = async () => {
    let targetUrl = activeClip.videoUrl;
    let targetMime = activeClip.mimeType;

    if (!targetUrl && activeClip.posterUrl) {
      setIsRenderingSample(true);
      try {
        const rendered = await renderDemoVideoClip({
          imageUrl: activeClip.posterUrl,
          aspectRatio: activeClip.aspectRatio,
          duration: activeClip.duration,
          style: activeClip.style,
          prompt: activeClip.prompt,
          watermarked: activeClip.watermarked,
        });
        targetUrl = rendered.videoUrl;
        targetMime = rendered.mimeType;
        if (targetUrl) {
          onSelectClip({ ...activeClip, videoUrl: targetUrl, mimeType: targetMime });
        }
      } finally {
        setIsRenderingSample(false);
      }
    }

    const ext = targetMime.includes('mp4') ? 'mp4' : 'webm';
    const downloadHref = targetUrl || activeClip.posterUrl;
    const downloadExt = targetUrl ? ext : 'jpg';
    const anchor = document.createElement('a');
    anchor.href = downloadHref;
    anchor.download = `reelcraft-${activeClip.style}-${activeClip.resolution}.${downloadExt}`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left Column: Director Controls */}
      <section
        aria-label="Video generation controls"
        className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#151922] p-5 sm:p-6 space-y-5"
      >
        {/* Mode + Engine Row */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Generation mode"
              className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0D11] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'text-to-video'}
                onClick={() => setMode('text-to-video')}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'text-to-video'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Text-to-Video
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'image-to-video'}
                onClick={() => setMode('image-to-video')}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'image-to-video'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Image-to-Video
              </button>
            </div>

            <div
              role="group"
              aria-label="Generation engine"
              className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B0D11] p-1"
            >
              <button
                type="button"
                onClick={() => setEngine('demo')}
                className={`min-h-[40px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  engine === 'demo'
                    ? 'bg-[#1C212D] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Demo Mode
              </button>
              <button
                type="button"
                onClick={() => setEngine('live')}
                className={`min-h-[40px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  engine === 'live'
                    ? 'bg-[#1C212D] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Veo API
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            {engine === 'demo'
              ? 'Demo Mode synthesizes playable clips directly in your browser without using an API key.'
              : liveKeyConfigured
              ? 'Veo API routes securely through your Node.js server using gemini-omni-1.2-flash.'
              : 'Add GEMINI_API_KEY in Settings > Secrets for live Veo renders, or use Demo Mode right now.'}
          </p>
        </div>

        {/* Image Uploader when Image-to-Video is selected */}
        {mode === 'image-to-video' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">Starting Frame Image</label>
              {refImagePreview && (
                <button
                  type="button"
                  onClick={clearReferenceImage}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400 min-h-[36px] px-2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleImageUpload}
              className="hidden"
            />

            {refImagePreview ? (
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#0B0D11]">
                <img
                  src={refImagePreview}
                  alt="Uploaded reference frame"
                  referrerPolicy="no-referrer"
                  className="h-40 w-full object-cover"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full min-h-[96px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-[#0B0D11] px-4 py-5 text-center transition-colors hover:border-[#3B82F6]/60 hover:bg-[#111520]"
              >
                <ImagePlus className="h-5 w-5 text-slate-400" />
                <span className="text-xs font-medium text-slate-200">
                  Tap to upload starting image (PNG, JPG, WebP)
                </span>
              </button>
            )}
          </div>
        )}

        {/* Prompt Box */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="video-prompt" className="text-xs font-medium text-slate-300">
              Scene Prompt
            </label>
            <button
              type="button"
              onClick={() => setPrompt(STYLE_META[style].samplePrompt)}
              className="inline-flex items-center gap-1.5 text-xs text-[#60A5FA] hover:text-[#93C5FD] min-h-[36px] px-2 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Use {STYLE_META[style].label} sample
            </button>
          </div>
          <textarea
            id="video-prompt"
            rows={4}
            maxLength={1200}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe subject, camera movement, lighting, and atmosphere..."
            className="w-full rounded-xl border border-white/10 bg-[#0B0D11] px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none resize-none leading-relaxed"
          />
          <div className="flex items-center justify-between text-[12px] text-slate-500 tabular-nums">
            <span>{mode === 'image-to-video' ? 'Motion prompt for frame' : 'Text-to-video prompt'}</span>
            <span>{prompt.length}/1200</span>
          </div>
        </div>

        {/* Visual Style Grid */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-300">Direction Style</span>
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.keys(STYLE_META) as VideoStyle[]).map((styleKey) => {
              const meta = STYLE_META[styleKey];
              const isSelected = style === styleKey;
              return (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => handleStylePick(styleKey)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors min-h-[60px] ${
                    isSelected
                      ? 'border-[#3B82F6] bg-[#2563EB]/12 text-white'
                      : 'border-white/[0.08] bg-[#0B0D11] text-slate-300 hover:border-white/20'
                  }`}
                >
                  <span className="text-xs font-semibold">{meta.label}</span>
                  <span className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                    {meta.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aspect Ratio & Duration */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">Aspect Ratio</span>
            <div className="grid grid-cols-2 gap-2">
              {ASPECT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAspectRatio(opt.value)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2.5 px-3 min-h-[48px] transition-colors ${
                    aspectRatio === opt.value
                      ? 'border-[#3B82F6] bg-[#2563EB]/12 text-white'
                      : 'border-white/[0.08] bg-[#0B0D11] text-slate-300 hover:border-white/20'
                  }`}
                >
                  <span className="font-mono text-xs font-semibold tabular-nums">{opt.label}</span>
                  <span className="text-[11px] text-slate-400">{opt.detail}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">Duration</span>
            <div className="grid grid-cols-3 gap-2">
              {DURATION_OPTIONS.map((dur) => {
                const allowed = isDurationAllowed(planId, dur);
                const selected = duration === dur;
                return (
                  <button
                    key={dur}
                    type="button"
                    onClick={() => {
                      if (allowed) {
                        setDuration(dur);
                      } else {
                        onNavigatePricing();
                      }
                    }}
                    className={`flex items-center justify-center gap-1 rounded-xl border py-2.5 px-2 min-h-[48px] font-mono text-xs font-medium tabular-nums transition-colors ${
                      selected
                        ? 'border-[#3B82F6] bg-[#2563EB]/12 text-white'
                        : allowed
                        ? 'border-white/[0.08] bg-[#0B0D11] text-slate-300 hover:border-white/20'
                        : 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-500 hover:border-amber-500/40 hover:text-amber-300'
                    }`}
                    title={allowed ? `Set ${dur} clip length` : `Upgrade plan to unlock ${dur}`}
                  >
                    {!allowed && <Lock className="h-3 w-3 shrink-0" />}
                    <span>{dur}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Output Resolution */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Export Resolution</span>
            <span className="text-slate-400">
              {currentPlan.watermark ? 'Watermarked on Free' : 'Clean unwatermarked'}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {RESOLUTION_OPTIONS.map((resOpt) => {
              const allowed = isResolutionAllowed(planId, resOpt);
              const selected = resolution === resOpt;
              return (
                <button
                  key={resOpt}
                  type="button"
                  onClick={() => {
                    if (allowed) {
                      setResolution(resOpt);
                    } else {
                      onNavigatePricing();
                    }
                  }}
                  className={`flex items-center justify-center gap-1 rounded-xl border py-2.5 px-2 min-h-[44px] font-mono text-xs font-medium uppercase tabular-nums transition-colors ${
                    selected
                      ? 'border-[#3B82F6] bg-[#2563EB]/12 text-white'
                      : allowed
                      ? 'border-white/[0.08] bg-[#0B0D11] text-slate-300 hover:border-white/20'
                      : 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-500 hover:border-amber-500/40 hover:text-amber-300'
                  }`}
                  title={allowed ? `Export in ${resOpt}` : `Upgrade plan to unlock ${resOpt}`}
                >
                  {!allowed && <Lock className="h-3 w-3 shrink-0" />}
                  <span>{resOpt}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Error Display */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3.5 text-xs text-rose-200 leading-relaxed"
          >
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p>{errorMsg}</p>
              {engine === 'live' && (
                <button
                  type="button"
                  onClick={() => {
                    setEngine('demo');
                    setErrorMsg('');
                  }}
                  className="font-medium text-white underline underline-offset-2 hover:text-slate-200"
                >
                  Switch to Demo Mode to test immediately
                </button>
              )}
            </div>
          </div>
        )}

        {/* Primary Generate CTA */}
        <div className="pt-1 space-y-2.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            className="flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Film className="h-4 w-4 shrink-0" />
            <span className="tabular-nums">
              {isGenerating
                ? `Rendering (${progressPct}%)`
                : `Generate Video · ${creditCost} credits`}
            </span>
          </button>

          {isGenerating && statusText && (
            <div className="space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B0D11]">
                <div
                  className="h-full bg-[#3B82F6] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-center text-xs text-slate-400">{statusText}</p>
            </div>
          )}
        </div>
      </section>

      {/* Right Column: Video Preview Player & Export Dock */}
      <section
        aria-label="Video preview player"
        className="lg:col-span-7 rounded-2xl border border-white/[0.08] bg-[#151922] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Preview Monitor</h2>
            <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
              {activeClip.aspectRatio} · {activeClip.duration} · {activeClip.resolution.toUpperCase()} ·{' '}
              {STYLE_META[activeClip.style].label} ·{' '}
              {activeClip.engine === 'live' ? 'Veo Live' : 'Demo Render'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadClip}
            disabled={isRenderingSample}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1C212D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#252B3B] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{isRenderingSample ? 'Preparing Export...' : 'Export Video'}</span>
          </button>
        </div>

        {/* Aspect-Aware Video Viewport */}
        <div className="flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#0B0D11] p-3 sm:p-4 min-h-[320px] sm:min-h-[420px]">
          <div
            className={`relative overflow-hidden rounded-lg bg-black shadow-2xl ${
              activeClip.aspectRatio === '9:16'
                ? 'w-full max-w-[270px] aspect-[9/16]'
                : 'w-full aspect-video'
            }`}
          >
            {activeClip.videoUrl ? (
              <video
                key={activeClip.videoUrl}
                src={activeClip.videoUrl}
                poster={activeClip.posterUrl}
                controls
                playsInline
                autoPlay
                loop
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="relative h-full w-full">
                <img
                  src={activeClip.posterUrl}
                  alt={activeClip.prompt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col items-center justify-center p-4 text-center">
                  <button
                    type="button"
                    onClick={handleRenderSamplePreview}
                    disabled={isRenderingSample}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white/95 px-5 py-2.5 text-xs font-semibold text-slate-950 shadow-lg transition-transform active:scale-[0.98] hover:bg-white"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{isRenderingSample ? 'Synthesizing Stream...' : 'Play Motion Preview'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Visible Free-Tier Watermark Overlay */}
            {activeClip.watermarked && (
              <div
                aria-label="Free tier watermark"
                className="pointer-events-none absolute top-3 left-3 rounded-md bg-black/70 px-2.5 py-1 text-[11px] font-mono font-semibold text-amber-300 border border-amber-400/30"
              >
                REELCRAFT FREE · WATERMARK
              </div>
            )}
          </div>
        </div>

        {/* Prompt Summary & Watermark Upgrade Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-white/[0.06]">
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
            <span className="text-slate-500">Prompt: </span>
            {activeClip.prompt}
          </p>

          {activeClip.watermarked ? (
            <button
              type="button"
              onClick={onNavigatePricing}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 whitespace-nowrap shrink-0 text-left sm:text-right min-h-[36px]"
            >
              Remove watermark with Starter ($15/mo)
            </button>
          ) : (
            <span className="text-xs font-medium text-emerald-400 whitespace-nowrap shrink-0">
              Clean export · {currentPlan.commercialRights}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
