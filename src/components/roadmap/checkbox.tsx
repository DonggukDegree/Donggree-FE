/**
 * [수강 로드맵] 체크박스
 * 브라우저 기본 체크박스는 PC와 휴대폰에서 색이 달라, 어디서나 같은 주황 바탕에 흰 체크로 직접 그린다.
 */
import type { InputHTMLAttributes } from 'react';

type TCheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

export default function Checkbox({ className = '', ...props }: TCheckboxProps) {
  return (
    <span className={`relative inline-flex h-5 w-5 shrink-0 ${className}`}>
      <input
        {...props}
        type="checkbox"
        className="peer h-full w-full cursor-pointer appearance-none rounded-[5px] border-[1.5px] border-coolgray-30 bg-white checked:border-primary-60 checked:bg-primary-60 disabled:cursor-default"
      />
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="pointer-events-none absolute inset-0 hidden h-full w-full text-white peer-checked:block"
      >
        <path
          d="m5.2 10.4 3.2 3.2 6.4-6.9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
