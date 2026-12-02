# Content fixtures

**Sample data for layout development and tests only. Not real portfolio content.**

- Used only when the site runs with `--mode fixtures` (`npm run dev:fixtures`).
- Every entry must set `fixture: true`; the integrity check enforces this.
- Fixture builds are marked in each page's `<head>` and rejected by `npm run verify:dist`,
  so they cannot be deployed.
- Names are deliberately generic ("Fixture …", "Example Organisation"). Never put real
  projects, employers, people, dates, or metrics here.
