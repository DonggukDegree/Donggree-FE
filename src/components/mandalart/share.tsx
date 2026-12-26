/** [만다라트 > 공유] 클릭 시점에 기기의 공유 권한이 유지되도록 파일을 미리 준비한다. */
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import type { TPlan } from '@/types/mandalart/TMandalart';
import { trackEvent } from '@/utils/analytics/analytics';
import { draw } from '@/utils/mandalart/draw';
import { fonts } from '@/utils/mandalart/fonts';
import { recordStyle, reportPlanError, styleParams } from '@/utils/mandalart/tracking';
import { invitationUrl } from '@/utils/share/campaign';
import {
  copyInvitation,
  openPhotoPreview,
  selectInvitation,
  shareInvitation,
  sharePoster,
  usesShareSheet,
} from '@/utils/share/poster';

import Icon from './icon';

export default function Share({ plan, saved = false, busy = false }: { plan: TPlan; saved?: boolean; busy?: boolean }) {
  const [ready, setReady] = useState<{ plan: TPlan; file: File } | null>(null);
  const file = ready?.plan === plan ? ready.file : null;
  const [sharing, setSharing] = useState(false);
  const [fallback, setFallback] = useState<'copy' | 'manual' | null>(null);
  const invitation = [
    '🍀 나의 2027 만다라트',
    '2027년에 꼭 이루고 싶은 여덟 가지는?',
    '🔗 같이 만들기 ' + invitationUrl(window.location.origin, 'mandalart', 'sns'),
  ].join('\n');
  useEffect(() => {
    let active = true;
    recordStyle(plan, 'view');
    const exportFailed = () => {
      if (!active) return;
      reportPlanError('MANDALART_EXPORT');
      toast.error('이미지를 준비하지 못했어요. 다시 시도해 주세요.');
    };
    async function prepare() {
      try {
        await document.fonts.load('20px ' + fonts[plan.f]!.family);
      } catch {
        if (active) {
          reportPlanError('MANDALART_FONT');
          toast.error('글꼴을 불러오지 못해 저장할 수 없어요.');
        }
        return;
      }
      if (!active) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 2160;
        canvas.height = 2700;
        draw(canvas, plan, 'full', 0, saved);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!active) return;
        if (!blob) return exportFailed();
        setReady({ plan, file: new File([blob], '2027-mandalart.png', { type: 'image/png' }) });
      } catch {
        exportFailed();
      }
    }
    void prepare();
    return () => {
      active = false;
    };
  }, [plan, saved]);
  function save() {
    if (!file) return;
    recordStyle(plan, 'download');
    trackEvent('mandalart_download', styleParams(plan));
    try {
      if (openPhotoPreview(file, '2027 만다라트') === 'preview') {
        trackEvent('mandalart_save_preview');
        return;
      }
      toast.error('새 탭을 열 수 없어요. 팝업을 허용한 뒤 다시 눌러 주세요.');
    } catch {
      toast.error('저장 화면을 열지 못했어요. 다시 시도해 주세요.');
    }
    trackEvent('mandalart_preview_failed');
    reportPlanError('MANDALART_PREVIEW');
  }
  async function copy() {
    const copied = await copyInvitation(invitation);
    trackEvent(copied ? 'mandalart_link_copied' : 'mandalart_copy_failed');
    setFallback(copied ? null : 'manual');
    if (copied) toast.success('초대 문구와 링크를 복사했어요. 이미지는 저장해서 함께 보내 주세요.');
  }
  async function share() {
    if (!file || sharing) return;
    recordStyle(plan, 'share');
    trackEvent('mandalart_share', styleParams(plan));
    setSharing(true);
    setFallback(null);
    try {
      if (!usesShareSheet()) return await copy();
      const result = await sharePoster(file, invitation);
      if (result === 'shared') return trackEvent('mandalart_share_handoff');
      if (result === 'cancelled') return trackEvent('mandalart_share_cancelled');
      if (result === 'failed') {
        trackEvent('mandalart_share_failed');
        reportPlanError('MANDALART_SHARE');
      } else trackEvent('mandalart_share_unsupported');
      const textOnly = await shareInvitation(invitation);
      if (textOnly === 'shared') {
        trackEvent('mandalart_share_text');
        toast('문구와 링크만 공유했어요. 이미지는 저장해서 함께 보내 주세요.');
      } else if (textOnly === 'cancelled') trackEvent('mandalart_share_cancelled');
      else {
        if (textOnly === 'failed' && result !== 'failed') reportPlanError('MANDALART_SHARE');
        trackEvent('mandalart_share_fallback');
        setFallback('copy');
      }
    } finally {
      setSharing(false);
    }
  }
  return (
    <div id={saved ? undefined : 'options'} className={saved ? 'saved-share' : undefined}>
      <div id="share">
        <button type="button" disabled={!file || busy} onClick={save}>
          <span className="save">
            <Icon name="save" />
          </span>
          이미지 저장
        </button>
        <button type="button" disabled={!file || busy || sharing} onClick={() => void share()}>
          <span>
            <Icon name="share" />
          </span>
          SNS로 공유
        </button>
      </div>
      {fallback === 'copy' && (
        <div className="share-fallback" role="status">
          {window.isSecureContext ? '공유창을 열 수 없어요.' : '이 주소에서는 공유창을 열 수 없어요.'}
          <button type="button" onClick={() => void copy()}>
            초대 문구와 링크 복사
          </button>
        </div>
      )}
      {fallback === 'manual' && (
        <textarea
          className="share-fallback"
          rows={4}
          aria-label="만다라트 초대 문구와 링크"
          readOnly
          value={invitation}
          onFocus={(event) => selectInvitation(event.currentTarget)}
          onClick={(event) => {
            const input = event.currentTarget;
            requestAnimationFrame(() => {
              if (document.activeElement === input) selectInvitation(input);
            });
          }}
        />
      )}
    </div>
  );
}
