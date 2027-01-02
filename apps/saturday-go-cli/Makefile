MODULE      := saturday/cli
VERSION     ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
COMMIT      ?= $(shell git rev-parse --short HEAD 2>/dev/null || echo unknown)
LDFLAGS     := -X 'main.version=$(VERSION)' -X 'main.commit=$(COMMIT)'
DIST        := dist
PREFIX      ?= /usr/local

.PHONY: build install test lint clean demo demo-check

build:
	mkdir -p $(DIST)
	CGO_ENABLED=0 GOOS=darwin GOARCH=arm64 go build -ldflags "$(LDFLAGS)" -o $(DIST)/saturday-darwin-arm64 ./cmd/saturday
	CGO_ENABLED=0 GOOS=darwin GOARCH=amd64 go build -ldflags "$(LDFLAGS)" -o $(DIST)/saturday-darwin-amd64 ./cmd/saturday
	CGO_ENABLED=0 GOOS=linux  GOARCH=amd64 go build -ldflags "$(LDFLAGS)" -o $(DIST)/saturday-linux-amd64  ./cmd/saturday

install: build
	mkdir -p $(PREFIX)/bin
	cp $(DIST)/saturday-$$(go env GOOS)-$$(go env GOARCH) $(PREFIX)/bin/saturday
	chmod +x $(PREFIX)/bin/saturday
	ln -sf saturday $(PREFIX)/bin/sat

test:
	go test ./...

lint:
	golangci-lint run ./...

clean:
	rm -rf $(DIST) coverage.out

demo: build
	bash scripts/demo.sh record

demo-check:
	bash scripts/demo.sh validate
