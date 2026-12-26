import { test, expect } from 'vitest';
import { REQUIRED } from './catalog.js';
import { createState, run, COMMANDS } from './engine.js';

const session = (...lines) => lines.reduce((r, line) => run(r.state, line, 0), { state: createState() });
const out = (...lines) => session(...lines).output;

test('catalog: 61 unique IDs, 24 registered, no extras', () => {
  expect(REQUIRED.length).toBe(61);
  expect(new Set(REQUIRED).size).toBe(61);
  expect(Object.keys(COMMANDS).length).toBe(24);
  expect(Object.keys(COMMANDS).filter((id) => !REQUIRED.includes(id)).join()).toBe('');
});
test('pwd and cd', () => {
  expect(out('pwd')).toBe('/home/student');
  expect(out('cd Projects', 'cd -', 'pwd')).toBe('/home/student');
  expect(out('cd welcome.txt')).toContain('Not a directory');
});
test('mkdir, touch, ls', () => {
  expect(out('mkdir -p a/b', 'touch a/b/f', 'ls a/b')).toBe('f');
  expect(out('mkdir Projects')).toContain('File exists');
});
test('rmdir only removes empty directories', () => {
  expect(out('rmdir Projects', 'ls')).toBe('Documents  Downloads  welcome.txt');
  expect(out('touch Projects/x', 'rmdir Projects')).toContain('not empty');
});
test('rm protects directories and confirms with -i', () => {
  expect(out('rm Projects')).toContain('Is a directory');
  expect(out('rm -rf /')).toContain('refusing');
  expect(out('rm -i welcome.txt', 'n', 'ls')).toContain('welcome.txt');
  expect(out('rm -i welcome.txt', 'y', 'ls')).toBe('Documents  Downloads  Projects');
});
test('cp and mv change state', () => {
  expect(out('cp welcome.txt Projects', 'ls Projects')).toBe('welcome.txt');
  expect(out('mv welcome.txt old.txt', 'ls')).toBe('Documents  Downloads  Projects  old.txt');
  expect(out('cp -r Projects Projects/copy')).toContain('inside itself');
});
test('cat, echo, clear', () => {
  expect(out('cat -n welcome.txt')).toContain('2  Try: ls -l');
  expect(out('echo "a > b"')).toBe('a > b');
  expect(String(session('clear').clear)).toBe('true');
});
test('rejects what is not supported', () => {
  expect(out('ls -z')).toContain('not supported');
  expect(out('cat < f')).toContain('not supported');
  expect(out('constructor')).toContain('not available');
});

test('starter filesystem matches the requirement exactly', () => {
  const { root } = createState();
  const home = root.children.get('home');
  const student = home.children.get('student');
  expect([...root.children.keys()].join()).toBe('home');
  expect([...home.children.keys()].join()).toBe('student');
  expect([...student.children.keys()].join()).toBe('Documents,Downloads,Projects,welcome.txt');
  for (const name of ['Documents', 'Downloads', 'Projects']) {
    expect(student.children.get(name).type).toBe('dir');
    expect(student.children.get(name).children.size).toBe(0);
  }
  expect(student.children.get('welcome.txt').type).toBe('file');
  expect(out('cat welcome.txt')).toContain('Welcome to ShellSprint.');
});
test('files can be created inside Projects', () => {
  expect(out('touch Projects/app.js', 'ls Projects')).toBe('app.js');
  expect(out('cd Projects', 'touch main.py', 'ls')).toBe('main.py');
});
test('navigation between starter directories', () => {
  expect(out('cd Projects', 'pwd')).toBe('/home/student/Projects');
  expect(out('cd Projects', 'cd ..', 'pwd')).toBe('/home/student');
  expect(out('cd Documents', 'cd ../Downloads', 'pwd')).toBe('/home/student/Downloads');
  expect(out('cd /', 'ls')).toBe('home');
  expect(out('cd /', 'cd ~', 'pwd')).toBe('/home/student');
  expect(out('cd projects')).toContain('No such file or directory');
});

const notes = ['mkdir OS_Project', 'cd OS_Project', 'touch notes.txt', 'echo "Hello Linux" > notes.txt'];
const nums = 'echo "3\n" > n';
test('redirection, append and pipes', () => {
  expect(out(...notes, 'cat notes.txt')).toBe('Hello Linux');
  expect(out(...notes, 'cat notes.txt | grep Linux')).toBe('Hello Linux');
  expect(out(...notes, 'echo "Second line" >> notes.txt', 'cat notes.txt')).toBe('Hello Linux\nSecond line');
  expect(out('echo x > /none/f')).toContain('No such file');
  expect(out('echo x |')).toContain('syntax error');
});
const data = ['echo b > f', 'echo a >> f', 'echo a >> f'];
test('text commands: success', () => {
  expect(out(...data, 'head -n 1 f')).toBe('b');
  expect(out(...data, 'tail -n1 f')).toBe('a');
  expect(out(...data, 'sort f | uniq -c')).toBe('      2 a\n      1 b');
  expect(out(...data, 'wc -l f')).toBe('3 f');
  expect(out(...data, 'grep -n a f')).toBe('2:a\n3:a');
  expect(out(...data, 'egrep -c "a|b" f')).toBe('3');
});
test('text commands: errors', () => {
  for (const cmd of ['head', 'tail', 'sort', 'uniq', 'wc']) expect(out(`${cmd} missing`)).toContain('No such file');
  expect(out('grep')).toContain('missing pattern');
  expect(out('egrep "(" welcome.txt')).toContain('invalid pattern');
});
test('system commands: success and error', () => {
  expect(out('whoami')).toBe('student');
  expect(out('id')).toContain('uid=1000');
  expect(out('hostname')).toBe('shellsprint');
  expect(out('uname -r')).toBe('6.0.0-sim');
  expect(out('pwd', 'history')).toContain('1  pwd');
  for (const cmd of ['whoami', 'id', 'hostname', 'uname', 'history']) expect(out(`${cmd} -z`)).toContain('not supported');
});
