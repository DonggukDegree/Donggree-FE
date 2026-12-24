/** [공용] 회원에게 보여줄 프로필 캐릭터 고르기 */
import { PROFILE_CHARACTERS } from '@/constants/profileCharacters';
import type { TProfileCharacter } from '@/types/user/TGetUserInfo';
import type { TCharacterStage } from '@/utils/home/homeCharacter';

// 교직원과 외부인은 고르지 않고 정해진 그림을 쓴다.
export type TAvatarCharacter = TProfileCharacter | 'STAFF' | 'GUEST';

/** 지금 단계에서 고른 캐릭터. 고르지 않았거나 이전 단계에서 고른 것이면 지금 단계의 기본값이다. */
export const resolveProfileCharacter = (
  stage: TCharacterStage,
  chosen: TProfileCharacter | null | undefined,
): TProfileCharacter => {
  const options = PROFILE_CHARACTERS[stage];
  return (options.find(({ id }) => id === chosen) ?? options[0]).id;
};
