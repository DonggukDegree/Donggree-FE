import { getReportDepartments } from '@/apis/report/report';
import { QUERY_KEYS } from '@/constants/querykeys/queryKeys';
import { useCoreQuery } from '@/hooks/customQuery';

// 졸업 요건 기준으로 고를 수 있는 학과 조회 훅. 학번에 맞는 요건이 있는 학과만 온다.
export default function useReportDepartments() {
  return useCoreQuery(QUERY_KEYS.GET_REPORT_DEPARTMENTS, getReportDepartments);
}
