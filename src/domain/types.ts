/** カメラ映像（フレーム）内の顔の矩形。単位は映像のピクセル。 */
export interface FaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 映像フレームの大きさ（ピクセル）。 */
export interface FrameSize {
  width: number;
  height: number;
}

/** ロゴ／GIFを重ねる正方形の配置。x, y は左上、size は一辺（ピクセル）。 */
export interface OverlayPlacement {
  x: number;
  y: number;
  size: number;
}

/** 円周上に配置する1文字分の位置と回転。 */
export interface CircularChar {
  char: string;
  x: number;
  y: number;
  rotation: number;
}

/** カメラの状態。 */
export type CameraStatus = 'idle' | 'starting' | 'running' | 'error';

/** ロゴ周囲を回転するテキスト（自作描画ロゴの一部）。 */
export const LOGO_TEXT = "I thought what I'd do was, I'd pretend I was one of those deaf-mutes";

/** アップロードできるGIFの上限サイズ（バイト）。 */
export const MAX_GIF_BYTES = 10 * 1024 * 1024;
