/**
 * [졸업 판정] 영역별 이수 현황 카드
 * 학업 리포트 중단에 이수구분(공통교양·전공 등)마다 하나씩 놓이는 요약 카드.
 * 달성률·잔여 학점·충족 여부를 보여 준다.
 */
import { useEffect, useState } from 'react';

import { COURSE_LABEL, type TCourseType } from '@/types/course';

interface ICourseSummaryCardProps {
  courseType: TCourseType;
  progress: number;
  remainingCredits: number;
  status: 'PASS' | 'FAIL';
  isVisible?: boolean;
}

export default function CourseSummaryCard({
  courseType,
  progress,
  remainingCredits,
  status,
  isVisible = true,
}: ICourseSummaryCardProps) {
  const clampedProgress = Math.round(Math.min(100, Math.max(0, progress)));
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => setAnimatedProgress(clampedProgress), 100);
    return () => clearTimeout(timer);
  }, [clampedProgress, isVisible]);

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;
  const filledLength = arcLength * (animatedProgress / 100);
  const gradientId = `highlight-${courseType}`;

  // 가로 스크롤 목록 안에 놓이므로 shrink-0으로 카드 폭이 눌리지 않게 한다.
  return (
    <div className="surface-inner shrink-0 border border-primary-60 p-4 @5xl:min-w-28 @5xl:flex-1 @5xl:p-3 @7xl:p-4 flex flex-col gap-4 text-coolgray-90 rounded-sm">
      <p className="text-heading-6 lg:text-heading-5 @5xl:text-heading-6 whitespace-nowrap">
        {COURSE_LABEL[courseType]}
      </p>
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 100 100" className="w-36 h-36 lg:w-50 lg:h-50 @5xl:h-auto @5xl:w-full @5xl:max-w-44">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="white" stopOpacity="0.6" />
              <stop offset="50%" stopColor="white" stopOpacity="0" />
              <stop offset="100%" stopColor="var(--color-primary-90)" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            className="stroke-primary-30"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            style={{ transform: 'rotate(135deg)', transformOrigin: '50% 50%' }}
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            className="stroke-primary-60"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            style={{
              transform: 'rotate(135deg)',
              transformOrigin: '50% 50%',
              transition: 'stroke-dasharray 1s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            style={{
              transform: 'rotate(135deg)',
              transformOrigin: '50% 50%',
              transition: 'stroke-dasharray 1s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
          />
          <text
            x="50"
            y="80"
            textAnchor="middle"
            style={{ fontSize: '12px', fontWeight: 700, fill: 'var(--color-primary-60)' }}
          >
            {animatedProgress}%
          </text>
        </svg>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex justify-between gap-3">
          <span className="text-heading-6 lg:text-heading-5 @5xl:text-button-s @7xl:text-heading-6 whitespace-nowrap">
            잔여 학점
          </span>
          <span className="text-heading-6 lg:text-heading-5 @5xl:text-button-s @7xl:text-heading-6 text-primary-60">
            {remainingCredits}
          </span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-heading-6 lg:text-heading-5 @5xl:text-button-s @7xl:text-heading-6 whitespace-nowrap">
            충족 여부
          </span>
          <span
            className={`text-heading-6 lg:text-heading-5 @5xl:text-button-s @7xl:text-heading-6 font-bold ${status === 'PASS' ? 'text-primary-60' : 'text-coolgray-30'}`}
          >
            {status}
          </span>
        </div>
      </div>
    </div>
  );
}
