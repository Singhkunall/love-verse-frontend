// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn().mockResolvedValue({ data: { success: true } }),
}));

vi.mock('axios', () => ({
  default: {
    post: postMock,
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false },
}));

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: { registerActionTypes: vi.fn(), addListener: vi.fn() },
}));

vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: { createChannel: vi.fn(), addListener: vi.fn() },
}));

vi.mock('@capacitor/app', () => ({
  App: { addListener: vi.fn() },
}));

vi.mock('@capacitor/screen-orientation', () => ({
  ScreenOrientation: { lock: vi.fn(), unlock: vi.fn() },
}));

import { mobileService } from '../utils/mobileService';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('mobileService.syncStoredPushToken', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    vi.stubGlobal('sessionStorage', createMemoryStorage());
    postMock.mockClear();
  });

  it('syncs push token when user is stored in sessionStorage (Remember me unchecked)', async () => {
    sessionStorage.setItem('user', JSON.stringify({ _id: 'user-session-123' }));
    localStorage.setItem('love_verse_fcm_token', 'fcm-test-token');

    await mobileService.syncStoredPushToken();

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock.mock.calls[0][0]).toMatch(/\/api\/auth\/save-push-token$/);
    expect(postMock.mock.calls[0][1]).toEqual({
      userId: 'user-session-123',
      token: 'fcm-test-token',
    });
  });

  it('syncs push token when user is stored in localStorage (Remember me checked)', async () => {
    localStorage.setItem('user', JSON.stringify({ id: 'user-local-456' }));
    localStorage.setItem('love_verse_fcm_token', 'fcm-test-token');

    await mobileService.syncStoredPushToken();

    expect(postMock).toHaveBeenCalledTimes(1);
    expect(postMock.mock.calls[0][1]).toEqual({
      userId: 'user-local-456',
      token: 'fcm-test-token',
    });
  });

  it('does not sync when no user is stored', async () => {
    localStorage.setItem('love_verse_fcm_token', 'fcm-test-token');

    await mobileService.syncStoredPushToken();

    expect(postMock).not.toHaveBeenCalled();
  });
});
