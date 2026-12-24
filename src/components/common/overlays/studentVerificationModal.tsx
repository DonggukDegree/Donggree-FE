/**
 * [공용] 학생 인증 안내 모달
 * 미인증 회원이 동글맵(장소 등록·리뷰 등)이나 동아리(등록·수정·모집) 쓰기 버튼을 누르거나,
 * 서버가 PLACE403_1·CLUB403_1을 돌려주면 띄운다. 띄운 화면에 맞춰 안내 문구와 학교 이메일 인증 후 돌아갈 곳을 고른다.
 * 학교 이메일·성적표 두 인증 경로를 대등하게 한 줄에 두고, 닫기는 그 아래에 둔다.
 * 교직원·외부인은 학생 인증을 할 수 없으므로 인증 경로 대신 쓰기 조건 안내와 닫기만 보여준다.
 * 비회원은 이 모달 대신 로그인 유도를 본다.
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import Button from '@/components/common/inputs/button';
import useUserInfo from '@/hooks/user/useUserInfo';
import { useAuthStore } from '@/stores/authStore';
import { type TVerificationContext, useModalStore } from '@/stores/modalStore';
import { trackEvent } from '@/utils/analytics/analytics';
import { isStudentMember } from '@/utils/user/memberType';

const VERIFICATION_COPY: Record<TVerificationContext, { description: string; returnTo: string }> = {
  place: { description: '장소 등록과 리뷰는 인증된 동국대 학생만 할 수 있어요.', returnTo: '/map' },
  club: { description: '동아리 등록과 수정은 인증된 동국대 학생만 할 수 있어요.', returnTo: '/clubs' },
  escalator: { description: '에스컬레이터 제보는 인증된 동국대 학생만 할 수 있어요.', returnTo: '/' },
};

// 교직원·외부인 안내. 동글맵은 승인된 교직원도 쓸 수 있어 승인 전 교직원에게 승인 안내를, 동아리는 학생만 쓸 수 있어 학생 전용 안내를 보여 준다.
const NON_STUDENT_COPY = (context: TVerificationContext, staff: boolean) => {
  if (context === 'club')
    return { title: '읽기 전용으로 이용 중이에요', description: VERIFICATION_COPY.club.description };
  if (context === 'escalator')
    return {
      title: staff ? '교직원 승인을 기다리고 있어요' : '읽기 전용으로 이용 중이에요',
      description: '에스컬레이터 제보는 인증된 동국대 학생과 승인된 교직원만 할 수 있어요.',
    };
  return staff
    ? {
        title: '교직원 승인을 기다리고 있어요',
        description: '관리자 승인 후 장소 등록과 리뷰를 쓸 수 있어요. 고객지원에 문의해주세요.',
      }
    : {
        title: '읽기 전용으로 이용 중이에요',
        description: '장소 등록과 리뷰는 인증된 동국대 학생과 승인된 교직원만 할 수 있어요.',
      };
};

export default function StudentVerificationModal() {
  const navigate = useNavigate();
  const closeModal = useModalStore((state) => state.closeModal);
  const context = useModalStore((state) => state.verificationContext);
  const copy = VERIFICATION_COPY[context];
  // 이미 조회한 내 정보 캐시를 쓴다. 비로그인이면 새로 조회하지 않는다.
  const hasToken = useAuthStore((state) => Boolean(state.accessToken));
  const { data: user } = useUserInfo(hasToken);

  useEffect(() => {
    trackEvent('student_verification_shown', { verification_context: context });
  }, [context]);

  const goTo = (method: 'school_email' | 'transcript') => {
    trackEvent('student_verification_select', { verification_method: method, verification_context: context });
    closeModal();
    if (method === 'school_email')
      navigate('/my-page/school-email-verification', { state: { returnTo: copy.returnTo } });
    else navigate('/upload');
  };

  if (user && !isStudentMember(user)) {
    return <NonStudentNotice {...NON_STUDENT_COPY(context, user.memberType === 'STAFF')} onClose={closeModal} />;
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-overlay p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-verification-title"
        className="flex w-full max-w-120 flex-col items-center gap-6 rounded-2xl bg-white p-6 lg:p-10"
      >
        <div className="flex flex-col items-center gap-2 text-center text-coolgray-90">
          <h2 id="student-verification-title" className="text-heading-5 lg:text-heading-4">
            학생 인증이 필요해요
          </h2>
          <p className="break-keep text-body-s lg:text-body-m">{copy.description}</p>
        </div>
        <div className="flex w-full flex-col gap-3">
          <div className="flex w-full gap-2">
            <Button className="flex-1 break-keep" onClick={() => goTo('school_email')}>
              학교 이메일 인증하기
            </Button>
            <Button className="flex-1 break-keep" onClick={() => goTo('transcript')}>
              성적표로 인증하기
            </Button>
          </div>
          <Button variant="outlined" className="w-full" onClick={closeModal}>
            닫기
          </Button>
        </div>
      </div>
    </div>
  );
}

function NonStudentNotice({
  title,
  description,
  onClose,
}: {
  title: string;
  description: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-overlay p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-verification-title"
        className="flex w-full max-w-120 flex-col items-center gap-6 rounded-2xl bg-white p-6 lg:p-10"
      >
        <div className="flex flex-col items-center gap-2 text-center text-coolgray-90">
          <h2 id="student-verification-title" className="text-heading-5 lg:text-heading-4">
            {title}
          </h2>
          <p className="break-keep text-body-s lg:text-body-m">{description}</p>
        </div>
        <Button variant="outlined" className="w-full" onClick={onClose}>
          닫기
        </Button>
      </div>
    </div>
  );
}
