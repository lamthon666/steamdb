// ==================== FIX DNS & SNI BỊ CHẶN STEAM (ISP Việt Nam) ====================
// steamcommunity.com và store.steampowered.com bị chặn bởi ISP Việt Nam (DNS & SNI DPI).
// Patch này giải quyết bằng cách:
// 1. Phân giải và định tuyến trực tiếp qua Anycast IP Akamai hoạt động tốt của Steam (23.15.140.216).
// 2. Với store và steamcommunity: Bỏ SNI (servername = '') để bypass kiểm tra SNI DPI của ISP.
//    Akamai tự động trả về chứng chỉ mặc định của Steam (hỗ trợ cả steamcommunity.com và store.steampowered.com).
// 3. Với api.steampowered.com: Thiết lập servername chuẩn để Akamai định tuyến chính xác.
const dns = require('dns');
const https = require('https');
const http = require('http');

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

// IP Anycast Akamai của Steam hoạt động ổn định tại Việt Nam
const FALLBACK_IPS = {
  'steamcommunity.com': '23.15.140.216',
  'store.steampowered.com': '23.15.140.216',
  'api.steampowered.com': '23.35.148.175',
  'steamstatic.com': '23.15.140.216',
  'community.steamstatic.com': '23.15.140.216',
  'community.cloudflare.steamstatic.com': '23.15.140.216'
};

const resolvedIps = {};

const preResolveSteamDomains = () => {
  STEAM_DOMAINS.forEach(domain => {
    steamResolver.resolve4(domain, (err, addrs) => {
      if (!err && addrs && addrs.length > 0) {
        if (domain === 'steamcommunity.com' || domain === 'store.steampowered.com') {
          resolvedIps[domain] = FALLBACK_IPS[domain];
        } else {
          resolvedIps[domain] = addrs[0];
        }
      } else {
        resolvedIps[domain] = FALLBACK_IPS[domain];
      }
    });
  });
};
preResolveSteamDomains();
setInterval(preResolveSteamDomains, 60 * 60 * 1000).unref();

// Patch dns.lookup để sửa các thư viện dùng raw lookup
const _origLookup = dns.lookup.bind(dns);
dns.lookup = function(hostname, options, callback) {
  if (typeof options === 'function') { callback = options; options = {}; }
  const opts = (typeof options === 'object' && options) ? options : {};
  const matched = STEAM_DOMAINS.find(d => hostname === d || hostname.endsWith('.' + d));
  if (matched) {
    const ip = resolvedIps[hostname] || resolvedIps[matched] || FALLBACK_IPS[matched] || FALLBACK_IPS[hostname];
    if (typeof callback === 'function') {
      if (opts.all) callback(null, [{ address: ip, family: 4 }]);
      else callback(null, ip, 4);
      return;
    }
  }
  _origLookup(hostname, options, callback);
};

// Patch https.request để bypass SNI block của ISP
const originalHttpsRequest = https.request;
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
      const targetIp = resolvedIps[host] || resolvedIps[matchedDomain] || FALLBACK_IPS[matchedDomain] || FALLBACK_IPS[host];
      if (targetIp) {
        if (!opts.headers) opts.headers = {};
        if (!opts.headers['Host'] && !opts.headers['host']) {
          opts.headers['Host'] = host;
        }
        opts.hostname = targetIp;
        delete opts.host;

        // Bỏ SNI để bypass DPI của ISP cho store và steamcommunity
        if (host === 'store.steampowered.com' || host === 'steamcommunity.com') {
          opts.servername = '';
          opts.rejectUnauthorized = false;
        } else if (host === 'api.steampowered.com') {
          opts.servername = 'api.steampowered.com';
          opts.rejectUnauthorized = false;
        } else {
          opts.servername = host;
          opts.rejectUnauthorized = false;
        }
      }
    }
  }

  return originalHttpsRequest.call(this, opts, callback);
};

// Patch http.request để đảm bảo các yêu cầu raw http tới Steam không bị chặn
const originalHttpRequest = http.request;
http.request = function(options, callback) {
  let opts = typeof options === 'string' ? new URL(options) : options;
  if (options && typeof options === 'object') {
    opts = { ...options };
    if (options.headers) opts.headers = { ...options.headers };
  }
  const host = opts.hostname || opts.host;
  if (host) {
    const matchedDomain = STEAM_DOMAINS.find(d => host === d || host.endsWith('.' + d));
    if (matchedDomain) {
      const targetIp = resolvedIps[host] || resolvedIps[matchedDomain] || FALLBACK_IPS[matchedDomain] || FALLBACK_IPS[host];
      if (targetIp) {
        if (!opts.headers) opts.headers = {};
        if (!opts.headers['Host'] && !opts.headers['host']) {
          opts.headers['Host'] = host;
        }
        opts.hostname = targetIp;
        delete opts.host;
      }
    }
  }
  return originalHttpRequest.call(this, opts, callback);
};
// =====================================================================================
