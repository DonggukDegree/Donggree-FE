/** [올해의 어워즈] 미리보기와 내려받는 파일에 같은 원본 픽셀과 좌표 사용 */
import type { Area } from 'react-easy-crop';

import { DEFAULT_AWARDS, photoPosition, POSTER } from '@/constants/awards';
import type { TAwardSlot } from '@/types/awards/TAwards';

export function cropPhoto(source: HTMLImageElement, area: Area) {
  const image = document.createElement('canvas');
  image.width = POSTER.photoWidth;
  image.height = POSTER.photoHeight;
  const ctx = image.getContext('2d');
  if (!ctx) throw new Error('이미지를 처리할 수 없어요.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, image.width, image.height);
  return image;
}

// 상 이름 양쪽 월계수
function laurel(ctx: CanvasRenderingContext2D, x: number, y: number, direction: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction, 1);
  ctx.strokeStyle = ctx.fillStyle = '#f3cf83';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(4, 29);
  ctx.quadraticCurveTo(-31, 6, -9, -28);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 7;
    ctx.save();
    ctx.translate(4 - 70 * t + 57 * t * t, 29 - 46 * t - 11 * t * t);
    ctx.rotate(Math.atan2(-46 - 22 * t, -70 + 114 * t));
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(5, side * 5, 7, 2.6, side * 0.76, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawPoster(canvas: HTMLCanvasElement, stage: HTMLImageElement, slots: TAwardSlot[]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('포스터를 그릴 수 없어요.');
  ctx.drawImage(stage, 0, 0, POSTER.width, POSTER.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 43px "Heir of Light", serif';
  slots.forEach(({ name, photo }, index) => {
    const { x, y } = photoPosition(index);
    if (photo) ctx.drawImage(photo.image, x, y);
    const center = x + POSTER.photoWidth / 2;
    // 빈 칸도 기본 부문과 같은 간격으로 양쪽 월계수를 남긴다.
    const label = '올해의 ' + (name || DEFAULT_AWARDS[index]);
    const margin = Math.min(165, ctx.measureText(label).width / 2) + 31;
    for (const side of [-1, 1]) laurel(ctx, center + side * margin, y - 54, -side);
    if (!name) return;
    ctx.fillStyle = '#fff2d4';
    ctx.fillText(label, center, y - 51, 330);
  });
  ctx.font = '400 27px "Heir of Light", serif';
  ctx.fillStyle = '#ecd4a1';
  ctx.fillText('@donggree.site', 540, 1834);
  ctx.fillRect(165, 1833, 239, 1);
  ctx.fillRect(676, 1833, 239, 1);
}
