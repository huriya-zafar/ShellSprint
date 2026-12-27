// id :: level(B/I/A) safety(s/c/d) :: explanation :: real use :: options :: example :: example :: common mistake
export default {
'Files and folders': `
pwd::Bs::Shows the folder you are in.::Checking your location before changing files.::None::pwd::cd Projects ;; pwd::Assuming you are in your home folder.
ls::Bs::Lists what a folder contains.::Seeing which files exist.::-l details; -a hidden entries; -h readable sizes; -R subfolders::ls -l::ls -a Projects::Forgetting that names starting with a dot are hidden.
cd::Bs::Moves you to another folder.::Working inside a project.::.. parent; ~ home; - previous::cd Projects ;; pwd::cd Documents ;; cd .. ;; pwd::Typing the wrong capital letters.
mkdir::Bs::Creates folders.::Organising coursework.::-p also creates parent folders::mkdir lab ;; ls::mkdir -p os/week1 ;; ls -R os::Leaving out -p when the parent is missing.
rmdir::Bc::Removes empty folders.::Cleaning up unused folders.::None::rmdir Downloads ;; ls::mkdir temp ;; rmdir temp::Using it on a folder that still has files.
rm::Bd::Deletes files or folders permanently.::Removing files you no longer need.::-r folders; -f ignore missing; -i ask first::rm fruits.txt ;; ls::touch old.txt ;; rm -i old.txt ;; y::Using -rf without checking the path.
touch::Bs::Creates an empty file or updates its time.::Starting a new file.::None::touch notes.txt ;; ls::touch a.txt b.txt ;; ls::Expecting it to add text.
cp::Bc::Copies files and folders.::Making a backup.::-r folders; -i ask before replacing::cp fruits.txt backup.txt ;; ls::cp -r Projects ProjectsCopy ;; ls::Forgetting -r for folders.
mv::Bc::Moves or renames.::Renaming a report.::-i ask first; -n never replace::mv fruits.txt list.txt ;; ls::mv fruits.txt Documents ;; ls Documents::Replacing an existing file by accident.
find::Is::Searches a folder tree.::Locating a lost file.::-name pattern; -type f or d; -size::find . -name "*.txt"::find . -type d::Leaving the pattern unquoted.
locate::Is::Finds paths containing some text.::Quickly finding a file by name.::-i ignore case::locate fruits::locate -i WELCOME::Expecting it to search inside files.
file::Bs::Describes what kind of item something is.::Checking before opening a file.::None::file welcome.txt::file Projects::Trusting the file extension alone.
stat::Is::Shows details such as size and permissions.::Checking when a file changed.::None::stat welcome.txt::stat Projects::Confusing modify time with creation time.
which::Bs::Shows where a command is stored.::Checking a command is installed.::None::which ls::which grep cat::Expecting a path for built-ins such as cd.`,
'Viewing and editing': `
vi::Ic::A keyboard editor with modes.::Editing files on a server.::i insert; Esc normal; :w save; :q quit; dd delete line::vi notes.txt::vi welcome.txt::Typing text while still in normal mode.
nano::Bc::A simple text editor.::Making a quick edit.::Ctrl+O save; Ctrl+X exit::nano notes.txt::nano welcome.txt::Leaving without saving.
less::Bs::Reads text one page at a time.::Reading long logs.::space next; b back; / search; q quit::less welcome.txt::cat fruits.txt | less::Not knowing that q quits.
cat::Bs::Prints file contents.::Reading a short file.::-n number lines::cat fruits.txt::cat -n welcome.txt::Using it on very long files.
head::Bs::Shows the first lines.::Previewing data.::-n number of lines::head -n 2 fruits.txt::cat fruits.txt | head -n 1::Expecting more than ten lines by default.
tail::Bs::Shows the last lines.::Checking recent log entries.::-n number of lines::tail -n 1 fruits.txt::cat fruits.txt | tail -n 2::Confusing it with head.`,
'Text tools': `
sort::Is::Puts lines in order.::Ordering a list of names.::-r reverse; -n numeric; -u unique::sort fruits.txt::sort -r fruits.txt::Sorting numbers without -n.
uniq::Is::Merges repeated neighbouring lines.::Counting repeated entries.::-c count; -d repeats only; -u singles only::uniq fruits.txt::sort fruits.txt | uniq -c::Not sorting first.
cmp::Is::Compares two files byte by byte.::Checking a copy is identical.::None::cmp fruits.txt welcome.txt::cp fruits.txt c.txt ;; cmp fruits.txt c.txt::Thinking no output means failure.
diff::Is::Shows changed lines.::Reviewing edits.::-u unified view::cp fruits.txt c.txt ;; echo kiwi >> c.txt ;; diff fruits.txt c.txt::diff -u fruits.txt welcome.txt::Mixing up the order of the files.
grep::Is::Finds lines matching a pattern.::Searching logs for errors.::-i ignore case; -n line numbers; -v invert; -c count; -r folders::grep apple fruits.txt::cat fruits.txt | grep -n banana::Not quoting patterns with spaces.
egrep::Is::Searches with extended patterns.::Matching one of several words.::-i; -n; -v; -c; -r, as in grep::egrep "apple|banana" fruits.txt::egrep -c "a+" fruits.txt::Using it in new scripts instead of grep -E.
wc::Bs::Counts lines, words and bytes.::Measuring a file.::-l lines; -w words; -c bytes::wc fruits.txt::cat fruits.txt | wc -l::Reading the byte count as characters.`,
'System and shell': `
whoami::Bs::Shows your user name.::Checking which account you use.::None::whoami::sudo whoami::Forgetting sudo changes it for one command.
id::Bs::Shows user and group numbers.::Checking group membership.::None::id::id root::Mixing up user and group IDs.
hostname::Bs::Shows the machine name.::Knowing which server you are on.::None::hostname::echo "Host:" ;; hostname::Trying to rename the machine with it.
uname::Bs::Shows system information.::Checking the kernel.::-a all; -s system; -r release::uname::uname -a::Expecting the distribution name.
uptime::Bs::Shows how long the system has run.::Checking how long a server has been running.::None::uptime::hostname ;; uptime::Reading load average as a percentage.
clear::Bs::Clears the screen.::Tidying the terminal.::None::clear::pwd ;; clear::Thinking it deletes files.
history::Bs::Lists earlier commands.::Repeating a long command.::-c clear the list::pwd ;; history::ls ;; history -c::Typing secrets that stay in history.
man::Bs::Shows a short manual.::Learning a command.::None::man ls::man grep::Not reading it before guessing options.
echo::Bs::Prints text.::Writing a line into a file.::-n no newline::echo Hello::echo "Hi" > hi.txt ;; cat hi.txt::Using > when you meant >>.
bc::Is::Calculates arithmetic.::Quick maths in a terminal.::scale=N decimal places::echo "2+3*4" | bc::echo "scale=2; 10/4" | bc::Forgetting scale for decimals.
cal::Bs::Shows a calendar.::Checking a weekday.::month and year::cal::cal 3 2027::Typing cal 3 to mean March; it means year 3.
script::Ic::Records a session in a file.::Saving lab work.::-a append::script log ;; pwd ;; exit ;; cat log::script -a log ;; whoami ;; exit::Forgetting to type exit.
exit::Bs::Ends the shell session.::Logging out.::None::exit::exit ;; reboot::Expecting commands to work afterwards.
reboot::Id::Restarts the machine.::Applying system updates.::None::sudo reboot::exit ;; reboot::Rebooting a shared server without warning.
sudo::Id::Runs one command as administrator.::Installing software.::None::sudo whoami::sudo mkdir /data ;; ls /::Using it without understanding the command.`,
'Archives': `
gzip::Ic::Compresses a file into .gz.::Shrinking old logs.::-k keep original::gzip fruits.txt ;; ls::gzip -k welcome.txt ;; ls::Forgetting the original is removed.
gunzip::Ic::Restores a .gz file.::Opening a compressed log.::-k keep archive::gzip fruits.txt ;; gunzip fruits.txt.gz ;; cat fruits.txt::gzip fruits.txt ;; gunzip -k fruits.txt.gz ;; ls::Using it on a zip file.
zip::Is::Bundles files into an archive.::Sharing a project.::-r include folders::zip a.zip fruits.txt ;; ls::zip -r p.zip Projects ;; unzip -l p.zip::Leaving out -r for folders.
unzip::Ic::Extracts a zip archive.::Opening downloaded files.::-l list; -d target folder::zip a.zip fruits.txt ;; unzip -l a.zip::zip a.zip fruits.txt ;; unzip -d out a.zip ;; ls out::Extracting without listing first.`,
'Permissions and users': `
chmod::Id::Changes permissions.::Protecting private files.::-R include contents::chmod 600 welcome.txt ;; ls -l welcome.txt::chmod u+x fruits.txt ;; ls -l fruits.txt::Using 777 to fix every problem.
chown::Ad::Changes the owner.::Handing files to a service account.::-R include contents::sudo chown root welcome.txt ;; ls -l welcome.txt::sudo chown -R root:root Projects ;; ls -l::Forgetting sudo.
chgrp::Ic::Changes the group.::Sharing with a team.::-R include contents::chgrp sudo welcome.txt ;; ls -l welcome.txt::chgrp -R student Projects ;; ls -l::Using a group that does not exist.
useradd::Ac::Creates a user.::Adding a team member.::-m home folder; -s shell::sudo useradd -m asha ;; id asha::sudo useradd -s /bin/bash ali ;; id ali::Forgetting -m.
usermod::Ad::Changes a user.::Granting group access.::-aG add groups; -s shell; -l rename::sudo useradd asha ;; sudo usermod -aG sudo asha ;; id asha::sudo useradd ali ;; sudo usermod -s /bin/bash ali::Using -G without -a, which replaces groups.
userdel::Ad::Deletes a user.::Removing old accounts.::-r remove home::sudo useradd asha ;; sudo userdel asha ;; id asha::sudo useradd -m ali ;; sudo userdel -r ali ;; ls /home::Using -r before backing up.
passwd::Ic::Changes a password.::Securing an account.::None::passwd::sudo useradd asha ;; sudo passwd asha::Writing the password after the command.`,
'Network, services and tools': `
wget::Ic::Downloads a file.::Fetching a resource.::-O output name::wget https://example.com/notes.txt ;; cat notes.txt::wget -O page.html https://example.com/ ;; ls::Downloading from untrusted sites.
ip::Is::Shows network settings.::Finding your address.::addr; link; route::ip addr::ip route::Confusing 127.0.0.1 with your network address.
ifconfig::Is::An older tool showing interfaces.::Reading old guides.::interface name::ifconfig::ifconfig lo::Expecting it on every modern system.
ping::Bs::Tests whether a host replies.::Checking a connection.::-c count::ping -c 2 localhost::ping -c 1 example.com::Assuming no reply always means the host is off.
systemctl::Ac::Controls services.::Restarting a web server.::status; start; stop; restart; enable; disable::systemctl status ssh::sudo systemctl stop ssh ;; systemctl is-active ssh::Confusing enable with start.
apt::Ic::Manages Debian packages.::Installing software.::update; install; remove; list::apt list::sudo apt install tree ;; apt list --installed::Thinking update upgrades programs.
git::Ic::Tracks versions of files.::Saving project history.::init; status; add; commit -m; log; diff::cd Projects ;; git init ;; git status::cd Projects ;; git init ;; touch a ;; git add a ;; git commit -m "first" ;; git log::Committing before git add.
python3::Ac::Runs Python code.::Running small scripts.::--version; -c code::python3 -c 'print("Hello", 5)'::echo "print('Hi')" > hi.py ;; python3 hi.py::Expecting this simulator to run full Python.`,
};
