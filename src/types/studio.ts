import type {
  AspectRatio,
  DurationOption,
  GenerationEngine,
  GenerationMode,
  PlanId,
  ResolutionOption,
  VideoStyle,
} from '../shared/plans';

export interface GeneratedClip {
  id: string;
  prompt: string;
  mode: GenerationMode;
  engine: GenerationEngine;
  aspectRatio: AspectRatio;
  duration: DurationOption;
  resolution: ResolutionOption;
  style: VideoStyle;
  watermarked: boolean;
  creditCost: number;
  createdAt: string;
  posterUrl: string;
  videoUrl: string;
  mimeType: string;
  isSample?: boolean;
}

export interface AccountState {
  planId: PlanId;
  creditsRemaining: number;
  creditsUsedThisCycle: number;
  cycleRenewsAt: string;
  clips: GeneratedClip[];
}
