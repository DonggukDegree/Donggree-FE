/**
 * [관리자 > 신고 관리 > 회원] 회원 상세
 * 아래 회원 목록(학번·이름·닉네임 검색, 정지 중 필터)에서 고른 회원을 보여준다.
 * 왼쪽은 프로필(닉네임·이름·학번·소속·담당 학과(교직원)·회원 유형·가입일·학교 이메일 인증)·동작 버튼·정지 이력, 오른쪽은 포인트·등록 장소·
 * 리뷰·받은 신고 숫자 카드와 최근 포인트 내역이다. 전체 폭에 버튼이 길게 늘어나지 않도록 버튼은 내용 폭으로 둔다.
 * 신고와 별개로 정지(일수 입력)하거나, 정지 중인 회원을 언제든 해제할 수 있다. 승인 대기 교직원은 확인 후 교직원으로 승인한다.
 * 등록 장소·리뷰 수·학교 이메일 인증은 이전 서버 응답에 없을 수 있어 없으면 "-"로 보여준다.
 */
import { useState } from 'react';

import AdminInfoRow from '@/components/admin/report/adminInfoRow';
import SuspensionDialog from '@/components/admin/report/suspensionDialog';
import Button from '@/components/common/inputs/button';
import { POINT_REASON_LABELS } from '@/constants/point';
import {
  useAdminLiftSuspension,
  useAdminMemberSuspension,
  useAdminStaffApproval,
} from '@/hooks/admin/mutations/useAdminReportActions';
import { useAdminMember, useAdminMemberPoints } from '@/hooks/admin/queries/useAdminReports';
import useAdminConfirm from '@/hooks/admin/useAdminConfirm';
import type { TAdminMemberDetail, TAdminMemberPoints, TAdminSuspension } from '@/types/admin/TAdminReport';
import { formatAdminDateTime, formatAdminMemberType, isStaffPending, isSuspendedNow } from '@/utils/admin/report';
import { formatPointAmount, formatPoints } from '@/utils/point/point';

interface IMemberPanelProps {
  selectedId: number | null;
}

const BADGE_CLASS = 'rounded-full px-2 py-0.5 text-body-xs whitespace-nowrap';

// 이전 서버 응답에 없는 숫자는 "-"로 보여준다.
const countText = (value: number | undefined, unit: string) => (value === undefined ? '-' : `${value}${unit}`);

const schoolEmailText = (verified: boolean | undefined) =>
  verified === undefined ? '-' : verified ? '인증 완료' : '미인증';

export default function MemberPanel({ selectedId }: IMemberPanelProps) {
  return (
    <section aria-label="회원 상세" className="rounded-2xl border border-coolgray-10 bg-white p-8 shadow-sm">
      {selectedId === null ? (
        <p className="py-10 text-center text-body-m text-coolgray-60">아래 회원 목록에서 회원을 골라주세요.</p>
      ) : (
        <MemberDetail memberId={selectedId} />
      )}
    </section>
  );
}

function MemberDetail({ memberId }: { memberId: number }) {
  const { data: detail, isPending, isError } = useAdminMember(memberId);
  const points = useAdminMemberPoints(memberId);

  if (isPending) return <p className="py-10 text-center text-body-m text-coolgray-60">불러오는 중이에요</p>;
  if (isError || !detail)
    return <p className="py-10 text-center text-body-m text-alert">회원 정보를 불러오지 못했어요.</p>;

  const pointsText = points.data ? formatPoints(points.data.totalPoints) : points.isPending ? '…' : '-';
  const stats = [
    { label: '포인트', value: pointsText, highlight: true },
    { label: '등록 장소', value: countText(detail.registeredPlaceCount, '개') },
    { label: '리뷰', value: countText(detail.reviewCount, '개') },
    { label: '받은 신고', value: `${detail.receivedReportCount}건` },
    { label: '리뷰 신고', value: `${detail.receivedReviewReportCount}건` },
    { label: '장소 신고 정지', value: `${detail.placeReportSuspensionCount}회` },
  ];

  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-10">
      <div className="flex flex-col gap-8">
        <MemberProfile memberId={memberId} detail={detail} />
        <SuspensionHistorySection suspensions={detail.suspensions} />
      </div>
      <div className="flex flex-col gap-8">
        <dl className="grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`flex flex-col gap-1 rounded-xl px-4 py-4 ${stat.highlight ? 'bg-primary-30' : 'bg-coolgray-10'}`}
            >
              <dt className="text-body-xs text-coolgray-60">{stat.label}</dt>
              <dd className={`text-heading-5 ${stat.highlight ? 'text-primary-90' : 'text-coolgray-90'}`}>
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        <PointHistorySection isPending={points.isPending} isError={points.isError} data={points.data} />
      </div>
    </div>
  );
}

// 프로필 표와 교직원 승인·정지·정지 해제 버튼.
function MemberProfile({ memberId, detail }: { memberId: number; detail: TAdminMemberDetail }) {
  const suspend = useAdminMemberSuspension();
  const lift = useAdminLiftSuspension();
  const approveStaff = useAdminStaffApproval();
  const confirm = useAdminConfirm();
  const [suspending, setSuspending] = useState(false);
  const { member } = detail;
  const suspended = isSuspendedNow(member);
  const staffPending = isStaffPending(detail);
  const affiliation = [member.collegeName, member.departmentName].filter(Boolean).join(' ') || '-';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="break-all text-heading-5 text-coolgray-90">{member.nickname ?? member.name ?? '이름 없음'}</h2>
          <span
            className={`${BADGE_CLASS} ${staffPending ? 'bg-alert/10 text-alert' : 'bg-primary-30 text-primary-90'}`}
          >
            {formatAdminMemberType(detail)}
          </span>
          {suspended && (
            <span className={`${BADGE_CLASS} bg-alert/10 text-alert`}>
              정지 ~{formatAdminDateTime(member.suspendedUntil)}
            </span>
          )}
        </div>
        <p className="text-body-s text-coolgray-60">회원 #{member.memberId}</p>
      </div>

      <dl className="flex flex-col gap-1.5 rounded-lg bg-coolgray-10 px-4 py-3 text-body-s">
        <AdminInfoRow label="이름">{member.name ?? '-'}</AdminInfoRow>
        <AdminInfoRow label="닉네임">{member.nickname ?? '-'}</AdminInfoRow>
        <AdminInfoRow label="학번">{member.studentId ?? '-'}</AdminInfoRow>
        <AdminInfoRow label="소속">{affiliation}</AdminInfoRow>
        {/* 교직원이 가입할 때 직접 적은 값. 소속은 성적표에서 오므로 교직원은 비어 있다. */}
        {detail.memberType === 'STAFF' && (
          <AdminInfoRow label="담당 학과">{detail.staffDepartment ?? '-'}</AdminInfoRow>
        )}
        <AdminInfoRow label="가입일">{formatAdminDateTime(detail.joinedAt)}</AdminInfoRow>
        <AdminInfoRow label="학교 이메일">{schoolEmailText(detail.schoolEmailVerified)}</AdminInfoRow>
      </dl>

      <div className="flex flex-wrap gap-2">
        {/* 승인 대기 교직원만 승인 버튼을 보여준다. 승인하면 교직원 배지와 동글맵 쓰기 권한이 생긴다. */}
        {staffPending && (
          <Button
            className="px-5 py-2.5"
            disabled={approveStaff.isPending}
            onClick={() =>
              confirm({
                action: '이 회원을 교직원으로 승인할까요?',
                description: '승인하면 교직원 배지가 붙고 동글맵에 장소와 리뷰를 쓸 수 있어요.',
                confirmText: '교직원 승인',
                onConfirm: () => approveStaff.mutate(memberId),
              })
            }
          >
            교직원 승인
          </Button>
        )}
        <Button variant="alert" className="px-5 py-2.5" onClick={() => setSuspending(true)}>
          {suspended ? '다시 정지' : '정지'}
        </Button>
        <Button
          variant={suspended ? 'outlined' : 'disabled'}
          className="px-5 py-2.5"
          onClick={() =>
            confirm({
              action: '이 회원의 정지를 해제할까요?',
              description: '해제하면 바로 다시 로그인해 동그리를 이용할 수 있어요.',
              confirmText: '정지 해제',
              onConfirm: () => lift.mutate(memberId),
            })
          }
        >
          정지 해제
        </Button>
      </div>

      {suspending && (
        <SuspensionDialog
          member={member}
          title="회원 정지"
          isSubmitting={suspend.isPending}
          onClose={() => setSuspending(false)}
          onSubmit={(days, note) =>
            suspend.mutate({ memberId, body: { days, note } }, { onSuccess: () => setSuspending(false) })
          }
        />
      )}
    </div>
  );
}

// 최근 포인트 내역(회수 포함 최신 10건). 항목 이름은 내 포인트 적립 내역과 같은 문구를 쓴다.
function PointHistorySection({
  isPending,
  isError,
  data,
}: {
  isPending: boolean;
  isError: boolean;
  data: TAdminMemberPoints | undefined;
}) {
  const histories = data?.recentHistories ?? [];
  const message = isPending
    ? '불러오는 중이에요'
    : isError || !data
      ? '포인트 내역을 불러오지 못했어요.'
      : histories.length === 0
        ? '포인트 내역이 없어요.'
        : null;

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-button-m text-coolgray-90">
        최근 포인트 내역 <span className="text-body-xs text-coolgray-60">최신 10건</span>
      </h3>
      {message ? (
        <p className="text-body-s text-coolgray-60">{message}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-coolgray-10 rounded-lg border border-coolgray-20">
          {histories.map((history) => (
            <li key={history.historyId} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <div className="flex min-w-0 flex-col">
                <span className={`text-body-s ${history.revoked ? 'text-coolgray-60' : 'text-coolgray-90'}`}>
                  {POINT_REASON_LABELS[history.reason] ?? history.reason}
                </span>
                <span className="text-body-xs text-coolgray-60">
                  {formatAdminDateTime(history.createdAt)}
                  {history.revoked && ' · 숨김 처리로 회수됨'}
                </span>
              </div>
              <span
                className={`shrink-0 text-button-s ${
                  history.revoked ? 'text-coolgray-30 line-through' : 'font-semibold text-primary-60'
                }`}
              >
                {formatPointAmount(history.amount)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SuspensionHistorySection({ suspensions }: { suspensions: TAdminSuspension[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-button-m text-coolgray-90">정지 이력 {suspensions.length}건</h3>
      {suspensions.length === 0 ? (
        <p className="text-body-s text-coolgray-60">정지 이력이 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-2 text-body-s">
          {suspensions.map((suspension) => (
            <li key={suspension.id} className="flex flex-col gap-0.5 rounded-lg border border-coolgray-20 px-4 py-3">
              <span className="text-coolgray-90">
                {suspension.days}일 · {suspension.source === 'REPORT' ? '신고 처리' : '관리자 판단'}
                {suspension.reportType &&
                  ` (${suspension.reportType === 'PLACE' ? '장소' : '리뷰'} 신고 #${suspension.reportId})`}
              </span>
              <span className="text-body-xs text-coolgray-60">
                {formatAdminDateTime(suspension.startsAt)} ~ {formatAdminDateTime(suspension.endsAt)}
                {suspension.liftedAt && ` · ${formatAdminDateTime(suspension.liftedAt)} 해제`}
              </span>
              {suspension.note && <span className="text-body-xs text-coolgray-90">{suspension.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
