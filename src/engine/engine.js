import { HOME, dir, file, lookup, starterRoot } from './fs.js';

export function createState() {
  return { root: starterRoot(), cwd: HOME, oldcwd: null, pending: [] };
}
export const prompt = (s) => `student@shellsprint:${s.cwd.startsWith(HOME) ? '~' + s.cwd.slice(HOME.length) : s.cwd}$`;

function tokenize(line) {
  const words = [];
  let word = null, quote = null;
  for (const ch of line) {
    if (quote) { if (ch === quote) quote = null; else word += ch; }
    else if (ch === '"' || ch === "'") { quote = ch; word ??= ''; }
    else if (/\s/.test(ch)) { if (word !== null) words.push(word); word = null; }
    else if ('|<>*?;&$`\\'.includes(ch)) throw new Error(`shell: "${ch}" is not supported yet. Put it in quotes to use it as text.`);
    else word = (word ?? '') + ch;
  }
  if (quote) throw new Error('shell: missing closing quote');
  if (word !== null) words.push(word);
  return words;
}

const isInside = (path, parent) => path === parent || path.startsWith(parent === '/' ? '/' : parent + '/');

function get(s, cmd, path) {
  const found = lookup(s, path);
  if (found.error || !found.node) throw new Error(`${cmd}: ${path}: ${found.error ?? 'No such file or directory'}`);
  return found;
}

// Copies or moves src onto dst, merging directories for cp.
function place(cmd, src, dstParent, name) {
  const old = dstParent.children.get(name);
  if (old && old.type !== src.type) throw new Error(`${cmd}: cannot overwrite ${name}: types differ`);
  if (old?.type === 'dir') {
    if (cmd === 'mv' && old.children.size) throw new Error(`mv: ${name}: Directory not empty`);
    if (cmd === 'cp') { for (const [k, v] of src.children) place(cmd, v, old, k); return; }
  }
  dstParent.children.set(name, cmd === 'cp' ? structuredClone(src) : src);
}

function transfer(s, { cmd, from, to }) {
  const src = get(s, cmd, from);
  const dst = lookup(s, to);
  if (dst.error) throw new Error(`${cmd}: ${to}: ${dst.error}`);
  if (dst.path === src.path) throw new Error(`${cmd}: source and destination are the same`);
  if (src.node.type === 'dir' && isInside(dst.path, src.path)) throw new Error(`${cmd}: cannot put ${from} inside itself`);
  place(cmd, src.node, dst.parent, dst.name);
  if (cmd === 'mv') src.parent.children.delete(src.name);
}

function copyOrMove(cmd, s, flags, args, out) {
  if (args.length < 2) throw new Error(`${cmd}: needs a source and a destination`);
  const target = args.at(-1);
  const into = lookup(s, target).node?.type === 'dir';
  if (args.length > 2 && !into) throw new Error(`${cmd}: ${target} is not a directory`);
  for (const from of args.slice(0, -1)) {
    const src = get(s, cmd, from);
    if (cmd === 'cp' && src.node.type === 'dir' && !flags.has('r')) { out.push(`cp: ${from} is a directory (use -r)`); continue; }
    if (cmd === 'mv' && (!src.parent || isInside(s.cwd, src.path))) throw new Error(`mv: cannot move ${from}: it contains the current directory`);
    const to = into ? `${target}/${src.name}` : target;
    const exists = lookup(s, to).node;
    if (exists && flags.has('n')) continue;
    if (exists && flags.has('i')) s.pending.push({ cmd, from, to });
    else transfer(s, { cmd, from, to });
  }
}

function remove(s, { path }) {
  const t = get(s, 'rm', path);
  t.parent.children.delete(t.name);
}

function list(s, flags, args) {
  const row = (name, n) => {
    if (!flags.has('l')) return name;
    const bytes = n.type === 'dir' ? 4096 : new TextEncoder().encode(n.content).length;
    const shown = flags.has('h') && bytes >= 1024 ? `${(bytes / 1024).toFixed(1)}K` : bytes;
    return `${n.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'} student student ${String(shown).padStart(5)} ${new Date(n.mtime).toISOString().slice(0, 10)} ${name}`;
  };
  const blocks = [];
  const visit = (label, node, heading) => {
    const names = [...node.children.keys()].filter((k) => flags.has('a') || !k.startsWith('.')).sort();
    const rows = names.map((k) => row(k, node.children.get(k)));
    if (flags.has('a')) rows.unshift(row('.', node), row('..', node));
    blocks.push((heading ? `${label}:\n` : '') + rows.join(flags.has('l') ? '\n' : '  '));
    if (flags.has('R')) for (const k of names) if (node.children.get(k).type === 'dir') visit(`${label}/${k}`, node.children.get(k), true);
  };
  for (const a of args.length ? args : ['.']) {
    const { node } = get(s, 'ls', a);
    if (node.type === 'file') blocks.push(row(a, node));
    else visit(a, node, args.length > 1 || flags.has('R'));
  }
  return blocks.join('\n\n');
}

const need = (cmd, args) => { if (!args.length) throw new Error(`${cmd}: missing operand`); };
const def = (syntax, flags, limit, fn) => ({ syntax, flags, limit, fn });

export const COMMANDS = {
  pwd: def('pwd', '', 'No -P option.', (s) => s.cwd),
  ls: def('ls [-lahR] [path]', 'lahR', 'No colours. Permissions and owner are fixed for now.', list),
  cd: def('cd [dir | .. | ~ | -]', '', 'No CDPATH.', (s, f, [to = '~']) => {
    if (to === '-' && !s.oldcwd) throw new Error('cd: no previous directory');
    const t = get(s, 'cd', to === '-' ? s.oldcwd : to);
    if (t.node.type !== 'dir') throw new Error(`cd: ${to}: Not a directory`);
    [s.oldcwd, s.cwd] = [s.cwd, t.path];
    return to === '-' ? s.cwd : '';
  }),
  mkdir: def('mkdir [-p] dir...', 'p', 'No -m option.', (s, f, args, out, now) => {
    need('mkdir', args);
    for (const a of args) {
      const parts = a.split('/');
      const paths = f.has('p') ? parts.map((_, i) => parts.slice(0, i + 1).join('/') || '/') : [a];
      for (const p of paths) {
        const t = lookup(s, p);
        if (t.error) throw new Error(`mkdir: ${p}: ${t.error}`);
        if (!t.node) t.parent.children.set(t.name, dir([], now));
        else if (!f.has('p') || t.node.type !== 'dir') throw new Error(`mkdir: ${p}: File exists`);
      }
    }
  }),
  rmdir: def('rmdir dir...', '', 'No -p option.', (s, f, args) => {
    need('rmdir', args);
    for (const a of args) {
      const t = get(s, 'rmdir', a);
      if (t.node.type !== 'dir') throw new Error(`rmdir: ${a}: Not a directory`);
      if (t.node.children.size) throw new Error(`rmdir: ${a}: Directory not empty`);
      if (!t.parent || isInside(s.cwd, t.path)) throw new Error(`rmdir: ${a}: is in use`);
      t.parent.children.delete(t.name);
    }
  }),
  rm: def('rm [-rfi] path...', 'rfi', 'Virtual files only. -i asks once per named path.', (s, f, args, out) => {
    if (!f.has('f')) need('rm', args);
    for (const a of args) {
      const t = lookup(s, a);
      if (t.error || !t.node) { if (!f.has('f')) out.push(`rm: ${a}: ${t.error ?? 'No such file or directory'}`); continue; }
      if (!t.parent || isInside(s.cwd, t.path)) out.push(`rm: refusing to remove ${a}: it contains the current directory`);
      else if (t.node.type === 'dir' && !f.has('r')) out.push(`rm: ${a}: Is a directory`);
      else if (f.has('i')) s.pending.push({ cmd: 'rm', path: t.path });
      else remove(s, { path: t.path });
    }
  }),
  touch: def('touch file...', '', 'No custom dates.', (s, f, args, out, now) => {
    need('touch', args);
    for (const a of args) {
      const t = lookup(s, a);
      if (t.error) throw new Error(`touch: ${a}: ${t.error}`);
      if (t.node) t.node.mtime = now;
      else t.parent.children.set(t.name, file('', now));
    }
  }),
  cp: def('cp [-ri] source... dest', 'ri', 'Does not preserve attributes.', (s, f, a, out) => copyOrMove('cp', s, f, a, out)),
  mv: def('mv [-in] source... dest', 'in', 'Single virtual filesystem.', (s, f, a, out) => copyOrMove('mv', s, f, a, out)),
  cat: def('cat [-n] file...', 'n', 'Text files only. Does not read typed input.', (s, f, args) => {
    need('cat', args);
    const text = args.map((a) => {
      const { node } = get(s, 'cat', a);
      if (node.type === 'dir') throw new Error(`cat: ${a}: Is a directory`);
      return node.content;
    }).join('').replace(/\n$/, '');
    return f.has('n') && text ? text.split('\n').map((l, i) => `${String(i + 1).padStart(6)}  ${l}`).join('\n') : text;
  }),
  echo: def('echo [-n] text', 'n', 'No variables or redirection yet.', (s, f, args) => args.join(' ')),
  clear: def('clear', '', 'Clears this page only.', () => ''),
};

export function run(previous, line, now = Date.now()) {
  const s = structuredClone(previous);
  const out = [];
  try {
    if (s.pending.length) {
      const action = s.pending.shift();
      if (/^y(es)?$/i.test(line.trim())) (action.cmd === 'rm' ? remove : transfer)(s, action);
    } else {
      const [name, ...rest] = tokenize(line);
      if (name === undefined) return { state: s, output: '' };
      if (!Object.hasOwn(COMMANDS, name)) throw new Error(`${name}: command not available in this simulator yet`);
      const command = COMMANDS[name];
      const flags = new Set();
      const args = [];
      let options = true;
      for (const word of rest) {
        if (options && word === '--') options = false;
        else if (options && word.length > 1 && word.startsWith('-') && (name !== 'echo' || (word === '-n' && !args.length))) {
          for (const flag of word.slice(1)) {
            if (!command.flags.includes(flag)) throw new Error(`${name}: option -${flag} is not supported in this simulator`);
            flags.add(flag);
          }
        } else args.push(word);
      }
      const result = command.fn(s, flags, args, out, now);
      if (result) out.push(result);
      if (name === 'clear') return { state: s, output: '', clear: true };
    }
  } catch (error) {
    out.push(error.message);
  }
  if (s.pending.length) {
    const next = s.pending[0];
    out.push(next.cmd === 'rm' ? `rm: remove ${next.path}? (y/n)` : `${next.cmd}: overwrite ${next.to}? (y/n)`);
  }
  return { state: s, output: out.join('\n') };
}
