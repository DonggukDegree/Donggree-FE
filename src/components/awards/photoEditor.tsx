/** [올해의 어워즈] 선택한 사진 칸 안에서만 드래그와 핀치 확대를 처리 */
import { type RefObject, useEffect, useRef, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';

import { photoPosition, POSTER } from '@/constants/awards';
import type { TAwardPhoto } from '@/types/awards/TAwards';
import { reportAwardError } from '@/utils/awards/output';
import { cropPhoto } from '@/utils/awards/poster';

interface IProps {
  index: number;
  file: File;
  previous?: TAwardPhoto;
  name: string;
  close: () => void;
  onApply: (photo?: TAwardPhoto) => void;
}

export default function PhotoEditor({ index, file, previous, name, close, onApply }: IProps) {
  const frame = useRef<HTMLDivElement>(null);
  const { x, y } = photoPosition(index);
  const left = (x / POSTER.width) * 100 + '%';
  const top = (y / POSTER.height) * 100 + '%';
  const image = useRef<RefObject<HTMLImageElement> | null>(null);
  const [source, setSource] = useState('');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [failed, setFailed] = useState(false);
  const [replacement, setReplacement] = useState<File>();
  const current = replacement ?? file;

  useEffect(() => {
    const node = frame.current;
    node?.focus({ preventScroll: true });
    const rect = node?.getBoundingClientRect();
    // 헤더와 편집 도구가 들어갈 공간이 있으면 페이지를 움직이지 않는다.
    if (rect && (rect.top < 80 || rect.bottom + 128 > window.innerHeight)) {
      node?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, []);
  useEffect(() => {
    const url = URL.createObjectURL(current);
    const preview = new Image();
    let active = true;
    // 갤러리가 반환한 원본 중 실제로 디코딩되는 사진만 편집한다.
    if (current.type !== 'image/svg+xml') preview.src = url;
    void preview.decode().then(
      () => {
        if (active) setSource(url);
      },
      () => {
        if (active) fail();
      },
    );
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [current]);

  function fail() {
    setFailed(true);
    reportAwardError('AWARDS_PHOTO');
  }
  function apply() {
    const original = image.current?.current;
    if (!area || !original) return;
    try {
      onApply({ file: current, area, image: cropPhoto(original, area) });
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
          source && (
            <Cropper
              key={source}
              image={source}
              aspect={POSTER.photoWidth / POSTER.photoHeight}
              objectFit="cover"
              showGrid={false}
              cropperProps={{ 'aria-label': '사진 이동' }}
              crop={crop}
              zoom={zoom}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              setImageRef={(ref) => {
                image.current = ref;
              }}
              initialCroppedAreaPixels={previous?.file === current ? previous.area : undefined}
              mediaProps={{ onError: fail, alt: '선택한 사진' }}
            />
          )
        )}
      </div>
      <div className="award-tools" style={{ top: ((y + POSTER.photoHeight) / POSTER.height) * 100 + '%' }}>
        <div className="award-scale">
          <span aria-hidden="true">−</span>
          <input
            type="range"
            aria-label="사진 확대"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            disabled={failed}
            onChange={(e) => setZoom(Number(e.target.value))}
          />
          <span aria-hidden="true">+</span>
        </div>
        <div className="award-controls">
          <label className="cursor-pointer p-2 has-focus-visible:outline">
            사진 교체
            <input
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const next = e.target.files?.[0];
                e.target.value = '';
                if (!next) return;
                setSource('');
                setReplacement(next);
                setArea(null);
                setFailed(false);
                setCrop({ x: 0, y: 0 });
                setZoom(1);
              }}
            />
          </label>
          {previous && (
            <button className="p-2" type="button" onClick={() => onApply()}>
              사진 삭제
            </button>
          )}

          <button onClick={close}>취소</button>
          <button disabled={!area || failed} onClick={apply}>
            적용
          </button>
        </div>
      </div>
    </div>
  );
}
