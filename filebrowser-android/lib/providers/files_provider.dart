import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../api/filebrowser_api.dart';
import '../models/models.dart';
import 'offline_provider.dart';
import 'preferences_provider.dart';
import 'session_provider.dart';

/// The raw listing of one folder (or one file) from the server. When the
/// server cannot be reached, the listing of what is kept offline, if any.
final resourceProvider =
    FutureProvider.autoDispose.family<Resource, String>((ref, path) async {
  final api = ref.watch(requireSessionProvider.select((s) => s.api));
  final offline = ref.read(offlineProvider.notifier);
  try {
    final resource = await api.fetch(path);
    offline.listed(path, resource);
    return resource;
  } on ApiException catch (e) {
    if (e.statusCode != null) rethrow;
    final listing = (await offline.ready)?.listing(path);
    if (listing == null) rethrow;
    return listing;
  }
});

/// Whether dotfiles are shown: the user's own toggle, else the account's
/// "hide dotfiles" setting.
final showHiddenProvider = Provider<bool>((ref) {
  final own = ref.watch(preferencesProvider.select((p) => p.showHidden));
  if (own != null) return own;
  final session = ref.watch(sessionProvider).valueOrNull;
  return !(session?.user.hideDotfiles ?? false);
});

/// Sorts entries: folders first, then by the chosen field.
List<FileItem> sortItems(
    List<FileItem> items, SortField field, bool ascending, bool showHidden) {
  final visible =
      showHidden ? [...items] : items.where((i) => !i.isHidden).toList();
  // Lowercase each name once rather than twice per comparison: a large
  // folder made thousands of throwaway strings on every sort.
  final names = field == SortField.name
      ? {for (final i in visible) i: i.name.toLowerCase()}
      : const <FileItem, String>{};
  int compare(FileItem a, FileItem b) {
    if (a.isDir != b.isDir) return a.isDir ? -1 : 1;
    final c = switch (field) {
      SortField.name => names[a]!.compareTo(names[b]!),
      SortField.size => a.size.compareTo(b.size),
      SortField.modified => a.modified.compareTo(b.modified),
    };
    return ascending ? c : -c;
  }

  visible.sort(compare);
  return visible;
}

/// The folder's entries, sorted and filtered for display.
final folderItemsProvider = Provider.autoDispose
    .family<AsyncValue<List<FileItem>>, String>((ref, path) {
  // Only the sort settings: other preference changes need no new sort.
  final (field, ascending) = ref
      .watch(preferencesProvider.select((p) => (p.sortField, p.sortAscending)));
  final showHidden = ref.watch(showHiddenProvider);
  return ref
      .watch(resourceProvider(path))
      .whenData((r) => sortItems(r.items, field, ascending, showHidden));
});
