// ============================================================================
// GitHub OAuth Token Exchange Proxy
// ----------------------------------------------------------------------------
// Deploy this as a Vercel serverless function. It is the ONLY piece that ever
// touches your GitHub OAuth App's Client Secret — QuickCode's frontend never
// sees it.
//
// SETUP:
// 1. Create a GitHub OAuth App: https://github.com/settings/developers
//      - Homepage URL:            https://your-quickcode-domain.com
//      - Authorization callback:  https://your-quickcode-domain.com
//        (QuickCode opens GitHub login in a popup and reads the ?code=
//         param back via postMessage from a tiny callback page — see
//         /public/github-callback.html in this same project)
// 2. Deploy this folder to Vercel: `vercel deploy`
// 3. In the Vercel project settings, add environment variables:
//      GITHUB_CLIENT_ID     = <your OAuth App client id>
//      GITHUB_CLIENT_SECRET = <your OAuth App client secret>
// 4. Copy the deployed URL (e.g. https://quickcode-oauth.vercel.app)
//    into QuickCode's Deploy Settings modal as the "OAuth Proxy URL".
// ============================================================================

export default async function handler(req, res) {
  // Allow QuickCode (any origin, since this proxy only ever exchanges a
  // one-time-use code for a token — it holds no other secrets/state).
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'method_not_allowed', message: 'Use POST' });
    return;
  }

  try {
    const { code } = req.body || {};
    if (!code) {
      res.status(400).json({ error: 'missing_code', message: 'No authorization code provided' });
      return;
    }

    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      res.status(500).json({ error: 'server_misconfigured', message: 'OAuth proxy is missing GITHUB_CLIENT_ID/SECRET env vars' });
      return;
    }

    const tokenResp = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code
      })
    });

    const data = await tokenResp.json();

    if (data.error) {
      res.status(400).json({ error: data.error, message: data.error_description || 'GitHub rejected the code' });
      return;
    }

    // Only return what the client actually needs.
    res.status(200).json({
      access_token: data.access_token,
      token_type: data.token_type,
      scope: data.scope
    });
  } catch (err) {
    res.status(500).json({ error: 'proxy_exception', message: err.message || 'Unknown proxy error' });
  }
}
