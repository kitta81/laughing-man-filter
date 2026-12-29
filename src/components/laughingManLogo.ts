import { circularTextPositions } from '../domain/logic';
import { LOGO_TEXT, type OverlayPlacement } from '../domain/types';

/** 白地＋紺色ラインの配色。顔と帽子は白、輪郭・目・口・テキストは紺色。 */
const WHITE = '#ffffff';
const NAVY = '#1a2f6e';

/**
 * 笑い男風ロゴの自作描画（公式画像は使わない）。
 * 横に長く張り出す鍔の帽子＋笑い目（^^）と大きく開いた笑い口＋
 * 周囲を回転するテキストを、白地＋紺色ラインで Canvas に描く。
 * placement は鏡像表示に合わせた画面座標（左上と一辺）で受け取る。
 */
export function drawLaughingManLogo(
  ctx: CanvasRenderingContext2D,
  placement: OverlayPlacement,
  angle: number,
): void {
  const { x, y, size } = placement;
  const centerX = x + size / 2;
  const centerY = y + size / 2;
  const radius = size / 2;

  ctx.save();

  // 顔（白い円、紺色の輪郭）
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.lineWidth = size * 0.012;
  ctx.strokeStyle = NAVY;
  ctx.stroke();

  // 帽子（ドーム＋顔の横幅より外へ長く横に張り出す鍔）
  const capBaseY = centerY - radius * 0.28;
  // ドーム（上半分の楕円で、顔の上部を覆う。白地に紺色の輪郭）
  ctx.beginPath();
  ctx.ellipse(centerX, capBaseY, radius * 0.56, radius * 0.52, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.lineWidth = size * 0.012;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  // 鍔（顔の半径0.72より横に長い0.88まで張り出す、平たい下半分の楕円）
  ctx.beginPath();
  ctx.ellipse(centerX, capBaseY, radius * 0.88, radius * 0.12, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.stroke();
  // ドーム頂点のボタン
  ctx.beginPath();
  ctx.arc(centerX, capBaseY - radius * 0.52, radius * 0.05, 0, Math.PI * 2);
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.stroke();

  // 笑い目（^^ の形の上向きの弧）
  ctx.lineWidth = size * 0.022;
  ctx.lineCap = 'round';
  ctx.strokeStyle = NAVY;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      centerX + side * radius * 0.28,
      centerY + radius * 0.08,
      radius * 0.11,
      Math.PI * 1.1,
      Math.PI * 1.9,
    );
    ctx.stroke();
  }
  // 大きく開いた笑い口（下半分の楕円を紺色で塗りつぶす）
  ctx.beginPath();
  ctx.ellipse(centerX, centerY + radius * 0.2, radius * 0.44, radius * 0.34, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = NAVY;
  ctx.fill();
  ctx.lineWidth = size * 0.012;
  ctx.stroke();

  // 周囲を回転するテキスト
  ctx.fillStyle = NAVY;
  ctx.font = `bold ${Math.max(8, size * 0.052)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const positions = circularTextPositions(LOGO_TEXT, centerX, centerY, radius * 0.92, angle);
  for (const position of positions) {
    ctx.save();
    ctx.translate(position.x, position.y);
    ctx.rotate(position.rotation);
    ctx.fillText(position.char, 0, 0);
    ctx.restore();
  }

  ctx.restore();
}
