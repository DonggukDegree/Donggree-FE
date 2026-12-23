/**
 * [마이페이지 > 프로필 관리] 프로필 이미지와 캐릭터 고르기
 * 학생은 지금 성장 단계의 캐릭터 셋 중 하나를 고른다. 교직원과 외부인은 정해진 그림이라 버튼을 누를 수 없다.
 */
import { useState } from 'react';
import { createPortal } from 'react-dom';

import Button from '@/components/common/inputs/button';
import MemberAvatar from '@/components/common/memberAvatar';
import RoadmapSheet from '@/components/roadmap/roadmapSheet';
import { CHARACTER_NAME, PROFILE_CHARACTERS } from '@/constants/profileCharacters';
import useChooseProfileCharacter from '@/hooks/user/useChooseProfileCharacter';
import useProfileCharacter from '@/hooks/user/useProfileCharacter';
import type { TProfileCharacter } from '@/types/user/TGetUserInfo';

const TITLE = `내 ${CHARACTER_NAME} 고르기`;

export default function ProfileCharacterPicker() {
  const { stage, character } = useProfileCharacter();
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  const { mutate, isPending, variables } = useChooseProfileCharacter(close);
  // 저장하는 동안에는 방금 누른 것을 고른 것으로 보인다.
  const selected = isPending ? variables : character;

  const choose = (id: TProfileCharacter) => {
    if (isPending) return;
    if (id === character) close();
    else mutate(id);
  };

  return (
    <>
      <MemberAvatar character={character} className="h-28 w-28 lg:h-40 lg:w-40" />
      <Button
        variant={stage ? 'outlined' : 'disabled'}
        className="max-w-full px-5 whitespace-nowrap"
        onClick={() => setIsOpen(true)}
      >
        {TITLE}
      </Button>
      {/* 화면 등장 효과 안에 두면 바텀바에 가려지므로 밖에 띄운다. */}
      {isOpen &&
        stage &&
        createPortal(
          <RoadmapSheet title={TITLE} onClose={close}>
            <div className="grid grid-cols-3 gap-2" aria-busy={isPending}>
              {PROFILE_CHARACTERS[stage].map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected === id}
                  onClick={() => choose(id)}
                  className="flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-transparent bg-coolgray-10 px-1 py-3 text-center text-body-s font-medium break-keep text-coolgray-90 aria-pressed:border-primary-60"
                >
                  <MemberAvatar character={id} className="aspect-square h-auto w-full max-w-28" />
                  {label}
                </button>
              ))}
            </div>
          </RoadmapSheet>,
          document.body,
        )}
    </>
  );
}
