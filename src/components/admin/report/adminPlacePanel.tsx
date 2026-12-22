/**
 * [관리자 > 신고 관리 > 장소 신고] 장소 상세
 * 아래 장소 목록에서 장소를 누르면 목록 위에 그 장소의 모든 정보를 보여준다(회원 탭의 회원 상세처럼).
 * 왼쪽은 장소 정보(카테고리·영업시간·설명·메뉴·숨은 맛집·좌표·등록자·등록/수정 시각), 오른쪽은 최근 수정 이력과 신고.
 * 위에는 리뷰·평균 별점·신고 수를 모아 두고, 공개 장소 화면을 새 탭으로 열거나 바로 숨김/해제할 수 있다.
 */
import type { ReactNode } from 'react';

import AdminInfoRow from '@/components/admin/report/adminInfoRow';
import AdminMemberCell from '@/components/admin/report/adminMemberCell';
import {
  PlaceEditHistoryList,
  PlaceInfoList,
  PlaceReportHistoryList,
} from '@/components/admin/report/placeDetailSections';
import Button from '@/components/common/inputs/button';
import { PLACE_CATEGORY_BY_VALUE, PLACE_SUB_CATEGORY_LABELS } from '@/constants/place';
import { useAdminPlaceVisibility } from '@/hooks/admin/mutations/useAdminReportActions';
import { useAdminPlace } from '@/hooks/admin/queries/useAdminReports';
import useAdminConfirm from '@/hooks/admin/useAdminConfirm';
import type { TAdminPlaceDetail } from '@/types/admin/TAdminReport';
import { formatAdminDateTime, PLACE_STATUS_LABELS, placeVisibilityConfirm } from '@/utils/admin/report';

interface IAdminPlacePanelProps {
  placeId: number;
  onClose: () => void;
  onSelectMember: (memberId: number) => void;
}

export default function AdminPlacePanel({ placeId, onClose, onSelectMember }: IAdminPlacePanelProps) {
  const { data: detail, isError } = useAdminPlace(placeId);
  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      className="cursor-pointer rounded-sm px-3 py-2 text-button-s text-coolgray-60 hover:text-primary-90"
    >
      닫기
    </button>
  );

  return (
    <section
      aria-label="장소 상세"
      className="flex flex-col gap-6 rounded-2xl border border-coolgray-10 bg-white p-8 shadow-sm"
    >
      {detail ? (
        <PlaceDetailBody detail={detail} closeButton={closeButton} onSelectMember={onSelectMember} />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-heading-5 text-coolgray-90">장소 상세</h2>
            {closeButton}
          </div>
          <p className={`py-10 text-center text-body-m ${isError ? 'text-alert' : 'text-coolgray-60'}`}>
            {isError ? '장소 정보를 불러오지 못했어요.' : '불러오는 중이에요'}
          </p>
        </>
      )}
    </section>
  );
}

function PlaceDetailBody({
  detail,
  closeButton,
  onSelectMember,
}: {
  detail: TAdminPlaceDetail;
  closeButton: ReactNode;
  onSelectMember: (memberId: number) => void;
}) {
  const visibility = useAdminPlaceVisibility();
  const confirm = useAdminConfirm();
  const { place } = detail;
  const category = PLACE_CATEGORY_BY_VALUE[place.category];
  const hidden = place.status === 'HIDDEN';
  const stats = [
    { label: '리뷰', value: `${detail.reviewCount}개` },
    { label: '숨긴 리뷰', value: `${detail.hiddenReviewCount}개`, alert: detail.hiddenReviewCount > 0 },
    { label: '평균 별점', value: detail.averageRating === null ? '-' : `★ ${detail.averageRating.toFixed(1)}` },
    { label: '대기 신고', value: `${detail.pendingReportCount}건`, alert: detail.pendingReportCount > 0 },
    { label: '전체 신고', value: `${detail.totalReportCount}건` },
  ];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="flex flex-wrap items-center gap-2 text-heading-5 text-coolgray-90">
            <span className="break-all">
              {category.emoji} {place.name}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-body-xs ${hidden ? 'bg-alert/10 text-alert' : 'bg-primary-30 text-primary-90'}`}
            >
              {PLACE_STATUS_LABELS[place.status]}
            </span>
          </h2>
          <p className="text-body-s text-coolgray-60">
            {category.label} &gt; {PLACE_SUB_CATEGORY_LABELS[place.subCategory]} · 장소 #{place.id}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {/* 사용자에게 보이는 장소 화면. 관리 화면을 유지하도록 새 탭으로 연다. 숨긴 장소는 사용자 화면에 나오지 않는다. */}
          <a
            href={`/map/places/${place.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-sm border border-coolgray-30 px-4 py-2 text-button-s text-coolgray-90 hover:border-primary-60 hover:text-primary-90"
          >
            장소 화면 열기 ↗
          </a>
          <Button
            variant={hidden ? 'outlined' : 'alert'}
            className="px-4 py-2"
            disabled={visibility.isPending}
            onClick={() =>
              confirm({
                ...placeVisibilityConfirm(place.name, !hidden),
                onConfirm: () => visibility.mutate({ placeId: place.id, hidden: !hidden }),
              })
            }
          >
            {hidden ? '숨김 해제' : '장소 숨김'}
          </Button>
          {closeButton}
        </div>
      </div>

      <dl className="grid grid-cols-5 gap-3 text-center">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg bg-coolgray-10 px-2 py-3">
            <dt className="text-body-xs text-coolgray-60">{stat.label}</dt>
            <dd className={`mt-1 text-heading-6 ${stat.alert ? 'text-alert' : 'text-coolgray-90'}`}>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-8">
        <div className="flex flex-col gap-3">
          <h3 className="text-button-m text-coolgray-90">장소 정보</h3>
          <PlaceInfoList place={place}>
            <AdminInfoRow label="등록자">
              <AdminMemberCell member={detail.registrant} onSelect={onSelectMember} />
            </AdminInfoRow>
            <AdminInfoRow label="최초 등록">{formatAdminDateTime(place.createdAt)}</AdminInfoRow>
            <AdminInfoRow label="정보 수정">{formatAdminDateTime(place.infoUpdatedAt)}</AdminInfoRow>
            <AdminInfoRow label="좌표">
              {detail.latitude.toFixed(6)}, {detail.longitude.toFixed(6)}
            </AdminInfoRow>
          </PlaceInfoList>
        </div>
        <div className="flex flex-col gap-6">
          <PlaceEditHistoryList placeId={place.id} histories={detail.editHistories} onSelectMember={onSelectMember} />
          <PlaceReportHistoryList reports={detail.placeReports} onSelectMember={onSelectMember} />
        </div>
      </div>
    </>
  );
}
