/** [공용] 공학인증 학과의 과정. 과정을 나누지 않는 학과에는 없다. */
export type TStudentTrack = 'ADVANCED' | 'GENERAL';

/** [공용] 졸업 요건 기준으로 고를 수 있는 학과. 해당 학번의 요건이 등록된 학과만 온다. */
export type TDepartmentOption = {
  id: number;
  collegeName: string;
  departmentName: string;
  tracks: TStudentTrack[]; // 골라야 하는 과정. 과정을 나누지 않는 학과면 비어 있다
};

/** 졸업 요건을 불러올 학과와 과정 */
export type TDepartmentChoice = { departmentId: number; track: TStudentTrack | null };
