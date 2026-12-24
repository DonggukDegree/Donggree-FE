/**
 * [동글맵] 모바일 장소 목록 시트 맨 위 버튼 줄 (북마크·장소 등록·학교)
 * 작은 화면에서 지도를 가리지 않도록 지도 위 버튼 대신 시트에 가로로 펼쳐 둔다. PC는 지도 오른쪽 버튼을 그대로 쓴다.
 */
import type { ReactNode } from 'react';

import Bookmark from '@/assets/icons/bookmark.svg?react';
import Plus from '@/assets/icons/plus.svg?react';
import School from '@/assets/icons/school.svg?react';

interface IPlaceListActionsProps {
  bookmarkOnly: boolean;
  onToggleBookmarks: () => void;
  onRegister: () => void;
  onMoveToCampus: () => void;
}

const IDLE_CLASS = 'border-coolgray-30 bg-white text-coolgray-90';

export default function PlaceListActions({
  bookmarkOnly,
  onToggleBookmarks,
  onRegister,
  onMoveToCampus,
}: IPlaceListActionsProps) {
  return (
    <>
      <ActionButton
        label="북마크"
        icon={<Bookmark aria-hidden="true" className={`h-5 w-5 ${bookmarkOnly ? 'fill-current' : ''}`} />}
        isPressed={bookmarkOnly}
        onClick={onToggleBookmarks}
        className={bookmarkOnly ? 'border-primary-60 bg-primary-30 text-primary-90' : IDLE_CLASS}
      />
      <ActionButton
        label="장소 등록"
        icon={<Plus aria-hidden="true" className="h-5 w-5" />}
        onClick={onRegister}
        className="border-primary-60 bg-primary-60 text-white"
      />
      <ActionButton
        label="학교"
        icon={<School aria-hidden="true" className="h-5 w-5" />}
        onClick={onMoveToCampus}
        className={IDLE_CLASS}
      />
    </>
  );
}

function ActionButton({
  label,
  icon,
  isPressed,
  onClick,
  className,
}: {
  label: string;
  icon: ReactNode;
  isPressed?: boolean;
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={isPressed}
      onClick={onClick}
      className={`flex h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full redesign:rounded-xl border text-button-s whitespace-nowrap ${className}`}
    >
      {icon}
      {label}
    </button>
  );
}
