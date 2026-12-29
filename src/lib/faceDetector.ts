import { normalizeDetections } from '../domain/logic';
import type { FaceBox } from '../domain/types';

/**
 * 顔検出器の差し替え可能なインターフェース。
 * ライブラリ固有の型はこのファイルの外に出さない（乗り換え・廃棄を1ファイルで済ませるため）。
 */
export interface FaceDetectorAdapter {
  /** 映像フレームから顔矩形の一覧を検出する。timestampMs は単調増加させること。 */
  detect(video: HTMLVideoElement, timestampMs: number): FaceBox[];
  /** 検出器のリソースを解放する。 */
  close(): void;
}

/**
 * MediaPipe Tasks Vision のバージョン。package.json の依存と揃えること
 * （WASMランタイムを jsDelivr CDN からこのバージョンで取得するため）。
 */
export const MEDIAPIPE_VERSION = '1.5.0';

/** WASMランタイムの取得元（jsDelivr CDN）。 */
export const MEDIAPIPE_WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;

/** BlazeFace short-range モデルの取得元（Google の mediapipe-models）。 */
export const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

/**
 * MediaPipe FaceDetector を作る。ライブラリはカメラ開始時にだけ動的importする。
 * 映像はブラウザ内で処理され、CDNへはランタイム／モデル取得のリクエストのみが発生する。
 */
export async function createMediaPipeFaceDetector(): Promise<FaceDetectorAdapter> {
  const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  const detector = await FaceDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'GPU' },
    runningMode: 'VIDEO',
    minDetectionConfidence: 0.5,
  });
  return {
    detect(video, timestampMs) {
      const result = detector.detectForVideo(video, timestampMs);
      return normalizeDetections(result.detections);
    },
    close() {
      detector.close();
    },
  };
}
