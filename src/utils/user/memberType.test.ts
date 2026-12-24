/** [회원 유형] 학생 기능·교직원 승인·학번 필요 여부·과도기 응답 보정·분석 유형 검사 */
import { describe, expect, it } from 'vitest';

import type { TUserInfo } from '@/types/user/TGetUserInfo';
import {
  analyticsMemberType,
  canChangeMemberType,
  isApprovedStaff,
  isStudentMember,
  isStudentOnlyError,
  normalizeUserInfo,
  onboardingMemberTypeParam,
  requiresStudentId,
  staffDepartmentFor,
  studentIdFor,
  toSelectableMemberType,
  validateStaffDepartmentFor,
  validateStudentIdFor,
} from '@/utils/user/memberType';

const user = (overrides: Partial<TUserInfo> = {}): TUserInfo => ({
  studentId: '2026000001',
  name: '김동국',
  nickname: '동그리',
  identityVerified: false,
  schoolEmailVerified: false,
  memberType: 'STUDENT',
  staffApproved: false,
  onboarded: true,
  ...overrides,
});

describe('회원 유형 판정', () => {
  it('학생 기능은 학생과 SUPER_ADMIN만 사용', () => {
    expect(isStudentMember(user())).toBe(true);
    expect(isStudentMember(user({ memberType: 'SUPER_ADMIN' }))).toBe(true);
    expect(isStudentMember(user({ memberType: 'STAFF', staffApproved: true }))).toBe(false);
    expect(isStudentMember(user({ memberType: 'EXTERNAL' }))).toBe(false);
    expect(isStudentMember(undefined)).toBe(false);
  });

  it('교직원은 관리자 승인 후에만 승인 교직원', () => {
    expect(isApprovedStaff(user({ memberType: 'STAFF', staffApproved: true }))).toBe(true);
    expect(isApprovedStaff(user({ memberType: 'STAFF' }))).toBe(false);
    expect(isApprovedStaff(user({ staffApproved: true }))).toBe(false);
  });

  it('외부인만 회원 유형을 바꿀 수 있고 SUPER_ADMIN은 학생으로 표시', () => {
    expect(canChangeMemberType(user({ memberType: 'EXTERNAL' }))).toBe(true);
    expect(canChangeMemberType(user())).toBe(false);
    expect(canChangeMemberType(user({ memberType: 'STAFF' }))).toBe(false);
    expect(canChangeMemberType(user({ memberType: 'SUPER_ADMIN' }))).toBe(false);
    expect(toSelectableMemberType('SUPER_ADMIN')).toBe('STUDENT');
    expect(toSelectableMemberType('STAFF')).toBe('STAFF');
  });

  it('학번은 학생만 검증·전송하고 나머지는 null', () => {
    expect(requiresStudentId(null)).toBe(false);
    expect(requiresStudentId('STUDENT')).toBe(true);
    expect(validateStudentIdFor('STUDENT', '')).toBe('*학번을 입력해주세요.');
    expect(validateStudentIdFor('STAFF', '')).toBe('');
    expect(validateStudentIdFor('EXTERNAL', 'abc')).toBe('');
    expect(studentIdFor('STUDENT', ' 2026000001 ')).toBe('2026000001');
    expect(studentIdFor('SUPER_ADMIN', '2026000001')).toBe('2026000001');
    expect(studentIdFor('STAFF', '2026000001')).toBeNull();
    expect(studentIdFor('EXTERNAL', '')).toBeNull();
  });

  it('담당 학과는 교직원만 100자까지 필수로 검증, 전송하고 나머지는 null', () => {
    expect(validateStaffDepartmentFor('STAFF', '  ')).toBe('*담당 학과를 입력해주세요.');
    expect(validateStaffDepartmentFor('STAFF', '가'.repeat(100))).toBe('');
    expect(validateStaffDepartmentFor('STAFF', '가'.repeat(101))).toBe('*담당 학과는 100자 이하로 입력해주세요.');
    expect(validateStaffDepartmentFor('STUDENT', '')).toBe('');
    expect(validateStaffDepartmentFor(null, '')).toBe('');
    expect(staffDepartmentFor('STAFF', ' 법학과 ')).toBe('법학과');
    expect(staffDepartmentFor('EXTERNAL', '법학과')).toBeNull();
    expect(staffDepartmentFor(null, '법학과')).toBeNull();
  });
});

describe('학생 전용 차단 오류', () => {
  const axiosError = (status: number, code: string | undefined, message: string) => ({
    isAxiosError: true,
    response: { status, data: { code, message } },
  });

  it('403과 학생 전용 코드(USER403_2)가 함께 올 때 학생 전용 차단으로 봄', () => {
    expect(isStudentOnlyError(axiosError(403, 'USER403_2', '동국대 학생만 이용할 수 있어요.'))).toBe(true);
    expect(isStudentOnlyError(axiosError(403, 'USER403_1', '타인의 성적표 PDF를 업로드할 수 없습니다.'))).toBe(false);
    expect(isStudentOnlyError(axiosError(404, 'USER403_2', '동국대 학생만 이용할 수 있어요.'))).toBe(false);
    expect(isStudentOnlyError(new Error('network'))).toBe(false);
  });

  it('코드가 없으면 끝 마침표를 뗀 안내 문구로 비교함', () => {
    expect(isStudentOnlyError(axiosError(403, undefined, '동국대 학생만 이용할 수 있어요.'))).toBe(true);
    expect(isStudentOnlyError(axiosError(403, undefined, '동국대 학생만 이용할 수 있어요'))).toBe(true);
    expect(isStudentOnlyError(axiosError(403, undefined, '권한이 없습니다.'))).toBe(false);
  });
});

describe('내 정보 응답 보정', () => {
  it('새 응답은 그대로 사용', () => {
    const external = user({ studentId: null, memberType: 'EXTERNAL', onboarded: true });
    expect(normalizeUserInfo(external)).toEqual(external);
  });

  it('회원 유형 필드가 없는 이전 응답은 학번 유무로 학생 온보딩 완료를 판단', () => {
    const legacy = {
      studentId: '2026000001',
      name: '김동국',
      nickname: '동그리',
      identityVerified: false,
      schoolEmailVerified: false,
    };
    expect(normalizeUserInfo(legacy)).toMatchObject({ memberType: 'STUDENT', staffApproved: false, onboarded: true });
    expect(normalizeUserInfo({ ...legacy, studentId: null })).toMatchObject({ onboarded: false });
  });
});

describe('분석 회원 유형', () => {
  it('학생은 인증 여부로, 교직원은 승인 여부로, 외부인은 따로 분류', () => {
    expect(analyticsMemberType(user({ onboarded: false, memberType: 'EXTERNAL' }))).toBe('member');
    expect(analyticsMemberType(user())).toBe('member');
    expect(analyticsMemberType(user({ schoolEmailVerified: true }))).toBe('student');
    expect(analyticsMemberType(user({ memberType: 'STAFF' }))).toBe('staff_pending');
    expect(analyticsMemberType(user({ memberType: 'STAFF', staffApproved: true }))).toBe('staff');
    expect(analyticsMemberType(user({ memberType: 'EXTERNAL' }))).toBe('external');
    expect(onboardingMemberTypeParam('STAFF')).toBe('staff');
  });
});
