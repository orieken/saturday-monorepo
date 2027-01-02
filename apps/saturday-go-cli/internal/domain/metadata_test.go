package domain_test

import (
	"testing"

	"github.com/stretchr/testify/assert"

	"saturday/cli/internal/domain"
)

func TestValidatePluginName(t *testing.T) {
	cases := []struct {
		name string
		want bool
	}{
		{"atlas", true},
		{"k6-exporter", true},
		{"a", true},
		{"Atlas", false},
		{"1atlas", false},
		{"", false},
		{"this-name-is-definitely-longer-than-thirty-two-chars", false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			assert.Equal(t, tc.want, domain.ValidatePluginName(tc.name))
		})
	}
}

func TestValidateMetadata_AcceptsTheHandshakeExample(t *testing.T) {
	err := domain.ValidateMetadata(domain.PluginMetadata{
		SchemaVersion: 1,
		Name:          "atlas",
		Version:       "0.0.1",
		Description:   "maps a Saturday suite",
	})
	assert.NoError(t, err)
}

func TestValidateMetadata_RejectsWrongSchemaVersion(t *testing.T) {
	err := domain.ValidateMetadata(domain.PluginMetadata{SchemaVersion: 2, Name: "atlas"})
	assert.Error(t, err)
}

func TestValidateMetadata_RejectsEachInvalidNameExample(t *testing.T) {
	for _, name := range []string{"Atlas", "1atlas", ""} {
		err := domain.ValidateMetadata(domain.PluginMetadata{SchemaVersion: 1, Name: name})
		assert.Errorf(t, err, "expected %q to be rejected", name)
	}
}
