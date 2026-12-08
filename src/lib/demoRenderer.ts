import type { AspectRatio, DurationOption, VideoStyle } from '../shared/plans';

export interface DemoRenderOptions {
  imageUrl: string;
  aspectRatio: AspectRatio;
  duration: DurationOption;
  style: VideoStyle;
  prompt: string;
  watermarked: boolean;
  onProgress?: (pct: number) => void;
}

export interface DemoRenderResult {
  videoUrl: string;
  mimeType: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load reference frame for preview rendering.'));
    img.src = src;
  });
}

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') {
    return '';
  }
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export async function renderDemoVideoClip(options: DemoRenderOptions): Promise<DemoRenderResult> {
  const { imageUrl, aspectRatio, duration, style, watermarked, onProgress } = options;
  const img = await loadImage(imageUrl);

  const width = aspectRatio === '16:9' ? 854 : 480;
  const height = aspectRatio === '16:9' ? 480 : 854;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas rendering context is unavailable.');
  }

  const mimeType = pickSupportedMimeType();
  if (!mimeType || typeof canvas.captureStream !== 'function') {
    // Graceful fallback if an embedded WebView lacks MediaRecorder
    onProgress?.(100);
    return { videoUrl: '', mimeType: 'video/webm' };
  }

  // Synthesize a smooth 3.2-second playable loop representing the selected clip style
  const renderDurationMs = duration === '5s' ? 2800 : duration === '10s' ? 3400 : 4000;
  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 2_200_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const recordingFinished = new Promise<DemoRenderResult>((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType.split(';')[0] || 'video/webm' });
      const videoUrl = URL.createObjectURL(blob);
      onProgress?.(100);
      resolve({ videoUrl, mimeType: blob.type || 'video/webm' });
    };
  });

  recorder.start(100);

  const startTime = performance.now();

  const drawFrame = (now: number) => {
    const elapsed = now - startTime;
    const t = Math.min(1, elapsed / renderDurationMs);
    onProgress?.(Math.min(96, Math.round(t * 96)));

    ctx.clearRect(0, 0, width, height);

    // Compute cover scaling
    const imgRatio = img.width / img.height;
    const canvasRatio = width / height;
    let baseW = width;
    let baseH = height;
    if (imgRatio > canvasRatio) {
      baseH = height;
      baseW = height * imgRatio;
    } else {
      baseW = width;
      baseH = width / imgRatio;
    }

    // Apply style-specific camera motion
    let scale = 1.05;
    let offsetX = 0;
    let offsetY = 0;

    if (style === 'cinematic') {
      scale = 1.02 + t * 0.12;
      offsetX = (0.5 - t) * width * 0.04;
    } else if (style === 'talking-avatar') {
      scale = 1.03 + Math.sin(t * Math.PI) * 0.035;
      offsetY = Math.sin(t * Math.PI * 2) * height * 0.008;
    } else if (style === 'social-edit') {
      const pulse = Math.sin(t * Math.PI * 3) * 0.025;
      scale = 1.08 + pulse + t * 0.08;
      offsetX = Math.cos(t * Math.PI * 2) * width * 0.02;
    } else {
      scale = 1.08;
      offsetX = (t - 0.5) * width * 0.08;
      offsetY = (t - 0.5) * height * 0.02;
    }

    const drawW = baseW * scale;
    const drawH = baseH * scale;
    const dx = (width - drawW) / 2 + offsetX;
    const dy = (height - drawH) / 2 + offsetY;

    ctx.drawImage(img, dx, dy, drawW, drawH);

    // Subtle cinema vignette
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.35,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.78
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Top-right timecode overlay
    const totalSec = duration === '5s' ? 5 : duration === '10s' ? 10 : 15;
    const simSec = (t * totalSec).toFixed(1).padStart(4, '0');
    ctx.fillStyle = 'rgba(11, 13, 17, 0.65)';
    ctx.fillRect(width - 96, 14, 82, 24);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`00:${simSec}s`, width - 55, 26);

    // Visible watermark baked into Free Tier exports
    if (watermarked) {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(-Math.PI / 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.font = `700 ${Math.round(width * 0.055)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('REELCRAFT FREE · WATERMARK', 0, 0);
      ctx.restore();

      ctx.fillStyle = 'rgba(11, 13, 17, 0.72)';
      ctx.fillRect(14, height - 40, 176, 26);
      ctx.fillStyle = '#FCD34D';
      ctx.font = '600 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('REELCRAFT FREE PREVIEW', 22, height - 27);
    }

    if (elapsed < renderDurationMs) {
      requestAnimationFrame(drawFrame);
    } else {
      recorder.stop();
    }
  };

  requestAnimationFrame(drawFrame);

  return recordingFinished;
}
