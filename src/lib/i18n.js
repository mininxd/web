const localeModules = import.meta.glob("./localization/*.json", {
  eager: true,
});

const locales = {};
for (const [path, module] of Object.entries(localeModules)) {
  const code = path.split("/").pop().replace(/\.json$/i, "");
  locales[code.toLowerCase()] = module.default || module;
}

function resolveLocale(requested) {
  const normalized = (requested || "en").toLowerCase();
  const exact = Object.keys(locales).find(
    (code) => code.toLowerCase() === normalized,
  );
  if (exact) return exact;

  const base = normalized.split("-")[0];
  return (
    Object.keys(locales).find((code) => {
      const lower = code.toLowerCase();
      return lower === base || lower.startsWith(`${base}-`);
    }) || null
  );
}

export const locale = resolveLocale(
  navigator.language || navigator.userLanguage || "en",
);

export const translations = locale ? locales[locale.toLowerCase()] : {};

export const hasLocale = Boolean(locale);
export const isIndonesian = (locale || "").toLowerCase().startsWith("id");

export function t(key, fallback, vars) {
  let value = translations[key] !== undefined ? translations[key] : fallback;

  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.replaceAll(`{{${name}}}`, String(replacement));
    }
  }
  return value;
}

export function applyTranslations(root = document) {
  if (!hasLocale) return;

  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const value = translations[el.dataset.i18n];
    if (value === undefined) return;
    if (el.hasAttribute("data-i18n-html")) {
      el.innerHTML = value;
    } else {
      el.textContent = value;
    }
  });

  root.querySelectorAll("[data-i18n-content]").forEach((el) => {
    const value = translations[el.dataset.i18nContent];
    if (value !== undefined) el.setAttribute("content", value);
  });

  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const value = translations[el.dataset.i18nTitle];
    if (value !== undefined) el.setAttribute("title", value);
  });

  root.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
    const value = translations[el.dataset.i18nAriaLabel];
    if (value !== undefined) el.setAttribute("aria-label", value);
  });
}

export function styleLegendHyphens(root = document) {
  root.querySelectorAll("legend[data-i18n]").forEach((el) => {
    const text = el.textContent;
    if (!text?.includes("-")) return;

    const fragment = document.createDocumentFragment();
    text.split("-").forEach((part, index) => {
      if (index > 0) {
        const dash = document.createElement("span");
        dash.className = "legend-hyphen";
        dash.textContent = "-";
        fragment.append(dash);
      }
      fragment.append(part);
    });
    el.replaceChildren(fragment);
  });
}
