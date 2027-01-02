// Command saturday is a thin dispatcher, modeled on git <verb>/git-<verb>:
// an unrecognized subcommand runs saturday-<name>, found first in the
// registry and then on PATH. This file is the only place that wires the
// concrete registry and metadata adapters into internal/dispatch.
package main

import (
	"context"
	"fmt"
	"os"

	"charm.land/fang/v2"
	"github.com/spf13/cobra"

	"saturday/cli/internal/dispatch"
	"saturday/cli/internal/domain"
	"saturday/cli/internal/metadata"
	"saturday/cli/internal/registry"
	"saturday/cli/internal/render"
)

// version and commit are overridden at build time via -ldflags (see
// ../../Makefile).
var (
	version = "0.1.0"
	commit  = "unknown"
)

func main() {
	os.Exit(run(os.Args[1:]))
}

// run never lets a built-in command's own flag parsing (cobra/fang) see a
// plugin's arguments: a name that is not reserved bypasses cobra entirely,
// so `saturday atlas --help` hands `--help` to the atlas plugin verbatim
// instead of cobra intercepting it as saturday's own help flag.
func run(args []string) int {
	store := registry.New(registry.Home())
	if err := store.Validate(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		return 2
	}
	fetcher := metadata.New()

	if len(args) == 0 {
		render.Help(os.Stdout, dispatch.Help(store, fetcher))
		return 0
	}

	name := args[0]
	if !dispatch.IsReserved(name) {
		return dispatch.NewDispatcher(store).Run(name, args[1:])
	}

	dispatch.WarnIfShadowedBuiltin(store, name, os.Stderr)
	a := &app{store: store, fetcher: fetcher}
	root := a.buildRootCommand()
	root.SetArgs(args)
	if err := fang.Execute(context.Background(), root, fang.WithVersion(version), fang.WithCommit(commit)); err != nil {
		return 1
	}
	return a.exitCode
}

// app holds the adapters and flag-set exit code the built-in cobra commands
// share. RunE handlers print their own error text and set exitCode rather
// than returning an error, so fang never double-prints a generic error box
// over messages the spec pins the exact wording of.
type app struct {
	store    *registry.Store
	fetcher  *metadata.Fetcher
	exitCode int
}

func (a *app) buildRootCommand() *cobra.Command {
	root := &cobra.Command{
		Use:   "saturday",
		Short: "Run and manage saturday plugins",
		RunE: func(cmd *cobra.Command, args []string) error {
			render.Help(cmd.OutOrStdout(), dispatch.Help(a.store, a.fetcher))
			return nil
		},
	}
	root.AddCommand(a.versionCmd(), a.pluginCmd(), a.doctorCmd(), a.helpCmd())
	return root
}

func (a *app) helpCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "help",
		Short: "List built-in commands and installed plugins",
		RunE: func(cmd *cobra.Command, args []string) error {
			render.Help(cmd.OutOrStdout(), dispatch.Help(a.store, a.fetcher))
			return nil
		},
	}
}

func (a *app) versionCmd() *cobra.Command {
	var asJSON bool
	cmd := &cobra.Command{
		Use:   "version",
		Short: "Print the saturday version",
		RunE: func(cmd *cobra.Command, args []string) error {
			return render.Version(cmd.OutOrStdout(), domain.VersionInfo{Version: version, Commit: commit}, asJSON)
		},
	}
	cmd.Flags().BoolVar(&asJSON, "json", false, "print as JSON")
	return cmd
}

func (a *app) doctorCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "doctor",
		Short: "Check plugin and environment health (not available yet)",
		RunE: func(cmd *cobra.Command, args []string) error {
			render.Doctor(cmd.OutOrStdout(), dispatch.DoctorNotAvailableMessage)
			a.exitCode = 2
			return nil
		},
	}
}

func (a *app) pluginCmd() *cobra.Command {
	cmd := &cobra.Command{Use: "plugin", Short: "Register, list, and remove plugin binaries"}
	cmd.AddCommand(a.pluginAddCmd(), a.pluginListCmd(), a.pluginRemoveCmd())
	return cmd
}

func (a *app) pluginAddCmd() *cobra.Command {
	var force bool
	cmd := &cobra.Command{
		Use:   "add <path>",
		Short: "Register a plugin binary after validating its __metadata handshake",
		Args:  cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			entry, err := dispatch.AddPlugin(a.store, a.fetcher, args[0], force)
			if err != nil {
				_, _ = fmt.Fprintln(cmd.ErrOrStderr(), err)
				a.exitCode = 2
				return nil
			}
			render.PluginAdded(cmd.OutOrStdout(), entry)
			return nil
		},
	}
	cmd.Flags().BoolVar(&force, "force", false, "overwrite an existing registration with the same name")
	return cmd
}

func (a *app) pluginListCmd() *cobra.Command {
	var asJSON bool
	cmd := &cobra.Command{
		Use:   "list",
		Short: "List every known plugin",
		RunE: func(cmd *cobra.Command, args []string) error {
			return render.PluginList(cmd.OutOrStdout(), dispatch.ListPlugins(a.store, a.fetcher), asJSON)
		},
	}
	cmd.Flags().BoolVar(&asJSON, "json", false, "print as JSON")
	return cmd
}

func (a *app) pluginRemoveCmd() *cobra.Command {
	return &cobra.Command{
		Use:   "remove <name>",
		Short: "Remove a plugin's registry entry",
		Args:  cobra.ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			if err := dispatch.RemovePlugin(a.store, args[0]); err != nil {
				_, _ = fmt.Fprintln(cmd.ErrOrStderr(), err)
				a.exitCode = 1
				return nil
			}
			render.PluginRemoved(cmd.OutOrStdout(), args[0])
			return nil
		},
	}
}
