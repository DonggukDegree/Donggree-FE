/** [공용] 내 프로필 캐릭터. 학생은 성장 단계 안에서 고른 것이고, 단계를 아직 모르면 null이다. */
import useUserReports from '@/hooks/report/useUserReports';
import useUserInfo from '@/hooks/user/useUserInfo';
import { getErrorStatus } from '@/utils/error';
import type { TCharacterStage } from '@/utils/home/homeCharacter';
import { getCharacterStage } from '@/utils/home/homeCharacter';
import { isStudentMember } from '@/utils/user/memberType';
import { resolveProfileCharacter, type TAvatarCharacter } from '@/utils/user/profileCharacter';

interface IProfileCharacter {
  stage: TCharacterStage | null; // 고를 수 있는 단계. 학생이 아니면 null
  character: TAvatarCharacter | null;
}

export default function useProfileCharacter(enabled = true): IProfileCharacter {
  const { data: user } = useUserInfo(enabled);
  const isStudent = isStudentMember(user);
  const reports = useUserReports(enabled && isStudent);
  if (!user) return { stage: null, character: null };
  if (!isStudent) return { stage: null, character: user.memberType === 'STAFF' ? 'STAFF' : 'GUEST' };
  // 성적표가 없으면(404) 처음 단계로 보고, 다른 이유로 실패하면 단계를 정하지 않는다.
  if (!reports.data && getErrorStatus(reports.error) !== 404) return { stage: null, character: null };
  const stage = getCharacterStage(true, reports.data?.meta.completedSemesters);
  return { stage, character: resolveProfileCharacter(stage, user.profileCharacter) };
}
