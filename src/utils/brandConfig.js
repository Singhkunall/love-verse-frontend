// Central White-Label Branding Configuration
// Change these values (or set VITE_* env vars) to rebrand the entire app for any client.
const brandConfig = {
  appName: import.meta.env.VITE_APP_NAME || 'Love-Verse',
  tagline: import.meta.env.VITE_APP_TAGLINE || 'Where hearts meet digitally',
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'support@love-verse.app',
  googleClientId:
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    '36124091072-k7t809qm7ttdvjf0c306qmblbvlqo622.apps.googleusercontent.com',
  primaryColor: '#f43f5e',
  version: '2.0.0',
};

export default brandConfig;
