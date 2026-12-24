package cmd

import (
	"path/filepath"
	"strings"
	"testing"

	"github.com/asdine/storm/v3"
	"github.com/spf13/pflag"
	"github.com/spf13/viper"

	"github.com/filebrowser/filebrowser/v2/files"
	"github.com/filebrowser/filebrowser/v2/settings"
	"github.com/filebrowser/filebrowser/v2/storage/bolt"
)

// --sorting.asc always means ascending. Without it a field starts in its usual
// direction: names from A to Z, sizes and dates from the largest and the latest.
func TestSortingFlags(t *testing.T) {
	asc := func(by string) files.Sorting { return files.Sorting{By: by, Asc: true} }
	desc := func(by string) files.Sorting { return files.Sorting{By: by, Asc: false} }

	for _, tc := range []struct {
		args       string
		all        bool // "config init" applies every flag, other commands only those given
		from, want files.Sorting
	}{
		{"", true, files.Sorting{}, asc("name")},
		{"--sorting.asc=false", true, files.Sorting{}, desc("name")},
		{"--sorting.by=modified", true, files.Sorting{}, desc("modified")},
		{"--sorting.by=modified --sorting.asc", true, files.Sorting{}, asc("modified")},
		{"--sorting.asc", false, desc("name"), asc("name")},
		{"--sorting.by=modified", false, asc("name"), desc("modified")},
		{"--sorting.by=name", false, desc("size"), asc("name")},
		{"--sorting.by=size", false, asc("modified"), asc("size")},
		{"", false, desc("name"), desc("name")},
	} {
		flags := pflag.NewFlagSet("test", pflag.ContinueOnError)
		addUserFlags(flags)
		if err := flags.Parse(strings.Fields(tc.args)); err != nil {
			t.Fatal(err)
		}
		defaults := settings.UserDefaults{Sorting: tc.from}
		if err := getUserDefaults(flags, &defaults, tc.all); err != nil {
			t.Fatal(err)
		}
		if defaults.Sorting != tc.want {
			t.Errorf("%q all=%t from %+v: got %+v, want %+v", tc.args, tc.all, tc.from, defaults.Sorting, tc.want)
		}
	}
}

// The quick setup starts with the same order as "config init".
func TestQuickSetupSortsNamesAscending(t *testing.T) {
	db, err := storm.Open(filepath.Join(t.TempDir(), "db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	st, err := bolt.NewStorage(db)
	if err != nil {
		t.Fatal(err)
	}
	v := viper.New()
	v.Set("username", "admin")
	v.Set("password", "hash")
	if err := quickSetup(v, st); err != nil {
		t.Fatal(err)
	}
	set, err := st.Settings.Get()
	if err != nil {
		t.Fatal(err)
	}
	if want := (files.Sorting{By: "name", Asc: true}); set.Defaults.Sorting != want {
		t.Errorf("got %+v, want %+v", set.Defaults.Sorting, want)
	}
}
