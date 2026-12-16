# Put Puksaan sa Paskuhan on GitHub Pages

## Quick setup — no build required

1. Extract `puksaan-sa-paskuhan-github.zip`.
2. Create a repository on GitHub (for example `puksaan-sa-paskuhan`).
3. Upload the extracted contents to the repository, keeping the `dist` folder intact. The repository root should contain `index.html`, `README.md`, and `dist/`. Do not upload only the ZIP file.
4. Open **Settings → Pages**.
5. Select **Deploy from a branch**, choose **main** and **/(root)**, then **Save**.
6. Open the site URL that GitHub provides. The root page opens the app in `dist/`.

## Optional — included GitHub Actions workflow

The `.github/workflows/pages.yml` file checks the game logic and publishes `dist/` directly. To use it, upload the `.github` folder too, set **Settings → Pages → Source** to **GitHub Actions**, and run **Deploy Puksaan sa Paskuhan** from the Actions tab. Future pushes to `main` run it automatically. Choose this method or the branch method above.

Official instructions: [Configure a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Play locally

Open `dist/index.html`, or serve the app with Python 3:

```bash
python -m http.server 8000 --directory dist
```

Then visit `http://localhost:8000`. No npm installation or build is needed. Developers can run `npm test` or `node --test tests/*.test.cjs` when Node.js is available.

## Hulog-Jolen

Open Room 1, then Start game. **Open WaveSpeed race** launches the requested tool. **Load in this screen** attempts embedded viewing. **Full screen** expands the panel; **Exit full screen** or Esc returns. **Winners & rounds** returns to manual winner assignment.

WaveSpeed opens directly, but embedded viewing was refused in the verification browser. The app therefore starts with a clean launcher instead of loading a blocked frame automatically. The race requires internet access. It is an external service, and its results are assigned manually in this app.

## Bring your existing event

In the existing hosted app, use **Game Master → Settings → Backups & event tools → Download full backup**. On your GitHub Pages site, use **Restore backup** in the same section. Browser data is separate for each website. This package contains the default setup, not your browser's participant names, avatars or earnings.

Keep the storage keys in `dist/app.js` and `dist/music.js` unchanged when updating an existing installation. All bundled music is included; only the external WaveSpeed race needs an online connection.
