/** [새 홈] 날씨 그림 */
import type { TWeather } from '@/types/campus/TCampus';

const CLOUD = 'M14 33a8.5 8.5 0 0 1-.4-17A12 12 0 0 1 36 17.6 7.8 7.8 0 0 1 35.4 33z';
const RAIN = 'M17 38l-1.5 4M25 38l-1.5 4M33 38l-1.5 4';

export default function SkyIcon({ sky, className }: { sky: TWeather['sky']; className: string }) {
  if (sky === 'CLEAR') {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
        <circle cx="24" cy="24" r="10" fill="#ffb545" />
        <path
          d="M24 5v4M24 39v4M5 24h4M39 24h4M10.6 10.6l2.8 2.8M34.6 34.6l2.8 2.8M37.4 10.6l-2.8 2.8M13.4 34.6l-2.8 2.8"
          stroke="#ffb545"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      {sky === 'CLOUDY' && <circle cx="33" cy="15" r="8" fill="#ffc56b" />}
      <path d={CLOUD} fill={sky === 'CLOUDY' ? '#c9d6ea' : '#aebdd6'} />
      {sky === 'RAIN' && <path d={RAIN} stroke="#6f9bf0" strokeWidth="3" strokeLinecap="round" />}
      {sky === 'SNOW' && (
        <path d="M16 40h.01M24 42h.01M32 40h.01" stroke="#8fb6f5" strokeWidth="5" strokeLinecap="round" />
      )}
      {sky === 'FOG' && <path d="M12 38h24M16 43h16" stroke="#aebdd6" strokeWidth="3" strokeLinecap="round" />}
      {sky === 'THUNDER' && <path d="M26 28l-7 9h5l-2 8 8-11h-5l2-6z" fill="#ffb545" />}
    </svg>
  );
}
