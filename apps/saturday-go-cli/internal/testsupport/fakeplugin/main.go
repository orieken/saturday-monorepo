// Command fakeplugin stands in for a real saturday-<name> plugin in tests.
// It is built once per test (see ../fakeplugin.go) and driven entirely by
// environment variables so dispatch, registry, and metadata tests share one
// fixture instead of each needing their own fake binary.
package main

import (
	"fmt"
	"os"
	"strconv"
	"strings"
	"syscall"
	"time"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "__metadata" {
		runMetadata()
		return
	}
	runDispatch()
}

// runMetadata answers the __metadata handshake: FAKE_SLEEP_MS delays the
// response (to exercise the handshake timeout), FAKE_OUTPUT_SIZE writes that
// many filler bytes instead of JSON (to exercise the read cap), and
// FAKE_METADATA_JSON overrides the default valid response.
func runMetadata() {
	if ms := os.Getenv("FAKE_SLEEP_MS"); ms != "" {
		n, _ := strconv.Atoi(ms)
		time.Sleep(time.Duration(n) * time.Millisecond)
	}
	if size := os.Getenv("FAKE_OUTPUT_SIZE"); size != "" {
		n, _ := strconv.Atoi(size)
		_, _ = fmt.Fprint(os.Stdout, strings.Repeat("x", n))
		return
	}
	body := os.Getenv("FAKE_METADATA_JSON")
	if body == "" {
		body = `{"schemaVersion":1,"name":"fake","version":"0.0.1","description":"fake plugin"}`
	}
	_, _ = fmt.Fprint(os.Stdout, body)
}

// runDispatch stands in for an ordinary dispatched command: FAKE_SIGNAL
// self-signals (to exercise 128+signal exit mapping) and FAKE_EXIT_CODE
// exits with that code; otherwise it echoes its args and exits 0.
func runDispatch() {
	if sigStr := os.Getenv("FAKE_SIGNAL"); sigStr != "" {
		sig, _ := strconv.Atoi(sigStr)
		_ = syscall.Kill(os.Getpid(), syscall.Signal(sig))
		time.Sleep(5 * time.Second)
		return
	}
	_, _ = fmt.Fprintln(os.Stdout, strings.Join(os.Args[1:], " "))
	code := 0
	if codeStr := os.Getenv("FAKE_EXIT_CODE"); codeStr != "" {
		code, _ = strconv.Atoi(codeStr)
	}
	os.Exit(code)
}
