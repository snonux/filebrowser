package files

// Sorting contains a sorting order.
type Sorting struct {
	By  string `json:"by"`
	Asc bool   `json:"asc"`
}

// SortBy returns the order for another field when no direction is given. Names
// usually ascend, sizes and dates descend, so changing between the two turns
// Asc around: a usual order stays usual, a reversed one stays reversed.
func (s Sorting) SortBy(field string) Sorting {
	if (s.By == "name") != (field == "name") {
		s.Asc = !s.Asc
	}
	s.By = field
	return s
}
