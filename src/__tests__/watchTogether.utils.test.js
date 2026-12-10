// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';

vi.mock('agora-rtc-sdk-ng', () => ({
  default: {
    disableLogUpload: vi.fn(),
    setLogLevel: vi.fn(),
    createClient: vi.fn(),
  },
}));

vi.mock('peerjs', () => ({
  default: vi.fn(),
}));

import {
  getYouTubeVideoId,
  voiceChannelName,
  shouldSuppressRemoteSync,
  isAndroidScreenUid,
  isCameraVoiceUid,
  generateAndroidScreenUid,
} from '../components/WatchTogether';

describe('WatchTogether pure utilities', () => {
  // Test 1
  it('getYouTubeVideoId extracts 11-character ID from all standard URL formats and bare IDs', () => {
    expect(getYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=12')).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYouTubeVideoId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  // Test 2
  it('getYouTubeVideoId returns default fallback ID for empty, null, and invalid input', () => {
    expect(getYouTubeVideoId('')).toBe('jfKfPfyJRdk');
    expect(getYouTubeVideoId(null)).toBe('jfKfPfyJRdk');
    expect(getYouTubeVideoId(undefined)).toBe('jfKfPfyJRdk');
    expect(getYouTubeVideoId('https://example.com/not-youtube')).toBe('jfKfPfyJRdk');
  });

  // Test 3
  it('voiceChannelName returns watch_voice_ prefixed channel name', () => {
    expect(voiceChannelName('userA_userB')).toBe('watch_voice_userA_userB');
  });

  // Test 9
  it('shouldSuppressRemoteSync blocks local emit while guard flag or timestamp window is active', () => {
    expect(shouldSuppressRemoteSync(true, 0, 1000)).toBe(true);
    expect(shouldSuppressRemoteSync(false, 2500, 1000)).toBe(true);
    expect(shouldSuppressRemoteSync(false, 1000, 1500)).toBe(false);
    expect(shouldSuppressRemoteSync(false, 0, 1500)).toBe(false);
  });

  // Test 10
  it('UID classification distinguishes Android screen (>= 2M) from camera/voice (< 1M) and generates valid screenUid', () => {
    expect(isAndroidScreenUid(2000000)).toBe(true);
    expect(isAndroidScreenUid(2450123)).toBe(true);
    expect(isAndroidScreenUid(999999)).toBe(false);

    expect(isCameraVoiceUid(0)).toBe(true);
    expect(isCameraVoiceUid(999999)).toBe(true);
    expect(isCameraVoiceUid(2000000)).toBe(false);

    for (let i = 0; i < 50; i += 1) {
      const uid = generateAndroidScreenUid();
      expect(uid).toBeGreaterThanOrEqual(2000000);
      expect(uid).toBeLessThanOrEqual(2899999);
    }
  });
});
