package com.loveverse.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;

import io.agora.rtc2.ChannelMediaOptions;
import io.agora.rtc2.Constants;
import io.agora.rtc2.IRtcEngineEventHandler;
import io.agora.rtc2.RtcEngine;
import io.agora.rtc2.RtcEngineConfig;
import io.agora.rtc2.ScreenCaptureParameters;

public class ScreenShareService extends Service {
    private static final String TAG = "LoveVerseScreenShare";
    private static final String CHANNEL_ID = "love_verse_screen_share";
    private static final int NOTIFICATION_ID = 4201;
    public static final String ACTION_SCREEN_SHARE_STATE = "com.loveverse.app.SCREEN_SHARE_STATE";

    private RtcEngine mRtcEngine;

    private void emitState(boolean granted, String phase, int errorCode) {
        Intent stateIntent = new Intent(ACTION_SCREEN_SHARE_STATE);
        stateIntent.setPackage(getPackageName());
        stateIntent.putExtra("granted", granted);
        stateIntent.putExtra("phase", phase);
        stateIntent.putExtra("errorCode", errorCode);
        sendBroadcast(stateIntent);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Love-Verse Screen Share",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Active screen sharing session with your partner");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        Notification notification = builder
            .setContentTitle("Love-Verse Live Screen")
            .setContentText("Sharing your screen with your partner")
            .setSmallIcon(android.R.drawable.ic_menu_share)
            .setOngoing(true)
            .build();

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } catch (SecurityException | IllegalStateException e) {
            Log.e(TAG, "Unable to start mediaProjection foreground service", e);
            emitState(false, "error", -1);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (intent != null) {
            String appId = intent.getStringExtra("appId");
            String channelName = intent.getStringExtra("channelName");
            String token = intent.getStringExtra("token");
            int uid = intent.getIntExtra("uid", 2000001);

            if (appId != null && !appId.isEmpty() && channelName != null && !channelName.isEmpty()) {
                startAgoraScreenStream(appId, channelName, token, uid);
            }
        }

        return START_NOT_STICKY;
    }

    private void startAgoraScreenStream(String appId, String channelName, String token, int uid) {
        try {
            stopAgoraEngine();

            RtcEngineConfig config = new RtcEngineConfig();
            config.mContext = getApplicationContext();
            config.mAppId = appId;
            config.mEventHandler = new IRtcEngineEventHandler() {
                @Override
                public void onJoinChannelSuccess(String channel, int joinedUid, int elapsed) {
                    Log.i(TAG, "Screen share joined channel: " + channel + " uid=" + joinedUid);
                    emitState(true, "live", 0);
                }

                @Override
                public void onError(int err) {
                    Log.e(TAG, "Agora screen share error: " + err);
                    emitState(false, "error", err);
                }
            };

            mRtcEngine = RtcEngine.create(config);
            mRtcEngine.setChannelProfile(Constants.CHANNEL_PROFILE_COMMUNICATION);
            mRtcEngine.enableVideo();

            ScreenCaptureParameters scp = new ScreenCaptureParameters();
            scp.captureAudio = true;
            scp.captureVideo = true;
            scp.videoCaptureParameters.width = 720;
            scp.videoCaptureParameters.height = 1280;
            scp.videoCaptureParameters.framerate = 24;
            scp.videoCaptureParameters.bitrate = 1500;
            mRtcEngine.startScreenCapture(scp);

            ChannelMediaOptions options = new ChannelMediaOptions();
            options.publishCameraTrack = false;
            options.publishMicrophoneTrack = false;
            options.publishScreenCaptureVideo = true;
            options.publishScreenCaptureAudio = true;
            options.autoSubscribeAudio = false;
            options.autoSubscribeVideo = false;

            String safeToken = (token != null && !token.isEmpty()) ? token : null;
            mRtcEngine.joinChannel(safeToken, channelName, uid, options);
        } catch (Throwable t) {
            Log.e(TAG, "Failed to start Agora screen capture", t);
            emitState(false, "error", -2);
        }
    }

    private void stopAgoraEngine() {
        if (mRtcEngine != null) {
            try {
                mRtcEngine.stopScreenCapture();
                mRtcEngine.leaveChannel();
            } catch (Exception ignored) {}
            RtcEngine.destroy();
            mRtcEngine = null;
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        stopAgoraEngine();
        stopForeground(true);
        super.onDestroy();
    }
}
