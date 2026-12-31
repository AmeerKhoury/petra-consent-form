# Petra Tattoo digital consent form

Digital version of the studio's paper consent form, filled in on one iPad. Customers sign with a finger and one PDF per customer (answers, signatures and photos) is saved to the studio's Google Drive, with a row in the Petra Tattoo Log sheet. The wording follows the paper form.

```
docs/          the website (published with GitHub Pages)
apps-script/   Code.gs, the Google Apps Script that saves to Drive
tests/         automatic checks of every field and of the whole way to Drive
```

## 1. Google side (use the studio owner's Google account)

1. Go to script.google.com, New project, name it Petra Tattoo.
2. Replace the code with `apps-script/Code.gs`, save.
3. Project Settings (gear), Script Properties, Add: name `DEVICE_CODE`, value a long random code (16+ characters). Keep a copy somewhere safe.
4. Pick the function `authorize` in the dropdown, Run, accept the permissions (Advanced, Go to project).
5. Deploy, New deployment, type Web app. Execute as: Me. Who has access: Anyone. Deploy.
6. Copy the web app URL (ends with `/exec`).

After any later change to Code.gs: Deploy, Manage deployments, pencil, Version: New version, Deploy. The URL stays the same.

## 2. Website

1. Put the `/exec` URL in `docs/config.js`.
2. Create a public GitHub repository, push this project:
   ```
   git init -b main
   git add .
   git commit -m "Initial version"
   git remote add origin https://github.com/<account>/petra-consent-form.git
   git push -u origin main
   ```
3. Repository Settings, Pages, Source: Deploy from a branch, Branch: main, Folder: /docs, Save.
4. After a minute the site is at `https://<account>.github.io/petra-consent-form/`.

GitHub Pages on the free plan needs a public repository. There are no secrets in this repo: the device code lives only in Script Properties. Never commit customer data (the `.gitignore` blocks pdf and image files).

## 3. The iPad

1. Open the site in Safari and type the device code once.
2. Share, Add to Home Screen, and always open it from the icon.
3. Optional: Settings, Accessibility, Guided Access, to lock the iPad on the form.
4. Moving the site to a new address means typing the code again and re-adding the icon.

## Changing the field rules

The rules and their messages are in `docs/rules.js`. The same text stands at the end of `apps-script/Code.gs`, so the page and the script always agree: copy it there after every change, raise the number in `rules.js?v=` in `docs/index.html`, and deploy a new version of the script.

Run the checks before publishing any change (Node 20 or newer). They use made-up data and a stand-in for Google, nothing is sent:

```
cd tests
npm install
npx playwright install chromium
npm test
```

## Test before going live

- Wrong code is rejected, right code opens the form.
- Adult: one PDF appears in its own folder inside Petra Tattoo Forms, with a row in the sheet linking to it.
- Under 18: guardian name, signature, ID and birth certificate are required, and all of them appear in the PDF.
- Airplane mode shows NOT saved and keeps what was typed.
- Price and Deposit take only numbers, names take only letters, and Balance is filled in by itself.
- Submit with mistakes marks each one in red with the reason, moves to the first, and sends nothing.
- Double tap on Submit creates one PDF.
- Sending again after a lost connection does not save the same form twice.
- Changing DEVICE_CODE in the script locks the iPad again on the next Submit.

## Handover checklist

- Everything lives under the owner's accounts: Google (script, Drive), GitHub, and the Pages site.
- 2-step verification and a recovery phone or email on the owner's Google account.
- Delete test PDFs and the test log sheet before going live.
- Sign in to the owner's account now and then and watch the storage: Google may remove data from accounts left inactive or over quota for two years.
- Keep a second copy of this repository outside GitHub.
