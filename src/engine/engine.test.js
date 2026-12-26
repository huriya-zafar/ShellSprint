import { test, expect } from 'vitest';
import { REQUIRED } from './catalog.js';
import { createState, run, COMMANDS } from './engine.js';

const session = (...lines) => lines.reduce((r, line) => run(r.state, line, 0), { state: createState() });
const out = (...lines) => session(...lines).output;

test('catalog: 61 unique IDs, 35 registered, no extras', () => {
  expect(REQUIRED.length).toBe(61);
  expect(new Set(REQUIRED).size).toBe(61);
  expect(Object.keys(COMMANDS).length).toBe(35);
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

const pair = ['echo one > a', 'echo two > b'];
test('cmp', () => {
  expect(out(...pair, 'cmp a b')).toBe('a b differ: byte 1, line 1');
  expect(out(...pair, 'cmp a a')).toBe('');
  expect(out('cmp a')).toContain('two files');
});
test('diff', () => {
  expect(out(...pair, 'diff a b')).toBe('1c1\n< one\n---\n> two');
  expect(out(...pair, 'diff -u a b')).toContain('+two');
  expect(out('diff welcome.txt Projects')).toContain('Is a directory');
});
test('locate', () => {
  expect(out('locate -i WELCOME')).toBe('/home/student/welcome.txt');
  expect(out('locate')).toContain('missing');
});
test('find', () => {
  expect(out('find . -name "*.txt"')).toBe('./welcome.txt');
  expect(out('find . -type d -name Projects')).toBe('./Projects');
  expect(out('find . -delete')).toContain('not supported');
});
test('file and stat', () => {
  expect(out('file welcome.txt')).toBe('welcome.txt: ASCII text');
  expect(out('stat Projects')).toContain('Type: directory');
  expect(out('file nope')).toContain('No such file');
  expect(out('stat')).toContain('missing operand');
});
test('which and man', () => {
  expect(out('which ls')).toBe('/usr/bin/ls');
  expect(out('which')).toContain('missing');
  expect(out('man grep')).toContain('search text');
  expect(out('man nothing')).toContain('No manual entry');
});
test('uptime and cal', () => {
  expect(out('uptime')).toContain('up 2:15');
  expect(out('uptime -p')).toContain('not supported');
  expect(out('cal 1 1970')).toContain('January 1970\nSu Mo Tu We Th Fr Sa\n             1  2  3');
  expect(out('cal 13 2026')).toContain('1 to 12');
});
test('bc', () => {
  expect(out('echo "2+3*4" | bc')).toBe('14');
  expect(out('echo "scale=2; 10/4" | bc')).toBe('2.50');
  expect(out('echo "1/0" | bc')).toContain('divide by zero');
  expect(out('echo "alert(1)" | bc')).toContain('syntax error');
});
test('every registered command has a manual description', () => {
  for (const name of Object.keys(COMMANDS)) expect(String(out(`man ${name}`).includes('undefined'))).toBe('false');
});
