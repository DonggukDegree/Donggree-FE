/**
 * [전역 상태] 모달 스토어
 * 화면 어디서든 모달을 열 수 있도록 '무엇을 열지'만 담아 둔다.
 * 실제 렌더는 레이아웃의 ModalProvider가 type을 보고 결정한다.
 *  - alert: 안내 / onboarding: 온보딩 / confirm: 관리자 저장 확인 / survey: 만족도 조사
 *  - studentVerification: 동글맵·동아리 쓰기 전 학생 인증 안내(학교 이메일·성적표 두 경로, 화면별 문구·돌아갈 곳)
 *  - mapOnboarding: 동글맵 첫 방문 튜토리얼·? 버튼 다시 보기(둘 다 닫기 가능) / clubGuide: 동아리 쇼핑 사용 설명
 *  - loginPrompt: 동글맵·동아리 쇼핑 비회원 로그인 유도(닫기 없음, 화면을 떠날 때만 닫힘)
 *  - fenceResult: 울타리치기 완성 결과·통계(결과 없이 열면 통계만) / fenceHelp: 울타리치기 게임 방법
 *  - escalatorReport: 홈 에스컬레이터 실시간 카드의 제보
 *  - install: 홈 화면에 추가 안내(홈에서 저절로 또는 마이에서)
 */
import type { ComponentType, ReactNode, SVGProps } from 'react';
import { create } from 'zustand';

import type { TAnalyticsErrorParams, TTranscriptNoticeParams } from '@/constants/analytics';
import type { TProvider } from '@/types/auth/TSocialAccount';
import type { TEscalatorId } from '@/types/commute/TEscalator';
import type { TFenceSize } from '@/types/fence/TFence';
import { createAttemptId } from '@/utils/analytics/analytics';
import type { TLoginPromptPage, TLoginPromptTrigger } from '@/utils/auth/loginPrompt';

// 학생 인증 안내를 띄운 화면. 안내 문구와 인증 후 돌아갈 곳을 고른다.
export type TVerificationContext = 'place' | 'club' | 'escalator';

type TModalType =
  | 'alert'
  | 'onboarding'
  | 'socialLink'
  | 'signupMatch'
  | 'socialUnlink'
  | 'confirm'
  | 'survey'
  | 'instagramAnnouncement'
  | 'studentVerification'
  | 'mapOnboarding'
  | 'clubGuide'
  | 'loginPrompt'
  | 'mysteryHelp'
  | 'mysteryResult'
  | 'fenceHelp'
  | 'fenceResult'
  | 'install'
  | 'escalatorReport';

// 홈 화면에 추가 안내를 연 곳. 클릭 기록에 붙인다.
export type TInstallTrigger = 'home' | 'my_page' | 'notification';

interface IAlertContent {
  analyticsDisplayId?: string;
  analyticsError?: TAnalyticsErrorParams;
  analyticsNotice?: TTranscriptNoticeParams;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  // 문구 일부에 색상 강조(span 등)를 넣을 수 있도록 문자열뿐 아니라 ReactNode를 허용한다.
  subtitle: ReactNode;
  description: string;
  buttonText?: string;
  buttonVariant?: 'primary' | 'alert' | 'disabled' | 'outlined';
  onConfirm?: () => void;
}

interface IConfirmContent {
  title: string;
  action: string;
  description?: string;
  details?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: 'primary' | 'alert';
  onConfirm: () => void;
}

// 방금 완성한 판의 표시값. 회원 통계는 서버 쿼리 캐시에서 읽고 여기에는 복사하지 않는다.
export interface IFenceResultContent {
  attemptId: symbol;
  size: TFenceSize;
  elapsedSeconds: number;
  hintsUsed: number;
  newRecord: boolean;
  confirmed: boolean | null; // 회원 기록 저장 여부. null이면 서버 확인 중, 비회원은 false
}

export type TFenceResultConfirmation = Pick<IFenceResultContent, 'newRecord' | 'confirmed'>;

// 로그인 유도를 띄운 계기와 화면. 클릭 기록에 그대로 붙인다.
export interface ILoginPromptContent {
  trigger: TLoginPromptTrigger;
  page: TLoginPromptPage;
}

interface IModalState {
  type: TModalType | null;
  loginPrompt: ILoginPromptContent | null;
  createSeparate: (() => void) | null;
  socialUnlink: { target: TProvider; hasUnsavedChanges: boolean } | null;
  mysteryDate: string | null;
  verificationContext: TVerificationContext;
  mapOnboardingReplay: boolean; // 지도 ? 버튼으로 다시 연 튜토리얼이면 true(언제든 닫을 수 있다)
  fenceResult: IFenceResultContent | null;
  fenceNewGame: (() => void) | null; // 결과 없이 통계만 열어도 새 판을 시작할 수 있게 따로 둔다
  alertContent: IAlertContent | null;
  confirmContent: IConfirmContent | null;
  installTrigger: TInstallTrigger;
  escalatorId: TEscalatorId | null;
}

interface IModalActions {
  openAlert: (content: IAlertContent) => void;
  openOnboarding: () => void;
  openSocialLink: () => void;
  openSignupMatch: (createSeparate: () => void) => void;
  openSocialUnlink: (target: TProvider, hasUnsavedChanges: boolean) => void;
  openConfirm: (content: IConfirmContent) => void;
  openSurvey: () => void;
  openInstagramAnnouncement: () => void;
  openStudentVerification: (context?: TVerificationContext) => void;
  openMapOnboarding: () => void;
  replayMapOnboarding: () => void;
  openClubGuide: () => void;
  openLoginPrompt: (content: ILoginPromptContent) => void;
  closeModal: () => void;
  openMysteryHelp: () => void;
  openMysteryResult: (date: string) => void;
  closeMysteryResult: () => void;
  openFenceHelp: () => void;
  openFenceResult: (content: IFenceResultContent | null, onNewGame?: () => void) => void;
  updateFenceResult: (attemptId: symbol, patch: TFenceResultConfirmation) => void;
  closeFenceResult: () => void;
  openInstall: (trigger: TInstallTrigger) => void;
  openEscalatorReport: (id: TEscalatorId) => void;
}

const initialState: IModalState = {
  type: null,
  loginPrompt: null,
  socialUnlink: null,
  createSeparate: null,
  mysteryDate: null,
  verificationContext: 'place',
  mapOnboardingReplay: false,
  fenceResult: null,
  fenceNewGame: null,
  alertContent: null,
  confirmContent: null,
  installTrigger: 'home',
  escalatorId: null,
};

export const useModalStore = create<IModalState & IModalActions>((set) => ({
  ...initialState,
  openAlert: (content) =>
    set({ type: 'alert', alertContent: { ...content, analyticsDisplayId: createAttemptId() }, confirmContent: null }),
  openSocialUnlink: (target, hasUnsavedChanges) =>
    set({ ...initialState, type: 'socialUnlink', socialUnlink: { target, hasUnsavedChanges } }),
  openSignupMatch: (createSeparate) => set({ ...initialState, type: 'signupMatch', createSeparate }),
  openSocialLink: () => set({ ...initialState, type: 'socialLink' }),
  openOnboarding: () => set({ type: 'onboarding', alertContent: null, confirmContent: null }),
  openConfirm: (content) => set({ type: 'confirm', alertContent: null, confirmContent: content }),
  // 자동 설문은 이미 열린 필수 안내·확인 모달을 덮어쓰지 않는다.
  openSurvey: () => set((state) => (state.type === null ? { ...initialState, type: 'survey' } : state)),
  openInstagramAnnouncement: () =>
    set((state) => (state.type === null ? { ...initialState, type: 'instagramAnnouncement' } : state)),
  openStudentVerification: (context = 'place') =>
    set({ ...initialState, type: 'studentVerification', verificationContext: context }),
  // 튜토리얼은 이미 열린 다른 모달을 덮어쓰지 않는다.
  openMapOnboarding: () => set((state) => (state.type === null ? { ...initialState, type: 'mapOnboarding' } : state)),
  // 사용자가 직접 다시 보는 튜토리얼은 바로 연다.
  replayMapOnboarding: () => set({ ...initialState, type: 'mapOnboarding', mapOnboardingReplay: true }),
  openClubGuide: () => set({ ...initialState, type: 'clubGuide' }),
  // 로그인 유도는 튜토리얼 등 열린 모달을 덮는다. 로그인 없이는 더 볼 수 없게 하는 마지막 단계라서다.
  openLoginPrompt: (content) => set({ ...initialState, type: 'loginPrompt', loginPrompt: content }),
  openMysteryResult: (date) => set({ ...initialState, type: 'mysteryResult', mysteryDate: date }),
  openMysteryHelp: () => set({ ...initialState, type: 'mysteryHelp' }),
  closeMysteryResult: () => set((state) => (state.type === 'mysteryResult' ? initialState : state)),
  openFenceHelp: () => set({ ...initialState, type: 'fenceHelp' }),
  openFenceResult: (content, onNewGame) =>
    set({ ...initialState, type: 'fenceResult', fenceResult: content, fenceNewGame: onNewGame ?? null }),
  // 늦게 도착한 확인은 같은 판의 저장 상태에만 반영한다.
  updateFenceResult: (attemptId, patch) =>
    set((state) =>
      state.type === 'fenceResult' && state.fenceResult?.attemptId === attemptId
        ? { fenceResult: { ...state.fenceResult, ...patch } }
        : state,
    ),
  closeFenceResult: () =>
    set((state) => (state.type === 'fenceResult' || state.type === 'fenceHelp' ? initialState : state)),
  openInstall: (trigger) => set({ ...initialState, type: 'install', installTrigger: trigger }),
  openEscalatorReport: (id) => set({ ...initialState, type: 'escalatorReport', escalatorId: id }),
  closeModal: () => set(initialState),
}));
