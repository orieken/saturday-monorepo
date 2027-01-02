# Records `saturday doctor`. Slice 1 ships only the "not available yet" message.
# Run through `make demo` (scripts/demo.sh), which puts saturday, sat and the
# fixtures on PATH. SATURDAY_HOME is a temporary folder, so a demo never reads
# or changes your own plugin registry.

Output "out/doctor.gif"

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600
Env SATURDAY_HOME "/tmp/saturday-demo"

Type "saturday doctor"
Enter
Sleep 3s
