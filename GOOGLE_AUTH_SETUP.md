# Google OAuth setup (Continue with Google)

## 1. Google Cloud Console

1. Open https://console.cloud.google.com/apis/credentials
2. Create **OAuth client ID** → Application type: **Web application**
3. Name it e.g. `icandonate production`

### Authorized JavaScript origins

Add **both** (www and non-www):

```
https://www.icandonate.com
https://icandonate.com
```

Local (optional):

```
http://localhost:3000
```

### Authorized redirect URIs

Add **both** production callbacks (NextAuth path is fixed):

```
https://www.icandonate.com/api/auth/callback/google
https://icandonate.com/api/auth/callback/google
```

Local (optional):

```
http://localhost:3000/api/auth/callback/google
```

4. Copy **Client ID** + **Client Secret** into server `.env`:

```
NEXTAUTH_URL="https://www.icandonate.com"
GOOGLE_CLIENT_ID="….apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="…"
```

`NEXTAUTH_URL` must match the URL users actually open (prefer `https://www.icandonate.com` if the site redirects there).

5. Restart the app (PM2 / `npm run dev`) after changing env.

## 2. OAuth consent screen (important)

Google shows **User support email** on the sign-in screen to **every** user.

1. Open https://console.cloud.google.com/apis/credentials/consent  
   (or **Google Auth platform → Branding**)
2. Set **App name** to `icandonate`
3. Set **User support email** to a brand inbox (e.g. `icandonatecom@gmail.com`), **not** a personal freelance Gmail
4. Publishing status: if app is in **Testing**, only listed test users can sign in - either add testers or publish to **Production**

## 3. Common error: `redirect_uri_mismatch`

Means the exact callback URL Google received is not in Authorized redirect URIs.  
Copy the URI from the error page and add it exactly (including `https`, `www` or not, and `/api/auth/callback/google`).

Email/password login works without Google.  
Google users can add a phone later in Settings.
