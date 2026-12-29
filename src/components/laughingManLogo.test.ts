import { describe, expect, it, vi } from 'vitest';
import { LOGO_TEXT } from '../domain/types';
import { drawLaughingManLogo } from './laughingManLogo';

const NAVY = '#1a2f6e';

function fakeContext() {
  const fillStyles: string[] = [];
  const strokeStyles: string[] = [];
  let fillStyle = '';
  let strokeStyle = '';
  const ctx = {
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
    fillStyles,
    strokeStyles,
    lineWidth: 0,
    lineCap: '',
    font: '',
    textAlign: '',
    textBaseline: '',
  };
  Object.defineProperty(ctx, 'fillStyle', {
    get: () => fillStyle,
    set: (value: string) => {
      fillStyle = value;
      fillStyles.push(value);
    },
  });
  Object.defineProperty(ctx, 'strokeStyle', {
    get: () => strokeStyle,
    set: (value: string) => {
      strokeStyle = value;
      strokeStyles.push(value);
    },
  });
  return ctx;
}

describe('drawLaughingManLogo', () => {
  it('顔・帽子・笑い目・口と回転テキスト全文字を描く', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(
      ctx as unknown as CanvasRenderingContext2D,
      { x: 10, y: 20, size: 200 },
      0.5,
    );
    // 円弧: 顔・帽子のボタン・笑い目2つ
    expect(ctx.arc).toHaveBeenCalledTimes(4);
    // 楕円: 帽子のドーム・鍔・大きく開いた口（ヘッドホンのイヤーパッドは描かない）
    expect(ctx.ellipse).toHaveBeenCalledTimes(3);
    expect(ctx.fillText).toHaveBeenCalledTimes([...LOGO_TEXT].length);
    expect(ctx.fillText).toHaveBeenCalledWith('I', 0, 0);
  });

  it('ヘッドホンのバンドとイヤーパッドを描かない', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    // 中心 (110, 120)・半径100。旧ヘッドホンバンドは中心から半径80の円弧だった
    const arcRadii = ctx.arc.mock.calls.map((call) => call[2]);
    expect(arcRadii).not.toContain(80);
    // 旧イヤーパッドは中心から左右74・下8の位置の楕円だった。楕円は中心x=110のもののみ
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

  it('帽子の鍔は顔の横幅より外へ長く横に張り出す', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    const [dome, brim] = ctx.ellipse.mock.calls;
    // ドーム: 上半分の楕円（π〜2π）
    expect(dome[5]).toBe(Math.PI);
    expect(dome[6]).toBe(Math.PI * 2);
    // 鍔: 顔の半径72・回転テキストの円92より横に長く（96）、全周（0〜2π）の楕円。
    // 下半分だけの平たい楕円は先端が尖って薄くなり、回転テキストに埋もれて張り出て見えなかった
    expect(brim[0]).toBe(110);
    expect(brim[1]).toBe(88);
    expect(brim[2]).toBe(96);
    expect(brim[3]).toBeCloseTo(14);
    expect(brim[4]).toBe(0);
    expect(brim[5]).toBe(0);
    expect(brim[6]).toBe(Math.PI * 2);
    expect(brim[2]).toBeGreaterThan(72);
    expect(brim[2]).toBeGreaterThan(92);
    expect(brim[2]).toBeGreaterThan(dome[2]);
    expect(brim[3]).toBeLessThan(brim[2] / 4);
    // 顔の最大半幅72の位置でも厚み（縦方向の幅）が十分ある
    const thicknessAtFaceEdge = 2 * brim[3] * Math.sqrt(1 - (72 / brim[2]) ** 2);
    expect(thicknessAtFaceEdge).toBeGreaterThan(15);
  });

  it('口は大きく開いた笑い口として塗りつぶして描く', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    const mouth = ctx.ellipse.mock.calls[2];
    // 口: 中心 (110, 140)・横半径44・縦半径34の下半分。顔の横幅144に対して幅88と大きい
    expect(mouth).toEqual([110, 140, 44, 34, 0, 0, Math.PI]);
    expect(mouth[2] * 2).toBeGreaterThan(72);
    // 開いた口として塗りつぶす（顔・ドーム・鍔・ボタン・口で fill が呼ばれる）
    expect(ctx.fill.mock.calls.length).toBeGreaterThanOrEqual(5);
  });

  it('配色は白地＋紺色のラインで、青い塗りつぶしや黒いラインを使わない', () => {
    const ctx = fakeContext();
    drawLaughingManLogo(ctx as unknown as CanvasRenderingContext2D, { x: 10, y: 20, size: 200 }, 0);
    expect(ctx.fillStyles).toContain('#ffffff');
    expect(ctx.fillStyles).toContain(NAVY);
    expect(ctx.fillStyles).not.toContain('#2b50c8');
    expect(ctx.fillStyles).not.toContain('#1e3a96');
    expect(ctx.fillStyles).not.toContain('#1a1a1a');
    expect(ctx.strokeStyles.length).toBeGreaterThan(0);
    for (const style of ctx.strokeStyles) {
      expect(style).toBe(NAVY);
    }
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
