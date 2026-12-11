/**
 * [졸업 판정] 성적 칩
 * 영역별 상세에서 성적 보기를 켰을 때 과목 학점 옆에 성적(A+, B0 …)을 등급별 색으로 보여 준다.
 * 충족 칩처럼 글자는 진한 색, 배경은 같은 색을 옅게 깐다.
 */
import { getGradeTone, type TGradeTone } from '@/utils/report/gradeTone';

const TONE_STYLE: Record<TGradeTone, string> = {
  blue: 'bg-chip-blue-bg text-chip-blue',
  orange: 'bg-chip-orange-bg text-chip-orange',
  yellow: 'bg-chip-yellow-bg text-chip-yellow',
  brown: 'bg-chip-brown-bg text-chip-brown',
  gray: 'bg-chip-gray-bg text-chip-gray',
  green: 'bg-chip-green-bg text-chip-green',
};

export default function GradeChip({ grade }: { grade: string }) {
  return (
    <span
      className={`shrink-0 whitespace-nowrap rounded-[10px] px-1.5 text-body-xs ${TONE_STYLE[getGradeTone(grade)]}`}
    >
      {grade}
    </span>
  );
}
