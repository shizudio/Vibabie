# Photodump upload

Uploading publishes a photograph immediately. The handler in `api/photodump.js` is the contract. `npm test` covers it. This does not read iCloud or watch an album by itself.

## Server setup

On the Vercel project that serves `shizudio.me`, set `BLOB_READ_WRITE_TOKEN` for the private Blob store and `PHOTODUMP_UPDATE_TOKEN`. The local `.vercel` link may be a different project. Confirm the domain owner first. Never put either value in browser code, repository files, logs, or URLs. Redeploy after changing them.

## Shortcut

Install the credential-free template: [Sync Photodump](https://www.icloud.com/shortcuts/b8345f526a4b4986a0078cf0542bef72). The signed file in the repo is `public/shortcuts/photodump.shortcut`. After deployment it is at `/shortcuts/photodump.shortcut`. Never share a copy that contains the real update key.

1. Create a normal Photos album and add only the images you want published.
2. Import the template. Enter the private `PHOTODUMP_UPDATE_TOKEN` and the deployed upload endpoint in the setup questions. Use a staging endpoint for the first test.
3. Edit **Find Photos** and set **Album is Choose** to your album. Album identifiers are device-specific, so the template requires choosing one after import. Do not run until the album filter is configured.
4. Run manually on iPhone and grant access only to the intended photos and your website. Review the responses the Shortcut displays.
5. After a successful manual test, a Time of Day automation can run the Shortcut. Each run revisits the album. Removing a photo from the album does not remove it from the site. Disable syncing before deleting a published photo if the phone should not upload it again.

Regenerate the unsigned template with `python3 scripts/build-photodump-shortcut.py /tmp/photodump.unsigned.shortcut`, then sign on macOS:

```sh
shortcuts sign --mode anyone --input /tmp/photodump.unsigned.shortcut --output public/shortcuts/photodump.shortcut
```

Signing contacts Apple's validation service. A successful Mac import does not replace an iPhone permissions test.
