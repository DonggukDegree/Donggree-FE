/**
 * [동아리] 상세 사진과 목록 배너의 좌우 화살표
 * 평소에는 숨기고, 손을 댔을 때(useTouchReveal) 잠깐, PC에서는 마우스를 올리거나 키보드로 포커스했을 때 보여준다.
 * 마우스를 올린 것을 알 수 있도록 감싸는 요소에 group/slides를 단다.
 */
interface IClubSlideArrowProps {
  direction: 'prev' | 'next';
  label: string;
  isShown: boolean;
  isReady: boolean;
  onClick: () => void;
  className?: string;
}

export default function ClubSlideArrow({
  direction,
  label,
  isShown,
  isReady,
  onClick,
  className = '',
}: IClubSlideArrowProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-coolgray-90 shadow transition-opacity duration-200 focus-visible:pointer-events-auto focus-visible:opacity-100 group-hover/slides:pointer-events-auto group-hover/slides:opacity-100 ${
        isShown ? 'opacity-100' : 'opacity-0'
      } ${isReady ? '' : 'pointer-events-none'} ${className}`}
    >
      {direction === 'prev' ? '‹' : '›'}
    </button>
  );
}
