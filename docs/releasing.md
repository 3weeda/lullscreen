# Releasing

## The site

```bash
cd web && pnpm deploy:site
```

This builds the extension and the site, and puts both on https://lullscreen.com.

## The Chrome extension

People download it from the site and add it by hand, so releasing the site releases the extension too. Raise `version` in `web/extension/manifest.json` when it changes. It is not in the Chrome Web Store, which asks for a registration fee.

## The Mac screen savers

Macs only open a downloaded screen saver when Apple has checked it. This needs a paid Apple Developer account, and two things once:

1. The certificate. In Xcode, open Settings, Accounts, your team, Manage Certificates. Press + and choose Developer ID Application. Only the owner of the account can make one.
2. A password for the check. On https://account.apple.com, under Sign-In and Security, make an app-specific password. Then run this, and paste the password when it asks:

```bash
xcrun notarytool store-credentials lullscreen --apple-id YOUR_APPLE_ID --team-id YOUR_TEAM_ID
```

The team ID is on https://developer.apple.com/account under Membership details.

For each release:

```bash
saver/release.sh && cd web && pnpm deploy:site
```

The script signs the savers, sends them to Apple, waits for the answer and puts them where the site offers them.
