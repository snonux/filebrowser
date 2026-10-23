import 'package:dio/dio.dart';
import 'package:filebrowser_android/api/filebrowser_api.dart';
import 'package:filebrowser_android/models/models.dart';
import 'package:filebrowser_android/providers/files_provider.dart';
import 'package:filebrowser_android/providers/local_files_provider.dart';
import 'package:filebrowser_android/providers/preferences_provider.dart';
import 'package:filebrowser_android/providers/session_provider.dart';
import 'package:filebrowser_android/screens/browser_screen.dart';
import 'package:filebrowser_android/screens/local_browser_screen.dart';
import 'package:filebrowser_android/services/local_files.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/fake_adapter.dart';

class _Session extends SessionController {
  _Session(this.session);
  final Session session;

  @override
  Future<Session?> build() async => session;
}

void main() {
  for (final phone in [false, true]) {
    final place = phone ? 'phone' : 'server';
    final path = phone ? '/phone' : '/';
    FileItem item(String name, {bool folder = false}) => FileItem(
        path: '${phone ? path : ''}/$name',
        name: name,
        size: 1,
        modified: DateTime(2026),
        isDir: folder,
        type: folder ? '' : 'text');

    Future<void> mount(WidgetTester tester, List<FileItem> items,
        {bool hidden = false}) async {
      SharedPreferences.setMockInitialValues({'showHidden': hidden});
      final prefs = await SharedPreferences.getInstance();
      final api = FileBrowserApi(
          baseUrl: 'http://fb.local',
          dio: Dio()
            ..httpClientAdapter = FakeAdapter(
                (_) => reply(200, body: {'used': 1, 'total': 100})));
      final container = ProviderContainer(overrides: [
        sharedPreferencesProvider.overrideWithValue(prefs),
        sessionProvider.overrideWith(() => _Session(Session(
            api: api,
            user: const UserInfo(
                id: 1, username: 'viewer', perm: Permissions())))),
        resourceProvider('/').overrideWith((_) async =>
            Resource(item: item('Home', folder: true), items: items)),
        storageAccessProvider.overrideWith((_) async => true),
        storageRootsProvider.overrideWith(
            (_) async => [const StorageRoot(path: '/phone', name: 'Phone')]),
        localListingProvider('/phone').overrideWith((_) async => items),
      ]);
      addTearDown(() {
        container.dispose();
        api.dio.close(force: true);
      });
      await container.read(sessionProvider.future);
      await tester.pumpWidget(UncontrolledProviderScope(
          container: container,
          child: MaterialApp(
              home: phone
                  ? const LocalBrowserScreen(path: '/phone')
                  : const BrowserScreen(path: '/'))));
      await tester.pumpAndSettle();
    }

    for (final hidden in [false, true]) {
      testWidgets('$place selects all directly with hidden files $hidden',
          (tester) async {
        await mount(tester,
            [item('Docs', folder: true), item('note.txt'), item('.secret')],
            hidden: hidden);
        expect(find.byType(Checkbox), findsNothing);
        await tester.tap(find.byTooltip('More'));
        await tester.pumpAndSettle();
        await tester.tap(find.text('Select all'));
        await tester.pumpAndSettle();
        final count = hidden ? 3 : 2;
        expect(find.text('$count selected'), findsOneWidget);
        expect(tester.widgetList<Checkbox>(find.byType(Checkbox)),
            hasLength(count));
        expect(
            tester
                .widgetList<Checkbox>(find.byType(Checkbox))
                .every((box) => box.value == true),
            isTrue);
        expect(find.text('.secret'), hidden ? findsOneWidget : findsNothing);

        // Repeating Select all does not duplicate entries; deselecting and
        // selecting again adds the item back without opening it.
        await tester.tap(find.byTooltip('Select all'));
        await tester.pumpAndSettle();
        expect(find.text('$count selected'), findsOneWidget);
        await tester.tap(find.text('note.txt'));
        await tester.pumpAndSettle();
        expect(find.text('${count - 1} selected'), findsOneWidget);
        await tester.tap(find.byTooltip('Select all'));
        await tester.pumpAndSettle();
        expect(find.text('$count selected'), findsOneWidget);
        await tester.tap(find.byTooltip('Cancel selection'));
        await tester.pumpAndSettle();
        expect(find.byType(Checkbox), findsNothing);
        expect(tester.takeException(), isNull);
      });
    }

    testWidgets('$place disables Select all when no entries are visible',
        (tester) async {
      // A folder containing only a hidden file also has nothing to select.
      await mount(tester, [item('.secret')]);
      expect(find.text('This folder is empty'), findsOneWidget);
      await tester.tap(find.byTooltip('More'));
      await tester.pumpAndSettle();
      final option = tester.widget<PopupMenuItem<String>>(
          find.widgetWithText(PopupMenuItem<String>, 'Select all'));
      expect(option.enabled, isFalse);
      expect(find.byType(Checkbox), findsNothing);
    });
  }
}
