package bolt

import (
	"errors"

	"github.com/asdine/storm/v3"
	bolt "go.etcd.io/bbolt"

	"github.com/filebrowser/filebrowser/v2/files"
	"github.com/filebrowser/filebrowser/v2/settings"
	"github.com/filebrowser/filebrowser/v2/users"
)

// dbVersion is the version of the stored data. In version 3 Sorting.Asc means
// ascending for names too. Up to version 2 a name sort ran backwards, so the
// default Asc=false listed names from A to Z.
const dbVersion = 3

// migrate brings older data to dbVersion. Data and version change in a single
// transaction, so an interrupted start cannot flip an order twice.
func migrate(db *storm.DB) error {
	return db.Bolt.Update(func(btx *bolt.Tx) error {
		tx := db.WithTransaction(btx)

		// A new database has no version yet, and nothing to migrate either.
		var version int
		if err := tx.Get("config", "version", &version); err != nil && !errors.Is(err, storm.ErrNotFound) {
			return err
		}
		if version >= dbVersion {
			return nil
		}

		if err := migrateUserSorting(tx); err != nil {
			return err
		}
		if err := migrateDefaultSorting(tx); err != nil {
			return err
		}
		return tx.Set("config", "version", dbVersion)
	})
}

// migrateUserSorting updates the order each user has stored.
func migrateUserSorting(tx storm.Node) error {
	var all []*users.User
	if err := tx.All(&all); err != nil && !errors.Is(err, storm.ErrNotFound) {
		return err
	}
	for _, user := range all {
		if !flipNameSorting(&user.Sorting) {
			continue
		}
		if err := tx.Save(user); err != nil {
			return err
		}
	}
	return nil
}

// migrateDefaultSorting updates the order that new users start with.
func migrateDefaultSorting(tx storm.Node) error {
	var set settings.Settings
	if err := tx.Get("config", "settings", &set); err != nil {
		if errors.Is(err, storm.ErrNotFound) {
			return nil
		}
		return err
	}
	if !flipNameSorting(&set.Defaults.Sorting) {
		return nil
	}
	return tx.Set("config", "settings", &set)
}

// flipNameSorting inverts a name order, so that the corrected sort still shows
// what the backwards one did. It reports whether it changed the sorting: sizes
// and dates always followed Asc. An empty field meant name as well.
func flipNameSorting(sorting *files.Sorting) bool {
	if sorting.By != "name" && sorting.By != "" {
		return false
	}
	*sorting = files.Sorting{By: "name", Asc: !sorting.Asc}
	return true
}
