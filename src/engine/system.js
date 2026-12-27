import { lookup, read, allow, can, get } from './fs.js';
import { saveFile } from './tools.js';

export const machine = () => ({
  services: new Map([['ssh', { active: true, enabled: true }], ['cron', { active: true, enabled: true }]]),
  packages: new Set(['openssh-server', 'cron']),
  exited: false,
});
// raw: the command reads its own options.
const def = (about, syntax, limit, fn, type) => ({ about, syntax, limit, fn, type, flags: '', raw: true });
const needRoot = (s, cmd) => { if (s.user !== 'root') throw new Error(`${cmd}: Permission denied (try sudo)`); };

const SAMPLES = {
  'https://example.com/': ['index.html', '<h1>Example page (simulated)</h1>\n'],
  'https://example.com/notes.txt': ['notes.txt', 'Sample download from the ShellSprint simulator.\n'],
};
const HOSTS = { localhost: '127.0.0.1', shellsprint: '127.0.0.1', 'example.com': '192.0.2.20', gateway: '192.0.2.1' };
const PACKAGES = { nginx: '1.0-sim', tree: '2.0-sim', htop: '3.0-sim', curl: '8.0-sim', 'openssh-server': '9.0-sim', cron: '3.0-sim' };

function wget(s, f, args, out, now) {
  const named = args[0] === '-O';
  const [target, url, extra] = named ? args.slice(1) : [undefined, args[0]];
  if (!url || extra || url.startsWith('-') || (!named && args.length > 1)) throw new Error('wget: use wget [-O file] URL');
  if (!Object.hasOwn(SAMPLES, url)) throw new Error(`wget: only these sample URLs exist: ${Object.keys(SAMPLES).join(' ')}`);
  const [base, body] = SAMPLES[url];
  let name = target ?? base;
  for (let i = 1; !named && lookup(s, name).node; i++) name = `${base}.${i}`;
  saveFile(s, name, body, s.user, now);
  return `Simulated download: '${name}' saved (${body.length} bytes). No network request was made.`;
}

function ping(s, f, args) {
  let count = 4;
  if (args[0] === '-c') {
    count = Number(args[1]);
    args = args.slice(2);
    if (!Number.isInteger(count) || count < 1 || count > 10) throw new Error('ping: count must be 1 to 10');
  }
  const [host, extra] = args;
  if (!host || extra || host.startsWith('-')) throw new Error('ping: use ping [-c count] host');
  const ip = Object.hasOwn(HOSTS, host) ? HOSTS[host] : /^(\d{1,3}\.){3}\d{1,3}$/.test(host) && host.split('.').every((n) => +n < 256) ? host : null;
  if (!ip) throw new Error(`ping: ${host}: Name or service not known`);
  const up = Object.values(HOSTS).includes(ip);
  const replies = up ? Array.from({ length: count }, (_, i) => `64 bytes from ${ip}: icmp_seq=${i + 1} ttl=64 time=1.0 ms`) : [];
  return [`PING ${host} (${ip}) - simulated`, ...replies, `${count} packets transmitted, ${replies.length} received, ${up ? 0 : 100}% packet loss`].join('\n');
}

function systemctl(s, f, [action, name, extra]) {
  if (!['status', 'start', 'stop', 'restart', 'enable', 'disable', 'is-active'].includes(action) || !name || extra) throw new Error('systemctl: use systemctl status|start|stop|restart|enable|disable|is-active SERVICE');
  const service = s.services.get(name.replace(/\.service$/, ''));
  if (!service) throw new Error(`systemctl: Unit ${name} could not be found`);
  const active = service.active ? 'active' : 'inactive';
  if (action === 'is-active') return active;
  if (action === 'status') return `${name}: ${active}; ${service.enabled ? 'enabled' : 'disabled'} at boot (simulated)`;
  needRoot(s, 'systemctl');
  if (action === 'enable' || action === 'disable') service.enabled = action === 'enable';
  else service.active = action !== 'stop';
  return '';
}

function apt(s, f, args) {
  const [action, ...names] = args.filter((a) => a !== '-y');
  if (action === 'list') {
    if (names.length > 1 || (names[0] && names[0] !== '--installed')) throw new Error('apt: use apt list [--installed]');
    return Object.keys(PACKAGES).filter((p) => !names[0] || s.packages.has(p)).map((p) => `${p} ${PACKAGES[p]}${s.packages.has(p) ? ' [installed]' : ''}`).join('\n');
  }
  if (!['update', 'install', 'remove'].includes(action)) throw new Error('apt: use apt update|install|remove|list');
  needRoot(s, 'apt');
  if (action === 'update') {
    if (names.length) throw new Error('apt: update takes no package names');
    return 'Simulated: package list is up to date. Nothing was downloaded.';
  }
  if (!names.length) throw new Error(`apt: name a package to ${action}`);
  const unknown = names.find((n) => !Object.hasOwn(PACKAGES, n));
  if (unknown) throw new Error(`apt: Unable to locate package ${unknown}`);
  return names.map((name) => {
    const had = s.packages.has(name);
    if (action === 'install') {
      if (had) return `${name} is already installed`;
      s.packages.add(name);
      if (name === 'nginx') s.services.set('nginx', { active: true, enabled: true });
      return `Simulated: installed ${name}`;
    }
    if (!had) return `${name} is not installed`;
    s.packages.delete(name);
    s.services.delete(name === 'openssh-server' ? 'ssh' : name);
    return `Simulated: removed ${name}`;
  }).join('\n');
}

function findRepo(s) {
  for (let path = s.cwd; ; path = path.slice(0, path.lastIndexOf('/')) || '/') {
    const { node } = get(s, 'git', path);
    if (node.git) return { root: node, repo: node.git };
    if (path === '/') throw new Error('git: not a git repository (run git init)');
  }
}
// Every readable file below node, keyed by its path from the repository root.
function snapshot(s, node, prefix = '', files = new Map()) {
  for (const [name, child] of node.children) {
    if (child.type === 'file' && can(s, child, 4)) files.set(prefix + name, child.content);
    else if (child.type === 'dir' && can(s, child, 4) && can(s, child, 1) && !child.git) snapshot(s, child, `${prefix}${name}/`, files);
  }
  return files;
}
const changes = (from, to) => [...new Set([...from.keys(), ...to.keys()])].sort()
  .filter((p) => from.get(p) !== to.get(p))
  .map((p) => [!from.has(p) ? 'new file' : !to.has(p) ? 'deleted' : 'modified', p]);

function git(s, f, [action, ...args], out, now) {
  if (action === 'init') {
    if (args.length) throw new Error('git: init takes no arguments here');
    const { node } = get(s, 'git', '.');
    allow(s, 'git', '.', node, 2);
    if (node.git) return 'Repository already exists';
    node.git = { index: new Map(), head: new Map(), commits: [] };
    return `Initialized empty simulated Git repository in ${s.cwd}`;
  }
  if (!['status', 'add', 'commit', 'log', 'diff'].includes(action)) throw new Error('git: supported: init, status, add, commit, log, diff');
  const { root, repo } = findRepo(s);
  const work = snapshot(s, root);
  if (action === 'add') {
    if (!args.length) throw new Error('git: nothing specified to add');
    allow(s, 'git', '.', root, 2);
    let base = s.cwd;
    while (get(s, 'git', base).node !== root) base = base.slice(0, base.lastIndexOf('/'));
    for (const arg of args) {
      // Turn the argument into a path from the repository root.
      const parts = [];
      for (const part of `${s.cwd.slice(base.length)}/${arg}`.split('/')) {
        if (part === '..') parts.pop(); else if (part && part !== '.') parts.push(part);
      }
      const rel = arg.startsWith('/') || arg.startsWith('-') ? null : parts.join('/');
      const hits = rel === null ? [] : [...new Set([...work.keys(), ...repo.index.keys()])].filter((p) => !rel || p === rel || p.startsWith(`${rel}/`));
      if (!hits.length) throw new Error(`git: pathspec '${arg}' did not match any files`);
      for (const p of hits) if (work.has(p)) repo.index.set(p, work.get(p)); else repo.index.delete(p);
    }
    return '';
  }
  if (action === 'commit') {
    const [option, message, extra] = args;
    if (option !== '-m' || !message || extra !== undefined) throw new Error('git: use git commit -m "message"');
    allow(s, 'git', '.', root, 2);
    if (!changes(repo.head, repo.index).length) throw new Error('git: nothing to commit (use git add)');
    repo.head = new Map(repo.index);
    const id = String(repo.commits.length + 1).padStart(7, '0');
    repo.commits.unshift({ id, message, author: s.user, date: new Date(now).toISOString() });
    return `[main ${id}] ${message}`;
  }
  if (args.length) throw new Error(`git: ${action} takes no arguments here`);
  if (action === 'log') {
    if (!repo.commits.length) throw new Error('git: there are no commits yet');
    return repo.commits.map((c) => `commit ${c.id}\nAuthor: ${c.author}\nDate: ${c.date}\n    ${c.message}`).join('\n\n');
  }
  const unstaged = changes(repo.index, work).filter(([, p]) => repo.index.has(p));
  if (action === 'diff') {
    const mark = (text = '', sign) => text.split('\n').filter((l, i, all) => l || i < all.length - 1).map((l) => sign + l);
    return unstaged.flatMap(([, p]) => [`diff ${p}`, ...mark(repo.index.get(p), '-'), ...mark(work.get(p), '+')]).join('\n');
  }
  const section = (title, list) => (list.length ? [title, ...list.map(([kind, p]) => `  ${kind}: ${p}`)] : []);
  const lines = [
    ...section('Changes to be committed:', changes(repo.head, repo.index)),
    ...section('Changes not staged for commit:', unstaged),
    ...section('Untracked files:', [...work.keys()].filter((p) => !repo.index.has(p)).map((p) => ['untracked', p])),
  ];
  return ['On branch main', ...(lines.length ? lines : ['nothing to commit, working tree clean'])].join('\n');
}

// Accepts only print() of string and number literals. Nothing is evaluated.
function runPython(code) {
  const output = [];
  const literal = /\s*(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|(-?(?:0|[1-9]\d*)(?:\.\d+)?))\s*/y;
  const statement = /[ \t]*(?:#.*)?/y;
  const unsupported = () => { throw new Error('python3: unsupported. This simulator only runs print() with strings and numbers.'); };
  for (const line of code.split('\n')) {
    let at = 0;
    while (at < line.length) {
      statement.lastIndex = at;
      statement.exec(line);
      at = statement.lastIndex;
      if (at === line.length) break;
      if (!line.startsWith('print(', at)) unsupported();
      at += 6;
      const values = [];
      while (line[at] !== ')') {
        literal.lastIndex = at;
        const m = literal.exec(line) ?? unsupported();
        const text = m[1] ?? m[2];
        if (text !== undefined) values.push(text.replace(/\\(.)/g, (all, c) => ({ n: '\n', t: '\t', '\\': '\\', '"': '"', "'": "'" })[c] ?? all));
        else values.push(!m[3].includes('.') ? m[3] : Number.isInteger(+m[3]) ? `${+m[3]}.0` : String(+m[3]));
        at = literal.lastIndex;
        if (line[at] === ',') at++;
        else if (line[at] !== ')') unsupported();
      }
      output.push(values.join(' '));
      const end = /\)[ \t]*(;|(?=#)|$)/y;
      end.lastIndex = at;
      if (!end.exec(line)) unsupported();
      at = end.lastIndex;
    }
  }
  return output.join('\n');
}

export const SYSTEM_COMMANDS = {
  wget: def('download a sample file', 'wget [-O file] URL', 'Two fictional sample URLs only. No network access.', wget, 'S'),
  ping: def('test whether a host replies', 'ping [-c 1..10] host', 'Scripted replies. Sends no packets and always stops.', ping, 'S'),
  systemctl: def('manage services', 'systemctl ACTION service', 'Virtual services. No unit files or logs.', systemctl, 'S'),
  apt: def('manage packages', 'apt update|install|remove|list', 'Fictional packages. Installing does not add new terminal commands.', apt, 'S'),
  git: def('track file versions', 'git init|status|add|commit|log|diff', 'Text files only. No branches or remotes; .git is hidden; diff shows whole files.', git, 'P'),
  python3: def('run a limited Python subset', 'python3 --version | -c CODE | file.py', 'Not a Python interpreter: only print() of string and number literals.', (s, f, args) => {
    if (args.length === 1 && args[0] === '--version') return 'Python 3 (ShellSprint limited subset simulator)';
    if (args[0] === '-c' && args.length === 2) return runPython(args[1]);
    if (args.length === 1 && !args[0].startsWith('-')) return runPython(read(s, 'python3', args[0]));
    throw new Error('python3: use --version, -c "code" or a file name. Interactive mode is not supported.');
  }, 'S'),
  exit: def('end the shell session', 'exit', 'Afterwards only reboot works. Ends script recording first.', (s, f, args) => {
    if (args.length > 1 || (args[0] && !/^\d+$/.test(args[0]))) throw new Error('exit: give at most one number');
    s.exited = true;
    return 'logout. Type reboot to start a new session.';
  }, 'F'),
  reboot: def('restart the virtual machine', 'sudo reboot', 'Keeps files, users and packages. Resets the session only.', (s, f, args, out) => {
    if (args.length) throw new Error('reboot: options are not supported');
    if (!s.exited) needRoot(s, 'reboot');
    Object.assign(s, { cwd: '/home/student', oldcwd: null, history: [], exited: false });
    delete s.recording;
    for (const service of s.services.values()) service.active = service.enabled;
    return 'Simulated reboot complete.';
  }, 'S'),
};

