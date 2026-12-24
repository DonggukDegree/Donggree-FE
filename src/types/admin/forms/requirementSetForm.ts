/** [관리자 > 폼 모델] requirementSet 입력 상태와 변경 계약 */
import type { TRequirementTrack } from '@/types/admin/TRequirementSets';

export type TRequirementSetFormState = {
  id: number | null;
  departmentId: number | null;
  collegeName: string;
  departmentName: string;
  yearStart: string;
  yearEnd: string;
  track: TRequirementTrack;
  version: string;
  description: string;
  studentNotice: string;
  sheetImageUrl: string; // 입력칸은 없다. 수정 저장 때 서버의 기존 값을 지우지 않도록 그대로 돌려보낸다.
  active: boolean;
};
