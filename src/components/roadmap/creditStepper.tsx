/** [수강 로드맵] 학점 조절(- N학점 +) */
import { MAX_COURSE_CREDITS, MIN_COURSE_CREDITS } from '@/utils/roadmap/requirement';

interface ICreditStepperProps {
  label: string;
  credits: number;
  onChange: (credits: number) => void;
  disabled?: boolean;
  wide?: boolean; // 창 안에서는 입력칸과 같은 폭으로 넓게 보여 준다
}

export default function CreditStepper({
  label,
  credits,
  onChange,
  disabled = false,
  wide = false,
}: ICreditStepperProps) {
  const buttonClass = `h-11 shrink-0 cursor-pointer text-lg disabled:cursor-not-allowed disabled:text-coolgray-30 lg:h-10 ${
    wide ? 'w-14' : 'w-10 max-[359px]:w-8 lg:w-8.5'
  }`;
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex shrink-0 items-center justify-between rounded-md border border-coolgray-20 tabular-nums ${
        disabled ? 'bg-coolgray-10' : 'bg-white'
      } ${wide ? 'w-full py-0.5' : ''}`}
    >
      <button
        type="button"
        aria-label="학점 줄이기"
        disabled={disabled || credits <= MIN_COURSE_CREDITS}
        onClick={() => onChange(credits - 1)}
        className={buttonClass}
      >
        −
      </button>
      <span className={`min-w-10 text-center text-sm font-semibold ${disabled ? 'text-coolgray-60' : ''}`}>
        {credits}학점
      </span>
      <button
        type="button"
        aria-label="학점 늘리기"
        disabled={disabled || credits >= MAX_COURSE_CREDITS}
        onClick={() => onChange(credits + 1)}
        className={buttonClass}
      >
        +
      </button>
    </div>
  );
}
