export const HOME = '/home/student';
export const dir = (entries = [], now = 0) => ({ type: 'dir', mtime: now, children: new Map(entries) });
export const file = (content = '', now = 0) => ({ type: 'file', mtime: now, content });

export function starterRoot() {
  const student = dir([
    ['Documents', dir()], ['Downloads', dir()], ['Projects', dir()],
    ['welcome.txt', file('Welcome to ShellSprint.\nTry: ls -l\n')],
  ]);
  return dir([['home', dir([['student', student]])]]);
}

// Walks one part at a time, so "file.txt/.." fails as it should.
export function lookup(state, path) {
  if (!path) return { error: 'No such file or directory' };
  let full = path === '~' || path.startsWith('~/') ? HOME + path.slice(1) : path;
  if (!full.startsWith('/')) full = `${state.cwd}/${full}`;
  const parts = full.split('/').filter(Boolean);
  if (full.endsWith('/')) parts.push('.');
  const stack = [{ name: '', node: state.root }];
  const at = (name) => '/' + [...stack.slice(1).map((s) => s.name), ...(name ? [name] : [])].join('/');
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const here = stack.at(-1).node;
    if (here.type !== 'dir') return { error: 'Not a directory' };
    if (!can(state, here, 1)) return { error: 'Permission denied' };
    if (part === '.') continue;
    if (part === '..') { if (stack.length > 1) stack.pop(); continue; }
    const node = here.children.get(part);
    if (!node) {
      if (i !== parts.length - 1) return { error: 'No such file or directory' };
      return { node: null, parent: here, name: part, path: at(part) };
    }
    stack.push({ name: part, node });
  }
  return { node: stack.at(-1).node, parent: stack.at(-2)?.node, name: stack.at(-1).name, path: at() };
}

export function get(state, cmd, path) {
  const found = lookup(state, path);
  if (found.error || !found.node) throw new Error(`${cmd}: ${path}: ${found.error ?? 'No such file or directory'}`);
  return found;
}

export const modeOf = (n) => n.mode ?? (n.type === 'dir' ? 0o755 : 0o644);
export function can(s, node, bit) {
  if (s.user === 'root') return true;
  const shift = (node.owner ?? 'student') === s.user ? 6 : s.users.get(s.user).groups.includes(node.group ?? node.owner ?? 'student') ? 3 : 0;
  return ((modeOf(node) >> shift) & bit) !== 0;
}
export function allow(s, cmd, path, node, bit) {
  if (!can(s, node, bit)) throw new Error(`${cmd}: ${path}: Permission denied`);
}
export function* everyNode(node) {
  yield node;
  if (node.type === 'dir') for (const child of node.children.values()) yield* everyNode(child);
}
export function read(s, cmd, path) {
  const { node } = get(s, cmd, path);
  if (node.type === 'dir') throw new Error(`${cmd}: ${path}: Is a directory`);
  allow(s, cmd, path, node, 4);
  return node.content;
}
