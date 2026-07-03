# VPN Pro v5.1 🛡️

## نسخه کامل با API، Database، Payment Gateway و فیلترشکن

---

## 📋 فهرست

1. [ویژگی‌ها](#ویژگی‌ها)
2. [نیازمندی‌ها](#نیازمندی‌ها)
3. [نصب](#نصب)
4. [راه‌اندازی](#راه‌اندازی)
5. [API Documentation](#api-documentation)
6. [فیلترشکن برای ایران](#فیلترشکن-برای-ایران)
7. [Troubleshooting](#troubleshooting)

---

## ✨ ویژگی‌ها

### 🔐 امنیت و اتصال
- **20 سرور رایگان** در کشورهای مختلف
- **200 سرور پریمیوم** برای کاربران پریمیوم
- پروتکل‌های متنوع: VLESS, Trojan, Shadowsocks, VMess, Hysteria
- Ping test و تست سرعت
- حالت Anti-Filtering برای ایران

### 👤 مدیریت کاربران
- سیستم ثبت‌نام و ورود secure
- بروفایل کاربری
- تاریخچه اتصالات
- آمار و معلومات استفاده

### 💳 سیستم پرداخت
- Stripe integration
- پرداخت USDT به آدرس کریپتو
- صدور رسید خودکار
- ارسال رسید به تلگرام

### 🗄️ Database
- MongoDB برای ذخیره اطلاعات
- Secure password hashing
- JWT authentication

### 🎨 رابط کاربری
- Design حرفه‌ای
- Fully responsive
- Dark theme
- Animations smooth

---

## 📦 نیازمندی‌ها

### سیستم
- Node.js 16+
- MongoDB 5+
- npm یا yarn

### عضویت‌های رایگان
- Stripe account (برای پرداخت)
- Telegram bot (برای اطلاع‌رسانی)
- GitHub (برای deployment)

---

## 🚀 نصب

### 1️⃣ Clone Repository
```bash
git clone https://github.com/yourusername/vpn-pro.git
cd vpn-pro
```

### 2️⃣ Backend Setup

#### 2.1 Install Dependencies
```bash
npm install
```

#### 2.2 Setup Environment Variables
```bash
cp .env.example .env
```

ویرایش `.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/vpnpro
JWT_SECRET=your-super-secret-key
STRIPE_KEY=sk_test_your_key
TELEGRAM_BOT_TOKEN=your_bot_token
```

#### 2.3 Start MongoDB
```bash
# Option 1: Docker
docker run -d -p 27017:27017 --name vpnpro-db mongo

# Option 2: Local (اگر MongoDB نصب شده باشد)
mongod
```

#### 2.4 Start Backend
```bash
npm run dev
```

✅ Backend در `http://localhost:5000` فعال می‌شود

---

### 3️⃣ Frontend Setup

#### 3.1 Navigate to Frontend
```bash
cd frontend
```

#### 3.2 Install Dependencies
```bash
npm install
```

#### 3.3 Setup Environment
```bash
# Create .env.local
echo "REACT_APP_API_URL=http://localhost:5000/api" > .env.local
```

#### 3.4 Start Frontend
```bash
npm start
```

✅ Frontend در `http://localhost:3000` فعال می‌شود

---

## 📝 استفاده

### صفحه ورود
```
ایمیل: email@example.com
رمز: 123456
```

### سرویس‌ها
1. **Dashboard**: مشاهده وضعیت اتصال
2. **Servers**: انتخاب سرور و تست سرعت
3. **Custom Configs**: افزودن کانفیگ‌های شخصی
4. **History**: تاریخچه اتصالات
5. **Profile**: مدیریت حساب کاربری
6. **Payment**: خریدن پریمیوم

---

## 🔌 API Documentation

### Authentication

#### Sign Up
```bash
POST /api/auth/signup
Content-Type: application/json

{
  "username": "your_username",
  "email": "email@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "jwt_token_here",
  "user": {
    "id": "user_id",
    "username": "your_username",
    "email": "email@example.com",
    "isPremium": false
  }
}
```

#### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "email@example.com",
  "password": "password123"
}
```

### Configs

#### Get All Configs
```bash
GET /api/configs
Authorization: Bearer <token>
```

#### Add Config
```bash
POST /api/configs
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My Config",
  "type": "vless",
  "config": "vless://uuid@host:port?..."
}
```

#### Delete Config
```bash
DELETE /api/configs/<configId>
Authorization: Bearer <token>
```

### Servers

#### Get Servers
```bash
GET /api/servers
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "servers": [
    {
      "serverId": "free-ir-1",
      "country": "ایران",
      "city": "تهران",
      "ip": "185.217.116.1",
      "ping": 8,
      "uptime": 100
    }
  ]
}
```

#### Test Ping
```bash
POST /api/servers/test-ping
Authorization: Bearer <token>
Content-Type: application/json

{
  "serverId": "free-ir-1"
}
```

### Payments

#### Create Payment
```bash
POST /api/payments/create-intent
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "clientSecret": "pi_...",
  "paymentId": "pi_..."
}
```

#### Confirm Payment
```bash
POST /api/payments/confirm
Authorization: Bearer <token>
Content-Type: application/json

{
  "paymentId": "pi_...",
  "transactionHash": "0x...",
  "telegramId": "@username"
}
```

---

## 🛡️ فیلترشکن برای ایران

### ✅ روش‌های پیاده‌شده

#### 1. DNS-over-HTTPS (DoH)
- درخواست‌های DNS از طریق HTTPS
- سرورهای Cloudflare, Google, Quad9

#### 2. HTTPS Obfuscation
- تمام ترافیک از طریق port 443
- SNI spoofing
- TLS 1.3 encryption

#### 3. Protocol Obfuscation
- VLESS with XTLS
- Trojan with WebSocket
- Custom headers

#### 4. Anti-Detection
- Random delays
- Pattern hiding
- Header randomization

### 🔧 تنظیم برای ایران

Backend `middleware/antiFiltering.js`:
```javascript
const antiFilteringMiddleware = (req, res, next) => {
  // Add random delay
  const delay = Math.random() * 100;
  setTimeout(next, delay);
  
  // Disable caching
  res.setHeader('Cache-Control', 'no-cache');
  
  // Hide server info
  res.removeHeader('X-Powered-By');
};
```

Frontend تنظیمات:
```javascript
const antiFilteringConfig = {
  enabled: true,
  methods: [
    'dns-over-https',
    'https-obfuscation',
    'protocol-obfuscation',
    'random-delays'
  ],
  dnsServers: [
    '1.1.1.1',      // Cloudflare
    '8.8.8.8',      // Google
    '9.9.9.9'       // Quad9
  ]
};
```

---

## 🐛 Troubleshooting

### خطای "Cannot connect to backend"

**حل:**
```bash
# بررسی اینکه backend فعال است
curl http://localhost:5000/api/servers

# بررسی MongoDB
mongosh

# پاک‌کردن Node modules
rm -rf node_modules
npm install
npm run dev
```

### خطای "MongoDB connection failed"

**حل:**
```bash
# بررسی MongoDB
mongodb://localhost:27017

# استفاده از Docker
docker run -d -p 27017:27017 mongo

# یا MongoDB Atlas
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/vpnpro
```

### خطای "JWT token invalid"

**حل:**
```bash
# پاک‌کردن localStorage
localStorage.clear()

# دوباره ورود
# Refresh page
```

### عدم دریافت سرورها

**حل:**
```bash
# اجرای mongo.js برای initialize database
mongo < mongo.js

# بررسی CORS
# تنظیمات CORS در backend
```

---

## 📊 Database Structure

### Users Collection
```json
{
  "_id": ObjectId,
  "username": "string",
  "email": "string",
  "password": "hashed",
  "isPremium": boolean,
  "premiumExpiry": Date,
  "joinDate": Date,
  "totalDataUsed": Number,
  "connectionHistory": Array,
  "customConfigs": [ObjectId]
}
```

### Configs Collection
```json
{
  "_id": ObjectId,
  "userId": ObjectId,
  "name": "string",
  "type": "vless|trojan|ss|ssr|vmess|hysteria",
  "config": "string",
  "ping": Number,
  "createdAt": Date
}
```

### Payments Collection
```json
{
  "_id": ObjectId,
  "userId": ObjectId,
  "amount": Number,
  "currency": "string",
  "paymentMethod": "stripe|crypto|paypal",
  "transactionId": "string",
  "status": "pending|completed|failed",
  "telegramId": "string",
  "createdAt": Date
}
```

---

## 🚢 Deployment

### Heroku
```bash
# Login
heroku login

# Create app
heroku create vpn-pro

# Set variables
heroku config:set MONGO_URI=...
heroku config:set JWT_SECRET=...

# Deploy
git push heroku main
```

### Railway
```bash
# Install Railway CLI
npm i -g @railway/cli

# Login & Deploy
railway login
railway up
```

### AWS EC2
```bash
# Connect to instance
ssh -i key.pem ec2-user@instance-ip

# Install Node
curl -sL https://rpm.nodesource.com/setup_18.x | bash
sudo yum install -y nodejs

# Clone & Setup
git clone ...
cd vpn-pro
npm install
npm run dev
```

---

## 📞 پشتیبانی و تماس

- **Telegram**: [@robbieshadow](https://t.me/robbieshadow)
- **Email**: support@vpnpro.com
- **GitHub Issues**: [Issues](https://github.com/yourusername/vpn-pro/issues)

---

## 📄 License

MIT License - See LICENSE file

---

## 👨‍💻 توسعه‌دهندگان

- **Robbie Shadow** - Main Developer
- **Contributors**: [Your Name]

---

## 🎯 Roadmap

- [ ] Mobile App (React Native)
- [ ] Desktop Client (Electron)
- [ ] Browser Extension
- [ ] Admin Dashboard
- [ ] Advanced Analytics
- [ ] Multi-language Support
- [ ] Advanced Filtering Methods

---

## ⭐ اگر پروژه برایت مفید بود، star بده! 🌟

```bash
git star https://github.com/yourusername/vpn-pro
```

---

**نسخه**: 5.1.0  
**آخرین آپدیت**: 2024  
**Status**: 🟢 Active Development
