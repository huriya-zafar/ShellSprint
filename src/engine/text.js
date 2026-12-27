import { get, read, can } from './fs.js';

const split = (text) => (text ? text.replace(/\n$/, '').split('\n') : []);
const join = (lines) => (lines.length ? lines.join('\n') + '\n' : '');

export function input(s, cmd, args, stdin) {
  if (args.length) return args.map((a) => read(s, cmd, a)).join('');
  if (stdin === null) throw new Error(`${cmd}: name a file or pipe text into it`);
  return stdin;
}

const ends = (cmd) => (s, f, args, out, now, stdin) => {
  const n = f.has('n') ? Number(f.get('n')) : 10;
  if (!Number.isInteger(n) || n < 0) throw new Error(`${cmd}: invalid line count`);
  if (args.length > 1) throw new Error(`${cmd}: one file at a time in this simulator`);
  const lines = split(input(s, cmd, args, stdin));
  return join(cmd === 'head' ? lines.slice(0, n) : lines.slice(Math.max(0, lines.length - n)));
};

const grep = (cmd) => (s, f, [pattern, ...paths], out, now, stdin) => {
  if (pattern === undefined) throw new Error(`${cmd}: missing pattern`);
  // Basic grep treats + ? | ( ) { } as ordinary characters.
  const source = cmd === 'grep' ? pattern.replace(/[+?|(){}]/g, '\\$&') : pattern;
  let regex;
  try { regex = new RegExp(source, f.has('i') ? 'i' : ''); } catch { throw new Error(`${cmd}: invalid pattern`); }
  const sources = [];
  const walk = (path, node) => {
    if (!can(s, node, 4)) out.push(`${cmd}: ${path}: Permission denied`);
    else if (node.type === 'file') sources.push([path, node.content]);
    else if (!f.has('r')) out.push(`${cmd}: ${path}: Is a directory`);
    else for (const [name, child] of node.children) walk(`${path}/${name}`, child);
  };
  if (!paths.length && f.has('r')) paths = ['.'];
  for (const p of paths) walk(p, get(s, cmd, p).node);
  if (!paths.length) sources.push(['', input(s, cmd, [], stdin)]);
  const named = paths.length > 1 || f.has('r');
  return join(sources.flatMap(([path, text]) => {
    const prefix = named ? `${path}:` : '';
    const hits = split(text).map((line, i) => [line, i + 1]).filter(([line]) => regex.test(line) !== f.has('v'));
    if (f.has('c')) return [prefix + hits.length];
    return hits.map(([line, number]) => prefix + (f.has('n') ? `${number}:` : '') + line);
  }));
};

const def = (syntax, flags, limit, fn, type = 'F', values = '') => ({ syntax, flags, limit, fn, type, values });

export const TEXT_COMMANDS = {
  head: def('head [-n N] [file]', 'n', 'One file. No byte mode.', ends('head'), 'F', 'n'),
  tail: def('tail [-n N] [file]', 'n', 'One file. No -f.', ends('tail'), 'F', 'n'),
  sort: def('sort [-rnu] [file]', 'rnu', 'Orders by character code. No key fields.', (s, f, args, o, now, stdin) => {
    let lines = split(input(s, 'sort', args, stdin));
    lines.sort(f.has('n') ? (a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) : undefined);
    if (f.has('u')) lines = lines.filter((l, i) => !i || (f.has('n') ? (parseFloat(l) || 0) !== (parseFloat(lines[i - 1]) || 0) : l !== lines[i - 1]));
    return join(f.has('r') ? lines.reverse() : lines);
  }),
  uniq: def('uniq [-cdu] [file]', 'cdu', 'Compares adjacent lines only. No output file.', (s, f, args, o, now, stdin) => {
    const groups = [];
    for (const line of split(input(s, 'uniq', args, stdin))) {
      if (groups.at(-1)?.[0] === line) groups.at(-1)[1]++;
      else groups.push([line, 1]);
    }
    return join(groups.filter(([, n]) => (!f.has('d') || n > 1) && (!f.has('u') || n === 1))
      .map(([line, n]) => (f.has('c') ? `${String(n).padStart(7)} ${line}` : line)));
  }),
  wc: def('wc [-lwc] [file]', 'lwc', 'No -L. Several files are counted together.', (s, f, args, o, now, stdin) => {
    const text = input(s, 'wc', args, stdin);
    const counts = { l: text.split('\n').length - 1, w: text.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(text).length };
    const shown = ['l', 'w', 'c'].filter((k) => !f.size || f.has(k)).map((k) => counts[k]);
    return [...shown, ...(args.length === 1 ? args : [])].join(' ') + '\n';
  }),
  grep: def('grep [-invcr] pattern [file...]', 'invcr', 'Uses JavaScript patterns, which differ from GNU grep.', grep('grep'), 'P'),
  egrep: def('egrep [-invcr] pattern [file...]', 'invcr', 'JavaScript patterns. On real Linux prefer grep -E.', grep('egrep'), 'P'),
  whoami: def('whoami', '', 'Virtual user.', (s) => `${s.user}\n`),
  id: def('id [user]', '', 'Virtual users only. No options.', (s, f, args) => {
    if (args.length > 1) throw new Error('id: give at most one user name');
    const name = args[0] ?? s.user;
    if (!s.users.has(name)) throw new Error(`id: '${name}': no such user`);
    const { uid, groups } = s.users.get(name);
    const tag = (g) => `${s.groups.get(g)}(${g})`;
    return `uid=${uid}(${name}) gid=${tag(groups[0])} groups=${groups.map(tag).join(',')}\n`;
  }),
  hostname: def('hostname', '', 'Read only.', () => 'shellsprint\n'),
  uname: def('uname [-asr]', 'asr', 'Fictional kernel.', (s, f) =>
    (f.has('a') ? 'Linux shellsprint 6.0.0-sim x86_64 GNU/Linux' : [f.has('s') || !f.size ? 'Linux' : '', f.has('r') ? '6.0.0-sim' : ''].filter(Boolean).join(' ')) + '\n'),
  history: def('history [-c]', 'c', 'Current session only.', (s, f) => {
    if (f.has('c')) { s.history = []; return ''; }
    return join(s.history.map((line, i) => `${String(i + 1).padStart(5)}  ${line}`));
  }),
};
