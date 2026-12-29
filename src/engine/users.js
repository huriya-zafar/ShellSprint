import { get, lookup, dir, allow, everyNode, modeOf } from './fs.js';

export const accounts = () => ({
  user: 'student',
  nextId: 1001, // IDs are never reused
  users: new Map([['root', { uid: 0, groups: ['root'], shell: '/bin/bash' }], ['student', { uid: 1000, groups: ['student', 'sudo'], shell: '/bin/bash' }]]),
  groups: new Map([['root', 0], ['sudo', 27], ['student', 1000]]),
});
const rootOnly = (s, cmd) => { if (s.user !== 'root') throw new Error(`${cmd}: Permission denied (try sudo)`); };
const def = (syntax, flags, limit, fn, type = 'F', values = '') => ({ syntax, flags, limit, fn, type, values });
function account(s, cmd, name) {
  if (!s.users.has(name)) throw new Error(`${cmd}: user does not exist`);
  return s.users.get(name);
}
function ordinary(s, cmd, name) {
  rootOnly(s, cmd);
  const user = account(s, cmd, name);
  if (name === 'root' || name === 'student') throw new Error(`${cmd}: the built-in accounts are protected`);
  return user;
}
const validName = (cmd, name) => { if (!/^[a-z_][a-z0-9_-]{0,31}$/.test(name ?? '')) throw new Error(`${cmd}: invalid user name`); };

// Applies change() to each named path, and to its contents with -R.
function each(s, cmd, flags, paths, change) {
  if (!paths.length) throw new Error(`${cmd}: missing operand`);
  for (const path of paths) {
    const { node } = get(s, cmd, path);
    for (const n of flags.has('R') ? everyNode(node) : [node]) change(n, path);
  }
}
const owns = (s, cmd, n, path) => { if (s.user !== 'root' && (n.owner ?? 'student') !== s.user) throw new Error(`${cmd}: ${path}: Operation not permitted`); };

function newMode(spec, node) {
  if (/^0?[0-7]{3}$/.test(spec)) return parseInt(spec, 8);
  let mode = modeOf(node);
  for (const part of spec.split(',')) {
    const match = /^([ugoa]*)([+=-])([rwx]*)$/.exec(part);
    if (!match) throw new Error(`chmod: invalid mode: ${spec}`);
    const [, who, op, perms] = match;
    const bits = [...perms].reduce((v, c) => v | { r: 4, w: 2, x: 1 }[c], 0);
    for (const [letter, shift] of [['u', 6], ['g', 3], ['o', 0]]) {
      if (who && !who.includes(letter) && !who.includes('a')) continue;
      if (op === '+') mode |= bits << shift;
      else if (op === '-') mode &= ~(bits << shift);
      else mode = (mode & ~(7 << shift)) | (bits << shift);
    }
  }
  return mode;
}

export const USER_COMMANDS = {
  chmod: def('chmod [-R] mode path...', 'R', 'Octal or u/g/o/a symbolic modes. No special bits.', (s, f, [spec, ...paths]) => {
    each(s, 'chmod', f, paths, (n, path) => { owns(s, 'chmod', n, path); n.mode = newMode(spec, n); });
  }),
  chown: def('chown [-R] user[:group] path...', 'R', 'Virtual accounts only.', (s, f, [spec = '', ...paths]) => {
    rootOnly(s, 'chown');
    const [owner, group] = spec.split(':');
    account(s, 'chown', owner);
    if (group !== undefined && !s.groups.has(group)) throw new Error('chown: invalid group');
    each(s, 'chown', f, paths, (n) => { n.owner = owner; if (group) n.group = group; });
  }),
  chgrp: def('chgrp [-R] group path...', 'R', 'Virtual groups only.', (s, f, [group, ...paths]) => {
    if (!s.groups.has(group)) throw new Error('chgrp: invalid group');
    if (s.user !== 'root' && !s.users.get(s.user).groups.includes(group)) throw new Error('chgrp: Operation not permitted');
    each(s, 'chgrp', f, paths, (n, path) => { owns(s, 'chgrp', n, path); n.group = group; });
  }),
  useradd: def('useradd [-m] [-s shell] name', 'ms', 'Virtual accounts. No other options.', (s, f, [name], out, now) => {
    rootOnly(s, 'useradd');
    validName('useradd', name);
    if (s.users.has(name) || s.groups.has(name)) throw new Error('useradd: that name already exists');
    const uid = s.nextId++;
    if (f.has('m')) {
      const home = lookup(s, `/home/${name}`);
      if (home.node) out.push(`useradd: warning: /home/${name} already exists; its contents and ownership were not changed`);
      else home.parent.children.set(name, { ...dir([], now), owner: name, group: name });
    }
    s.users.set(name, { uid, groups: [name], shell: f.get('s') ?? '/bin/sh', home: `/home/${name}` });
    s.groups.set(name, uid);
  }, 'F', 's'),
  usermod: def('usermod [-aG group] [-s shell] [-l newname] user', 'aGsl', 'These options only. -l keeps the home folder name.', (s, f, [name]) => {
    const user = ordinary(s, 'usermod', name);
    if (!f.size || (f.has('a') && !f.has('G'))) throw new Error('usermod: nothing to change (-a needs -G)');
    if (f.has('G')) {
      const added = f.get('G').split(',');
      if (added.some((g) => !s.groups.has(g))) throw new Error('usermod: group does not exist');
      user.groups = [...new Set([...(f.has('a') ? user.groups : [name]), ...added])];
    }
    if (f.has('s')) user.shell = f.get('s');
    if (f.has('l')) {
      const next = f.get('l');
      validName('usermod', next);
      if (s.users.has(next) || s.groups.has(next)) throw new Error('usermod: that name already exists');
      s.users.delete(name);
      s.users.set(next, user);
      for (const n of everyNode(s.root)) if (n.owner === name) n.owner = next;
    }
  }, 'P', 'Gsl'),
  userdel: def('userdel [-r] user', 'r', 'Virtual accounts. -r keeps a home folder that holds files owned by anyone else.', (s, f, [name, extra], out) => {
    if (extra !== undefined) throw new Error('userdel: give one user name');
    const { uid, home, groups } = ordinary(s, 'userdel', name);
    if (f.has('r')) {
      const found = lookup(s, home);
      if (!found.node) out.push(`userdel: ${home} not found`);
      else if ([...everyNode(found.node)].some((n) => (n.owner ?? 'student') !== name)) out.push(`userdel: ${home} contains files not owned by ${name}; not removed`);
      else found.parent.children.delete(found.name);
    }
    s.users.delete(name);
    // The user's own group goes too, unless another account still belongs to it.
    const own = s.groups.has(name) ? name : groups[0];
    const gid = s.groups.get(own);
    const keep = [...s.users.values()].some((user) => user.groups.includes(own));
    for (const n of everyNode(s.root)) {
      const group = n.group ?? n.owner;
      if (n.owner === name) n.owner = String(uid);
      if (group === own) n.group = keep ? own : String(gid);
    }
    if (!keep) s.groups.delete(own);
  }),
  passwd: def('passwd [user]', '', 'Demonstration only. It never asks for or stores a password.', (s, f, args) => {
    const name = args[0] ?? s.user;
    if (args.length > 1) throw new Error('passwd: never type a password here');
    const user = account(s, 'passwd', name);
    if (name !== s.user) rootOnly(s, 'passwd');
    user.passwordChanged = true;
    return `Simulated: password for ${name} marked as changed. No password was requested or stored.`;
  }, 'S'),
  sudo: def('sudo command [args]', '', 'No password or sudoers file. No sudo options.', () => '', 'P'),
};

