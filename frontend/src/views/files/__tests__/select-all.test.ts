// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick, type App } from "vue";
import { createPinia, setActivePinia } from "pinia";
import { useFileStore } from "@/stores/file";
import { useLayoutStore } from "@/stores/layout";
import FileListing from "../FileListing.vue";

vi.mock("@/api", () => ({ users: {}, files: {} }));
vi.mock("@/utils/upload", () => ({}));
vi.mock("@/utils/buttons", () => ({ default: {} }));
vi.mock("@/utils/css", () => ({ default: () => null }));
vi.mock("@/utils/constants", () => ({
  enableExec: false,
  logoURL: "",
  baseURL: "",
}));
vi.mock("@/stores/auth", () => ({
  useAuthStore: () => ({ user: { perm: {}, viewMode: "list" } }),
}));
vi.mock("vue-router", () => ({
  useRoute: () => ({ path: "/files/current/" }),
  onBeforeRouteUpdate: vi.fn(),
}));
vi.mock("vue-i18n", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@/components/Search.vue", () => ({
  default: { template: "<input />" },
}));
vi.mock("@/components/files/ListingItem.vue", () => ({
  default: { template: '<div class="item" />' },
}));
vi.mock("@/components/ContextMenu.vue", () => ({
  default: { template: "<div />" },
}));

let app: App;
let host: HTMLDivElement;
let store: ReturnType<typeof useFileStore>;
let layout: ReturnType<typeof useLayoutStore>;

function folder(count: number): Resource {
  return {
    isDir: true,
    items: Array.from({ length: count }, (_, index) => ({
      index,
      name: `item-${index}`,
      url: `/files/current/item-${index}`,
      isDir: index % 2 === 0,
    })),
    numDirs: Math.ceil(count / 2),
    numFiles: Math.floor(count / 2),
    sorting: { by: "name", asc: true },
  } as Resource;
}

async function mount(width = 1024, count = 120) {
  window.innerWidth = width;
  // A tall listing keeps the rendered first page smaller than the folder.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(4000);
  const pinia = createPinia();
  setActivePinia(pinia);
  store = useFileStore();
  layout = useLayoutStore();
  store.req = folder(count);
  host = document.createElement("div");
  document.body.append(host);
  app = createApp(FileListing);
  app.use(pinia);
  app.provide("$showError", vi.fn());
  app.mount(host);
  await nextTick();
}

function selectButton() {
  return host.querySelector<HTMLButtonElement>(
    'button[aria-label="buttons.selectAll"]'
  );
}

afterEach(() => {
  app?.unmount();
  host?.remove();
  vi.restoreAllMocks();
});

describe("select all in the current folder", () => {
  it.each([1024, 390])(
    "selects the full listing at width %i",
    async (width) => {
      await mount(width);
      expect(host.querySelectorAll(".item").length).toBeLessThan(120);
      store.selected = [3];
      if (width === 390) {
        host.querySelector<HTMLButtonElement>("#more")!.click();
        await nextTick();
        expect(layout.currentPromptName).toBe("more");
      }
      expect(selectButton()).not.toBeNull();
      selectButton()!.click();
      await nextTick();
      expect(store.selected).toEqual(Array.from({ length: 120 }, (_, i) => i));
      expect(layout.currentPrompt).toBeNull();
      selectButton()!.click();
      expect(store.selectedCount).toBe(120);
    }
  );

  it.each([false, true])(
    "keeps the keyboard shortcut (meta=%s)",
    async (meta) => {
      await mount();
      window.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "a",
          ctrlKey: !meta,
          metaKey: meta,
          cancelable: true,
        })
      );
      expect(store.selectedCount).toBe(120);
    }
  );

  it("leaves text selection and open dialogs alone", async () => {
    await mount();
    const event = new KeyboardEvent("keydown", {
      key: "a",
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    host.querySelector("input")!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(store.selected).toEqual([]);
    layout.showHover("delete");
    window.dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", ctrlKey: true })
    );
    expect(store.selected).toEqual([]);
    expect(layout.currentPromptName).toBe("delete");
  });

  it("offers no Select all for empty, loading, or missing listings", async () => {
    await mount(390, 0);
    expect(selectButton()).toBeNull();
    store.req = folder(2);
    layout.loading = true;
    await nextTick();
    expect(selectButton()).toBeNull();
    layout.loading = false;
    store.req = null;
    await nextTick();
    expect(selectButton()).toBeNull();
  });
});
