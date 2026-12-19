# Signing

NOTE88 has its own signing key, separate from every other project. Android only installs an update when it is signed with the same key as the installed version, so keep the key safe.

## How the key is stored

The repository contains `signing/NOTE88.p12.enc`, the keystore encrypted with AES-256. The release workflow decrypts it with the `KEY_PASSWORD` secret, so that one short secret is all you need. The password protects the key, so keep it private.

## The secrets

Add these in **Settings, Secrets and variables, Actions, New repository secret**:

| Secret | Value |
| --- | --- |
| `KEY_PASSWORD` | The password from `KEYSTORE_PASSWORD.txt` (required) |
| `KEY_ALIAS` | `note88` (optional, this is the default) |
| `KEYSTORE_BASE64` | Optional, only used when `signing/NOTE88.p12.enc` is missing |

The same password protects the keystore and the key.

## Rules

- Never commit the keystore or the password. `.gitignore` already blocks `*.p12`.
- Keep a private backup of `NOTE88.p12` and the password. If you lose them you cannot update installed apps.

## Creating a new key

```
keytool -genkeypair -storetype PKCS12 -keystore NOTE88.p12 -alias note88 -keyalg RSA -keysize 4096 -validity 36500
base64 -w0 NOTE88.p12
```

## Without secrets

If `KEYSTORE_BASE64` is missing, the release workflow signs with a debug key and prints a warning. That APK installs, but cannot update a version signed with another key.
