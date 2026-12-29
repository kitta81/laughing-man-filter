import { describe, expect, it, vi } from 'vitest';
import { LOGO_TEXT } from '../domain/types';
import { drawLaughingManLogo } from './laughingManLogo';

function fakeContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
  };
}

describe('drawLaughingManLogo', () => {
  it('顔・帽子・ヘッドホン・目・口と回転テキスト全文字を描く', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(
      ctx as unknown as CanvasRenderingContext2D,
      { x: 10, y: 20, size: 200 },
      0.5,
    );
    // 円弧: 顔・帽子・ヘッドホンバンド・目2つ・口
    expect(ctx.arc).toHaveBeenCalledTimes(6);
    // 楕円: 帽子のつば・イヤーパッド2つ
    expect(ctx.ellipse).toHaveBeenCalledTimes(3);
    expect(ctx.fillText).toHaveBeenCalledTimes([...LOGO_TEXT].length);
    expect(ctx.fillText).toHaveBeenCalledWith('I', 0, 0);
  });

  it('角度が変わるとテキストの配置が回転する', () => {
    const first = fakeContext();
    const second = fakeContext();
    const placement = { x: 0, y: 0, size: 200 };
    drawLaughingManLogo(first as unknown as CanvasRenderingContext2D, placement, 0);
    drawLaughingManLogo(second as unknown as CanvasRenderingContext2D, placement, Math.PI);
    expect(first.translate.mock.calls[0]).not.toEqual(second.translate.mock.calls[0]);
  });
});
