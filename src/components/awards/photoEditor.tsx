/** [올해의 어워즈] 선택한 사진 칸 안에서만 드래그와 핀치 확대를 처리 */
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

import { photoPosition, POSTER } from '@/constants/awards';
import type { TAwardPhoto } from '@/types/awards/TAwards';
import { reportAwardError } from '@/utils/awards/output';
import { cropPhoto } from '@/utils/awards/poster';

interface IProps {
  index: number;
  file: File;
  source: string;
  onReplace: () => void;
  previous?: TAwardPhoto;
  name: string;
  close: () => void;
  onApply: (photo?: TAwardPhoto) => void;
}

export default function PhotoEditor({ index, file, source, onReplace, previous, name, close, onApply }: IProps) {
  const frame = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const { x, y } = photoPosition(index);
  const left = (x / POSTER.width) * 100 + '%';
  const top = (y / POSTER.height) * 100 + '%';
  const image = useRef<RefObject<HTMLImageElement> | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const area = useRef<Area | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(file.type === 'image/svg+xml');

  useLayoutEffect(() => {
    const node = frame.current;
    const controls = tools.current;
    if (!node || !controls) return;
    node.focus({ preventScroll: true });
    // 현재 사진과 안내가 모두 보이면 사진을 고르기 전의 스크롤 위치를 유지한다.
    const first = controls.getBoundingClientRect().top;
    const last = node.getBoundingClientRect().bottom;
    if (first < 80) window.scrollBy({ top: first - 80, behavior: 'instant' });
    else if (last > window.innerHeight - 16)
      window.scrollBy({ top: last - window.innerHeight + 16, behavior: 'instant' });
  }, []);
  useEffect(() => {
    if (failed) reportAwardError('AWARDS_PHOTO');
  }, [failed]);

  function fail() {
    setFailed(true);
  }
  function apply() {
    const original = image.current?.current;
    const pixels = area.current;
    if (!pixels || !original) return;
    try {
      onApply({ file, area: pixels, image: cropPhoto(original, pixels) });
    } catch {
      fail();
    }
  }
  return (
    <div
      className="award-editor"
      role="group"
      aria-label={'올해의 ' + name + ' 사진 편집'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <div
        className="award-crop"
        ref={frame}
        tabIndex={-1}
        aria-describedby="award-instruction"
        style={{
          left,
          top,
          width: (POSTER.photoWidth / POSTER.width) * 100 + '%',
          height: (POSTER.photoHeight / POSTER.height) * 100 + '%',
        }}
      >
        {failed ? (
          <p role="alert" className="p-2 text-xs text-white">
            사진을 읽을 수 없어요. 다른 사진을 골라주세요.
          </p>
        ) : (
          <Cropper
            image={source}
            aspect={POSTER.photoWidth / POSTER.photoHeight}
            objectFit="cover"
            showGrid={false}
            cropperProps={{ 'aria-label': '사진 이동' }}
            crop={crop}
            zoom={zoom}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropAreaChange={(_, pixels) => {
              area.current = pixels;
              if (!ready) setReady(true);
            }}
            setImageRef={(ref) => {
              image.current = ref;
            }}
            initialCroppedAreaPixels={previous?.file === file ? previous.area : undefined}
            mediaProps={{ onError: fail, alt: '선택한 사진', decoding: 'async' }}
          />
        )}
        {!failed && !ready && (
          <span role="status" className="pointer-events-none relative text-xs">
            사진을 불러오는 중이에요.
          </span>
        )}
      </div>
      <div ref={tools} className="award-tools" style={{ top }}>
        <p id="award-instruction" className="award-instruction">
          {failed ? (
            '다른 사진으로 교체해주세요.'
          ) : (
            <>
              사진 위치를 맞춘 뒤 확인을 눌러주세요.
              <span className="award-pinch">한 손가락으로 이동하고 두 손가락으로 확대해요.</span>
              <span className="award-wheel">드래그로 이동하고 휠로 크기를 조절해요.</span>
            </>
          )}
        </p>
        <div className="award-controls">
          <button type="button" onClick={onReplace}>
            사진 교체
          </button>
          {previous && (
            <button className="p-2" type="button" onClick={() => onApply()}>
              사진 삭제
            </button>
          )}

          <button onClick={close}>취소</button>
          <button disabled={!ready || failed} onClick={apply}>
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
