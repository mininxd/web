import axios from 'axios';

const base_api = import.meta.env.VITE_ENDPOINT || "https://api.mininxd.tech";

// IPv6-only host: resolves to an AAAA record and nothing else, so the browser
// cannot fall back to IPv4. The server answers with the address it was reached on.
const ip6_api = import.meta.env.VITE_IP6_ENDPOINT || "https://ip6.mininxd.tech";
const IP6_TIMEOUT = 1500;

const IP_INFO_CACHE_PREFIX = "mininxd:ip-info:";
const IP_INFO_CACHE_TTL = 24 * 60 * 60 * 1000;

function readIpInfoCache(ip, { allowStale = false } = {}) {
  try {
    const raw = localStorage.getItem(`${IP_INFO_CACHE_PREFIX}${ip}`);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry?.data) return null;
    // Only trust the cache when it belongs to the same IP.
    if (entry.ip !== ip || entry.data.ip !== ip) return null;
    if (!allowStale && Date.now() - entry.timestamp > IP_INFO_CACHE_TTL) {
      return null;
    }
    return entry.data;
  } catch (error) {
    return null;
  }
}

function writeIpInfoCache(ip, data) {
  try {
    localStorage.setItem(
      `${IP_INFO_CACHE_PREFIX}${ip}`,
      JSON.stringify({ ip, data, timestamp: Date.now() }),
    );
  } catch (error) {
    // Storage may be unavailable (private mode / quota); ignore.
  }
}

// Get DNS stats from API endpoint
export async function getDnsStats() {
  try {
    const response = await axios.get(`${base_api}/dns/stats`);
    return response.data;
  } catch (error) {
    console.error('Error fetching DNS stats:', error);
    throw error;
  }
}

// Get client DNS query info from API endpoint
export async function getClientDnsInfo(ip) {
  try {
    const response = await axios.get(`${base_api}/dns/query?ip=${ip}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching client DNS info:', error);
    throw error;
  }
}

export async function getClientIp() {
  const response = await axios.get(`${base_api}/ip`);
  return response.data;
}

export async function getIpInfo(ip) {
  if (!ip) return null;

  const cached = readIpInfoCache(ip);
  if (cached) return cached;

  try {
    const response = await axios.get(`${base_api}/ip/${encodeURIComponent(ip)}`);
    const data = response.data?.data || null;
    if (data) writeIpInfoCache(ip, data);
    return data;
  } catch (error) {
    console.error('Error fetching IP info:', error);
    return readIpInfoCache(ip, { allowStale: true });
  }
}

function isIpv6(value) {
  if (!value || !value.includes(":")) return false;
  return /^[0-9a-f:.]+$/i.test(value) && value.split(":").length >= 3;
}

// Probe the IPv6-only host. Returns the visitor's IPv6 address, or null when
// they have no working IPv6 route (or the probe host is unreachable).
export async function getIpv6Address() {
  if (!ip6_api) return null;

  try {
    const response = await axios.get(ip6_api, {
      timeout: IP6_TIMEOUT,
      responseType: "text",
    });
    const payload = response.data;
    const value = String(
      typeof payload === "string"
        ? payload
        : payload?.ip || payload?.address || "",
    ).trim();
    return isIpv6(value) ? value : null;
  } catch (error) {
    return null;
  }
}
