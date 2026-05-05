import {
  DrawingUtils,
  FaceLandmarker,
  FilesetResolver,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";

export class StyleDetector {
  faceLandmarker: FaceLandmarker | null = null;

  poseLandmarker: PoseLandmarker | null = null;

  isLoaded = false;

  vision: Awaited<
    ReturnType<typeof FilesetResolver.forVisionTasks>
  > | null = null;

  async init() {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
    );

    this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU",
      },
      outputFaceBlendshapes: true,
      runningMode: "IMAGE",
    });

    this.poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        delegate: "GPU",
      },
      runningMode: "IMAGE",
    });

    this.vision = vision;
    this.isLoaded = true;
  }

  getDrawingUtils(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2d context unavailable");
    }
    return new DrawingUtils(ctx);
  }

  async analyzeImage(imageElement: HTMLImageElement) {
    if (!this.isLoaded) {
      await this.init();
    }
    if (!this.faceLandmarker || !this.poseLandmarker) {
      throw new Error("Landmarkers not ready");
    }

    const faceResult = await this.faceLandmarker.detect(imageElement);
    const poseResult = await this.poseLandmarker.detect(imageElement);

    return {
      face: faceResult,
      pose: poseResult,
    };
  }

  async analyzeStream(videoElement: HTMLVideoElement) {
    if (!this.faceLandmarker || !this.poseLandmarker) {
      await this.init();
    }
    if (!this.faceLandmarker || !this.poseLandmarker) {
      throw new Error("Landmarkers not ready");
    }

    this.faceLandmarker.setOptions({ runningMode: "VIDEO" });
    this.poseLandmarker.setOptions({ runningMode: "VIDEO" });

    const startTimeMs = performance.now();
    const faceResult = await this.faceLandmarker.detectForVideo(
      videoElement,
      startTimeMs,
    );
    const poseResult = await this.poseLandmarker.detectForVideo(
      videoElement,
      startTimeMs,
    );

    return {
      face: faceResult,
      pose: poseResult,
    };
  }
}
