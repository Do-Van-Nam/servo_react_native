#!/usr/bin/env node
/**
 * Scaffolds a feature that follows the template's Clean Architecture (docs/ADD_FEATURE.md):
 *
 *   npm run gen:feature -- loyalty-points [--entity Reward] [--route "(main)/manager/loyalty"] [--dry-run]
 *
 * Creates src/features/<name>/{domain,data,presentation} with a working list screen (loading /
 * empty / error + retry / pull-to-refresh), MSW-backed tests, then wires it up:
 *   - QUERY_ROOTS.<name> in src/core/query/keys.ts
 *   - `<name>: create<Name>Module(infra)` in src/composition/container.ts
 *   - an i18n namespace in src/core/i18n/locales/{vi,en}.ts
 *   - optionally a one-line route file src/app/<route>.tsx
 * and finally runs eslint --fix on everything it touched. Endpoint: GET /<name> → { items }.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

// ---------------------------------------------------------------- arguments
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const dryRun = args.includes('--dry-run');
const rawName = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));

const fail = (message) => {
  process.stderr.write(`gen:feature: ${message}\n`);
  process.exit(1);
};

if (!rawName || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(rawName)) {
  fail(
    'usage: npm run gen:feature -- <kebab-case-name> [--entity Name] [--route path] [--dry-run]',
  );
}

const words = rawName.split('-');
const cap = (w) => w[0].toUpperCase() + w.slice(1);
const kebab = rawName;
const camel = words[0] + words.slice(1).map(cap).join('');
const Pascal = words.map(cap).join('');
const Entity = flag('entity') ?? `${Pascal}Item`;
if (!/^[A-Z][A-Za-z0-9]*$/.test(Entity)) fail('--entity must be PascalCase, e.g. Reward');
const entityKebab = Entity.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const route = flag('route');

const ROOT = process.cwd();
const FEATURE = join(ROOT, 'src/features', kebab);
if (existsSync(FEATURE)) fail(`src/features/${kebab} already exists`);

// ---------------------------------------------------------------- templates
const files = {
  [`domain/${entityKebab}.ts`]: `/** ${Entity} as the rest of the app sees it (independent of the API shape). */
export interface ${Entity} {
  readonly id: string;
  readonly name: string;
}

/** Alphabetical, the order the list screen shows. */
export const sort${Entity}s = (items: readonly ${Entity}[]): ${Entity}[] =>
  [...items].sort((a, b) => a.name.localeCompare(b.name));
`,

  [`domain/${kebab}-repository.ts`]: `import type { AppError, Result } from '@/core/types';

import type { ${Entity} } from './${entityKebab}';

export interface ${Pascal}Repository {
  list(): Promise<Result<${Entity}[], AppError>>;
}
`,

  'domain/use-cases.ts': `import { mapResult, type AppError, type Result } from '@/core/types';

import { sort${Entity}s, type ${Entity} } from './${entityKebab}';

import type { ${Pascal}Repository } from './${kebab}-repository';

export interface ${Pascal}UseCases {
  list(): Promise<Result<${Entity}[], AppError>>;
}

export const create${Pascal}UseCases = (repository: ${Pascal}Repository): ${Pascal}UseCases => ({
  list: async () => mapResult(await repository.list(), sort${Entity}s),
});
`,

  'domain/index.ts': `export type { ${Pascal}Repository } from './${kebab}-repository';
export { sort${Entity}s, type ${Entity} } from './${entityKebab}';
export { create${Pascal}UseCases, type ${Pascal}UseCases } from './use-cases';
`,

  'domain/__tests__/use-cases.test.ts': `import { ok } from '@/core/types';

import { create${Pascal}UseCases, type ${Pascal}Repository } from '..';

describe('${kebab} use cases', () => {
  it('lists items alphabetically', async () => {
    const repository: ${Pascal}Repository = {
      list: async () =>
        ok([
          { id: '2', name: 'B' },
          { id: '1', name: 'A' },
        ]),
    };
    const result = await create${Pascal}UseCases(repository).list();
    expect(result.ok && result.value.map((i) => i.id)).toEqual(['1', '2']);
  });
});
`,

  [`data/${entityKebab}-dto.ts`]: `import { z } from 'zod';

import type { ${Entity} } from '../domain';

/** One item of \`GET /${kebab}\`. Ids may arrive as numbers; the app uses strings. */
export const ${Entity}DtoSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string(),
});
export type ${Entity}Dto = z.infer<typeof ${Entity}DtoSchema>;

export const ${Entity}ListDtoSchema = z.object({ items: z.array(${Entity}DtoSchema) });

export const to${Entity} = (dto: ${Entity}Dto): ${Entity} => ({ id: dto.id, name: dto.name });
`,

  [`data/${kebab}-api.ts`]: `import type { HttpClient } from '@/core/network';

import { ${Entity}ListDtoSchema } from './${entityKebab}-dto';

/** Remote data source: raw endpoints, DTOs in and out. */
export const create${Pascal}Api = (http: HttpClient) => ({
  list: () => http.get('/${kebab}', { schema: ${Entity}ListDtoSchema }),
});

export type ${Pascal}Api = ReturnType<typeof create${Pascal}Api>;
`,

  [`data/${kebab}-repository-impl.ts`]: `import { mapResult } from '@/core/types';

import { to${Entity} } from './${entityKebab}-dto';

import type { ${Pascal}Repository } from '../domain';
import type { ${Pascal}Api } from './${kebab}-api';

export const create${Pascal}Repository = (api: ${Pascal}Api): ${Pascal}Repository => ({
  list: async () => mapResult(await api.list(), (dto) => dto.items.map(to${Entity})),
});
`,

  [`data/__tests__/${kebab}-repository.test.ts`]: `import { createTestContainer, HttpResponse, http, server, setupMockServer } from '@/test';

setupMockServer();

describe('${kebab} repository', () => {
  it('maps the API list to domain items', async () => {
    server.use(
      http.get('*/${kebab}', () => HttpResponse.json({ items: [{ id: 7, name: 'Seven' }] })),
    );
    const { ${camel} } = createTestContainer();
    await expect(${camel}.list()).resolves.toEqual({
      ok: true,
      value: [{ id: '7', name: 'Seven' }],
    });
  });

  it('reports server errors as AppError', async () => {
    server.use(http.get('*/${kebab}', () => HttpResponse.json({}, { status: 503 })));
    const { ${camel} } = createTestContainer();
    const result = await ${camel}.list();
    expect(!result.ok && result.error.kind).toBe('server');
  });
});
`,

  'presentation/query-keys.ts': `import { QUERY_ROOTS } from '@/core/query';

export const ${camel}Keys = {
  all: () => [QUERY_ROOTS.${camel}] as const,
  list: () => [...${camel}Keys.all(), 'list'] as const,
};
`,

  [`presentation/hooks/use-${entityKebab}-list.ts`]: `import { useQuery } from '@tanstack/react-query';

import { useUseCases } from '@/composition';
import { unwrap } from '@/core/query';

import { ${camel}Keys } from '../query-keys';

export const use${Entity}List = () => {
  const { ${camel} } = useUseCases();
  return useQuery({
    queryKey: ${camel}Keys.list(),
    queryFn: () => unwrap(${camel}.list()),
  });
};
`,

  [`presentation/screens/${Pascal}Screen.tsx`]: `import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useErrorMessage } from '@/core/error';
import { EmptyState, ErrorView, ListRow, Screen, Skeleton } from '@/design-system';
import { ScreenHeader } from '@/shared';

import { use${Entity}List } from '../hooks/use-${entityKebab}-list';

const SKELETON_ROWS = 4;

export function ${Pascal}Screen() {
  const { t } = useTranslation('${camel}');
  const { t: tc } = useTranslation();
  const { t: te } = useTranslation('errors');
  const errorMessage = useErrorMessage();
  const list = use${Entity}List();

  const body = (() => {
    if (list.isPending) {
      return (
        <View style={styles.list} testID="${kebab}-loading">
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <Skeleton key={i} height={56} radius="md" />
          ))}
        </View>
      );
    }
    if (list.isError) {
      return (
        <ErrorView
          title={te('title')}
          message={errorMessage(list.error)}
          retryLabel={tc('retry')}
          onRetry={() => void list.refetch()}
          testID="${kebab}-error"
        />
      );
    }
    if (list.data.length === 0) {
      return <EmptyState title={t('empty')} message={t('emptyMessage')} testID="${kebab}-empty" />;
    }
    return (
      <View style={styles.list}>
        {list.data.map((item) => (
          <ListRow key={item.id} title={item.name} testID={\`${kebab}-\${item.id}\`} />
        ))}
      </View>
    );
  })();

  return (
    <View style={styles.root}>
      <ScreenHeader title={t('title')} subtitle={t('subtitle')} />
      <Screen refreshing={list.isRefetching} onRefresh={() => void list.refetch()}>
        {body}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1 },
  list: { gap: theme.space[10] },
}));
`,

  [`presentation/__tests__/${Pascal}Screen.test.tsx`]: `import { fireEvent, screen } from '@testing-library/react-native';

import { i18n } from '@/core/i18n';
import { HttpResponse, http, renderWithProviders, server, setupMockServer } from '@/test';

import { ${Pascal}Screen } from '../screens/${Pascal}Screen';

setupMockServer();

const t = i18n.getFixedT(null, '${camel}');

describe('${Pascal}Screen', () => {
  it('lists the items', async () => {
    server.use(
      http.get('*/${kebab}', () => HttpResponse.json({ items: [{ id: '1', name: 'First' }] })),
    );
    await renderWithProviders(<${Pascal}Screen />);
    expect(await screen.findByText('First')).toBeOnTheScreen();
  });

  it('shows the empty state', async () => {
    server.use(http.get('*/${kebab}', () => HttpResponse.json({ items: [] })));
    await renderWithProviders(<${Pascal}Screen />);
    expect(await screen.findByText(t('empty'))).toBeOnTheScreen();
  });

  it('shows an error and retries', async () => {
    server.use(http.get('*/${kebab}', () => HttpResponse.json({}, { status: 503 })));
    await renderWithProviders(<${Pascal}Screen />);
    expect(await screen.findByTestId('${kebab}-error')).toBeOnTheScreen();

    server.use(
      http.get('*/${kebab}', () => HttpResponse.json({ items: [{ id: '1', name: 'Back' }] })),
    );
    await fireEvent.press(screen.getByText(i18n.t('retry')));
    expect(await screen.findByText('Back')).toBeOnTheScreen();
  });
});
`,

  'presentation/index.ts': `export { use${Entity}List } from './hooks/use-${entityKebab}-list';
export { ${Pascal}Screen } from './screens/${Pascal}Screen';
`,

  'di.ts': `import type { Infrastructure } from '@/core/di';

import { create${Pascal}Api } from './data/${kebab}-api';
import { create${Pascal}Repository } from './data/${kebab}-repository-impl';
import { create${Pascal}UseCases } from './domain';

/** Wires the feature's data layer to its use cases. Called once by the composition root. */
export const create${Pascal}Module = (infra: Infrastructure) =>
  create${Pascal}UseCases(create${Pascal}Repository(create${Pascal}Api(infra.http)));

export type ${Pascal}Module = ReturnType<typeof create${Pascal}Module>;
`,

  'index.ts': `/** Public API of the ${kebab} feature (routes and other features import only this file). */
export { ${Pascal}Screen, use${Entity}List } from './presentation';
export type { ${Entity} } from './domain';
export type { ${Pascal}Module } from './di';
`,
};

// ---------------------------------------------------------------- wiring edits
const edits = [];
/** Inserts `text` before the first match of `anchor` (string or RegExp) in `file`. */
const insertBefore = (file, anchor, text) => edits.push({ file, anchor, text });

insertBefore('src/core/query/keys.ts', '} as const;', `  ${camel}: '${camel}',\n`);

insertBefore(
  'src/composition/container.ts',
  /\n\/\*\*\n \* Composition root/,
  `import { create${Pascal}Module } from '@/features/${kebab}/di';\n`,
);
insertBefore(
  'src/composition/container.ts',
  /\n\}\);\n\nexport type Container/,
  `\n  ${camel}: create${Pascal}Module(infra),`,
);

const title = words.map(cap).join(' ');
insertBefore(
  'src/core/i18n/locales/vi.ts',
  /\n\} as const;\s*$/,
  `\n  ${camel}: {\n    title: '${title}',\n    subtitle: '',\n    empty: 'Chưa có dữ liệu',\n    emptyMessage: 'Mục mới sẽ hiện ở đây.',\n  },`,
);
insertBefore(
  'src/core/i18n/locales/en.ts',
  /\n\};\s*$/,
  `\n  ${camel}: {\n    title: '${title}',\n    subtitle: '',\n    empty: 'Nothing here yet',\n    emptyMessage: 'New items will show up here.',\n  },`,
);

const routeFile = route ? join('src/app', `${route}.tsx`) : null;
if (routeFile && existsSync(join(ROOT, routeFile))) fail(`${routeFile} already exists`);

// ---------------------------------------------------------------- apply
const touched = [];
const write = (path, content) => {
  touched.push(relative(ROOT, path));
  if (dryRun) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

for (const [path, content] of Object.entries(files)) write(join(FEATURE, path), content);

const pending = new Map();
for (const { file, anchor, text } of edits) {
  const source = pending.get(file) ?? readFileSync(join(ROOT, file), 'utf8');
  const at = typeof anchor === 'string' ? source.indexOf(anchor) : source.search(anchor);
  if (at === -1) fail(`could not find the insertion point in ${file}; wire it up by hand`);
  pending.set(file, source.slice(0, at) + text + source.slice(at));
}
for (const [file, content] of pending) write(join(ROOT, file), content);

if (routeFile)
  write(
    join(ROOT, routeFile),
    `export { ${Pascal}Screen as default } from '@/features/${kebab}';\n`,
  );

process.stdout.write(
  `${dryRun ? 'Would write' : 'Wrote'}:\n${touched.map((f) => `  ${f}`).join('\n')}\n`,
);
if (dryRun) process.exit(0);

execSync(`npx eslint --fix --no-warn-ignored ${touched.map((f) => `"${f}"`).join(' ')}`, {
  stdio: 'inherit',
});

process.stdout.write(`
Next steps (docs/ADD_FEATURE.md):
  1. Add the endpoint to the mock API (src/mocks/handlers.ts) and real fields to the DTO/entity.
  2. Translate the '${camel}' namespace in src/core/i18n/locales/{vi,en}.ts.
  3. ${routeFile ? `Register the route (tab / stack screen) that contains ${routeFile}.` : 'Add a route file re-exporting the screen (--route) and register it in its layout.'}
  4. npm run typegen && npm run typecheck && npm test
`);
