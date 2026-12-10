# Deployment: GitHub → Vercel → keyboard.ktmedu.dev

| Item | Value |
|---|---|
| Repository | https://github.com/KTM-EduTech/Interactive-QWERTY (public), branch `main` |
| Vercel team | `ktm-edutech` (`team_jSglXk8BvFCFR8juiSINKQaS`) |
| Vercel project | `interactive-qwerty` · Framework preset **Other** · no build command · output = repo root |
| Production domain | https://keyboard.ktmedu.dev |
| Commit author | Kyd Tantano Masong `<176135271+KTM-EduTech@users.noreply.github.com>` (GitHub email privacy stays on) |

Vercel deploys **production** from every push to `main` and a **preview** URL for every other branch and pull request.

## 1. Everyday workflow (GitHub website only, no terminal)

1. Open the repository on GitHub, then the **branch** menu. Type a name such as `feature/new-shortcuts` and choose **Create branch**.
2. Edit files in the browser (pencil icon), or press `.` to open github.dev. Commit to your feature branch with a short message such as `Add Google Slides shortcuts`.
3. Choose **Compare & pull request**. Vercel comments with a **Preview** link; check the change there, including inside Google Sites if relevant.
4. **Merge pull request** → Vercel deploys production to `keyboard.ktmedu.dev` in under a minute.
5. Release: **Releases › Draft a new release** → tag `v2.0.1` (target `main`), title `KeySense 2.0.1`, paste the CHANGELOG entry → **Publish release**. Release notes for each version are kept in `docs/releases/`.

Also bump the version in `index.html` (the `?v=` asset query strings and the About dialog), in `app.js` (`version`) and in `CHANGELOG.md`, so browsers fetch the new files.

## 2. Same workflow with Git (optional)

```bash
git clone https://github.com/KTM-EduTech/Interactive-QWERTY.git && cd Interactive-QWERTY
git config user.name  "Kyd Tantano Masong"
git config user.email "176135271+KTM-EduTech@users.noreply.github.com"
git switch -c feature/new-shortcuts
# …edit…
python3 -m http.server 8765            # check locally
git add -A && git commit -m "Add Google Slides shortcuts"
git push -u origin feature/new-shortcuts   # open a PR on GitHub, check the Vercel preview, merge
git switch main && git pull
git tag -a v2.0.1 -m "KeySense 2.0.1" && git push origin v2.0.1
```

## 3. Vercel project settings (dashboard)

If the project ever needs to be recreated: **Add New › Project › Import** `KTM-EduTech/Interactive-QWERTY` → Framework preset **Other** → leave Build and Output empty → **Deploy**. Then **Settings › Domains › Add** `keyboard.ktmedu.dev`.

Recommended settings:
- **Deployment Protection:** Vercel Authentication may stay on for *previews*, but production must be public so Google Sites can embed it.
- **Git › Production branch:** `main`.

## 4. DNS

`ktmedu.dev` subdomains for other KTM apps (`form-styler`, `webstudio`, `elements`, `compare`) are served through the Vercel setup already in place. If Vercel shows **Invalid configuration** for `keyboard.ktmedu.dev`, add the record it lists at your DNS provider. Usually that's:

| Type | Name | Value | Proxy |
|---|---|---|---|
| CNAME | `keyboard` | `cname.vercel-dns.com` (or the project-specific value Vercel shows) | **DNS only** (grey cloud, if Cloudflare) |

Vercel then issues the TLS certificate automatically (usually within minutes).

## 5. Post-deploy checks

1. `https://keyboard.ktmedu.dev` loads over HTTPS with a valid certificate, and `http://` redirects to `https://`.
2. Response headers include `Content-Security-Policy … frame-ancestors *`, `X-Content-Type-Options: nosniff` and HSTS, and **no** `X-Frame-Options`.
3. In Chrome: Poppins, Plus Jakarta Sans and JetBrains Mono load, the Signature Gold logo and favicon load, and there are no console errors.
4. Press `Ctrl + C`: the readout says **Copy**. Switch to macOS and press `⌘ + C`.
5. Google Sites: **Insert › Embed › By URL** → `https://keyboard.ktmedu.dev` → publish → click the embed → press keys → the "Listening" pill is on and the readout updates.
