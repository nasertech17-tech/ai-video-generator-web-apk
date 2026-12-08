import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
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
} from './src/shared/plans.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_MODES: ReadonlySet<string> = new Set(['text-to-video', 'image-to-video']);
const ALLOWED_ENGINES: ReadonlySet<string> = new Set(['demo', 'live']);
const ALLOWED_RATIOS: ReadonlySet<string> = new Set(['16:9', '9:16']);
const ALLOWED_DURATIONS: ReadonlySet<string> = new Set(['5s', '10s', '15s']);
const ALLOWED_RESOLUTIONS: ReadonlySet<string> = new Set(['360p', '720p', '1080p', '4k']);
const ALLOWED_STYLES: ReadonlySet<string> = new Set([
  'cinematic',
  'talking-avatar',
  'social-edit',
  'atmospheric',
]);
const ALLOWED_PLANS: ReadonlySet<string> = new Set(['free', 'starter', 'creator', 'pro']);
const ALLOWED_IMAGE_MIMES: ReadonlySet<string> = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

function hasValidGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGenAIClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer(): Promise<void> {
  const app = express();

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      liveKeyConfigured: hasValidGeminiKey(),
      model: 'gemini-omni-1.2-flash',
    });
  });

  app.get('/api/plans', (_req, res) => {
    res.json({
      plans: Object.values(PLAN_TIERS),
    });
  });

  app.post('/api/videos/generate', async (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }

      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt || prompt.length > 1200) {
        res.status(400).json({ error: 'Prompt must be between 1 and 1200 characters.' });
        return;
      }

      const mode = typeof body.mode === 'string' && ALLOWED_MODES.has(body.mode)
        ? (body.mode as GenerationMode)
        : null;
      const engine = typeof body.engine === 'string' && ALLOWED_ENGINES.has(body.engine)
        ? (body.engine as GenerationEngine)
        : null;
      const aspectRatio =
        typeof body.aspectRatio === 'string' && ALLOWED_RATIOS.has(body.aspectRatio)
          ? (body.aspectRatio as AspectRatio)
          : null;
      const duration =
        typeof body.duration === 'string' && ALLOWED_DURATIONS.has(body.duration)
          ? (body.duration as DurationOption)
          : null;
      const resolution =
        typeof body.resolution === 'string' && ALLOWED_RESOLUTIONS.has(body.resolution)
          ? (body.resolution as ResolutionOption)
          : null;
      const style = typeof body.style === 'string' && ALLOWED_STYLES.has(body.style)
        ? (body.style as VideoStyle)
        : null;
      const tier = typeof body.tier === 'string' && ALLOWED_PLANS.has(body.tier)
        ? (body.tier as PlanId)
        : null;

      if (!mode || !engine || !aspectRatio || !duration || !resolution || !style || !tier) {
        res.status(400).json({ error: 'One or more generation parameters are invalid.' });
        return;
      }

      if (!isDurationAllowed(tier, duration)) {
        res.status(403).json({
          error: `${PLAN_TIERS[tier].name} plan supports clips up to ${PLAN_TIERS[tier].maxDuration}. Upgrade your plan to unlock ${duration}.`,
        });
        return;
      }

      if (!isResolutionAllowed(tier, resolution)) {
        res.status(403).json({
          error: `${PLAN_TIERS[tier].name} plan supports up to ${PLAN_TIERS[tier].maxResolution}. Upgrade your plan to unlock ${resolution}.`,
        });
        return;
      }

      const imageData = typeof body.imageData === 'string' ? body.imageData.trim() : '';
      const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType.trim() : '';

      if (mode === 'image-to-video') {
        if (!imageData || !ALLOWED_IMAGE_MIMES.has(imageMimeType)) {
          res.status(400).json({
            error: 'Image-to-Video requires a PNG, JPEG, or WebP reference image.',
          });
          return;
        }
        if (imageData.length > 14_000_000) {
          res.status(400).json({ error: 'Reference image exceeds the 10MB upload limit.' });
          return;
        }
      }

      const styleInfo = STYLE_META[style];
      const creditCost = calculateCreditCost(duration, resolution);
      const watermarked = PLAN_TIERS[tier].watermark;
      const directedPrompt = `${prompt}\n\nVisual direction: ${styleInfo.directorPrompt}`;

      if (engine === 'demo') {
        // Simulated studio pipeline for instant testing before billing or paid Gemini keys are connected.
        await new Promise((resolve) => setTimeout(resolve, 900));
        res.json({
          ok: true,
          engine: 'demo',
          jobId: `demo_${Date.now()}`,
          watermarked,
          creditCost,
          directedPrompt,
          motionProfile: styleInfo.motionProfile,
          aspectRatio,
          duration,
          resolution,
          style,
          mode,
        });
        return;
      }

      if (!hasValidGeminiKey()) {
        res.status(400).json({
          error:
            'Live Veo generation requires GEMINI_API_KEY in Settings > Secrets. Switch to Demo Mode to test immediately without an API key.',
        });
        return;
      }

      const ai = getGenAIClient();
      const inputPayload =
        mode === 'image-to-video'
          ? [
              {
                type: 'image' as const,
                mime_type: imageMimeType,
                data: imageData,
              },
              {
                type: 'text' as const,
                text: directedPrompt,
              },
            ]
          : directedPrompt;

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: inputPayload,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio,
            duration,
            resolution,
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        res.status(502).json({
          error: 'The video model completed without returning a playable clip. Try refining your prompt.',
        });
        return;
      }

      const mimeType = videoPart.mime_type || 'video/mp4';
      const videoDataUrl = videoPart.data ? `data:${mimeType};base64,${videoPart.data}` : undefined;

      res.json({
        ok: true,
        engine: 'live',
        jobId: interaction.id || `veo_${Date.now()}`,
        videoDataUrl,
        videoUri: videoPart.uri,
        mimeType,
        watermarked,
        creditCost,
        directedPrompt,
        aspectRatio,
        duration,
        resolution,
        style,
        mode,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      const rawMessage = errorObj?.message || 'Unexpected server error while generating video.';

      if (status === 401 || status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error:
            'Gemini API key is missing permissions or invalid. Check your key in Settings > Secrets, or switch to Demo Mode.',
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Quota exceeded for Veo video generation. Select a billing-enabled API key in Settings > Secrets or test in Demo Mode.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: rawMessage,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReelCraft server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
