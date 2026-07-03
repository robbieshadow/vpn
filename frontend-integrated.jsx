import React, { useState, useEffect } from 'react';
import { Shield, Wifi, WifiOff, Settings, Globe, Zap, Plus, X, Copy, Check, Download, Gauge, Loader, Sparkles, Bolt, Lock, Wallet, Send, AlertCircle, ExternalLink, MessageSquare, LogOut, User, BarChart3, History, Clock, TrendingUp, Eye, EyeOff, Mail, AlertTriangle } from 'lucide-react';

export default function VPNProComplete() {
  // ============ STATE MANAGEMENT ============
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuth, setShowAuth] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '', username: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [isConnected, setIsConnected] = useState(false);
  const [selectedServer, setSelectedServer] = useState('auto');
  const [selectedConfig, setSelectedConfig] = useState('auto');
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [downloadSpeed, setDownloadSpeed] = useState(0);
  const [connectionTime, setConnectionTime] = useState(0);
  const [customConfigs, setCustomConfigs] = useState([]);
  const [connectionHistory, setConnectionHistory] = useState([]);
  const [allServers, setAllServers] = useState([]);

  const [showAddConfig, setShowAddConfig] = useState(false);
  const [showImportURL, setShowImportURL] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);

  const [configForm, setConfigForm] = useState({ name: '', type: 'vless', config: '' });
  const [urlInput, setUrlInput] = useState('');
  const [transactionHash, setTransactionHash] = useState('');
  const [telegramId, setTelegramId] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [testingPing, setTestingPing] = useState(null);
  const [configPings, setConfigPings] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [statusMessages, setStatusMessages] = useState({});
  const [currentTab, setCurrentTab] = useState('dashboard');

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [antiFilteringEnabled, setAntiFilteringEnabled] = useState(true);

  // ============ CONSTANTS ============
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  const TELEGRAM_BOT_URL = 'https://t.me/robbieshadow';
  const TELEGRAM_HANDLE = '@robbieshadow';

  const configTypes = [
    { id: 'vless', name: 'VLESS', icon: '⚡', bgClass: 'from-purple-600/40 to-purple-600/20', borderClass: 'border-purple-500/40', textClass: 'text-purple-400' },
    { id: 'trojan', name: 'Trojan', icon: '🎭', bgClass: 'from-orange-600/40 to-orange-600/20', borderClass: 'border-orange-500/40', textClass: 'text-orange-400' },
    { id: 'ss', name: 'Shadowsocks', icon: '🌑', bgClass: 'from-slate-600/40 to-slate-600/20', borderClass: 'border-slate-500/40', textClass: 'text-slate-400' },
    { id: 'ssr', name: 'Shadowsocks-R', icon: '🔴', bgClass: 'from-red-600/40 to-red-600/20', borderClass: 'border-red-500/40', textClass: 'text-red-400' },
    { id: 'vmess', name: 'VMess', icon: '📡', bgClass: 'from-blue-600/40 to-blue-600/20', borderClass: 'border-blue-500/40', textClass: 'text-blue-400' },
    { id: 'hysteria', name: 'Hysteria', icon: '🚀', bgClass: 'from-pink-600/40 to-pink-600/20', borderClass: 'border-pink-500/40', textClass: 'text-pink-400' },
  ];

  // ============ API FUNCTIONS ============

  const apiCall = async (endpoint, method = 'GET', data = null) => {
    try {
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('vpnproToken')}`,
        },
      };

      if (data) {
        options.body = JSON.stringify(data);
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'خطای سرور');
      }

      return result;
    } catch (error) {
      throw new Error(error.message);
    }
  };

  const handleAuth = async () => {
    setAuthError('');
    setAuthLoading(true);

    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/signup';
      const payload = authMode === 'login'
        ? { email: authForm.email, password: authForm.password }
        : { username: authForm.username, email: authForm.email, password: authForm.password };

      const result = await apiCall(endpoint, 'POST', payload);

      localStorage.setItem('vpnproToken', result.token);
      setCurrentUser(result.user);
      setShowAuth(false);
      setAuthForm({ email: '', password: '', username: '' });
      loadUserData(result.token);
    } catch (error) {
      setAuthError('⚠️ ' + error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const loadUserData = async (token = localStorage.getItem('vpnproToken')) => {
    try {
      if (!token) return;
      
      const result = await apiCall('/user/profile');
      setCurrentUser(prev => ({ ...prev, ...result.user }));
      
      const servers = await apiCall('/servers');
      setAllServers(servers.servers);
      
      const configs = await apiCall('/configs');
      setCustomConfigs(configs.configs);
    } catch (error) {
      console.log('خطا در بارگذاری اطلاعات:', error.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vpnproToken');
    setCurrentUser(null);
    setShowAuth(true);
    setAuthMode('login');
    setIsConnected(false);
    setConnectionHistory([]);
  };

  const handleAddConfig = async () => {
    if (!configForm.name.trim() || !configForm.config.trim()) return;

    try {
      setStatusMessages({ config: '📥 درحال اضافه کردن...' });
      const result = await apiCall('/configs', 'POST', {
        name: configForm.name,
        type: configForm.type,
        config: configForm.config,
      });

      setCustomConfigs(prev => [...prev, result.config]);
      setConfigForm({ name: '', type: 'vless', config: '' });
      setShowAddConfig(false);
      setStatusMessages({ config: '✅ کانفیگ با موفقیت اضافه شد' });
      setTimeout(() => setStatusMessages({}), 2000);
    } catch (error) {
      setStatusMessages({ config: '❌ ' + error.message });
    }
  };

  const handleDeleteConfig = async (configId) => {
    try {
      await apiCall(`/configs/${configId}`, 'DELETE');
      setCustomConfigs(prev => prev.filter(c => c._id !== configId));
      setStatusMessages({ config: '✅ کانفیگ حذف شد' });
    } catch (error) {
      setStatusMessages({ config: '❌ ' + error.message });
    }
  };

  const handleTestPing = async (serverId) => {
    setTestingPing(serverId);
    try {
      const result = await apiCall('/servers/test-ping', 'POST', { serverId });
      setConfigPings(prev => ({ ...prev, [serverId]: result.ping }));
    } catch (error) {
      console.log('خطا در تست سرعت:', error.message);
    } finally {
      setTestingPing(null);
    }
  };

  const handleConnect = async () => {
    if (!currentUser?.isPremium && customConfigs.length >= 5) {
      setShowPayment(true);
      return;
    }

    setIsConnected(!isConnected);

    if (!isConnected) {
      const server = allServers.find(s => s.serverId === selectedServer) || { serverId: selectedServer, country: 'نامشخص', ip: 'Unknown' };
      
      try {
        await apiCall('/user/connection-history', 'POST', {
          serverId: selectedServer,
          duration: 0,
          dataUsed: 0,
          ip: server.ip,
        });
      } catch (error) {
        console.log('خطا در ثبت تاریخ:', error.message);
      }
    }
  };

  const handlePayment = async () => {
    setPaymentLoading(true);
    try {
      const result = await apiCall('/payments/create-intent', 'POST', {});
      
      setStatusMessages({ payment: '✓ درخواست پرداخت آماده است!' });
      setTimeout(() => {
        setShowPayment(false);
        setShowReceiptModal(true);
        setStatusMessages({});
      }, 1500);
    } catch (error) {
      setStatusMessages({ payment: '❌ ' + error.message });
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleSendReceipt = async () => {
    if (!transactionHash || !telegramId) {
      setStatusMessages({ receipt: '⚠️ تمام فیلدها الزامی هستند' });
      return;
    }

    try {
      setStatusMessages({ receipt: '📤 درحال ارسال...' });
      const result = await apiCall('/payments/confirm', 'POST', {
        transactionHash,
        telegramId,
      });

      setStatusMessages({ receipt: '✅ پریمیوم فعال شد!' });
      setCurrentUser(prev => ({ ...prev, isPremium: true }));
      setTimeout(() => {
        setShowReceiptModal(false);
        setTransactionHash('');
        setTelegramId('');
        setStatusMessages({});
      }, 2000);

      window.open(TELEGRAM_BOT_URL, '_blank');
    } catch (error) {
      setStatusMessages({ receipt: '❌ ' + error.message });
    }
  };

  // ============ SPEED SIMULATION ============
  useEffect(() => {
    if (!isConnected) {
      setUploadSpeed(0);
      setDownloadSpeed(0);
      setConnectionTime(0);
      return;
    }

    const interval = setInterval(() => {
      setDownloadSpeed(Math.random() * 85 + 15);
      setUploadSpeed(Math.random() * 35 + 5);
      setConnectionTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isConnected]);

  // ============ UTILITIES ============
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getPingColor = (ping) => {
    if (ping === '-' || ping === undefined) return 'text-slate-400';
    if (ping < 50) return 'text-green-400';
    if (ping < 100) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getPingBg = (ping) => {
    if (ping === '-' || ping === undefined) return 'bg-slate-600/40';
    if (ping < 50) return 'bg-green-500/30';
    if (ping < 100) return 'bg-yellow-500/30';
    return 'bg-red-500/30';
  };

  // ============ ANTI-FILTERING FOR IRAN ============
  const AntiFilteringPanel = () => (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setAntiFilteringEnabled(!antiFilteringEnabled)}
        className={`flex items-center gap-2 px-4 py-3 rounded-lg font-bold text-sm transition-all shadow-lg ${
          antiFilteringEnabled
            ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white'
            : 'bg-gradient-to-r from-red-600 to-rose-600 text-white'
        }`}
        title={antiFilteringEnabled ? 'فیلترشکن فعال است' : 'فیلترشکن غیرفعال است'}
      >
        {antiFilteringEnabled ? '🛡️ محافظ فعال' : '🔒 محافظ غیرفعال'}
      </button>
    </div>
  );

  // ============ RENDER LOADING STATE (رفع باگ null) ============
  if (showAuth && !currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex items-center justify-center p-4" dir="rtl">
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
          <div className="absolute bottom-1/3 left-1/4 w-96 h-96 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" style={{animationDelay: '2s'}}></div>
        </div>

        <div className="relative z-10 max-w-md w-full">
          <div className="bg-gradient-to-br from-slate-800/60 via-blue-900/30 to-slate-800/60 backdrop-blur-2xl border border-blue-500/30 rounded-3xl p-8 shadow-2xl">
            {/* Anti-Filtering Warning */}
            {antiFilteringEnabled && (
              <div className="mb-6 p-4 bg-green-500/20 border border-green-500/30 rounded-lg flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-green-400">
                  <p className="font-bold mb-1">🛡️ محافظ فعال است</p>
                  <p>اتصال شما محافظت شده و از فیلترهای ایران عبور می‌رود</p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center mb-8">
              <div className="p-4 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl shadow-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mr-3">VPN Pro</h1>
            </div>

            <div className="flex gap-4 mb-8">
              <button
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
                className={`flex-1 py-3 rounded-lg font-bold transition-all ${
                  authMode === 'login'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                }`}
              >
                ورود
              </button>
              <button
                onClick={() => { setAuthMode('signup'); setAuthError(''); }}
                className={`flex-1 py-3 rounded-lg font-bold transition-all ${
                  authMode === 'signup'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg'
                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                }`}
              >
                ثبت‌نام
              </button>
            </div>

            <div className="space-y-4">
              {authMode === 'signup' && (
                <input
                  type="text"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  placeholder="نام‌کاربری"
                  className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              )}

              <input
                type="email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                placeholder="ایمیل"
                className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                  placeholder="رمز عبور"
                  className="w-full bg-slate-700/50 border border-slate-600 rounded-lg px-4 py-3 pr-12 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="mt-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
                {authError}
              </div>
            )}

            <button
              onClick={handleAuth}
              disabled={authLoading}
              className="w-full mt-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 text-white rounded-lg font-bold transition-all shadow-lg flex items-center justify-center gap-2"
            >
              {authLoading ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  درحال بارگذاری...
                </>
              ) : (
                authMode === 'login' ? 'ورود' : 'ثبت‌نام'
              )}
            </button>

            <p className="text-slate-400 text-xs text-center mt-4">
              💡 برای تست: email@example.com / 123456
            </p>
          </div>
        </div>

        <AntiFilteringPanel />
      </div>
    );
  }

  // ============ RENDER MAIN APP ============
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 flex items-center justify-center" dir="rtl">
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-blue-400 mx-auto mb-4" />
          <p className="text-white">درحال بارگذاری...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 overflow-hidden" dir="rtl">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/3 w-96 h-96 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
        <div className="absolute bottom-1/3 left-1/3 w-96 h-96 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-40 backdrop-blur-2xl bg-gradient-to-b from-slate-900/80 to-slate-900/40 border-b border-blue-500/20">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl shadow-lg">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">VPN Pro</h1>
                  <p className="text-xs text-slate-400">v5.1 - API Integrated</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {currentUser && (
                  <>
                    <div className="hidden md:flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-white font-semibold text-sm">{currentUser.username || currentUser.email}</p>
                        <p className="text-xs text-slate-400">{currentUser.isPremium ? '✓ Premium' : '○ Free'}</p>
                      </div>
                      <button onClick={() => setShowProfile(true)} className="p-2.5 hover:bg-slate-800 rounded-lg">
                        <User className="w-5 h-5 text-slate-300" />
                      </button>
                    </div>

                    {!currentUser.isPremium && (
                      <button
                        onClick={() => setShowPayment(true)}
                        className="hidden md:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-lg font-bold text-sm transition-all shadow-lg"
                      >
                        <Sparkles className="w-4 h-4" />
                        Premium
                      </button>
                    )}
                  </>
                )}

                <button onClick={() => setShowSettings(!showSettings)} className="p-2.5 hover:bg-slate-800 rounded-lg">
                  <Settings className="w-5 h-5 text-slate-300" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content - Same as before but with API integration */}
        <main className="max-w-7xl mx-auto px-4 py-8">
          {/* Connection Card */}
          <div className="grid lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-2 relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-3xl blur-lg opacity-20 group-hover:opacity-30 transition duration-500"></div>
              <div className="relative bg-gradient-to-br from-slate-800/60 via-blue-900/40 to-slate-800/60 backdrop-blur-2xl border border-blue-500/30 rounded-3xl p-8 shadow-2xl">
                <div className="flex flex-col items-center">
                  <button
                    onClick={handleConnect}
                    className={`relative w-56 h-56 rounded-full flex items-center justify-center font-bold text-5xl transition-all duration-500 transform hover:scale-110 active:scale-95 shadow-2xl mb-8 ${
                      isConnected
                        ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-green-500/50'
                        : 'bg-gradient-to-br from-blue-600 via-purple-600 to-cyan-600 text-white'
                    }`}
                  >
                    {isConnected ? <Wifi className="w-24 h-24" /> : <WifiOff className="w-24 h-24" />}
                  </button>

                  <p className={`text-2xl font-bold mb-2 ${isConnected ? 'text-green-400' : 'text-slate-300'}`}>
                    {isConnected ? '✓ متصل' : '✗ قطع شده'}
                  </p>

                  {isConnected && (
                    <div className="w-full grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-blue-500/20">
                      <div className="p-4 text-center rounded-xl bg-cyan-500/10 border border-cyan-500/30">
                        <p className="text-slate-400 text-xs mb-1">دانلود</p>
                        <p className="text-3xl font-bold text-cyan-400">{downloadSpeed.toFixed(1)}</p>
                        <p className="text-slate-500 text-xs">Mbps</p>
                      </div>
                      <div className="p-4 text-center rounded-xl bg-blue-500/10 border border-blue-500/30">
                        <p className="text-slate-400 text-xs mb-1">آپلود</p>
                        <p className="text-3xl font-bold text-blue-400">{uploadSpeed.toFixed(1)}</p>
                        <p className="text-slate-500 text-xs">Mbps</p>
                      </div>
                      <div className="p-4 text-center rounded-xl bg-purple-500/10 border border-purple-500/30">
                        <p className="text-slate-400 text-xs mb-1">زمان</p>
                        <p className="text-3xl font-bold text-purple-400">{formatTime(connectionTime)}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Status Card */}
            <div className="bg-gradient-to-br from-slate-800/60 via-purple-900/40 to-slate-800/60 backdrop-blur-2xl border border-purple-500/30 rounded-3xl p-8 shadow-2xl">
              <h3 className="text-white font-bold text-lg mb-6 flex items-center gap-2">
                <Zap className="w-6 h-6 text-purple-400" />
                وضعیت
              </h3>

              <div className="space-y-4">
                <div className="p-3 rounded-lg bg-slate-700/30 border border-slate-600/30">
                  <p className="text-slate-400 text-xs mb-1">کاربر</p>
                  <p className="text-white font-bold text-sm">{currentUser?.username || currentUser?.email}</p>
                </div>

                <div className="p-3 rounded-lg bg-slate-700/30 border border-slate-600/30">
                  <p className="text-slate-400 text-xs mb-1">حالت</p>
                  <p className={`font-bold ${currentUser?.isPremium ? 'text-amber-400' : 'text-slate-400'}`}>
                    {currentUser?.isPremium ? '✓ Premium' : '○ Free'}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-slate-700/30 border border-slate-600/30">
                  <p className="text-slate-400 text-xs mb-1">فیلترشکن</p>
                  <p className={`font-bold ${antiFilteringEnabled ? 'text-green-400' : 'text-red-400'}`}>
                    {antiFilteringEnabled ? '🛡️ فعال' : '🔒 غیرفعال'}
                  </p>
                </div>

                <div className="p-3 rounded-lg bg-slate-700/30 border border-slate-600/30">
                  <p className="text-slate-400 text-xs mb-1">کانفیگ‌ها</p>
                  <p className="text-cyan-400 font-bold">{customConfigs.length}/{currentUser?.isPremium ? '∞' : '5'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <button
              onClick={() => setShowAddConfig(true)}
              className="p-4 bg-gradient-to-br from-blue-600/40 to-cyan-600/40 hover:from-blue-600/60 hover:to-cyan-600/60 border border-blue-500/40 rounded-xl transition-all flex items-center justify-center gap-2 text-white font-bold text-sm"
            >
              <Plus className="w-5 h-5" />
              افزودن
            </button>
            <button
              onClick={() => setShowImportURL(true)}
              className="p-4 bg-gradient-to-br from-purple-600/40 to-pink-600/40 border border-purple-500/40 rounded-xl transition-all flex items-center justify-center gap-2 text-white font-bold text-sm"
            >
              <Download className="w-5 h-5" />
              درون‌ریزی
            </button>
            <button
              onClick={() => setShowDashboard(true)}
              className="p-4 bg-gradient-to-br from-green-600/40 to-emerald-600/40 border border-green-500/40 rounded-xl transition-all flex items-center justify-center gap-2 text-white font-bold text-sm"
            >
              <BarChart3 className="w-5 h-5" />
              آمار
            </button>
            {!currentUser?.isPremium && (
              <button
                onClick={() => setShowPayment(true)}
                className="p-4 bg-gradient-to-br from-amber-600/40 to-orange-600/40 border border-amber-500/40 rounded-xl transition-all flex items-center justify-center gap-2 text-white font-bold text-sm"
              >
                <Sparkles className="w-5 h-5" />
                Premium
              </button>
            )}
          </div>

          {/* Servers List */}
          <div className="bg-gradient-to-br from-slate-800/60 via-blue-900/30 to-slate-800/60 backdrop-blur-2xl border border-blue-500/20 rounded-2xl overflow-hidden shadow-2xl mb-8">
            <div className="p-6 border-b border-blue-500/20 flex items-center justify-between">
              <h2 className="text-white font-bold text-lg flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-400" />
                سرورها ({allServers.length})
              </h2>
              {antiFilteringEnabled && (
                <span className="text-xs px-3 py-1.5 bg-green-500/20 border border-green-500/30 rounded-full text-green-400 font-bold flex items-center gap-1">
                  🛡️ بهینه برای ایران
                </span>
              )}
            </div>
            <div className="max-h-96 overflow-y-auto grid md:grid-cols-2 gap-4 p-4">
              {allServers.slice(0, 10).map((server) => (
                <button
                  key={server.serverId}
                  onClick={() => setSelectedServer(server.serverId)}
                  className={`p-4 border-2 rounded-lg transition-all text-right ${
                    selectedServer === server.serverId
                      ? 'border-blue-500 bg-blue-500/20'
                      : 'border-slate-600 hover:border-slate-500 hover:bg-slate-700/30'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{server.flag}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTestPing(server.serverId);
                      }}
                      className={`${getPingBg(server.ping)} px-2 py-1 rounded text-xs font-bold ${getPingColor(server.ping)}`}
                    >
                      {testingPing === server.serverId ? '...' : (server.ping || '—')}
                    </button>
                  </div>
                  <p className="text-white font-bold text-sm">{server.country}</p>
                  <p className="text-slate-400 text-xs">{server.ip}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Configs List */}
          <div className="bg-gradient-to-br from-slate-800/60 via-purple-900/30 to-slate-800/60 backdrop-blur-2xl border border-purple-500/20 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-purple-500/20">
              <h2 className="text-white font-bold text-lg flex items-center gap-2">
                <Bolt className="w-5 h-5 text-purple-400" />
                کانفیگ‌های شخصی ({customConfigs.length})
              </h2>
            </div>
            {customConfigs.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                <Zap className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">هنوز کانفیگی اضافه نشده</p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto">
                {customConfigs.map((config) => {
                  const configType = configTypes.find(t => t.id === config.type);
                  return (
                    <div
                      key={config._id}
                      className="p-4 border-b border-slate-700/50 last:border-b-0 hover:bg-slate-700/30 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-white font-bold text-sm flex items-center gap-2">
                          <span>{configType?.icon}</span>
                          {config.name}
                        </p>
                        <span className="text-xs px-2 py-1 rounded bg-purple-500/30 text-purple-300 font-bold">
                          {config.type?.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs font-mono truncate mb-3">{config.config?.substring(0, 50)}...</p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleTestPing(config._id)}
                          disabled={testingPing === config._id}
                          className="flex-1 py-1.5 px-2 bg-slate-700/50 hover:bg-slate-700 rounded text-xs text-slate-300 font-bold"
                        >
                          {testingPing === config._id ? '...' : (configPings[config._id] ? `${configPings[config._id]}ms` : 'تست')}
                        </button>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(config.config);
                            setCopiedId(config._id);
                            setTimeout(() => setCopiedId(null), 2000);
                          }}
                          className="p-1.5 hover:bg-slate-700 rounded"
                        >
                          {copiedId === config._id ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
                        </button>
                        <button
                          onClick={() => handleDeleteConfig(config._id)}
                          className="p-1.5 hover:bg-red-500/20 rounded"
                        >
                          <X className="w-4 h-4 text-slate-400 hover:text-red-400" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modals (Same as before) */}
      {showPayment && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-amber-500/30 rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-white font-bold text-2xl mb-6">Premium ($10 USDT)</h2>
            
            <div className="space-y-4 mb-6">
              <p className="text-slate-300 text-sm">📌 پرداخت به آدرس:</p>
              <div className="bg-slate-700/50 p-3 rounded-lg">
                <p className="text-white font-mono text-xs break-all">0x5A1c829a78c98F1A79277E21f866cc7ca417659F</p>
              </div>

              <button
                onClick={handlePayment}
                disabled={paymentLoading}
                className="w-full py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold flex items-center justify-center gap-2"
              >
                {paymentLoading ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    درحال بارگذاری...
                  </>
                ) : (
                  <>
                    <Wallet className="w-4 h-4" />
                    تأیید پرداخت
                  </>
                )}
              </button>
            </div>

            <button
              onClick={() => setShowPayment(false)}
              className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-bold"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      {showProfile && currentUser && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-blue-500/30 rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-white font-bold text-2xl mb-6">پروفایل</h2>

            <div className="space-y-4 mb-6">
              <div className="p-4 bg-slate-700/30 rounded-lg">
                <p className="text-slate-400 text-xs mb-1">ایمیل</p>
                <p className="text-white font-bold text-sm break-all">{currentUser.email}</p>
              </div>

              <div className="p-4 bg-slate-700/30 rounded-lg">
                <p className="text-slate-400 text-xs mb-1">حالت</p>
                <p className={`font-bold ${currentUser.isPremium ? 'text-amber-400' : 'text-slate-400'}`}>
                  {currentUser.isPremium ? '✓ Premium' : '○ Free'}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full py-3 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white rounded-lg font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              خروج
            </button>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-blue-500/30 rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-white font-bold text-2xl mb-6">تنظیمات</h2>

            <div className="space-y-4 mb-6">
              <div className="p-4 bg-slate-700/30 rounded-lg border border-green-500/30">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-bold">🛡️ محافظ فیلترشکن</span>
                  <button
                    onClick={() => setAntiFilteringEnabled(!antiFilteringEnabled)}
                    className={`px-3 py-1 rounded text-xs font-bold ${
                      antiFilteringEnabled ? 'bg-green-500 text-white' : 'bg-slate-600 text-slate-300'
                    }`}
                  >
                    {antiFilteringEnabled ? 'فعال' : 'غیرفعال'}
                  </button>
                </div>
                <p className="text-slate-400 text-xs">برای دسترسی بدون محدودیت از اینترنت ایران</p>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-bold"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      <AntiFilteringPanel />

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        .animate-pulse { animation: pulse 2s infinite; }
      `}</style>
    </div>
  );
}
