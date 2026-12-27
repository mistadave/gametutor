// Checks the module rules (D-15 to D-20 of phase 1) that nobody can check by eye in every change.
//
//   node scripts/check-architecture.mjs [source folder, default src/app]
//
//   R1  shared/ imports nothing from core/, a feature, the shell, @angular/router or @supabase
//   R2  core/ imports no feature, and neither core/ nor a feature imports the shell
//   R3  a feature is imported from outside only through its index.ts
//   R4  component styles hold no colour, font family or length of their own: tokens and mixins only
//   R5  outside shared/ui/ a button has appButton or appFilterButton, and there are no form fields
//   R6  no NgModule, no standalone: false, no Eager change detection
//
// core/ and shared/ are layers. not-found/ and the files directly in the source folder are the
// shell. Every other folder is a feature. Spec files are exempt from R5 only.
//
// The script reads the text, it does not compile it. It does not see named colours such as `red`,
// values bound from a class (`[style.width.px]`) or paths built at run time.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const source = resolve(process.argv[2] ?? 'src/app');

const COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?)\(/i;
const LENGTH = /(?<![\w.$-])-?(?:\d*\.)?\d+(?:px|rem|em)(?![\w-])/i;
const FONT_FAMILY = /(?<![\w$-])font-family\s*:\s*([^;{}]*)/i;
const FONT = /(?<![\w$-])font\s*:\s*([^;{}]*)/i;
const GLOBAL_KEYWORDS = /!important|\b(?:inherit|initial|unset|revert-layer|revert)\b/gi;
const FONT_KEYWORDS = /\b(?:normal|italic|oblique|bolder|bold|lighter|small-caps)\b/gi;

// --- Reading ---------------------------------------------------------------------------------

/**
 * Blanks what must not be read, so that offsets and line numbers stay as they were.
 * `text` has no comments. `code` also has nothing inside strings and regular expressions.
 */
function mask(input, language) {
  const text = input.split('');
  const code = input.split('');
  const blank = (chars, from, to) => {
    for (let i = from; i < Math.min(to, chars.length); i++) {
      if (chars[i] !== '\n') chars[i] = ' ';
    }
  };
  // One entry per open `${` of a template literal: the number of braces open inside it.
  const interpolations = [];
  const startsRegex = (at) =>
    /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\b(?:return|typeof|case))\s*$/.test(
      code.slice(Math.max(0, at - 40), at).join(''),
    );

  let i = 0;
  while (i < input.length) {
    const char = input[i];
    const pair = input.slice(i, i + 2);
    const resumes = char === '}' && interpolations.at(-1) === 0;

    if (pair === '/*' || (pair === '//' && language !== 'css')) {
      const end = input.indexOf(pair === '/*' ? '*/' : '\n', i + 2);
      const to = end < 0 ? input.length : end + (pair === '/*' ? 2 : 0);
      blank(text, i, to);
      blank(code, i, to);
      i = to;
    } else if (char === "'" || char === '"' || char === '`' || resumes) {
      if (resumes) interpolations.pop();
      const quote = resumes ? '`' : char;
      let end = i + 1;
      while (end < input.length && input[end] !== quote) {
        if (quote === '`' && input.startsWith('${', end)) break;
        if (quote !== '`' && input[end] === '\n') break;
        end += input[end] === '\\' ? 2 : 1;
      }
      blank(code, i + 1, end);
      if (quote === '`' && input[end] === '$') {
        interpolations.push(0);
        end++;
      }
      i = end + 1;
    } else if (language === 'ts' && char === '/' && startsRegex(i)) {
      let end = i + 1;
      let inClass = false;
      while (end < input.length && input[end] !== '\n' && (inClass || input[end] !== '/')) {
        if (input[end] === '[') inClass = true;
        if (input[end] === ']') inClass = false;
        end += input[end] === '\\' ? 2 : 1;
      }
      blank(code, i + 1, end);
      i = end + 1;
    } else {
      if (interpolations.length && (char === '{' || char === '}')) {
        interpolations[interpolations.length - 1] += char === '{' ? 1 : -1;
      }
      i++;
    }
  }
  return { text: text.join(''), code: code.join('') };
}

/** The position of the bracket that closes the one at `open`. */
function closing(code, open) {
  const pairs = { '(': ')', '[': ']' };
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === code[open]) depth++;
    else if (code[i] === pairs[code[open]] && --depth === 0) return i;
  }
  return code.length;
}

/** The content of the string that starts with the quote at `start`. */
function stringAt({ text, code }, start) {
  const end = code.indexOf(code[start], start + 1);
  return { offset: start + 1, value: text.slice(start + 1, end < 0 ? text.length : end) };
}

/** The inline templates and styles of all components of a TypeScript file. */
function inlineParts(masked) {
  const { code } = masked;
  const parts = [];
  for (const component of code.matchAll(/@Component\s*\(/g)) {
    const open = component.index + component[0].length - 1;
    const metadata = code.slice(open, closing(code, open));
    for (const property of metadata.matchAll(/\b(styles|template)\s*:\s*/g)) {
      const start = open + property.index + property[0].length;
      const kind = property[1];
      if (/['"`]/.test(code[start])) {
        parts.push({ kind, ...stringAt(masked, start) });
      } else if (code[start] === '[') {
        const list = code.slice(start, closing(code, start));
        for (const string of list.matchAll(/(['"`])[^'"`]*\1/g)) {
          parts.push({ kind, ...stringAt(masked, start + string.index) });
        }
      }
    }
  }
  return parts;
}

// --- Imports (R1 to R3) ----------------------------------------------------------------------

/** `core`, `shared`, `shell` or the name of a feature. */
function areaOf(path) {
  const [first, ...rest] = path.split('/');
  if (first === 'core' || first === 'shared') return first;
  // A single name is a file directly in the source folder, unless it names a feature folder.
  const isRootFile = !rest.length && (first.includes('.') || existsSync(join(source, `${first}.ts`)));
  return first === 'not-found' || first === '' || isRootFile ? 'shell' : first;
}

const isFeature = (area) => !['core', 'shared', 'shell'].includes(area);

/** The imported path inside the source folder, or null for a package or anything outside. */
function targetOf(specifier, file) {
  let path;
  if (specifier.startsWith('.')) path = resolve(source, dirname(file), specifier);
  else if (/^@(?:core|shared)(?:\/|$)/.test(specifier)) path = resolve(source, specifier.slice(1));
  else if (specifier.startsWith('src/')) path = resolve(specifier);
  else return null;
  const inside = relative(source, path).split(sep).join('/');
  return inside === '..' || inside.startsWith('../') ? null : inside;
}

function importProblem(file, specifier) {
  const from = file.includes('/') ? areaOf(file) : 'shell';
  if (from === 'shared' && /^@(?:angular\/router|supabase)(?:\/|$)/.test(specifier)) {
    return ['R1', `shared/ must not import ${specifier}`];
  }
  const target = targetOf(specifier, file);
  if (target === null) return null;
  const to = areaOf(target);
  if (to === from) return null;
  if (from === 'shared') return ['R1', `shared/ must not import from core, a feature or the shell`];
  if (to === 'shell') return ['R2', `core/ and features must not import the shell`];
  if (from === 'core' && isFeature(to)) return ['R2', `core/ must not import a feature`];
  const behindIndex = target.split('/').slice(1).join('/');
  if (isFeature(to) && !['', 'index', 'index.ts'].includes(behindIndex)) {
    return ['R3', `import the feature "${to}" only through its index.ts`];
  }
  return null;
}

function checkImports(file, masked, report) {
  const { code } = masked;
  for (const found of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(?=['"`])/g)) {
    const { offset, value } = stringAt(masked, found.index + found[0].length);
    const problem = importProblem(file, value);
    if (problem) report(offset, ...problem);
  }
}

// --- Styles (R4) -----------------------------------------------------------------------------

/** What is left of a value after taking away tokens without fallback. */
function withoutTokens(value) {
  let rest = value;
  let before;
  do {
    before = rest;
    rest = rest.replace(/var\(\s*--[\w-]+\s*(?:,\s*)?\)/g, '');
  } while (rest !== before);
  return rest.replace(GLOBAL_KEYWORDS, '');
}

const hasOwnFamily = (value) => /[^\s,]/.test(withoutTokens(value));

const hasOwnShorthandFamily = (value) =>
  /[a-z"']/i.test(
    withoutTokens(value)
      .replace(FONT_KEYWORDS, '')
      .replace(/-?(?:\d*\.)?\d+(?:%|[a-z]+)?/gi, ''),
  );

function checkStyles(css, offset, language, report) {
  const masked = mask(css, language);
  // The braces of `#{...}` open no block.
  const unwrap = (value) => value.replace(/#\{([^{}]*)\}/g, '  $1 ');
  const text = unwrap(masked.text);
  for (const chunk of unwrap(masked.code).matchAll(/[^;{}]*[;{}]?/g)) {
    const value = text.slice(chunk.index, chunk.index + chunk[0].length);
    // Before a brace stands a selector, which may look like a colour (#add), or an at-rule.
    if (value.endsWith('{') && !value.trim().startsWith('@')) continue;
    const at = (found) => offset + chunk.index + found.index + found[0].search(/\S/);

    const colour = COLOUR.exec(value);
    if (colour) report(at(colour), 'R4', `colour ${colour[0]} instead of a token`);
    const length = LENGTH.exec(value);
    if (length) report(at(length), 'R4', `length ${length[0]} instead of a token`);
    const family = FONT_FAMILY.exec(value);
    if (family && hasOwnFamily(family[1])) {
      report(at(family), 'R4', 'font family instead of a token');
    }
    const font = FONT.exec(value);
    if (font && hasOwnShorthandFamily(font[1])) {
      report(at(font), 'R4', 'font family instead of a token');
    }
  }
}

// --- Templates (R4, R5) ----------------------------------------------------------------------

function checkTemplate(html, offset, rawControlsAllowed, report) {
  const markup = html.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));

  for (const style of markup.matchAll(/(?<=\s)style\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    const value = style[1] ?? style[2];
    const start = offset + style.index + style[0].length - value.length - 1;
    checkStyles(value, start, 'css', report);
  }
  if (rawControlsAllowed) return;

  const controls = /<(button|input|select|textarea)(?![\w-])((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  for (const match of markup.matchAll(controls)) {
    const [, tag, rest] = match;
    const names = [...rest.matchAll(/([^\s"'=/]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"']+))?/g)].map(
      (attribute) => attribute[1],
    );
    if (tag === 'button' && names.some((n) => n === 'appButton' || n === 'appFilterButton')) {
      continue;
    }
    const message =
      tag === 'button'
        ? 'button without appButton or appFilterButton'
        : `${tag} element outside shared/ui/`;
    report(offset + match.index, 'R5', message);
  }
}

// --- Files -----------------------------------------------------------------------------------

/** All problems of one file, with `file` relative to the source folder. */
function checkFile(file) {
  const content = readFileSync(join(source, file), 'utf8');
  const problems = [];
  const report = (offset, rule, message) => {
    const line = content.slice(0, offset).split('\n').length;
    problems.push({ line, rule, message });
  };
  const spec = file.endsWith('.spec.ts');
  const rawControlsAllowed = spec || file.startsWith('shared/ui/');

  if (file.endsWith('.scss')) {
    checkStyles(content, 0, 'scss', report);
  } else if (file.endsWith('.html')) {
    checkTemplate(content, 0, rawControlsAllowed, report);
  } else {
    const masked = mask(content, 'ts');
    checkImports(file, masked, report);
    for (const { kind, offset, value } of inlineParts(masked)) {
      if (kind === 'styles') checkStyles(value, offset, 'scss', report);
      else checkTemplate(value, offset, rawControlsAllowed, report);
    }
    const forbidden = [
      [/@NgModule\b/g, 'NgModule instead of standalone'],
      [/\bstandalone\s*:\s*false\b/g, 'standalone: false'],
      [/\bChangeDetectionStrategy\s*\.\s*(?:Eager|Default)\b/g, 'Eager change detection'],
    ];
    for (const [pattern, message] of forbidden) {
      for (const found of masked.code.matchAll(pattern)) report(found.index, 'R6', message);
    }
  }
  return problems.sort((a, b) => a.line - b.line);
}

if (!existsSync(source)) {
  console.error(`No source folder: ${relative(process.cwd(), source)}`);
  process.exit(1);
}

const files = readdirSync(source, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(?:ts|html|scss)$/.test(entry.name))
  .map((entry) => relative(source, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .sort();

let count = 0;
for (const file of files) {
  const path = relative(process.cwd(), join(source, file)).split(sep).join('/');
  for (const { line, rule, message } of checkFile(file)) {
    console.log(`${path}:${line}: ${rule} ${message}`);
    count++;
  }
}
console.log(`Checked ${files.length} files, ${count} problem${count === 1 ? '' : 's'}`);
if (!files.length) console.error('No source file was found, so nothing was checked.');
process.exitCode = count || !files.length ? 1 : 0;
