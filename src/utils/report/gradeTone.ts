/**
 * [졸업 판정] 성적 칩 색상 구분
 * 영역별 상세의 성적 보기에서 등급 첫 글자로 칩 색을 고른다.
 * A 파랑 · B 주황 · C 노랑 · D 갈색 · F 회색, P는 이수(충족) 초록, NP는 F와 같은 회색.
 */
export type TGradeTone = 'blue' | 'orange' | 'yellow' | 'brown' | 'gray' | 'green';

export function getGradeTone(grade: string): TGradeTone {
  if (grade === 'P') return 'green';
  if (grade === 'NP') return 'gray';
  switch (grade.charAt(0)) {
    case 'A':
      return 'blue';
    case 'B':
      return 'orange';
    case 'C':
      return 'yellow';
    case 'D':
      return 'brown';
    default:
      return 'gray';
  }
}

// 평점은 서버가 소수 둘째 자리로 반올림해 보낸다. 4.0도 4.00처럼 자릿수를 맞춰 보여 준다.
export function formatGpa(gpa: number | null | undefined): string {
  return typeof gpa === 'number' && Number.isFinite(gpa) ? gpa.toFixed(2) : '-';
}
