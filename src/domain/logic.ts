import {
  MAX_GIF_BYTES,
  type CircularChar,
  type FaceBox,
  type FrameSize,
  type OverlayPlacement,
} from './types';

/**
 * 笑い男フィルターの純粋な座標変換・配置・検証ロジック（spec.md 参照）。
 * カメラや検出器に依存しないため、実機なしで単体テストできる。
 */

/** 検出器の生の検出結果（MediaPipe等の形式に寄せた最小形）。 */
export interface RawDetection {
  boundingBox?: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
}

/** 生の検出結果を顔矩形の一覧に変換する。不正な矩形は除外する。 */
export function normalizeDetections(detections: RawDetection[]): FaceBox[] {
  const faces: FaceBox[] = [];
  for (const detection of detections) {
    const box = detection.boundingBox;
    if (!box) continue;
    const { originX, originY, width, height } = box;
    if (![originX, originY, width, height].every(Number.isFinite)) continue;
    if (width <= 0 || height <= 0) continue;
    faces.push({ x: originX, y: originY, width, height });
  }
  return faces;
}

/**
 * 顔矩形からロゴ／GIFの配置を求める。
 * キャップと回転テキストまで含めて顔を覆うため、一辺は顔の長辺の2.2倍とし、
 * 中心は顔中心より少し上（キャップ分）に置く。
 */
export function computeOverlayPlacement(face: FaceBox): OverlayPlacement {
  const size = Math.max(face.width, face.height) * 2.2;
  const centerX = face.x + face.width / 2;
  const centerY = face.y + face.height / 2 - size * 0.06;
  return { x: centerX - size / 2, y: centerY - size / 2, size };
}

/**
 * 配置を、鏡像表示（左右反転）した画面上の割合（%）に変換する。
 * GIFを img 要素で重ねるときに使う。left/top/width はコンテナに対する%。
 */
export function placementToPercent(
  placement: OverlayPlacement,
  frame: FrameSize,
): { left: number; top: number; width: number } {
  return {
    left: ((frame.width - placement.x - placement.size) / frame.width) * 100,
    top: (placement.y / frame.height) * 100,
    width: (placement.size / frame.width) * 100,
  };
}

/** 回転テキストの角度（ラジアン）。periodMs で1周する。 */
export function rotationAngle(timestampMs: number, periodMs = 12000): number {
  const progress = (timestampMs % periodMs) / periodMs;
  return progress * Math.PI * 2;
}

/** テキストを円周上に等間隔で配置する。各文字は接線方向に回転する。 */
export function circularTextPositions(
  text: string,
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
): CircularChar[] {
  const chars = [...text];
  return chars.map((char, index) => {
    const angle = startAngle + (index / chars.length) * Math.PI * 2;
    return {
      char,
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      rotation: angle + Math.PI / 2,
    };
  });
}

/** GIFファイルの検証。問題があれば理由を、なければ null を返す。 */
export function validateGifFile(file: { type: string; size: number }): string | null {
  if (file.type !== 'image/gif') {
    return 'GIFファイル（.gif）を選んでください。';
  }
  if (file.size > MAX_GIF_BYTES) {
    return `GIFファイルが大きすぎます（上限 ${MAX_GIF_BYTES / 1024 / 1024}MB）。`;
  }
  if (file.size === 0) {
    return '空のファイルは使えません。';
  }
  return null;
}

/** カメラ取得エラーの名前から、利用者向けの理由文を作る。 */
export function cameraErrorMessage(errorName: string): string {
  switch (errorName) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'カメラの使用が許可されませんでした。ブラウザのサイト設定でカメラを許可してから、もう一度お試しください。';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return '使えるカメラが見つかりませんでした。カメラが接続されているか確認してください。';
    case 'NotReadableError':
      return 'カメラを開けませんでした。他のアプリがカメラを使っていないか確認してください。';
    default:
      return 'カメラを開始できませんでした。ブラウザとカメラの状態を確認して、もう一度お試しください。';
  }
}

/** このブラウザでカメラ（getUserMedia）が使えるか。 */
export function isCameraSupported(nav: { mediaDevices?: { getUserMedia?: unknown } }): boolean {
  return typeof nav.mediaDevices?.getUserMedia === 'function';
}
