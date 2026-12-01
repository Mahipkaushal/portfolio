# 0004. CI-built artifact, static Nginx deployment

- Status: Accepted (production deployment not yet enabled)
- Date: 2026-12-02

## Context

The site will be served from an existing VM that already runs Nginx and hosts another application,
which must not be affected. The VM should not need Node.js or npm, and a failed or partial
deployment must never leave the live site broken.

## Decision

- **Build in GitHub Actions**, never on the server. CI installs locked dependencies, runs every
  quality gate, and builds `dist/`.
- **Deploy the exact CI artifact.** Only the contents of `dist/` (plus minimal release metadata)
  are transferred, over SSH (rsync preferred, SCP acceptable), with host-key verification enabled.
- **Atomic, versioned releases.** Each deployment uploads to a new release directory, is validated
  in place, and then a `current` symlink is switched to it. A small number of earlier releases are
  kept for rollback. Never upload directly into the live document root.
- **Nginx serves `current` as a static root.** Because Astro emits `about/index.html` and URLs use
  a trailing slash (ADR 0001), Nginx's default directory handling serves nested routes without
  broad rewrite rules that could mask missing pages.
- **Cache policy:** HTML revalidates; Astro's fingerprinted assets (`/_astro/*`) are cached long
  term as immutable.
- Pull-request CI receives no production secrets. Deployment secrets live only in a protected
  GitHub environment.

## Consequences

- The server's role is limited to storing release directories and serving files.
- Rollback is a symlink switch to an earlier release.
- The exact server paths, deploy user, SSH port, Nginx site file, and DNS configuration are **not
  yet decided**. They must be confirmed with the owner before the deployment workflow is enabled.
  Any Nginx or DNS change requires explicit approval and must leave the other hosted application
  unchanged.
