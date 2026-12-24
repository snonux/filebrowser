package fbhttp

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/filebrowser/filebrowser/v2/files"
	"github.com/filebrowser/filebrowser/v2/users"
)

// A listing runs in the direction it reports. Public shares, and users who
// never chose an order, get names from A to Z.
func TestNameListingOrder(t *testing.T) {
	f := newShareCleanupFixture(t)
	for _, path := range []string{"dir/p10", "dir/p2", "dir/z/file"} {
		f.write(t, path)
	}
	f.share(t, "h", f.owner, "/dir")
	f.admin.Sorting = files.Sorting{By: "name", Asc: false}
	if err := f.st.Users.Update(f.admin, "Sorting"); err != nil {
		t.Fatal(err)
	}

	for _, tc := range []struct {
		name    string
		handler handleFunc
		user    *users.User
		path    string
		asc     bool
		want    string
	}{
		{"public share", publicShareHandler, f.owner, "h/", true, "z p2 p10"},
		{"no preference", resourceGetHandler, f.owner, "/dir/", true, "z p2 p10"},
		{"descending preference", resourceGetHandler, f.admin, "/dir/", false, "z p10 p2"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			req := newHTTPRequest(t, func(r *http.Request) { r.URL.Path = tc.path })
			req.Header.Set("X-Auth", signShareTestToken(t, tc.user.ID, tc.user.Username, tc.user.Perm, f.key))
			rec := httptest.NewRecorder()
			handle(tc.handler, "", f.st, f.server).ServeHTTP(rec, req)

			var listing files.Listing
			if err := json.Unmarshal(rec.Body.Bytes(), &listing); err != nil {
				t.Fatalf("status %d: %v", rec.Code, err)
			}
			names := make([]string, len(listing.Items))
			for i, item := range listing.Items {
				names[i] = item.Name
			}
			if got := strings.Join(names, " "); got != tc.want || listing.Sorting.Asc != tc.asc {
				t.Fatalf("got %q asc=%t, want %q asc=%t", got, listing.Sorting.Asc, tc.want, tc.asc)
			}
		})
	}
}
