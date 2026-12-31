/** [계정 관리] 서버가 인증한 제공자와 일회성 확인 절차 */
export type TProvider = 'KAKAO' | 'GOOGLE' | 'NAVER';
export type TSocialFlow = {
  version: string;
  target: TProvider;
  verifyWith: TProvider | null;
  management: boolean;
  removal: boolean;
  signup: boolean;
  awaitingNaverLink?: boolean;
};
export type TSocialChange = { target: TProvider; verifyWith: TProvider; removal: boolean };
