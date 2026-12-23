package files

import "testing"

func TestIsSupportedSubtitleNeedsTheDot(t *testing.T) {
	for name, want := range map[string]bool{
		"movie.srt":  true,
		"movie.VTT":  true,
		"movie.ass":  true,
		"moviessa":   false,
		"notes.xvtt": false,
		"moviesrt":   false,
	} {
		if got := IsSupportedSubtitle(name); got != want {
			t.Errorf("IsSupportedSubtitle(%q) = %v, want %v", name, got, want)
		}
	}
}
