# Records `saturday plugin add`, registering the shared fake plugin fixture
# (never a real credential-bearing plugin) against the __metadata handshake.
# $FAKEPLUGIN_PATH is exported by ../scripts/demo-check.sh and expanded by the
# recorded shell at Enter time — this tape must run before plugin-list.tape
# and plugin-remove.tape, which depend on this registration.

Output plugin-add.gif

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600

Type `saturday plugin add "$FAKEPLUGIN_PATH"`
Enter
Sleep 1s
