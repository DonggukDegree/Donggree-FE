/**
 * [공통] UUID v4 만들기
 * crypto.randomUUID는 https·localhost(보안 연결)에서만 있고 구형 브라우저(iOS Safari 15.4 미만 등)에는 없어,
 * 없으면 보안 연결과 무관하게 쓸 수 있는 crypto.getRandomValues로 같은 형식을 만든다.
 */
export const createUuid = () => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40; // 버전 4
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // RFC 4122 변형
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
