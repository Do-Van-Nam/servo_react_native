#!/usr/bin/env node
/**
 * Re-targets the template to a new product (docs/NEW_PROJECT.md):
 *
 *   npm run rename -- --name "Acme POS" --bundle com.acme.pos [--scheme acmepos] [--slug acme-pos]
 *                     [--color "#0A84FF"] [--domain app.acme.com] [--dry-run]
 *
 * Rewrites: BRAND in app.config.ts (name, slug, bundleId, scheme, primaryColor, associatedDomain), the npm
 * package name (package.json + package-lock.json), `appName` in every locale, and deep-link
 * examples (`servo://`, `servo-dev://`, `servo-stg://`) in src/, docs/ and .maestro/.
 * Native folders are generated (CNG), so run `npx expo prebuild --clean` afterwards.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const dryRun = args.includes('--dry-run');

const fail = (message) => {
  process.stderr.write(`rename: ${message}\n`);
  process.exit(1);
};

const name = flag('name');
const bundleId = flag('bundle') ?? flag('bundle-id');
if (!name || !bundleId) {
  fail(
    'usage: npm run rename -- --name "Acme POS" --bundle com.acme.pos [--scheme] [--slug] [--color] [--domain] [--dry-run]',
  );
}
if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/.test(bundleId)) {
  fail('--bundle must look like com.company.app (lowercase letters and digits, no dashes)');
}
const slug =
  flag('slug') ??
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const scheme = flag('scheme') ?? slug.replace(/-/g, '');
const domain = flag('domain');
const color = flag('color');
if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) fail('--color must be a hex color like #0A84FF');
if (!/^[a-z][a-z0-9-]*$/.test(slug)) fail(`invalid slug "${slug}"`);
if (!/^[a-z][a-z0-9+.-]*$/.test(scheme)) fail(`invalid scheme "${scheme}"`);

const ROOT = process.cwd();
const config = readFileSync(join(ROOT, 'app.config.ts'), 'utf8');
const brandValue = (key) => config.match(new RegExp(`\\n  ${key}: '([^']*)'`))?.[1];
const old = {
  name: brandValue('name'),
  slug: brandValue('slug'),
  bundleId: brandValue('bundleId'),
  scheme: brandValue('scheme'),
};
if (!old.name || !old.slug || !old.bundleId || !old.scheme) {
  fail('could not read BRAND from app.config.ts; was it edited by hand?');
}

const changes = new Map();
const edit = (file, transform) => {
  const path = join(ROOT, file);
  if (!existsSync(path)) return;
  const before = changes.get(path) ?? readFileSync(path, 'utf8');
  const after = transform(before);
  if (after !== before) changes.set(path, after);
};
const quote = (s) => s.replace(/'/g, "\\'");
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 1. app.config.ts BRAND
edit('app.config.ts', (s) => {
  let out = s
    .replace(/(\n  name: )'[^']*'/, `$1'${quote(name)}'`)
    .replace(/(\n  slug: )'[^']*'/, `$1'${slug}'`)
    .replace(/(\n  bundleId: )'[^']*'/, `$1'${bundleId}'`)
    .replace(/(\n  scheme: )'[^']*'/, `$1'${scheme}'`);
  if (color) out = out.replace(/(\n  primaryColor: )'[^']*'/, `$1'${color}'`);
  if (domain) out = out.replace(/(\n  associatedDomain: )'[^']*'/, `$1'${domain}'`);
  return out;
});

// Universal-link domain the app checks at runtime (deep links from https URLs).
if (domain) {
  edit('eas.json', (s) =>
    s.replace(/("EXPO_PUBLIC_UNIVERSAL_LINK_DOMAIN": )"[^"]*"/g, `$1"${domain}"`),
  );
  for (const file of ['.env.example', '.env']) {
    edit(file, (s) => s.replace(/^(EXPO_PUBLIC_UNIVERSAL_LINK_DOMAIN=).*$/m, `$1${domain}`));
  }
}

// 2. npm package name
edit('package.json', (s) => s.replace(/("name": )"[^"]*"/, `$1"${slug}"`));
edit('package-lock.json', (s) =>
  s
    .replace(/^(\{\s*"name": )"[^"]*"/, `$1"${slug}"`)
    .replace(/("packages": \{\s*"": \{\s*"name": )"[^"]*"/, `$1"${slug}"`),
);

// 3. Display name in every locale
const LOCALES = 'src/core/i18n/locales';
for (const file of readdirSync(join(ROOT, LOCALES))) {
  edit(join(LOCALES, file), (s) => s.replace(/(appName: )'[^']*'/, `$1'${quote(name)}'`));
}

// 4. Deep-link examples (scheme and its -dev / -stg variants) in sources, docs and E2E flows
const schemeRe = new RegExp(`\\b${escapeRe(old.scheme)}(-dev|-stg)?(?=:\\/\\/)`, 'g');
const TEXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.md', '.yaml', '.yml', '.json']);
const walk = (dir) =>
  readdirSync(join(ROOT, dir)).flatMap((entry) => {
    const rel = join(dir, entry);
    if (statSync(join(ROOT, rel)).isDirectory()) return walk(rel);
    return TEXT.has(extname(entry)) ? [rel] : [];
  });
for (const dir of ['src', 'docs', '.maestro'].filter((d) => existsSync(join(ROOT, d)))) {
  for (const file of walk(dir)) edit(file, (s) => s.replace(schemeRe, `${scheme}$1`));
}
// Bundle id mentions in docs (Firebase / APNs setup instructions).
for (const file of existsSync(join(ROOT, 'docs')) ? walk('docs') : []) {
  edit(file, (s) => s.replaceAll(old.bundleId, bundleId));
}

// ---------------------------------------------------------------- apply
process.stdout.write(
  `${old.name} (${old.bundleId}, ${old.scheme}://) → ${name} (${bundleId}, ${scheme}://, slug ${slug})\n`,
);
for (const [path, content] of changes) {
  process.stdout.write(`  ${dryRun ? 'would update' : 'updated'} ${relative(ROOT, path)}\n`);
  if (!dryRun) writeFileSync(path, content);
}
if (dryRun) process.exit(0);

process.stdout.write(`
Next steps (docs/NEW_PROJECT.md):
  1. Replace icons / splash in assets/images (npm run gen:icons); brand palette in
     src/design-system/tokens/palette.ts (the app UI colors; --color only sets the native accent).
  2. eas init  → put the project id in .env (EAS_PROJECT_ID) and in EAS environment variables.
  3. Firebase: register ${bundleId} (+ .dev, .staging) and download google-services.json.
  4. npx expo prebuild --clean && npm run typegen && npm run typecheck && npm test
`);
