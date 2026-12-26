/** [올해의 어워즈] 미리보기와 내려받는 파일에 같은 원본 픽셀과 좌표 사용 */
import type { Area } from 'react-easy-crop';

import { photoPosition, POSTER } from '@/constants/awards';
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

// 빛의계승자체로 렌더링한 480×96 무손실 이미지. 부문 순서가 바뀌어도 포스터의 상 이름은 그대로 매칭한다.
export const badgeNames = [
  '음식 소비 만남 노래 사건 감정 여행 장소 사람',
  '영화 드라마 책 공연 콘텐츠 글귀 전시 앨범 웹툰 구독',
  '최애 차애 도파민 밈 사진 입덕 과소비 굿즈 직캠',
  '도전 성장 추억 사랑 후회 행복 감동 성공 실패',
  '동아리 프로젝트 학점 성적 강의 수업 과제 팀플 축제 학식 대외활동 인턴',
  '부서 회식 동료 성과 출근룩 점심 휴가 꿀템 워크숍 야근',
].flatMap((row) => row.split(' '));

export function drawPoster(
  canvas: HTMLCanvasElement,
  stage: HTMLImageElement,
  badges: HTMLImageElement,
  slots: TAwardSlot[],
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('포스터를 그릴 수 없어요.');
  ctx.drawImage(stage, 0, 0, POSTER.width, POSTER.height);
  const badge = (row: number, x: number, y: number) => {
    if (row < 0) throw new Error('시상 부문 이미지가 없어요.');
    ctx.drawImage(badges, 0, 96 * row, 480, 96, x, y, 480, 96);
  };
  slots.forEach(({ name, photo }, index) => {
    const { x, y } = photoPosition(index);
    if (photo) ctx.drawImage(photo.image, x, y);
    // 부문 이름 뒤의 여섯 줄은 빈칸에 남기는 월계수, 마지막 줄은 하단 서명이다.
    badge(name ? badgeNames.indexOf(name) : badgeNames.length + index, x, y - 102);
  });
  badge(badgeNames.length + slots.length, 300, 1786);
  ctx.fillStyle = '#ecd4a1';
  ctx.fillRect(165, 1833, 135, 1);
  ctx.fillRect(780, 1833, 135, 1);
}
