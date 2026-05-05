export type LM = { x: number; y: number; z: number };

export type FaceResult = {
  faceLandmarks?: LM[][];
  faceBlendshapes?: {
    categories?: { categoryName?: string; score?: number }[];
  }[];
} | null;

export type PoseResult = {
  landmarks?: LM[][];
} | null;
