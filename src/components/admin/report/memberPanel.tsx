/**
 * [관리자 > 신고 관리 > 회원] 회원 상세
 * 아래 회원 목록(학번·이름·닉네임 검색, 정지 중 필터)에서 고른 회원의 받은 신고·정지 이력을 확인한다.
 * 신고와 별개로 정지(일수 입력)하거나, 정지 중인 회원을 언제든 해제할 수 있다.
 * 회원 유형을 함께 보여주고, 승인 대기 교직원은 확인 후 교직원으로 승인한다.
 */
import { useState } from 'react';

import AdminMemberCell from '@/components/admin/report/adminMemberCell';
import SuspensionDialog from '@/components/admin/report/suspensionDialog';
import Button from '@/components/common/inputs/button';
import {
  useAdminLiftSuspension,
  useAdminMemberSuspension,
  useAdminStaffApproval,
} from '@/hooks/admin/mutations/useAdminReportActions';
import { useAdminMember } from '@/hooks/admin/queries/useAdminReports';
import useAdminConfirm from '@/hooks/admin/useAdminConfirm';
import { formatAdminDateTime, formatAdminMemberType, isStaffPending, isSuspendedNow } from '@/utils/admin/report';

interface IMemberPanelProps {
  selectedId: number | null;
}

export default function MemberPanel({ selectedId }: IMemberPanelProps) {
  return (
    <section aria-label="회원 상세" className="rounded-2xl bg-white p-6 shadow-sm">
      {selectedId === null ? (
        <p className="py-10 text-center text-body-m text-coolgray-60">아래 회원 목록에서 회원을 골라주세요.</p>
      ) : (
        <MemberDetail memberId={selectedId} />
      )}
    </section>
  );
}

function MemberDetail({ memberId }: { memberId: number }) {
  const { data: detail, isPending } = useAdminMember(memberId);
  const suspend = useAdminMemberSuspension();
  const lift = useAdminLiftSuspension();
  const approveStaff = useAdminStaffApproval();
  const confirm = useAdminConfirm();
  const [suspending, setSuspending] = useState(false);

  if (isPending || !detail) return <p className="py-10 text-center text-body-m text-coolgray-60">불러오는 중이에요</p>;
  const suspended = isSuspendedNow(detail.member);
  const staffPending = isStaffPending(detail);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <AdminMemberCell member={detail.member} />
        <p className="flex flex-wrap items-center gap-1.5 text-body-xs text-coolgray-60">
          {staffPending ? (
            <span className="rounded-full bg-alert/10 px-2 py-0.5 text-body-xs text-alert">교직원 승인 대기</span>
          ) : (
            <span>{formatAdminMemberType(detail)}</span>
          )}
          <span>· 가입 {formatAdminDateTime(detail.joinedAt)}</span>
        </p>
      </div>
      {/* 승인 대기 교직원만 승인 버튼을 보여준다. 승인하면 교직원 배지와 동글맵 쓰기 권한이 생긴다. */}
      {staffPending && (
        <Button
          className="py-2"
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
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-coolgray-10 px-2 py-3">
          <dt className="text-body-xs text-coolgray-60">받은 신고</dt>
          <dd className="text-heading-5 text-coolgray-90">{detail.receivedReportCount}</dd>
        </div>
        <div className="rounded-lg bg-coolgray-10 px-2 py-3">
          <dt className="text-body-xs text-coolgray-60">리뷰 신고</dt>
          <dd className="text-heading-5 text-coolgray-90">{detail.receivedReviewReportCount}</dd>
        </div>
        <div className="rounded-lg bg-coolgray-10 px-2 py-3">
          <dt className="text-body-xs text-coolgray-60">장소 신고 정지</dt>
          <dd className="text-heading-5 text-coolgray-90">{detail.placeReportSuspensionCount}</dd>
        </div>
      </dl>
      <div className="flex gap-2">
        <Button variant="alert" className="flex-1 py-2" onClick={() => setSuspending(true)}>
          {suspended ? '다시 정지' : '정지'}
        </Button>
        <Button
          variant={suspended ? 'outlined' : 'disabled'}
          className="flex-1 py-2"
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
      <section className="flex flex-col gap-2">
        <h3 className="text-button-m text-coolgray-90">정지 이력 {detail.suspensions.length}건</h3>
        {detail.suspensions.length === 0 ? (
          <p className="text-body-s text-coolgray-60">정지 이력이 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-body-s">
            {detail.suspensions.map((suspension) => (
              <li key={suspension.id} className="flex flex-col gap-0.5 rounded-lg border border-coolgray-20 p-3">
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
      {suspending && (
        <SuspensionDialog
          member={detail.member}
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
