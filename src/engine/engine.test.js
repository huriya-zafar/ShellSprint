import { test, expect } from 'vitest';
import { REQUIRED } from './catalog.js';
import { saveFile, viCommand, deleteLine, findLine } from './tools.js';
import { createState, run, COMMANDS } from './engine.js';

const session = (...lines) => lines.reduce((r, line) => run(r.state, line, 0), { state: createState() });
const out = (...lines) => session(...lines).output;

test('catalog: 61 unique IDs, 61 registered, no extras', () => {
  expect(REQUIRED.length).toBe(61);
  expect(new Set(REQUIRED).size).toBe(61);
  expect(Object.keys(COMMANDS).length).toBe(61);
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

const node = (r, path) => path.split('/').filter(Boolean).reduce((n, k) => n.children.get(k), r.state.root);
const welcome = '/home/student/welcome.txt';
test('chmod changes the mode and is enforced', () => {
  expect(String(node(session('chmod 600 welcome.txt'), welcome).mode)).toBe('384');
  expect(out('chmod u-r welcome.txt', 'cat welcome.txt')).toContain('Permission denied');
  expect(out('chmod a-w welcome.txt', 'echo x > welcome.txt')).toContain('Permission denied');
  expect(out('chmod u-x Projects', 'cd Projects')).toContain('Permission denied');
  expect(out('chmod 999 welcome.txt')).toContain('invalid mode');
});
test('chown and chgrp need the right user', () => {
  expect(node(session('sudo chown root:root welcome.txt'), welcome).owner).toBe('root');
  expect(out('chown root welcome.txt')).toContain('Permission denied');
  expect(node(session('chgrp sudo welcome.txt'), welcome).group).toBe('sudo');
  expect(out('chgrp nobody welcome.txt')).toContain('invalid group');
});
test('useradd, usermod, userdel change virtual users', () => {
  const add = 'sudo useradd -m asha';
  expect(node(session(add), '/home/asha').owner).toBe('asha');
  expect(out('useradd asha')).toContain('Permission denied');
  expect(out(add, add)).toContain('already exists');
  expect(session(add, 'sudo usermod -aG sudo asha').state.users.get('asha').groups.join()).toBe('asha,sudo');
  expect(out('sudo usermod -s /bin/sh nobody')).toContain('does not exist');
  const gone = session(add, 'sudo userdel -r asha');
  expect(String(gone.state.users.has('asha'))).toBe('false');
  expect(String(node(gone, '/home').children.has('asha'))).toBe('false');
  expect(out('sudo userdel student')).toContain('protected');
});
test('passwd stores no password', () => {
  const r = session('passwd');
  expect(r.output).toContain('No password was requested');
  expect(String(r.state.users.get('student').passwordChanged)).toBe('true');
  expect(out('passwd root')).toContain('Permission denied');
  expect(session('passwd hunter2').state.history.join()).toBe('passwd');
});
test('sudo raises rights for one command only', () => {
  expect(out('sudo whoami')).toBe('root');
  expect(out('sudo whoami', 'whoami')).toBe('student');
  expect(out('mkdir /data')).toContain('Permission denied');
  expect(node(session('sudo mkdir /data'), '/data').owner).toBe('root');
  expect(out('sudo')).toContain('give a command');
});

test('id reports the named user before and after useradd and userdel', () => {
  const add = 'sudo useradd testuser';
  const del = 'sudo userdel testuser';
  expect(out('id testuser')).toBe("id: 'testuser': no such user");
  expect(out(add, 'id testuser')).toBe('uid=1001(testuser) gid=1001(testuser) groups=1001(testuser)');
  expect(out(add, del, 'id testuser')).toBe("id: 'testuser': no such user");
  expect(out(add, 'id')).toBe('uid=1000(student) gid=1000(student) groups=1000(student),27(sudo)');
  expect(out(add, 'id student')).toContain('uid=1000(student)');
  expect(out(add, 'id root')).toBe('uid=0(root) gid=0(root) groups=0(root)');
  expect(out('sudo id')).toContain('uid=0(root)');
  expect(out('id student root')).toContain('at most one');
});

test('extra arguments are rejected', () => {
  expect(out('whoami x')).toBe("whoami: extra operand 'x'");
  expect(out('uname -a x')).toBe("uname: extra operand 'x'");
  expect(out('pwd x')).toBe('pwd: too many arguments');
  expect(out('hostname x')).toContain('not supported');
  expect(out('sudo whoami x')).toContain('extra operand');
  for (const cmd of ['uptime x', 'clear x', 'history x', 'cd Projects x', 'man ls x', 'locate a b']) expect(out(cmd)).toContain(cmd.split(' ')[0]);
  expect(out('uname -a')).toContain('Linux shellsprint');
  expect(out('cd Projects', 'pwd')).toBe('/home/student/Projects');
});
const add = 'sudo useradd -m testuser';
const del = 'sudo userdel testuser';
const delAll = 'sudo userdel -r testuser';
const has = (r) => String(node(r, '/home').children.has('testuser'));
test('a retained home does not pass to a new account', () => {
  const r = session(add, del, add);
  expect(r.output).toContain('already exists');
  expect(String(r.state.users.get('testuser').uid)).toBe('1002');
  expect(node(r, '/home/testuser').owner).toBe('1001');
  expect(node(r, '/home/testuser').group).toBe('1001');
  expect(has(session(add, del, add, delAll))).toBe('true');
  expect(node(session(add, del, add, 'sudo chown testuser:testuser /home/testuser'), '/home/testuser').owner).toBe('testuser');
});
test('userdel -r removes only what the user owns', () => {
  expect(has(session(add, delAll))).toBe('false');
  const kept = session(add, 'sudo touch /home/testuser/rootfile', delAll);
  expect(kept.output).toContain('not removed');
  expect(has(kept)).toBe('true');
  expect(String(kept.state.users.has('testuser'))).toBe('false');
  const renamed = session(add, 'sudo usermod -l bo testuser', 'sudo userdel -r bo');
  expect(has(renamed)).toBe('false');
});
test('a group with other members is kept', () => {
  const r = session(add, 'sudo useradd asha', 'sudo usermod -aG testuser asha', del);
  expect(String(r.state.groups.has('testuser'))).toBe('true');
  expect(node(r, '/home/testuser').group).toBe('testuser');
  expect(out(add, 'sudo useradd asha', 'sudo usermod -aG testuser asha', del, add)).toContain('already exists');
});

test('vi, nano and less open a screen or report errors', () => {
  expect(session('nano new.txt').ui.type).toBe('nano');
  expect(session('vi welcome.txt').ui.content).toContain('Welcome');
  expect(session('cat welcome.txt | less').ui.content).toContain('Welcome');
  expect(out('vi')).toContain('one file');
  expect(out('nano Projects')).toContain('Is a directory');
  expect(out('less nope')).toContain('No such file');
  expect(out('nano a > b')).toContain('cannot be used');
});
test('editor saving and keys', () => {
  const r = session('pwd');
  saveFile(r.state, '/home/student/new.txt', 'hi\n');
  expect(run(r.state, 'cat new.txt').output).toBe('hi');
  let message = '';
  try { saveFile(r.state, '/home/x', 'no'); } catch (e) { message = e.message; }
  expect(message).toContain('Permission denied');
  expect(viCommand('q', true).error).toContain('No write');
  expect(String(viCommand('wq', true).save)).toBe('true');
  expect(deleteLine('a\nb\nc', 2)).toBe('a\nc');
  expect(String(findLine(['a', 'bc'], 'c', 0))).toBe('1');
});
test('script records until exit', () => {
  const log = out('script log', 'pwd', 'exit', 'whoami', 'cat log');
  expect(log).toBe('$ pwd\n/home/student');
  expect(out('script a b')).toContain('one file');
  expect(out('script /nope/log')).toContain('No such file');
});
test('gzip and gunzip', () => {
  expect(out('gzip welcome.txt', 'ls')).toContain('welcome.txt.gz');
  expect(out('gzip welcome.txt', 'gunzip welcome.txt.gz', 'cat welcome.txt')).toContain('Welcome');
  expect(out('gzip -k welcome.txt', 'ls')).toContain('welcome.txt  welcome.txt.gz');
  expect(out('gzip nope')).toContain('No such file');
  expect(out('touch f.gz', 'gunzip f.gz')).toContain('not a simulator');
});
test('zip and unzip', () => {
  const make = ['echo data > Projects/f', 'zip -r p Projects'];
  expect(out(...make, 'unzip -l p.zip')).toBe('Projects/');
  expect(out(...make, 'unzip -d out p.zip', 'cat out/Projects/f')).toBe('data');
  expect(out(...make, 'unzip p.zip')).toContain('exists, skipped');
  expect(out('zip a.zip')).toContain('use zip');
  expect(out('unzip welcome.txt')).toContain('not a simulator');
});
test('ip and ifconfig', () => {
  expect(out('ip addr')).toContain('192.0.2.10');
  expect(out('ip route')).toContain('default via');
  expect(out('ip link set')).toContain('only "show"');
  expect(out('ifconfig lo')).toContain('127.0.0.1');
  expect(out('ifconfig wlan9')).toContain('Device not found');
});

test('registered commands are exactly the required 61', () => expect(Object.keys(COMMANDS).sort().join()).toBe([...REQUIRED].sort().join()));
test('wget', () => {
  expect(out('wget https://example.com/notes.txt', 'cat notes.txt')).toContain('Sample download');
  expect(out('wget https://example.com/', 'wget https://example.com/', 'ls')).toContain('index.html.1');
  expect(out('wget https://google.com')).toContain('only these sample URLs');
  expect(out('wget')).toContain('use wget');
});
test('ping', () => {
  expect(out('ping -c 2 localhost')).toContain('2 received');
  expect(out('ping 10.0.0.9')).toContain('100% packet loss');
  expect(out('ping nowhere')).toContain('not known');
  expect(out('ping -c 99 localhost')).toContain('1 to 10');
});
test('systemctl changes service state', () => {
  expect(out('sudo systemctl stop ssh', 'systemctl is-active ssh')).toBe('inactive');
  expect(out('systemctl stop ssh')).toContain('Permission denied');
  expect(out('systemctl status nope')).toContain('could not be found');
});
test('apt changes packages', () => {
  expect(out('sudo apt install -y nginx', 'systemctl is-active nginx')).toBe('active');
  expect(out('sudo apt install nginx', 'sudo apt remove nginx', 'systemctl status nginx')).toContain('could not be found');
  expect(out('apt install tree')).toContain('Permission denied');
  expect(out('sudo apt install nope')).toContain('Unable to locate');
});
test('git tracks changes and commits', () => {
  const start = ['cd Projects', 'git init', 'echo one > a'];
  const done = [...start, 'git add .', 'git commit -m "first"'];
  expect(out(...start, 'git status')).toContain('untracked: a');
  expect(out(...done, 'git status')).toContain('working tree clean');
  expect(out(...done, 'git log')).toContain('first');
  expect(out(...done, 'echo two > a', 'git diff')).toBe('diff a\n-one\n+two');
  expect(out(...done, 'rm a', 'git add a', 'git status')).toContain('deleted: a');
  expect(out('git status')).toContain('not a git repository');
  expect(out(...start, 'git commit -m x')).toContain('nothing to commit');
  expect(out(...start, 'git add nope')).toContain('did not match');
});
test('python3 subset', () => {
  expect(out('python3 --version')).toContain('limited subset');
  expect(out("python3 -c 'print(\"Hi\", 2); print(1.50)'")).toBe('Hi 2\n1.5');
  expect(out("echo \"print('file')  # note\" > a.py", 'python3 a.py')).toBe('file');
  expect(out("python3 -c 'import os'")).toContain('unsupported');
  expect(out("python3 -c 'print(1+1)'")).toContain('unsupported');
  expect(out('python3')).toContain('not supported');
});
test('exit and reboot', () => {
  expect(out('exit', 'ls')).toContain('Session ended');
  expect(out('exit', 'reboot', 'pwd')).toBe('/home/student');
  expect(out('reboot')).toContain('Permission denied');
  const r = session('touch keep', 'sudo systemctl stop ssh', 'cd Projects', 'sudo reboot');
  expect(String(r.state.services.get('ssh').active)).toBe('true');
  expect(r.state.cwd).toBe('/home/student');
  expect(run(r.state, 'ls').output).toContain('keep');
  expect(out('exit now')).toContain('at most one number');
  expect(out('exit | cat', 'whoami')).toBe('student');
});
