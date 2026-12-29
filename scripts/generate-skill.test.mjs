import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { performCompilation } from '@angular/compiler-cli';
import { generateSkill } from './generate-skill.mjs';

const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { version } = readJson('../projects/design-angular-kit/package.json');
const skill = generateSkill();
const chapter = (name, text = skill) => text.split(/^(?=##+ )/m).find(part => part.startsWith(`### ${name}\n`));

test('is a skill file for the current version', () => {
  assert.match(skill, /^---\nname: design-angular-kit\ndescription: .+\n---\n/);
  assert.ok(skill.includes(`# Design Angular Kit ${version}\n`));
});

test('describes the exported classes only', () => {
  assert.ok(chapter('ItAccordionComponent'));
  assert.ok(chapter('ItNotificationService'));
  // they are in the built .d.ts, but not in public_api.ts
  for (const name of ['ItTransferListComponent', 'ItNavscrollListItemComponent', 'TransferStore']) assert.ok(!skill.includes(name), name);
});

test('lists aliases, inherited and required inputs with the name used in the templates', () => {
  assert.match(chapter('ItBadgeDirective'), /^- `itBadge`: `BadgeColor \| undefined` — /m);
  assert.doesNotMatch(chapter('ItBadgeDirective'), /^- `color`/m);
  assert.match(chapter('ItAccordionComponent'), /^- `title` \(required\): `string`/m);
  assert.match(chapter('ItUploadFileListComponent'), /^- `label`: `string`/m); // `required: false`
  assert.match(chapter('ItAccordionComponent'), /^- `multi`: `boolean`/m); // from ItCollapseComponent
  assert.doesNotMatch(chapter('ItAccordionComponent'), /^- `id`/m); // listed once
  assert.match(chapter('Members of all components'), /^- `id`: `string`/m);
});

test('leaves out the members that applications cannot or should not use', () => {
  assert.doesNotMatch(skill, /`(_\w+|ng[A-Z]\w+|writeValue|registerOn\w+)\(/);
});

test('writes the types in full', () => {
  assert.match(chapter('ItAutocompleteComponent'), /^- `noResultsLabel`: `\(\) => string`/m);
  assert.match(skill, /^type IconName = .*'arrow-down' \| /m);
});

test('reports deprecations', () => {
  assert.match(chapter('ItListItemComponent'), /^- `avatar`: .*\*\*Deprecated\.\*\*/m);
});

test('follows the Angular compiler for aliases and signals', () => {
  const outDir = mkdtempSync(join(tmpdir(), 'skill-'));
  after(() => rmSync(outDir, { recursive: true }));
  const sources = fileURLToPath(new URL('generate-skill.fixture.ts', import.meta.url));
  const { diagnostics } = performCompilation({
    rootNames: [sources],
    options: {
      outDir,
      declaration: true,
      experimentalDecorators: true,
      strict: true,
      target: 9,
      module: 7,
      moduleResolution: 100,
      types: [],
    },
  });
  assert.deepEqual(
    diagnostics.map(({ messageText }) => messageText),
    []
  );

  const fixture = generateSkill({ sources, types: join(outDir, 'generate-skill.fixture.d.ts') });
  assert.equal(
    chapter('FixtureComponent', fixture).trim(),
    `### FixtureComponent

Selector: \`it-fixture\`

Inputs:

- \`title\`: \`string\`, default \`'none'\`
- \`compact\`: \`boolean\`, default \`false\`
- \`note\`: \`string\`, default \`'abc'\`
- \`size\`: \`number\`, default \`1\`
- \`code\` (required): \`number\`
- \`checked\`: \`boolean | undefined\`

Outputs:

- \`checkedChange\`: \`OutputEmitterRef<boolean | undefined>\`
- \`stored\`: \`OutputEmitterRef<number>\`
- \`closed\`: \`EventEmitter<string>\`

Methods:

- \`close(): void\` — Closes it`
  );
  assert.match(chapter('FixtureBase', fixture), /\n\nBase class, without selector\n\n.*\n\n- `heading` \(required\): `string`\n/);
  assert.match(fixture, /^- `fixture` \(`FixturePipe`\): `transform\(value: string\): string`$/m);
  assert.match(chapter('FixtureClassDirective', fixture), /^- `itFixtureClass`: `string`, default `''`$/m);
  assert.match(fixture, /^- `FixtureEmptyModule`: no exports$/m);
  assert.match(fixture, /^- `FixtureModule`: `FixtureComponent`, `FixturePipe`$/m);
});

test('refuses a build that does not have an exported class', () => {
  const sources = fileURLToPath(new URL('generate-skill.fixture.ts', import.meta.url));
  assert.throws(
    () => generateSkill({ sources, types: 'dist/design-angular-kit/types/design-angular-kit.d.ts' }),
    /FixtureComponent is not in the built library.*build:lib/
  );
});
