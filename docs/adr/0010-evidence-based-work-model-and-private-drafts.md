# 0010. Evidence-based work model and private drafts

- Status: Accepted
- Date: 2026-12-02
- Extends: [ADR 0008](0008-content-model-and-integrity-gate.md)

## Context

The owner's project evidence document arrived. It sets rules the work model could not express:

- Every project needs **exactly one primary domain** (for the atlas, filtering, and page
  hierarchy) plus optional secondary domains. A flat `domains` list could not say which is
  primary.
- Attribution must keep apart direct implementation, area ownership, co-leadership, delivery
  ownership, integration work, limited contribution, and AI-assisted development. The three
  values `sole`, `lead`, and `contributor` could not, and `sole` invited the claim the document
  forbids ("never describe a contributor as the sole developer").
- Cards should name the primary domain and one specific contribution, and some work was done for
  a client of the employer.

The document also says nothing is published without owner review and that client names,
contributions, and confidential details need explicit permission. Drafts committed to a public
repository would be published in all but name, even with `status: draft`.

## Decision

**Work model**

- `domains` is replaced by `primaryDomain` (required, one) and `secondaryDomains` (optional). An
  integrity rule rejects a secondary domain that repeats the primary or appears twice.
- `ownership` is a list of one or more roles from the document's vocabulary:
  `primary-developer`, `backend-owner`, `frontend-owner`, `co-lead`, `technical-lead`,
  `delivery-owner`, `contributor`, `integrator`, `ai-assisted`. There is no "sole" value.
- New optional fields: `contribution` (one specific contribution, shown on cards), `client`, and
  `engagement` (`employment`, `contract`, `personal`; omitted when not confirmed).
- Cards show the primary domain, an attribution line ("Backend owner and integrator at X, for Y"),
  the summary, and the contribution.

**Not modelled.** The document's evidence levels and per-project owner questions are editorial
controls, not site content. They live in the owner's private review list, so they can't leak into
pages or the repository. Metrics are left out until a verified, approved metric exists.

**Private drafts**

- A third content source, `drafts`, reads `src/content/` plus `src/content-drafts/`, which is
  git-ignored. `npm run dev:drafts` previews it.
- The content provider throws if `drafts` mode is used outside the dev server, so private drafts
  can't be built into `dist/`.
- Collections load through one glob loader over the source's directories, with the slug taken
  from the file name, so an entry keeps its slug when it moves from drafts to `src/content/`.
- Publishing a draft means moving its file into `src/content/` and setting `status: published`.

## Consequences

- Unapproved content, including client names and contribution detail, stays on the owner's
  machine until approved. The trade-off is that drafts have no version history or backup through
  Git; the owner should back up `src/content-drafts/` separately if needed.
- File names must be unique across `src/content/` and `src/content-drafts/`; Astro warns on a
  duplicate.
- Attribution on cards is precise but longer. Labels are defined once, in `src/lib/format.ts`.
- Adding a role to the vocabulary means updating the schema, the type, and the label table
  together; TypeScript enforces the label table.
