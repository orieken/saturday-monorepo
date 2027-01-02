# Records `saturday plugin remove`. Depends on plugin-add.tape having already
# registered the fake plugin fixture (name "fake") in the shared SATURDAY_HOME
# for this demo-check run — see ../scripts/demo-check.sh's fixed tape order.

Output plugin-remove.gif

Require saturday

Set Shell "bash"
Set FontSize 20
Set Width 1200
Set Height 600

Type "saturday plugin remove fake"
Enter
Sleep 1s

Type "saturday plugin list"
Enter
Sleep 1s
