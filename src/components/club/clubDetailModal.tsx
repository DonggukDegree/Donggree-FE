/**
 * [동아리] 상세 모달
 * 카드를 누르면 열린다. 동아리 주소(/clubs/{id})로 바로 열 수 있고, 그 주소의 검색 제목·설명·구조화 데이터를 채운다.
 * 비회원도 보지만 운영진 이름·학과는 서버가 주지 않아 로그인 안내로 대신한다.
 * 사진 아래 모집 상태 배지와 오른쪽 원형 버튼(수정 펜·모집 등록 +·공유), 이름·소속·분야·찜 수(1명 이상일 때), 그 아래 '동아리 정보'·'모집 정보' 탭.
 * 창립일·동아리방이 비어 있으면 등록 상태와 무관하게 '모름'·'없음'으로 보여준다(폼은 둘 중 하나를 고르게 한다).
 * 동아리 정보는 기본 정보 목록(동아리 관련 링크 포함) → 소개 → 운영진, 모집 정보는 상태 안내 박스 → 모집 기수·기간·관련 링크 → 모집 안내.
 * 승인 이력이 있는 회원은 바로 반영, 그 외 회원은 관리자 승인 요청이라 버튼 이름(정보 수정/수정 요청)이 달라진다.
 * 수정·모집 버튼은 교직원에게 숨기고, 비회원은 로그인 유도, 외부인은 읽기 전용 안내, 미인증 학생은 학생 인증 안내를 띄운다.
 * 사진은 옆으로 밀어 넘기고, 좌우 화살표는 손을 대거나 마우스를 올렸을 때만 보인다.
 * 휴대폰과 태블릿에서는 내용이 맨 위일 때 아래로 밀어서도 닫는다(useSheetDragClose).
 * 공유 버튼은 누구에게나 보이며, 휴대폰이면 기기 공유 화면으로, PC면 동아리 링크 복사로 보낸다(게임 결과 공유와 같은 방식).
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import Pencil from '@/assets/icons/pencil.svg?react';
import Plus from '@/assets/icons/plus.svg?react';
import Share from '@/assets/icons/share.svg?react';
import { ClubShield, ClubTagChips, RecruitmentBadge } from '@/components/club/clubBadges';
import { ClubImageFallback } from '@/components/club/clubCard';
import ClubFavoriteButton, { HEART_PATH } from '@/components/club/clubFavoriteButton';
import ClubSlideArrow from '@/components/club/clubSlideArrow';
import Loading from '@/components/common/feedback/loading';
import { CLUB_POINTS } from '@/constants/club';
import usePublicViewer from '@/hooks/auth/usePublicViewer';
import { useClubDetail } from '@/hooks/club/useClubQueries';
import useClubWriteGuard from '@/hooks/club/useClubWriteGuard';
import usePhotoSwipe from '@/hooks/club/usePhotoSwipe';
import useSheetDragClose from '@/hooks/club/useSheetDragClose';
import useTouchReveal from '@/hooks/club/useTouchReveal';
import useClubPageMeta from '@/hooks/seo/useClubPageMeta';
import { useModalStore } from '@/stores/modalStore';
import type { TClubDetail, TClubLink } from '@/types/club/TClub';
import { trackEvent } from '@/utils/analytics/analytics';
import { trackErrorShown } from '@/utils/analytics/analyticsError';
import {
  formatClubDate,
  getRecruitmentStatus,
  getRecruitmentStatusLabel,
  getRecruitmentTone,
  showsClubWriteActions,
  type TRecruitmentTone,
} from '@/utils/club/club';
import { toAssetUrl } from '@/utils/club/clubImage';
import { clubShareText, clubShareUrl } from '@/utils/club/clubShare';
import { formatDateTime } from '@/utils/date';
import { getErrorStatus } from '@/utils/error';
import { shareText } from '@/utils/share/shareText';

interface IClubDetailModalProps {
  clubId: number;
  now: Date;
  onClose: () => void;
}

function ImageGallery({ club }: { club: TClubDetail }) {
  // 대표 사진을 첫 장으로 보여준다.
  const ordered = [...club.images].sort(
    (a, b) => Number(b.id === club.representativeImageId) - Number(a.id === club.representativeImageId),
  );
  const [index, setIndex] = useState(0);
  const swipe = usePhotoSwipe(index, ordered.length, setIndex);
  const arrows = useTouchReveal();

  if (ordered.length === 0)
    return (
      <div className="relative">
        <ClubImageFallback className="aspect-[4/3] w-full" />
        <ClubFavoriteButton clubId={club.id} className="absolute bottom-2 right-2" />
      </div>
    );

  const move = (delta: number) => setIndex((prev) => (prev + delta + ordered.length) % ordered.length);

  // 사진을 가로로 이어 붙인 띠를 옮겨, 버튼을 눌러도 옆으로 미끄러지듯 넘어간다.
  // 사진은 모두 4:3으로 잘라 올리지만 픽셀 반올림(예: 1389×1042)으로 비율이 아주 조금 어긋날 수 있어,
  // contain이면 가장자리에 배경 줄이 비친다. 목록 카드처럼 cover로 칸을 꽉 채운다.
  // 불러오는 동안 보이는 회색은 맨 위 2px를 비워, 사진 위로 밝은 줄이 비치지 않게 한다.
  return (
    <div
      className="group/slides relative aspect-[4/3] w-full touch-pan-y touch-pinch-zoom overflow-hidden bg-[linear-gradient(transparent_2px,var(--color-coolgray-10)_2px)]"
      onTouchStart={(event) => {
        arrows.handleStart();
        swipe.handleStart(event);
      }}
      onTouchMove={swipe.handleMove}
      onTouchEnd={(event) => {
        arrows.handleEnd();
        swipe.handleEnd(event);
      }}
      onTouchCancel={() => {
        arrows.handleEnd();
        swipe.cancel();
      }}
    >
      <div
        className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{
          transform: `translateX(calc(${index * -100}% + ${swipe.offset ?? 0}px))`,
          transition: swipe.offset === null ? undefined : 'none',
        }}
      >
        {ordered.map((image, order) => (
          <img
            key={image.id}
            src={toAssetUrl(image.url)}
            alt={`${club.name} 사진 ${order + 1}`}
            aria-hidden={order !== index}
            className="h-full w-full shrink-0 object-cover"
          />
        ))}
      </div>
      {ordered.length > 1 && (
        <>
          <ClubSlideArrow
            direction="prev"
            label="이전 사진"
            isShown={arrows.isShown}
            isReady={arrows.isReady}
            onClick={() => move(-1)}
            className="left-2"
          />
          <ClubSlideArrow
            direction="next"
            label="다음 사진"
            isShown={arrows.isShown}
            isReady={arrows.isReady}
            onClick={() => move(1)}
            className="right-2"
          />
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {ordered.map((image, dotIndex) => (
              <span
                key={image.id}
                className={`h-1.5 w-1.5 rounded-full ${dotIndex === index ? 'bg-white' : 'bg-white/50'}`}
              />
            ))}
          </div>
        </>
      )}
      <ClubFavoriteButton clubId={club.id} className="absolute bottom-2 right-2" />
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 text-body-s lg:text-body-m">
      <dt className="w-24 shrink-0 text-coolgray-60">{label}</dt>
      <dd className="min-w-0 break-keep text-coolgray-90">{children}</dd>
    </div>
  );
}

// 관련 링크 칩(입력한 이름 ↗). 동아리 정보 탭은 링크가 없으면 줄째 숨기고, 모집 정보 탭은 '미확인'으로 보여준다.
function LinkChips({ links, clubId, area }: { links: TClubLink[]; clubId: number; area: 'info' | 'recruitment' }) {
  if (links.length === 0) return <span className="text-coolgray-60">미확인</span>;
  return (
    <span className="flex flex-wrap gap-1.5">
      {links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent('club_apply_link_click', { club_id: clubId, club_link_area: area })}
          className="inline-flex items-center gap-1 rounded-full redesign:rounded-xl border border-coolgray-30 px-3 py-1 text-body-s text-coolgray-90 hover:border-primary-60 hover:text-primary-60"
        >
          {link.label} ↗
        </a>
      ))}
    </span>
  );
}

type TDetailTab = 'INFO' | 'RECRUITMENT';

const DETAIL_TABS: { value: TDetailTab; label: string }[] = [
  { value: 'INFO', label: '동아리 정보' },
  { value: 'RECRUITMENT', label: '모집 정보' },
];

// 쇼핑몰 상품 상세처럼 칸을 나눈 탭바. 고른 탭은 굵은 글자와 아래 검은 선.
function DetailTabBar({ selected, onSelect }: { selected: TDetailTab; onSelect: (tab: TDetailTab) => void }) {
  return (
    <div role="tablist" className="grid grid-cols-2 border-b border-coolgray-20">
      {DETAIL_TABS.map(({ value, label }) => {
        const isSelected = value === selected;
        return (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelect(value)}
            className={`-mb-px cursor-pointer border-b-2 py-3 text-button-m lg:text-button-l ${
              isSelected ? 'border-coolgray-90 text-coolgray-90' : 'border-transparent text-coolgray-60'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

// 활동 분야 아래 찜 수 안내. 찜 하트와 같은 색·모양이며 0명이면 보이지 않는다.
function FavoriteCount({ count }: { count: number }) {
  // 서버가 값을 아직 주지 않는 동안(배포 순서 차이)에도 깨진 문구 없이 숨긴다.
  if (!(count > 0)) return null;
  return (
    <p className="flex items-center gap-1 text-body-s font-semibold text-[#FF3B5C]">
      <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4 shrink-0">
        <path d={HEART_PATH} fill="#FF3B5C" />
      </svg>
      {count}명의 동글인이 찜한 동아리예요!
    </p>
  );
}

const unknown = <span className="text-coolgray-60">미확인</span>;
const countText = (label: string, count: number | null) => (count === null ? `${label} 미확인` : `${label} ${count}명`);

function ClubInfoTab({ club }: { club: TClubDetail }) {
  const { isGuest } = usePublicViewer();
  const hasMembers = club.generationMemberCount !== null || club.totalMemberCount !== null;
  return (
    <div className="flex flex-col gap-6">
      <dl className="flex flex-col gap-2">
        <InfoRow label="창립일자">{club.foundedDate ? formatClubDate(club.foundedDate) : '모름'}</InfoRow>
        <InfoRow label="활동 기간">
          {club.generation !== null
            ? `${club.generation}기 / ${formatClubDate(club.activityStartDate)} ~ ${formatClubDate(club.activityEndDate)}`
            : '기수 없이 활동 / 매년 3월·9월 활동 확인'}
        </InfoRow>
        <InfoRow label="인원">
          {hasMembers ? (
            <>
              {countText('한 기수', club.generationMemberCount)} / {countText('전체', club.totalMemberCount)}(OB 포함)
              <span className="text-coolgray-60"> ({formatClubDate(club.updatedAt)} 기준)</span>
            </>
          ) : (
            unknown
          )}
        </InfoRow>
        <InfoRow label="동아리방">{club.roomLocation ?? '없음'}</InfoRow>
        <InfoRow label="현재 활동 상태">
          {club.activityConfirmed ? '현재 활동 중' : <span className="text-coolgray-60">현재 활동 미확인</span>}
        </InfoRow>
        {club.links.length > 0 && (
          <InfoRow label="관련 링크">
            <LinkChips links={club.links} clubId={club.id} area="info" />
          </InfoRow>
        )}
      </dl>

      <p className="whitespace-pre-line break-keep text-body-m text-coolgray-90">{club.description}</p>

      {isGuest && (
        <section className="flex flex-col gap-2">
          <h3 className="text-heading-6 text-coolgray-90">운영진</h3>
          <p className="text-body-s text-coolgray-60 redesign:text-coolgray-90">
            운영진 정보는 로그인하면 볼 수 있어요.
          </p>
        </section>
      )}
      {!isGuest && club.officers.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="text-heading-6 text-coolgray-90">{club.generation ? `${club.generation}기 ` : ''}운영진</h3>
          <ul className="flex flex-col gap-1">
            {club.officers.map((officer) => (
              <li key={`${officer.role}-${officer.name}`} className="text-body-s text-coolgray-90">
                <span className="text-coolgray-60">{officer.role}</span>
                {officer.department && <span className="text-coolgray-60"> {officer.department}</span>} {officer.name}
              </li>
            ))}
          </ul>
        </section>
      )}

      {club.registration === 'PROVISIONAL' && (
        <p className="break-keep rounded-xl bg-primary-30 p-4 text-body-s text-primary-90">
          관리자가 임시로 등록한 동아리예요. 정보를 보완해 주시면 확인 후 정식 등록으로 바뀌어요.
          {club.firstRegistrationRewardAvailable && ` 처음 승인받으면 ${CLUB_POINTS.FIRST_REGISTRATION}P를 드려요.`}
        </p>
      )}
    </div>
  );
}

// 모집 정보 탭 맨 위 상태 안내 박스. 배지와 같은 색 계열의 옅은 바탕.
const STATUS_BOX_STYLES: Record<TRecruitmentTone, string> = {
  OPEN: 'bg-alert/10 text-alert',
  ALWAYS: 'bg-primary-30 text-primary-90',
  BEFORE: 'bg-[#7B61FF]/10 text-[#5B3FD9]',
  CLOSED: 'bg-coolgray-10 text-coolgray-60',
};

// 모집 상태 박스 아래에는 현재 모집 건을, 없으면 가장 최근의 지난 모집을 그대로 보여준다.
// 모집 정보가 한 번도 올라오지 않은 동아리도 '모집 전이에요.' 보라 박스를 띄우고, 그 아래 가운데 '모집 정보가 없어요.'를 보여준다.
function RecruitmentTab({ club, now }: { club: TClubDetail; now: Date }) {
  const recruitment = club.recruitment ?? club.previousRecruitment;
  const isPast = club.recruitment === null || getRecruitmentStatus(club.recruitment, now) === 'CLOSED';
  const statusBox = (
    <p
      className={`break-keep rounded-xl p-4 text-button-m ${STATUS_BOX_STYLES[getRecruitmentTone(club.recruitment, now)]}`}
    >
      {getRecruitmentStatusLabel(club.recruitment, now)}
    </p>
  );
  if (!recruitment)
    return (
      <div className="flex flex-col gap-6">
        {statusBox}
        <p className="py-8 text-center text-body-m text-coolgray-60">모집 정보가 없어요.</p>
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      {statusBox}
      {isPast && <p className="-mb-3 text-body-s text-coolgray-60">지난 모집 정보</p>}
      <dl className="flex flex-col gap-2">
        <InfoRow label="모집 기수">{recruitment.generation ? `${recruitment.generation}기` : unknown}</InfoRow>
        <InfoRow label="모집 기간">
          {recruitment.alwaysOpen
            ? '상시모집'
            : `${formatDateTime(recruitment.startsAt ?? '')} ~ ${formatDateTime(recruitment.endsAt ?? '')}`}
          {recruitment.closedEarly && <span className="text-coolgray-60"> (조기 마감)</span>}
        </InfoRow>
        <InfoRow label="관련 링크">
          <LinkChips links={recruitment.links} clubId={club.id} area="recruitment" />
        </InfoRow>
      </dl>
      {recruitment.notice && (
        <p className="whitespace-pre-line break-keep text-body-m text-coolgray-90">{recruitment.notice}</p>
      )}
    </div>
  );
}

// 원형 테두리 아이콘 버튼. 마우스를 올리거나 키보드로 포커스하면 아래에 말풍선으로 이름을 보여준다.
function TooltipIconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <span className="group/tip relative inline-flex">
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-coolgray-30 bg-white text-coolgray-90 hover:border-primary-60 hover:text-primary-60 lg:h-10 lg:w-10"
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-10 mt-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-coolgray-90 px-2 py-1 text-body-xs text-white shadow-md group-hover/tip:block group-focus-within/tip:block"
      >
        {label}
      </span>
    </span>
  );
}

// 페이지를 옮기면 모달은 목록 화면과 함께 내려가므로 따로 닫지 않는다.
function DetailBody({ club, now }: { club: TClubDetail; now: Date }) {
  const navigate = useNavigate();
  const guardWrite = useClubWriteGuard();
  const { user } = usePublicViewer();
  const [tab, setTab] = useState<TDetailTab>('INFO');
  const hasOpenRecruitment = club.recruitment !== null && getRecruitmentStatus(club.recruitment, now) !== 'CLOSED';
  const editLabel = club.canEditDirectly ? '정보 수정' : '수정 요청';
  const recruitmentLabel = hasOpenRecruitment ? '모집 수정' : '모집 등록';
  // 버튼은 교직원(학생이 될 수 없음)에게 숨기고, 비회원은 로그인 유도, 외부인은 읽기 전용 안내, 미인증 학생은 학생 인증 안내.
  const applied = club.canEditDirectly ? 'direct' : 'pending';
  const startEdit = () =>
    guardWrite(() => {
      trackEvent('club_edit_start', { club_id: club.id, club_applied: applied });
      navigate(`/clubs/edit?club=${club.id}`);
    });
  const startRecruitment = () =>
    guardWrite(() => {
      trackEvent('club_recruitment_start', { club_id: club.id, club_applied: applied });
      navigate(`/clubs/recruitment?club=${club.id}`);
    });
  const share = async () => {
    const outcome = await shareText(clubShareText(club.name, clubShareUrl(club.id, window.location.origin)));
    if (outcome === 'copied') toast.success('동아리 링크를 복사했어요.');
    if (outcome === 'failed') toast.error('공유하지 못했어요. 잠시 후 다시 시도해주세요.');
    if (outcome === 'shared' || outcome === 'copied') trackEvent('club_shared', { club_id: club.id });
  };

  return (
    <>
      <ImageGallery club={club} />
      <div className="flex flex-col gap-5 bg-white p-5 lg:p-8">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <RecruitmentBadge recruitment={club.recruitment} now={now} size="lg" />
            <div className="flex gap-2">
              {showsClubWriteActions(user) && (
                <>
                  <TooltipIconButton label={editLabel} onClick={startEdit}>
                    <Pencil className="h-4 w-4 lg:h-5 lg:w-5" />
                  </TooltipIconButton>
                  <TooltipIconButton label={recruitmentLabel} onClick={startRecruitment}>
                    <Plus className="h-4 w-4 lg:h-5 lg:w-5" />
                  </TooltipIconButton>
                </>
              )}
              <TooltipIconButton label="공유하기" onClick={() => void share()}>
                <Share className="h-4 w-4 lg:h-5 lg:w-5" />
              </TooltipIconButton>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <h2 id="club-detail-title" className="text-heading-4 lg:text-heading-3 text-coolgray-90">
              {club.name}
            </h2>
            <ClubShield
              registration={club.registration}
              activityConfirmed={club.activityConfirmed}
              className="h-5 w-5 lg:h-6 lg:w-6"
            />
          </div>
          <ClubTagChips affiliation={club.affiliation} fields={club.fields} size="lg" />
          <FavoriteCount count={club.favoriteCount} />
        </div>

        <DetailTabBar selected={tab} onSelect={setTab} />

        {tab === 'INFO' ? <ClubInfoTab club={club} /> : <RecruitmentTab club={club} now={now} />}
      </div>
    </>
  );
}

export default function ClubDetailModal({ clubId, now, onClose }: IClubDetailModalProps) {
  const { data: club, isLoading, isError, error } = useClubDetail(clubId);
  // 비회원 로그인 유도(z-40)가 뜨면 상세를 그 아래(z-30)로 내려, 흐린 배경 뒤에 두고 유도 모달이 맨 위에 오게 한다.
  // 헤더(z-50)는 그대로 위에 남아 다른 메뉴로는 떠날 수 있다(동글맵과 같음).
  const isLoginPromptOpen = useModalStore((state) => state.type === 'loginPrompt');
  const sheetRef = useSheetDragClose(onClose);
  // 없는 동아리 주소는 검색에서 뺀다.
  useClubPageMeta(clubId, club, getErrorStatus(error) === 404);
  useEffect(() => {
    if (isError) trackErrorShown('club', error, true);
  }, [isError, error]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // PC에서는 떠 있는 동안 뒤 페이지가 스크롤되지 않게 막는다. 함께 뜨는 로그인 유도 모달이 body의 overflow 스타일을
  // 저장했다 되돌리므로, 닫히는 순서와 상관없이 잠금이 남지 않도록 스타일 대신 클래스로 건다.
  useEffect(() => {
    document.body.classList.add('lg:overflow-hidden');
    return () => document.body.classList.remove('lg:overflow-hidden');
  }, []);

  return (
    <div
      className={`fixed inset-0 ${isLoginPromptOpen ? 'z-30' : 'z-50'} flex items-end justify-center bg-overlay lg:items-center lg:p-6`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {/* 시트 위치가 소수점 픽셀에 걸리면 사진 위로 흰 배경이 한 줄 비친다(iOS). 맨 위 1rem은 배경을 비우고 내용이 직접 흰색을 깐다.
          PC에서는 끝에서 튕기며 사진 위로 흰 배경이 드러나지 않도록 튕김을 끈다. */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="club-detail-title"
        className="relative max-h-[92dvh] w-full max-w-[640px] overflow-y-auto overscroll-contain rounded-t-2xl bg-[linear-gradient(transparent_1rem,var(--background-color-white)_1rem)] lg:overscroll-none lg:rounded-2xl"
      >
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 text-heading-6 text-coolgray-90 shadow"
        >
          ×
        </button>
        {isLoading && (
          <div className="bg-white py-20">
            <Loading variant="inline" />
          </div>
        )}
        {isError && (
          <p className="bg-white py-20 text-center text-body-s text-coolgray-60">동아리 정보를 불러오지 못했어요.</p>
        )}
        {club && <DetailBody club={club} now={now} />}
      </div>
    </div>
  );
}
