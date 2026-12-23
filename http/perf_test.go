package fbhttp

import (
	"bytes"
	"compress/gzip"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestRenderJSONCompressesLargeAnswers(t *testing.T) {
	big := map[string]string{"text": strings.Repeat("listing ", 1000)}

	r := httptest.NewRequest(http.MethodGet, "/", nil)
	r.Header.Set("Accept-Encoding", "br, gzip;q=0.8")
	w := httptest.NewRecorder()
	if _, err := renderJSON(w, r, big); err != nil {
		t.Fatal(err)
	}
	if got := w.Header().Get("Content-Encoding"); got != "gzip" {
		t.Fatalf("Content-Encoding = %q, want gzip", got)
	}
	zr, err := gzip.NewReader(w.Body)
	if err != nil {
		t.Fatal(err)
	}
	body, err := io.ReadAll(zr)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Contains(body, []byte(`"text":"listing listing`)) {
		t.Fatalf("unexpected body %.60s", body)
	}
}

func TestRenderJSONLeavesSmallOrRefusedAnswersPlain(t *testing.T) {
	cases := map[string]struct {
		accept string
		data   any
	}{
		"small":     {"gzip", map[string]int{"a": 1}},
		"refused":   {"gzip;q=0", map[string]string{"text": strings.Repeat("x", 5000)}},
		"no header": {"", map[string]string{"text": strings.Repeat("x", 5000)}},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			r := httptest.NewRequest(http.MethodGet, "/", nil)
			if c.accept != "" {
				r.Header.Set("Accept-Encoding", c.accept)
			}
			w := httptest.NewRecorder()
			if _, err := renderJSON(w, r, c.data); err != nil {
				t.Fatal(err)
			}
			if got := w.Header().Get("Content-Encoding"); got != "" {
				t.Fatalf("Content-Encoding = %q, want none", got)
			}
			if !strings.HasPrefix(w.Body.String(), "{") {
				t.Fatalf("body is not plain JSON: %.20q", w.Body.String())
			}
		})
	}
}

func TestStaticTemplateIsParsedOnce(t *testing.T) {
	fsys := fstest.MapFS{"public/index.html": {Data: []byte("<p>[{[ .Name ]}]</p>")}}
	page := &staticTemplate{fSys: fsys, file: "public/index.html"}
	first, err := page.get()
	if err != nil {
		t.Fatal(err)
	}
	// Later changes to the file are not re-read: the page is parsed once.
	fsys["public/index.html"] = &fstest.MapFile{Data: []byte("changed")}
	second, err := page.get()
	if err != nil {
		t.Fatal(err)
	}
	if first != second {
		t.Fatal("template parsed twice")
	}

	missing := &staticTemplate{fSys: fsys, file: "public/missing.html"}
	if _, err := missing.get(); err == nil {
		t.Fatal("want an error for a missing page")
	}
}
