# Security Policy

## Reporting a vulnerability

Please report security issues privately through GitHub's
[private vulnerability reporting](https://github.com/anvlkv/hey-listen/security/advisories/new)
rather than in a public issue. Include the affected version, your platform, and the steps to
reproduce the problem. You can expect an initial reply within a week.

## Supported versions

Only the latest release receives security fixes.

## Verifying a release

Each release publishes `SHA256SUMS` (the digest of every other asset) and `SHA256SUMS.sig`,
signed with the release key in [`.github/release-signing-key.pub`](.github/release-signing-key.pub).
To check a download:

```sh
sha256sum --ignore-missing -c SHA256SUMS
ssh-keygen -Y verify -f allowed_signers -I hey-listen-release -n hey-listen-release \
  -s SHA256SUMS.sig < SHA256SUMS
```

where `allowed_signers` holds the public key from `.github/release-signing-key.pub`
(`hey-listen-release <key>`).
