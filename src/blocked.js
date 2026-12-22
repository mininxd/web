import { hasLocale, translations } from "./lib/i18n";

const blockedContent = document.getElementById("blocked_content");
const dnsContent = document.getElementById("dns_content");
const blockedUrl = document.getElementById("blockedUrl");
const blockedRedirect = document.getElementById("blocked_redirect");

function isAllowedOrigin() {
  const { hostname } = window.location;
  return (
    hostname === "dns.mininxd.tech" ||
    hostname === "localhost" ||
    hostname === "127.0.0.1"
  );
}

function applyBlockedPageTranslations() {
  if (!hasLocale) return;

  const messages = document.getElementById("request_blocked_messages");
  if (messages && translations.request_blocked_messages) {
    messages.textContent = translations.request_blocked_messages;
  }

  const redirectText = document.getElementById("lang_redirect_prev_page");
  if (redirectText && translations.lang_redirect_prev_page) {
    redirectText.textContent = translations.lang_redirect_prev_page;
  }

  const deniedText = document.getElementById("access_denied_text");
  if (deniedText && translations.access_denied_text) {
    const url =
      document.getElementById("blockedUrl")?.textContent ||
      window.location.origin;
    const [before, after = ""] = translations.access_denied_text.split("{{url}}");

    deniedText.replaceChildren();
    deniedText.append(before);

    const urlEl = document.createElement("span");
    urlEl.className = "font-bold text-red-500";
    urlEl.textContent = url;
    deniedText.append(urlEl, after);
  }
}

if (!isAllowedOrigin()) {
  console.log("Blocked: Origin does not match allowed domain.");

  if (blockedContent && dnsContent && blockedUrl && blockedRedirect) {
    blockedContent.classList.remove("hidden");
    blockedContent.style.display = "block";

    dnsContent.classList.add("hidden");
    dnsContent.style.display = "none";

    blockedUrl.innerText = window.location.origin;

    applyBlockedPageTranslations();

    let i = 5;
    const countdown = () => {
      i--;
      if (blockedRedirect) blockedRedirect.innerText = i.toString();

      if (i <= 0) {
        if (document.referrer) {
          window.location.href = document.referrer;
        } else {
          window.history.back();
        }
        setTimeout(() => {
          window.close();
        }, 100);
        return;
      }
      setTimeout(countdown, 1000);
    };

    blockedRedirect.innerText = i.toString();
    setTimeout(countdown, 1000);
  }
} else if (blockedContent) {
  blockedContent.classList.add("hidden");
  blockedContent.style.display = "none";
  if (dnsContent) {
    dnsContent.classList.remove("hidden");
    dnsContent.style.display = "";
  }
}
