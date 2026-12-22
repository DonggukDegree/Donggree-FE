/**
 * [동글맵] 장소 정보 본문
 * 주소는 저장하지 않으므로 좌표로 실시간 조회해 보여준다. 최초 등록자는 등록일 뒤에 닉네임으로 보여주고
 * (탈퇴했으면 "탈퇴한 회원"), 수정자는 표시하지 않는다.
 * 영업시간·설명·메뉴는 인증 회원 누구나 고치고 신고할 수 있어 장소 수정·신고 칩을 두며, 미인증 회원도 칩은 보게 한다.
 * 이름 아래에 평균 별점·리뷰 수를 두고, 아래 리뷰 영역에서 목록·작성·신고를 한다.
 * 숨은 맛집 태그가 있으면 카테고리 줄보다 위에 선정 배너를 둔다.
 * 카테고리·가게명 오른쪽 끝에 작은 원형 북마크·공유 버튼(PlaceHeaderActions)을 둔다.
 */
import { Fragment, type ReactNode, useState } from 'react';

import Pencil from '@/assets/icons/pencil.svg?react';
import Siren from '@/assets/icons/siren.svg?react';
import PlaceHeaderActions from '@/components/map/placeHeaderActions';
import PlaceReviewSection from '@/components/map/placeReviewSection';
import StaffBadge from '@/components/map/staffBadge';
import {
  PLACE_CATEGORY_BY_VALUE,
  PLACE_MENU_PREVIEW_COUNT,
  PLACE_SUB_CATEGORY_LABELS,
  PLACE_TAG_LABELS,
  WITHDRAWN_MEMBER_LABEL,
} from '@/constants/place';
import usePlaceAddress from '@/hooks/place/usePlaceAddress';
import type { TPlaceDetail, TPlaceMenu } from '@/types/place/TPlace';
import { formatMenuPrice, formatPlaceDate, sortMenusForDisplay } from '@/utils/place/place';
import { formatAverageRating } from '@/utils/place/placeReview';

interface IPlaceDetailContentProps {
  place: TPlaceDetail;
  onEdit: () => void;
  onReport: () => void;
}

const CHIP_CLASS =
  'flex cursor-pointer items-center gap-1 rounded-full border border-coolgray-30 px-2.5 py-0.5 text-body-xs text-coolgray-60';

export default function PlaceDetailContent({ place, onEdit, onReport }: IPlaceDetailContentProps) {
  const category = PLACE_CATEGORY_BY_VALUE[place.category];
  const { address, isLoading: isAddressLoading } = usePlaceAddress(place.latitude, place.longitude);
  const [showAllMenus, setShowAllMenus] = useState(false);
  const sortedMenus = sortMenusForDisplay(place.menus);
  const menus = showAllMenus ? sortedMenus : sortedMenus.slice(0, PLACE_MENU_PREVIEW_COUNT);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        {place.tags.length > 0 && (
          <p
            aria-label="숨은 맛집"
            className="mb-3 rounded-lg bg-primary-30 px-4 py-3 text-center text-body-s font-semibold break-keep text-primary-60"
          >
            {/* 태그 이름(예: 밥약 맛집)이 줄 끝에서 둘로 갈라지지 않게 태그마다 한 덩어리로 묶는다. */}
            🎊 동글인 선정 동국대{' '}
            {place.tags.map((tag, index) => (
              <Fragment key={tag}>
                {index > 0 && ' '}
                <span className="whitespace-nowrap">
                  {PLACE_TAG_LABELS[tag]}
                  {index < place.tags.length - 1 && ','}
                </span>
              </Fragment>
            ))}{' '}
            👑
          </p>
        )}
        {/* 카테고리·가게명 두 줄 오른쪽 끝에 북마크·공유 원형 버튼. 가게명이 길어도 버튼 자리를 침범하지 않는다. */}
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="flex items-center gap-1.5 text-body-s text-coolgray-60">
              <span aria-hidden="true">{category.emoji}</span>
              {category.label} &gt; {PLACE_SUB_CATEGORY_LABELS[place.subCategory]}
            </p>
            <h2 className="text-heading-5 text-coolgray-90 break-keep">{place.name}</h2>
          </div>
          <PlaceHeaderActions place={place} />
        </div>
        <p className="flex items-center gap-1 text-body-s text-coolgray-60">
          {place.averageRating === null ? (
            '아직 리뷰가 없어요'
          ) : (
            <>
              <span aria-hidden="true" className="text-primary-60">
                ★
              </span>
              <span className="text-coolgray-90">{formatAverageRating(place.averageRating)}</span>
              <span>· 리뷰 {place.reviewCount}</span>
            </>
          )}
        </p>
      </div>

      <dl className="flex flex-col gap-3 text-body-s">
        <InfoRow label="주소">
          {isAddressLoading ? '주소를 불러오는 중이에요' : (address ?? '주소를 확인할 수 없어요')}
        </InfoRow>
        {place.businessHours && <InfoRow label="영업시간">{place.businessHours}</InfoRow>}
      </dl>

      {place.description && (
        <p className="whitespace-pre-line break-keep text-body-s text-coolgray-90">{place.description}</p>
      )}

      {place.menus.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="text-button-m text-coolgray-90">메뉴</h3>
          <ul className="flex flex-col divide-y divide-coolgray-10 border-y border-coolgray-10">
            {withMenuKeys(menus).map(({ key, menu }) => (
              <li key={key} className="flex justify-between gap-4 py-2.5 text-body-s">
                <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className="break-keep text-coolgray-90">{menu.name}</span>
                  {menu.recommended && (
                    <span className="shrink-0 rounded-sm bg-primary-30 px-1.5 py-0.5 text-body-xs font-semibold text-primary-60">
                      👍 추천
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-coolgray-90">{formatMenuPrice(menu.price)}</span>
              </li>
            ))}
          </ul>
          {place.menus.length > PLACE_MENU_PREVIEW_COUNT && (
            <button
              type="button"
              onClick={() => setShowAllMenus((value) => !value)}
              className="cursor-pointer self-center text-button-s text-coolgray-60 hover:text-primary-60"
            >
              {showAllMenus ? '메뉴 접기' : `메뉴 더보기 (${place.menus.length - PLACE_MENU_PREVIEW_COUNT})`}
            </button>
          )}
        </section>
      )}

      <PlaceReviewSection place={place} />

      <div className="flex flex-wrap items-center gap-2">
        <p className="text-body-xs text-coolgray-60">
          최초 등록 {formatPlaceDate(place.createdAt)}{' '}
          {/* 닉네임과 교직원 배지를 한 덩어리로 묶어 배지를 닉네임 세로 가운데에 맞춘다. 묶음의 기준선은 닉네임 글자라
              앞뒤 문장과도 줄이 맞는다. */}
          <span className="inline-flex items-center gap-1">
            {place.registrantNickname ?? WITHDRAWN_MEMBER_LABEL}
            {place.registrantStaff && <StaffBadge />}
          </span>{' '}
          등록 · 마지막 수정 {formatPlaceDate(place.updatedAt)}
        </p>
        {/* 칩 둘은 함께 줄바꿈되고 오른쪽 끝에 붙는다. 좁은 화면에서도 말풍선이 칩 가운데 아래에 들어오게 하기 위함이다. */}
        <div className="ml-auto flex items-center gap-2">
          {/* 호버·키보드 포커스 시 칩 아래 가운데에 위쪽 꼬리 말풍선을 띄운다. 꼬리는 말풍선 가운데에서 칩을 가리킨다. */}
          <div className="group relative">
            <button
              type="button"
              aria-describedby="place-edit-tooltip"
              onClick={onEdit}
              className={`${CHIP_CLASS} hover:border-primary-60 hover:text-primary-60`}
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
              장소 수정
            </button>
            <span
              id="place-edit-tooltip"
              role="tooltip"
              className="pointer-events-none absolute top-full left-1/2 z-10 mt-2 -translate-x-1/2 translate-y-1 rounded-lg bg-coolgray-90 px-3 py-1.5 text-body-xs whitespace-nowrap text-white opacity-0 shadow-md transition duration-150 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
            >
              <span
                aria-hidden="true"
                className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-coolgray-90"
              />
              장소 정보를 추가해주세요!
            </span>
          </div>
          <button type="button" onClick={onReport} className={`${CHIP_CLASS} hover:border-alert hover:text-alert`}>
            <Siren aria-hidden="true" className="h-3.5 w-3.5" />
            신고
          </button>
        </div>
      </div>
    </div>
  );
}

// 메뉴에는 ID가 없어 이름·가격과 같은 항목의 등장 순번으로 안정적인 key를 만든다.
function withMenuKeys(menus: TPlaceMenu[]) {
  const seen = new Map<string, number>();
  return menus.map((menu) => {
    const base = `${menu.name}:${menu.price ?? ''}:${menu.recommended}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { key: `${base}:${count}`, menu };
  });
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-14 shrink-0 text-coolgray-60">{label}</dt>
      <dd className="whitespace-pre-line break-keep text-coolgray-90">{children}</dd>
    </div>
  );
}
