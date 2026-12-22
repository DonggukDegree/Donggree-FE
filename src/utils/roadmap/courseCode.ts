/** [수강 로드맵] 학수번호 입력 정리와 확인 결과 문구 */
import type { TCourseResult } from '@/types/roadmap/TRoadmap';

export const MAX_CODE_LENGTH = 10;
const CODE_PATTERN = /^[A-Z]{3}\d{4}$/;

// 소문자, 공백, 분반(-01)을 정리해 성적표와 같은 형식으로 맞춘다.
export const normalizeCourseCode = (value: string) =>
  value
    .toUpperCase()
    .replace(/\s/g, '')
    .replace(/-.*$/, '')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, MAX_CODE_LENGTH);

export type TCodeHint = { tone: 'default' | 'ok' | 'bad'; text: string };

/** @param result 지금 입력한 학수번호로 받은 확인 결과. 아직 받지 못했으면 null */
export const courseCodeHint = (code: string, result: TCourseResult | null): TCodeHint => {
  if (!code) return { tone: 'default', text: '입력하면 실험, 선이수 요건도 확인해 드려요.' };
  if (!CODE_PATTERN.test(code)) return { tone: 'default', text: 'CSE4007처럼 영문 3자와 숫자 4자로 입력해 주세요.' };
  if (!result) return { tone: 'default', text: '학수번호를 확인하고 있어요.' };
  switch (result.codeStatus) {
    case 'CONFIRMED':
      return result.warnings.length > 0
        ? { tone: 'default', text: '학수번호는 확인했어요. 위의 안내를 봐주세요.' }
        : { tone: 'ok', text: '학수번호를 확인했어요.' };
    case 'OTHER_TYPE':
      return { tone: 'bad', text: `${result.classifiedAs ?? '다른 영역'} 과목이에요. 그 영역에서 담아 주세요.` };
    case 'REQUIRED_COURSE':
      return { tone: 'bad', text: '필수 과목이에요. 남은 요건에서 담아 주세요.' };
    case 'COMPLETED':
      return { tone: 'bad', text: '이미 이수한 과목이에요. 학점에 더하지 않았어요.' };
    case 'SEMESTER_COMPLETED':
      return { tone: 'bad', text: '성적표에 반영된 학기예요. 학점에 더하지 않았어요.' };
    case 'DUPLICATED':
      return { tone: 'bad', text: '계획에 이미 담은 과목이에요. 학점에 더하지 않았어요.' };
    default:
      return { tone: 'bad', text: '확인할 수 없는 학수번호예요. 요건은 직접 확인해 주세요.' };
  }
};
