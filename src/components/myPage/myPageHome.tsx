/**
 * [마이페이지] 새 디자인 화면
 * 회원 정보, 포인트, 화면 모드와 메뉴를 카드로 나눈다. PC는 두 줄로 놓고 모바일은 한 줄로 쌓는다.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import MemberAvatar from '@/components/common/memberAvatar';
import PageIcon from '@/components/common/pageIcon';
import MandalartCard from '@/components/myPage/mandalartCard';
import MyPageMenu from '@/components/myPage/myPageMenu';
import ThemeSetting from '@/components/myPage/themeSetting';
import { FEATURES } from '@/constants/features';
import { MEMBER_TYPE_LABELS } from '@/constants/memberType';
import usePointSummary from '@/hooks/point/usePointSummary';
import useGrowthStage from '@/hooks/user/useGrowthStage';
import useUserInfo from '@/hooks/user/useUserInfo';
import { useInstallMethod } from '@/stores/installStore';
import { useModalStore } from '@/stores/modalStore';
import { formatPoints } from '@/utils/point/point';

interface IMyPageHomeProps {
  onLogout: () => void;
  isLoggingOut: boolean;
  // 관리자 화면에 들어갈 수 있거나 승인을 기다리는 회원에게만 준다.
  onAdmin?: () => void;
}

const ROW_CLASS =
  'flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-b border-coolgray-10 text-left text-body-m font-medium text-coolgray-90 last:border-b-0 hover:text-primary-90';

const Arrow = () => (
  <span aria-hidden="true" className="text-coolgray-30">
    ›
  </span>
);

const Row = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className={ROW_CLASS}>
    {children}
    <Arrow />
  </Link>
);

export default function MyPageHome({ onLogout, isLoggingOut, onAdmin }: IMyPageHomeProps) {
  const { data: user } = useUserInfo();
  const stage = useGrowthStage();
  const { data: pointSummary } = usePointSummary();
  const canInstall = useInstallMethod() !== null;
  const openInstall = useModalStore((state) => state.openInstall);
  const isStudent = user?.memberType === 'STUDENT' || user?.memberType === 'SUPER_ADMIN';

  return (
    <div className="page-body flex flex-col">
      <div className="page-heading flex flex-col">
        <h1 className="text-coolgray-90">
          <PageIcon name="my-page" />
          마이
        </h1>
      </div>
      <div className="grid gap-3 lg:grid-cols-2 lg:items-start lg:gap-4">
        <div className="flex flex-col gap-3 lg:gap-4">
          <Link to="/my-page/profile" className="surface flex items-center gap-4 p-5">
            <MemberAvatar stage={stage} className="h-16 w-16" />
            <span className="sr-only">프로필 관리</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-heading-5 text-coolgray-90">{user?.nickname ?? '-'}</span>
              <span className="text-body-s text-coolgray-60">{user ? MEMBER_TYPE_LABELS[user.memberType] : ''}</span>
            </span>
            <Arrow />
          </Link>
          {FEATURES.MANDALART && <MandalartCard className="surface p-5" />}
          {/* 포인트는 불러오는 중이거나 실패하면 숫자 대신 "-"로 둔다. */}
          <Link to="/my-page/points" className="surface flex items-center justify-between gap-4 p-5">
            <span className="text-body-m font-medium text-coolgray-90">내 포인트</span>
            <span className="flex items-center gap-2">
              <span className="text-heading-5 text-primary-90">
                {pointSummary ? formatPoints(pointSummary.totalPoints) : '-'}
              </span>
              <Arrow />
            </span>
          </Link>
          <ThemeSetting />
        </div>
        <div className="flex flex-col gap-3 lg:gap-4">
          <nav aria-label="내 정보" className="surface px-5 empty:hidden">
            {FEATURES.PWA && <Row to="/my-page/notifications">알림 설정</Row>}
            {isStudent && <Row to="/my-page/academic-records">내 학업 정보 관리</Row>}
            {isStudent && <Row to="/upload">성적표 새로 올리기</Row>}
            {canInstall && (
              <button type="button" onClick={() => openInstall('my_page')} className={`${ROW_CLASS} lg:hidden`}>
                홈 화면에 추가
                <Arrow />
              </button>
            )}
            {onAdmin && (
              <button type="button" onClick={onAdmin} className={ROW_CLASS}>
                관리자 화면 전환
                <Arrow />
              </button>
            )}
          </nav>
          <MyPageMenu />
          <div className="surface px-5">
            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              className="flex min-h-14 w-full cursor-pointer items-center text-body-m font-medium text-alert disabled:cursor-not-allowed"
            >
              로그아웃
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
