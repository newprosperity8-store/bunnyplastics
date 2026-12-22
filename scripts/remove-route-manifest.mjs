// The build writes a file listing every route, the admin panel's secret address included.
// Pages never load it: with lazy route discovery the server sends each page only its own routes.
// It is still downloadable by its name, which can be worked out, so it is removed.
import { readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

let removed = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/^manifest-[\w-]+\.js$/.test(name) && path.split(/[\\/]/).includes('client')) {
      rmSync(path);
      removed++;
    }
  }
}
walk('build');
if (removed === 0) throw new Error('No route manifest found under build/: check the build output layout.');
console.log(`Removed ${removed} route manifest file(s).`);
