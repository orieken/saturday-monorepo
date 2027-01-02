# Records `saturday plugin remove`, then the empty list. Needs plugin-add.tape to run first.
# Run through `make demo` (scripts/demo.sh), which puts saturday, sat and the
# fixtures on PATH. SATURDAY_HOME is a temporary folder, so a demo never reads
# or changes your own plugin registry.

Output "out/plugin-remove.gif"

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600
Env SATURDAY_HOME "/tmp/saturday-demo"

Type "saturday plugin remove fake"
Enter
Sleep 2s

Type "saturday plugin list"
Enter
Sleep 3s
