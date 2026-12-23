/**
 * [공용] 프로필 캐릭터. 성장 단계마다 셋이고 맨 앞이 기본값이다.
 * 순서와 이름은 서버(BE user/ProfileCharacter.java)와 같아야 한다. 그림 파일은 `profile-<소문자 이름>.webp`다.
 */
import type { TProfileCharacter } from '@/types/user/TGetUserInfo';
import type { TCharacterStage } from '@/utils/home/homeCharacter';

// 공개 전인 캐릭터 이름은 코드에 적지 않고 환경변수로 받는다.
export const CHARACTER_NAME = import.meta.env.VITE_CHARACTER_NAME || '캐릭터';

interface IProfileCharacterOption {
  id: TProfileCharacter;
  label: string;
}

export const PROFILE_CHARACTERS: Record<
  TCharacterStage,
  readonly [IProfileCharacterOption, ...IProfileCharacterOption[]]
> = {
  1: [
    { id: 'SCHOOL', label: '첫 등교' },
    { id: 'PARTY', label: '축제 주인공' },
    { id: 'MUSIC', label: '내 플레이리스트' },
  ],
  2: [
    { id: 'LOVE', label: '사랑에 빠졌어' },
    { id: 'SALUTE', label: '충성!' },
    { id: 'PHOTO', label: '캠퍼스 사진가' },
  ],
  3: [
    { id: 'LAPTOP', label: '과제 중' },
    { id: 'STUDY', label: '열공 모드' },
    { id: 'COFFEE', label: '밤샘 후유증' },
  ],
  4: [
    { id: 'GRADUATE', label: '드디어 졸업' },
    { id: 'JOBS', label: '취준은 빙글빙글' },
    { id: 'LOUNGE', label: '오늘은 뒹굴뒹굴' },
  ],
};
