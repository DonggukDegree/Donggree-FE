import type { TCommonResponse } from '@/types/common';
import type { TDepartmentOption } from '@/types/department';

// GET /api/users/me/reports/departments 응답
export type TGetReportDepartmentsResponse = TCommonResponse<TDepartmentOption[]>;
