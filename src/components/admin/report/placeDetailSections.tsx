/**
 * [관리자 > 신고 관리] 장소 정보·최근 수정 이력·장소 신고 목록 조각
 * 장소 신고 상세(위 신고 처리)와 하단 장소 목록의 장소 상세가 같은 모양·같은 되돌리기 동작을 쓰도록 나눠 둔다.
 */
import type { ReactNode } from 'react';

import AdminInfoRow from '@/components/admin/report/adminInfoRow';
import AdminMemberCell from '@/components/admin/report/adminMemberCell';
import Button from '@/components/common/inputs/button';
import { PLACE_TAG_LABELS } from '@/constants/place';
import { useAdminRevertEdit } from '@/hooks/admin/mutations/useAdminReportActions';
import useAdminConfirm from '@/hooks/admin/useAdminConfirm';
import type {
  TAdminEditHistory,
  TAdminInfoSnapshot,
  TAdminMember,
  TAdminPlaceReport,
} from '@/types/admin/TAdminReport';
import {
  describeInfoChanges,
  formatAdminDateTime,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  STATUS_BADGE_CLASS,
} from '@/utils/admin/report';
import { formatMenuPrice } from '@/utils/place/place';

// 영업시간·설명·메뉴(가격·추천)·숨은 맛집. children은 표 끝에 덧붙일 줄(카테고리·좌표 등)이다.
export function PlaceInfoList({ place, children }: { place: TAdminInfoSnapshot; children?: ReactNode }) {
  return (
    <dl className="flex flex-col gap-1.5 rounded-lg bg-coolgray-10 px-4 py-3 text-body-s">
      <AdminInfoRow label="영업시간">{place.businessHours ?? '-'}</AdminInfoRow>
      <AdminInfoRow label="설명">
        <span className="whitespace-pre-line">{place.description ?? '-'}</span>
      </AdminInfoRow>
      <AdminInfoRow label="메뉴">
        {place.menus
          .map((menu) => `${menu.name} ${formatMenuPrice(menu.price)}${menu.recommended ? '(추천)' : ''}`)
          .join(', ') || '-'}
      </AdminInfoRow>
      <AdminInfoRow label="숨은 맛집">{place.tags.map((tag) => PLACE_TAG_LABELS[tag]).join(', ') || '-'}</AdminInfoRow>
      {children}
    </dl>
  );
}

// 최근 수정 이력. 바뀐 항목만 보여주고 수정 전 값으로 되돌릴 수 있다. 수정자 정지는 신고 상세에서만 준다.
export function PlaceEditHistoryList({
  placeId,
  histories,
  onSelectMember,
  onSuspendEditor,
}: {
  placeId: number;
  histories: TAdminEditHistory[];
  onSelectMember: (memberId: number) => void;
  onSuspendEditor?: (editor: TAdminMember) => void;
}) {
  const revert = useAdminRevertEdit();
  const confirm = useAdminConfirm();

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-button-m text-coolgray-90">최근 수정 이력</h3>
      {histories.length === 0 ? (
        <p className="text-body-s text-coolgray-60">수정 이력이 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {histories.map((history) => (
            <li key={history.historyId} className="flex flex-col gap-2 rounded-lg border border-coolgray-20 p-3">
              <span className="flex flex-wrap items-center gap-2 text-body-xs text-coolgray-60">
                {formatAdminDateTime(history.editedAt)}
                <AdminMemberCell label="수정자" member={history.editor} onSelect={onSelectMember} />
              </span>
              <ul className="flex flex-col gap-0.5 text-body-s text-coolgray-90">
                {describeInfoChanges(history.before, history.after).map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
              <span className="flex gap-2">
                <Button
                  variant="outlined"
                  className="px-3 py-1.5"
                  onClick={() =>
                    confirm({
                      action: '이 수정 전 정보로 되돌릴까요?',
                      description:
                        '영업시간·설명·메뉴·숨은 맛집이 이 수정 전 값으로 바뀌고, 관리자 수정으로 이력에 남아요.',
                      confirmText: '되돌리기',
                      danger: true,
                      onConfirm: () => revert.mutate({ placeId, historyId: history.historyId }),
                    })
                  }
                >
                  이 수정 되돌리기
                </Button>
                {history.editor && onSuspendEditor && (
                  <Button
                    variant="outlined"
                    className="px-3 py-1.5"
                    onClick={() => history.editor && onSuspendEditor(history.editor)}
                  >
                    수정자 정지
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// 이 장소에 들어온 신고(최신순). 상태·사유·신고 시각·신고자.
export function PlaceReportHistoryList({
  reports,
  onSelectMember,
}: {
  reports: TAdminPlaceReport[];
  onSelectMember?: (memberId: number) => void;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-button-m text-coolgray-90">이 장소의 신고 {reports.length}건</h3>
      {reports.length === 0 ? (
        <p className="text-body-s text-coolgray-60">신고가 없어요.</p>
      ) : (
        <ul className="flex flex-col gap-1.5 text-body-s">
          {reports.map((item) => (
            <li key={item.reportId} className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-body-xs ${STATUS_BADGE_CLASS[item.status]}`}>
                {REPORT_STATUS_LABELS[item.status]}
              </span>
              {REPORT_REASON_LABELS[item.reason]}
              {item.description && <span className="text-coolgray-60">· {item.description}</span>}
              <span className="text-body-xs text-coolgray-60">{formatAdminDateTime(item.createdAt)}</span>
              <AdminMemberCell member={item.reporter} onSelect={onSelectMember} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
