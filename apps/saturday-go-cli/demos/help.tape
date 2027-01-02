# Records `saturday help` listing built-in commands and installed plugins.
# Run only via `make demo-check` (see ../scripts/demo-check.sh), which exports
# PATH, SATURDAY_HOME, and sets the working directory so this tape's relative
# Output path never lands inside the repository.

Output help.gif

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600

Type "saturday help"
Enter
Sleep 1s
