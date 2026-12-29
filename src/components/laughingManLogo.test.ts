import { describe, expect, it, vi } from 'vitest';
import { LOGO_TEXT } from '../domain/types';
import { drawLaughingManLogo } from './laughingManLogo';

function fakeContext() {
  return {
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
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineCap: '',
    font: '',
    textAlign: '',
    textBaseline: '',
  };
}

describe('drawLaughingManLogo', () => {
  it('顔・キャップ・笑い目・口と回転テキスト全文字を描く', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(
      ctx as unknown as CanvasRenderingContext2D,
      { x: 10, y: 20, size: 200 },
      0.5,
    );
    // 円弧: 顔・キャップのボタン・笑い目2つ・口
    expect(ctx.arc).toHaveBeenCalledTimes(5);
    // 楕円: キャップのドームとつばのみ（ヘッドホンのイヤーパッドは描かない）
    expect(ctx.ellipse).toHaveBeenCalledTimes(2);
    expect(ctx.fillText).toHaveBeenCalledTimes([...LOGO_TEXT].length);
    expect(ctx.fillText).toHaveBeenCalledWith('I', 0, 0);
  });

  it('ヘッドホンのバンドとイヤーパッドを描かない', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    // 中心 (110, 120)・半径100。旧ヘッドホンバンドは中心から半径80の円弧だった
    const arcRadii = ctx.arc.mock.calls.map((call) => call[2]);
    expect(arcRadii).not.toContain(80);
    // 旧イヤーパッドは中心から左右74・下8の位置の楕円だった。楕円は中心x=110のキャップのみ
    for (const call of ctx.ellipse.mock.calls) {
      expect(call[0]).toBe(110);
    }
  });

  it('目は点ではなく上向きの弧（笑い目）で描く', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    // 笑い目: 中心 (110±28, 128)・半径11、上半分（π〜2π）の弧を線で描く
    const eyeArcs = ctx.arc.mock.calls.filter((call) => call[2] === 11);
    expect(eyeArcs).toHaveLength(2);
    for (const call of eyeArcs) {
      expect(call[1]).toBe(128);
      expect(call[3]).toBeGreaterThan(Math.PI);
      expect(call[4]).toBeLessThan(Math.PI * 2);
      expect(call[3]).toBeLessThan(call[4]);
    }
    expect(eyeArcs.map((call) => call[0]).sort((a, b) => a - b)).toEqual([82, 138]);
  });

  it('キャップはドームと前に出るつばで描く', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    const [dome, brim] = ctx.ellipse.mock.calls;
    // ドーム: 上半分の楕円（π〜2π）
    expect(dome[5]).toBe(Math.PI);
    expect(dome[6]).toBe(Math.PI * 2);
    // つば: ドームより横に広く、下半分（0〜π）が手前に膨らむ
    expect(brim[2]).toBeGreaterThan(dome[2]);
    expect(brim[5]).toBe(0);
    expect(brim[6]).toBe(Math.PI);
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
