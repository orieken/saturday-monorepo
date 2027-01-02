# Records `saturday atlas init` and `saturday atlas scan` on a copy of the demo shop.
# The Atlas plugin is registered out of view first.
# Run through `make demo` (scripts/demo.sh), which puts saturday, sat and the
# fixtures on PATH. SATURDAY_HOME is a temporary folder, so a demo never reads
# or changes your own plugin registry.

Output "out/atlas.gif"

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600
Env SATURDAY_HOME "/tmp/saturday-demo"

Hide
Type `saturday plugin add "$ATLAS_PLUGIN_PATH" && clear`
Enter
Sleep 2s
Show

Type "saturday atlas init ye-olde-magic-shop"
Enter
Sleep 2s

Type "saturday atlas scan ye-olde-magic-shop --out atlas.html"
Enter
Sleep 5s
Sleep 3s
