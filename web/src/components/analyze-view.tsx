"use client";

import {
  FaceLandmarker,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
import type { NormalizedLandmark } from "@mediapipe/tasks-vision";
import gsap from "gsap";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/context/auth-context";
import type { FaceProfile } from "@/lib/analysis/face-profile";
import { StyleDetector } from "@/lib/analysis/detector";
import type { FaceResult, PoseResult } from "@/lib/analysis/recommendations";
import {
  getBodyRecommendations,
  getFaceRecommendations,
} from "@/lib/analysis/recommendations";
import { productDisplayImage } from "@/lib/product-image";
import type { ProductDto } from "@/lib/types";
import { ENV } from "@/shared/config/env";

export function AnalyzeView() {
  const { user } = useAuth();
  const accountHints = useMemo(
    () => ({
      gender: user?.gender ?? null,
      dateOfBirth: user?.dateOfBirth ?? null,
    }),
    [user?.gender, user?.dateOfBirth],
  );

  const profileBoost =
    !!user &&
    (!!user.dateOfBirth ||
      user?.gender === "MALE" ||
      user?.gender === "FEMALE");

  const detectorRef = useRef(new StyleDetector());
  const [mode, setMode] = useState<"photo" | "live">("photo");
  const [loading, setLoading] = useState(false);
  const [faceCard, setFaceCard] = useState<{
    type: string;
    recs: string[];
  } | null>(null);
  const [bodyCard, setBodyCard] = useState<{
    type: string;
    recs: string[];
    products: ProductDto[];
    profile: FaceProfile | null;
  } | null>(null);
  const [showIntro, setShowIntro] = useState(true);

  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const isLiveRef = useRef(false);
  const resultsLockedRef = useRef(false);
  const mountedRef = useRef(true);
  /** Bumps when analysis is reset so stale product fetches cannot call setState. */
  const suggestionFetchGen = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    gsap.from(".hero-analyze h1", { opacity: 0, y: 24, duration: 0.8 });
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const resetAnalysis = useCallback(() => {
    resultsLockedRef.current = false;
    suggestionFetchGen.current += 1;
    setFaceCard(null);
    setBodyCard(null);
  }, []);

  const fetchSuggestionProducts = useCallback(async (): Promise<ProductDto[]> => {
    const res = await fetch(`${ENV.NEXT_PUBLIC_API_URL}/products?category=CLOTHING&limit=6`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return [];
    }
    return (await res.json()) as ProductDto[];
  }, []);

  const applyRecommendations = useCallback(
    (
      data: { face: FaceResult; pose: PoseResult },
      source: "live" | "photo",
    ) => {
      if (resultsLockedRef.current) {
        return;
      }
      const hasFace = !!data.face?.faceLandmarks?.length;
      const hasPose = !!data.pose?.landmarks?.length;
      if (source === "live" && !hasFace) {
        return;
      }
      if (source === "photo" && !hasFace && !hasPose) {
        return;
      }

      setShowIntro(false);
      const faceRecs = getFaceRecommendations(data.face);
      const bodyRecs = getBodyRecommendations(data.pose, data.face, accountHints);

      if (hasFace) {
        setFaceCard({ type: faceRecs.type, recs: faceRecs.recommendations });
      }
      if (hasFace || hasPose) {
        const gen = ++suggestionFetchGen.current;
        void (async () => {
          const products = await fetchSuggestionProducts();
          if (!mountedRef.current || gen !== suggestionFetchGen.current) {
            return;
          }
          setBodyCard({
            type: bodyRecs.type,
            recs: bodyRecs.recommendations,
            products,
            profile: bodyRecs.profile ?? null,
          });
          resultsLockedRef.current = true;
        })();
        return;
      }
      resultsLockedRef.current = true;
    },
    [accountHints, fetchSuggestionProducts],
  );

  const drawLandmarks = useCallback(
    (data: { face: FaceResult; pose: PoseResult }, canvas: HTMLCanvasElement) => {
      const d = detectorRef.current;
      const drawingUtils = d.getDrawingUtils(canvas);
      if (data.face?.faceLandmarks) {
        for (const landmarks of data.face.faceLandmarks) {
          const lm = landmarks as NormalizedLandmark[];
          drawingUtils.drawConnectors(
            lm,
            FaceLandmarker.FACE_LANDMARKS_TESSELATION,
            { color: "#C0C0C070", lineWidth: 1 },
          );
          drawingUtils.drawConnectors(
            lm,
            FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE,
            { color: "#fbbf24" },
          );
          drawingUtils.drawConnectors(
            lm,
            FaceLandmarker.FACE_LANDMARKS_LEFT_EYE,
            { color: "#fbbf24" },
          );
        }
      }
      if (data.pose?.landmarks) {
        for (const landmarks of data.pose.landmarks) {
          const lm = landmarks as NormalizedLandmark[];
          drawingUtils.drawConnectors(
            lm,
            PoseLandmarker.POSE_CONNECTIONS,
            { color: "#fbbf24", lineWidth: 2 },
          );
          drawingUtils.drawLandmarks(lm, {
            color: "#8b5cf6",
            lineWidth: 1,
          });
        }
      }
    },
    [],
  );

  const processFile = useCallback(
    async (file: File) => {
      resetAnalysis();
      const reader = new FileReader();
      reader.onload = async (event) => {
        const img = new window.Image();
        img.crossOrigin = "anonymous";
        img.onload = async () => {
          setLoading(true);
          const data = await detectorRef.current.analyzeImage(img);
          const canvas = canvasRef.current;
          const videoContainer = document.getElementById("video-wrap");
          const placeholderEl = document.getElementById("placeholder-analyze");
          if (canvas && videoContainer) {
            placeholderEl?.classList.add("hidden");
            videoContainer.classList.remove("hidden");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0);
            }
            drawLandmarks(data, canvas);
            applyRecommendations(data, "photo");
          }
          setLoading(false);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    },
    [applyRecommendations, drawLandmarks, resetAnalysis],
  );

  const stopLive = useCallback(() => {
    isLiveRef.current = false;
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    const v = videoRef.current;
    if (v?.srcObject) {
      (v.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      v.srcObject = null;
    }
  }, []);

  const detectFrame = useCallback(() => {
    const loop = () => {
      if (!isLiveRef.current) {
        return;
      }
      animationRef.current = requestAnimationFrame(loop);
      void (async () => {
        const webcam = videoRef.current;
        const canvas = canvasRef.current;
        if (!webcam || !canvas || webcam.readyState < 2) {
          return;
        }
        canvas.width = webcam.videoWidth;
        canvas.height = webcam.videoHeight;
        const data = await detectorRef.current.analyzeStream(webcam);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        drawLandmarks(data, canvas);
        applyRecommendations(data, "live");
      })();
    };
    loop();
  }, [applyRecommendations, drawLandmarks]);

  const startLive = useCallback(async () => {
    resetAnalysis();
    isLiveRef.current = true;
    const videoWrap = document.getElementById("video-wrap");
    const placeholder = document.getElementById("placeholder-analyze");
    if (videoWrap) {
      videoWrap.classList.remove("hidden");
    }
    if (placeholder) {
      placeholder.classList.add("hidden");
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setLoading(true);
      await detectorRef.current.init();
      setLoading(false);
      void detectFrame();
    } catch {
      alert("Could not access camera. Please check permissions.");
      isLiveRef.current = false;
    }
  }, [detectFrame, resetAnalysis]);

  useEffect(() => {
    return () => stopLive();
  }, [stopLive]);

  return (
    <section className="border-t border-stone-200 bg-stone-50/50 py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="mb-10 text-center hero-analyze">
          <h1 className="text-3xl font-bold text-stone-900 md:text-4xl">
            AI styling analysis
          </h1>
          <p className="mt-3 text-stone-600">
            Upload a photo or use your camera for face and pose insights.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              mode === "photo"
                ? "bg-rose-600 text-white"
                : "bg-white text-stone-700 ring-1 ring-stone-300"
            }`}
            onClick={() => {
              setMode("photo");
              stopLive();
              resetAnalysis();
              document.getElementById("placeholder-analyze")?.classList.remove("hidden");
              document.getElementById("video-wrap")?.classList.add("hidden");
            }}
          >
            Photo upload
          </button>
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              mode === "live"
                ? "bg-rose-600 text-white"
                : "bg-white text-stone-700 ring-1 ring-stone-300"
            }`}
            onClick={() => {
              setMode("live");
              void startLive();
            }}
          >
            Live camera
          </button>
          <button
            type="button"
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-rose-50"
            onClick={() => {
              resetAnalysis();
              setShowIntro(true);
            }}
          >
            Re-analyse
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div
            className="relative flex min-h-[360px] items-center justify-center rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
            id="drop-zone"
          >
            {loading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-2xl bg-white/80">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
                <p className="mt-3 text-sm text-stone-600">Analyzing…</p>
              </div>
            )}

            <div
              id="placeholder-analyze"
              className={`flex flex-col items-center gap-3 text-center ${mode === "live" ? "hidden" : ""}`}
            >
              <p className="text-stone-600">Drag & drop or choose a file</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    void processFile(f);
                  }
                }}
              />
              <button
                type="button"
                className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-rose-50"
                onClick={() => fileRef.current?.click()}
              >
                Choose file
              </button>
            </div>

            <div
              id="video-wrap"
              className="relative hidden w-full max-h-[480px]"
              style={{ aspectRatio: "4 / 3" }}
            >
              <video
                ref={videoRef}
                className="absolute inset-0 z-0 h-full w-full rounded-lg object-contain"
                autoPlay
                playsInline
              />
              <canvas
                ref={canvasRef}
                className="absolute inset-0 z-1 h-full w-full rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-4">
            {showIntro && (
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-stone-900">Getting started</h3>
                <p className="mt-2 text-sm text-stone-600">
                  Use good lighting, face the camera, and include your upper
                  body for best results.
                </p>
                {profileBoost ? (
                  <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900 ring-1 ring-emerald-100">
                    Signed in — catalog age band and aisle (menswear / womenswear) use{" "}
                    <span className="font-semibold">your profile</span> when set, with
                    on-device cues for fit and pose. Update under Account if needed.
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-amber-800">
                    Tip: sign in and set date of birth + gender under Account — face
                    shape alone isn&apos;t accurate for kid vs adult or clothing aisle.
                  </p>
                )}
              </div>
            )}

            {faceCard && (
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-stone-900">Face shape & makeup cues</h3>
                <p className="mt-2 font-medium text-rose-700">{faceCard.type}</p>
                <ul className="mt-3 list-inside list-disc text-sm text-stone-600">
                  {faceCard.recs.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            {bodyCard && (
              <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-stone-900">
                  Fits & picks
                  <span className="ml-2 text-xs font-normal text-stone-500">
                    (on-device cues)
                  </span>
                </h3>
                <p className="mt-1 text-xs text-stone-500">
                  Live capture locks these picks after the first clear face detect; use{" "}
                  <span className="font-semibold text-stone-700">Re-analyse</span> for a fresh run.
                </p>
                <p className="mt-2 text-sm font-medium text-rose-700">{bodyCard.type}</p>

                {bodyCard.profile && (
                  <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/80 p-4 text-xs text-stone-700">
                    <p className="font-semibold text-stone-900">
                      Face-led styling signal
                    </p>
                    <p className="mt-2 leading-relaxed">
                      {bodyCard.profile.wardrobeLane === "boys"
                        ? "Menswear-oriented catalog lane"
                        : "Womenswear-oriented catalog lane"}{" "}
                      · gender model confidence ~
                      {bodyCard.profile.genderConfidencePct}% · age band{" "}
                      {bodyCard.profile.ageLane === "kids"
                        ? "kids / teen"
                        : "adults"}{" "}
                      (~{bodyCard.profile.ageConfidencePct}%).
                    </p>
                    <p className="mt-2 text-stone-600">{bodyCard.profile.summary}</p>
                  </div>
                )}

                <ul className="mt-3 list-inside list-disc text-sm text-stone-600">
                  {bodyCard.recs.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {bodyCard.products.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {bodyCard.products.map((p) => (
                      <Link
                        key={p.id}
                        href={`/shop/${p.id}`}
                        aria-label={`View details for ${p.name}`}
                        className="overflow-hidden rounded-lg border border-stone-200 bg-stone-50"
                      >
                        <div
                          className="relative w-full overflow-hidden bg-stone-100"
                          style={{ aspectRatio: "1 / 1" }}
                        >
                          {productDisplayImage(p) ? (
                            /* eslint-disable-next-line @next/next/no-img-element -- image may come from external catalog */
                            <img
                              src={productDisplayImage(p)!}
                              alt={p.name}
                              className="absolute inset-0 h-full w-full object-cover"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center text-xs text-stone-500">
                              No image
                            </div>
                          )}
                        </div>
                        <div className="p-2 text-xs">
                          <p className="font-medium text-stone-900">{p.name}</p>
                          <p className="text-stone-500">{p.color}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
