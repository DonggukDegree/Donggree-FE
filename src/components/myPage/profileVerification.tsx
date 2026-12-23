/**
 * [프로필 관리] PDF 본인 인증과 학교 이메일 인증 상태 및 인증 페이지 진입
 * 새 디자인은 인증마다 한 줄로 놓고, 아직 안 한 인증의 버튼을 그 줄 오른쪽에 둔다.
 */
import { useNavigate } from 'react-router-dom';

import Chip from '@/components/common/feedback/chip';
import Button from '@/components/common/inputs/button';
import { FEATURES } from '@/constants/features';
import useSchoolEmailVerification from '@/hooks/user/useSchoolEmailVerification';

export default function ProfileVerification({ identityVerified }: { identityVerified: boolean }) {
  const navigate = useNavigate();
  const { data, isPending } = useSchoolEmailVerification();
  const openEmailVerification = () => navigate('/my-page/school-email-verification');

  if (FEATURES.REDESIGN) {
    return (
      <ul className="w-full max-w-80 divide-y divide-coolgray-10 rounded-2xl border border-coolgray-20 px-4 text-[15px] text-coolgray-90">
        <li className="flex min-h-14 items-center justify-between gap-3">
          본인 인증
          <Chip variant={identityVerified ? 'satisfied' : 'unsatisfied'} label={identityVerified ? '완료' : '미완료'} />
        </li>
        <li className="flex min-h-14 items-center justify-between gap-3">
          학교 이메일 인증
          {data?.schoolEmailVerified ? (
            <Chip variant="verified" label="완료" />
          ) : (
            <button
              type="button"
              disabled={isPending}
              onClick={openEmailVerification}
              className="min-h-9 shrink-0 cursor-pointer rounded-xl bg-primary-60 px-3.5 text-[14px] font-medium text-white disabled:cursor-default disabled:opacity-50"
            >
              인증하기
            </button>
          )}
        </li>
      </ul>
    );
  }

  return (
    <div className="flex max-w-full flex-col items-center gap-3 lg:items-start">
      <Chip
        variant={identityVerified ? 'satisfied' : 'unsatisfied'}
        label={identityVerified ? '본인 인증 완료' : '본인 인증 미완료'}
      />
      {/* PDF 본인 인증과 학교 이메일 인증은 별도 상태라 PDF 인증 회원에게도 이메일 인증을 제공한다. */}
      {data?.schoolEmailVerified ? (
        <Chip variant="verified" label="학교 이메일 인증 완료" />
      ) : (
        <>
          <Chip variant="unsatisfied" label="학교 이메일 인증 미완료" />
          <Button className="py-3.5" variant={isPending ? 'disabled' : 'outlined'} onClick={openEmailVerification}>
            학교 이메일로 인증하기
          </Button>
        </>
      )}
    </div>
  );
}
