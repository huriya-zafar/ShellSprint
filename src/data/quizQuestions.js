export const LEVELS = ['Beginner', 'Intermediate', 'Challenge'];
export const TYPES = { m: 'Multiple choice', s: 'Scenario', o: 'Output prediction', y: 'Syntax' };

// [type, prompt, [correct option first, then three wrong], explanation, commands that prove an output question]
const beginner = [
  ['m', 'Which command prints the current directory?', ['pwd', 'ls', 'cd', 'whoami'], 'pwd means print working directory.'],
  ['m', 'Which option makes ls show hidden entries?', ['-a', '-l', '-h', '-R'], '-a includes names that start with a dot.'],
  ['s', 'You are in /home/student/Projects and want to go up one level. What do you type?', ['cd ..', 'cd -p', 'cd up', 'pwd ..'], '.. means the parent directory.'],
  ['m', 'Which command creates a directory?', ['mkdir', 'touch', 'rmdir', 'cat'], 'mkdir makes directories.'],
  ['s', 'You need an empty file called todo.txt. Which command creates it?', ['touch todo.txt', 'mkdir todo.txt', 'cat todo.txt', 'cd todo.txt'], 'touch creates an empty file when none exists.'],
  ['s', 'You want to delete the file old.txt. Which command does it?', ['rm old.txt', 'rmdir old.txt', 'clear old.txt', 'mv old.txt'], 'rm removes files. rmdir only removes empty folders.'],
  ['m', 'Which command prints the whole content of a short file?', ['cat', 'ls', 'pwd', 'touch'], 'cat writes file content to the terminal.'],
  ['y', 'Which line correctly copies a.txt to b.txt?', ['cp a.txt b.txt', 'cp a.txt', 'copy a.txt b.txt', 'cp a.txt > b.txt'], 'cp takes the source first, then the destination.'],
  ['o', 'What does this print?\necho "Hello Linux"', ['Hello Linux', '"Hello Linux"', 'echo Hello Linux', 'Hello'], 'Quotes group the words and are not printed.', ['echo "Hello Linux"']],
  ['o', 'You start in your home folder. What does the last command print?\ncd Projects\npwd', ['/home/student/Projects', '/home/student', 'Projects', '/Projects'], 'pwd prints the full path.', ['cd Projects', 'pwd']],
];
const intermediate = [
  ['m', 'What does the -p option of mkdir do?', ['Creates missing parent directories', 'Sets permissions', 'Prints each file', 'Protects the directory'], '-p creates every missing folder in the path.'],
  ['s', 'You must copy the folder Projects with everything inside. Which command works?', ['cp -r Projects backup', 'cp Projects backup', 'mv -r Projects backup', 'cp -i Projects backup'], 'Copying a directory needs -r.'],
  ['s', 'Find "error" in app.log, whether it is written in capitals or not.', ['grep -i error app.log', 'grep -v error app.log', 'grep -c error app.log', 'find app.log error'], '-i ignores letter case.'],
  ['y', 'Which line correctly finds all .txt files below the current folder?', ['find . -name "*.txt"', 'find . -name *.txt', 'find -file "*.txt"', 'ls -name "*.txt"'], 'Quote the pattern. This simulator rejects an unquoted *.'],
  ['m', 'Which command lets only the owner read and write secret.txt?', ['chmod 600 secret.txt', 'chmod 777 secret.txt', 'chmod 444 secret.txt', 'chmod 700 secret'], '6 is read and write. The zeros give others nothing.'],
  ['m', 'What does >> do?', ['Appends output to a file', 'Overwrites a file', 'Sends output to a command', 'Compares two files'], '>> adds to the end. > replaces the content.'],
  ['y', 'Which line shows the first 3 lines of data.txt?', ['head -n 3 data.txt', 'head data.txt 3', 'tail -n 3 data.txt', 'head -l 3 data.txt'], '-n sets the number of lines.'],
  ['o', 'What does the last command print?\necho pear > f\necho apple >> f\necho pear >> f\nsort f | uniq', ['apple\npear', 'pear\napple\npear', 'apple\npear\npear', 'pear\napple'], 'sort groups equal lines, then uniq merges them.', ['echo pear > f', 'echo apple >> f', 'echo pear >> f', 'sort f | uniq']],
  ['o', 'What does the last command print?\necho one > f\necho two >> f\nwc -l f', ['2 f', '1 f', '8 f', 'one two'], 'wc -l counts lines.', ['echo one > f', 'echo two >> f', 'wc -l f']],
  ['o', 'What does the last command print?\necho cat > f\necho dog >> f\necho cat >> f\ngrep -c cat f', ['2', '3', 'cat\ncat', '1'], '-c prints the number of matching lines.', ['echo cat > f', 'echo dog >> f', 'echo cat >> f', 'grep -c cat f']],
];
const challenge = [
  ['s', 'mkdir /data says "Permission denied". What is the right fix?', ['sudo mkdir /data', 'mkdir -p /data', 'chmod 777 data', 'touch /data'], '/ belongs to root, so creating there needs sudo.'],
  ['o', 'What does the last command print?\ntouch a\nchmod 400 a\necho hi > a', ['shell: a: Permission denied', 'hi', 'No output', 'chmod: a: not found'], 'Mode 400 allows reading only.', ['touch a', 'chmod 400 a', 'echo hi > a']],
  ['s', 'cat notes.txt fails with "Permission denied" and you own the file. What fixes it?', ['chmod u+r notes.txt', 'chmod u+x notes.txt', 'touch notes.txt', 'mv notes.txt n.txt'], 'Reading needs the r permission for the owner.'],
  ['o', 'What does the last command print?\necho first > f\necho second > f\ncat f', ['second', 'first\nsecond', 'first', 'second\nfirst'], '> replaces the file each time.', ['echo first > f', 'echo second > f', 'cat f']],
  ['o', 'What does the last command print?\necho ERROR > log\necho ok >> log\necho ERROR >> log\ngrep ERROR log | wc -l', ['2', '3', '2 log', 'ERROR'], 'grep passes two lines to wc. Piped input has no file name.', ['echo ERROR > log', 'echo ok >> log', 'echo ERROR >> log', 'grep ERROR log | wc -l']],
  ['s', 'Which sequence makes a folder lab, enters it and creates run.sh inside?', ['mkdir lab, cd lab, touch run.sh', 'cd lab, mkdir lab, touch run.sh', 'touch run.sh, mkdir lab, cd lab', 'mkdir lab, touch run.sh, cd lab'], 'A folder must exist before you enter it, and you must be inside before creating.'],
  ['s', 'Which sequence records a new file in a fresh Git project?', ['git init, git add ., git commit -m "start"', 'git commit -m "start", git add ., git init', 'git add ., git init, git log', 'git init, git commit -m "start", git add .'], 'Initialise, stage, then commit.'],
  ['o', 'What does the last command print?\nsudo systemctl stop ssh\nsystemctl is-active ssh', ['inactive', 'active', 'stopped', 'disabled'], 'is-active reports active or inactive.', ['sudo systemctl stop ssh', 'systemctl is-active ssh']],
  ['y', 'Which line saves only the lines containing fail from run.log into fails.txt?', ['grep fail run.log > fails.txt', 'grep fail > run.log fails.txt', 'run.log > grep fail > fails.txt', 'grep fails.txt < run.log'], 'Command and input come first, then the redirection.'],
  ['s', 'You ran gzip report.txt and now need the text back. What do you run?', ['gunzip report.txt.gz', 'unzip report.txt', 'cat report.txt', 'gzip -k report.txt'], 'gzip replaced the file with report.txt.gz; gunzip restores it.'],
];

export const QUESTIONS = [beginner, intermediate, challenge].flatMap((list, level) => list.map(([type, prompt, choices, explanation, proof], i) => {
  const shift = (i + level) % 4; // spreads the correct answer across the four positions
  return { id: `${LEVELS[level][0].toLowerCase()}${i + 1}`, level: LEVELS[level], type, prompt, explanation, proof,
    options: [...choices.slice(shift), ...choices.slice(0, shift)], answer: (4 - shift) % 4 };
}));
