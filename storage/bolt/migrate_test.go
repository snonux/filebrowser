package bolt

import (
	"path/filepath"
	"testing"

	"github.com/asdine/storm/v3"

	"github.com/filebrowser/filebrowser/v2/files"
	"github.com/filebrowser/filebrowser/v2/settings"
	"github.com/filebrowser/filebrowser/v2/users"
)

// Up to version 2 a name sort ran backwards. Opening such a database must keep
// every listing in the order its user saw, and must not flip it again later.
func TestMigrateNameSorting(t *testing.T) {
	db, err := storm.Open(filepath.Join(t.TempDir(), "db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })

	sortings := map[string]struct{ stored, want files.Sorting }{
		"a-to-z": {files.Sorting{By: "name", Asc: false}, files.Sorting{By: "name", Asc: true}},
		"z-to-a": {files.Sorting{By: "name", Asc: true}, files.Sorting{By: "name", Asc: false}},
		"size":   {files.Sorting{By: "size", Asc: false}, files.Sorting{By: "size", Asc: false}},
	}
	for name, s := range sortings {
		if err := db.Save(&users.User{Username: name, Password: "hash", Sorting: s.stored}); err != nil {
			t.Fatal(err)
		}
	}
	// The quick setup used to leave the default sorting empty.
	if err := save(db, "settings", &settings.Settings{Key: []byte("key")}); err != nil {
		t.Fatal(err)
	}
	if err := save(db, "version", 2); err != nil {
		t.Fatal(err)
	}

	for _, open := range []string{"first", "second"} {
		st, err := NewStorage(db)
		if err != nil {
			t.Fatal(err)
		}
		for name, s := range sortings {
			u, err := st.Users.Get("", false, name)
			if err != nil {
				t.Fatal(err)
			}
			if u.Sorting != s.want || u.Password != "hash" {
				t.Errorf("%s open: user %s has %+v, want %+v", open, name, u.Sorting, s.want)
			}
		}
		set, err := st.Settings.Get()
		if err != nil {
			t.Fatal(err)
		}
		if want := (files.Sorting{By: "name", Asc: true}); set.Defaults.Sorting != want || string(set.Key) != "key" {
			t.Errorf("%s open: defaults have %+v, want %+v", open, set.Defaults.Sorting, want)
		}
	}
}
