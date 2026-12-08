export type PlanId = 'free' | 'starter' | 'creator' | 'pro';
export type GenerationMode = 'text-to-video' | 'image-to-video';
export type GenerationEngine = 'demo' | 'live';
export type AspectRatio = '16:9' | '9:16';
export type DurationOption = '5s' | '10s' | '15s';
export type ResolutionOption = '360p' | '720p' | '1080p' | '4k';
export type VideoStyle = 'cinematic' | 'talking-avatar' | 'social-edit' | 'atmospheric';

export interface PlanTier {
  id: PlanId;
  name: string;
  audience: string;
  monthlyPriceUsd: number;
  monthlyCredits: number;
  maxDuration: DurationOption;
  maxResolution: ResolutionOption;
  allowedResolutions: ResolutionOption[];
  allowedDurations: DurationOption[];
  watermark: boolean;
  commercialRights: string;
  renderQueue: string;
  highlights: string[];
}

export const PLAN_TIERS: Record<PlanId, PlanTier> = {
  free: {
    id: 'free',
    name: 'Free',
    audience: 'For trying concepts and test exports',
    monthlyPriceUsd: 0,
    monthlyCredits: 15,
    maxDuration: '5s',
    maxResolution: '720p',
    allowedResolutions: ['360p', '720p'],
    allowedDurations: ['5s'],
    watermark: true,
    commercialRights: 'Personal & evaluation only',
    renderQueue: 'Standard queue',
    highlights: [
      '15 starter credits',
      '5s max clip length',
      'Up to 720p export',
      'Visible watermark overlay',
    ],
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    audience: 'For solo creators publishing weekly',
    monthlyPriceUsd: 15,
    monthlyCredits: 120,
    maxDuration: '10s',
    maxResolution: '1080p',
    allowedResolutions: ['360p', '720p', '1080p'],
    allowedDurations: ['5s', '10s'],
    watermark: false,
    commercialRights: 'Standard commercial rights',
    renderQueue: 'Fast queue',
    highlights: [
      '120 monthly credits',
      '10s max clip length',
      '1080p Full HD export',
      'Watermark removed',
    ],
  },
  creator: {
    id: 'creator',
    name: 'Creator',
    audience: 'For daily reels, avatars & brand shoots',
    monthlyPriceUsd: 49,
    monthlyCredits: 500,
    maxDuration: '15s',
    maxResolution: '1080p',
    allowedResolutions: ['360p', '720p', '1080p'],
    allowedDurations: ['5s', '10s', '15s'],
    watermark: false,
    commercialRights: 'Full commercial & client rights',
    renderQueue: 'Priority queue',
    highlights: [
      '500 monthly credits',
      '15s max clip length',
      '1080p Full HD + Image-to-Video',
      'Full client commercial license',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro Studio',
    audience: 'For production houses & 4K campaigns',
    monthlyPriceUsd: 149,
    monthlyCredits: 2000,
    maxDuration: '15s',
    maxResolution: '4k',
    allowedResolutions: ['360p', '720p', '1080p', '4k'],
    allowedDurations: ['5s', '10s', '15s'],
    watermark: false,
    commercialRights: 'Full broadcast & enterprise rights',
    renderQueue: 'Dedicated studio lane',
    highlights: [
      '2,000 monthly credits',
      '15s clips + multi-turn extension',
      'Native 4K UHD export',
      'Broadcast & enterprise rights',
    ],
  },
};

export const STYLE_META: Record<
  VideoStyle,
  {
    label: string;
    subtitle: string;
    directorPrompt: string;
    motionProfile: 'dolly-in' | 'pan-right' | 'portrait-breathe' | 'kinetic-cut';
    samplePrompt: string;
  }
> = {
  cinematic: {
    label: 'Cinematic',
    subtitle: '35mm anamorphic · golden hour depth',
    directorPrompt:
      'Cinematic 35mm film aesthetic, smooth anamorphic dolly motion, dramatic natural lighting, shallow depth of field, rich film grain.',
    motionProfile: 'dolly-in',
    samplePrompt:
      'A sleek sports coupe gliding along a misty coastal cliff highway at golden sunset, waves crashing below.',
  },
  'talking-avatar': {
    label: 'Talking Avatar',
    subtitle: 'Studio key light · crisp presenter framing',
    directorPrompt:
      'Clean studio portrait framing, soft tungsten key light, subtle natural head and hand movement, crisp eye contact, documentary broadcast clarity.',
    motionProfile: 'portrait-breathe',
    samplePrompt:
      'A poised creative director in a minimalist dark studio delivering a confident product launch announcement to camera.',
  },
  'social-edit': {
    label: 'Social Edit',
    subtitle: 'Vertical punch · rhythmic product motion',
    directorPrompt:
      'Dynamic commercial product cinematography, crisp overhead directional lighting, energetic micro-push camera move, high-contrast editorial finish.',
    motionProfile: 'kinetic-cut',
    samplePrompt:
      'Matte black studio headphones and a 50mm lens resting on dark basalt stone as a dramatic spotlight sweeps across.',
  },
  atmospheric: {
    label: 'Atmospheric',
    subtitle: 'Slow drift · moody ambient texture',
    directorPrompt:
      'Slow contemplative camera drift, rain reflections, warm practical lantern illumination, authentic environmental atmosphere.',
    motionProfile: 'pan-right',
    samplePrompt:
      'A quiet rain-slicked Tokyo alleyway at night with warm paper lanterns reflecting on wet cobblestones.',
  },
};

export function calculateCreditCost(duration: DurationOption, resolution: ResolutionOption): number {
  const durationMultiplier = duration === '5s' ? 1 : duration === '10s' ? 2 : 3;
  const resolutionBase =
    resolution === '360p' ? 3 : resolution === '720p' ? 5 : resolution === '1080p' ? 9 : 18;
  return resolutionBase * durationMultiplier;
}

export function isDurationAllowed(planId: PlanId, duration: DurationOption): boolean {
  return PLAN_TIERS[planId].allowedDurations.includes(duration);
}

export function isResolutionAllowed(planId: PlanId, resolution: ResolutionOption): boolean {
  return PLAN_TIERS[planId].allowedResolutions.includes(resolution);
}
