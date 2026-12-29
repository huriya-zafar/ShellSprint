import { lookup, get, file, dir, read, allow, can, everyNode } from './fs.js';

const PACKED = '[simulated archive: not real compressed data]\n';
const def = (about, syntax, limit, fn, type, flags = '', values = '') => ({ about, syntax, limit, fn, type, flags, values });

// Writes a text file as the given user, with the usual permission checks.
export function saveFile(s, path, content, user = s.user, now = Date.now()) {
  const current = s.user;
  s.user = user;
  try {
    const t = lookup(s, path);
    if (t.error || t.node?.type === 'dir') throw new Error(`${path}: ${t.error ?? 'Is a directory'}`);
    allow(s, 'write', path, t.node ?? t.parent, 2);
    if (t.node) Object.assign(t.node, { content, mtime: now });
    else t.parent.children.set(t.name, { ...file(content, now), ...(user === 'root' && { owner: 'root', group: 'root' }) });
  } finally { s.user = current; }
}

export function viCommand(command, dirty) {
  if (command === 'w') return { save: true };
  if (command === 'q') return dirty ? { error: 'No write since last change (add ! to override)' } : { quit: true };
  if (command === 'q!') return { quit: true };
  if (command === 'wq' || command === 'x') return { save: true, quit: true };
  return { error: `Not an editor command in this simulator: ${command}` };
}
export function deleteLine(text, at) {
  const lines = text.split('\n');
  lines.splice(text.slice(0, at).split('\n').length - 1, 1);
  return lines.join('\n');
}
export const findLine = (lines, term, from) => {
  for (let i = from; i < lines.length; i++) if (lines[i].includes(term)) return i;
  return -1;
};

const editor = (name, about, limit) => def(about, `${name} file`, limit, (s, f, args) => {
  if (args.length !== 1) throw new Error(`${name}: give one file name`);
  const t = lookup(s, args[0]);
  if (t.error || t.node?.type === 'dir') throw new Error(`${name}: ${args[0]}: ${t.error ?? 'Is a directory'}`);
  const content = t.node ? read(s, name, args[0]) : '';
  s.ui = { type: name, path: t.path, content, user: s.user };
}, 'P');

function output(s, cmd, path, node, now) {
  const t = lookup(s, path);
  if (t.error) throw new Error(`${cmd}: ${path}: ${t.error}`);
  if (t.node) throw new Error(`${cmd}: ${path} already exists`);
  allow(s, cmd, path, t.parent, 2);
  t.parent.children.set(t.name, { ...node, mtime: now });
}
const packed = (cmd, node, kind) => {
  if (node.packed?.kind !== kind || node.content !== PACKED) throw new Error(`${cmd}: not a simulator ${kind} archive`);
  return node.packed;
};

const gz = (name, unpack) => def(unpack ? 'restore gzip files' : 'compress files', `${name} [-k] file...`,
  'Simulated: sizes do not shrink and only simulator archives can be restored.', (s, f, args, out, now) => {
    if (!args.length) throw new Error(`${name}: missing file operand`);
    for (const path of args) {
      const source = get(s, name, path);
      if (source.node.type === 'dir') throw new Error(`${name}: ${path} is a directory`);
      if (path.endsWith('.gz') !== unpack) throw new Error(`${name}: ${path}: ${unpack ? 'unknown suffix' : 'already has .gz suffix'}`);
      const text = read(s, name, path);
      const node = unpack ? file(packed(name, source.node, 'gzip').data) : { ...file(PACKED), packed: { kind: 'gzip', data: text } };
      if (!f.has('k')) allow(s, name, path, source.parent, 2);
      output(s, name, unpack ? path.slice(0, -3) : `${path}.gz`, node, now);
      if (!f.has('k')) source.parent.children.delete(source.name);
    }
  }, 'P', 'k');

function zip(s, f, [target, ...paths], out, now) {
  if (!target || !paths.length) throw new Error('zip: use zip [-r] archive.zip file...');
  const archive = target.includes('.') ? target : `${target}.zip`;
  const old = lookup(s, archive);
  const entries = new Map(old.node ? packed('zip', old.node, 'zip').entries : []);
  for (const path of paths) {
    const { node, path: full } = get(s, 'zip', path);
    const name = path.split('/').filter((p) => p && p !== '.').join('/');
    if (!name || name.split('/').includes('..') || full === old.path) throw new Error(`zip: cannot add ${path}`);
    const copy = structuredClone(node.type === 'dir' && !f.has('r') ? dir() : node);
    for (const n of everyNode(node.type === 'dir' && !f.has('r') ? copy : node)) if (!can(s, n, 4)) throw new Error(`zip: ${path}: Permission denied`);
    for (const n of everyNode(copy)) { delete n.owner; delete n.group; }
    entries.set(name, copy);
  }
  const result = { ...file(PACKED), packed: { kind: 'zip', entries: [...entries] } };
  if (old.node) { allow(s, 'zip', archive, old.node, 2); Object.assign(old.node, result, { mtime: now }); }
  else output(s, 'zip', archive, result, now);
}

function unzip(s, f, [archive, extra], out, now) {
  if (!archive || extra) throw new Error('unzip: use unzip [-l] [-d dir] archive.zip');
  const { entries } = packed('unzip', get(s, 'unzip', archive).node, 'zip');
  read(s, 'unzip', archive);
  if (f.has('l')) return entries.map(([name, n]) => (n.type === 'dir' ? `${name}/` : name)).join('\n');
  const base = f.get('d') ?? '.';
  if (!lookup(s, base).node) output(s, 'unzip', base, dir(), now);
  const put = (path, node) => {
    const t = lookup(s, path);
    if (t.error) throw new Error(`unzip: ${path}: ${t.error}`);
    if (node.type === 'file') {
      if (t.node) out.push(`unzip: ${path} exists, skipped`);
      else output(s, 'unzip', path, structuredClone(node), now);
      return;
    }
    if (!t.node) output(s, 'unzip', path, dir(), now);
    for (const [name, child] of node.children) put(`${path}/${name}`, child);
  };
  for (const [name, node] of entries) {
    const parts = name.split('/');
    for (let i = 1; i < parts.length; i++) {
      const parent = `${base}/${parts.slice(0, i).join('/')}`;
      if (!lookup(s, parent).node) output(s, 'unzip', parent, dir(), now);
    }
    put(`${base}/${name}`, node);
  }
}

const ADDR = { lo: '1: lo: <LOOPBACK,UP>\n    link/loopback 00:00:00:00:00:00\n    inet 127.0.0.1/8', eth0: '2: eth0: <BROADCAST,UP>\n    link/ether 02:00:00:00:00:01\n    inet 192.0.2.10/24' };

export const TOOL_COMMANDS = {
  vi: editor('vi', 'edit a file with modes', 'Only i, Esc, dd, :w, :q, :q!, :wq. No undo or other vi keys.'),
  nano: editor('nano', 'edit a file', 'Save and exit only. No search, cut or paste shortcuts.'),
  less: def('read text a page at a time', 'less [file]', 'Space, b, / search, n and q only.', (s, f, args, out, now, stdin) => {
    if (args.length > 1 || (!args.length && stdin === null)) throw new Error('less: give one file or pipe text into it');
    s.ui = { type: 'less', path: args[0] ?? '(piped input)', content: args.length ? read(s, 'less', args[0]) : stdin };
  }, 'P'),
  script: def('record a terminal session', 'script [-a] [file]', 'Type exit to stop. Records commands and output, without timing.', (s, f, [name = 'typescript', extra], out, now) => {
    if (extra) throw new Error('script: give one file name');
    if (s.recording) throw new Error('script: already recording');
    const t = lookup(s, name);
    const before = f.has('a') && t.node ? read(s, 'script', name) : '';
    saveFile(s, name, before, s.user, now);
    s.recording = { path: lookup(s, name).path, log: before, user: s.user };
    return `Script started, file is ${name}. Type exit to stop.`;
  }, 'P', 'a'),
  gzip: gz('gzip', false),
  gunzip: gz('gunzip', true),
  zip: def('create zip archives', 'zip [-r] archive.zip path...', 'Simulated: no compression, and the archive only works here.', zip, 'P', 'r'),
  unzip: def('extract zip archives', 'unzip [-l] [-d dir] archive.zip', 'Simulator archives only. Existing files are skipped.', unzip, 'P', 'ld', 'd'),
  ip: def('show network settings', 'ip addr | link | route', 'Fixed fictional data. Read only.', (s, f, [what, show, extra]) => {
    if (extra || (show && show !== 'show')) throw new Error('ip: only "show" is supported after the object');
    if (what === 'addr' || what === 'a') return `${ADDR.lo}\n${ADDR.eth0}`;
    if (what === 'link') return Object.values(ADDR).map((t) => t.split('\n').slice(0, 2).join('\n')).join('\n');
    if (what === 'route' || what === 'r') return 'default via 192.0.2.1 dev eth0\n192.0.2.0/24 dev eth0';
    throw new Error('ip: use ip addr, ip link or ip route');
  }, 'S'),
  ifconfig: def('show network interfaces', 'ifconfig [interface]', 'Fixed fictional data. Cannot change interfaces.', (s, f, [name, extra]) => {
    if (extra) throw new Error('ifconfig: changing interfaces is not supported');
    if (name && !Object.hasOwn(ADDR, name)) throw new Error(`ifconfig: ${name}: Device not found`);
    return (name ? [ADDR[name]] : Object.values(ADDR)).join('\n');
  }, 'S'),
};
