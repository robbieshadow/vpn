# ============ BACKEND .env ============

# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb://localhost:27017/vpnpro
MONGODB_ATLAS=mongodb+srv://username:password@cluster.mongodb.net/vpnpro

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production-12345
JWT_EXPIRE=30d

# Stripe Payment
STRIPE_KEY=sk_test_your_stripe_test_key
STRIPE_PUBLIC_KEY=pk_test_your_public_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# Email Service (for receipts and notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@vpnpro.com

# Telegram Bot
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_chat_id_for_admin_notifications

# CORS
CORS_ORIGIN=http://localhost:3000,https://vpnpro.com

# API Rate Limiting
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX_REQUESTS=100

---

# ============ FRONTEND .env.local ============

REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_your_public_key
REACT_APP_TELEGRAM_BOT_URL=https://t.me/robbieshadow
REACT_APP_PAYMENT_ADDRESS=0x5A1c829a78c98F1A79277E21f866cc7ca417659F

---

# ============ ANTI-FILTERING CONFIGURATION ============

## برای ایران و کشورهایی با فیلترینگ شدید:

### 1. DNS-over-HTTPS (DoH)
CLOUDFLARE_DOH=https://1.1.1.1/dns-query
QUAD9_DOH=https://9.9.9.9/dns-query

### 2. Obfuscated Protocols
- استفاده از HTTPS obfuscation
- Custom port: 443, 8443
- SNI spoofing برای تمام درخواست‌ها

### 3. Anti-Censorship Strategies
- Tor browser integration (optional)
- VLESS with XTLS-1.3
- Trojan with websocket (ws) support
- DNS blocking bypass with 8.8.8.8

### 4. Connection Methods for Iran
- MTProto proxy (Telegram-based)
- Custom routing rules
- IPv6 tunneling
- Protocol obfuscation (masquerading as HTTPS)

### 5. Server Selection for Iranian Users
USE_IRAN_OPTIMIZED_SERVERS=true
PROXY_THROUGH_UAE=true
USE_CHINA_ROUTES=false

---

# ============ DATABASE INITIALIZATION SCRIPT ============
# mongo.js - Run once to initialize

db.createCollection("users");
db.createCollection("configs");
db.createCollection("payments");
db.createCollection("serverStats");

// Create indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ username: 1 }, { unique: true });
db.configs.createIndex({ userId: 1 });
db.configs.createIndex({ createdAt: -1 });
db.payments.createIndex({ userId: 1 });
db.payments.createIndex({ transactionId: 1 }, { unique: true });
db.serverStats.createIndex({ serverId: 1 }, { unique: true });
db.serverStats.createIndex({ country: 1 });

// Insert free servers
db.serverStats.insertMany([
  {
    serverId: "free-ir-1",
    country: "ایران",
    city: "تهران",
    flag: "🇮🇷",
    ip: "185.217.116.1",
    ping: 8,
    uptime: 100,
    totalConnections: 5000,
    isPremium: false,
    lastUpdate: new Date()
  },
  {
    serverId: "free-ae-1",
    country: "امارات",
    city: "دبی",
    flag: "🇦🇪",
    ip: "185.10.127.1",
    ping: 28,
    uptime: 99.8,
    totalConnections: 3000,
    isPremium: false,
    lastUpdate: new Date()
  },
  // ... add more servers
]);

// Sample Premium User
db.users.insertOne({
  username: "admin",
  email: "admin@vpnpro.com",
  password: "$2a$10$...", // bcrypt hash
  isPremium: true,
  premiumExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
  joinDate: new Date(),
  totalDataUsed: 0,
  lastConnection: null,
  customConfigs: [],
  connectionHistory: [],
  createdAt: new Date()
});

---

# ============ ANTI-FILTERING MIDDLEWARE (backend) ============
# middleware/antiFiltering.js

const antiFilteringMiddleware = (req, res, next) => {
  // Add headers to bypass censorship
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  
  // Randomize response times to avoid pattern detection
  const delay = Math.random() * 100;
  setTimeout(next, delay);
};

// Usage in server
app.use(antiFilteringMiddleware);

// DNS Configuration for Iran bypass
const DNSServers = {
  cloudflare: '1.1.1.1',
  google: '8.8.8.8',
  quad9: '9.9.9.9',
  opendns: '208.67.222.222',
};

// Route DNS queries through DoH (DNS-over-HTTPS)
app.post('/api/dns/query', async (req, res) => {
  const { domain } = req.body;
  try {
    const response = await fetch(`https://1.1.1.1/dns-query?name=${domain}&type=A`, {
      headers: { 'accept': 'application/dns-json' }
    });
    const data = await response.json();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: 'DNS query failed' });
  }
});

---

# ============ PACKAGE.JSON ============

{
  "name": "vpn-pro",
  "version": "5.1.0",
  "description": "Advanced VPN Application with API Backend",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "jest"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^7.0.0",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.0",
    "stripe": "^12.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.0.3",
    "express-rate-limit": "^6.7.0",
    "nodemailer": "^6.9.0",
    "axios": "^1.4.0"
  },
  "devDependencies": {
    "nodemon": "^2.0.22",
    "jest": "^29.5.0"
  }
}

---

# ============ DOCKER COMPOSE (برای راحتی راه‌اندازی) ============

version: '3.8'

services:
  mongodb:
    image: mongo:latest
    container_name: vpnpro-mongodb
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
    volumes:
      - mongodb_data:/data/db

  backend:
    build: ./backend
    container_name: vpnpro-backend
    ports:
      - "5000:5000"
    environment:
      MONGO_URI: mongodb://admin:password@mongodb:27017/vpnpro
      JWT_SECRET: your-secret-key
      STRIPE_KEY: sk_test_key
    depends_on:
      - mongodb
    volumes:
      - ./backend:/app

  frontend:
    build: ./frontend
    container_name: vpnpro-frontend
    ports:
      - "3000:3000"
    environment:
      REACT_APP_API_URL: http://localhost:5000/api
    depends_on:
      - backend

volumes:
  mongodb_data:

---

# ============ راه‌اندازی سریع ============

## 1. Clone Repository
git clone https://github.com/yourusername/vpn-pro.git
cd vpn-pro

## 2. Install Dependencies
npm install
cd frontend && npm install && cd ..

## 3. Setup Environment
cp .env.example .env
# Edit .env with your values

## 4. Start MongoDB
# Option 1: Docker
docker-compose up -d mongodb

# Option 2: Local
mongod

## 5. Initialize Database
mongo < mongo.js

## 6. Start Backend
npm run dev

## 7. Start Frontend
cd frontend && npm start

## 8. Access Application
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000/api
# Docs: http://localhost:5000/api/docs

---

# ============ DEPLOYMENT ============

## Production Checklist:
✓ Change all secrets in .env
✓ Enable HTTPS (SSL certificate)
✓ Setup MongoDB Atlas
✓ Configure Stripe production keys
✓ Setup Telegram webhook
✓ Enable CORS for your domain
✓ Setup CI/CD (GitHub Actions)
✓ Monitor with Sentry or similar
✓ Setup backup automation
✓ Enable rate limiting
✓ Add logging and monitoring

## Deploy to Heroku/Railway/Render
1. Push code to GitHub
2. Connect repository
3. Set environment variables
4. Deploy!

## Deploy to AWS/DigitalOcean
1. Setup EC2 instance / Droplet
2. Install Node.js and MongoDB
3. Clone repository
4. Setup PM2 for process management
5. Configure Nginx as reverse proxy
6. Setup SSL with Let's Encrypt
7. Configure firewall
