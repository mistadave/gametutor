// Proves that scripts/check-architecture.mjs reports each broken module rule.
// Every test builds a small example folder and runs the script on it as a child process.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-architecture.mjs');

/** Writes the files below src/app of a new folder and runs the check from that folder. */
function check(files, args = []) {
  const root = mkdtempSync(join(tmpdir(), 'check-architecture-'));
  try {
    mkdirSync(join(root, 'src/app'), { recursive: true });
    for (const [name, content] of Object.entries(files)) {
      const path = join(root, 'src/app', name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, content);
    }
    const run = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: root, encoding: 'utf8' });
    const lines = run.stdout.split('\n').filter(Boolean);
    return { status: run.status, lines, output: run.stdout + run.stderr };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const component = (body) =>
  `import { Component } from '@angular/core';\n\n@Component({\n  selector: 'app-x',\n${body}\n})\nexport class XComponent {}\n`;

/** A small app that keeps every rule, with look-alikes that must not be reported. */
const CLEAN = {
  'app.component.ts': component("  templateUrl: './app.component.html',"),
  'app.component.html': '<a href="#main">Skip</a>\n<!-- <button>not real</button> -->\n<main id="main"></main>\n',
  'app.routes.ts': [
    "import { Routes } from '@angular/router';",
    '',
    'export const routes: Routes = [',
    "  { path: 'games', loadChildren: () => import('./catalogue').then((m) => m.ROUTES) },",
    "  { path: '**', loadComponent: () => import('./not-found/not-found.component') },",
    '];',
    '',
  ].join('\n'),
  'not-found/not-found.component.ts':
    "import { X } from '../shared/ui/button/button.component';\nimport { Y } from '../catalogue/index';\n",
  'core/data.service.ts': [
    "import { createClient } from '@supabase/supabase-js';",
    "import { Router } from '@angular/router';",
    "import { helper } from '@shared/helper';",
    '',
  ].join('\n'),
  'shared/helper.ts': "// Never import from '@core/data.service' here.\nexport const helper = 'NgModule, standalone: false';\n",
  'shared/ui/input/input.component.ts': component(
    '  template: \'<input /><select></select><textarea></textarea><button type="button">x</button>\',',
  ),
  'catalogue/index.ts': "export { ROUTES } from './routes';\n",
  'catalogue/routes.ts': [
    "import { DataService } from '@core/data.service';",
    "import { helper } from '@shared/helper';",
    "import { PageComponent } from './pages/page.component';",
    "const address = 'https://example.org/*'; // not a comment start",
    '',
  ].join('\n'),
  'catalogue/pages/page.component.ts': component(
    [
      "  templateUrl: './page.component.html',",
      '  styles: `',
      '    :host {',
      '      color: var(--color-text);',
      '    }',
      '  `,',
    ].join('\n'),
  ),
  'catalogue/pages/page.component.html': [
    '<button appButton type="button" [disabled]="count > 0">Reload</button>',
    '<button',
    '  type="button"',
    '  appFilterButton',
    '>',
    '  RPG',
    '</button>',
    '<div [style.--tile-color]="color"></div>',
    '',
  ].join('\n'),
  'catalogue/pages/page.component.scss': [
    "@use 'mixins' as *;",
    '',
    '/* Not #fff, 12px or Arial. */',
    '#add:hover,',
    '#main {',
    '  // red: rgb(1, 2, 3)',
    '  margin: 0 auto calc(var(--space-md) * -1);',
    '  width: min(100%, var(--width));',
    '  font: inherit;',
    '  font-family: var(--font-body);',
    '  animation-delay: 900ms;',
    '  line-height: 1.5;',
    '  height: 100vh;',
    '}',
    '',
  ].join('\n'),
  'catalogue/pages/page.component.spec.ts': component(
    '  template: \'<input /><button type="button">Plain test host</button>\',',
  ),
};

test('a clean folder passes and reports the number of files', () => {
  const run = check(CLEAN);

  assert.equal(run.status, 0, run.output);
  assert.deepEqual(run.lines, [`Checked ${Object.keys(CLEAN).length} files, 0 problems`]);
});

test('the source folder can be given as an argument', () => {
  const run = check({ 'other/a.ts': 'export const a = 1;\n' }, ['src']);

  assert.equal(run.status, 0, run.output);
  assert.deepEqual(run.lines, ['Checked 1 files, 0 problems']);
});

test('a folder without any source file fails', () => {
  const run = check({ 'readme.md': '# nothing to check\n' });

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /Checked 0 files/);
});

test('a source folder that does not exist fails', () => {
  const run = check({}, ['src/nowhere']);

  assert.equal(run.status, 1, run.output);
  assert.match(run.output, /src\/nowhere/);
});

// Each example breaks one rule once: [rule, what it shows, file, content, line].
const BREAKING = [
  ['R1', 'shared imports core', 'shared/a.ts', "\nimport { x } from '@core/x';\n", 2],
  ['R1', 'shared imports a feature', 'shared/ui/a.ts', "import { x } from '../../catalogue';\n", 1],
  ['R1', 'shared imports the shell', 'shared/a.ts', "export * from '../app.routes';\n", 1],
  ['R1', 'shared imports the router', 'shared/a.ts', "import {\n  RouterLink,\n} from '@angular/router';\n", 3],
  ['R1', 'shared imports Supabase', 'shared/a.ts', "const c = () => import('@supabase/supabase-js');\n", 1],
  ['R2', 'core imports a feature', 'core/a.ts', "import { ROUTES } from '../catalogue';\n", 1],
  ['R2', 'core imports the shell', 'core/a.ts', "import type { X } from '../not-found/x';\n", 1],
  ['R2', 'a feature imports the shell', 'catalogue/a.ts', "import { AppComponent } from '../app.component';\n", 1],
  ['R3', 'the shell reaches into a feature', 'app.routes.ts', "const p = () => import('./catalogue/pages/page');\n", 1],
  ['R3', 'a feature reaches into another', 'links/a.ts', "import { x } from '../catalogue/model/game';\n", 1],
  ['R3', 'a path from the project root', 'links/a.ts', "import { x } from 'src/app/catalogue/model/game';\n", 1],
  ['R4', 'a hex colour', 'catalogue/a.scss', ':host {\n  color: #FFF;\n}\n', 2],
  ['R4', 'an rgb colour', 'catalogue/a.scss', 'a {\n  box-shadow: 0 0 rgb(0 0 0 / 50%);\n}\n', 2],
  ['R4', 'an hsl colour', 'shared/ui/a.scss', 'a { background: hsla(0, 0%, 0%, 1) }\n', 1],
  ['R4', 'a px length', 'app.component.scss', 'a {\n  b {\n    margin: 0 -4px;\n  }\n}\n', 3],
  ['R4', 'a rem length in a media query', 'catalogue/a.scss', '@media (min-width: 40rem) {\n  a {\n    display: none;\n  }\n}\n', 1],
  ['R4', 'an em length', 'catalogue/a.scss', '$gap: .5em;\n', 1],
  ['R4', 'a literal font family', 'catalogue/a.scss', "a {\n  font-family: 'Courier New', monospace;\n}\n", 2],
  ['R4', 'a literal font as fallback', 'catalogue/a.scss', 'a {\n  font-family: var(--font-body, Arial);\n}\n', 2],
  ['R4', 'a family in the font shorthand', 'catalogue/a.scss', 'a {\n  font: bold 100% sans-serif;\n}\n', 2],
  [
    'R4',
    'an inline style',
    'catalogue/a.component.ts',
    component("  styles: `\n    :host {\n      gap: 8px;\n    }\n  `,"),
    7,
  ],
  ['R4', 'inline styles in a list', 'catalogue/a.component.ts', component("  styles: ['a { color: #000000 }'],"), 5],
  ['R4', 'a style attribute', 'catalogue/a.component.html', '<p\n  style="color: #c00"\n>x</p>\n', 2],
  ['R5', 'a button without the directive', 'catalogue/a.component.html', '<div>\n  <button type="button" title="appButton">x</button>\n</div>\n', 2],
  ['R5', 'an input', 'catalogue/a.component.html', '<input type="search" />\n', 1],
  ['R5', 'a select', 'shared/a.component.html', '\n<select></select>\n', 2],
  ['R5', 'a textarea', 'app.component.html', '<textarea></textarea>\n', 1],
  [
    'R5',
    'a button in an inline template',
    'not-found/a.component.ts',
    component('  template: `\n    <button (click)="go(1 > 0)">x</button>\n  `,'),
    6,
  ],
  ['R6', 'an NgModule', 'catalogue/a.module.ts', "import { NgModule } from '@angular/core';\n\n@NgModule({})\nexport class AModule {}\n", 3],
  ['R6', 'a component that is not standalone', 'catalogue/a.component.ts', component('  standalone: false,'), 5],
  [
    'R6',
    'Eager change detection, also in a spec file',
    'catalogue/a.component.spec.ts',
    component('  changeDetection: ChangeDetectionStrategy.Eager,'),
    5,
  ],
  ['R6', 'the old name of Eager', 'core/a.ts', 'const s = ChangeDetectionStrategy.Default;\n', 1],
];

for (const [rule, what, file, content, line] of BREAKING) {
  test(`${rule} reports ${what}`, () => {
    const run = check({ [file]: content });

    assert.equal(run.status, 1, run.output);
    assert.equal(run.lines.length, 2, run.output);
    assert.ok(run.lines[0].startsWith(`src/app/${file}:${line}: ${rule} `), run.output);
    assert.equal(run.lines[1], 'Checked 1 files, 1 problem');
  });
}

test('R5 reports each of two equal controls in its own line', () => {
  const run = check({ 'catalogue/a.component.html': '<input />\n<hr>\n<input />\n' });

  assert.deepEqual(
    run.lines.slice(0, -1).map((line) => line.split(':')[1]),
    ['1', '3'],
    run.output,
  );
});
