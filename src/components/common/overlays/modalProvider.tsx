/**
 * [공용] 전역 모달 스위치
 * 레이아웃에 한 번만 놓여, modalStore의 type에 따라 알림/온보딩/관리자 확인/설문/학생 인증 안내/동글맵 튜토리얼·동아리 사용 설명·로그인 유도 모달 중 하나를 렌더한다.
 * 화면들은 모달 컴포넌트를 직접 그리지 않고 store에 열어 달라고만 요청한다.
 * 알림·로그인 유도·학생 인증 안내는 오류나 권한 안내라 바로 떠야 해서 함께 받고, 나머지는 열릴 때 받아 첫 화면 용량을 줄인다.
 */
import { lazy, Suspense, useEffect } from 'react';

import LoginPromptModal from '@/components/common/overlays/loginPromptModal';
import Modal from '@/components/common/overlays/modal';
import StudentVerificationModal from '@/components/common/overlays/studentVerificationModal';
import { useModalStore } from '@/stores/modalStore';
import { trackOncePerVisit } from '@/utils/analytics/analytics';

const AdminConfirmModal = lazy(() => import('@/components/admin/common/adminConfirmModal'));
const ClubGuideModal = lazy(() => import('@/components/club/clubGuideModal'));
const EscalatorReportModal = lazy(() => import('@/components/home/escalatorReportModal'));
const FenceHelpModal = lazy(() => import('@/components/fence/fenceHelpModal'));
const FenceResultModal = lazy(() => import('@/components/fence/fenceResultModal'));
const InstallModal = lazy(() => import('@/components/pwa/installModal'));
const MapOnboardingModal = lazy(() => import('@/components/map/mapOnboardingModal'));
const MysteryHelpModal = lazy(() => import('@/components/mystery/mysteryHelpModal'));
const MysteryResultModal = lazy(() => import('@/components/mystery/mysteryResultModal'));
const OnBoardingModal = lazy(() => import('@/components/onboarding/onBoardingModal'));
const SurveyModal = lazy(() => import('@/components/survey/surveyModal'));

export default function ModalProvider() {
  const { type, alertContent } = useModalStore();
  useEffect(() => {
    if (type === 'alert' && alertContent?.analyticsError) {
      const error = alertContent.analyticsError;
      trackOncePerVisit('error_shown', error, alertContent.analyticsDisplayId);
    }
    if (type === 'alert' && alertContent?.analyticsNotice) {
      trackOncePerVisit('transcript_notice_shown', alertContent.analyticsNotice, alertContent.analyticsDisplayId);
    }
  }, [type, alertContent]);

  if (type === 'alert') return <Modal />;
  if (type === 'studentVerification') return <StudentVerificationModal />;
  if (type === 'loginPrompt') return <LoginPromptModal />;
  return (
    <Suspense fallback={null}>
      {type === 'onboarding' && <OnBoardingModal />}
      {type === 'confirm' && <AdminConfirmModal />}
      {type === 'survey' && <SurveyModal />}
      {type === 'mysteryResult' && <MysteryResultModal />}
      {type === 'mysteryHelp' && <MysteryHelpModal />}
      {type === 'fenceResult' && <FenceResultModal />}
      {type === 'fenceHelp' && <FenceHelpModal />}
      {type === 'mapOnboarding' && <MapOnboardingModal />}
      {type === 'clubGuide' && <ClubGuideModal />}
      {type === 'install' && <InstallModal />}
      {type === 'escalatorReport' && <EscalatorReportModal />}
    </Suspense>
  );
}
