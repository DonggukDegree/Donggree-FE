/** [공용] 내 성장 단계. 새 홈의 캐릭터와 같은 기준을 쓰고, 아직 모르면 null이다. */
import useUserReports from '@/hooks/report/useUserReports';
import useUserInfo from '@/hooks/user/useUserInfo';
import { getErrorStatus } from '@/utils/error';
import { getCharacterStage } from '@/utils/home/homeCharacter';
import { isStudentMember } from '@/utils/user/memberType';

export default function useGrowthStage(enabled = true) {
  const { data: user } = useUserInfo(enabled);
  const isStudent = isStudentMember(user);
  const reports = useUserReports(enabled && isStudent);
  if (!user) return null;
  // 성적표가 없으면(404) 처음 단계로 보고, 다른 이유로 실패하면 단계를 정하지 않는다.
  const isKnown = !isStudent || Boolean(reports.data) || getErrorStatus(reports.error) === 404;
  return isKnown ? getCharacterStage(isStudent, reports.data?.meta.completedSemesters) : null;
}
