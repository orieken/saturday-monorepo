package dispatch

import (
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"syscall"

	"saturday/cli/internal/domain"
)

// Dispatcher runs a plugin by name, connecting stdio and mirroring its exit
// code. It imposes no timeout or output cap of its own: those limits belong
// only to the metadata handshake, never to a dispatched command.
type Dispatcher struct {
	Resolver PluginResolver
	Stdin    io.Reader
	Stdout   io.Writer
	Stderr   io.Writer
}

// NewDispatcher builds a Dispatcher wired to the process's own stdio.
func NewDispatcher(resolver PluginResolver) *Dispatcher {
	return &Dispatcher{Resolver: resolver, Stdin: os.Stdin, Stdout: os.Stdout, Stderr: os.Stderr}
}

// Run resolves name to a plugin and runs it with args, returning the exit
// code the caller (cmd/saturday's main) should exit with.
func (d *Dispatcher) Run(name string, args []string) int {
	plugin, found := d.Resolver.Resolve(name)
	if !found {
		d.printNotFound(name)
		return 2
	}
	if plugin.Source == domain.SourceRegistry && !isExecutable(plugin.Path) {
		_, _ = fmt.Fprintf(d.Stderr, "saturday: plugin %q is registered at %s, which is missing\n", name, plugin.Path)
		return 2
	}
	return d.runPlugin(plugin.Path, args)
}

func isExecutable(path string) bool {
	info, err := os.Stat(path)
	if err != nil || info.IsDir() {
		return false
	}
	return info.Mode()&0o111 != 0
}

func (d *Dispatcher) runPlugin(path string, args []string) int {
	cmd := exec.Command(path, args...)
	cmd.Stdin, cmd.Stdout, cmd.Stderr = d.Stdin, d.Stdout, d.Stderr
	return exitCodeFor(cmd.Run())
}

// exitCodeFor mirrors a plugin's own exit code, or 128+signal when the
// plugin was killed by a signal.
func exitCodeFor(err error) int {
	if err == nil {
		return 0
	}
	var exitErr *exec.ExitError
	if !errors.As(err, &exitErr) {
		return 1
	}
	if status, ok := exitErr.Sys().(syscall.WaitStatus); ok && status.Signaled() {
		return 128 + int(status.Signal())
	}
	return exitErr.ExitCode()
}

func (d *Dispatcher) printNotFound(name string) {
	_, _ = fmt.Fprintf(d.Stderr, "saturday: no plugin named %q\n", name)
	listed := d.Resolver.List()
	if len(listed) == 0 {
		_, _ = fmt.Fprintln(d.Stderr, "No plugins installed. Try: saturday plugin add <path>")
		return
	}
	_, _ = fmt.Fprintln(d.Stderr, "Installed plugins:")
	for _, plugin := range listed {
		_, _ = fmt.Fprintf(d.Stderr, "  %s\n", plugin.Name)
	}
	_, _ = fmt.Fprintln(d.Stderr, "Try: saturday plugin add <path>")
}

// WarnIfShadowedBuiltin prints exactly one stderr warning when name is a
// built-in that a registered or PATH plugin also claims. The built-in always
// runs regardless; this only makes the shadowing visible.
func WarnIfShadowedBuiltin(resolver PluginResolver, name string, stderr io.Writer) {
	if !IsReserved(name) {
		return
	}
	if _, found := resolver.Resolve(name); found {
		_, _ = fmt.Fprintf(stderr, "saturday: a plugin named %q exists but %q is a built-in command; running the built-in\n", name, name)
	}
}
