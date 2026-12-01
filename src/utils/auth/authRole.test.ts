/** [인증] JWT role 클레임 해석과 관리자 판정 검사 */
import { describe, expect, it } from 'vitest';

import { getRoleFromAccessToken, isAdminRole } from '@/utils/auth/authRole';

const token = (payload: object) => `header.${btoa(JSON.stringify(payload)).replace(/=+$/, '')}.signature`;

describe('JWT role', () => {
  it('학생·교직원·외부인·최고 관리자와 과도기 ADMIN을 읽음', () => {
    expect(getRoleFromAccessToken(token({ role: 'ROLE_STAFF' }))).toBe('STAFF');
    expect(getRoleFromAccessToken(token({ role: 'EXTERNAL' }))).toBe('EXTERNAL');
    expect(getRoleFromAccessToken(token({ role: 'SUPER_ADMIN' }))).toBe('SUPER_ADMIN');
    expect(getRoleFromAccessToken(token({ role: 'ADMIN' }))).toBe('ADMIN');
    expect(getRoleFromAccessToken(token({ role: 'GUEST' }))).toBeNull();
    expect(getRoleFromAccessToken(null)).toBeNull();
  });

  it('관리자는 SUPER_ADMIN과 과도기 ADMIN만', () => {
    expect(isAdminRole('SUPER_ADMIN')).toBe(true);
    expect(isAdminRole('ADMIN')).toBe(true);
    expect(isAdminRole('STUDENT')).toBe(false);
    expect(isAdminRole('STAFF')).toBe(false);
    expect(isAdminRole('EXTERNAL')).toBe(false);
    expect(isAdminRole(null)).toBe(false);
  });
});
