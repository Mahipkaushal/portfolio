# Content

Real, owner-approved portfolio content. One file per entry; the file name is the slug.

| Folder          | Format          | What it holds                                        |
| --------------- | --------------- | ---------------------------------------------------- |
| `profile/`      | Markdown or MDX | Homepage headline and summary; About page body (one) |
| `domains/`      | YAML            | Engineering domains (atlas nodes)                    |
| `work/`         | YAML            | Work items (metadata)                                |
| `case-studies/` | Markdown or MDX | Long-form case studies, one per work item            |
| `experience/`   | YAML            | Career history, one file per role                    |

Only owner-approved content is committed here. Unapproved drafts live in the git-ignored
`src/content-drafts/` (preview with `npm run dev:drafts`) and move here once approved. Do not
add entries from assumptions. See [docs/content-guide.md](../../docs/content-guide.md) for
fields, drafts, images, and the publication checklist.
