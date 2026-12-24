/** [공용] 로고와 심볼. 새 로고는 PWA와 함께 공개한다. 출시 뒤 기존 파일과 분기를 지운다. */
import type { SVGProps } from 'react';

import Icon from '@/assets/brand/icon.svg?react';
import NewIcon from '@/assets/brand/iconNew.svg?react';
import Logo from '@/assets/brand/logo.svg?react';
import NewLogo from '@/assets/brand/logoNew.svg?react';
import { FEATURES } from '@/constants/features';

export function BrandLogo(props: SVGProps<SVGSVGElement>) {
  return FEATURES.PWA ? <NewLogo data-pwa-logo="" {...props} /> : <Logo {...props} />;
}

export function BrandIcon(props: SVGProps<SVGSVGElement>) {
  return FEATURES.PWA ? <NewIcon {...props} /> : <Icon {...props} />;
}
