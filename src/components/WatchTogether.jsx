import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { 
  PlaySquare, Link as LinkIcon, Search, Sparkles, Film, AlertCircle, Tv, Monitor, 
  ExternalLink, Globe, Play, RefreshCw, Video, StopCircle, Maximize2, Volume2, 
  VolumeX, Minimize2, Radio, Mic, MicOff, PhoneOff, VideoOff, GripVertical, 
  MessageSquare, Send, Heart, Flame, Smile, ThumbsUp, X, ShieldCheck, Sliders, 
  Volume1, Info, Bell, Smartphone 
} from 'lucide-react';
import toast from 'react-hot-toast';
import Peer from 'peerjs';
import AgoraRTC from 'agora-rtc-sdk-ng';
import axios from 'axios';
import API_URL, { AGORA_APP_ID } from '../utils/config';
import { mobileService } from '../utils/mobileService';
import { Capacitor } from '@capacitor/core';

// Disable telemetry & stats collector to prevent console spam
try {
  if (typeof AgoraRTC !== 'undefined' && AgoraRTC?.disableLogUpload) {
    AgoraRTC.disableLogUpload();
    AgoraRTC.setLogLevel(4);
  }
} catch (e) {
  console.warn("AgoraRTC init log level suppressed:", e);
}

const PRESET_VIDEOS = [
  { name: 'Lo-Fi Girl 🎧', id: 'jfKfPfyJRdk' },
  { name: 'Romantic Piano 🎹', id: '77ZozI0rw7w' },
  { name: 'Nature Relax 🌿', id: 'eKFTSSKCzWA' },
  { name: 'Movie Trailer 🍿', id: 'aWzlQ2N6qqg' }
];

const QUICK_EMOJIS = ['❤️', '🍿', '😂', '😱', '🔥', '💖'];

// Helper to extract clean 11-character YouTube Video ID
const getYouTubeVideoId = (rawUrl) => {
  if (!rawUrl) return 'jfKfPfyJRdk';
  const cleaned = rawUrl.trim();
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = cleaned.match(regExp);
  if (match && match[2] && match[2].length === 11) {
    return match[2];
  }
  if (cleaned.length === 11) return cleaned;
  return 'jfKfPfyJRdk';
};

// Single source of truth for the voice/video Agora channel name
const voiceChannelName = (rId) => `watch_voice_${rId}`;

function WatchTogether({ user, roomId, socket }) {
  const [activeTab, setActiveTab] = useState('youtube'); // 'youtube' | 'screen_share' | 'direct' | 'ott_guide'
  const [videoId, setVideoId] = useState('jfKfPfyJRdk');
  const [webStreamUrl, setWebStreamUrl] = useState('');
  const [localMovieUrl, setLocalMovieUrl] = useState('');
  const [ytQueue, setYtQueue] = useState([]);
  const [hasAndroidRemoteScreen, setHasAndroidRemoteScreen] = useState(false);
  const localFileInputRef = useRef(null);
  const androidScreenTrackRef = useRef(null);
  const remoteScreenAudioTrackRef = useRef(null);
  const remoteSyncUntilRef = useRef(0);
  const [directMovieUrl, setDirectMovieUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('');

  // Screen Share & Cinema State
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isReceivingStream, setIsReceivingStream] = useState(false);
  const [streamerName, setStreamerName] = useState('');
  const [isMuted, setIsMuted] = useState(true);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isCinemaFullscreen, setIsCinemaFullscreen] = useState(false);
  const [forceCssLandscape, setForceCssLandscape] = useState(false); // Problem 1: CSS 90-degree Rotation Fallback
  const [showFsControls, setShowFsControls] = useState(true);
  const [videoFitCover, setVideoFitCover] = useState(false);

  // Live Voice & Camera State
  const [isVoiceConnected, setIsVoiceConnected] = useState(false);
  const [isVoiceMicMuted, setIsVoiceMicMuted] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);

  // Anti-Echo & Voice Activity Gate State
  const [voiceMode, setVoiceMode] = useState('auto_gate');
  const [gateThreshold, setGateThreshold] = useState(14);
  const [micLevel, setMicLevel] = useState(0);
  const [isPttPressed, setIsPttPressed] = useState(false);
  const [showEchoSettings, setShowEchoSettings] = useState(false);
  const [isAudioDucking, setIsAudioDucking] = useState(true);
  const [isPartnerSpeaking, setIsPartnerSpeaking] = useState(false);
  const [showMobileCinemaModal, setShowMobileCinemaModal] = useState(false);

  // Audio Processing Refs
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const vadAnimFrameRef = useRef(null);
  const silenceTimerRef = useRef(null);

  // Sync refs with state (prevents stale closures in async callbacks / rAF loops)
  const voiceModeRef = useRef('auto_gate');
  const isVoiceMicMutedRef = useRef(false);
  const gateThresholdRef = useRef(14);
  const isPttPressedRef = useRef(false);
  const isCinemaFullscreenRef = useRef(false);
  const isAudioDuckingRef = useRef(true);
  const isRemoteSyncRef = useRef(false);
  const ytCurrentTimeRef = useRef(0);
  const activeTabRef = useRef('youtube');
  const screenSourceTypeRef = useRef(null); // 'display' | 'file' | 'peer' | null
  const ownScreenUidRef = useRef(null);
  const isAndroidNativeShareRef = useRef(false);
  const isSharingScreenRef = useRef(false);
  const localMovieUrlRef = useRef('');
  const agoraModeRef = useRef('idle'); // 'idle' | 'passive' | 'voice'
  const agoraUidRef = useRef(null);

  useEffect(() => { isSharingScreenRef.current = isSharingScreen; }, [isSharingScreen]);
  useEffect(() => { localMovieUrlRef.current = localMovieUrl; }, [localMovieUrl]);

  useEffect(() => { voiceModeRef.current = voiceMode; }, [voiceMode]);
  useEffect(() => { isVoiceMicMutedRef.current = isVoiceMicMuted; }, [isVoiceMicMuted]);
  useEffect(() => { gateThresholdRef.current = gateThreshold; }, [gateThreshold]);
  useEffect(() => { isPttPressedRef.current = isPttPressed; }, [isPttPressed]);
  useEffect(() => { isCinemaFullscreenRef.current = isCinemaFullscreen; }, [isCinemaFullscreen]);
  useEffect(() => {
    isAudioDuckingRef.current = isAudioDucking;
    if (!isAudioDucking) {
      if (screenVideoRef.current) screenVideoRef.current.volume = 1.0;
      if (videoRef.current) videoRef.current.volume = 1.0;
    }
  }, [isAudioDucking]);
  useEffect(() => { activeTabRef.current = activeTab; }, [activeTab]);

  // Orientation & Drag Refs
  const preferredOrientationRef = useRef('landscape');
  const animFrameRef = useRef(null);

  // Push to talk keyboard handler (Space bar)
  useEffect(() => {
    if (!isVoiceConnected || voiceMode !== 'push_to_talk') return;

    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setIsPttPressed(true);
        if (localAudioTrackRef.current && !isVoiceMicMutedRef.current) {
          localAudioTrackRef.current.setEnabled(true);
        }
      }
    };

    const handleKeyUp = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPttPressed(false);
        if (localAudioTrackRef.current) {
          localAudioTrackRef.current.setEnabled(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isVoiceConnected, voiceMode]);

  // Floating Emoji, Translucent Chat & Sidebar Chat State
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [cinemaMessages, setCinemaMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isTranslucentChatOpen, setIsTranslucentChatOpen] = useState(false);
  const [unreadCinemaMsgs, setUnreadCinemaMsgs] = useState(0);
  const [showEmojiFab, setShowEmojiFab] = useState(false);

  // Draggable PIP Overlay State
  const [pipPosition, setPipPosition] = useState({ x: 0, y: 0 });
  const [isDraggingPip, setIsDraggingPip] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const initialPosRef = useRef({ x: 0, y: 0 });

  // Stream & Autoplay State
  const [hasRemoteStream, setHasRemoteStream] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  // Native Mobile Features & PiP State
  const [isPiPActive, setIsPiPActive] = useState(false);
  const [autoPiPEnabled, setAutoPiPEnabled] = useState(true);
  const [isWakeLockActive, setIsWakeLockActive] = useState(false);

  const screenVideoRef = useRef(null);
  const cinemaContainerRef = useRef(null);
  const youtubeContainerRef = useRef(null);
  const directContainerRef = useRef(null);
  const fsHideTimerRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const streamerPeerIdRef = useRef(null);
  const peerRef = useRef(null);
  const activePeerCallRef = useRef(null);
  const agoraVoiceClientRef = useRef(null);
  const localAudioTrackRef = useRef(null);
  const localVideoTrackRef = useRef(null);
  const remoteUserRef = useRef(null);
  const chatBottomRef = useRef(null);
  const overlayChatBottomRef = useRef(null);
  const iframeRef = useRef(null);
  const videoRef = useRef(null);

  const userId = user ? (user._id || user.id || '')?.toString() : '';
  const partnerId = user?.partnerId ? (user.partnerId._id || user.partnerId || '')?.toString() : '';
  const partnerIdRef = useRef(partnerId);
  useEffect(() => { partnerIdRef.current = partnerId; }, [partnerId]);

  // Helper to resolve current active camera DOM IDs
  const getCameraDOMIds = () => {
    return { remoteId: 'watch-remote-video', localId: 'watch-local-video' };
  };

  // Safe track playback helper with 5-attempt retry logic for mobile DOM rendering (BUG-08, BUG-16)
  const tryPlayTrack = (track, elementId, attempts = 5, fitMode = 'cover') => {
    if (!track) return;
    const el = document.getElementById(elementId);
    if (el) {
      try {
        track.play(elementId, { fit: fitMode });
      } catch (e) {
        console.warn("Track play exception:", e);
      }
    } else if (attempts > 0) {
      setTimeout(() => tryPlayTrack(track, elementId, attempts - 1, fitMode), 200);
    }
  };

  const playActiveCameraTracks = (isFull = isCinemaFullscreenRef.current) => {
    const { remoteId, localId } = getCameraDOMIds(isFull);
    setTimeout(() => {
      if (remoteUserRef.current?.videoTrack) {
        tryPlayTrack(remoteUserRef.current.videoTrack, remoteId, 5, 'cover');
      }
      if (localVideoTrackRef.current) {
        tryPlayTrack(localVideoTrackRef.current, localId, 5, 'cover');
      }
      if (androidScreenTrackRef.current) {
        tryPlayTrack(androidScreenTrackRef.current, 'watch-android-screen-player', 5, 'contain');
      }
    }, 200);
  };

  // BUG-08: Replay Agora camera & screen tracks whenever DOM nodes remount on tab/PIP changes
  useEffect(() => {
    playActiveCameraTracks(isCinemaFullscreenRef.current);
  }, [activeTab, hasRemoteVideo, isCameraOn, hasAndroidRemoteScreen]);

  // PiP toggle function
  const handleTogglePiP = async () => {
    const videoElem = screenVideoRef.current || videoRef.current;
    if (!videoElem) {
      toast.error("No active video stream to pop out!");
      return;
    }
    const pipActive = await mobileService.togglePictureInPicture(videoElem);
    setIsPiPActive(pipActive);
  };

  // Auto-PiP on tab blur/visibilitychange
  useEffect(() => {
    const handleVisibilityChange = async () => {
      try {
        if (document.hidden && autoPiPEnabled && (isSharingScreen || isReceivingStream)) {
          const vid = screenVideoRef.current || videoRef.current;
          if (vid && !document.pictureInPictureElement) {
            await mobileService.togglePictureInPicture(vid);
          }
        }
      } catch (e) {}
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [autoPiPEnabled, isSharingScreen, isReceivingStream]);

  // Screen Wake Lock while watching streams
  useEffect(() => {
    let isMounted = true;
    const handleWakeLock = async () => {
      try {
        if (isSharingScreen || isReceivingStream || activeTab === 'direct') {
          const active = await mobileService.requestWakeLock();
          if (isMounted) setIsWakeLockActive(!!active);
        } else {
          await mobileService.releaseWakeLock();
          if (isMounted) setIsWakeLockActive(false);
        }
      } catch (e) {}
    };

    handleWakeLock();
    return () => {
      isMounted = false;
      try { mobileService.releaseWakeLock(); } catch (e) {}
    };
  }, [isSharingScreen, isReceivingStream, activeTab]);

  // Media Session lockscreen/notification playback controls while streaming
  useEffect(() => {
    try {
      if (isSharingScreen || isReceivingStream) {
        mobileService.setupMediaSession({
          title: isSharingScreen ? 'Streaming Cinema Live 📽️' : `${streamerName || 'Partner'}'s Cinema Stream 🍿`,
          artist: 'Love-Verse Watch Party',
          onPlay: () => screenVideoRef.current?.play(),
          onPause: () => screenVideoRef.current?.pause()
        });
      }
    } catch (e) {}
  }, [isSharingScreen, isReceivingStream, streamerName]);

  // Clamped Draggable PIP Overlay Handler
  const handleDragStart = (clientX, clientY) => {
    setIsDraggingPip(true);
    dragStartRef.current = { x: clientX, y: clientY };
    initialPosRef.current = { ...pipPosition };
  };

  const handleDragMove = (clientX, clientY) => {
    if (!isDraggingPip) return;
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(() => {
      const deltaX = clientX - dragStartRef.current.x;
      const deltaY = clientY - dragStartRef.current.y;
      
      const maxX = Math.max(0, window.innerWidth - 140);
      const maxY = Math.max(0, window.innerHeight - 180);

      setPipPosition({
        x: Math.min(Math.max(initialPosRef.current.x + deltaX, -maxX), 0),
        y: Math.min(Math.max(initialPosRef.current.y + deltaY, -maxY), 0)
      });
    });
  };

  const handleDragEnd = () => {
    setIsDraggingPip(false);
  };

  useEffect(() => {
    if (!isDraggingPip) return;

    const onMouseMove = (e) => handleDragMove(e.clientX, e.clientY);
    const onMouseUp = () => handleDragEnd();
    const onTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        handleDragMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onTouchEnd = () => handleDragEnd();

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [isDraggingPip]);

  // Reset PIP Position on Tab Change or Device Orientation Change
  useEffect(() => {
    setPipPosition({ x: 0, y: 0 });
  }, [activeTab]);

  useEffect(() => {
    const handleOrientationChange = () => {
      setPipPosition({ x: 0, y: 0 });
    };
    window.addEventListener('orientationchange', handleOrientationChange);
    return () => window.removeEventListener('orientationchange', handleOrientationChange);
  }, []);

  // PeerJS WebRTC Stream Setup with STUN + TURN Relays
  useEffect(() => {
    if (!userId) return;
    let peer = null;

    try {
      peer = new Peer(`loveverse_stream_${userId}`, {
        host: '0.peerjs.com',
        port: 443,
        secure: true,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'turn:openrelay.metered.ca:80', username: 'openrelay', credential: 'openrelay' },
            { urls: 'turn:openrelay.metered.ca:443', username: 'openrelay', credential: 'openrelay' },
            { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelay', credential: 'openrelay' }
          ]
        }
      });

      peerRef.current = peer;

      peer.on('error', (err) => {
        console.warn("PeerJS non-fatal error:", err);
      });

      peer.on('call', (call) => {
        // SEC-04: Only answer PeerJS calls from the paired partner
        const expectedPeer = partnerIdRef.current ? `loveverse_stream_${partnerIdRef.current}` : '';
        if (!expectedPeer || call.peer !== expectedPeer) {
          console.warn("Rejected unauthorized PeerJS call from:", call.peer);
          try { call.close(); } catch (e) {}
          return;
        }
        console.log("PeerJS call received from:", call.peer);
        call.answer();
        call.on('stream', (remoteStream) => {
          console.log("PeerJS remoteStream attached successfully!", remoteStream);
          screenSourceTypeRef.current = 'peer';
          remoteStreamRef.current = remoteStream;
          setHasRemoteStream(true);
          setActiveTab('screen_share');
          setIsReceivingStream(true);
          setIsSharingScreen(false);
          setIsMuted(false);
          setAutoplayBlocked(false);

          toast.success("Partner's Cinema Stream Connected Live! 🍿✨", { duration: 5000 });
        });
      });
    } catch (err) {
      console.warn("PeerJS setup exception:", err);
    }

    return () => {
      try {
        peer?.destroy();
      } catch (e) {}
    };
  }, [userId]);

  // Screen stream binding helper
  const bindScreenVideoStream = useCallback(() => {
    try {
      const vid = screenVideoRef.current;
      // Local file playback uses vid.src + captureStream(); never overwrite it with its own capture
      if (isSharingScreen && screenSourceTypeRef.current === 'file') return;

      const targetStream = isSharingScreen ? mediaStreamRef.current : (isReceivingStream ? remoteStreamRef.current : null);

      if (!vid || !targetStream) return;

      if (vid.srcObject !== targetStream) {
        console.log("Binding targetStream to video element...", targetStream);
        vid.srcObject = targetStream;
        vid.muted = isSharingScreen;

        try {
          const playPromise = vid.play();
          if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(() => {
              setAutoplayBlocked(false);
            }).catch((err) => {
              console.warn("Autoplay blocked by browser policy:", err);
              setAutoplayBlocked(true);
            });
          }
        } catch (err) {
          console.warn("Video play exception:", err);
        }
      }
    } catch (err) {
      console.warn("bindScreenVideoStream exception:", err);
    }
  }, [isSharingScreen, isReceivingStream]);

  const setScreenVideoRef = useCallback((el) => {
    screenVideoRef.current = el;
    if (el) {
      bindScreenVideoStream();
    }
  }, [bindScreenVideoStream]);

  // Event-Driven Screen Stream Binding
  useEffect(() => {
    if (activeTab === 'screen_share') {
      bindScreenVideoStream();
      const timer = setTimeout(bindScreenVideoStream, 500);
      return () => clearTimeout(timer);
    }
  }, [activeTab, isSharingScreen, isReceivingStream, hasRemoteStream]);

  // Low Latency Live Edge Buffer Sync (Only for receiver)
  useEffect(() => {
    if (!isReceivingStream || isSharingScreen) return;

    const syncInterval = setInterval(() => {
      const vid = screenVideoRef.current;
      if (vid && vid.buffered && vid.buffered.length > 0) {
        const liveEnd = vid.buffered.end(vid.buffered.length - 1);
        const delay = liveEnd - vid.currentTime;
        if (delay > 0.4) {
          vid.currentTime = liveEnd - 0.05;
        }
      }
    }, 1500);

    return () => clearInterval(syncInterval);
  }, [isReceivingStream, isSharingScreen]);

  // Centralized teardown for stream, native service, and Agora voice/video (BUG-18)
  const teardownAll = () => {
    try { stopVoiceGate(); } catch (e) {}
    if (localMovieUrlRef.current) {
      try { URL.revokeObjectURL(localMovieUrlRef.current); } catch (e) {}
    }
    try {
      activePeerCallRef.current?.close();
      activePeerCallRef.current = null;
    } catch (e) {}
    if (mediaStreamRef.current) {
      try { mediaStreamRef.current.getTracks().forEach(track => track.stop()); } catch (e) {}
      mediaStreamRef.current = null;
    }
    if (isAndroidNativeShareRef.current && Capacitor.isNativePlatform() && window.LoveVerseScreenShare?.stop) {
      try { window.LoveVerseScreenShare.stop(); } catch (e) {}
    }
    if (isSharingScreenRef.current && socket && roomId) {
      try { socket.emit("end_cinema_stream", { roomId }); } catch (e) {}
    }
    ownScreenUidRef.current = null;
    isAndroidNativeShareRef.current = false;
    screenSourceTypeRef.current = null;

    if (localAudioTrackRef.current) {
      try {
        localAudioTrackRef.current.stop();
        localAudioTrackRef.current.close();
      } catch (e) {}
      localAudioTrackRef.current = null;
    }
    if (localVideoTrackRef.current) {
      try {
        localVideoTrackRef.current.stop();
        localVideoTrackRef.current.close();
      } catch (e) {}
      localVideoTrackRef.current = null;
    }
    if (agoraVoiceClientRef.current) {
      try { agoraVoiceClientRef.current.leave(); } catch (e) {}
      agoraVoiceClientRef.current = null;
    }
    agoraModeRef.current = 'idle';
    agoraUidRef.current = null;
  };

  // Clean up Voice, Camera & Active Streams on unmount
  useEffect(() => {
    return () => {
      teardownAll();
    };
  }, []);

  // Camera Track Video Playback on Fullscreen Enter/Exit
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement);
      setIsCinemaFullscreen(isFull);
      playActiveCameraTracks(isFull);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Smart Aspect-Ratio Orientation Lock
  const getPreferredOrientation = () => {
    const hasVideoContent =
      activeTab === 'youtube' ||
      activeTab === 'screen_share' ||
      (activeTab === 'direct' && directMovieUrl);

    if (!hasVideoContent) return 'portrait';

    if (activeTab === 'direct' && videoRef.current?.videoWidth && videoRef.current?.videoHeight) {
      return videoRef.current.videoWidth >= videoRef.current.videoHeight ? 'landscape' : 'portrait';
    }
    if (activeTab === 'screen_share') {
      if (hasAndroidRemoteScreen && androidScreenTrackRef.current) {
        const settings = androidScreenTrackRef.current.getMediaStreamTrack?.()?.getSettings?.();
        if (settings?.width && settings?.height) {
          return settings.width >= settings.height ? 'landscape' : 'portrait';
        }
        return 'portrait';
      }
      if (screenVideoRef.current?.videoWidth && screenVideoRef.current?.videoHeight) {
        return screenVideoRef.current.videoWidth >= screenVideoRef.current.videoHeight ? 'landscape' : 'portrait';
      }
    }
    if (activeTab === 'reels') return 'portrait';
    return 'landscape'; // Default for YouTube 16:9
  };

  // Auto-hide fullscreen top controls after 3s of inactivity
  const resetFsControlsTimer = () => {
    setShowFsControls(true);
    if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    if (isCinemaFullscreenRef.current) {
      fsHideTimerRef.current = setTimeout(() => {
        setShowFsControls(false);
      }, 3000);
    }
  };

  useEffect(() => {
    if (isCinemaFullscreen) {
      resetFsControlsTimer();
    } else {
      setShowFsControls(true);
      if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    }
    return () => {
      if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
    };
  }, [isCinemaFullscreen]);

  // Fullscreen Helper with Native Desktop Fullscreen + Mobile Orientation Lock
  const handleFullscreenCinema = () => {
    preferredOrientationRef.current = getPreferredOrientation();
    const container =
      activeTab === 'youtube'
        ? youtubeContainerRef.current
        : activeTab === 'direct'
        ? directContainerRef.current
        : cinemaContainerRef.current;

    if (!isCinemaFullscreen) {
      setIsCinemaFullscreen(true);
      playActiveCameraTracks(true);
      if (container && !mobileService.isNative) {
        if (container.requestFullscreen) {
          container.requestFullscreen().catch(() => {});
        } else if (container.webkitRequestFullscreen) {
          container.webkitRequestFullscreen();
        }
      }
    } else {
      setIsCinemaFullscreen(false);
      playActiveCameraTracks(false);
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
    }
  };

  const getFullscreenContainerStyle = () => {
    if (!isCinemaFullscreen) return { backgroundColor: '#000000' };
    if (forceCssLandscape) {
      return {
        width: '100vh',
        height: '100vw',
        transform: 'rotate(90deg)',
        transformOrigin: 'center center',
        position: 'fixed',
        top: '50%',
        left: '50%',
        marginTop: '-50vw',
        marginLeft: '-50vh',
        backgroundColor: '#000000'
      };
    }
    return { backgroundColor: '#000000' };
  };

  // Problem 1 & Round 3 Section 3.1 Fix: Single-return cleanup to prevent stuck landscape/unscrollable body
  useEffect(() => {
    const cleanupFullscreenState = () => {
      document.body.classList.remove('cinema-fullscreen-active');
      document.body.style.overflow = 'auto';
      try { mobileService.unlockOrientation(); } catch (e) {}
      setForceCssLandscape(false);
    };

    let removeListeners = () => {};

    try {
      if (isCinemaFullscreen) {
        document.body.classList.add('cinema-fullscreen-active');
        document.body.style.overflow = 'hidden';

        const pref = preferredOrientationRef.current;

        if (pref === 'landscape') {
          // Native Capacitor Plugin Lock (Solution A)
          mobileService.lockOrientationLandscape();

          // CSS Rotate Fallback Check (Solution B)
          const checkPhysicalOrientation = () => {
            const isPhysicallyLandscape = window.innerWidth > window.innerHeight;
            setForceCssLandscape(!isPhysicallyLandscape);
          };

          checkPhysicalOrientation();
          window.addEventListener('resize', checkPhysicalOrientation);
          window.addEventListener('orientationchange', checkPhysicalOrientation);

          removeListeners = () => {
            window.removeEventListener('resize', checkPhysicalOrientation);
            window.removeEventListener('orientationchange', checkPhysicalOrientation);
          };
        } else {
          setForceCssLandscape(false);
        }
      } else {
        cleanupFullscreenState();
      }
    } catch (e) {}

    return () => {
      removeListeners();
      cleanupFullscreenState();
    };
  }, [isCinemaFullscreen]);

  // YouTube IFrame postMessage command helper
  const sendYouTubeCommand = (func, args = []) => {
    try {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
      }
    } catch (e) {}
  };

  // Mark remote sync with timestamp window so real buffer/seek latency doesn't echo back (BUG-17)
  const markRemoteSync = (windowMs = 1500) => {
    isRemoteSyncRef.current = true;
    remoteSyncUntilRef.current = Date.now() + windowMs;
    setTimeout(() => {
      if (Date.now() >= remoteSyncUntilRef.current) {
        isRemoteSyncRef.current = false;
      }
    }, windowMs + 50);
  };

  // Listen to YouTube IFrame player state & time updates via postMessage
  useEffect(() => {
    if (activeTab !== 'youtube') return;

    const handleYTMessage = (event) => {
      // SEC-07: Strict exact origin and iframe source check
      const allowedOrigins = ['https://www.youtube.com', 'https://www.youtube-nocookie.com'];
      if (!allowedOrigins.includes(event.origin)) return;
      if (iframeRef.current?.contentWindow && event.source !== iframeRef.current.contentWindow) return;
      let data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) { return; }
      }
      if (!data) return;

      const isSyncSuppressed = isRemoteSyncRef.current || Date.now() < remoteSyncUntilRef.current;

      if (data.event === 'infoDelivery' && data.info) {
        if (typeof data.info.currentTime === 'number') {
          const prevTime = ytCurrentTimeRef.current;
          const newTime = data.info.currentTime;
          ytCurrentTimeRef.current = newTime;
          // Detect manual seek (> 2.5s jump)
          if (!isSyncSuppressed && Math.abs(newTime - prevTime) > 2.5 && socket) {
            socket.emit("seek_video", { roomId, type: 'youtube', currentTime: newTime });
          }
        }
        if (typeof data.info.playerState === 'number' && !isSyncSuppressed && socket) {
          if (data.info.playerState === 1) {
            socket.emit("play_video", { roomId, type: 'youtube', currentTime: ytCurrentTimeRef.current });
          } else if (data.info.playerState === 2) {
            socket.emit("pause_video", { roomId, type: 'youtube', currentTime: ytCurrentTimeRef.current });
          }
        }
      }
    };

    window.addEventListener('message', handleYTMessage);
    return () => window.removeEventListener('message', handleYTMessage);
  }, [activeTab, socket, roomId]);

  // Socket event listeners for stream signaling & reactions & chat
  useEffect(() => {
    if (!socket) return;

    socket.emit("join_chat", roomId);

    const handleSocketConnect = () => {
      socket.emit("join_chat", roomId);
      if (!isSharingScreenRef.current && !remoteStreamRef.current && !androidScreenTrackRef.current) {
        socket.emit("request_cinema_stream", {
          roomId,
          receiverPeerId: peerRef.current?.id || `loveverse_stream_${userId}`
        });
      }
    };
    socket.on("connect", handleSocketConnect);

    // Late-joiner: if partner is already streaming, request the active stream
    const lateJoinTimer = setTimeout(() => {
      if (!isSharingScreenRef.current && !remoteStreamRef.current && !androidScreenTrackRef.current) {
        socket.emit("request_cinema_stream", {
          roomId,
          receiverPeerId: peerRef.current?.id || `loveverse_stream_${userId}`
        });
      }
    }, 800);

    const handleVideoChanged = (data) => {
      ytCurrentTimeRef.current = 0;
      markRemoteSync(1200);
      if (data.type === 'direct') {
        setActiveTab('direct');
        setDirectMovieUrl(data.url);
      } else {
        setActiveTab('youtube');
        const id = getYouTubeVideoId(data.url);
        setVideoId(id);
      }
      toast(`${data.userName || 'Partner'} loaded a new stream/movie! 🍿`, { icon: '🎬' });
    };

    const handleVideoPlayed = (data) => {
      markRemoteSync(1500);
      if (data?.type === 'direct' || activeTabRef.current === 'direct') {
        const vid = videoRef.current;
        if (vid) {
          if (typeof data?.currentTime === 'number' && Math.abs(vid.currentTime - data.currentTime) > 1.2) {
            vid.currentTime = data.currentTime;
          }
          vid.play().catch(() => setAutoplayBlocked(true));
        }
      } else {
        if (typeof data?.currentTime === 'number' && Math.abs(ytCurrentTimeRef.current - data.currentTime) > 2.0) {
          ytCurrentTimeRef.current = data.currentTime;
          sendYouTubeCommand('seekTo', [data.currentTime, true]);
        }
        sendYouTubeCommand('playVideo');
      }
    };

    const handleVideoPaused = (data) => {
      markRemoteSync();
      if (data?.type === 'direct' || activeTabRef.current === 'direct') {
        videoRef.current?.pause();
      } else {
        sendYouTubeCommand('pauseVideo');
      }
    };

    const handleVideoSeeked = (data) => {
      if (typeof data?.currentTime !== 'number') return;
      markRemoteSync();
      if (data?.type === 'direct' || activeTabRef.current === 'direct') {
        if (videoRef.current) videoRef.current.currentTime = data.currentTime;
      } else {
        ytCurrentTimeRef.current = data.currentTime;
        sendYouTubeCommand('seekTo', [data.currentTime, true]);
      }
    };

    const handleCinemaStarted = (data) => {
      if (isSharingScreenRef.current) return;
      setActiveTab('screen_share');
      setIsReceivingStream(true);
      setStreamerName(data.userName || 'Partner');
      if (data.streamerPeerId) {
        streamerPeerIdRef.current = data.streamerPeerId;
      }

      if (data.isAndroidNative) {
        joinAgoraPassiveListener();
      } else if (socket && peerRef.current) {
        setTimeout(() => {
          if (!remoteStreamRef.current) {
            socket.emit("request_cinema_stream", {
              roomId,
              receiverPeerId: peerRef.current?.id || `loveverse_stream_${userId}`
            });
          }
        }, 400);
      }

      mobileService.sendNotification(
        "Virtual Cinema Live! 🍿",
        `${data.userName || 'Partner'} started a live cinema stream!`
      );

      toast(`${data.userName || 'Partner'} started a live cinema stream! 🍿`, { icon: '📽️', duration: 5000 });
    };

    const handleCinemaRequested = (data) => {
      if (!isSharingScreenRef.current) return;
      if (isAndroidNativeShareRef.current) {
        socket.emit("start_cinema_stream", {
          roomId,
          userName: user?.name || 'Partner',
          isAndroidNative: true
        });
      } else if (mediaStreamRef.current && peerRef.current && data.receiverPeerId) {
        console.log("Re-sending screen share call to receiver:", data.receiverPeerId);
        activePeerCallRef.current = peerRef.current.call(data.receiverPeerId, mediaStreamRef.current);
      }
    };

    const handleCinemaEnded = () => {
      setIsReceivingStream(false);
      setHasAndroidRemoteScreen(false);
      androidScreenTrackRef.current = null;
      remoteStreamRef.current = null;
      screenSourceTypeRef.current = null;
      setHasRemoteStream(false);
      setAutoplayBlocked(false);
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = null;
      }
      toast("Partner ended the cinema stream.");
    };

    const handleCinemaReaction = (data) => {
      const reactionId = Date.now() + Math.random();
      setFloatingReactions(prev => [...prev, { id: reactionId, emoji: data.emoji, leftPos: data.leftPos || 50 }]);
      toast(`${data.senderName || 'Partner'} reacted ${data.emoji}!`, { duration: 2000 });
      setTimeout(() => {
        setFloatingReactions(prev => prev.filter(r => r.id !== reactionId));
      }, 3000);
    };

    const handleReceiveCinemaMessage = (msg) => {
      setCinemaMessages(prev => [...prev, msg]);
      setUnreadCinemaMsgs(prev => prev + 1);
      if (msg.sender !== userId && document.hidden) {
        mobileService.sendNotification(
          "In-Movie Chat 💬",
          `${msg.senderName || 'Partner'}: ${msg.message}`
        );
      }
      setTimeout(() => {
        chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        overlayChatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    };

    socket.on("video_changed", handleVideoChanged);
    socket.on("video_played", handleVideoPlayed);
    socket.on("video_paused", handleVideoPaused);
    socket.on("video_seeked", handleVideoSeeked);
    socket.on("cinema_stream_started", handleCinemaStarted);
    socket.on("cinema_stream_requested", handleCinemaRequested);
    socket.on("cinema_stream_ended", handleCinemaEnded);
    socket.on("receive_cinema_reaction", handleCinemaReaction);
    socket.on("receive_cinema_message", handleReceiveCinemaMessage);

    return () => {
      clearTimeout(lateJoinTimer);
      socket.off("connect", handleSocketConnect);
      socket.off("video_changed", handleVideoChanged);
      socket.off("video_played", handleVideoPlayed);
      socket.off("video_paused", handleVideoPaused);
      socket.off("video_seeked", handleVideoSeeked);
      socket.off("cinema_stream_started", handleCinemaStarted);
      socket.off("cinema_stream_requested", handleCinemaRequested);
      socket.off("cinema_stream_ended", handleCinemaEnded);
      socket.off("receive_cinema_reaction", handleCinemaReaction);
      socket.off("receive_cinema_message", handleReceiveCinemaMessage);
    };
  }, [socket, roomId, isSharingScreen, userId]);

  useEffect(() => {
    if (isSharingScreen && screenVideoRef.current) {
      screenVideoRef.current.muted = true;
    }
  }, [isSharingScreen, activeTab]);

  // Trigger floating emoji reaction
  const triggerEmojiReaction = (emoji) => {
    const reactionId = Date.now() + Math.random();
    const leftPos = Math.floor(Math.random() * 70) + 15;

    setFloatingReactions(prev => [...prev, { id: reactionId, emoji, leftPos }]);

    if (socket) {
      socket.emit("send_cinema_reaction", {
        roomId,
        emoji,
        senderName: user?.name || 'Partner',
        leftPos
      });
    }

    setTimeout(() => {
      setFloatingReactions(prev => prev.filter(r => r.id !== reactionId));
    }, 3000);
  };

  // Send In-Movie Chat Message
  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !socket) return;

    const msgData = {
      roomId,
      sender: userId,
      senderName: user?.name || 'Me',
      message: chatInput.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    socket.emit("send_cinema_message", msgData);
    setCinemaMessages(prev => [...prev, msgData]);
    setChatInput('');

    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      overlayChatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const stopVoiceGate = () => {
    if (vadAnimFrameRef.current) {
      cancelAnimationFrame(vadAnimFrameRef.current);
      vadAnimFrameRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      try { audioCtxRef.current.close(); } catch (e) { }
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  };

  const setupVoiceGate = (audioTrack) => {
    stopVoiceGate();
    if (!audioTrack) return;

    try {
      const mediaStreamTrack = audioTrack.getMediaStreamTrack();
      if (!mediaStreamTrack) return;

      const mediaStream = new MediaStream([mediaStreamTrack]);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(mediaStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.4;
      analyserRef.current = analyser;
      source.connect(analyser);

      // BUG-10 & BUG-11: Use time-domain RMS, setMuted on state change, and throttle UI updates to ~10 Hz
      const bufferLength = analyser.fftSize;
      const dataArray = new Uint8Array(bufferLength);
      let lastUiUpdate = 0;
      let lastGateMuted = null;

      const setMicGateMuted = (shouldMute) => {
        if (lastGateMuted === shouldMute) return;
        lastGateMuted = shouldMute;
        localAudioTrackRef.current?.setMuted?.(shouldMute);
      };

      const checkVolume = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < bufferLength; i++) {
          const sample = (dataArray[i] - 128) / 128;
          sumSq += sample * sample;
        }
        const rms = Math.sqrt(sumSq / bufferLength);
        const normalizedLevel = Math.min(Math.round(rms * 280), 100);

        const now = performance.now();
        if (now - lastUiUpdate >= 100) {
          lastUiUpdate = now;
          setMicLevel(normalizedLevel);
        }

        const currentMode = voiceModeRef.current;
        const currentIsMuted = isVoiceMicMutedRef.current;
        const currentThreshold = gateThresholdRef.current;

        if (localAudioTrackRef.current) {
          if (currentIsMuted) {
            setMicGateMuted(true);
          } else if (currentMode === 'always_on') {
            setMicGateMuted(false);
          } else if (currentMode === 'push_to_talk') {
            setMicGateMuted(!isPttPressedRef.current);
          } else if (currentMode === 'auto_gate') {
            if (normalizedLevel > currentThreshold) {
              setMicGateMuted(false);
              if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
              }
            } else if (!silenceTimerRef.current) {
              silenceTimerRef.current = setTimeout(() => {
                if (localAudioTrackRef.current && voiceModeRef.current === 'auto_gate') {
                  setMicGateMuted(true);
                }
                silenceTimerRef.current = null;
              }, 400);
            }
          }
        }

        vadAnimFrameRef.current = requestAnimationFrame(checkVolume);
      };

      checkVolume();
    } catch (err) {
      console.warn("Voice Gate setup exception:", err);
    }
  };

  // Unified Agora client creator/reuser (BUG-02, BUG-04)
  const ensureAgoraClient = async () => {
    if (agoraVoiceClientRef.current && agoraModeRef.current !== 'idle') {
      return { client: agoraVoiceClientRef.current, uid: agoraUidRef.current };
    }

    const voiceChannel = voiceChannelName(roomId);
    const numericUid = Math.floor(Math.random() * 1000000);
    let token = null;
    let targetAppId = AGORA_APP_ID;

    try {
      const res = await axios.post(`${API_URL}/api/agora/token`, {
        channelName: voiceChannel,
        uid: numericUid
      });
      if (res.data?.appId) targetAppId = res.data.appId;
      token = res.data?.token || null;
    } catch (tokenErr) {
      console.warn("Agora token fetch warning, attempting direct join:", tokenErr);
    }

    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    agoraVoiceClientRef.current = client;
    agoraUidRef.current = numericUid;

    client.on("user-published", async (remoteUser, mediaType) => {
      const rUid = Number(remoteUser.uid);
      const isScreenUid = rUid >= 2000000;

      // BUG-02: Never subscribe to our own Android screen stream
      if (isScreenUid && (isSharingScreenRef.current || (ownScreenUidRef.current && rUid === Number(ownScreenUidRef.current)))) {
        return;
      }

      await client.subscribe(remoteUser, mediaType);

      if (mediaType === "audio") {
        if (isScreenUid) {
          remoteScreenAudioTrackRef.current = remoteUser.audioTrack;
          remoteUser.audioTrack?.setVolume(100);
          setIsMuted(false);
        }
        remoteUser.audioTrack?.play();
      }
      if (mediaType === "video") {
        if (isScreenUid) {
          androidScreenTrackRef.current = remoteUser.videoTrack;
          setHasAndroidRemoteScreen(true);
          setIsReceivingStream(true);
          setIsMuted(false);
          setActiveTab('screen_share');
          tryPlayTrack(remoteUser.videoTrack, 'watch-android-screen-player', 8, 'contain');
          toast.success("Partner's Live Screen Connected! 📱🍿");
        } else {
          remoteUserRef.current = remoteUser;
          setHasRemoteVideo(true);
          const { remoteId } = getCameraDOMIds();
          tryPlayTrack(remoteUser.videoTrack, remoteId, 5, 'cover');
          toast.success("Partner Turned On Live Camera! 📹✨");
        }
      }
    });

    // BUG-09: Clear dead video/audio state when partner unpublishes without leaving
    client.on("user-unpublished", (remoteUser, mediaType) => {
      const rUid = Number(remoteUser?.uid);
      if (rUid >= 2000000) {
        if (mediaType === "video") {
          androidScreenTrackRef.current = null;
          setHasAndroidRemoteScreen(false);
          setIsReceivingStream(false);
        }
        if (mediaType === "audio") {
          remoteScreenAudioTrackRef.current = null;
        }
        return;
      }
      if (mediaType === "video") {
        remoteUserRef.current = null;
        setHasRemoteVideo(false);
      }
      if (mediaType === "audio") {
        setIsPartnerSpeaking(false);
      }
    });

    client.on("user-left", (remoteUser) => {
      if (Number(remoteUser?.uid) >= 2000000) {
        androidScreenTrackRef.current = null;
        remoteScreenAudioTrackRef.current = null;
        setHasAndroidRemoteScreen(false);
        setIsReceivingStream(false);
        return;
      }
      remoteUserRef.current = null;
      setHasRemoteVideo(false);
      setIsPartnerSpeaking(false);
      if (agoraModeRef.current === 'voice') {
        toast("Partner disconnected voice/video.");
      }
    });

    try {
      await client.join(targetAppId, voiceChannel, token, numericUid);
    } catch (joinErr) {
      try { await client.leave(); } catch (e) {}
      agoraVoiceClientRef.current = null;
      agoraUidRef.current = null;
      agoraModeRef.current = 'idle';
      throw joinErr;
    }

    return { client, uid: numericUid };
  };

  // Passive Agora listener so Partner B receives Partner A's Android screen stream even without Voice Chat on
  const joinAgoraPassiveListener = async () => {
    if (!roomId || agoraModeRef.current !== 'idle') return;
    try {
      await ensureAgoraClient();
      if (agoraModeRef.current === 'idle') {
        agoraModeRef.current = 'passive';
      }
    } catch (err) {
      console.warn("Passive Agora listener error:", err);
      agoraModeRef.current = 'idle';
      agoraVoiceClientRef.current = null;
      agoraUidRef.current = null;
    }
  };

  // LIVE VOICE & CAMERA CHAT TOGGLE (AGORA RTC)
  const toggleVoiceChatWatch = async () => {
    if (isVoiceConnected) {
      try {
        stopVoiceGate();
        if (localAudioTrackRef.current) {
          await agoraVoiceClientRef.current?.unpublish([localAudioTrackRef.current]).catch(() => {});
          localAudioTrackRef.current.stop();
          localAudioTrackRef.current.close();
          localAudioTrackRef.current = null;
        }
        if (localVideoTrackRef.current) {
          await agoraVoiceClientRef.current?.unpublish([localVideoTrackRef.current]).catch(() => {});
          localVideoTrackRef.current.stop();
          localVideoTrackRef.current.close();
          localVideoTrackRef.current = null;
        }
        // Keep passive client alive if receiving Android screen, otherwise leave cleanly
        if (androidScreenTrackRef.current) {
          agoraModeRef.current = 'passive';
        } else {
          await agoraVoiceClientRef.current?.leave();
          agoraVoiceClientRef.current = null;
          agoraUidRef.current = null;
          agoraModeRef.current = 'idle';
          setHasAndroidRemoteScreen(false);
        }
      } catch (e) {
        console.warn("Agora leave exception:", e);
      }
      setIsVoiceConnected(false);
      setIsCameraOn(false);
      setHasRemoteVideo(false);
      setIsPartnerSpeaking(false);
      toast.success("Voice & Video Disconnected");
    } else {
      const wasPassive = agoraModeRef.current === 'passive';
      let joinedClient = null;
      try {
        const { client, uid } = await ensureAgoraClient();
        joinedClient = client;

        // BUG-12: Real-time partner-speaking detection (ignore screen uids >= 2M) + movie/YouTube ducking
        client.enableAudioVolumeIndicator();
        client.off?.("volume-indicator");
        client.on("volume-indicator", (volumes) => {
          const partnerSpeaking = volumes.some(v => v.uid !== uid && Number(v.uid) < 2000000 && v.level > 12);
          setIsPartnerSpeaking(partnerSpeaking);
          if (isAudioDuckingRef.current) {
            if (screenVideoRef.current) screenVideoRef.current.volume = partnerSpeaking ? 0.25 : 1.0;
            if (videoRef.current) videoRef.current.volume = partnerSpeaking ? 0.25 : 1.0;
            if (activeTabRef.current === 'youtube') {
              sendYouTubeCommand('setVolume', [partnerSpeaking ? 25 : 100]);
            }
          }
        });

        let audioTrack = null;
        try {
          audioTrack = await AgoraRTC.createMicrophoneAudioTrack({
            encoderConfig: "speech_standard",
            AEC: true,
            ANS: true,
            AGC: true
          });
        } catch (micErr) {
          console.warn("Advanced mic track failed in WatchTogether, using fallback basic mic:", micErr);
          audioTrack = await AgoraRTC.createMicrophoneAudioTrack();
        }
        localAudioTrackRef.current = audioTrack;
        await client.publish([audioTrack]);
        setupVoiceGate(audioTrack);

        agoraModeRef.current = 'voice';
        setIsVoiceConnected(true);
        setIsVoiceMicMuted(false);
        toast.success("Anti-Echo Live Voice Chat Active! 🛡️🎙️🍿");
      } catch (err) {
        console.error("Voice chat error:", err);
        if (localAudioTrackRef.current) {
          try {
            localAudioTrackRef.current.stop();
            localAudioTrackRef.current.close();
          } catch (e) {}
          localAudioTrackRef.current = null;
        }
        // BUG-04: Leave channel on failure so no ghost client remains
        if (!wasPassive && joinedClient) {
          try { await joinedClient.leave(); } catch (e) {}
          agoraVoiceClientRef.current = null;
          agoraUidRef.current = null;
          agoraModeRef.current = 'idle';
        }
        setIsVoiceConnected(false);
        toast.error("Could not start Voice Chat. Check mic permission!");
      }
    }
  };

  const toggleMicMuteWatch = () => {
    if (localAudioTrackRef.current) {
      const nextMuted = !isVoiceMicMuted;
      localAudioTrackRef.current.setMuted?.(nextMuted);
      setIsVoiceMicMuted(nextMuted);
      toast.success(nextMuted ? "Mic Muted 🔇" : "Mic Unmuted 🎙️");
    }
  };

  const toggleCameraWatch = async () => {
    if (!isVoiceConnected) {
      toast.error("Please connect Live Voice Chat first! 🎙️");
      return;
    }

    if (isCameraOn) {
      try {
        if (localVideoTrackRef.current) {
          await agoraVoiceClientRef.current?.unpublish([localVideoTrackRef.current]);
          localVideoTrackRef.current.stop();
          localVideoTrackRef.current.close();
          localVideoTrackRef.current = null;
        }
        setIsCameraOn(false);
        toast.success("Camera Turned Off");
      } catch (err) {
        console.error("Camera turn off error:", err);
      }
    } else {
      try {
        const videoTrack = await AgoraRTC.createCameraVideoTrack();
        localVideoTrackRef.current = videoTrack;
        await agoraVoiceClientRef.current?.publish([videoTrack]);
        setIsCameraOn(true);
        const { localId } = getCameraDOMIds();
        tryPlayTrack(videoTrack, localId, 5); // Problem 3 Fix: 5-attempt retry helper
        toast.success("Live Camera Turned On! Partner can see your reactions 📹✨");
      } catch (err) {
        console.error("Camera turn on error:", err);
        toast.error("Could not turn on camera. Check camera permissions!");
      }
    }
  };

  const startScreenShareCinema = async () => {
    try {
      let stream = null;

      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        try {
          stream = await navigator.mediaDevices.getDisplayMedia({
            video: {
              cursor: "never",
              width: { ideal: 1920 },
              height: { ideal: 1080 },
              frameRate: { ideal: 30, max: 60 }
            },
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false
            }
          });
        } catch (e1) {
          // BUG-07: User cancelled picker — do not open a second picker or mobile modal
          if (e1?.name === 'NotAllowedError' || e1?.name === 'AbortError') {
            toast('Screen share cancelled');
            return;
          }
          // Fall back only for constraint/type issues
          if (e1?.name === 'OverconstrainedError' || e1?.name === 'TypeError') {
            try {
              stream = await navigator.mediaDevices.getDisplayMedia({
                video: true
              });
            } catch (e2) {
              if (e2?.name === 'NotAllowedError' || e2?.name === 'AbortError') {
                toast('Screen share cancelled');
                return;
              }
              console.warn("getDisplayMedia failed:", e2);
            }
          } else {
            console.warn("getDisplayMedia failed:", e1);
          }
        }
      }

      if (!stream) {
        if (Capacitor.isNativePlatform() && window.LoveVerseScreenShare?.start) {
          const voiceChannel = voiceChannelName(roomId);
          const screenUid = 2000000 + Math.floor(Math.random() * 900000);
          ownScreenUidRef.current = screenUid;
          isAndroidNativeShareRef.current = true;
          let screenToken = '';
          let targetAppId = AGORA_APP_ID;
          try {
            const res = await axios.post(`${API_URL}/api/agora/token`, {
              channelName: voiceChannel,
              uid: screenUid
            });
            if (res.data?.appId) targetAppId = res.data.appId;
            screenToken = res.data?.token || '';
          } catch (tokenErr) {}

          window.LoveVerseScreenShare.start(targetAppId, voiceChannel, screenToken, screenUid);
          toast('Allow screen recording permission to start sharing 📱', { duration: 3000 });
          return;
        }
        setShowMobileCinemaModal(true);
        return;
      }

      screenSourceTypeRef.current = 'display';
      isAndroidNativeShareRef.current = false;
      mediaStreamRef.current = stream;
      setActiveTab('screen_share');
      setIsSharingScreen(true);
      setIsReceivingStream(false);
      setIsMuted(true);

      const myPeerId = peerRef.current?.id || `loveverse_stream_${userId}`;

      if (peerRef.current && partnerId) {
        activePeerCallRef.current = peerRef.current.call(`loveverse_stream_${partnerId}`, stream);
      }

      socket?.emit("start_cinema_stream", {
        roomId,
        userName: user?.name || 'Partner',
        streamerPeerId: myPeerId
      });

      if (stream.getAudioTracks().length === 0) {
        toast("Stream started without tab audio — tick 'Share tab audio' for sound! 🔇", { duration: 4500 });
      } else {
        toast.success("Virtual Cinema Active! Streaming Live to Partner! 🍿✨");
      }

      stream.getVideoTracks()[0].onended = () => {
        stopScreenShareCinema();
      };
    } catch (err) {
      console.error("Screen share error:", err);
      setShowMobileCinemaModal(true);
    }
  };

  const startLocalMovieStream = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localMovieUrl) URL.revokeObjectURL(localMovieUrl);
    const objectUrl = URL.createObjectURL(file);
    screenSourceTypeRef.current = 'file';
    isAndroidNativeShareRef.current = false;
    setLocalMovieUrl(objectUrl);
    setActiveTab('screen_share');
    setIsSharingScreen(true);
    setIsReceivingStream(false);
    setIsMuted(false);

    setTimeout(() => {
      const vid = screenVideoRef.current;
      if (!vid) return;
      vid.srcObject = null;
      vid.src = objectUrl;
      vid.play().then(() => {
        const capStream = vid.captureStream ? vid.captureStream() : vid.mozCaptureStream?.();
        if (capStream) {
          mediaStreamRef.current = capStream;
          const myPeerId = peerRef.current?.id || `loveverse_stream_${userId}`;
          if (peerRef.current && partnerId) {
            activePeerCallRef.current = peerRef.current.call(`loveverse_stream_${partnerId}`, capStream);
          }
          socket?.emit('start_cinema_stream', {
            roomId,
            userName: user?.name || 'Partner',
            streamerPeerId: myPeerId,
          });
          toast.success(`Streaming "${file.name}" to Partner! 🎬`);
        } else {
          toast.error('Your browser does not support direct local video capture.');
        }
      }).catch(() => toast.error('Could not play selected video file.'));
    }, 150);
  };

  const stopScreenShareCinema = () => {
    if (localMovieUrl) {
      URL.revokeObjectURL(localMovieUrl);
      setLocalMovieUrl('');
    }
    try {
      activePeerCallRef.current?.close();
      activePeerCallRef.current = null;
    } catch (e) {}
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.srcObject = null;
      screenVideoRef.current.removeAttribute('src');
    }
    if (Capacitor.isNativePlatform() && window.LoveVerseScreenShare?.stop) {
      try { window.LoveVerseScreenShare.stop(); } catch (e) {}
    }
    ownScreenUidRef.current = null;
    isAndroidNativeShareRef.current = false;
    screenSourceTypeRef.current = null;
    socket?.emit("end_cinema_stream", { roomId });
    setIsSharingScreen(false);
    setIsReceivingStream(false);
    setHasAndroidRemoteScreen(false);
    setActiveTab('youtube');
    toast.success("Virtual Cinema Ended!");
  };

  useEffect(() => {
    const handleAndroidScreenReady = async (e) => {
      const detail = e?.detail || {};
      if (!detail.granted || detail.phase === 'error' || detail.phase === 'cancelled') {
        ownScreenUidRef.current = null;
        isAndroidNativeShareRef.current = false;
        setIsSharingScreen(false);
        toast.error(detail.phase === 'error' ? 'Android screen share failed to start.' : 'Screen share permission was cancelled.');
        return;
      }
      if (detail.isNativeAgora) {
        if (detail.phase === 'starting') {
          toast('Connecting Android live screen stream...', { duration: 2500 });
          return;
        }
        // Only mark live & notify partner once ScreenShareService fires onJoinChannelSuccess (phase === 'live')
        setActiveTab('screen_share');
        setIsSharingScreen(true);
        setIsReceivingStream(false);
        socket?.emit('start_cinema_stream', {
          roomId,
          userName: user?.name || 'Partner',
          isAndroidNative: true
        });
        toast.success('Android Live Screen Share Started! Switch to Instagram or any app 🍿');
        return;
      }
      try {
        if (navigator.mediaDevices?.getDisplayMedia) {
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
          mediaStreamRef.current = stream;
          setActiveTab('screen_share');
          setIsSharingScreen(true);
          setIsReceivingStream(false);
          if (peerRef.current && partnerId) {
            activePeerCallRef.current = peerRef.current.call(`loveverse_stream_${partnerId}`, stream);
          }
          socket?.emit('start_cinema_stream', {
            roomId,
            userName: user?.name || 'Partner',
            streamerPeerId: peerRef.current?.id || `loveverse_stream_${userId}`,
          });
          toast.success('Android Screen Share Active! 🍿');
          return;
        }
      } catch (err) {
        console.warn('WebView getDisplayMedia unavailable:', err);
      }
      toast('Permission granted! If your Android WebView blocks live tab capture, use "Stream Local Video 🎬" for HD movie streaming.', { duration: 5000 });
    };
    window.addEventListener('love_verse_android_screen_ready', handleAndroidScreenReady);
    return () => window.removeEventListener('love_verse_android_screen_ready', handleAndroidScreenReady);
  }, [roomId, partnerId, userId, socket]);

  const toggleMuteCinema = () => {
    const nextMuted = !isMuted;
    if (remoteScreenAudioTrackRef.current) {
      remoteScreenAudioTrackRef.current.setVolume(nextMuted ? 0 : 100);
    }
    if (screenVideoRef.current) {
      screenVideoRef.current.muted = nextMuted;
    }
    setIsMuted(nextMuted);
  };

  const handleLoadVideo = (e) => {
    e.preventDefault();
    if (!inputUrl) return;

    const trimmed = inputUrl.trim();

    if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
      setActiveTab('youtube');
      const id = getYouTubeVideoId(trimmed);
      setVideoId(id);
      if (socket) {
        socket.emit("change_video", {
          roomId,
          type: 'youtube',
          url: trimmed,
          userName: user?.name || 'Partner'
        });
      }
      setInputUrl('');
      toast.success("Loaded & Synced with Partner! 🎬");
    } else if (/\.(mp4|webm|ogg|mov|m3u8|mkv)(\?.*)?$/i.test(trimmed) || trimmed.startsWith('blob:')) {
      setActiveTab('direct');
      setDirectMovieUrl(trimmed);
      if (socket) {
        socket.emit("change_video", {
          roomId,
          type: 'direct',
          url: trimmed,
          userName: user?.name || 'Partner'
        });
      }
      setInputUrl('');
      toast.success("Loaded & Synced with Partner! 🎬");
    } else {
      // Webpage link: open in new tab and guide user to Screen Share
      const safeUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      setActiveTab('screen_share');
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
      setInputUrl('');
      toast("Site opened in new tab! Click 'Start Screen Share' here to stream it live 🍿", {
        icon: '📽️',
        duration: 5000
      });
    }
  };

  const handleSelectPreset = (preset) => {
    setActiveTab('youtube');
    setVideoId(preset.id);
    if (socket) {
      socket.emit("change_video", {
        roomId,
        type: 'youtube',
        url: `https://www.youtube.com/watch?v=${preset.id}`,
        userName: user?.name || 'Partner'
      });
    }
    toast.success(`Loaded ${preset.name}! 🍿`);
  };

  const glassStyle = "bg-white/80 backdrop-blur-2xl border border-white/60 shadow-xl rounded-[2.5rem]";

  // Shared Draggable Camera PIP Component (unique DOM IDs via idSuffix)
  const renderPipCameraOverlay = (idSuffix = '') => {
    if (!isVoiceConnected || (!isCameraOn && !hasRemoteVideo)) {
      return null;
    }

    return (
      <div
        style={{
          transform: `translate(${pipPosition.x}px, ${pipPosition.y}px)`
        }}
        className="absolute bottom-20 right-6 z-50 flex flex-col items-end gap-2 animate-in fade-in zoom-in-95 duration-300 pointer-events-auto touch-none select-none"
      >
        <div
          onMouseDown={(e) => handleDragStart(e.clientX, e.clientY)}
          onTouchStart={(e) => e.touches?.[0] && handleDragStart(e.touches[0].clientX, e.touches[0].clientY)}
          className="relative w-32 h-48 md:w-44 md:h-60 rounded-3xl overflow-hidden border-2 border-rose-500/80 shadow-2xl bg-slate-950 cursor-grab active:cursor-grabbing group hover:border-pink-400 transition-all duration-300"
        >
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-2.5 py-0.5 rounded-full text-white/80 z-30 flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
            <GripVertical size={10} />
            <span className="text-[8px] font-black uppercase tracking-widest">Drag Me</span>
          </div>

          {/* MAIN STREAM: Render Remote video if active, else Local video if active */}
          {hasRemoteVideo ? (
            <div id={`watch-remote-video${idSuffix}`} className="w-full h-full object-cover" />
          ) : isCameraOn ? (
            <div id={`watch-local-video${idSuffix}`} className="w-full h-full object-cover" />
          ) : null}

          {/* SECONDARY INSET STREAM: Only if BOTH remote & local videos are active! */}
          {hasRemoteVideo && isCameraOn && (
            <div className="absolute bottom-2 right-2 w-14 h-20 md:w-16 md:h-24 rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-black z-20">
              <div id={`watch-local-video${idSuffix}`} className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </div>
    );
  };

  // Shared Translucent In-Movie Chat Component
  const renderTranslucentChatOverlay = () => (
    isTranslucentChatOpen ? (
      <div className="absolute bottom-6 left-6 z-50 w-72 md:w-80 max-h-72 bg-black/50 backdrop-blur-xl border border-white/20 rounded-3xl p-3.5 shadow-2xl flex flex-col gap-2 text-white animate-in fade-in zoom-in-95 pointer-events-auto text-left">
        <div className="flex items-center justify-between border-b border-white/10 pb-2">
          <div className="flex items-center gap-1.5">
            <MessageSquare size={14} className="text-rose-400" />
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-100">Translucent Movie Chat</span>
          </div>
          <button
            onClick={() => setIsTranslucentChatOpen(false)}
            className="text-[10px] bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-full font-bold transition-all"
          >
            Hide ✖
          </button>
        </div>

        <div className="flex-1 overflow-y-auto max-h-40 space-y-2 pr-1 text-xs">
          {cinemaMessages.length === 0 ? (
            <p className="text-[10px] text-gray-300 font-bold italic text-center py-4">
              Chat live over movie! Messages appear transparently 💕
            </p>
          ) : (
            cinemaMessages.map((msg, idx) => {
              const isMe = msg.sender === userId;
              return (
                <div key={idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <span className="text-[9px] text-rose-200 font-bold mb-0.5">{isMe ? 'You' : msg.senderName}</span>
                  <div className={`px-3 py-1.5 rounded-2xl text-[11px] font-bold max-w-[90%] backdrop-blur-md ${isMe ? 'bg-rose-500/80 text-white rounded-br-none' : 'bg-white/20 text-white rounded-bl-none'
                    }`}>
                    {msg.message}
                  </div>
                </div>
              );
            })
          )}
          <div ref={overlayChatBottomRef} />
        </div>

        <form onSubmit={handleSendChatMessage} className="flex gap-1.5 pt-1">
          <input
            type="text"
            placeholder="Type comment..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3 py-1.5 text-xs text-white placeholder-gray-300 font-bold outline-none focus:border-rose-400"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-black text-xs shadow-md transition-all shrink-0 flex items-center justify-center"
          >
            <Send size={12} />
          </button>
        </form>
      </div>
    ) : (
      <button
        onClick={() => {
          setIsTranslucentChatOpen(true);
          setUnreadCinemaMsgs(0);
        }}
        className="absolute bottom-6 left-6 z-50 px-3 py-2 bg-black/60 hover:bg-black/80 backdrop-blur-xl border border-white/20 rounded-full text-white text-xs font-black shadow-xl flex items-center gap-1.5 transition-all active:scale-95 pointer-events-auto"
        title="Open Translucent Movie Chat"
      >
        <MessageSquare size={14} className="text-rose-400" />
        <span className="hidden sm:inline">Chat</span>
        {unreadCinemaMsgs > 0 && (
          <span className="px-1.5 py-0.2 bg-rose-500 text-white rounded-full text-[10px] font-black animate-pulse">
            {unreadCinemaMsgs}
          </span>
        )}
      </button>
    )
  );

  // Shared Floating Reaction FAB Button Component
  const renderReactionFab = () => (
    <div className="absolute bottom-6 right-6 z-50 flex flex-col items-end gap-2 pointer-events-auto">
      {showEmojiFab && (
        <div className="flex items-center gap-1 bg-black/80 backdrop-blur-xl border border-white/20 p-1.5 rounded-2xl shadow-2xl animate-in fade-in zoom-in-95">
          {QUICK_EMOJIS.map((emoji, index) => (
            <button
              key={index}
              onClick={() => {
                if (navigator.vibrate) navigator.vibrate(30);
                triggerEmojiReaction(emoji);
                setShowEmojiFab(false);
              }}
              className="w-9 h-9 hover:bg-white/20 rounded-xl text-xl flex items-center justify-center transition-all active:scale-95"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => {
          if (navigator.vibrate) navigator.vibrate(20);
          setShowEmojiFab(!showEmojiFab);
        }}
        className="w-11 h-11 bg-gradient-to-tr from-rose-500 to-pink-500 text-white rounded-full flex items-center justify-center shadow-2xl border-2 border-white/40 transition-all hover:scale-110 active:scale-95"
        title="Pop Floating Emoji Reaction 💖"
      >
        <Sparkles size={18} />
      </button>
    </div>
  );

  // Shared Fullscreen Top Glass Control Bar (auto-hides after 3s of inactivity)
  const renderFullscreenTopBar = () => {
    if (!isCinemaFullscreen) return null;
    return (
      <div
        onMouseEnter={() => {
          if (fsHideTimerRef.current) clearTimeout(fsHideTimerRef.current);
          setShowFsControls(true);
        }}
        onMouseLeave={resetFsControlsTimer}
        className={`absolute top-4 left-4 right-4 z-50 flex items-center justify-between bg-black/70 backdrop-blur-xl border border-white/15 px-4 py-2 rounded-full text-white shadow-2xl pointer-events-auto transition-all duration-300 ${
          showFsControls ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-ping shrink-0" />
          <span className="text-xs font-black truncate text-white">
            {isSharingScreen ? 'Virtual Cinema Stream Live! 📽️' : isReceivingStream ? `${streamerName || 'Partner'}'s Stream Live! 🍿` : 'Watch Together Fullscreen 🍿'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isVoiceConnected && (
            <>
              <button
                onClick={toggleMicMuteWatch}
                className={`p-2 rounded-full transition-all flex items-center justify-center ${
                  isVoiceMicMuted ? 'bg-red-500/30 text-red-300' : 'bg-white/10 hover:bg-white/20 text-emerald-300'
                }`}
                title={isVoiceMicMuted ? 'Unmute Mic' : 'Mute Mic'}
              >
                {isVoiceMicMuted ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
              <button
                onClick={toggleCameraWatch}
                className={`p-2 rounded-full transition-all flex items-center justify-center ${
                  isCameraOn ? 'bg-purple-500/40 text-purple-200' : 'bg-white/10 hover:bg-white/20 text-gray-300'
                }`}
                title={isCameraOn ? 'Turn Off Camera' : 'Turn On Camera'}
              >
                {isCameraOn ? <Video size={15} /> : <VideoOff size={15} />}
              </button>
            </>
          )}
          {activeTab !== 'youtube' && (
            <button
              onClick={() => setVideoFitCover(prev => !prev)}
              className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-full text-[10px] font-black text-gray-200 transition-all"
              title="Toggle Fit / Fill Screen"
            >
              {videoFitCover ? 'Fit' : 'Fill'}
            </button>
          )}
          <button
            onClick={() => setIsTranslucentChatOpen(!isTranslucentChatOpen)}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-rose-300 flex items-center justify-center"
            title="Toggle Movie Chat"
          >
            <MessageSquare size={15} />
          </button>
          <button
            onClick={handleFullscreenCinema}
            className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full font-black text-xs transition-all flex items-center gap-1 shadow-md"
          >
            <X size={14} /> Exit
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={`mx-auto w-full space-y-4 pb-20 px-1 md:px-6 ${isTheaterMode ? 'max-w-none' : 'max-w-7xl'}`}>

      {/* Global CSS for PIP Camera Video Tags & Floating Reaction Animations */}
      <style>{`
        #watch-remote-video div, #watch-remote-video video, #watch-local-video div, #watch-local-video video,
        #watch-remote-video-fs div, #watch-remote-video-fs video, #watch-local-video-fs div, #watch-local-video-fs video {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          border-radius: 1.5rem !important;
        }

        body.cinema-fullscreen-active nav,
        body.cinema-fullscreen-active aside,
        body.cinema-fullscreen-active .bottom-nav,
        body.cinema-fullscreen-active header,
        body.cinema-fullscreen-active footer,
        body.cinema-fullscreen-active [class*="bottom-nav"],
        body.cinema-fullscreen-active [class*="BottomNav"] {
          display: none !important;
        }

        .floating-emoji-item {
          animation: floatUpEmoji 3s ease-out forwards;
        }

        @keyframes floatUpEmoji {
          0% {
            opacity: 1;
            transform: translateY(0) scale(0.8);
          }
          50% {
            opacity: 1;
            transform: translateY(-120px) scale(1.4);
          }
          100% {
            opacity: 0;
            transform: translateY(-240px) scale(1);
          }
        }
      `}</style>

      {/* 1. TOP PURPLE/PINK VOICE & CAMERA CHAT BANNER */}
      <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-500 rounded-[2rem] p-4 text-white shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0 shadow-inner">
            <Radio size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs md:text-sm font-black uppercase tracking-wider text-white">MOVIE VOICE & CAMERA CHAT</h4>
              <span className="px-2 py-0.5 bg-white/20 backdrop-blur-md rounded-full text-[9px] font-black uppercase border border-white/30 text-rose-100">
                ANTI-ECHO ✓
              </span>
              {isPartnerSpeaking && (
                <span className="px-2 py-0.5 bg-emerald-400/90 rounded-full text-[9px] font-black uppercase text-emerald-950 animate-pulse">
                  🎙️ Partner speaking
                </span>
              )}
            </div>
            <p className="text-[10px] md:text-[11px] font-medium text-pink-100 mt-0.5">Connect mic & camera to talk live during movie</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowEchoSettings(!showEchoSettings)}
            className="px-3 py-2 bg-white/15 hover:bg-white/25 rounded-2xl font-bold text-xs border border-white/30 backdrop-blur-md text-white transition-all flex items-center gap-1.5"
          >
            <ShieldCheck size={14} className="text-emerald-300" /> Echo Shield: Auto
          </button>
          <button
            onClick={toggleVoiceChatWatch}
            className="px-4 py-2 bg-white text-rose-600 hover:bg-rose-50 rounded-2xl font-black text-xs shadow-md transition-all flex items-center gap-1.5 active:scale-95"
          >
            <Mic size={14} /> {isVoiceConnected ? 'Disconnect' : 'Connect Voice & Video'}
          </button>
        </div>
      </div>

      {/* 2. SCROLLABLE TAB PILLS */}
      <div className="flex bg-white/80 backdrop-blur-xl p-1 rounded-2xl border border-gray-200 shadow-sm overflow-x-auto gap-1">
        <button
          onClick={() => setActiveTab('youtube')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${activeTab === 'youtube' ? 'bg-rose-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          🍿 YouTube
        </button>
        <button
          onClick={() => setActiveTab('screen_share')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${activeTab === 'screen_share' ? 'bg-rose-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          📽️ Cinema
        </button>
        <button
          onClick={() => setActiveTab('reels')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${activeTab === 'reels' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          📱 Reels
        </button>
        <button
          onClick={() => setActiveTab('direct')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${activeTab === 'direct' ? 'bg-rose-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          🎥 Direct
        </button>
        <button
          onClick={() => setActiveTab('ott_guide')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${activeTab === 'ott_guide' ? 'bg-rose-500 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}
        >
          🎬 OTT Guide
        </button>
      </div>

      {/* 3. PROMINENT VIDEO PLAYER & SEARCH */}
      <div className="space-y-3">
        {/* URL INPUT FOR YOUTUBE AND DIRECT MOVIE TABS */}
        {activeTab !== 'ott_guide' && activeTab !== 'screen_share' && activeTab !== 'reels' && (
          <form onSubmit={handleLoadVideo} className={`${glassStyle} p-2.5 flex gap-2`}>
            <div className="flex-1 flex items-center gap-2 bg-gray-50 rounded-2xl px-3 py-2 border border-gray-100">
              <LinkIcon size={16} className="text-rose-400 shrink-0" />
              <input
                type="text"
                placeholder="Paste YouTube or direct .mp4 video link..."
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none text-xs text-gray-800 font-bold"
              />
            </div>
            {activeTab === 'youtube' && inputUrl.trim() && (
              <button
                type="button"
                onClick={() => {
                  const raw = inputUrl.trim();
                  if (!/(youtube\.com|youtu\.be)/i.test(raw) && raw.length !== 11) {
                    return toast.error('Paste a valid YouTube link to queue');
                  }
                  const ytId = getYouTubeVideoId(raw);
                  setYtQueue((q) => [...q, { id: ytId, label: `Queued #${q.length + 1}` }]);
                  setInputUrl('');
                  toast.success('Added to Movie Night Queue!');
                }}
                className="bg-rose-50 hover:bg-rose-100 text-rose-600 px-3 py-2 rounded-2xl font-black text-xs transition-all shrink-0"
              >
                + Queue
              </button>
            )}
            <button
              type="submit"
              className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-2xl font-black text-xs shadow-md transition-all flex items-center gap-1.5 shrink-0"
            >
              <Search size={14} /> Load
            </button>
          </form>
        )}

        {/* TAB 1: YOUTUBE PLAYER */}
        {activeTab === 'youtube' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {PRESET_VIDEOS.map((preset, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectPreset(preset)}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/60 rounded-full font-bold text-xs whitespace-nowrap shrink-0 transition-all shadow-sm"
                  >
                    {preset.name}
                  </button>
                ))}
                {ytQueue.map((item, idx) => (
                  <button
                    key={`q-${idx}-${item.id}`}
                    onClick={() => handleSelectPreset({ id: item.id, name: item.label })}
                    className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-200/60 rounded-full font-bold text-xs whitespace-nowrap shrink-0 transition-all shadow-sm"
                  >
                    🎬 {item.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setIsTheaterMode(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold text-xs transition-all border ${isTheaterMode ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                  title="Toggle Theater Mode"
                >
                  🎭
                </button>
                <button
                  onClick={handleFullscreenCinema}
                  className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-black text-xs transition-all flex items-center gap-1 shadow-sm"
                  title="Watch Together Fullscreen (with Camera & Chat)"
                >
                  <Maximize2 size={13} />
                  <span className="hidden sm:inline">Fullscreen</span>
                </button>
              </div>
            </div>

            {/* Video Player Container */}
            <div
              ref={youtubeContainerRef}
              onMouseMove={isCinemaFullscreen ? resetFsControlsTimer : undefined}
              onTouchStart={isCinemaFullscreen ? resetFsControlsTimer : undefined}
              className={
                isCinemaFullscreen
                  ? 'fixed inset-0 z-[9999999] w-screen h-screen bg-black overflow-hidden'
                  : `relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-gray-800 transition-all ${isTheaterMode ? 'h-[75vh] md:h-[85vh]' : 'h-[45vh] min-h-[250px] md:h-[60vh]'}`
              }
              style={getFullscreenContainerStyle()}
            >
              {renderFullscreenTopBar()}
              <iframe
                ref={iframeRef}
                onLoad={() => {
                  try {
                    iframeRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*');
                  } catch (e) {}
                }}
                src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=0&enablejsapi=1&rel=0&playsinline=1`}
                title="Watch Together Video Player"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="w-full h-full border-none rounded-3xl"
              />
              {renderPipCameraOverlay()}
              {renderTranslucentChatOverlay()}
              {renderReactionFab()}

              {/* Floating Emojis Animation Container */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
                {floatingReactions.map((item) => (
                  <div
                    key={item.id}
                    style={{ left: `${item.leftPos || 50}%` }}
                    className="absolute bottom-10 text-4xl floating-emoji-item drop-shadow-lg"
                  >
                    {item.emoji}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2 & REELS: VIRTUAL CINEMA & LIVE REELS SCREEN SHARE PLAYER */}
        {(activeTab === 'screen_share' || activeTab === 'reels') && (
          <div className="bg-slate-950 p-4 space-y-4 text-center rounded-3xl text-white border border-slate-800 shadow-2xl">
            <div className="flex flex-wrap justify-between items-center gap-2 px-1">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${isSharingScreen || isReceivingStream ? 'bg-green-500 animate-ping' : 'bg-gray-400'}`} />
                <h4 className="text-xs md:text-sm font-black text-white">
                  {isSharingScreen
                    ? activeTab === 'reels' ? 'Live Reels Screen Sharing! 📱✨' : 'Virtual Cinema Stream Active! 📽️'
                    : isReceivingStream
                    ? `${streamerName || 'Partner'}'s Live Screen! 🍿`
                    : activeTab === 'reels' ? 'Live Instagram Reels Together 📱' : 'Virtual Cinema Mode'}
                </h4>
              </div>

              <div className="flex items-center gap-1.5">
                {(isSharingScreen || isReceivingStream) && (
                  <>
                    {isReceivingStream && (
                      <button
                        onClick={toggleMuteCinema}
                        className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-1"
                        title={isMuted ? "Unmute Stream" : "Mute Stream"}
                      >
                        {isMuted ? <VolumeX size={14} className="text-rose-400" /> : <Volume2 size={14} className="text-emerald-400" />}
                      </button>
                    )}

                    <button
                      onClick={() => setIsTranslucentChatOpen(!isTranslucentChatOpen)}
                      className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-xs transition-all flex items-center gap-1"
                      title="Toggle In-Movie Chat Overlay"
                    >
                      <MessageSquare size={14} className={isTranslucentChatOpen ? "text-rose-400" : "text-gray-300"} />
                    </button>

                    <button
                      onClick={handleFullscreenCinema}
                      className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-xl font-black text-xs transition-all flex items-center gap-1"
                    >
                      {isCinemaFullscreen ? <X size={14} /> : <Maximize2 size={14} />}
                      <span>{isCinemaFullscreen ? 'Exit' : 'Fullscreen'}</span>
                    </button>
                  </>
                )}

                {isSharingScreen ? (
                  <button
                    onClick={stopScreenShareCinema}
                    className="px-4 py-2 bg-rose-600 text-white rounded-xl font-black text-xs shadow-lg hover:bg-rose-700 transition-all flex items-center gap-1.5"
                  >
                    <StopCircle size={14} /> End Stream
                  </button>
                ) : !isReceivingStream && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeTab === 'screen_share' && (
                      <>
                        <input
                          ref={localFileInputRef}
                          type="file"
                          accept="video/*"
                          onChange={startLocalMovieStream}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => localFileInputRef.current?.click()}
                          className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black text-xs shadow-lg transition-all flex items-center gap-1.5"
                        >
                          🎬 Stream Local Video
                        </button>
                      </>
                    )}
                    <button
                      onClick={startScreenShareCinema}
                      className={`px-4 py-2 text-white rounded-xl font-black text-xs shadow-lg transition-all flex items-center gap-1.5 ${
                        activeTab === 'reels'
                          ? 'bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90'
                          : 'bg-rose-500 hover:bg-rose-600'
                      }`}
                    >
                      <Video size={14} /> {activeTab === 'reels' ? 'Share Reels Screen 📱' : 'Start Screen Share 🍿'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {activeTab === 'reels' && !isSharingScreen && !isReceivingStream && (
              <div className="bg-gradient-to-r from-pink-500/10 to-purple-600/10 border border-pink-500/25 rounded-2xl p-3 text-left text-xs text-gray-200 space-y-1">
                <p className="font-black text-pink-300">📱 How to Scroll Instagram Reels Together:</p>
                <p>1. Tap <strong>Share Reels Screen 📱</strong> and allow Android screen capture.</p>
                <p>2. Open <strong>Instagram</strong> on your phone and keep scrolling Reels normally.</p>
                <p>3. Your partner sees your live Reels screen & audio right here in real time!</p>
              </div>
            )}

            {/* Problem 2 Fix: Screen Share Clean Stream Tip Banner */}
            {isSharingScreen && (
              <p className="text-[11px] text-amber-300 font-bold text-center mt-1 bg-amber-500/10 border border-amber-400/30 rounded-xl p-2 animate-in fade-in">
                💡 <strong>Pro Tip:</strong> Fullscreen your YouTube/Movie player first, then share that tab for a clean 1080p stream! 🍿
              </p>
            )}

            {/* Screen Video Container */}
            <div
              ref={cinemaContainerRef}
              onMouseMove={isCinemaFullscreen ? resetFsControlsTimer : undefined}
              onTouchStart={isCinemaFullscreen ? resetFsControlsTimer : undefined}
              className={
                isCinemaFullscreen
                  ? 'fixed inset-0 z-[9999999] w-screen h-screen bg-black overflow-hidden'
                  : 'relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-gray-800 transition-all h-[45vh] min-h-[260px] md:h-[60vh]'
              }
              style={getFullscreenContainerStyle()}
            >
              {renderFullscreenTopBar()}
              <div
                id="watch-android-screen-player"
                className={hasAndroidRemoteScreen ? 'w-full h-full bg-black' : 'hidden'}
              />
              <video
                ref={setScreenVideoRef}
                autoPlay
                playsInline
                webkit-playsinline="true"
                x5-playsinline="true"
                controls={!isCinemaFullscreen && (isSharingScreen || isReceivingStream)}
                muted={isSharingScreen}
                className={hasAndroidRemoteScreen ? 'hidden' : `w-full h-full bg-black ${videoFitCover ? 'object-cover' : 'object-contain'}`}
                style={{ backgroundColor: '#000000' }}
              />

              {/* Autoplay Blocked Tap-to-Play Overlay */}
              {autoplayBlocked && (
                <button
                  onClick={() => {
                    const vid = screenVideoRef.current;
                    if (vid) {
                      vid.play().then(() => setAutoplayBlocked(false)).catch(() => {});
                    }
                  }}
                  className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 text-white p-4 space-y-3 cursor-pointer"
                >
                  <div className="w-16 h-16 bg-rose-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                    <Play size={32} className="ml-1 fill-white" />
                  </div>
                  <p className="text-sm font-black">Tap to Resume Movie Playback 🍿</p>
                </button>
              )}

              {renderPipCameraOverlay()}
              {renderTranslucentChatOverlay()}
              {renderReactionFab()}

              {/* Floating Emojis Animation Container */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
                {floatingReactions.map((item) => (
                  <div
                    key={item.id}
                    style={{ left: `${item.leftPos || 50}%` }}
                    className="absolute bottom-10 text-4xl floating-emoji-item drop-shadow-lg"
                  >
                    {item.emoji}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DIRECT MP4 / VIDEO PLAYER */}
        {activeTab === 'direct' && (
          <div className="space-y-3">
            {directMovieUrl && (
              <div className="flex items-center justify-end gap-1.5">
                <button
                  onClick={() => setIsTheaterMode(prev => !prev)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold text-xs transition-all border ${isTheaterMode ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                  title="Toggle Theater Mode"
                >
                  🎭 Theater
                </button>
                <button
                  onClick={handleFullscreenCinema}
                  className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl font-black text-xs transition-all flex items-center gap-1 shadow-sm"
                >
                  <Maximize2 size={13} /> Fullscreen
                </button>
              </div>
            )}
            <div
              ref={directContainerRef}
              onMouseMove={isCinemaFullscreen ? resetFsControlsTimer : undefined}
              onTouchStart={isCinemaFullscreen ? resetFsControlsTimer : undefined}
              className={
                isCinemaFullscreen
                  ? 'fixed inset-0 z-[9999999] w-screen h-screen bg-black overflow-hidden'
                  : `relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-gray-800 transition-all ${isTheaterMode ? 'h-[75vh] md:h-[85vh]' : 'h-[45vh] min-h-[250px] md:h-[60vh]'}`
              }
              style={getFullscreenContainerStyle()}
            >
              {renderFullscreenTopBar()}
              {directMovieUrl ? (
                <video
                  ref={videoRef}
                  src={directMovieUrl}
                  controls
                  playsInline
                  webkit-playsinline="true"
                  onPlay={() => {
                    if (!isRemoteSyncRef.current && socket) {
                      socket.emit("play_video", { roomId, type: 'direct', currentTime: videoRef.current?.currentTime || 0 });
                    }
                  }}
                  onPause={() => {
                    if (!isRemoteSyncRef.current && socket) {
                      socket.emit("pause_video", { roomId, type: 'direct', currentTime: videoRef.current?.currentTime || 0 });
                    }
                  }}
                  onSeeked={() => {
                    if (!isRemoteSyncRef.current && socket) {
                      socket.emit("seek_video", { roomId, type: 'direct', currentTime: videoRef.current?.currentTime || 0 });
                    }
                  }}
                  className={`w-full h-full bg-black ${videoFitCover ? 'object-cover' : 'object-contain'}`}
                  style={{ backgroundColor: '#000000' }}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 p-6 text-center space-y-3">
                  <Film size={48} className="text-rose-400 opacity-60" />
                  <p className="text-xs font-bold text-gray-300">Paste any direct MP4 / video link above to play together!</p>
                </div>
              )}

              {/* Autoplay Blocked Tap-to-Play Overlay */}
              {autoplayBlocked && (
                <button
                  onClick={() => {
                    const vid = videoRef.current;
                    if (vid) {
                      vid.play().then(() => setAutoplayBlocked(false)).catch(() => {});
                    }
                  }}
                  className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 text-white p-4 space-y-3 cursor-pointer"
                >
                  <div className="w-16 h-16 bg-rose-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                    <Play size={32} className="ml-1 fill-white" />
                  </div>
                  <p className="text-sm font-black">Tap to Resume Movie Playback 🍿</p>
                </button>
              )}

              {renderPipCameraOverlay()}
              {renderTranslucentChatOverlay()}
              {renderReactionFab()}

              {/* Floating Emojis Animation Container */}
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-40">
                {floatingReactions.map((item) => (
                  <div
                    key={item.id}
                    style={{ left: `${item.leftPos || 50}%` }}
                    className="absolute bottom-10 text-4xl floating-emoji-item drop-shadow-lg"
                  >
                    {item.emoji}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: OTT GUIDE (TELEPARTY & NETFLIX) */}
        {activeTab === 'ott_guide' && (
          <div className={`${glassStyle} p-6 space-y-4 text-gray-800`}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-lg font-black text-xl">
                🎬
              </div>
              <div>
                <h4 className="text-lg font-black italic tracking-tight">Netflix, Prime Video & Disney Hotstar Teleparty</h4>
                <p className="text-xs text-gray-400 font-bold">Watch official OTT subscription content together in 4K HDR!</p>
              </div>
            </div>

            <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-100 space-y-2 text-xs font-bold text-gray-700">
              <p className="text-rose-600 font-black">💡 How to Watch Netflix Together:</p>
              <ol className="list-decimal list-inside space-y-1 text-gray-600 font-medium">
                <li>Install the <strong>Teleparty (Netflix Party)</strong> Chrome Extension on Laptop/PC.</li>
                <li>Open Netflix or Prime Video and play your favorite show.</li>
                <li>Click the Teleparty icon to generate a party link and send it to your partner!</li>
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER CAMERA & MIC CONTROL BAR */}
      <div className="bg-white/80 backdrop-blur-xl p-4 rounded-[2.5rem] border border-rose-100 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={toggleMicMuteWatch}
            className={`px-4 py-2.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 active:scale-95 ${
              isVoiceMicMuted ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
            }`}
          >
            {isVoiceMicMuted ? <MicOff size={16} /> : <Mic size={16} />}
            <span>{isVoiceMicMuted ? 'Mic Muted' : 'Mic On'}</span>
          </button>

          <button
            onClick={toggleCameraWatch}
            className={`px-4 py-2.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 active:scale-95 ${
              isCameraOn ? 'bg-purple-600 text-white shadow-md' : 'bg-purple-50 text-purple-600 border border-purple-200'
            }`}
          >
            {isCameraOn ? <Video size={16} /> : <VideoOff size={16} />}
            <span>{isCameraOn ? 'Camera On' : 'Camera Off'}</span>
          </button>

          <button
            onClick={() => setIsAudioDucking(!isAudioDucking)}
            className={`px-4 py-2.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 active:scale-95 ${
              isAudioDucking ? 'bg-amber-50 text-amber-600 border border-amber-200' : 'bg-gray-100 text-gray-500 border border-gray-200'
            }`}
            title="Auto-lower movie volume when partner speaks"
          >
            <Volume2 size={16} />
            <span>{isAudioDucking ? 'Ducking On' : 'Ducking Off'}</span>
          </button>

          {isVoiceConnected && voiceMode === 'push_to_talk' && (
            <button
              onMouseDown={() => {
                setIsPttPressed(true);
                if (localAudioTrackRef.current && !isVoiceMicMutedRef.current) {
                  localAudioTrackRef.current.setEnabled(true);
                }
              }}
              onMouseUp={() => {
                setIsPttPressed(false);
                localAudioTrackRef.current?.setEnabled(false);
              }}
              onMouseLeave={() => {
                if (isPttPressedRef.current) {
                  setIsPttPressed(false);
                  localAudioTrackRef.current?.setEnabled(false);
                }
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                setIsPttPressed(true);
                if (localAudioTrackRef.current && !isVoiceMicMutedRef.current) {
                  localAudioTrackRef.current.setEnabled(true);
                }
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                setIsPttPressed(false);
                localAudioTrackRef.current?.setEnabled(false);
              }}
              onTouchCancel={() => {
                setIsPttPressed(false);
                localAudioTrackRef.current?.setEnabled(false);
              }}
              className={`px-4 py-2.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 select-none touch-none ${
                isPttPressed
                  ? 'bg-emerald-500 text-white shadow-lg scale-95'
                  : 'bg-amber-500 text-white shadow-md animate-pulse'
              }`}
            >
              <Mic size={16} />
              <span>{isPttPressed ? 'Speaking... 🎙️' : 'Hold to Speak'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleTogglePiP}
            className={`px-4 py-2.5 rounded-2xl font-black text-xs transition-all flex items-center gap-1.5 active:scale-95 ${
              isPiPActive ? 'bg-rose-500 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
            title="Pop-out Floating Mini Video Window"
          >
            <Maximize2 size={14} /> {isPiPActive ? 'Exit Mini Window' : 'Pop-out Mini Window'}
          </button>

          <button
            onClick={toggleVoiceChatWatch}
            className={`px-5 py-2.5 rounded-2xl font-black text-xs transition-all shadow-lg flex items-center gap-2 active:scale-95 ${
              isVoiceConnected ? 'bg-red-600 text-white' : 'bg-gradient-to-r from-rose-500 to-pink-500 text-white'
            }`}
          >
            <PhoneOff size={16} /> {isVoiceConnected ? 'Disconnect' : 'Connect'}
          </button>
        </div>
      </div>

      {/* EXPANDABLE ANTI-ECHO & VOICE GATE SETTINGS DRAWER */}
      {isVoiceConnected && showEchoSettings && (
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-3xl text-white space-y-3 animate-in fade-in zoom-in-95 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h5 className="text-xs font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
              <ShieldCheck size={14} /> Anti-Echo Shield & Mic Mode
            </h5>
            <button
              onClick={() => setShowEchoSettings(false)}
              className="text-[10px] bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-full font-bold"
            >
              Done ✖
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              onClick={() => setVoiceMode('auto_gate')}
              className={`p-2.5 rounded-2xl text-left border transition-all ${
                voiceMode === 'auto_gate' ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-white/5 border-white/10 text-gray-300'
              }`}
            >
              <div className="font-black text-xs text-emerald-300">Smart Voice Gate 🛡️</div>
              <div className="text-[10px] text-gray-400">Auto-mutes background noise</div>
            </button>

            <button
              onClick={() => setVoiceMode('push_to_talk')}
              className={`p-2.5 rounded-2xl text-left border transition-all ${
                voiceMode === 'push_to_talk' ? 'bg-amber-500/20 border-amber-400 text-white' : 'bg-white/5 border-white/10 text-gray-300'
              }`}
            >
              <div className="font-black text-xs text-amber-300">Push-to-Talk (PTT) 🎙️</div>
              <div className="text-[10px] text-gray-400">Hold button to speak</div>
            </button>

            <button
              onClick={() => setVoiceMode('always_on')}
              className={`p-2.5 rounded-2xl text-left border transition-all ${
                voiceMode === 'always_on' ? 'bg-rose-500/20 border-rose-400 text-white' : 'bg-white/5 border-white/10 text-gray-300'
              }`}
            >
              <div className="font-black text-xs text-rose-300">Always On Mic 🔊</div>
              <div className="text-[10px] text-gray-400">Continuous open mic</div>
            </button>
          </div>

          {/* Visual Level Bar */}
          <div className="space-y-1 pt-1">
            <div className="flex items-center justify-between text-[10px] text-gray-300 font-bold">
              <span>Mic Audio Level:</span>
              <span className={micLevel > gateThreshold ? "text-emerald-400 font-black" : "text-gray-400"}>
                {micLevel > gateThreshold ? "VOICE TRANSMITTING 🎙️" : "Gate Closed (Silent)"}
              </span>
            </div>
            <div className="relative w-full h-2.5 bg-gray-800 rounded-full overflow-hidden border border-white/10">
              <div
                style={{ width: `${micLevel}%` }}
                className={`h-full transition-all duration-75 ${micLevel > gateThreshold ? 'bg-emerald-400' : 'bg-rose-500/80'}`}
              />
              <div
                style={{ left: `${gateThreshold}%` }}
                className="absolute top-0 bottom-0 w-1 bg-yellow-300 z-10"
              />
            </div>
            {voiceMode === 'auto_gate' && (
              <div className="flex items-center gap-3 pt-2">
                <span className="text-[10px] text-gray-400 font-bold shrink-0">Gate Sensitivity ({gateThreshold}%):</span>
                <input
                  type="range"
                  min="2"
                  max="60"
                  value={gateThreshold}
                  onChange={(e) => setGateThreshold(Number(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer h-1.5"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOBILE CINEMA GUIDE MODAL */}
      {showMobileCinemaModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 rounded-3xl p-6 max-w-md w-full text-white text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 bg-rose-500/20 text-rose-400 rounded-full flex items-center justify-center mx-auto">
              <Smartphone size={32} />
            </div>
            <h3 className="text-xl font-black">Mobile Cinema Guide 🍿</h3>
            <p className="text-xs text-gray-300 font-medium leading-relaxed">
              Android phones restrict screen tab capture. Here is how you can watch movies together on mobile:
            </p>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  setShowMobileCinemaModal(false);
                  setActiveTab('youtube');
                }}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl font-black text-xs text-white shadow-lg flex items-center justify-center gap-2 hover:scale-[1.02] transition-all"
              >
                <PlaySquare size={18} /> Play YouTube Together 🍿
              </button>

              <button
                onClick={() => {
                  setShowMobileCinemaModal(false);
                  setActiveTab('direct');
                }}
                className="w-full py-3.5 px-4 bg-white/10 hover:bg-white/20 rounded-2xl font-black text-xs text-white border border-white/20 flex items-center justify-center gap-2 transition-all"
              >
                <Film size={18} /> Direct Movie URL / MP4 🎥
              </button>
              <p className="text-[11px] text-gray-400 italic leading-relaxed pt-1">
                💡 <strong>Desktop Stream Tip:</strong> If your partner shares a screen or streams a local movie from a Laptop/Desktop, your phone will automatically receive & play the live movie stream right here!
              </p>
            </div>

            <button
              onClick={() => setShowMobileCinemaModal(false)}
              className="w-full py-2.5 bg-gray-800 hover:bg-gray-700 rounded-xl font-bold text-xs text-gray-300 mt-2"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

export default WatchTogether;