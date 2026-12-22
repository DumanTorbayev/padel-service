# Commands

- `cd <dir>` — change directory (`~` = home folder)
- `pwd` — print the current directory
- `ls -la` — list all files with details, including hidden ones (`.env`)
- `echo $PATH` — print the folders where the shell looks for programs
- `which <program>` — show the full path of a program found via `$PATH`
- `<cmd1> | <cmd2>` — pipe: send the output of cmd1 to cmd2
- `grep <text>` — keep only lines that contain the text
- `-rw-r--r--` — permissions: type, then owner / group / others (r = read, w = write, x = execute)
- `Ctrl+C` — stop (terminate) the running process (SIGINT)
- `Ctrl+Z` — pause the running process (SIGTSTP); it still holds memory and ports
- `jobs` — list processes started from this terminal window
- `fg` — bring a paused/background process back to the foreground
- `<cmd> &` — start a process in the background
- `ps aux` — list all processes; PID is the 2nd column
- `kill <PID>` — ask a process to terminate (SIGTERM)
- `pgrep -l <name>` — find processes by name (PID + name), without the grep noise
- `lsof -i :<port>` — show which process holds a port (fix for EADDRINUSE / Address already in use)
