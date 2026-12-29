import { get, read, can, modeOf } from './fs.js';
import { input } from './text.js';

const bytes = (n) => (n.type === 'dir' ? 4096 : new TextEncoder().encode(n.content).length);
const lines = (list) => (list.length ? list.join('\n') + '\n' : '');
const def = (syntax, flags, limit, fn, type = 'F', raw = false) => ({ syntax, flags, limit, fn, type, raw });

function* walk(s, path, node) {
  yield [path, node];
  if (node.type === 'dir' && can(s, node, 4)) for (const name of [...node.children.keys()].sort()) yield* walk(s, `${path.replace(/\/$/, '')}/${name}`, node.children.get(name));
}
function two(s, cmd, args) {
  if (args.length !== 2) throw new Error(`${cmd}: needs exactly two files`);
  return args.map((a) => read(s, cmd, a));
}

function diff(s, f, args) {
  const [a, b] = two(s, 'diff', args).map((t) => (t ? t.replace(/\n$/, '').split('\n') : []));
  if (a.join('\n') === b.join('\n')) return '';
  if (a.length * b.length > 250000) throw new Error('diff: files are too large for this simulator');
  const common = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
  const ops = [];
  for (let i = 0, j = 0; i < a.length || j < b.length;) {
    if (i < a.length && j < b.length && a[i] === b[j]) { ops.push([' ', a[i], i++, j++]); }
    else if (i < a.length && (j === b.length || common[i + 1][j] >= common[i][j + 1])) ops.push(['-', a[i], i++, j]);
    else ops.push(['+', b[j], i, j++]);
  }
  if (f.has('u')) return lines([`--- ${args[0]}`, `+++ ${args[1]}`, `@@ -${a.length ? 1 : 0},${a.length} +${b.length ? 1 : 0},${b.length} @@`, ...ops.map(([k, t]) => k + t)]);
  const out = [];
  const range = (from, count) => (count > 1 ? `${from + 1},${from + count}` : `${from + 1}`);
  for (let k = 0; k < ops.length; k++) {
    if (ops[k][0] === ' ') continue;
    const [, , i, j] = ops[k];
    const del = [], add = [];
    for (; k < ops.length && ops[k][0] !== ' '; k++) (ops[k][0] === '-' ? del : add).push(ops[k][1]);
    out.push(!del.length ? `${i}a${range(j, add.length)}` : !add.length ? `${range(i, del.length)}d${j}` : `${range(i, del.length)}c${range(j, add.length)}`,
      ...del.map((t) => `< ${t}`), ...(del.length && add.length ? ['---'] : []), ...add.map((t) => `> ${t}`));
  }
  return lines(out);
}

function find(s, f, args) {
  const roots = [], tests = [];
  let i = 0;
  while (i < args.length && !args[i].startsWith('-')) roots.push(args[i++]);
  for (; i < args.length; i += 2) {
    const [option, value] = [args[i], args[i + 1]];
    if (!['-name', '-type', '-size'].includes(option)) throw new Error(`find: ${option} is not supported in this simulator`);
    if (value === undefined) throw new Error(`find: ${option} needs a value`);
    if (option === '-name') {
      const pattern = new RegExp('^' + value.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
      tests.push((path) => pattern.test(path.split('/').filter(Boolean).at(-1) ?? '/'));
    } else if (option === '-type') {
      if (value !== 'f' && value !== 'd') throw new Error('find: -type takes f or d');
      tests.push((path, n) => (n.type === 'dir') === (value === 'd'));
    } else {
      const match = /^([+-]?)(\d+)([ck])$/.exec(value);
      if (!match) throw new Error('find: -size takes a number ending in c or k');
      const [, sign, count, unit] = match;
      tests.push((path, n) => {
        const size = unit === 'c' ? bytes(n) : Math.ceil(bytes(n) / 1024);
        return sign === '+' ? size > +count : sign === '-' ? size < +count : size === +count;
      });
    }
  }
  return lines((roots.length ? roots : ['.']).flatMap((root) =>
    [...walk(s, root, get(s, 'find', root).node)].filter(([p, n]) => tests.every((t) => t(p, n))).map(([p]) => p)));
}

function calendar(month, year) {
  const date = new Date(Date.UTC(2000, month, 1));
  date.setUTCFullYear(year);
  const first = date.getUTCDay();
  date.setUTCMonth(month + 1, 0);
  const cells = [...Array(first).fill('  '), ...Array.from({ length: date.getUTCDate() }, (_, i) => String(i + 1).padStart(2))];
  const name = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month];
  const title = `${name} ${year}`;
  const rows = [title.padStart(Math.floor((20 + title.length) / 2)), 'Su Mo Tu We Th Fr Sa'];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7).join(' '));
  return rows.join('\n') + '\n';
}
function cal(s, f, args, o, now) {
  if (args.length > 2 || args.some((a) => !/^\d+$/.test(a))) throw new Error('cal: use cal, cal YEAR or cal MONTH YEAR');
  const today = new Date(now);
  const year = args.length ? +args.at(-1) : today.getUTCFullYear();
  if (year < 1 || year > 9999) throw new Error('cal: year must be 1 to 9999');
  if (args.length === 1) return Array.from({ length: 12 }, (_, m) => calendar(m, year)).join('\n');
  const month = args.length ? +args[0] : today.getUTCMonth() + 1;
  if (month < 1 || month > 12) throw new Error('cal: month must be 1 to 12');
  return calendar(month - 1, year);
}

// A small parser for arithmetic. Nothing is ever evaluated as JavaScript.
function calculate(text, scale) {
  const tokens = text.match(/\d+(\.\d+)?|\.\d+|\S/g) ?? [];
  let i = 0;
  const fail = () => { throw new Error('bc: syntax error'); };
  const cut = (x) => Math.trunc(Number((x * 10 ** scale).toPrecision(15))) / 10 ** scale;
  let divided = false;
  const primary = () => {
    const t = tokens[i++];
    if (t === '-') return -primary();
    if (t === '(') { const v = sum(); if (tokens[i++] !== ')') fail(); return v; }
    return /^[\d.]/.test(t ?? '') && t !== '.' ? Number(t) : fail();
  };
  const power = () => {
    const base = primary();
    if (tokens[i] !== '^') return base;
    i++;
    const exp = power();
    if (!Number.isInteger(exp)) throw new Error('bc: the exponent must be a whole number');
    return base ** exp;
  };
  const product = () => {
    let v = power();
    while (['*', '/', '%'].includes(tokens[i])) {
      const op = tokens[i++], r = power();
      if (op !== '*' && r === 0) throw new Error('bc: divide by zero');
      if (op === '*') v *= r;
      else if (op === '/') { v = cut(v / r); divided = true; }
      else v -= cut(v / r) * r;
    }
    return v;
  };
  const sum = () => {
    let v = product();
    while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + product() : v - product();
    return v;
  };
  const value = sum();
  if (i !== tokens.length) fail();
  if (!(Math.abs(value) <= Number.MAX_SAFE_INTEGER)) throw new Error('bc: number too large');
  const shown = divided && value ? value.toFixed(scale) : String(Number(value.toPrecision(15)));
  return shown.replace(/^(-?)0\./, '$1.');
}
function bc(s, f, args, o, now, stdin) {
  let scale = 0;
  const results = [];
  for (const statement of input(s, 'bc', args, stdin).split(/[;\n]/).map((t) => t.trim()).filter(Boolean)) {
    const set = /^scale\s*=\s*(\d+)$/.exec(statement);
    if (set) { if (+set[1] > 10) throw new Error('bc: scale can be at most 10'); scale = +set[1]; }
    else results.push(calculate(statement, scale));
  }
  return lines(results);
}

const ABOUT = Object.fromEntries('pwd:print the current directory|ls:list files|cd:change directory|mkdir:make directories|rmdir:remove empty directories|rm:remove files|touch:create files or update times|cp:copy files|mv:move or rename files|cat:print files|echo:print text|clear:clear the screen|head:show first lines|tail:show last lines|sort:sort lines|uniq:collapse repeated lines|wc:count lines, words and bytes|grep:search text|egrep:search with extended patterns|whoami:show the user name|id:show user and group numbers|hostname:show the machine name|uname:show system information|history:list earlier commands|cmp:compare two files byte by byte|diff:compare two files line by line|locate:find paths by name|find:search a directory tree|file:describe a file type|stat:show file details|which:show where a command is|man:show a command manual|uptime:show running time|cal:show a calendar|bc:calculate|chmod:change permissions|chown:change a file owner|chgrp:change a file group|useradd:create a user|usermod:change a user|userdel:delete a user|passwd:change a password (demonstration)|sudo:run a command as root'.split('|').map((x) => x.split(':')));

export const searchCommands = (registry) => ({
  cmp: def('cmp file1 file2', '', 'No options.', (s, f, args) => {
    const [a, b] = two(s, 'cmp', args).map((t) => new TextEncoder().encode(t));
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i])
      return `${args[0]} ${args[1]} differ: byte ${i + 1}, line ${a.slice(0, i).filter((c) => c === 10).length + 1}\n`;
    return a.length === b.length ? '' : `cmp: EOF on ${args[a.length < b.length ? 0 : 1]}\n`;
  }),
  diff: def('diff [-u] file1 file2', 'u', 'Files only. -u shows the whole file as context. Ignores a missing final newline.', diff, 'P'),
  locate: def('locate [-i] text', 'i', 'Searches the live virtual files, not a database.', (s, f, [text]) => {
    if (!text) throw new Error('locate: missing text to find');
    const fold = (t) => (f.has('i') ? t.toLowerCase() : t);
    return lines([...walk(s, '/', s.root)].map(([p]) => p).filter((p) => fold(p).includes(fold(text))));
  }, 'P'),
  find: def('find [path] [-name PAT] [-type f|d] [-size N(c|k)]', '', 'No -exec or -delete.', find, 'P', true),
  file: def('file path...', '', 'Recognises only directories, empty files and text.', (s, f, args) => {
    if (!args.length) throw new Error('file: missing operand');
    return lines(args.map((a) => {
      const { node } = get(s, 'file', a);
      const kind = node.type === 'dir' ? 'directory' : !node.content ? 'empty' : /[^\x00-\x7f]/.test(node.content) ? 'UTF-8 Unicode text' : 'ASCII text';
      return `${a}: ${kind}`;
    }));
  }, 'P'),
  stat: def('stat path...', '', 'Shorter layout.', (s, f, args) => {
    if (!args.length) throw new Error('stat: missing operand');
    return lines(args.map((a) => {
      const { node } = get(s, 'stat', a);
      return `File: ${a}\nSize: ${bytes(node)}\nType: ${node.type === 'dir' ? 'directory' : 'regular file'}\nAccess: ${modeOf(node).toString(8).padStart(4, '0')}\nOwner: ${node.owner ?? 'student'}:${node.group ?? node.owner ?? 'student'}\nModify: ${new Date(node.mtime).toISOString()}`;
    }));
  }),
  which: def('which command...', '', 'Looks in a virtual /usr/bin. Shell built-ins print nothing.', (s, f, args) => {
    if (!args.length) throw new Error('which: missing command name');
    return lines(args.filter((a) => Object.hasOwn(registry, a) && !['cd', 'history', 'exit'].includes(a)).map((a) => `/usr/bin/${a}`));
  }),
  man: def('man command', '', 'Short beginner pages.', (s, f, [name]) => {
    if (!name) throw new Error('What manual page do you want?');
    if (!Object.hasOwn(registry, name)) throw new Error(`No manual entry for ${name}`);
    return `NAME\n  ${name} - ${registry[name].about ?? ABOUT[name]}\nSYNOPSIS\n  ${registry[name].syntax}\nSIMULATOR LIMITS\n  ${registry[name].limit}\n`;
  }, 'P'),
  uptime: def('uptime', '', 'Fictional running time and load.', (s, f, args, o, now) =>
    ` ${new Date(now).toISOString().slice(11, 19)} up 2:15, 1 user, load average: 0.08, 0.03, 0.01\n`, 'S'),
  cal: def('cal [[month] year]', '', 'Gregorian calendar, UTC date.', cal),
  bc: def('echo "expression" | bc', '', 'Piped or file input. + - * / % ^, brackets and scale only.', bc, 'P'),
});
