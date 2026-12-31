/** [올해의 어워즈] 공유 대상은 사용자가 기기 공유창에서 직접 선택한다. */
import { useRef, useState } from 'react';

import AwardLabel from '@/components/awards/awardLabel';
import { DEFAULT_AWARDS } from '@/constants/awards';
import { trackEvent } from '@/utils/analytics/analytics';
import { awardShareText, copyAwardLink, selectInvitation } from '@/utils/awards/copyLink';
import { awardToast } from '@/utils/awards/notice';
import {
  downloadPoster,
  reportAwardError,
  shareAwardInvitation,
  sharePoster,
  usesAwardShareSheet,
} from '@/utils/awards/output';

type TShareMethod = 'sns' | 'link';

const shareEvents = {
  shared: 'awards_share_handoff',
  cancelled: 'awards_share_cancelled',
  unsupported: 'awards_share_unsupported',
  failed: 'awards_share_failed',
} as const;

const invitationEvents = {
  shared: 'awards_share_link_handoff',
  cancelled: 'awards_share_link_cancelled',
  unsupported: 'awards_share_link_unsupported',
  failed: 'awards_share_link_failed',
} as const;

export default function AwardActions({ file, names }: { file: File | null; names: string[] }) {
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState('');
  const recorded = useRef(false);
  const [manualLink, setManualLink] = useState('');
  const [copyOption, setCopyOption] = useState<TShareMethod | null>(null);

  async function copyLink(method: TShareMethod) {
    const text = awardShareText(window.location.origin, method);
    const copied = await copyAwardLink(text);
    if (method === 'link') trackEvent(copied ? 'awards_link_copied' : 'awards_link_failed');
    else trackEvent(copied ? 'awards_share_link_copied' : 'awards_share_copy_failed', { method });
    setCopyOption(null);
    setManualLink(copied ? '' : text);
    awardToast(copied ? '초대 문구와 링크를 복사했어요.' : '아래 초대 문구와 링크를 직접 복사해주세요.');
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
      const result = downloadPoster(file);
      if (result === 'blocked') {
        trackEvent('awards_save_failed');
        reportAwardError('AWARDS_SAVE');
        setNotice('새 탭을 열 수 없어요. 팝업을 허용하거나 SNS로 공유에서 이미지를 저장해주세요.');
        return;
      }
      trackEvent(result === 'preview' ? 'awards_save_preview' : 'awards_save_started');
    } catch {
      trackEvent('awards_save_failed');
      reportAwardError('AWARDS_SAVE');
      setNotice('저장을 시작하지 못했어요. 다시 시도해주세요.');
    }
  }
  async function share(method: TShareMethod) {
    if (sharing) return;
    if (method !== 'link' && !file) {
      trackEvent('awards_share_incomplete', { method });
      return incomplete();
    }
    if (method === 'link') trackEvent('awards_link_click');
    else {
      trackEvent('awards_share_click', { method });
      recordSelection();
    }
    setSharing(true);
    setNotice('');
    setManualLink('');
    setCopyOption(null);
    try {
      if (!usesAwardShareSheet()) {
        await copyLink(method);
        return;
      }
      const text = awardShareText(window.location.origin, method);
      if (method === 'sns' && file) {
        const result = await sharePoster(file, text);
        trackEvent(shareEvents[result], { method });
        if (result === 'shared' || result === 'cancelled') return;
        if (result === 'failed') reportAwardError('AWARDS_SHARE');
      }
      const invitation = await shareAwardInvitation(text);
      trackEvent(invitationEvents[invitation], { method });
      if (invitation === 'failed') reportAwardError('AWARDS_SHARE');
      if (invitation === 'cancelled') return;
      if (invitation !== 'shared') setCopyOption(method);
      else if (method !== 'link') setNotice('사진은 포함되지 않아요. 완성한 포스터는 저장해서 보내주세요.');
    } finally {
      setSharing(false);
    }
  }
  return (
    <div className="award-output">
      <div className="award-actions" data-award-view="awards_actions_view">
        <button onClick={save} aria-label="이미지 저장">
          <span className="award-icon" aria-hidden="true">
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
          <AwardLabel>이미지 저장</AwardLabel>
        </button>
        <button type="button" disabled={sharing} onClick={() => share('sns')}>
          <span className="award-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 15V3m-4.5 4.5L12 3l4.5 4.5M7 10H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" />
            </svg>
          </span>
          <AwardLabel>SNS로 공유</AwardLabel>
        </button>
      </div>
      {file && notice && <p role="status">{notice}</p>}
      {copyOption && (
        <div className="award-copy-option">
          <span role="status">
            {window.isSecureContext
              ? '공유창을 열 수 없어요. 초대 문구와 링크를 복사할 수 있어요.'
              : '이 주소에서는 공유창을 열 수 없어요. HTTPS로 접속하거나 링크를 복사해주세요.'}
          </span>
          <button type="button" onClick={() => copyLink(copyOption)}>
            복사
          </button>
        </div>
      )}
      <button type="button" className="award-copy" disabled={sharing} onClick={() => share('link')}>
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
        <AwardLabel>링크 공유하고 같이 하기</AwardLabel>
      </button>
      {manualLink && (
        <textarea
          rows={5}
          aria-label="어워즈 초대 문구와 링크"
          className="award-manual-link"
          readOnly
          value={manualLink}
          onFocus={(e) => selectInvitation(e.currentTarget)}
          onClick={(e) => {
            const input = e.currentTarget;
            // WebKit이 탭 위치로 커서를 옮긴 뒤 전체 문구를 선택한다.
            requestAnimationFrame(() => {
              if (document.activeElement === input) selectInvitation(input);
            });
          }}
        />
      )}
    </div>
  );
}
