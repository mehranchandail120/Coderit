# QuickCode GitHub OAuth Proxy

A minimal Vercel serverless function that lets QuickCode (a pure static HTML
app) do real GitHub OAuth login **without ever exposing your OAuth App's
Client Secret** in the browser.

## Why this exists

GitHub's OAuth "web application flow" requires a `client_secret` to exchange
the login `code` for an `access_token`. A client secret can never live safely
inside client-side JavaScript — anyone could view-source it. This tiny proxy
is the only place the secret lives.

## Deploy steps

1. **Create a GitHub OAuth App**
   Go to https://github.com/settings/developers → "New OAuth App"
   - Application name: `QuickCode`
   - Homepage URL: your QuickCode app URL
   - Authorization callback URL:
     `https://<your-vercel-project>.vercel.app/github-callback.html`

   Save the **Client ID** and **Client Secret**.

2. **Deploy this folder to Vercel**
   ```bash
   npm i -g vercel
   cd github-oauth-proxy
   vercel deploy --prod
   ```

3. **Set environment variables** in the Vercel project dashboard
   (Settings → Environment Variables):
   ```
   GITHUB_CLIENT_ID     = <client id from step 1>
   GITHUB_CLIENT_SECRET = <client secret from step 1>
   ```
   Redeploy after adding them so the function picks them up.

4. **Copy your deployed URL** (e.g. `https://quickcode-oauth.vercel.app`)
   into QuickCode → 🚀 Deploy → Deploy Settings → "OAuth Proxy URL" field.
   QuickCode will call `<that-url>/api/github-oauth` to exchange codes,
   and open `<that-url>/github-callback.html` as the popup redirect target.

## Files

- `api/github-oauth.js` — POST endpoint, exchanges `{code}` for `{access_token}`.
- `public/github-callback.html` — static page GitHub redirects the popup to;
  forwards the `code` back to the QuickCode tab via `postMessage`, then closes.

## Security notes

- The Client Secret only ever lives in Vercel's environment variables.
- The proxy is a simple stateless code→token exchange; it doesn't store
  anything.
- CORS is open (`*`) because the endpoint only accepts a one-time-use OAuth
  `code` and returns a token to whoever supplied a valid code — there's no
  session/secret to leak.
