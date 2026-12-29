import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FaceDetectorAdapter } from '../lib/faceDetector';
import { useLaughingManFilter } from './useLaughingManFilter';

function setupStage() {
  const video = document.createElement('video');
  Object.defineProperty(video, 'videoWidth', { value: 640, configurable: true });
  Object.defineProperty(video, 'videoHeight', { value: 480, configurable: true });
  video.play = vi.fn(async () => undefined);
  const canvas = document.createElement('canvas');
  const ctx = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillText: vi.fn(),
  };
  canvas.getContext = vi.fn(() => ctx) as unknown as typeof canvas.getContext;
  const gifLayer = document.createElement('div');
  return {
    refs: {
      videoRef: { current: video },
      canvasRef: { current: canvas },
      gifLayerRef: { current: gifLayer },
    },
    video,
    canvas,
    ctx,
    gifLayer,
  };
}

function fakeStream() {
  const track = { stop: vi.fn() };
  return {
    stream: { getTracks: () => [track] } as unknown as MediaStream,
    track,
  };
}

let rafCallback: FrameRequestCallback | null = null;

beforeEach(() => {
  rafCallback = null;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    rafCallback = callback;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  URL.createObjectURL = vi.fn(() => 'blob:gif-url');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function stepFrame(timestamp: number) {
  const callback = rafCallback;
  rafCallback = null;
  act(() => callback?.(timestamp));
}

describe('useLaughingManFilter', () => {
  it('開始すると検出した全ての顔にロゴを描き、顔数を返す', async () => {
    const { refs, ctx } = setupStage();
    const { stream } = fakeStream();
    const detector: FaceDetectorAdapter = {
      detect: vi.fn(() => [
        { x: 100, y: 80, width: 100, height: 120 },
        { x: 400, y: 90, width: 90, height: 110 },
      ]),
      close: vi.fn(),
    };
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => stream),
        createDetector: vi.fn(async () => detector),
      }),
    );
    await act(async () => result.current.start());
    expect(result.current.status).toBe('running');
    stepFrame(1000);
    expect(result.current.faceCount).toBe(2);
    // 2顔分のロゴ（1顔あたり顔・キャップのボタン・笑い目2つ・口の円弧5つ）が描かれている
    expect(ctx.arc.mock.calls.length).toBeGreaterThanOrEqual(10);
    stepFrame(1016);
    expect(detector.detect).toHaveBeenCalledTimes(2);
  });

  it('GIFを設定するとimg要素で重ね、解除すると消える', async () => {
    const { refs, gifLayer, ctx } = setupStage();
    const { stream } = fakeStream();
    const detector: FaceDetectorAdapter = {
      detect: vi.fn(() => [{ x: 100, y: 80, width: 100, height: 120 }]),
      close: vi.fn(),
    };
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => stream),
        createDetector: vi.fn(async () => detector),
      }),
    );
    act(() => result.current.setGifFile(new File(['gif'], 'face.gif', { type: 'image/gif' })));
    expect(result.current.gifUrl).toBe('blob:gif-url');
    expect(result.current.gifName).toBe('face.gif');
    await act(async () => result.current.start());
    stepFrame(1000);
    expect(gifLayer.childElementCount).toBe(1);
    const img = gifLayer.children[0] as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('blob:gif-url');
    expect(img.style.left).not.toBe('');
    // GIF表示中はロゴを描かない
    expect(ctx.arc).not.toHaveBeenCalled();
    act(() => result.current.clearGif());
    expect(result.current.gifUrl).toBeNull();
    expect(gifLayer.childElementCount).toBe(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:gif-url');
    stepFrame(1016);
    expect(ctx.arc).toHaveBeenCalled();
  });

  it('不正なGIFは理由を返し、差し替え時は古いURLを解放する', () => {
    const { refs } = setupStage();
    const { result } = renderHook(() => useLaughingManFilter(refs));
    act(() => result.current.setGifFile(new File(['png'], 'face.png', { type: 'image/png' })));
    expect(result.current.gifError).toContain('GIF');
    expect(result.current.gifUrl).toBeNull();
    act(() => result.current.setGifFile(new File(['gif'], 'a.gif', { type: 'image/gif' })));
    act(() => result.current.setGifFile(new File(['gif'], 'b.gif', { type: 'image/gif' })));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:gif-url');
    expect(result.current.gifName).toBe('b.gif');
    expect(result.current.gifError).toBeNull();
  });

  it('カメラ権限が拒否されたら理由を表示する', async () => {
    const { refs } = setupStage();
    const denied = new Error('denied');
    denied.name = 'NotAllowedError';
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => {
          throw denied;
        }),
      }),
    );
    await act(async () => result.current.start());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toContain('許可されませんでした');
  });

  it('検出モデルの読み込み失敗ではカメラを止めて理由を表示する', async () => {
    const { refs } = setupStage();
    const { stream, track } = fakeStream();
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => stream),
        createDetector: vi.fn(async () => {
          throw new Error('network');
        }),
      }),
    );
    await act(async () => result.current.start());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toContain('顔検出モデル');
    expect(track.stop).toHaveBeenCalled();
  });

  it('未対応ブラウザではその旨を表示する', async () => {
    const { refs } = setupStage();
    const { result } = renderHook(() => useLaughingManFilter(refs));
    await act(async () => result.current.start());
    expect(result.current.status).toBe('error');
    expect(result.current.error).toContain('対応していません');
  });

  it('停止するとトラックと検出器を解放して待機状態に戻る', async () => {
    const { refs, video } = setupStage();
    const { stream, track } = fakeStream();
    const detector: FaceDetectorAdapter = { detect: vi.fn(() => []), close: vi.fn() };
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => stream),
        createDetector: vi.fn(async () => detector),
      }),
    );
    await act(async () => result.current.start());
    stepFrame(1000);
    act(() => result.current.stop());
    expect(result.current.status).toBe('idle');
    expect(result.current.faceCount).toBe(0);
    expect(track.stop).toHaveBeenCalled();
    expect(detector.close).toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
  });
  it('実行中の再開始は無視し、顔が減るとGIF要素も減る', async () => {
    const { refs, gifLayer } = setupStage();
    const { stream } = fakeStream();
    let faces = [
      { x: 10, y: 10, width: 50, height: 60 },
      { x: 200, y: 10, width: 50, height: 60 },
    ];
    const detector: FaceDetectorAdapter = {
      detect: vi.fn(() => faces),
      close: vi.fn(),
    };
    const getUserMedia = vi.fn(async () => stream);
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia,
        createDetector: vi.fn(async () => detector),
      }),
    );
    act(() => result.current.setGifFile(new File(['gif'], 'face.gif', { type: 'image/gif' })));
    await act(async () => result.current.start());
    await act(async () => result.current.start());
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    stepFrame(1000);
    expect(gifLayer.childElementCount).toBe(2);
    faces = [faces[0]!];
    stepFrame(1016);
    expect(gifLayer.childElementCount).toBe(1);
    expect(result.current.faceCount).toBe(1);
    faces = [];
    stepFrame(1032);
    expect(gifLayer.childElementCount).toBe(0);
  });

  it('映像サイズが未確定のフレームでは検出しない', async () => {
    const { refs, video } = setupStage();
    Object.defineProperty(video, 'videoWidth', { value: 0, configurable: true });
    const { stream } = fakeStream();
    const detector: FaceDetectorAdapter = { detect: vi.fn(() => []), close: vi.fn() };
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => stream),
        createDetector: vi.fn(async () => detector),
      }),
    );
    await act(async () => result.current.start());
    stepFrame(1000);
    expect(detector.detect).not.toHaveBeenCalled();
  });

  it('Errorでない例外でも汎用の理由を表示する', async () => {
    const { refs } = setupStage();
    const { result } = renderHook(() =>
      useLaughingManFilter(refs, {
        getUserMedia: vi.fn(async () => {
          throw 'unknown';
        }),
      }),
    );
    await act(async () => result.current.start());
    expect(result.current.error).toContain('開始できませんでした');
  });

  it('GIF未選択での解除は安全に終わる', () => {
    const { refs } = setupStage();
    const { result } = renderHook(() => useLaughingManFilter(refs));
    act(() => result.current.clearGif());
    expect(result.current.gifUrl).toBeNull();
  });
});
