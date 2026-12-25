/** [올해의 어워즈] 공유 대상은 사용자가 기기 공유창에서 직접 선택한다. */
import { useRef, useState } from 'react';

import Instagram from '@/assets/instagram.svg?react';
import Kakao from '@/assets/kakao.svg?react';
import { DEFAULT_AWARDS } from '@/constants/awards';
import { trackEvent } from '@/utils/analytics/analytics';
import { copyAwardLink } from '@/utils/awards/copyLink';
import { awardToast } from '@/utils/awards/notice';
import { downloadPoster, reportAwardError, sharePoster } from '@/utils/awards/output';

const destinations = [
  { id: 'kakao', label: '카카오톡', icon: <Kakao /> },
  { id: 'instagram', label: '인스타그램', icon: <Instagram /> },
  {
    id: 'twitter',
    label: 'X',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 3h5l13 18h-5zM3 21l7.6-8.1M14 10l6.5-7" />
      </svg>
    ),
  },
  {
    id: 'more',
    label: '더보기',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor">
        <circle cx="5" cy="12" r="2" />
        <circle cx="12" cy="12" r="2" />
        <circle cx="19" cy="12" r="2" />
      </svg>
    ),
  },
] as const;

const shareEvents = {
  shared: 'awards_share_handoff',
  cancelled: 'awards_share_cancelled',
  unsupported: 'awards_share_unsupported',
  failed: 'awards_share_failed',
} as const;

export default function AwardActions({ file, names }: { file: File | null; names: string[] }) {
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState('');
  const recorded = useRef(false);
  const [manualLink, setManualLink] = useState('');
  async function copyLink() {
    trackEvent('awards_link_click');
    const url = new URL('/awards', window.location.origin).href;
    const copied = await copyAwardLink(url);
    trackEvent(copied ? 'awards_link_copied' : 'awards_link_failed');
    setManualLink(copied ? '' : url);
    awardToast(copied ? '어워즈 링크를 복사했어요.' : '아래 주소를 직접 복사해주세요.');
  }
  function incomplete() {
    awardToast('어워즈를 완성해야 공유할 수 있어요.');
  }
  // 한 포스터를 여러 앱에 보내도 인기 부문 집계는 첫 출력 요청 시점의 여섯 개로 고정한다.
  function recordSelection() {
    if (recorded.current) return;
    recorded.current = true;
    names.forEach((name, i) =>
      trackEvent('awards_chip_used', {
        award_chip: name,
        method: DEFAULT_AWARDS[i] === name ? 'default' : 'custom',
      }),
    );
  }
  function save() {
    if (!file) {
      trackEvent('awards_save_incomplete');
      return incomplete();
    }
    setNotice('');
    trackEvent('awards_save_click');
    recordSelection();
    try {
      downloadPoster(file);
      trackEvent('awards_save_started');
    } catch {
      trackEvent('awards_save_failed');
      setNotice('저장을 시작하지 못했어요. 다시 시도해주세요.');
    }
  }
  async function share(method: (typeof destinations)[number]['id'], label: string) {
    if (sharing) return;
    if (!file) {
      trackEvent('awards_share_incomplete', { method });
      return incomplete();
    }
    setSharing(true);
    setNotice('');
    trackEvent('awards_share_click', { method });
    recordSelection();
    const result = await sharePoster(file);
    trackEvent(shareEvents[result], { method });
    setSharing(false);
    const app = label === '더보기' ? '원하는 앱' : label;
    if (result === 'unsupported') {
      setNotice('이 브라우저에서는 이미지 공유를 지원하지 않아요. 저장한 뒤 ' + app + '에서 열어주세요.');
    } else if (result === 'failed') {
      reportAwardError('AWARDS_SHARE');
      setNotice('공유창을 열지 못했어요. 저장한 뒤 ' + app + '에서 열어주세요.');
    }
  }
  return (
    <div className="award-output">
      <div className="award-actions" data-award-view="awards_actions_view">
        <button onClick={save} aria-label="이미지 저장">
          <span className="award-icon save" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
          </span>
          저장
        </button>
        {destinations.map(({ id, label, icon }) => (
          <button
            key={id}
            disabled={sharing}
            onClick={() => share(id, label)}
            aria-label={label === '더보기' ? '공유 더보기' : label + ' 공유'}
          >
            <span className={'award-icon ' + id} aria-hidden="true">
              {icon}
            </span>
            {label}
          </button>
        ))}
      </div>
      {file && notice && <p role="status">{notice}</p>}
      <button type="button" className="award-copy" onClick={copyLink}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="m9.5 14.5 5-5M10.5 6.5l2.5-2.5a5 5 0 0 1 7 7l-2.5 2.5M13.5 17.5 11 20a5 5 0 0 1-7-7l2.5-2.5" />
        </svg>
        링크 공유하고 같이 하기
      </button>
      {manualLink && (
        <input
          aria-label="어워즈 링크"
          className="award-manual-link"
          readOnly
          value={manualLink}
          onFocus={(e) => e.currentTarget.select()}
          onClick={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}
