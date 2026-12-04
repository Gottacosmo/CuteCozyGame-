# Pink Cutecore Hangout — Standalone Multiplayer Website

A standalone 3D multiplayer hangout website with public servers, private/open customizable houses, 3D pets, cross-network WebRTC voice chat, toggleable local chat moderation, and an Avatar Style & Custom Clothes Studio.

## Run Locally

```bash
python3 server.py
```

Open `http://127.0.0.1:8123/`.

## Cross-Network Multiplayer & Voice Chat (HTTPS)

Browsers require **HTTPS** (`https://` + `wss://`) for cross-network WebRTC microphone voice chat outside `localhost`.

### Option A: Instant Public HTTPS URL (Cloudflare Quick Tunnel)
```bash
NO_OPEN_BROWSER=1 python3 server.py
cloudflared tunnel --url http://127.0.0.1:8123
```
Share the generated `https://*.trycloudflare.com` URL with anyone on any network.

### Option B: Deploy as a Standalone Public Website (Render / Docker)
- **Render:** Push this folder to GitHub and deploy using the included `render.yaml` (`NO_OPEN_BROWSER=1 python3 server.py`, health check `/health`).
- **Docker:**
  ```bash
  docker build -t cutecore-hangout .
  docker run -p 8123:8123 cutecore-hangout
  ```
