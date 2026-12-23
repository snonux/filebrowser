import path from "node:path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";
import legacy from "@vitejs/plugin-legacy";
import { compression } from "vite-plugin-compression2";

const plugins = [
  vue(),
  VueI18nPlugin({
    include: [path.resolve(__dirname, "./src/i18n/**/*.json")],
  }),
  legacy({
    // defaults already drop IE support
    targets: ["defaults"],
  }),
  compression({ include: /\.(js|css)$/, deleteOriginalAssets: false }),
];

const resolve = {
  alias: {
    // vue: "@vue/compat",
    "@/": `${path.resolve(__dirname, "src")}/`,
  },
};

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
  if (command === "serve") {
    return {
      plugins,
      resolve,
      server: {
        proxy: {
          "/api/command": {
            target: "ws://127.0.0.1:8080",
            ws: true,
          },
          "/api": "http://127.0.0.1:8080",
        },
      },
    };
  } else {
    // command === 'build'
    return {
      plugins,
      resolve,
      base: "",
      build: {
        rollupOptions: {
          input: {
            index: path.resolve(__dirname, "./public/index.html"),
          },
          output: {
            // Go's embed leaves out files whose names start with "_", and
            // vue-i18n names each language chunk "_intlify-i18n-<n>", so
            // those languages answered 404. Never start a chunk name with "_".
            chunkFileNames: (chunk) =>
              `assets/${chunk.name.replace(/^_+/, "")}-[hash].js`,
            manualChunks: (id) => {
              // Locales (dayjs/locale/*, src/i18n/*.json) are left out of
              // these chunks on purpose: each is its own small file, fetched
              // only when that language is picked.
              if (id.includes("/locale/") || id.includes("/src/i18n/")) {
                return;
              }
              if (id.includes("dayjs/")) {
                return "dayjs";
              } else if (id.includes("node_modules") && id.includes("i18n")) {
                // vue-i18n and @intlify in a separate chunk
                return "i18n";
              }
            },
          },
        },
      },
      experimental: {
        renderBuiltUrl(filename, { hostType }) {
          if (hostType === "js") {
            return { runtime: `window.__prependStaticUrl("${filename}")` };
          } else if (hostType === "html") {
            return `[{[ .StaticURL ]}]/${filename}`;
          } else {
            return { relative: true };
          }
        },
      },
    };
  }
});
