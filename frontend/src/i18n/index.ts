import dayjs from "dayjs";
import { createI18n } from "vue-i18n";

// Only English is bundled up front; it is also the fallback. Every other
// language, and its dayjs locale, is fetched when it is first chosen, instead
// of shipping all of them (about 200 kB gzipped) with every page load.
import en from "./en.json";

type Messages = typeof en;

const messageLoaders = import.meta.glob<Messages>(["./*.json", "!./en.json"], {
  import: "default",
});

const dayjsLoaders: Record<string, () => Promise<unknown>> = {
  ar: () => import("dayjs/locale/ar"),
  bg: () => import("dayjs/locale/bg"),
  ca: () => import("dayjs/locale/ca"),
  cs: () => import("dayjs/locale/cs"),
  de: () => import("dayjs/locale/de"),
  el: () => import("dayjs/locale/el"),
  es: () => import("dayjs/locale/es"),
  fa: () => import("dayjs/locale/fa"),
  fr: () => import("dayjs/locale/fr"),
  he: () => import("dayjs/locale/he"),
  hr: () => import("dayjs/locale/hr"),
  hu: () => import("dayjs/locale/hu"),
  is: () => import("dayjs/locale/is"),
  it: () => import("dayjs/locale/it"),
  ja: () => import("dayjs/locale/ja"),
  ko: () => import("dayjs/locale/ko"),
  lv: () => import("dayjs/locale/lv"),
  nb: () => import("dayjs/locale/nb"),
  nl: () => import("dayjs/locale/nl"),
  "nl-be": () => import("dayjs/locale/nl-be"),
  pl: () => import("dayjs/locale/pl"),
  "pt-br": () => import("dayjs/locale/pt-br"),
  pt: () => import("dayjs/locale/pt"),
  ro: () => import("dayjs/locale/ro"),
  ru: () => import("dayjs/locale/ru"),
  sk: () => import("dayjs/locale/sk"),
  sv: () => import("dayjs/locale/sv"),
  tr: () => import("dayjs/locale/tr"),
  uk: () => import("dayjs/locale/uk"),
  vi: () => import("dayjs/locale/vi"),
  "zh-cn": () => import("dayjs/locale/zh-cn"),
  "zh-tw": () => import("dayjs/locale/zh-tw"),
};

// The app's language codes that dayjs spells differently.
const dayjsNames: Record<string, string> = {
  "pt-pt": "pt",
  "sv-se": "sv",
  no: "nb",
};

export function dayjsLocale(locale: string): string {
  return dayjsNames[locale] ?? locale;
}

export function detectLocale() {
  // locale is an RFC 5646 language tag
  // https://developer.mozilla.org/en-US/docs/Web/API/Navigator/language
  let locale = navigator.language.toLowerCase();
  switch (true) {
    case /^ar\b/.test(locale):
      locale = "ar";
      break;
    case /^bg\b/.test(locale):
      locale = "bg";
      break;
    case /^cs\b/.test(locale):
      locale = "cs";
      break;
    case /^lv\b/.test(locale):
      locale = "lv";
      break;
    case /^he\b/.test(locale):
      locale = "he";
      break;
    case /^hr\b/.test(locale):
      locale = "hr";
      break;
    case /^hu\b/.test(locale):
      locale = "hu";
      break;
    case /^el.*/i.test(locale):
      locale = "el";
      break;
    case /^es\b/.test(locale):
      locale = "es";
      break;
    case /^en\b/.test(locale):
      locale = "en";
      break;
    case /^is\b/.test(locale):
      locale = "is";
      break;
    case /^it\b/.test(locale):
      locale = "it";
      break;
    case /^fr\b/.test(locale):
      locale = "fr";
      break;
    case /^pt-br\b/.test(locale):
      locale = "pt-br";
      break;
    case /^pt-pt\b/.test(locale):
    case /^pt\b/.test(locale):
      locale = "pt-pt";
      break;
    case /^ja\b/.test(locale):
      locale = "ja";
      break;
    case /^zh-tw\b/.test(locale):
      locale = "zh-tw";
      break;
    case /^zh-cn\b/.test(locale):
    case /^zh\b/.test(locale):
      locale = "zh-cn";
      break;
    case /^de\b/.test(locale):
      locale = "de";
      break;
    case /^ro\b/.test(locale):
      locale = "ro";
      break;
    case /^ru\b/.test(locale):
      locale = "ru";
      break;
    case /^pl\b/.test(locale):
      locale = "pl";
      break;
    case /^ko\b/.test(locale):
      locale = "ko";
      break;
    case /^sk\b/.test(locale):
      locale = "sk";
      break;
    case /^tr\b/.test(locale):
      locale = "tr";
      break;
    case /^uk\b/.test(locale):
      locale = "uk";
      break;
    case /^vi\b/.test(locale):
      locale = "vi";
      break;
    case /^sv-se\b/.test(locale):
    case /^sv\b/.test(locale):
      // The translation is sv-se.json: "sv" had no messages at all.
      locale = "sv-se";
      break;
    // nl-be first: /^nl\b/ matches "nl-be" too, so it was never chosen.
    case /^nl-be\b/.test(locale):
      locale = "nl-be";
      break;
    case /^nl\b/.test(locale):
      locale = "nl";
      break;
    case /^ca\b/.test(locale):
      locale = "ca";
      break;
    case /^fa\b/.test(locale):
      locale = "fa";
      break;
    case /^nb\b/.test(locale):
    case /^no\b/.test(locale):
      locale = "no";
      break;

    default:
      locale = "en";
  }

  return locale;
}

// TODO: was this really necessary?
// function removeEmpty(obj: Record<string, any>): void {
//   Object.keys(obj)
//     .filter((k) => obj[k] !== null && obj[k] !== undefined && obj[k] !== "") // Remove undef. and null and empty.string.
//     .reduce(
//       (newObj, k) =>
//         typeof obj[k] === "object"
//           ? Object.assign(newObj, { [k]: removeEmpty(obj[k]) }) // Recurse.
//           : Object.assign(newObj, { [k]: obj[k] }), // Copy value.
//       {}
//     );
// }

export const rtlLanguages = ["he", "ar", "fa"];

export const i18n = createI18n({
  locale: "en",
  fallbackLocale: "en",
  messages: { en },
  // expose i18n.global for outside components
  legacy: true,
});

export const isRtl = (locale?: string) => {
  // see below
  // @ts-expect-error incorrect type when legacy
  return rtlLanguages.includes(locale || i18n.global.locale.value);
};

const loadedMessages = new Set(["en"]);
const loadedDayjs = new Set(["en"]);
let requestedLocale = "en";

async function loadLocale(locale: string) {
  const messages = `./${locale}.json`;
  const day = dayjsLocale(locale);
  await Promise.all([
    !loadedMessages.has(locale) && messageLoaders[messages]
      ? messageLoaders[messages]().then((m) => {
          i18n.global.setLocaleMessage(locale, m);
          loadedMessages.add(locale);
        })
      : null,
    !loadedDayjs.has(day) && dayjsLoaders[day]
      ? dayjsLoaders[day]().then(() => loadedDayjs.add(day))
      : null,
  ]);
}

/**
 * Switches the interface to locale, fetching its messages first. Calls that
 * overlap are settled in order: the last language asked for wins.
 */
export async function setLocale(locale: string) {
  requestedLocale = locale;
  try {
    await loadLocale(locale);
  } catch (e) {
    // A failed download leaves English (the fallback) in place.
    console.error(`couldn't load locale ${locale}`, e);
  }
  if (requestedLocale !== locale) return;
  dayjs.locale(
    loadedDayjs.has(dayjsLocale(locale)) ? dayjsLocale(locale) : "en"
  );
  // according to doc u only need .value if legacy: false but they lied
  // https://vue-i18n.intlify.dev/guide/essentials/scope.html#local-scope-1
  // @ts-expect-error incorrect type when legacy
  i18n.global.locale.value = locale;
}

export function setHtmlLocale(locale: string) {
  const html = document.documentElement;
  html.lang = locale;
  if (isRtl(locale)) html.dir = "rtl";
  else html.dir = "ltr";
}

export default i18n;
