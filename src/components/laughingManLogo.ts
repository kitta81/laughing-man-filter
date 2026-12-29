import { circularTextPositions } from '../domain/logic';
import { LOGO_TEXT, type OverlayPlacement } from '../domain/types';

/**
 * 笑い男風ロゴの自作描画（公式画像は使わない）。
 * 帽子＋ヘッドホン＋目と口＋周囲を回転するテキストを Canvas に描く。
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

  // 顔（白い円）
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = size * 0.012;
  ctx.strokeStyle = '#1a1a1a';
  ctx.stroke();

  // 帽子（青いキャップとつば）
  ctx.beginPath();
  ctx.arc(centerX, centerY - radius * 0.34, radius * 0.62, Math.PI, 0);
  ctx.fillStyle = '#2b50c8';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(centerX, centerY - radius * 0.34, radius * 0.78, radius * 0.13, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#1e3a96';
  ctx.fill();

  // ヘッドホン（両耳のイヤーパッドとバンド）
  ctx.beginPath();
  ctx.arc(centerX, centerY, radius * 0.8, Math.PI * 1.05, Math.PI * 1.95);
  ctx.lineWidth = size * 0.045;
  ctx.strokeStyle = '#2b50c8';
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(
      centerX + side * radius * 0.74,
      centerY + radius * 0.08,
      radius * 0.14,
      radius * 0.24,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = '#2b50c8';
    ctx.fill();
  }

  // 目（点）と口（笑い）
  ctx.fillStyle = '#1a1a1a';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(
      centerX + side * radius * 0.28,
      centerY + radius * 0.02,
      radius * 0.055,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(centerX, centerY + radius * 0.16, radius * 0.34, Math.PI * 0.15, Math.PI * 0.85);
  ctx.lineWidth = size * 0.02;
  ctx.strokeStyle = '#1a1a1a';
  ctx.stroke();

  // 周囲を回転するテキスト
  ctx.fillStyle = '#1a1a1a';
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
