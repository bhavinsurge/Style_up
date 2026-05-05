import type {
  AccountStylingHints,
  FaceProfile,
} from "./face-profile";
import {
  enrichProfileWithAccount,
  inferFaceProfile,
} from "./face-profile";
import type { FaceResult, LM, PoseResult } from "./types";

export type { FaceResult, PoseResult } from "./types";

export function getFaceRecommendations(faceResult: FaceResult) {
  if (!faceResult?.faceLandmarks?.length) {
    return {
      type: "Unknown",
      recommendations: [
        "Ensure your face is clearly visible",
        "Try better lighting",
      ],
    };
  }

  const landmarks = faceResult.faceLandmarks[0];
  const cheekWidth = Math.abs(landmarks[234].x - landmarks[454].x);
  const faceHeight = Math.abs(landmarks[10].y - landmarks[152].y);
  const ratio = faceHeight / cheekWidth;

  let type = "Heart / Diamond Face";

  let recommendations = [
    "Softer contouring on jawline",
    "Cat-eye glasses for a balanced look",
    "Chin-length bobs or layers work well",
    "Focus on highlighting the center of the face",
  ];

  if (ratio > 1.4) {
    type = "Oval / Long Face";
    recommendations = [
      "Horizontal makeup strokes to add width",
      "Avoid high hairstyles that add more height",
      "Large, oversized glasses work perfectly",
      "Blush applied horizontally across cheeks",
    ];
  } else if (ratio < 1.2) {
    type = "Round / Square Face";
    recommendations = [
      "Vertical contouring to elongate features",
      "High-volume hairstyles to add height",
      "Angular glasses to contrast face shape",
      "Avoid heavy horizontal patterns",
    ];
  }

  return { type, recommendations };
}

function legacyGenderFromFace(faceLandmarks: LM[]): "boys" | "girls" {
  const jawWidth = Math.abs(faceLandmarks[58].x - faceLandmarks[288].x);
  const cheekWidth = Math.abs(faceLandmarks[234].x - faceLandmarks[454].x);

  return jawWidth / cheekWidth > 0.92 ? "boys" : "girls";
}

function legacyAgeFromPose(poseLm: LM[], faceResult: FaceResult): "adults" | "kids" {
  if (!faceResult?.faceLandmarks?.length) {
    return "adults";
  }
  const faceLandmarks = faceResult.faceLandmarks[0];
  const faceHeight = Math.abs(faceLandmarks[10].y - faceLandmarks[152].y);
  const faceSpan = Math.abs(faceLandmarks[234].x - faceLandmarks[454].x);
  const shoulderWidth = Math.abs(poseLm[11].x - poseLm[12].x);

  if (shoulderWidth < faceSpan * 0.78) {
    return "adults";
  }

  const ratio = shoulderWidth > 1e-6 ? faceHeight / shoulderWidth : 0.45;
  const kidsScore = Math.min(
    1,
    Math.max(0, (ratio - 0.55) / (0.82 - 0.55)),
  );

  return kidsScore > 0.72 ? "kids" : "adults";
}

export type { AccountStylingHints } from "./face-profile";

type BodyRecommendation = {
  type: string;
  recommendations: string[];
  products: { name: string; color: string; image: string }[];
  profile: FaceProfile | null;
};

export function getBodyRecommendations(
  poseResult: PoseResult,
  faceResult: FaceResult,
  accountHints?: AccountStylingHints | null,
): BodyRecommendation {
  const rawProfile = inferFaceProfile(faceResult, poseResult);
  const profile = enrichProfileWithAccount(rawProfile, accountHints);

  if (!poseResult?.landmarks?.length && !faceResult?.faceLandmarks?.length) {
    return {
      type: "Detection Incomplete",
      recommendations: ["Show your face clearly to enable styling cues"],
      products: [],
      profile,
    };
  }

  const landmarks = poseResult?.landmarks?.[0] ?? null;

  if (!landmarks) {
    return {
      type: profile ? `Face-led · ${profile.ageLane}` : "Portrait mode",
      recommendations: [
        "Add a torso shot for fuller fit recommendations",
        "Keep the face centered with even lighting",
      ],
      products: [],
      profile,
    };
  }

  const shoulderWidth = Math.abs(landmarks[11].x - landmarks[12].x);
  const hipWidth = Math.abs(landmarks[23].x - landmarks[24].x);
  const ratio = shoulderWidth / hipWidth;

  let bodyType = "Balanced / Rectangle";

  let recommendations = [
    "Cinch the waist to create curves",
    "Peplum tops add feminine proportions",
    "Wrap dresses are your best friend",
    "Mixed textures to add depth to silhouette",
  ];

  if (ratio > 1.25) {
    bodyType = "Inverted Triangle";
    recommendations = [
      "Wide-leg trousers to balance shoulders",
      "V-necklines to minimize upper bulk",
      "A-line skirts add volume to lower body",
      "Detailed belts to draw eyes downward",
    ];
  } else if (ratio < 0.9) {
    bodyType = "Pear Shape";
    recommendations = [
      "Boat necks and puff sleeves to add width up top",
      "Statement necklaces to draw eyes up",
      "Darker colors on the bottom",
      "Structured jackets with shoulder pads",
    ];
  }

  const ageGroup =
    profile?.ageLane ?? legacyAgeFromPose(landmarks, faceResult);
  const labelAge = profile?.ageLane
    ? profile.ageLane.charAt(0).toUpperCase() + profile.ageLane.slice(1)
    : ageGroup.charAt(0).toUpperCase() + ageGroup.slice(1);

  return {
    type: `${labelAge} · ${bodyType}`,
    recommendations,
    products: [],
    profile,
  };
}
