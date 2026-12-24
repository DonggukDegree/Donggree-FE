/**
 * [공용] 회원 프로필 이미지. 사진을 올리는 대신 캐릭터를 원 안에 자르지 않고 그대로 보여준다.
 * 새 디자인이고 그림 주소(VITE_PAGE_ICON_URL)가 있을 때만 캐릭터를 쓰고, 캐릭터를 모르거나 탈퇴한 회원은 기본 아바타를 쓴다.
 */
import UserThumb from '@/assets/profile/userThumb.svg?react';
import { HAS_PAGE_ICON, PAGE_ICON_URL } from '@/constants/pageIcon';
import type { TAvatarCharacter } from '@/utils/user/profileCharacter';

interface IMemberAvatarProps {
  character: TAvatarCharacter | null | undefined;
  className: string;
}

export default function MemberAvatar({ character, className }: IMemberAvatarProps) {
  if (!HAS_PAGE_ICON || !character) return <UserThumb aria-hidden="true" className={`shrink-0 ${className}`} />;
  return (
    <img
      src={`${PAGE_ICON_URL}/profile-${character.toLowerCase()}.webp`}
      alt=""
      draggable={false}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
