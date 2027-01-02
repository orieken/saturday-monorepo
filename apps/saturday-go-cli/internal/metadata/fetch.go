// Package metadata is the adapter implementing dispatch.MetadataFetcher for
// the constrained `<path> __metadata` handshake: a 2s timeout and a 64KiB
// stdout cap, isolated from internal/dispatch's unconstrained plugin run,
// which has neither limit.
package metadata

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"os/exec"
	"time"

	"saturday/cli/internal/domain"
)

// Timeout bounds how long a __metadata call may take.
const Timeout = 2 * time.Second

// MaxBytes bounds how much of a plugin's __metadata stdout is read.
const MaxBytes = 64 * 1024

// Fetcher runs `<path> __metadata` under Timeout and MaxBytes.
type Fetcher struct{}

// New builds a Fetcher.
func New() *Fetcher {
	return &Fetcher{}
}

// Fetch runs the handshake and classifies the outcome: StatusOK with parsed
// metadata, StatusNoMetadata on timeout, or StatusIncompatible on any
// malformed or invalid response.
func (f *Fetcher) Fetch(path string) (domain.PluginMetadata, domain.PluginStatus) {
	ctx, cancel := context.WithTimeout(context.Background(), Timeout)
	defer cancel()
	data, err := runHandshake(ctx, path)
	if ctx.Err() != nil {
		return domain.PluginMetadata{}, domain.StatusNoMetadata
	}
	if err != nil {
		return domain.PluginMetadata{}, domain.StatusNoMetadata
	}
	return decode(data)
}

func runHandshake(ctx context.Context, path string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, path, "__metadata")
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return nil, err
	}
	if err := cmd.Start(); err != nil {
		return nil, err
	}
	data, readErr := io.ReadAll(io.LimitReader(stdout, MaxBytes))
	go io.Copy(io.Discard, stdout) //nolint:errcheck // draining lets an over-writing plugin exit instead of blocking on a full pipe
	waitErr := cmd.Wait()
	if readErr != nil {
		return nil, readErr
	}
	return data, waitErr
}

func decode(data []byte) (domain.PluginMetadata, domain.PluginStatus) {
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	var parsed domain.PluginMetadata
	if err := decoder.Decode(&parsed); err != nil {
		return domain.PluginMetadata{}, domain.StatusIncompatible
	}
	if err := domain.ValidateMetadata(parsed); err != nil {
		return domain.PluginMetadata{}, domain.StatusIncompatible
	}
	return parsed, domain.StatusOK
}
