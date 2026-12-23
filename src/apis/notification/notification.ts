import axiosInstance from '@/apis/axiosInstance';
import type { TCommonResponse } from '@/types/common';
import type {
  TGetNotificationsResponse,
  TGetPushKeyResponse,
  TNotificationSettingsResponse,
  TPushSubscriptionRequest,
  TServerNotificationTopic,
} from '@/types/notification/TNotification';

const ROOT = '/api/notifications';

export const getNotifications = async () => {
  const { data } = await axiosInstance.get<TGetNotificationsResponse>(ROOT);
  return data.result.notifications;
};

export const postNotificationRead = async (id: number) => {
  const { data } = await axiosInstance.post<TCommonResponse<null>>(`${ROOT}/${id}/read`);
  return data;
};

export const postAllNotificationsRead = async () => {
  const { data } = await axiosInstance.post<TCommonResponse<null>>(`${ROOT}/read`);
  return data;
};

/** id가 없으면 모두 지운다. */
export const deleteNotification = async (id: number | null) => {
  const { data } = await axiosInstance.delete<TCommonResponse<null>>(id === null ? ROOT : `${ROOT}/${id}`);
  return data;
};

export const getNotificationSettings = async () => {
  const { data } = await axiosInstance.get<TNotificationSettingsResponse>(`${ROOT}/settings`);
  return data.result.settings;
};

export const putNotificationSetting = async (topic: TServerNotificationTopic, on: boolean) => {
  const { data } = await axiosInstance.put<TNotificationSettingsResponse>(`${ROOT}/settings/${topic}`, { on });
  return data.result.settings;
};

export const getPushKey = async () => {
  const { data } = await axiosInstance.get<TGetPushKeyResponse>(`${ROOT}/push-key`);
  return data.result.publicKey;
};

export const putPushSubscription = async (body: TPushSubscriptionRequest) => {
  const { data } = await axiosInstance.put<TCommonResponse<null>>(`${ROOT}/subscriptions`, body);
  return data;
};

export const deletePushSubscription = async (endpoint: string) => {
  // 로그아웃이 이 요청을 오래 기다리지 않게 한다.
  const { data } = await axiosInstance.delete<TCommonResponse<null>>(`${ROOT}/subscriptions`, {
    data: { endpoint },
    timeout: 3000,
  });
  return data;
};
