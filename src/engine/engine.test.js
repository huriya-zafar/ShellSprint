import { test, expect } from 'vitest';
import { createState, run, COMMANDS } from './engine.js';

const session = (...lines) => lines.reduce((r, line) => run(r.state, line, 0), { state: createState() });
const out = (...lines) => session(...lines).output;

test('has the 12 Phase 1 commands', () => expect(Object.keys(COMMANDS).length).toBe(12));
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
  expect(out('echo hi > f')).toContain('not supported');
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
