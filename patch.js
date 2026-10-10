// ==================== FIX DNS & SNI BỊ CHẶN STEAM (ISP Việt Nam) ====================
// steamcommunity.com bị chặn bởi ISP Việt Nam ở cả tầng DNS lẫn TLS SNI.
// Patch này giải quyết bằng cách:
// 1. Dùng Google/Cloudflare DNS để phân giải IP thực của Steam.
// 2. Ghi đè https.request để định tuyến trực tiếp qua IP thực và giả mạo TLS SNI sang google.com.
const dns = require('dns');
const https = require('https');

const steamResolver = new dns.Resolver();
steamResolver.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const STEAM_DOMAINS = [
  'steamcommunity.com',
  'api.steampowered.com',
  'store.steampowered.com',
  'steamstatic.com',
  'community.steamstatic.com',
  'community.cloudflare.steamstatic.com'
];

const FALLBACK_IPS = {
  'steamcommunity.com': '184.85.112.102',
  'api.steampowered.com': '184.85.112.102',
  'store.steampowered.com': '23.53.209.222',
  'steamstatic.com': '23.53.209.222',
  'community.steamstatic.com': '199.232.215.52',
  'community.cloudflare.steamstatic.com': '113.171.10.138'
};

const resolvedIps = {};

const preResolveSteamDomains = () => {
  STEAM_DOMAINS.forEach(domain => {
    steamResolver.resolve4(domain, (err, addrs) => {
      if (!err && addrs && addrs.length > 0) {
        resolvedIps[domain] = addrs[0];
      } else {
        resolvedIps[domain] = FALLBACK_IPS[domain];
      }
    });
  });
};
preResolveSteamDomains();
setInterval(preResolveSteamDomains, 60 * 60 * 1000);

// Patch dns.lookup để sửa các thư viện dùng raw lookup
const _origLookup = dns.lookup.bind(dns);
dns.lookup = function(hostname, options, callback) {
  if (typeof options === 'function') { callback = options; options = {}; }
  const opts = (typeof options === 'object' && options) ? options : {};
  const matched = STEAM_DOMAINS.find(d => hostname === d || hostname.endsWith('.' + d));
  if (matched) {
    const ip = resolvedIps[hostname] || resolvedIps[matched] || FALLBACK_IPS[matched];
    if (typeof callback === 'function') {
      if (opts.all) callback(null, [{ address: ip, family: 4 }]);
      else callback(null, ip, 4);
    }
  } else {
    _origLookup(hostname, options, callback);
  }
};

// Patch https.request để bypass SNI block của ISP
const originalRequest = https.request;
https.request = function(options, callback) {
  let opts = typeof options === 'string' ? new URL(options) : options;
  if (options && typeof options === 'object') {
    opts = { ...options };
    if (options.headers) opts.headers = { ...options.headers };
  }

  const host = opts.hostname || opts.host;
  if (host) {
    const matchedDomain = STEAM_DOMAINS.find(d => host === d || host.endsWith('.' + d));
    if (matchedDomain) {
      const targetIp = resolvedIps[host] || resolvedIps[matchedDomain] || FALLBACK_IPS[matchedDomain];
      if (targetIp) {
        if (!opts.headers) opts.headers = {};
        if (!opts.headers['Host'] && !opts.headers['host']) {
          opts.headers['Host'] = host;
        }
        opts.hostname = targetIp;
        delete opts.host;
        
        // Ch spoof SNI cho store vA steamcommunity (do b chn gt)
        if (host === 'store.steampowered.com' || host === 'steamcommunity.com') {
          opts.servername = 'steamstatic.com';
          opts.rejectUnauthorized = false;
        }
      }
    }
  }

  return originalRequest.call(this, opts, callback);
};
// =====================================================================================
