package search

import "testing"

func TestParseSearchIgnoresRepeatedSpaces(t *testing.T) {
	opts := parseSearch("  holiday   photos ")
	if len(opts.Terms) != 2 || opts.Terms[0] != "holiday" || opts.Terms[1] != "photos" {
		t.Fatalf("terms = %q, want [holiday photos]", opts.Terms)
	}
}
