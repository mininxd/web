import "./lib";
import "./blocked.js";
import "./render.js";
import "remixicon/fonts/remixicon.css";
import { getClientIp, getDnsStats } from "./lib/api";
import { applyTranslations, t } from "./lib/i18n";
import {
  applyDesktopLayout,
  renderTopBlocked,
  setupCopyButton,
  setupIpMask,
  updateConnectionStatus,
} from "./lib/status";

async function main() {
  applyTranslations();

  const statusEl = document.getElementById("ConnectionStatus");
  const connectedEl = document.getElementById("isConnected");
  const setStatus = (text) => {
    if (statusEl) statusEl.textContent = text;
  };

  let ipv4;
  try {
    const data = await getClientIp();
    ipv4 = data?.ip?.ipv4;
  } catch (error) {
    console.error("Error fetching client IP:", error);
  }

  const ipEls = document.querySelectorAll(".ipv4");
  if (!ipv4) {
    ipEls.forEach((el) => {
      el.textContent = t("unknown", "Unknown");
    });
    setStatus(t("connection_status_unknown", "Connection status unknown"));
  } else {
    ipEls.forEach((el) => {
      el.textContent = ipv4;
      setupIpMask(el, ipv4);
    });
    updateConnectionStatus(ipv4, { statusEl, connectedEl });
  }

  getDnsStats()
    .then((response) => {
      renderTopBlocked(
        response,
        document.getElementById("topBlockedWrapper"),
        document.getElementById("topBlocked"),
      );
    })
    .catch((error) => {
      console.error("Error fetching DNS stats:", error);
    });

  ["dohUrl", "familyDohUrl", "dotUrl", "familyDotUrl"].forEach((id) => {
    setupCopyButton(document.getElementById(id));
  });

  applyDesktopLayout({
    urlIds: ["dohUrl", "familyDohUrl", "dotUrl", "familyDotUrl"],
  });
}

main();
