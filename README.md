# WHOOP Proxy Server

A minimal Node.js proxy that handles WHOOP OAuth token exchange and API calls (bypassing browser CORS restrictions).

## Deploy to Railway (free)

1. Go to railway.app and sign up (free)
2. Click "New Project" → "Deploy from GitHub repo"
3. Upload these files or connect a GitHub repo
4. Railway auto-detects Node.js and runs `npm start`
5. Copy the generated URL (e.g. https://whoop-proxy-xxx.railway.app)

## Endpoints

- `POST /token` — exchanges auth code for access token
  - Body: standard OAuth form fields (grant_type, code, client_id, client_secret, redirect_uri)
  
- `GET /api/recovery?limit=1` — proxies to WHOOP recovery API
  - Header: `Authorization: Bearer <access_token>`

- `GET /api/sleep?limit=1` — proxies to WHOOP sleep API
- `GET /api/cycle?limit=1` — proxies to WHOOP cycle API

## Local testing

```
node server.js
# runs on http://localhost:3000
```
