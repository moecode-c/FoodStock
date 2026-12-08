// GitHub Pages has no single-page-app fallback. Copying index.html to 404.html
// makes every unknown path load the app, and React Router takes it from there.
import { copyFileSync, writeFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log('SPA fallback: dist/404.html written');
