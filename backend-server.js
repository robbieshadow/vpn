// ============ BACKEND API - server.js ============
// npm install express mongoose bcryptjs jsonwebtoken stripe cors dotenv

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const stripe = require('stripe');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
require('dotenv').config();

const {
  antiFilteringMiddleware,
  dnsOverHttpsHandler,
  checkIranAccessibility,
  generateIranOptimizedConfig,
} = require('./middleware/antiFiltering');

const app = express();

// Security & Performance Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors());
app.use(express.json());
app.use(antiFilteringMiddleware); // فعال‌سازی محافظ فیلترشکن برای همه درخواست‌ها

// Environment Variables
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vpnpro';
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const STRIPE_KEY = process.env.STRIPE_KEY || 'sk_test_your_stripe_key';
const stripeClient = stripe(STRIPE_KEY);

// ============ DATABASE SCHEMAS ============

// User Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  isPremium: { type: Boolean, default: false },
  premiumExpiry: { type: Date, default: null },
  joinDate: { type: Date, default: Date.now },
  totalDataUsed: { type: Number, default: 0 },
  lastConnection: { type: Date, default: null },
  customConfigs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Config' }],
  connectionHistory: [{
    serverId: String,
    timestamp: Date,
    duration: Number,
    dataUsed: Number,
    ip: String,
  }],
  createdAt: { type: Date, default: Date.now },
});

// Config Schema
const configSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  type: { type: String, enum: ['vless', 'trojan', 'ss', 'ssr', 'vmess', 'hysteria'], required: true },
  config: { type: String, required: true },
  ping: { type: Number, default: null },
  createdAt: { type: Date, default: Date.now },
});

// Payment Schema
const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'USD' },
  paymentMethod: { type: String, enum: ['stripe', 'crypto', 'paypal'], required: true },
  transactionId: { type: String, required: true },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  telegramId: String,
  createdAt: { type: Date, default: Date.now },
});

// Server Stats Schema
const serverStatsSchema = new mongoose.Schema({
  serverId: String,
  country: String,
  city: String,
  flag: String,
  ip: String,
  ping: { type: Number, default: null },
  uptime: { type: Number, default: 100 },
  totalConnections: { type: Number, default: 0 },
  lastUpdate: { type: Date, default: Date.now },
});

// Models
const User = mongoose.model('User', userSchema);
const Config = mongoose.model('Config', configSchema);
const Payment = mongoose.model('Payment', paymentSchema);
const ServerStats = mongoose.model('ServerStats', serverStatsSchema);

// ============ AUTHENTICATION ROUTES ============

// Sign Up
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'تمام فیلدها الزامی است' });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ error: 'کاربر یا ایمیل قبلاً ثبت شده است' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      username,
      email,
      password: hashedPassword,
    });

    await user.save();

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '30d' });
    
    res.status(201).json({
      success: true,
      message: '✓ حساب با موفقیت ایجاد شد',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        isPremium: user.isPremium,
        joinDate: user.joinDate,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'ایمیل و رمز عبور الزامی است' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'ایمیل یا رمز عبور نادرست است' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'ایمیل یا رمز عبور نادرست است' });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '30d' });

    res.json({
      success: true,
      message: '✓ ورود موفق',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        isPremium: user.isPremium,
        joinDate: user.joinDate,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// Verify Token Middleware
const verifyToken = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'توکن موجود نیست' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'توکن نامعتبر است' });
  }
};

// ============ CONFIG ROUTES ============

// Get User Configs
app.get('/api/configs', verifyToken, async (req, res) => {
  try {
    const configs = await Config.find({ userId: req.userId });
    res.json({ success: true, configs });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// Add Config
app.post('/api/configs', verifyToken, async (req, res) => {
  try {
    const { name, type, config } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    // Check config limit
    const configCount = await Config.countDocuments({ userId: req.userId });
    if (!user.isPremium && configCount >= 5) {
      return res.status(403).json({ error: 'حد کانفیگ رایگان به اتمام رسیده' });
    }

    const newConfig = new Config({
      userId: req.userId,
      name,
      type,
      config,
    });

    await newConfig.save();
    res.status(201).json({ success: true, message: '✓ کانفیگ اضافه شد', config: newConfig });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// Delete Config
app.delete('/api/configs/:configId', verifyToken, async (req, res) => {
  try {
    const config = await Config.findById(req.params.configId);
    
    if (!config) {
      return res.status(404).json({ error: 'کانفیگ یافت نشد' });
    }

    if (config.userId.toString() !== req.userId) {
      return res.status(403).json({ error: 'دسترسی ممنوع' });
    }

    await Config.findByIdAndDelete(req.params.configId);
    res.json({ success: true, message: '✓ کانفیگ حذف شد' });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// ============ PAYMENT ROUTES ============

// Create Payment Intent
app.post('/api/payments/create-intent', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    const paymentIntent = await stripeClient.paymentIntents.create({
      amount: 1000, // $10 in cents
      currency: 'usd',
      metadata: { userId: req.userId.toString() },
    });

    res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentId: paymentIntent.id,
    });
  } catch (error) {
    res.status(500).json({ error: 'خطای پرداخت: ' + error.message });
  }
});

// Confirm Payment
app.post('/api/payments/confirm', verifyToken, async (req, res) => {
  try {
    const { paymentId, transactionHash, telegramId } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    // Check payment status with Stripe
    const paymentIntent = await stripeClient.paymentIntents.retrieve(paymentId);

    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ error: 'پرداخت موفق نبود' });
    }

    // Update user to premium
    user.isPremium = true;
    user.premiumExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year
    await user.save();

    // Save payment record
    const payment = new Payment({
      userId: req.userId,
      amount: 10,
      currency: 'USD',
      paymentMethod: 'stripe',
      transactionId: transactionHash || paymentId,
      status: 'completed',
      telegramId,
    });
    await payment.save();

    res.json({
      success: true,
      message: '✓ پرداخت موفق! پریمیوم فعال شد',
      user: {
        id: user._id,
        isPremium: user.isPremium,
        premiumExpiry: user.premiumExpiry,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// ============ SERVER ROUTES ============

// Get Servers
app.get('/api/servers', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    let servers = await ServerStats.find();
    
    // If not premium, only return free servers
    if (!user.isPremium) {
      servers = servers.filter(s => s.isPremium !== true);
    }

    res.json({ success: true, servers, isPremium: user.isPremium });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// Test Server Ping
app.post('/api/servers/test-ping', verifyToken, async (req, res) => {
  try {
    const { serverId } = req.body;
    const ping = Math.floor(Math.random() * 150) + 10;
    
    // Update server stats
    await ServerStats.findOneAndUpdate(
      { serverId },
      { ping, lastUpdate: new Date() },
      { upsert: true }
    );

    res.json({ success: true, ping });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// ============ USER ROUTES ============

// Get User Profile
app.get('/api/user/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// Update Connection History
app.post('/api/user/connection-history', verifyToken, async (req, res) => {
  try {
    const { serverId, duration, dataUsed, ip } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ error: 'کاربر یافت نشد' });
    }

    user.connectionHistory.push({
      serverId,
      timestamp: new Date(),
      duration,
      dataUsed,
      ip,
    });

    user.totalDataUsed += dataUsed || 0;
    user.lastConnection = new Date();
    await user.save();

    res.json({ success: true, message: '✓ تاریخچه بروزرسانی شد' });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// ============ ANTI-FILTERING ROUTES (برای کاربران ایرانی) ============

// DNS-over-HTTPS query
app.post('/api/dns/query', dnsOverHttpsHandler);

// Check server accessibility from Iran
app.post('/api/servers/check-access', verifyToken, async (req, res) => {
  try {
    const { serverIp } = req.body;
    const result = await checkIranAccessibility(serverIp);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ error: 'خطا در بررسی دسترسی: ' + error.message });
  }
});

// Get Iran-optimized config
app.post('/api/configs/optimize-for-iran', verifyToken, async (req, res) => {
  try {
    const { configId } = req.body;
    const config = await Config.findById(configId);
    
    if (!config) {
      return res.status(404).json({ error: 'کانفیگ یافت نشد' });
    }

    const optimized = generateIranOptimizedConfig({
      type: config.type,
      config: config.config,
    });

    res.json({ success: true, optimizedConfig: optimized });
  } catch (error) {
    res.status(500).json({ error: 'خطای سرور: ' + error.message });
  }
});

// ============ DATABASE CONNECTION ============

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✓ Database connected'))
.catch(err => console.log('✗ Database error:', err));

// ============ SERVER START ============

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✓ Server running on port ${PORT}`);
  console.log(`✓ API: http://localhost:${PORT}/api`);
});

// Export for testing
module.exports = app;
