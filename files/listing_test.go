package files

import (
	"strings"
	"testing"
)

// Asc decides the direction of a name sort. Numbers compare by value, case is
// ignored, and directories stay first either way.
func TestApplySortByName(t *testing.T) {
	for _, tc := range []struct {
		name string
		asc  bool
		want string
	}{
		{"ascending", true, "d2 d10 7 12 p2 P3 p10"},
		{"descending", false, "d10 d2 p10 P3 p2 12 7"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			l := Listing{Sorting: Sorting{By: "name", Asc: tc.asc}}
			for _, name := range strings.Fields("p10 d2 12 P3 d10 7 p2") {
				l.Items = append(l.Items, &FileInfo{Name: name, IsDir: strings.HasPrefix(name, "d")})
			}

			l.ApplySort()

			got := make([]string, len(l.Items))
			for i, item := range l.Items {
				got[i] = item.Name
			}
			if order := strings.Join(got, " "); order != tc.want {
				t.Fatalf("got %q, want %q", order, tc.want)
			}
		})
	}
}
