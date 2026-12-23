/**
 * [공용] 회원 프로필 이미지. 사진을 올리는 대신 성장 단계(1~4) 캐릭터를 보여준다.
 * 새 디자인이고 그림 주소(VITE_PAGE_ICON_URL)가 있을 때만 캐릭터를 쓰고, 단계를 모르거나 탈퇴한 회원은 기본 아바타를 쓴다.
 */
import UserThumb from '@/assets/profile/userThumb.svg?react';
import { HAS_PAGE_ICON, PAGE_ICON_URL } from '@/constants/pageIcon';

interface IMemberAvatarProps {
  stage: number | null | undefined;
  className: string;
}

export default function MemberAvatar({ stage, className }: IMemberAvatarProps) {
  if (!HAS_PAGE_ICON || !stage) return <UserThumb aria-hidden="true" className={`shrink-0 ${className}`} />;
  return (
    <img
      src={`${PAGE_ICON_URL}/profile-${stage}.webp`}
      alt=""
      draggable={false}
      className={`shrink-0 rounded-full bg-primary-30 object-cover ${className}`}
    />
  );
}
