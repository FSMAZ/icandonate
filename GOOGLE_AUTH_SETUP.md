# Google OAuth setup (required for Continue with Google)

1. Open https://console.cloud.google.com/apis/credentials
2. Create OAuth client ID (Web application)
3. Add Authorized redirect URI:
   http://localhost:3000/api/auth/callback/google
4. Copy Client ID + Client Secret into `.env`:

GOOGLE_CLIENT_ID="your-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-secret"

5. Restart `npm run dev`

Email/password auth works without Google.
Google users can complete phone later in Settings.
