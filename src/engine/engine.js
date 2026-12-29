import { HOME, dir, file, lookup, starterRoot, get, file as newFile, read, allow, modeOf, everyNode } from './fs.js';
import { USER_COMMANDS, accounts } from './users.js';
import { TEXT_COMMANDS } from './text.js';
import { TOOL_COMMANDS, saveFile } from './tools.js';
import { SYSTEM_COMMANDS, machine } from './system.js';
import { searchCommands } from './search.js';

export function createState() {
  const root = starterRoot();
  for (const n of [root, root.children.get('home')]) Object.assign(n, { owner: 'root', group: 'root' });
  return { ...accounts(), ...machine(), root, cwd: HOME, oldcwd: null, pending: [], history: [] };
}
export const prompt = (s) => `student@shellsprint:${s.cwd.startsWith(HOME) ? '~' + s.cwd.slice(HOME.length) : s.cwd}$`;

function tokenize(line) {
  const words = [];
  let word = null, quote = null;
  for (const ch of line) {
    if (quote) { if (ch === quote) quote = null; else word += ch; }
    else if (ch === '"' || ch === "'") { quote = ch; word ??= ''; }
    else if (/\s/.test(ch)) { if (words.at(-1)?.op) words.at(-1).open = false; if (word !== null) words.push(word); word = null; }
    else if (ch === '|' || ch === '>') {
      if (ch === '>' && word === '2') throw new Error('shell: 2> is not supported');
      if (word !== null) words.push(word);
      word = null;
      const last = words.at(-1);
      if (ch === '>' && last?.op === '>' && last.open) words[words.length - 1] = { op: '>>' };
      else words.push({ op: ch, open: true });
      continue;
    }
    else if ('<*?;&$`\\'.includes(ch)) throw new Error(`shell: "${ch}" is not supported yet. Put it in quotes to use it as text.`);
    else word = (word ?? '') + ch;
  }
  if (quote) throw new Error('shell: missing closing quote');
  if (word !== null) words.push(word);
  return words;
}

const isInside = (path, parent) => path === parent || path.startsWith(parent === '/' ? '/' : parent + '/');

function copy(node) {
  const clone = structuredClone(node);
  for (const n of everyNode(clone)) { delete n.owner; delete n.group; }
  return clone;
}

// Copies or moves src onto dst, merging directories for cp.
function place(s, cmd, src, dstParent, name) {
  const old = dstParent.children.get(name);
  allow(s, cmd, name, old?.type === 'file' && cmd === 'cp' ? old : dstParent, 2);
  if (cmd === 'cp') allow(s, cmd, name, src, 4);
  if (old && old.type !== src.type) throw new Error(`${cmd}: cannot overwrite ${name}: types differ`);
  if (old?.type === 'dir') {
    if (cmd === 'mv' && old.children.size) throw new Error(`mv: ${name}: Directory not empty`);
    if (cmd === 'cp') { for (const [k, v] of src.children) place(s, cmd, v, old, k); return; }
  }
  dstParent.children.set(name, cmd === 'cp' ? copy(src) : src);
}

function transfer(s, { cmd, from, to }) {
  const src = get(s, cmd, from);
  const dst = lookup(s, to);
  if (dst.error) throw new Error(`${cmd}: ${to}: ${dst.error}`);
  if (dst.path === src.path) throw new Error(`${cmd}: source and destination are the same`);
  if (src.node.type === 'dir' && isInside(dst.path, src.path)) throw new Error(`${cmd}: cannot put ${from} inside itself`);
  if (cmd === 'mv') allow(s, cmd, from, src.parent, 2);
  place(s, cmd, src.node, dst.parent, dst.name);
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
  allow(s, 'rm', path, t.parent, 2);
  for (const n of everyNode(t.node)) if (n.type === 'dir' && n.children.size) allow(s, 'rm', path, n, 2);
  t.parent.children.delete(t.name);
}

function list(s, flags, args) {
  const row = (name, n) => {
    if (!flags.has('l')) return name;
    const bytes = n.type === 'dir' ? 4096 : new TextEncoder().encode(n.content).length;
    const shown = flags.has('h') && bytes >= 1024 ? `${(bytes / 1024).toFixed(1)}K` : bytes;
    return `${n.type === 'dir' ? 'd' : '-'}${[...modeOf(n).toString(2).padStart(9, '0')].map((b, i) => (b === '1' ? 'rwx'[i % 3] : '-')).join('')} ${n.owner ?? 'student'} ${n.group ?? n.owner ?? 'student'} ${String(shown).padStart(5)} ${new Date(n.mtime).toISOString().slice(0, 10)} ${name}`;
  };
  const blocks = [];
  const visit = (label, node, heading) => {
    allow(s, 'ls', label, node, 4);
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
  ls: def('ls [-lahR] [path]', 'lahR', 'No colours.', list),
  cd: def('cd [dir | .. | ~ | -]', '', 'No CDPATH.', (s, f, [to = '~']) => {
    if (to === '-' && !s.oldcwd) throw new Error('cd: no previous directory');
    const t = get(s, 'cd', to === '-' ? s.oldcwd : to);
    if (t.node.type !== 'dir') throw new Error(`cd: ${to}: Not a directory`);
    allow(s, 'cd', to, t.node, 1);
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
        if (!t.node) { allow(s, 'mkdir', p, t.parent, 2); t.parent.children.set(t.name, dir([], now)); }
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
      allow(s, 'rmdir', a, t.parent, 2);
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
      allow(s, 'touch', a, t.node ?? t.parent, 2);
      if (t.node) t.node.mtime = now;
      else t.parent.children.set(t.name, file('', now));
    }
  }),
  cp: def('cp [-ri] source... dest', 'ri', 'Does not preserve attributes.', (s, f, a, out) => copyOrMove('cp', s, f, a, out)),
  mv: def('mv [-in] source... dest', 'in', 'Single virtual filesystem.', (s, f, a, out) => copyOrMove('mv', s, f, a, out)),
  cat: def('cat [-n] file...', 'n', 'Text files only. Does not read typed input.', (s, f, args, out, now, stdin) => {
    if (!args.length && stdin !== null) args = [null];
    need('cat', args);
    const text = args.map((a) => {
      if (a === null) return stdin;
      return read(s, 'cat', a);
    }).join('');
    return f.has('n') && text ? text.replace(/\n$/, '').split('\n').map((l, i) => `${String(i + 1).padStart(6)}  ${l}\n`).join('') : text;
  }),
  echo: def('echo [-n] text', 'n', 'No variables or escape sequences.', (s, f, args) => args.join(' ') + (f.has('n') ? '' : '\n')),
  clear: def('clear', '', 'Clears this page only.', () => ''),
};

Object.assign(TEXT_COMMANDS, searchCommands(COMMANDS));
Object.assign(COMMANDS, TEXT_COMMANDS, USER_COMMANDS, TOOL_COMMANDS, SYSTEM_COMMANDS);

// Commands that accept only this many arguments.
const MAX_ARGS = { pwd: 0, whoami: 0, hostname: 0, uname: 0, uptime: 0, clear: 0, history: 0, cd: 1, man: 1, locate: 1 };

// Runs one stage of a pipeline and returns its standard output.
function execute(s, [name, ...rest], stdin, out, now) {
  if (!Object.hasOwn(COMMANDS, name)) throw new Error(`${name}: command not available in this simulator yet`);
  if (name === 'sudo') {
    if (!rest.length || rest[0].startsWith('-')) throw new Error('sudo: give a command to run; options are not supported');
    if (['cd', 'history', 'exit'].includes(rest[0])) throw new Error(`sudo: ${rest[0]}: command not found`);
    if (s.user !== 'root' && !s.users.get(s.user).groups.includes('sudo')) throw new Error('sudo: you are not allowed to use sudo');
    const before = new Set(everyNode(s.root));
    const user = s.user;
    s.user = 'root';
    try { return execute(s, rest, stdin, out, now); }
    finally {
      s.user = user;
      for (const n of everyNode(s.root)) if (!before.has(n) && !n.owner) Object.assign(n, { owner: 'root', group: 'root' });
    }
  }
  const command = COMMANDS[name];
  const flags = new Map();
  const args = [];
  let options = true;
  for (let i = 0; i < rest.length; i++) {
    const word = rest[i];
    if (options && word === '--') options = false;
    else if (!command.raw && options && word.length > 1 && word.startsWith('-') && (name !== 'echo' || (word === '-n' && !args.length))) {
      for (let j = 1; j < word.length; j++) {
        const flag = word[j];
        if (!command.flags.includes(flag)) throw new Error(`${name}: option -${flag} is not supported in this simulator`);
        if (command.values?.includes(flag)) {
          const value = word.slice(j + 1) || rest[++i];
          if (value === undefined) throw new Error(`${name}: option -${flag} needs a value`);
          flags.set(flag, value);
          break;
        }
        flags.set(flag, true);
      }
    } else args.push(word);
  }
  if (args.length > (MAX_ARGS[name] ?? Infinity)) {
    if (name === 'hostname') throw new Error('hostname: changing the host name is not supported in this simulator');
    if (['pwd', 'cd', 'history'].includes(name)) throw new Error(`${name}: too many arguments`);
    throw new Error(`${name}: extra operand '${args[MAX_ARGS[name]]}'`);
  }
  const result = command.fn(s, flags, args, out, now, stdin) || '';
  const raw = name === 'cat' || name === 'echo' || Object.hasOwn(TEXT_COMMANDS, name);
  // Messages from other commands get a final newline below.
  return raw || !result ? result : result + '\n';
}

export function run(previous, line, now = Date.now()) {
  const s = structuredClone(previous);
  const out = [];
  let failed = false;
  try {
    if (s.pending.length) {
      const action = s.pending.shift();
      if (/^y(es)?$/i.test(line.trim())) (action.cmd === 'rm' ? remove : transfer)(s, action);
    } else {
      const secret = /^\s*(sudo\s+)?passwd\s+(\S+)/.exec(line);
      if (line.trim()) s.history.push(secret && !s.users.has(secret[2]) ? 'passwd' : line);
      const words = tokenize(line);
      if (!words.length) return { state: s, output: '' };
      if (s.recording && line.trim() === 'exit') {
        const { path } = s.recording;
        delete s.recording;
        return { state: s, output: `Script done, file is ${path}` };
      }
      if (s.exited && line.trim() !== 'reboot') throw new Error('Session ended. Type reboot to start a new session.');
      let redirect = null;
      if (words.at(-2)?.op?.startsWith('>') && typeof words.at(-1) === 'string') {
        const path = words.pop();
        redirect = { path, append: words.pop().op === '>>' };
      }
      const stages = [[]];
      for (const word of words) {
        if (typeof word === 'string') stages.at(-1).push(word);
        else if (word.op === '|') stages.push([]);
        else throw new Error('shell: only one redirection, at the end of the line, is supported');
      }
      if (stages.some((stage) => !stage.length)) throw new Error('shell: syntax error near | or >');
      const screen = stages.findIndex((stage) => ['vi', 'nano', 'less'].includes(stage[stage[0] === 'sudo' ? 1 : 0]));
      if (screen >= 0 && (redirect || screen !== stages.length - 1 || (stages.length > 1 && !stages[screen].includes('less')))) throw new Error('shell: this screen command cannot be used in that pipeline or redirection');
      let target;
      if (redirect) {
        const t = lookup(s, redirect.path);
        if (t.error || t.node?.type === 'dir') throw new Error(`shell: ${redirect.path}: ${t.error ?? 'Is a directory'}`);
        allow(s, 'shell', redirect.path, t.node ?? t.parent, 2);
        if (!t.node) t.parent.children.set(t.name, newFile('', now));
        target = t.node ?? t.parent.children.get(t.name);
        if (!redirect.append) target.content = '';
      }
      const { cwd, oldcwd, exited } = s;
      let stdout = null;
      for (const stage of stages) stdout = execute(s, stage, stdout, out, now);
      if (stages.length > 1) Object.assign(s, { cwd, oldcwd, exited });
      failed = out.length > 0;
      if (target) { target.content += stdout; target.mtime = now; }
      else if (stdout) out.push(stdout.replace(/\n$/, ''));
      if (stages.length === 1 && stages[0][0] === 'clear') return { state: s, output: '', clear: true };
    }
  } catch (error) {
    failed = true;
    out.push(error.message);
  }
  if (s.pending.length) {
    const next = s.pending[0];
    out.push(next.cmd === 'rm' ? `rm: remove ${next.path}? (y/n)` : `${next.cmd}: overwrite ${next.to}? (y/n)`);
  }
  const output = out.join('\n');
  const { ui } = s;
  delete s.ui;
  const rec = s.recording;
  if (rec && previous.recording) {
    rec.log += `$ ${line}\n${output ? output + '\n' : ''}`;
    try { saveFile(s, rec.path, rec.log, rec.user, now); }
    catch { delete s.recording; return { state: s, output: `${output}\nscript: cannot write ${rec.path}; recording stopped`, ui }; }
  }
  return { state: s, output, ui, failed };
}
