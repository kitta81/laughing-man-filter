import { describe, expect, it } from 'vitest';
import {
  cameraErrorMessage,
  circularTextPositions,
  computeOverlayPlacement,
  isCameraSupported,
  normalizeDetections,
  placementToPercent,
  rotationAngle,
  validateGifFile,
} from './logic';
import { MAX_GIF_BYTES } from './types';

describe('normalizeDetections', () => {
  it('複数の顔をそのまま変換する', () => {
    const faces = normalizeDetections([
      { boundingBox: { originX: 10, originY: 20, width: 100, height: 120 } },
      { boundingBox: { originX: 300, originY: 40, width: 80, height: 90 } },
    ]);
    expect(faces).toEqual([
      { x: 10, y: 20, width: 100, height: 120 },
      { x: 300, y: 40, width: 80, height: 90 },
    ]);
  });

  it('boundingBox がない検出・不正な矩形は除外する', () => {
    const faces = normalizeDetections([
      {},
      { boundingBox: { originX: Number.NaN, originY: 0, width: 10, height: 10 } },
      { boundingBox: { originX: 0, originY: 0, width: 0, height: 10 } },
      { boundingBox: { originX: 0, originY: 0, width: 10, height: -5 } },
      { boundingBox: { originX: 1, originY: 2, width: 30, height: 40 } },
    ]);
    expect(faces).toEqual([{ x: 1, y: 2, width: 30, height: 40 }]);
  });

  it('検出ゼロなら空配列', () => {
    expect(normalizeDetections([])).toEqual([]);
  });
});

describe('computeOverlayPlacement', () => {
  it('顔の長辺の2.2倍の正方形を顔中心（少し上）に置く', () => {
    const placement = computeOverlayPlacement({ x: 100, y: 100, width: 100, height: 100 });
    expect(placement.size).toBeCloseTo(220);
    expect(placement.x).toBeCloseTo(150 - 110);
    expect(placement.y).toBeCloseTo(150 - 220 * 0.06 - 110);
  });

  it('縦長の顔では高さを基準にする', () => {
    const placement = computeOverlayPlacement({ x: 0, y: 0, width: 50, height: 100 });
    expect(placement.size).toBeCloseTo(220);
  });
});

describe('placementToPercent', () => {
  it('鏡像表示に合わせて左右を反転した割合になる', () => {
    const percent = placementToPercent({ x: 0, y: 50, size: 100 }, { width: 400, height: 200 });
    // 元映像の左端は、鏡像表示では右側（left 75%）になる
    expect(percent.left).toBeCloseTo(75);
    expect(percent.top).toBeCloseTo(25);
    expect(percent.width).toBeCloseTo(25);
  });

  it('中央の配置は反転しても中央になる', () => {
    const percent = placementToPercent({ x: 150, y: 50, size: 100 }, { width: 400, height: 200 });
    expect(percent.left).toBeCloseTo(37.5);
  });
});

describe('rotationAngle', () => {
  it('周期の開始で0、半周期でπ、1周期で0に戻る', () => {
    expect(rotationAngle(0)).toBe(0);
    expect(rotationAngle(6000)).toBeCloseTo(Math.PI);
    expect(rotationAngle(12000)).toBe(0);
  });

  it('周期を指定できる', () => {
    expect(rotationAngle(250, 1000)).toBeCloseTo(Math.PI / 2);
  });
});

describe('circularTextPositions', () => {
  it('文字数分の位置を返し、全て半径上に乗る', () => {
    const positions = circularTextPositions('ABCD', 100, 100, 50, 0);
    expect(positions).toHaveLength(4);
    for (const position of positions) {
      expect(Math.hypot(position.x - 100, position.y - 100)).toBeCloseTo(50);
    }
    expect(positions[0]).toMatchObject({ char: 'A', x: 150, y: 100 });
    expect(positions[0]?.rotation).toBeCloseTo(Math.PI / 2);
  });

  it('開始角度で全体が回転する', () => {
    const positions = circularTextPositions('AB', 0, 0, 10, Math.PI / 2);
    expect(positions[0]?.x).toBeCloseTo(0);
    expect(positions[0]?.y).toBeCloseTo(10);
  });
});

describe('validateGifFile', () => {
  it('上限以内のGIFは通る', () => {
    expect(validateGifFile({ type: 'image/gif', size: 1024 })).toBeNull();
    expect(validateGifFile({ type: 'image/gif', size: MAX_GIF_BYTES })).toBeNull();
  });

  it('GIF以外は理由を返す', () => {
    expect(validateGifFile({ type: 'image/png', size: 1024 })).toContain('GIF');
  });

  it('大きすぎるGIFは理由を返す', () => {
    expect(validateGifFile({ type: 'image/gif', size: MAX_GIF_BYTES + 1 })).toContain(
      '大きすぎます',
    );
  });

  it('空ファイルは理由を返す', () => {
    expect(validateGifFile({ type: 'image/gif', size: 0 })).toContain('空');
  });
});

describe('cameraErrorMessage', () => {
  it('権限拒否の理由を返す', () => {
    expect(cameraErrorMessage('NotAllowedError')).toContain('許可されませんでした');
    expect(cameraErrorMessage('SecurityError')).toContain('許可されませんでした');
  });

  it('カメラなしの理由を返す', () => {
    expect(cameraErrorMessage('NotFoundError')).toContain('見つかりませんでした');
    expect(cameraErrorMessage('OverconstrainedError')).toContain('見つかりませんでした');
  });

  it('使用中の理由を返す', () => {
    expect(cameraErrorMessage('NotReadableError')).toContain('開けませんでした');
  });

  it('未知のエラーは汎用の理由を返す', () => {
    expect(cameraErrorMessage('AbortError')).toContain('開始できませんでした');
  });
});

describe('isCameraSupported', () => {
  it('getUserMedia があれば対応', () => {
    expect(isCameraSupported({ mediaDevices: { getUserMedia: () => undefined } })).toBe(true);
  });

  it('mediaDevices がなければ未対応', () => {
    expect(isCameraSupported({})).toBe(false);
    expect(isCameraSupported({ mediaDevices: {} })).toBe(false);
  });
});
