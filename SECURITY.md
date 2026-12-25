# Security Policy

## Supported Versions

Hookify follows [semantic versioning](https://semver.org/) and publishes a
single, continuously released line on npm. Only the latest published version
is supported with security fixes.

| Version | Supported          |
| ------- | ------------------ |
| Latest  | :white_check_mark: |
| Older   | :x:                |

## Reporting a Vulnerability

If you discover a security vulnerability in Hookify, please **do not** open a
public issue. Instead, report it privately using
[GitHub's private vulnerability reporting](https://github.com/altalyst-solutions/hookify/security/advisories/new)
for this repository.

Please include as much detail as possible:

- A description of the vulnerability and its potential impact
- Steps to reproduce, or a minimal repro repository/snippet
- The affected version(s) of `@altalyst/hookify`

We aim to acknowledge reports within 5 business days, and to release a fix
(or provide a mitigation plan) as soon as reasonably possible depending on
severity. We'll keep you updated throughout the process and credit you in the
release notes, unless you'd prefer to remain anonymous.

## Dependency Advisories

`@altalyst/hookify` has no runtime dependencies. We check the dependencies of
the whole repository, including development tooling and the documentation site
(`docs-site/`), in two ways:

- Every pull request is checked for new or updated dependencies with a known
  vulnerability of moderate severity or higher.
- A daily `pnpm audit` of the lockfile catches advisories published after a
  dependency was merged.

There are currently no accepted advisories. Where a dependency has not yet
moved to a patched version itself, we pin one through `overrides` in
[`pnpm-workspace.yaml`](pnpm-workspace.yaml), with a comment explaining why. If
we have to accept an advisory because no fix is available, we will list it
here with the reason.
