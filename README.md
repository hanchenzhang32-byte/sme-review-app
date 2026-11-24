# SME Review

A small web app for credit analysts, built on the data from my [UK SME Financial Health](https://github.com/hanchenzhang32-byte/uk-sme-financial-health) project.

That project maps messy company accounts to 13 standard balance sheet items, mostly with SQL rules, and tests an LLM on the same job. The LLM got 92 of 98 common tags right, but it was confident on some of its mistakes, so its answers need a person to check them. The project also has a model that predicts which companies will fall into negative net assets. This app is where a person would do that checking and see the warnings:

- **Mapping review** (`/review`): the 27 tag mappings that need a person, because the LLM disagreed with a rule, was unsure (confidence below 0.6), or suggested a mapping the rules do not have. The reviewer confirms the suggestion or picks the right item.
- **Audit log** (`/review/log`): every decision with who made it, when, the old and new label and a note. Rows are only added, never changed.
- **Companies** (`/companies`): search 9,588 companies by name or number, sorted by model risk.
- **Company page** (`/companies/[number]`): two years of balance sheet, the data quality issues found for that filing, and early warning alerts. Every alert gives its reason with the numbers behind it, for example "Creditors due within one year (£150,000) are £30,000 more than current assets (£120,000)".

## Tech

- **Next.js** (App Router) with **TypeScript** and **React**: server components read the database; the review form is a client component using `useActionState` for the Server Action and `useState` and `useEffect` to remember the reviewer's name.
- **PostgreSQL** through **PGlite**, a WebAssembly build of Postgres that runs inside Node, so there is no database server to install. The schema (`db/schema.sql`) uses keys, foreign keys, `CHECK` constraints and indexes.
- Reviews are saved in one transaction with `SELECT ... FOR UPDATE`, so the item and the audit log always change together.
- All SQL uses parameters, including the batch loader in `lib/load.ts`.
- **Vitest** for tests.

## Data

`data/` holds three CSV files exported from the main project by `scripts/export_app_data.py` there:

| File | Rows | What |
| --- | --- | --- |
| `companies.csv` | 9,588 | The test set of the distress model: last year's and this year's balance sheet, with net assets after the sign fix. The risk score was made by a model that never saw these companies or this year's figures. |
| `data_issues.csv` | 441 | Data quality issues from the main project's SQL checks for these filings |
| `review_queue.csv` | 27 | LLM mappings that need a person |

All data is public Companies House data (accounts registered 14 to 23 Nov 2026).

## Run it

Needs Node.js 20.9 or newer.

```sh
npm install
npm run seed      # builds the local database in .pglite/ from data/
npm test          # unit tests, including real Postgres tests in memory
npm run dev       # then open http://localhost:3000
```

Stop `npm run dev` before running `npm run seed` again: only one process can open the database folder at a time.

## Tests

`npm test` runs the tests in `tests/`:

- `csv.test.ts`: the CSV reader (quotes, commas inside quotes, line endings, bad rows)
- `alerts.test.ts`: each alert rule, its threshold, missing figures, and the order of alerts
- `review.test.ts`: form validation, escaping of search wildcards, and the review flow against a real Postgres database in memory (corrections, confirmations, the audit log, a missing item changing nothing, and the schema refusing bad data)

## Limits

- Runs on one machine. There are no user accounts, so the reviewer types their name; a real version would take it from the login.
- Reviewed mappings are stored and logged here but are not yet written back to the main project's `tag_mappings` table.
- The alert thresholds (for example cash below 10% of short-term creditors) are simple rules I chose, not tested against outcomes. The model risk score is the tested part.
