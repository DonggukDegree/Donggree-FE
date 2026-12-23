/**
 * [졸업 판정] 달성률 진행 바
 * 학업 리포트 요약에서 졸업까지의 달성률(%)을 보여 준다. 스크롤로 화면에 들어올 때 채워지는 연출을 위해
 * animate 플래그를 부모(화면)에서 받는다.
 */
import { PROGRESS_GRADIENT } from '@/constants/progress';

interface IProgressBarProps {
  progress: number;
  animate?: boolean;
}

export default function ProgressBar({ progress, animate = true }: IProgressBarProps) {
  const clampedProgress = Math.round(Math.min(100, Math.max(0, progress)));

  return (
    <div className="w-full bg-primary-30 rounded-full h-6 lg:h-5 redesign:h-2.5 relative overflow-hidden">
      <div
        className="h-full rounded-full"
        style={{
          width: animate ? `${clampedProgress}%` : '0%',
          background: PROGRESS_GRADIENT,
          transition: 'width 1s ease-out',
        }}
      />
    </div>
  );
}
