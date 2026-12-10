package com.loveverse.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

public class MainActivity extends BridgeActivity {
    private static final int PERMISSION_REQUEST_CODE = 1234;
    private static final int RC_GOOGLE_SIGN_IN = 9001;
    private static final int RC_SCREEN_CAPTURE = 9002;
    private GoogleSignInClient googleSignInClient;
    private String pendingScreenAppId;
    private String pendingScreenChannel;
    private String pendingScreenToken;
    private int pendingScreenUid = 2000001;
    private android.content.BroadcastReceiver screenShareStateReceiver;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Create High-Priority Notification Channel for Firebase Cloud Messaging
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            android.app.NotificationChannel channel = new android.app.NotificationChannel(
                "love_verse_channel",
                "Love-Verse Messages & Calls",
                android.app.NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Instant notifications for partner messages and calls");
            channel.enableLights(true);
            channel.enableVibration(true);
            channel.setShowBadge(true);
            channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            android.app.NotificationManager manager = getSystemService(android.app.NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }

        // Request Android OS runtime permissions at app launch
        requestAndroidPermissions();

        WebView webView = this.bridge != null ? this.bridge.getWebView() : null;
        if (webView != null) {
            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);

            webView.addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public void syncWidget(String userId, String partnerName, String photoUrl, String daysTogether, String mood) {
                    syncWidgetWithBattery(userId, partnerName, photoUrl, daysTogether, mood, -1);
                }

                @android.webkit.JavascriptInterface
                public void syncWidgetWithBattery(String userId, String partnerName, String photoUrl, String daysTogether, String mood, int batteryLevel) {
                    runOnUiThread(() -> {
                        if (!isTrustedBridgeCaller()) return;
                        android.content.SharedPreferences prefs = getSharedPreferences("LoveVerseWidgetPrefs", MODE_PRIVATE);
                        prefs.edit().putString("user_id", userId).apply();
                        LoveVerseWidgetProvider.saveAndRefreshWidget(MainActivity.this, partnerName, photoUrl, daysTogether, mood, "Just now", batteryLevel);
                    });
                }

                @android.webkit.JavascriptInterface
                public int getBatteryLevel() {
                    try {
                        java.util.concurrent.FutureTask<Boolean> trustCheck =
                            new java.util.concurrent.FutureTask<>(MainActivity.this::isTrustedBridgeCaller);
                        runOnUiThread(trustCheck);
                        if (!Boolean.TRUE.equals(trustCheck.get(500, java.util.concurrent.TimeUnit.MILLISECONDS))) {
                            return -1;
                        }
                        android.os.BatteryManager bm = (android.os.BatteryManager) getSystemService(BATTERY_SERVICE);
                        if (bm != null) {
                            return bm.getIntProperty(android.os.BatteryManager.BATTERY_PROPERTY_CAPACITY);
                        }
                    } catch (Exception ignored) {}
                    return -1;
                }
            }, "LoveVerseWidget");

            GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(getString(R.string.server_client_id))
                .requestEmail()
                .build();
            googleSignInClient = GoogleSignIn.getClient(this, gso);

            webView.addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public void signIn() {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            if (!isTrustedBridgeCaller()) return;
                            if (googleSignInClient != null) {
                                googleSignInClient.signOut().addOnCompleteListener(task -> {
                                    startActivityForResult(googleSignInClient.getSignInIntent(), RC_GOOGLE_SIGN_IN);
                                });
                            }
                        }
                    });
                }
            }, "LoveVerseGoogleAuth");

            webView.addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public void start(String appId, String channelName, String token, int uid) {
                    runOnUiThread(() -> {
                        if (!isTrustedBridgeCaller()) return;
                        pendingScreenAppId = appId;
                        pendingScreenChannel = channelName;
                        pendingScreenToken = token;
                        pendingScreenUid = uid;
                        try {
                            android.media.projection.MediaProjectionManager mpm =
                                (android.media.projection.MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
                            if (mpm != null) {
                                startActivityForResult(mpm.createScreenCaptureIntent(), RC_SCREEN_CAPTURE);
                                return;
                            }
                        } catch (Exception ignored) {}

                        WebView wv = bridge != null ? bridge.getWebView() : null;
                        if (wv != null) {
                            wv.post(() -> wv.evaluateJavascript(
                                "window.dispatchEvent(new CustomEvent('love_verse_android_screen_ready', { detail: { granted: false, isNativeAgora: true } }));",
                                null
                            ));
                        }
                    });
                }

                @android.webkit.JavascriptInterface
                public void stop() {
                    runOnUiThread(() -> {
                        if (!isTrustedBridgeCaller()) return;
                        stopService(new Intent(MainActivity.this, ScreenShareService.class));
                    });
                }
            }, "LoveVerseScreenShare");

            webView.setWebChromeClient(new com.getcapacitor.BridgeWebChromeClient(this.bridge) {
                @Override
                public void onPermissionRequest(final PermissionRequest request) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            android.net.Uri origin = request.getOrigin();
                            String host = origin != null ? origin.getHost() : null;
                            if ("love-verse-frontend.vercel.app".equals(host) || "localhost".equals(host)) {
                                request.grant(request.getResources());
                            } else {
                                request.deny();
                            }
                        }
                    });
                }
            });
        }

        screenShareStateReceiver = new android.content.BroadcastReceiver() {
            @Override
            public void onReceive(android.content.Context context, Intent intent) {
                if (intent == null) return;
                boolean granted = intent.getBooleanExtra("granted", false);
                String phase = intent.getStringExtra("phase");
                int errorCode = intent.getIntExtra("errorCode", 0);
                WebView wv = bridge != null ? bridge.getWebView() : null;
                if (wv != null) {
                    String safePhase = org.json.JSONObject.quote(phase != null ? phase : (granted ? "live" : "error"));
                    wv.post(() -> wv.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('love_verse_android_screen_ready', { detail: { granted: " + granted + ", isNativeAgora: true, phase: " + safePhase + ", errorCode: " + errorCode + " } }));",
                        null
                    ));
                }
            }
        };
        ContextCompat.registerReceiver(
            this,
            screenShareStateReceiver,
            new android.content.IntentFilter(ScreenShareService.ACTION_SCREEN_SHARE_STATE),
            ContextCompat.RECEIVER_NOT_EXPORTED
        );

        handleCallIntent(getIntent());
    }

    @Override
    public void onDestroy() {
        if (screenShareStateReceiver != null) {
            try { unregisterReceiver(screenShareStateReceiver); } catch (Exception ignored) {}
            screenShareStateReceiver = null;
        }
        super.onDestroy();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleCallIntent(intent);
    }

    private boolean isTrustedBridgeCaller() {
        WebView wv = this.bridge != null ? this.bridge.getWebView() : null;
        if (wv == null) return false;
        String url = wv.getUrl();
        if (url == null) return false;
        android.net.Uri uri = android.net.Uri.parse(url);
        String host = uri.getHost();
        return "love-verse-frontend.vercel.app".equals(host) || "localhost".equals(host);
    }

    private void handleCallIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra("action");
        if ("answer_call".equals(action)) {
            final String callType = intent.getStringExtra("callType") != null ? intent.getStringExtra("callType") : "video";
            final String roomId = intent.getStringExtra("roomId") != null ? intent.getStringExtra("roomId") : "";
            final String callerId = intent.getStringExtra("callerId") != null ? intent.getStringExtra("callerId") : "";

            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    WebView wv = bridge != null ? bridge.getWebView() : null;
                    if (wv != null) {
                        String safeCallType = org.json.JSONObject.quote(callType);
                        String safeRoomId = org.json.JSONObject.quote(roomId);
                        String safeCallerId = org.json.JSONObject.quote(callerId);
                        wv.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('love_verse_navigate', { detail: { tab: 'chat', openCall: true, autoAnswer: true, callType: " + safeCallType + ", roomId: " + safeRoomId + ", callerId: " + safeCallerId + " } }));",
                            null
                        );
                    }
                }
            }, 1000);
        } else if ("decline_call".equals(action)) {
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    WebView wv = bridge != null ? bridge.getWebView() : null;
                    if (wv != null) {
                        wv.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('love_verse_decline_call'));",
                            null
                        );
                    }
                }
            }, 500);
        } else if ("open_widget_camera".equals(action)) {
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    WebView wv = bridge != null ? bridge.getWebView() : null;
                    if (wv != null) {
                        wv.evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('love_verse_open_widget_snap'));",
                            null
                        );
                    }
                }
            }, 800);
        }
    }

    private void requestAndroidPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            java.util.List<String> permList = new java.util.ArrayList<>();
            permList.add(Manifest.permission.RECORD_AUDIO);
            permList.add(Manifest.permission.CAMERA);
            permList.add(Manifest.permission.MODIFY_AUDIO_SETTINGS);
            if (Build.VERSION.SDK_INT >= 33) {
                permList.add("android.permission.POST_NOTIFICATIONS");
            }
            String[] permissions = permList.toArray(new String[0]);

            boolean needRequest = false;
            for (String perm : permissions) {
                if (ContextCompat.checkSelfPermission(this, perm) != PackageManager.PERMISSION_GRANTED) {
                    needRequest = true;
                    break;
                }
            }

            if (needRequest) {
                ActivityCompat.requestPermissions(this, permissions, PERMISSION_REQUEST_CODE);
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == RC_GOOGLE_SIGN_IN) {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            WebView wv = bridge != null ? bridge.getWebView() : null;
            try {
                GoogleSignInAccount account = task.getResult(ApiException.class);
                String idToken = account != null ? account.getIdToken() : null;
                if (wv != null && idToken != null) {
                    final String safeToken = idToken.replace("'", "");
                    wv.post(() -> wv.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('love_verse_google_token', { detail: { idToken: '" + safeToken + "' } }));",
                        null
                    ));
                }
            } catch (ApiException e) {
                final int code = e.getStatusCode();
                if (wv != null) {
                    wv.post(() -> wv.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('love_verse_google_token', { detail: { errorCode: " + code + " } }));",
                        null
                    ));
                }
            }
        } else if (requestCode == RC_SCREEN_CAPTURE) {
            WebView wv = bridge != null ? bridge.getWebView() : null;
            if (resultCode == RESULT_OK && data != null) {
                Intent serviceIntent = new Intent(this, ScreenShareService.class);
                serviceIntent.putExtra("appId", pendingScreenAppId);
                serviceIntent.putExtra("channelName", pendingScreenChannel);
                serviceIntent.putExtra("token", pendingScreenToken);
                serviceIntent.putExtra("uid", pendingScreenUid);
                serviceIntent.putExtra("resultCode", resultCode);
                serviceIntent.putExtra("projectionData", data);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(serviceIntent);
                } else {
                    startService(serviceIntent);
                }
                if (wv != null) {
                    wv.post(() -> wv.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('love_verse_android_screen_ready', { detail: { granted: true, isNativeAgora: true, phase: 'starting' } }));",
                        null
                    ));
                }
            } else if (wv != null) {
                wv.post(() -> wv.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('love_verse_android_screen_ready', { detail: { granted: false, isNativeAgora: true, phase: 'cancelled' } }));",
                    null
                ));
            }
        }
    }
}
