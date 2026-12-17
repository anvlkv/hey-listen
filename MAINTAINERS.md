# Maintainers

## Members with repository access

| Member | Role | Access |
| --- | --- | --- |
| [@anvlkv](https://github.com/anvlkv) | Maintainer | Repository admin, code owner, release and secret management |

All other contributors have no repository write access; their work arrives as pull
requests and issues.

## Roles and responsibilities

- **Maintainer** — triages issues and pull requests, reviews and merges changes (the sole
  code owner in [`.github/CODEOWNERS`](.github/CODEOWNERS)), cuts releases, holds the
  signing secrets described in [`SECURITY.md`](SECURITY.md), and maintains the CI and
  security configuration. The account is protected by GitHub two-factor authentication.
- **Contributor** — reports issues and proposes changes as pull requests whose commits
  carry a `Signed-off-by:` trailer per the [`DCO`](DCO). No access to repository
  settings, the protected `main` branch, or secrets.
- **Security reporter** — reports vulnerabilities privately as described in
  [`SECURITY.md`](SECURITY.md). No repository access.

## Granting elevated access

Write access and repository-admin rights are granted only by the maintainer after
reviewing the person's contribution history and identity. Access to secrets is limited
to the maintainer; an additional maintainer must be reviewed by an existing maintainer
before receiving admin rights. Access that is no longer needed is removed.
