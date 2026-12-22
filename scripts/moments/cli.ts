// npm run db:moment: copies an imported or seeded tournament to a new slug as it stood at a moment
// of its season, with every time moved so that the moment is now (docs/DEV_SETUP.md, "Season
// moments"). The copy is an ordinary public tournament; the source is only read.
//
//   npm run db:moment -- --tournament wiosenna --at matchday     -> /wiosenna-matchday
//   npm run db:moment -- --tournament pdl-s2 --every             -> one copy per moment it has
//   npm run db:moment -- --remove --all
//
// The database is the local PGlite folder unless --database or DATABASE_URL names another; the
// same rules as db:seed decide whether it may be written (run.ts, args.ts): a local database
// always, staging only with --staging and only when the database says it is staging, anything
// else never. Like every database script, it reads no .env file and no service account.

import { openDatabase, readEnvironment } from '../db/open';
import { runMoments } from './run';

runMoments(process.argv.slice(2), { open: openDatabase, readEnvironment })
  .then((code) => { process.exitCode = code; })
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
