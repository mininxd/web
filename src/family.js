import "remixicon/fonts/remixicon.css";
import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { getClientDnsInfo, getClientIp, getDnsStats, getIpInfo } from "./lib/api";
import language from "./lib/language.json";

gsap.registerPlugin(ScrambleTextPlugin);

const isIndonesian = (navigator.language || navigator.userLanguage || "en").startsWith("id");
const translations = language["id-ID"] || {};

function t(key, fallback) {
  return isIndonesian && translations[key] ? translations[key] : fallback;
}

function applyTranslations() {
  if (!isIndonesian) return;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const value = translations[el.dataset.i18n];
    if (value) el.innerHTML = value;
  });
}

async function main() {
  applyTranslations();

  const statusEl = document.getElementById("ConnectionStatus");
  const connectedEl = document.getElementById("isConnected");
  const setStatus = (text) => {
    if (statusEl) statusEl.innerHTML = text;
  };

  const ip = await getClientIp().catch((error) => {
    console.error("Error fetching client IP:", error);
    return null;
  });
  const ipv4 = ip?.ip?.ipv4;

  if (!ipv4) {
    document.querySelectorAll(".ipv4").forEach((el) => {
      el.textContent = "Unknown";
    });
    setStatus(t("connection_status_unknown", "Connection status unknown"));
    return;
  }

  document.querySelectorAll(".ipv4").forEach((el) => {
    el.innerHTML = ipv4;
    el.addEventListener("click", function () {
      if (this.innerHTML === ipv4) {
        gsap.to(this, {
          duration: 1,
          scrambleText: {
            text: "xxx.xxx.xxx.xxx",
            chars: "X0123456789.",
            revealDelay: 0.1,
            speed: 0.2,
            tweenLength: false,
          },
        });
        this.style.cursor = "default";
      } else {
        gsap.to(this, {
          duration: 1,
          scrambleText: {
            text: ipv4,
            chars: "X0123456789.",
            revealDelay: 0.1,
            speed: 0.2,
            tweenLength: false,
          },
        });
        this.style.cursor = "pointer";
      }
    });
    el.style.cursor = "pointer";
  });

  setStatus(t("checking_dns_connection", "Checking DNS Connection..."));

  getClientDnsInfo(ipv4).then(async (dnsClient) => {
    let client_proto = dnsClient?.client_proto;
    const client_name = dnsClient?.client_info?.name?.trim();

    if (client_proto === "doh") client_proto = "DoH";
    if (client_proto === "dot") client_proto = "DoT";

    const isFamily = client_name?.toLowerCase() === "family";

    if (!client_proto) {
      setStatus(t("not_connected_dns", "Not Connected to DNS"));
    } else if (isFamily) {
      setStatus(t("connected_family_dns", "Connected to Family DNS ({{protocol}})")
        .replace("{{protocol}}", client_proto));
    } else if (client_name && client_name.toLowerCase() !== "regular") {
      setStatus(t("connected_regular_dns_with_name", "Connected to Regular DNS ({{protocol}} — {{name}})")
        .replace("{{protocol}}", client_proto)
        .replace("{{name}}", client_name));
    } else {
      setStatus(t("connected_regular_dns", "Connected to Regular DNS ({{protocol}})")
        .replace("{{protocol}}", client_proto));
    }

    if (dnsClient?.client_info?.whois) {
      let orgname = dnsClient.client_info.whois.orgname;

      if (!orgname) {
        const ipInfo = await getIpInfo(ipv4);
        orgname = String(
          ipInfo?.org ||
          ipInfo?.organization?.name ||
          ipInfo?.info?.name ||
          ipInfo?.asn?.organization?.name ||
          "Unknown"
        ).toUpperCase();
      }

      if (navigator.userAgent.includes("Mobile") && orgname.length >= 18) {
        orgname = `
  ${orgname.slice(0, 16)}...
  <div class="font-jetbrains tooltip tooltip-left" data-tip="${orgname}">
  <i class="ri-information-fill"></i>
</div>`;
      }

      connectedEl.innerHTML += `
      <div class="flex justify-between w-full mb-1">
        <span>${t("network_label", "Network")}</span>
        <span>${orgname}</span>
      </div>
    `;
    }
  }).catch((error) => {
    console.error("Error fetching client DNS info:", error);
    setStatus(t("connection_status_unknown", "Connection status unknown"));
  });

  getDnsStats().then((response) => {
    document.getElementById("topBlockedWrapper")?.classList.remove("h-0", "max-h-0", "hidden");

    const blockedDomains = response.top_blocked_domains
      .slice(0, 5)
      .map((item) => Object.keys(item)[0]);

    const blockedCounts = response.top_blocked_domains
      .slice(0, 5)
      .map((item) => Object.values(item)[0]);

    const topBlocked = document.getElementById("topBlocked");
    for (let i = 0; i < 5; i++) {
      if (blockedDomains[i]) {
        topBlocked.innerHTML += `
      <div class="flex border-b-1 w-full justify-between">
      <span>${blockedDomains[i]}</span>
      <span>${blockedCounts[i]}</span>
      </div>
      `;
      }
    }
  }).catch((error) => {
    console.error("Error fetching DNS stats:", error);
  });

  if (!navigator.userAgent.includes("Mobile")) {
    document.getElementById("html")?.classList.add("flex", "justify-center");
  }
}

main();
