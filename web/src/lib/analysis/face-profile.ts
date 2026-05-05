import type { FaceResult, LM, PoseResult } from "./types";

export type WardrobeLane = "boys" | "girls";

/** Heuristic styling lane for catalog picks (not a clinical gender classification). */
export type FaceProfile = {
  wardrobeLane: WardrobeLane;
  genderConfidencePct: number;
  ageLane: "kids" | "adults";
  ageConfidencePct: number;
  summary: string;
};

/** Optional account data improves catalog picks; face geometry alone is unreliable here. */
export type AccountStylingHints = {
  gender: string | null;
  dateOfBirth: string | null;
};

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function pctFromDeviation(score: number, pivot = 0.5, spread = 0.22): number {
  const d = Math.abs(score - pivot);
  const bump = spread > 1e-6 ? (d / spread) * 100 : 0;

  return Math.round(Math.min(94, 52 + bump));
}

/** Multi-signal score: 0 → womenswear lane, 1 → menswear lane (geometry cues only). */
function genderGeometryScore(lm: LM[]): number {
  const jawWidth = Math.abs(lm[58].x - lm[288].x);
  const cheekWidth = Math.abs(lm[234].x - lm[454].x);
  const browWidth = Math.abs(lm[107].x - lm[336].x);
  const faceHeight = Math.abs(lm[10].y - lm[152].y);
  const midfaceHeight = Math.abs(lm[168].y - lm[397].y);

  const jawCheekRatio = cheekWidth > 1e-6 ? jawWidth / cheekWidth : 0.88;
  const browCheekRatio = cheekWidth > 1e-6 ? browWidth / cheekWidth : 0.92;
  const verticalCompact = faceHeight > 1e-6 ? midfaceHeight / faceHeight : 0.45;

  const s =
    0.5 * clamp01((jawCheekRatio - 0.78) / (0.98 - 0.78)) +
    0.25 * clamp01((browCheekRatio - 0.75) / (1.06 - 0.75)) +
    0.25 * clamp01((verticalCompact - 0.42) / (0.55 - 0.42));

  return clamp01(s);
}

export function ageYearsFromDateString(iso: string | null): number | null {
  if (!iso?.trim()) {
    return null;
  }

  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!m) {
    return null;
  }

  const y = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (
    Number.isNaN(y) ||
    Number.isNaN(month) ||
    Number.isNaN(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  const birth = new Date(y, month - 1, day);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const mo = now.getMonth() - birth.getMonth();
  if (mo < 0 || (mo === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }

  return age >= 0 && age < 125 ? age : null;
}

/**
 * When gender / DOB are known from the shopper profile, blend them into the
 * on-device heuristic so catalogs match reality (especially age band).
 */
export function enrichProfileWithAccount(
  profile: FaceProfile | null,
  hints: AccountStylingHints | null | undefined,
): FaceProfile | null {
  if (!profile || !hints) {
    return profile;
  }

  let wardrobeLane = profile.wardrobeLane;
  let genderConfidencePct = profile.genderConfidencePct;
  let ageLane = profile.ageLane;
  let ageConfidencePct = profile.ageConfidencePct;

  const note: string[] = [];
  const genderU = hints.gender?.trim().toUpperCase() ?? "";

  if (genderU === "MALE") {
    wardrobeLane = "boys";
    genderConfidencePct = Math.min(94, Math.max(genderConfidencePct, 90));
    note.push(
      "Catalog lane follows your profile (menswear-oriented). Face geometry stays on-device.",
    );
  } else if (genderU === "FEMALE") {
    wardrobeLane = "girls";
    genderConfidencePct = Math.min(94, Math.max(genderConfidencePct, 90));
    note.push(
      "Catalog lane follows your profile (womenswear-oriented). Face geometry stays on-device.",
    );
  }

  const years = ageYearsFromDateString(hints.dateOfBirth);
  if (years !== null) {
    ageLane = years <= 12 ? "kids" : "adults";
    ageConfidencePct = Math.min(94, Math.max(ageConfidencePct, 92));
    note.push(
      years <= 12
        ? "Age band follows your profile (≤12)."
        : "Age band follows your profile (teen/adult catalog).",
    );
  }

  if (!note.length) {
    return profile;
  }

  return {
    ...profile,
    wardrobeLane,
    genderConfidencePct,
    ageLane,
    ageConfidencePct,
    summary: `${note.join(" ")} ${profile.summary}`,
  };
}

function blendshapeMasculinityCue(face: FaceResult | null | undefined): number {
  if (!face?.faceBlendshapes?.[0]?.categories?.length) {
    return 0;
  }

  const categories = face.faceBlendshapes[0].categories;
  let jaw = 0;

  let brow = 0;

  let cheek = 0;

  for (const c of categories) {
    const name = (c.categoryName ?? "").toLowerCase();
    const score = typeof c.score === "number" ? c.score : 0;

    if (name.includes("jaw")) {
      jaw += score;
    }
    if (name.includes("brow")) {
      brow += score;
    }
    if (name.includes("cheek")) {
      cheek += score;
    }
  }

  const raw = 0.45 * jaw + 0.35 * brow - 0.2 * cheek;

  return clamp01(raw);
}

function cheekW(lm: LM[]) {
  return Math.abs(lm[234].x - lm[454].x);
}

function ageFromPose(
  poseLm: LM[],
  faceLm: LM[],
): { lane: "kids" | "adults"; pct: number } {
  const faceHeight = Math.abs(faceLm[10].y - faceLm[152].y);
  const faceSpan = cheekW(faceLm);
  const shoulderWidth = Math.abs(poseLm[11].x - poseLm[12].x);

  // Cropped upper body or bad shoulder landmarks read as "tiny shoulders" and
  // inflate face/shoulder ratio — that wrongly labels adults as kids.
  if (shoulderWidth < faceSpan * 0.78) {
    return { lane: "adults", pct: 58 };
  }

  const ratio = shoulderWidth > 1e-6 ? faceHeight / shoulderWidth : 0.45;

  // Conservative: default to adults unless the ratio is clearly in a child-like band.
  const kidsScore = clamp01((ratio - 0.55) / (0.82 - 0.55));
  const lane = kidsScore > 0.72 ? "kids" : "adults";
  const pct = Math.min(pctFromDeviation(kidsScore, 0.5, 0.22), 78);

  return { lane, pct };
}

function ageFromFaceOnly(faceLm: LM[]): { lane: "kids" | "adults"; pct: number } {
  const faceWidth = Math.abs(faceLm[234].x - faceLm[454].x);
  const faceHeight = Math.abs(faceLm[10].y - faceLm[152].y);
  const whRatio = faceHeight > 1e-6 ? faceWidth / faceHeight : 0.92;

  const eyeSep = Math.abs(faceLm[33].x - faceLm[263].x);
  const childlikeEyeRatio = cheekW(faceLm) > 1e-6 ? eyeSep / cheekW(faceLm) : 0.35;

  const roundnessCue = clamp01((whRatio - 0.78) / (0.94 - 0.78));
  const eyeCue = clamp01((childlikeEyeRatio - 0.28) / (0.4 - 0.28));

  const blended = 0.55 * roundnessCue + 0.45 * eyeCue;
  // Face-only age is weak; bias to adults and cap confidence.
  const lane = blended > 0.62 ? "kids" : "adults";
  const pct = Math.min(pctFromDeviation(blended, 0.5, 0.26), 68);

  return { lane, pct };
}

export function inferFaceProfile(
  faceResult: FaceResult,
  poseResult: PoseResult,
): FaceProfile | null {
  if (!faceResult?.faceLandmarks?.length) {
    return null;
  }

  const lm = faceResult.faceLandmarks[0];

  const geoScore = genderGeometryScore(lm);
  const blendSignal = blendshapeMasculinityCue(faceResult);

  const useBlendshape = blendSignal >= 0.12;

  const combinedGender = useBlendshape
    ? clamp01(0.78 * geoScore + 0.22 * blendSignal)
    : geoScore;

  const wardrobeLane: WardrobeLane =
    combinedGender >= 0.565 ? "boys" : "girls";

  let genderConfidencePct = pctFromDeviation(combinedGender, 0.5, 0.2);

  const genderAmbiguous = Math.abs(combinedGender - 0.5) < 0.08;
  if (genderAmbiguous) {
    genderConfidencePct = Math.min(genderConfidencePct, 62);
  }

  let ageLane: "kids" | "adults";

  let ageConfidencePct: number;

  if (poseResult?.landmarks?.length) {
    const a = ageFromPose(poseResult.landmarks[0], lm);
    ageLane = a.lane;
    ageConfidencePct = a.pct;
  } else {
    const a = ageFromFaceOnly(lm);
    ageLane = a.lane;
    ageConfidencePct = a.pct;
  }

  const summary = [
    `Styling cues suggest ${wardrobeLane === "boys" ? "menswear-forward" : "womenswear-forward"} picks (~${genderConfidencePct}% model confidence).`,
    `${ageLane === "kids" ? "Kids / teen" : "Adult"} band (~${ageConfidencePct}% model confidence).`,
    "For best accuracy use front lighting, neutral expression, and include shoulders when possible.",
  ].join(" ");

  return {
    wardrobeLane,

    genderConfidencePct,

    ageLane,

    ageConfidencePct,

    summary,
  };
}
