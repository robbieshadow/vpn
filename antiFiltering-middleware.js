// ============ middleware/antiFiltering.js ============
// میان‌افزار عبور از فیلترینگ برای کاربران ایرانی

const crypto = require('crypto');

/**
 * میان‌افزار اصلی ضد فیلترینگ
 * - پنهان‌سازی الگوهای ترافیک
 * - Randomization برای جلوگیری از DPI (Deep Packet Inspection)
 * - شبیه‌سازی ترافیک HTTPS معمولی
 */
const antiFilteringMiddleware = (req, res, next) => {
  // حذف هدرهای شناسایی‌کننده سرور
  res.removeHeader('X-Powered-By');
  res.removeHeader('Server');

  // شبیه‌سازی هدرهای یک سرور وب معمولی (masquerading)
  res.setHeader('Server', 'nginx/1.24.0');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  
  // تاخیر تصادفی برای جلوگیری از تشخیص الگو (traffic pattern)
  const randomDelay = Math.floor(Math.random() * 50);
  setTimeout(() => next(), randomDelay);
};

/**
 * تولید SNI (Server Name Indication) جعلی برای دور زدن فیلترینگ مبتنی بر SNI
 */
const generateFakeSNI = () => {
  const commonDomains = [
    'www.google.com',
    'www.cloudflare.com',
    'www.microsoft.com',
    'www.apple.com',
    'www.amazon.com',
  ];
  return commonDomains[Math.floor(Math.random() * commonDomains.length)];
};

/**
 * رمزنگاری بیشتر برای درخواست‌های حساس (استفاده در انتقال کانفیگ‌ها)
 */
const obfuscateTraffic = (data) => {
  const key = crypto.randomBytes(16);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  
  let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return {
    encrypted,
    key: key.toString('hex'),
    iv: iv.toString('hex'),
  };
};

/**
 * لیست سرورهای DNS امن برای دور زدن مسدودسازی DNS در ایران
 */
const secureDNSServers = {
  cloudflare: { primary: '1.1.1.1', secondary: '1.0.0.1', doh: 'https://1.1.1.1/dns-query' },
  google: { primary: '8.8.8.8', secondary: '8.8.4.4', doh: 'https://dns.google/dns-query' },
  quad9: { primary: '9.9.9.9', secondary: '149.112.112.112', doh: 'https://9.9.9.9/dns-query' },
  opendns: { primary: '208.67.222.222', secondary: '208.67.220.220' },
};

/**
 * روت DNS-over-HTTPS برای درخواست‌های DNS امن
 */
const dnsOverHttpsHandler = async (req, res) => {
  const { domain, type = 'A' } = req.body;
  
  if (!domain) {
    return res.status(400).json({ error: 'دامنه الزامی است' });
  }

  try {
    const response = await fetch(
      `${secureDNSServers.cloudflare.doh}?name=${encodeURIComponent(domain)}&type=${type}`,
      { headers: { 'accept': 'application/dns-json' } }
    );
    const data = await response.json();
    res.json({ success: true, data, provider: 'cloudflare' });
  } catch (error) {
    // Fallback به Google DNS
    try {
      const response = await fetch(
        `${secureDNSServers.google.doh}?name=${encodeURIComponent(domain)}&type=${type}`,
        { headers: { 'accept': 'application/dns-json' } }
      );
      const data = await response.json();
      res.json({ success: true, data, provider: 'google' });
    } catch (fallbackError) {
      res.status(500).json({ error: 'خطا در تفکیک DNS' });
    }
  }
};

/**
 * بررسی سلامت اتصال برای کاربران ایرانی
 * تست می‌کند که آیا سرور از ایران قابل دسترسی است یا خیر
 */
const checkIranAccessibility = async (serverIp) => {
  const testEndpoints = [
    `https://${serverIp}:443/health`,
    `https://${serverIp}:8443/health`,
  ];

  for (const endpoint of testEndpoints) {
    try {
      const startTime = Date.now();
      const response = await fetch(endpoint, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
      });
      const latency = Date.now() - startTime;
      
      if (response.ok) {
        return { accessible: true, latency, endpoint };
      }
    } catch (error) {
      continue;
    }
  }

  return { accessible: false, latency: null, endpoint: null };
};

/**
 * تولید کانفیگ بهینه‌شده برای کاربران ایرانی
 * با تنظیمات ویژه عبور از فیلترینگ
 */
const generateIranOptimizedConfig = (baseConfig) => {
  return {
    ...baseConfig,
    // فعال‌سازی XTLS برای VLESS
    flow: baseConfig.type === 'vless' ? 'xtls-rprx-vision' : undefined,
    // استفاده از WebSocket برای Trojan (شبیه ترافیک وب معمولی)
    network: baseConfig.type === 'trojan' ? 'ws' : baseConfig.network,
    // فعال‌سازی TLS 1.3
    tlsVersion: '1.3',
    // SNI جعلی برای دور زدن فیلترینگ
    sni: generateFakeSNI(),
    // فعال‌سازی fragment برای دور زدن DPI
    fragment: {
      enabled: true,
      packets: 'tlshello',
      length: '10-20',
      interval: '10-20',
    },
    // تنظیمات mux برای بهبود سرعت
    mux: {
      enabled: true,
      concurrency: 8,
    },
  };
};

/**
 * Rate limiter مخصوص که برای کاربران ایرانی سخت‌گیرانه نیست
 * (چون ممکن است IP های زیادی از طریق NAT مشترک باشند)
 */
const iranFriendlyRateLimit = (req, res, next) => {
  // شناسایی کاربران ایرانی بر اساس هدر یا سایر روش‌ها
  const isIranianUser = req.headers['x-user-region'] === 'IR';
  
  if (isIranianUser) {
    req.rateLimit = { max: 500, windowMs: 15 * 60 * 1000 }; // محدودیت بیشتر
  } else {
    req.rateLimit = { max: 100, windowMs: 15 * 60 * 1000 };
  }
  
  next();
};

module.exports = {
  antiFilteringMiddleware,
  generateFakeSNI,
  obfuscateTraffic,
  secureDNSServers,
  dnsOverHttpsHandler,
  checkIranAccessibility,
  generateIranOptimizedConfig,
  iranFriendlyRateLimit,
};
