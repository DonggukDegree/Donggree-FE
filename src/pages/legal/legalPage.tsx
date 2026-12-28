import { useLocation } from 'react-router-dom';

import { legalPageFor } from '@/constants/legal';
import { trackEvent } from '@/utils/analytics/analytics';

import LegalDocument from './legalDocument';
import privacy from './privacy.md?raw';
import terms from './terms.md?raw';

export default function LegalPage() {
  const { pathname } = useLocation();
  const kind = legalPageFor(pathname);
  if (!kind) return null;
  return (
    <LegalDocument
      kind={kind}
      source={kind === 'terms' ? terms : privacy}
      onAction={(action) => trackEvent(action === 'history' ? 'legal_history_click' : 'legal_section_click')}
    />
  );
}
