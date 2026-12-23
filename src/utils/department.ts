/** [공용] 과정을 나누는 공학인증 학과면 과정까지 붙인 학과 이름 */
import { REQUIREMENT_TRACK_LABEL } from '@/constants/requirementTrack';
import type { TStudentTrack } from '@/types/department';

export const departmentLabel = (departmentName: string, track: TStudentTrack | null) =>
  track ? `${departmentName} (${REQUIREMENT_TRACK_LABEL[track]})` : departmentName;
