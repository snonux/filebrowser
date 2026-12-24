// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, nextTick, type App } from "vue";
import { createPinia, setActivePinia } from "pinia";
import { useFileStore } from "@/stores/file";
import FileListing from "../FileListing.vue";

const { update } = vi.hoisted(() => ({ update: vi.fn() }));

vi.mock("@/api", () => ({ users: { update }, files: {} }));
vi.mock("@/utils/upload", () => ({}));
vi.mock("@/utils/buttons", () => ({ default: {} }));
vi.mock("@/utils/css", () => ({ default: () => null }));
vi.mock("@/utils/constants", () => ({
  enableExec: false,
  logoURL: "",
  baseURL: "",
}));
vi.mock("@/stores/auth", () => ({
  useAuthStore: () => ({ user: { id: 1, perm: {}, viewMode: "list" } }),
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

async function mountNameHeader(sorting: Sorting) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useFileStore().req = {
    isDir: true,
    items: [{ index: 0, name: "p2", url: "/files/p2", isDir: false }],
    numDirs: 0,
    numFiles: 1,
    sorting,
  } as Resource;
  host = document.createElement("div");
  document.body.append(host);
  app = createApp(FileListing);
  app.use(pinia);
  app.provide("$showError", vi.fn());
  app.mount(host);
  await nextTick();
  return host.querySelector<HTMLElement>("p.name")!;
}

afterEach(() => {
  app?.unmount();
  host?.remove();
});

// The server reads asc=true as A to Z, which is what the up arrow stands for.
describe("sort by name", () => {
  it.each([
    { by: "name", asc: true, icon: "arrow_upward", next: false },
    { by: "name", asc: false, icon: "arrow_downward", next: true },
    { by: "size", asc: true, icon: "arrow_downward", next: true },
  ])("shows $icon for $by asc=$asc", async ({ by, asc, icon, next }) => {
    const header = await mountNameHeader({ by, asc });
    expect(header.querySelector("i")!.textContent).toBe(icon);
    header.click();
    expect(update).toHaveBeenLastCalledWith(
      { id: 1, sorting: { by: "name", asc: next } },
      ["sorting"]
    );
  });
});
