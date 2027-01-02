# Records `saturday plugin add` registering the fake plugin fixture. Run it before
# plugin-list.tape and plugin-remove.tape, which need that registration.
# Run through `make demo` (scripts/demo.sh), which puts saturday, sat and the
# fixtures on PATH. SATURDAY_HOME is a temporary folder, so a demo never reads
# or changes your own plugin registry.

Output "out/plugin-add.gif"

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600
Env SATURDAY_HOME "/tmp/saturday-demo"

Type `saturday plugin add "$FAKEPLUGIN_PATH"`
Enter
Sleep 3s
