import type { VideoStyle } from '../shared/plans';
import type { GeneratedClip } from '../types/studio';

export const PRESET_IMAGES: Record<VideoStyle, string> = {
  cinematic: '/src/assets/images/preset_cinematic_highway_1796770189217.jpg',
  'talking-avatar': '/src/assets/images/preset_talking_avatar_1796770188327.jpg',
  'social-edit': '/src/assets/images/preset_social_edit_1796770189553.jpg',
  atmospheric: '/src/assets/images/preset_tokyo_alley_1796770189826.jpg',
};

export const STARTER_CLIPS: GeneratedClip[] = [
  {
    id: 'sample_highway_01',
    prompt:
      'A sleek sports coupe gliding along a misty coastal cliff highway at golden sunset, waves crashing below.',
    mode: 'text-to-video',
    engine: 'demo',
    aspectRatio: '16:9',
    duration: '5s',
    resolution: '720p',
    style: 'cinematic',
    watermarked: true,
    creditCost: 5,
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    posterUrl: PRESET_IMAGES.cinematic,
    videoUrl: '',
    mimeType: 'video/webm',
    isSample: true,
  },
  {
    id: 'sample_avatar_02',
    prompt:
      'A poised creative director in a minimalist dark studio delivering a confident product launch announcement to camera.',
    mode: 'text-to-video',
    engine: 'demo',
    aspectRatio: '9:16',
    duration: '5s',
    resolution: '720p',
    style: 'talking-avatar',
    watermarked: true,
    creditCost: 5,
    createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    posterUrl: PRESET_IMAGES['talking-avatar'],
    videoUrl: '',
    mimeType: 'video/webm',
    isSample: true,
  },
];
