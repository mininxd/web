import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { getClientDnsInfo, getIpInfo, getIpv6Address } from "./api";
import { t } from "./i18n";
import informationIcon from "./icons/information-fill.svg?raw";

gsap.registerPlugin(ScrambleTextPlugin);

export function setupIpMask(el, ipv4) {
  if (!el || !ipv4) return;

  let masked = false;

  const toggle = () => {
    masked = !masked;
    gsap.to(el, {
      duration: 1,
      scrambleText: {
        text: masked ? "xxx.xxx.xxx.xxx" : ipv4,
        chars: "X0123456789.",
        revealDelay: 0.1,
        speed: 0.2,
        tweenLength: false,
      },
    });
    el.style.cursor = masked ? "default" : "pointer";
    el.setAttribute("aria-pressed", String(masked));
  };

  el.addEventListener("click", toggle);
  el.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle();
    }
  });
  el.style.cursor = "pointer";
  el.setAttribute("aria-pressed", "false");
}

export function setupCopyButton(el) {
  if (!el) return;

  const applyTip = (text) => el.setAttribute("data-tip", text);
  const defaultTip = t("click_to_copy", "Click to copy");
  applyTip(defaultTip);

  el.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(el.textContent.trim());
      applyTip(t("copied", "Copied!"));
      setTimeout(() => applyTip(defaultTip), 1500);
    } catch (error) {
      console.error("Failed to copy text: ", error);
    }
  });
}

async function renderNetworkRow(connectedEl, whois, ipv4) {
  let orgname = whois.orgname;

  if (!orgname) {
    const ipInfo = await getIpInfo(ipv4);
    orgname = String(
      ipInfo?.org ||
      ipInfo?.organization?.name ||
      ipInfo?.info?.name ||
      ipInfo?.asn?.organization?.name ||
      t("unknown", "Unknown")
    ).toUpperCase();
  }

  const row = document.createElement("div");
  row.className = "flex justify-between w-full mb-1";

  const label = document.createElement("span");
  label.textContent = t("network_label", "Network");

  const value = document.createElement("span");
  if (navigator.userAgent.includes("Mobile") && orgname.length >= 18) {
    const short = document.createElement("span");
    short.textContent = `${orgname.slice(0, 16)}... `;
    const tip = document.createElement("span");
    tip.className = "font-jetbrains tooltip tooltip-left tooltip-icon";
    tip.setAttribute("data-tip", orgname);
    tip.innerHTML = informationIcon;
    value.append(short, tip);
  } else {
    value.textContent = orgname;
  }

  row.append(label, value);
  connectedEl.replaceChildren(row);
}

const CLIENT_NAME_MAX_LENGTH = 20;

function formatConnectionStatus(dnsClient, detectProfile) {
  const rawProto = dnsClient?.client_proto;
  const protocol = rawProto === "doh" ? "DoH" : rawProto === "dot" ? "DoT" : rawProto;
  const rawName = dnsClient?.client_info?.name?.trim();
  const nameLower = rawName?.toLowerCase();
  const clientName =
    rawName && rawName.length <= CLIENT_NAME_MAX_LENGTH ? rawName : null;

  if (!protocol) {
    return t("not_connected_dns", "Not Connected to DNS");
  }

  if (detectProfile) {
    if (nameLower === "family") {
      return t(
        "connected_family_dns",
        "Connected to Family DNS ({{protocol}})",
        { protocol },
      );
    }
    if (clientName && nameLower !== "regular") {
      return t(
        "connected_regular_dns_with_name",
        "Connected to Regular DNS ({{protocol}} — {{name}})",
        { protocol, name: clientName },
      );
    }
    return t(
      "connected_regular_dns",
      "Connected to Regular DNS ({{protocol}})",
      { protocol },
    );
  }

  if (clientName) {
    return t(
      "connected_dns_with_name",
      "Connected to DNS ({{protocol}} — {{name}})",
      { protocol, name: clientName },
    );
  }
  return t("connected_dns", "Connected to DNS ({{protocol}})", { protocol });
}

const STATUS_POLL_KEY = "mininxd:status-poll";
const STATUS_POLL_INTERVAL = 1000;
const STATUS_POLL_ATTEMPTS = 10;
const STATUS_POLL_COOLDOWN = 60 * 1000;

function canStartStatusPoll() {
  try {
    const last = Number(localStorage.getItem(STATUS_POLL_KEY) || 0);
    return Date.now() - last >= STATUS_POLL_COOLDOWN;
  } catch (error) {
    return true;
  }
}

function markStatusPoll() {
  try {
    localStorage.setItem(STATUS_POLL_KEY, String(Date.now()));
  } catch (error) {
    // Storage may be unavailable; polling still works, just without the cooldown.
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function updateConnectionStatus(
  ipv4,
  { statusEl, connectedEl, detectProfile = false } = {},
) {
  const setStatus = (text) => {
    if (statusEl) statusEl.textContent = text;
  };

  setStatus(t("checking_dns_connection", "Checking DNS Connection..."));

  // Poll every second while disconnected, up to 10 attempts. Reloading the page
  // within a minute of the previous session skips the loop (single check only).
  const poll = Boolean(ipv4) && canStartStatusPoll();
  if (poll) markStatusPoll();

  const attempts = poll ? STATUS_POLL_ATTEMPTS : 1;

  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) await sleep(STATUS_POLL_INTERVAL);

    try {
      const dnsClient = await getClientDnsInfo(ipv4);
      setStatus(formatConnectionStatus(dnsClient, detectProfile));

      if (dnsClient?.client_info?.whois && connectedEl) {
        await renderNetworkRow(connectedEl, dnsClient.client_info.whois, ipv4);
      }

      if (dnsClient?.client_proto) return;
    } catch (error) {
      console.error("Error fetching client DNS info:", error);
      setStatus(t("connection_status_unknown", "Connection status unknown"));
    }
  }
}

export function renderTopBlocked(response, wrapperEl, containerEl) {
  if (!response?.top_blocked_domains) return;

  wrapperEl?.classList.remove("h-0", "max-h-0", "hidden");
  if (!containerEl) return;

  containerEl.replaceChildren();
  response.top_blocked_domains.slice(0, 5).forEach((item) => {
    const [domain, count] = Object.entries(item)[0] || [];
    if (!domain) return;

    const row = document.createElement("div");
    row.className = "flex border-b-1 w-full justify-between";

    const domainEl = document.createElement("span");
    domainEl.textContent = domain;

    const countEl = document.createElement("span");
    countEl.textContent = String(count);

    row.append(domainEl, countEl);
    containerEl.append(row);
  });
}

export async function updateIpv6Status(el) {
  if (!el) return;

  el.textContent = "";
  el.style.display = "none";

  const address = await getIpv6Address();
  // Probe host down or no IPv6 route: leave the page showing IPv4 only.
  if (!address) return;

  el.textContent = address;
  el.style.display = "";
}

export function applyDesktopLayout({ urlIds = [] } = {}) {  if (navigator.userAgent.includes("Mobile")) return;

  document.getElementById("html")?.classList.add("flex", "justify-center");
  document.querySelectorAll(".field").forEach((field) => {
    field.classList.add("w-full", "text-center", "px-4", "pb-[3px]");
  });
  urlIds.forEach((id) => {
    document.getElementById(id)?.classList.add("text-xl");
  });
}
