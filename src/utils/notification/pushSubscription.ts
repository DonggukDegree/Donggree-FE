/**
 * [알림 > 기기 알림] 이 브라우저의 웹 푸시 구독
 * 서비스 워커는 회원이 알림을 켤 때만 등록한다. 화면을 저장해 두지 않고 알림을 띄우고 여는 일만 한다.
 */
import {
  deletePushSubscription,
  getPushKey,
  putNotificationSetting,
  putPushSubscription,
} from '@/apis/notification/notification';

export type TPushResult = 'on' | 'denied' | 'unavailable';

export const isPushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const readSubscription = async () => {
  if (!isPushSupported() || Notification.permission !== 'granted') return null;
  const registration = await navigator.serviceWorker.getRegistration('/');
  return (await registration?.pushManager.getSubscription()) ?? null;
};

export const isDeviceSubscribed = async () => (await readSubscription()) !== null;

const saveSubscription = async (subscription: PushSubscription) => {
  const { endpoint, keys } = subscription.toJSON();
  if (!endpoint || !keys?.p256dh || !keys.auth) throw new Error('invalid push subscription');
  await putPushSubscription({ endpoint, p256dh: keys.p256dh, auth: keys.auth });
};

/** 권한 창을 띄우고 이 기기를 등록한다. iOS는 버튼을 누른 직후에만 권한을 물을 수 있어 가장 먼저 묻는다. */
export const enablePush = async (): Promise<TPushResult> => {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  const publicKey = await getPushKey();
  if (!publicKey) return 'unavailable';
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  // 서버 키가 바뀌었으면 예전 구독으로는 받을 수 없으므로 새로 만든다.
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  await saveSubscription(subscription);
  await putNotificationSetting('ALL', true);
  return 'on';
};

/** 이 기기의 구독을 브라우저에서 없앤다. 서버에 남은 구독은 다음 발송 때 만료로 지워진다. */
export const removeDeviceSubscription = async () => {
  await (await readSubscription())?.unsubscribe();
};

/** 로그아웃한 기기로 알림이 오지 않게 서버에서만 지운다. 다시 로그인하면 syncPush가 이어서 등록한다. */
export const releaseDevice = async () => {
  try {
    const subscription = await readSubscription();
    if (subscription) await deletePushSubscription(subscription.endpoint);
  } catch {
    // 알림 해제 실패가 로그아웃을 막지 않게 한다.
  }
};

/** 알림을 켜 둔 기기면 지금 로그인한 회원으로 다시 등록한다. 브라우저가 구독 주소를 바꾼 경우도 따라간다. */
export const syncPush = async () => {
  try {
    const subscription = await readSubscription();
    if (subscription) await saveSubscription(subscription);
  } catch {
    // 다음에 열 때 다시 맞춘다.
  }
};
