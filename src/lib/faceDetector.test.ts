import { describe, expect, it, vi } from 'vitest';

const detectForVideo = vi.fn(() => ({
  detections: [
    { boundingBox: { originX: 1, originY: 2, width: 30, height: 40 } },
    { boundingBox: { originX: 50, originY: 60, width: 20, height: 20 } },
    {},
  ],
}));
const close = vi.fn();
const createFromOptions = vi.fn(async () => ({ detectForVideo, close }));
const forVisionTasks = vi.fn(async () => ({ vision: true }));

vi.mock('@mediapipe/tasks-vision', () => ({
  FaceDetector: { createFromOptions },
  FilesetResolver: { forVisionTasks },
}));

import {
  createMediaPipeFaceDetector,
  FACE_MODEL_URL,
  MEDIAPIPE_VERSION,
  MEDIAPIPE_WASM_URL,
} from './faceDetector';

describe('createMediaPipeFaceDetector', () => {
  it('CDNのWASMとモデルで検出器を作り、顔矩形を返す', async () => {
    const adapter = await createMediaPipeFaceDetector();
    expect(forVisionTasks).toHaveBeenCalledWith(MEDIAPIPE_WASM_URL);
    expect(MEDIAPIPE_WASM_URL).toContain(MEDIAPIPE_VERSION);
    expect(createFromOptions).toHaveBeenCalledWith(
      { vision: true },
      expect.objectContaining({
        baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
      }),
    );
    const video = document.createElement('video');
    const faces = adapter.detect(video, 1234);
    expect(detectForVideo).toHaveBeenCalledWith(video, 1234);
    expect(faces).toEqual([
      { x: 1, y: 2, width: 30, height: 40 },
      { x: 50, y: 60, width: 20, height: 20 },
    ]);
    adapter.close();
    expect(close).toHaveBeenCalledTimes(1);
  });
});
