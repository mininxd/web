import axios from 'axios';

const base_api = import.meta.env.VITE_ENDPOINT || "https://api.mininxd.tech";

const IP_INFO_CACHE_PREFIX = "mininxd:ip-info:";
const IP_INFO_CACHE_TTL = 24 * 60 * 60 * 1000;

function readIpInfoCache(ip, { allowStale = false } = {}) {
  try {
    const raw = localStorage.getItem(`${IP_INFO_CACHE_PREFIX}${ip}`);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry?.data) return null;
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
      JSON.stringify({ data, timestamp: Date.now() }),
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
