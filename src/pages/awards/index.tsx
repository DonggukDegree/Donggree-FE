/** [올해의 어워즈] 로그인 없이 사진 여섯 장으로 완성하는 나의 연말 시상식 */
import './awards.css';

import { useEffect, useRef, useState } from 'react';

import lettering from '@/assets/awards/lettering.webp';
import AwardActions from '@/components/awards/awardActions';
import AwardLabel from '@/components/awards/awardLabel';
import AwardPicker from '@/components/awards/awardPicker';
import PhotoEditor from '@/components/awards/photoEditor';
import { DEFAULT_AWARDS, photoPosition, POSTER } from '@/constants/awards';
import useAwardReveal from '@/hooks/awards/useAwardReveal';
import usePoster from '@/hooks/awards/usePoster';
import type { TAwardPhoto, TAwardSlot } from '@/types/awards/TAwards';
import { trackEvent, trackOncePerVisit } from '@/utils/analytics/analytics';

export default function Awards() {
  const [slots, setSlots] = useState<TAwardSlot[]>(() => DEFAULT_AWARDS.map((name) => ({ name })));
  const [editor, setEditor] = useState<{ index: number; file: File; source: string } | null>(null);
  const [textFallback, setTextFallback] = useState(false);
  const root = useRef<HTMLElement>(null);
  useAwardReveal(root);
  const picker = useRef<HTMLInputElement>(null);
  const pendingIndex = useRef(0);
  const { canvas, file, failed, reload } = usePoster(slots);
  const ready = !failed && !editor;
  useEffect(() => {
    if (!editor) return;
    return () => URL.revokeObjectURL(editor.source);
  }, [editor]);

  function openEditor(selected: File) {
    setEditor({ index: pendingIndex.current, file: selected, source: URL.createObjectURL(selected) });
  }
  function edit(index: number) {
    // 사진을 고르는 동안 편집 안내의 가변 문구에만 필요한 원본을 준비한다.
    void document.fonts.load('400 16px "Heir of Light"').catch(() => {});
    const photo = slots[index]?.photo;
    trackEvent(photo ? 'awards_photo_edit' : 'awards_photo_open', { award_chip: slots[index]?.name });
    pendingIndex.current = index;
    if (photo) openEditor(photo.file);
    else picker.current?.click();
  }
  function apply(photo?: TAwardPhoto) {
    if (!editor) return;
    trackEvent(photo ? 'awards_photo_apply' : 'awards_photo_remove', { award_chip: slots[editor.index]?.name });
    if (photo) trackOncePerVisit('awards_started');
    setSlots(slots.map((slot, i) => (i === editor.index ? { ...slot, photo } : slot)));
    setEditor(null);
  }
  return (
    <main ref={root} className={textFallback ? 'awards award-text-fallback' : 'awards'}>
      <img hidden crossOrigin="anonymous" src={lettering} alt="" onError={() => setTextFallback(true)} />
      <div className="award-layout">
        <div className="award-options">
          <div className="award-intro" data-rise>
            <p className="award-kicker">
              <AwardLabel>2026 MY AWARDS</AwardLabel>
            </p>
            <h1>
              <span className="sr-only">2026 </span>올해의 어워즈
            </h1>
            <p>
              <AwardLabel>내가 고른 여섯 장으로 여는 연말 시상식</AwardLabel>
            </p>
          </div>
          <div inert={!!editor}>
            <AwardPicker slots={slots} onChange={setSlots} />
          </div>
        </div>
        <section id="awards-poster" className="award-result scroll-mt-20" aria-label="나의 시상식 포스터">
          <input
            hidden
            type="file"
            ref={picker}
            accept="image/*"
            aria-label="사진 선택"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              e.target.value = '';
              if (selected) openEditor(selected);
            }}
          />
          <div data-rise data-award-view="awards_poster_view" className="award-sheet">
            <canvas width={POSTER.width} height={POSTER.height} ref={canvas} aria-label="2026 MY AWARDS 미리보기" />
            {slots.map(({ name, photo }, i) => {
              const { x, y } = photoPosition(i);
              return (
                <button
                  key={x + '-' + y}
                  className="award-photo"
                  disabled={!!editor || !name}
                  aria-label={name ? '올해의 ' + name + (photo ? ' 사진 편집' : ' 사진 추가') : i + 1 + '번째 빈 부문'}
                  onClick={() => edit(i)}
                  style={{
                    left: (x / POSTER.width) * 100 + '%',
                    top: (y / POSTER.height) * 100 + '%',
                    width: (POSTER.photoWidth / POSTER.width) * 100 + '%',
                    height: (POSTER.photoHeight / POSTER.height) * 100 + '%',
                  }}
                >
                  {!photo && (
                    <span aria-hidden="true">
                      <AwardLabel>＋</AwardLabel>
                    </span>
                  )}
                </button>
              );
            })}
            {editor && (
              <PhotoEditor
                key={editor.source}
                source={editor.source}
                onReplace={() => picker.current?.click()}
                index={editor.index}
                name={slots[editor.index]!.name}
                file={editor.file}
                previous={slots[editor.index]?.photo}
                close={() => {
                  trackEvent('awards_photo_cancel', { award_chip: slots[editor.index]?.name });
                  setEditor(null);
                }}
                onApply={apply}
              />
            )}
          </div>
          {failed && (
            <p role="alert">
              포스터를 만들 수 없어요.{' '}
              <button className="underline" onClick={reload}>
                다시 시도
              </button>
            </p>
          )}
          <div data-rise>
            <p className="award-note">
              <AwardLabel>업로드한 사진은 사이트에 저장되지 않고</AwardLabel> <AwardLabel>나가면 사라져요.</AwardLabel>
            </p>
            <AwardActions names={slots.map((slot) => slot.name)} file={ready ? file : null} />
          </div>
        </section>
      </div>
    </main>
  );
}
