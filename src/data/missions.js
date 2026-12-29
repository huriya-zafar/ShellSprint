import { createState, run } from '../engine/engine.js';

export const LEVELS = ['Beginner', 'Intermediate', 'Challenge'];
const H = '/home/student';
const at = (s, path) => path.split('/').filter(Boolean).reduce((n, part) => n?.children?.get(part), s.root);
const isDir = (s, path) => at(s, `${H}/${path}`)?.type === 'dir';
const text = (s, path) => at(s, `${H}/${path}`)?.content;
const gone = (s, path) => !at(s, `${H}/${path}`);

const mission = (id, level, title, description, tasks, setup, hint, solution, why, check) =>
  ({ id, level, title, description, tasks, setup, hint, solution, why, check });
const REPORT = 'Final report, version 3';

export const MISSIONS = [
  mission('make-projects', 'Beginner', 'Make a Projects folder', 'Your home folder needs a place for coursework.',
    ['Create a folder named Projects in your home folder.'], ['rmdir Projects'], 'The command name is short for "make directory".',
    ['mkdir Projects'], 'mkdir creates a folder. Capital letters matter.', (s) => isDir(s, 'Projects')),
  mission('first-file', 'Beginner', 'Start a notes file', 'You want somewhere to write lecture notes.',
    ['Create a file named notes.txt in your home folder.'], [], 'One command creates an empty file.',
    ['touch notes.txt'], 'touch creates an empty file if none exists.', (s) => text(s, 'notes.txt') !== undefined),
  mission('where-am-i', 'Beginner', 'Where am I?', 'You have been moved somewhere and need to check your location.',
    ['Display the full path of the current directory. Stay in that folder.'], ['cd Documents'], 'Think "print working directory".',
    ['pwd'], 'pwd prints the full path of the folder you are in.', (s, outputs) => s.cwd === `${H}/Documents` && outputs.includes(s.cwd)),
  mission('backup', 'Beginner', 'Back up a file', 'Keep a spare copy before editing.',
    ['Copy welcome.txt into Documents, keeping the original.'], [], 'Copying leaves the source in place.',
    ['cp welcome.txt Documents'], 'cp copies; when the target is a folder the name is kept.',
    (s) => text(s, 'welcome.txt') !== undefined && text(s, 'Documents/welcome.txt') === text(s, 'welcome.txt')),
  mission('course-tree', 'Intermediate', 'Build a course structure', 'Set up folders for your Operating Systems module.',
    ['Create Projects/os/labs.', 'Create Projects/os/notes.'], [], 'One mkdir option also creates missing parent folders.',
    ['mkdir -p Projects/os/labs Projects/os/notes'], '-p creates each missing folder along the path.',
    (s) => isDir(s, 'Projects/os/labs') && isDir(s, 'Projects/os/notes')),
  mission('file-away', 'Intermediate', 'File the report', 'A report was left in your home folder.',
    ['Move report.txt into Documents.'], ['echo draft > report.txt'], 'Moving removes the file from its old place.',
    ['mv report.txt Documents'], 'mv moves a file without leaving a copy.',
    (s) => gone(s, 'report.txt') && text(s, 'Documents/report.txt') === 'draft\n'),
  mission('lost-report', 'Intermediate', 'Find the lost report', 'final.txt is somewhere inside Downloads.',
    ['Find final.txt.', 'Copy it into Documents.'],
    ['mkdir -p Downloads/old/2025 Downloads/photos', `echo "${REPORT}" > Downloads/old/2025/final.txt`],
    'Search the Downloads tree by name.', ['find Downloads -name final.txt', 'cp Downloads/old/2025/final.txt Documents'],
    'find prints the path, which you then give to cp.', (s) => text(s, 'Documents/final.txt') === `${REPORT}\n`),
  mission('errors-only', 'Intermediate', 'Collect the errors', 'A log mixes normal messages with errors.',
    ['Save only the ERROR lines of app.log into errors.txt, in their original order.'],
    ['echo "INFO started" > app.log', 'echo "ERROR disk full" >> app.log', 'echo "INFO retry" >> app.log', 'echo "ERROR no network" >> app.log'],
    'Search for the word, then redirect the result.', ['grep ERROR app.log > errors.txt'], 'grep keeps matching lines and > writes them to a file.',
    (s) => text(s, 'errors.txt') === 'ERROR disk full\nERROR no network\n'),
  mission('tidy-downloads', 'Challenge', 'Organise the downloads', 'Sort loose files into a project. Wildcards are not supported, so name each file.',
    ['Create Projects/site/docs and Projects/site/images.', 'Move a.txt and b.txt into docs.', 'Move photo.jpg into images.'],
    ['touch Downloads/a.txt Downloads/b.txt Downloads/photo.jpg'], 'Make the folders first. mv accepts several sources.',
    ['mkdir -p Projects/site/docs Projects/site/images', 'mv Downloads/a.txt Downloads/b.txt Projects/site/docs', 'mv Downloads/photo.jpg Projects/site/images'],
    'Create the destinations, then move each group.', (s) => ['docs/a.txt', 'docs/b.txt', 'images/photo.jpg'].every((p) => text(s, `Projects/site/${p}`) !== undefined)
      && ['a.txt', 'b.txt', 'photo.jpg'].every((f) => gone(s, `Downloads/${f}`))),
  mission('lock-script', 'Challenge', 'Secure a script', 'deploy.sh must be private to you and your group.',
    ['Give the owner read, write and execute; the group read and execute; others nothing.', 'Save the long listing of deploy.sh into perms.txt as proof.'],
    ['echo "echo deploy" > deploy.sh'], 'Owner, group and others each get one octal digit.',
    ['chmod 750 deploy.sh', 'ls -l deploy.sh > perms.txt'], '7 is rwx, 5 is r-x and 0 is no access.',
    (s) => at(s, `${H}/deploy.sh`)?.mode === 0o750 && Boolean(text(s, 'perms.txt')?.startsWith('-rwxr-x---'))),
];

// Every attempt gets its own machine, built with the normal engine.
export function startMission({ setup }) {
  const state = setup.reduce((s, line) => run(s, line).state, createState());
  state.history = [];
  return state;
}
