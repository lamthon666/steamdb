import { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';
import Navbar from './components/Navbar';
import GameDetails from './components/GameDetails';
import HistoryChart from './components/HistoryChart';
import TopSales from './components/TopSales';
import UserLibrary from './components/UserLibrary';
import MostPlayed from './components/MostPlayed';
import TrendingGames from './components/TrendingGames';
import UserProfileStats from './components/UserProfileStats';
import UserWishlist from './components/UserWishlist';
import UserWatchlist from './components/UserWatchlist';

// =============================================
// Toast notification mini-system
// =============================================
interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

let toastCounter = 0;

// =============================================
// Landing Page khi chưa đăng nhập
// =============================================
const LandingPage = () => {
  const handleLogin = () => { window.location.href = 'http://localhost:5000/auth/steam'; };
  return (
    <div className="login-hero">
      <div className="login-card">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#00aaff]/10 border border-[#00aaff]/20 flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="#00aaff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17l10 5 10-5" stroke="#00aaff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.6"/>
              <path d="M2 12l10 5 10-5" stroke="#00aaff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.8"/>
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-black text-white tracking-wide">
              Steam<span className="text-[#00aaff]">DB</span> <span className="text-[#3e4451] text-xl font-bold">Lite</span>
            </h1>
          </div>
        </div>

        <p className="text-[#8f98a0] text-base leading-relaxed mb-2">
          Tra cứu thống kê game, theo dõi giá, phân tích thư viện Steam của bạn.
        </p>
        <p className="text-[#3e4451] text-sm mb-6">
          Đăng nhập để mở khóa toàn bộ tính năng cá nhân.
        </p>

        {/* Features list */}
        <div className="grid grid-cols-2 gap-2 mb-6 text-left">
          {[
            { icon: '🎮', text: 'Top games realtime' },
            { icon: '📊', text: 'Phân tích thư viện' },
            { icon: '🔔', text: 'Cảnh báo giảm giá' },
            { icon: '📈', text: 'Biểu đồ lịch sử' },
          ].map(f => (
            <div key={f.text} className="flex items-center gap-2 bg-[#20252e] rounded-lg px-3 py-2 border border-[#2a2e38]">
              <span className="text-base">{f.icon}</span>
              <span className="text-xs text-[#8f98a0] font-medium">{f.text}</span>
            </div>
          ))}
        </div>

        <button className="steam-btn" onClick={handleLogin}>
          <svg width="22" height="22" viewBox="0 0 233 233" fill="white">
            <path d="M116.5 0C52.1 0 0 52.1 0 116.5c0 55.4 38.7 101.8 90.6 113.6l30.5-63.3c-1-.1-2.1-.2-3.2-.2-23.7 0-42.9-19.2-42.9-42.9s19.2-42.9 42.9-42.9 42.9 19.2 42.9 42.9c0 20.4-14.2 37.5-33.4 41.7l-28.8 60c1.6.1 3.2.1 4.9.1 64.4 0 116.5-52.1 116.5-116.5S180.9 0 116.5 0z"/>
          </svg>
          Đăng nhập qua Steam
        </button>

        <p className="text-[#3e4451] text-xs mt-4">
          Bạn sẽ được chuyển đến trang xác thực Steam chính thức
        </p>
      </div>
    </div>
  );
};

// =============================================
// Back Button Component
// =============================================
const BackButton = ({ onClick, label = 'Quay lại' }: { onClick: () => void; label?: string }) => (
  <button className="back-btn" onClick={onClick}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
    {label}
  </button>
);

// =============================================
// Main App
// =============================================
type Tab = 'home' | 'profile' | 'games' | 'wishlist' | 'watchlist' | 'settings';

// Ánh xạ URL path ↔ tab name
const TAB_TO_PATH: Record<Tab, string> = {
  home: '/',
  profile: '/profile',
  games: '/library',
  wishlist: '/wishlist',
  watchlist: '/watchlist',
  settings: '/settings',
};
const PATH_TO_TAB: Record<string, Tab> = Object.fromEntries(
  Object.entries(TAB_TO_PATH).map(([k, v]) => [v, k as Tab])
);

function getInitialTab(): Tab {
  const path = window.location.pathname;
  return PATH_TO_TAB[path] ?? 'home';
}

function App() {
  const [currency, setCurrency] = useState('VN');
  const [topGames, setTopGames] = useState<any[]>([]);
  const [trendingGames, setTrendingGames] = useState<any[]>([]);
  const [saleGames, setSaleGames] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [trendingLoading, setTrendingLoading] = useState(true);
  const [saleLoading, setSaleLoading] = useState(true);

  // Search State
  const [searchResult, setSearchResult] = useState<any>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>(getInitialTab);

  // User Auth State
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userGames, setUserGames] = useState<any[]>([]);
  const [userGamesLoading, setUserGamesLoading] = useState(false);

  // Extra User State
  const [recentlyPlayed, setRecentlyPlayed] = useState<any[]>([]);
  const [steamLevel, setSteamLevel] = useState<string | number>('N/A');
  const [bans, setBans] = useState<any>(null);
  const [friends, setFriends] = useState<any[]>([]);

  // Toast State
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  // ---- Toast helpers ----
  const showToast = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = ++toastCounter;
    setToasts(prev => [...prev, { id, message, type }]);
    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
      toastTimers.current.delete(id);
    }, 3000);
    toastTimers.current.set(id, timer);
  }, []);

  // ---- History-aware navigation ----
  const navigateTo = useCallback((tab: Tab, replace = false) => {
    const path = TAB_TO_PATH[tab] ?? '/';
    if (replace) {
      window.history.replaceState({ tab }, '', path);
    } else {
      window.history.pushState({ tab }, '', path);
    }
    setActiveTab(tab);
  }, []);

  // Listen for browser Back/Forward
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const tab: Tab = (e.state?.tab as Tab) ?? getInitialTab();
      setActiveTab(tab);
      // Khi back về home → clear search result
      if (tab === 'home') {
        setSearchResult(null);
        setHistoryData([]);
        setSearchError('');
      }
    };
    window.addEventListener('popstate', onPopState);
    // Set trạng thái ban đầu vào history để popstate hoạt động
    window.history.replaceState({ tab: activeTab }, '', TAB_TO_PATH[activeTab]);
    return () => window.removeEventListener('popstate', onPopState);
  }, []); // eslint-disable-line

  // ---- Fetch Current User ----
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('login_error')) {
      showToast('Đăng nhập Steam thất bại hoặc bị hủy. Vui lòng thử lại!', 'error');
      window.history.replaceState({}, '', window.location.pathname);
    }

    fetch('http://localhost:5000/api/user', { credentials: 'include' })
      .then(res => res.json())
      .then(data => { if (data.success) setCurrentUser(data.user); })
      .catch(() => {});
  }, [showToast]);

  // ---- Fetch User Games & Extra ----
  useEffect(() => {
    if (!currentUser) return;
    setUserGamesLoading(true);
    Promise.all([
      fetch('http://localhost:5000/api/user/games', { credentials: 'include' }).then(r => r.json()),
      fetch('http://localhost:5000/api/user/extra', { credentials: 'include' }).then(r => r.json()),
    ]).then(([gamesData, extraData]) => {
      if (gamesData.success) setUserGames(gamesData.data);
      if (extraData.success && extraData.data) {
        setRecentlyPlayed(extraData.data.recentlyPlayed);
        setSteamLevel(extraData.data.steamLevel);
        setBans(extraData.data.bans);
        setFriends(extraData.data.friends);
      }
    }).catch(() => {}).finally(() => setUserGamesLoading(false));
  }, [currentUser]);

  // ---- Fetch Top Games ----
  useEffect(() => {
    fetch('http://localhost:5000/api/top-games')
      .then(r => r.json())
      .then(data => { if (data.success) setTopGames(data.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ---- Fetch Trending & Sales ----
  useEffect(() => {
    setTrendingLoading(true);
    setSaleLoading(true);
    Promise.all([
      fetch(`http://localhost:5000/api/trending?cc=${currency}`).then(r => r.json()),
      fetch(`http://localhost:5000/api/sales?cc=${currency}`).then(r => r.json()),
    ]).then(([tData, sData]) => {
      if (tData.success) setTrendingGames(tData.data);
      if (sData.success) setSaleGames(sData.data);
    }).catch(() => {}).finally(() => {
      setTrendingLoading(false);
      setSaleLoading(false);
    });
  }, [currency]);

  const handleCurrencyChange = (newCurrency: string) => {
    setCurrency(newCurrency);
    if (searchResult) handleSearch(searchResult.appId, newCurrency);
  };

  const handleSearch = async (query: string, curr = currency) => {
    if (!query.trim()) return;
    setSearchLoading(true);
    setSearchError('');

    try {
      const res = await fetch(`http://localhost:5000/api/game/${encodeURIComponent(query.trim())}?cc=${curr}`);
      const data = await res.json();

      if (data.success) {
        setSearchResult(data.data);
        // Push vào history khi xem game detail (chỉ nếu đang ở home)
        if (activeTab !== 'home') {
          navigateTo('home');
        } else {
          window.history.pushState({ tab: 'home', game: query }, '', '/');
        }

        const histRes = await fetch(`http://localhost:5000/api/history/${data.data.appId}`);
        const histData = await histRes.json();

        if (histData.success && histData.data) {
          let lastValidPrice: number | null = null;
          const formatted = histData.data.map((item: any) => {
            const dateObj = new Date(item.timestamp);
            let priceNum = lastValidPrice;
            if (item.price === 'Free') priceNum = 0;
            else if (item.price && item.price !== 'N/A') {
              priceNum = parseInt(String(item.price).replace(/[^\d]/g, ''));
            }
            if (priceNum !== null) lastValidPrice = priceNum;
            return {
              ...item,
              timeLabel: dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              dateLabel: dateObj.toLocaleDateString(),
              priceNumber: priceNum
            };
          });
          setHistoryData(formatted);
        }
      } else {
        setSearchResult(null);
        setHistoryData([]);
        setSearchError(data.message || 'Không tìm thấy game.');
        showToast(data.message || 'Không tìm thấy game.', 'error');
      }
    } catch {
      const msg = 'Lỗi kết nối tới Server.';
      setSearchError(msg);
      showToast(msg, 'error');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleBackFromGame = () => {
    setSearchResult(null);
    setHistoryData([]);
    setSearchError('');
    // Nếu có history entry trước đó trong SPA → go back, ngược lại dùng replaceState
    window.history.back();
  };

  const handleTabNavigate = (tab: string) => {
    const t = tab as Tab;
    navigateTo(t);
    setSearchResult(null);
    setSearchError('');
  };

  return (
    <div className="min-h-screen p-8 bg-[#161920] text-[#e2e8f0] font-sans">
      <div className="max-w-[1400px] mx-auto">

        <Navbar
          currentUser={currentUser}
          currency={currency}
          onCurrencyChange={handleCurrencyChange}
          onSearch={handleSearch}
          searchLoading={searchLoading}
          steamLevel={steamLevel}
          bans={bans}
          onNavigate={handleTabNavigate}
        />

        {/* ── HOME TAB ── */}
        {activeTab === 'home' && (
          <div className="tab-content">
            {searchError && !searchResult && (
              <div className="bg-[#1b1e25] border border-red-500/30 p-4 rounded-xl mb-6 flex items-center gap-3 text-[#ff5555]">
                <span className="text-xl">⚠️</span>
                <span>{searchError}</span>
              </div>
            )}

            {searchResult ? (
              <>
                <BackButton onClick={handleBackFromGame} label="Quay lại trang chủ" />
                <GameDetails searchResult={searchResult} setSearchResult={setSearchResult} currentUser={currentUser} />
                <HistoryChart historyData={historyData} />
              </>
            ) : (
              <>
                {!currentUser && <LandingPage />}
                <TopSales saleLoading={saleLoading} saleGames={saleGames} onGameClick={handleSearch} />
                <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-8 mb-8">
                  <MostPlayed topGames={topGames} loading={loading} onGameClick={handleSearch} />
                  <TrendingGames trendingGames={trendingGames} trendingLoading={trendingLoading} onGameClick={handleSearch} />
                </div>
              </>
            )}
          </div>
        )}

        {/* ── PROFILE TAB ── */}
        {activeTab === 'profile' && currentUser && (
          <div className="tab-content">
            <UserProfileStats
              currentUser={currentUser}
              recentlyPlayed={recentlyPlayed}
              steamLevel={steamLevel}
              bans={bans}
              friends={friends}
              onGameClick={handleSearch}
            />
          </div>
        )}

        {/* ── LIBRARY TAB ── */}
        {activeTab === 'games' && currentUser && (
          <div className="tab-content">
            <UserLibrary
              currentUser={currentUser}
              userGames={userGames}
              userGamesLoading={userGamesLoading}
              onGameClick={handleSearch}
            />
          </div>
        )}

        {/* ── WISHLIST TAB ── */}
        {activeTab === 'wishlist' && currentUser && (
          <div className="tab-content">
            <UserWishlist onGameClick={handleSearch} />
          </div>
        )}

        {/* ── WATCHLIST TAB ── */}
        {activeTab === 'watchlist' && currentUser && (
          <div className="tab-content">
            <UserWatchlist onGameClick={handleSearch} />
          </div>
        )}

        {/* ── SETTINGS TAB ── */}
        {activeTab === 'settings' && currentUser && (
          <div className="tab-content">
            <SettingsPage currentUser={currentUser} />
          </div>
        )}

        {/* ── Chưa đăng nhập mà cố vào tab cần auth ── */}
        {!currentUser && activeTab !== 'home' && (
          <div className="tab-content">
            <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-12 text-center">
              <div className="text-5xl mb-4">🔒</div>
              <h2 className="text-xl font-bold text-white mb-2">Yêu cầu đăng nhập</h2>
              <p className="text-[#8f98a0] mb-6">Bạn cần đăng nhập bằng Steam để xem trang này.</p>
              <button
                onClick={() => { window.location.href = 'http://localhost:5000/auth/steam'; }}
                className="steam-btn"
                style={{ maxWidth: 300, margin: '0 auto' }}
              >
                Đăng nhập qua Steam
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Toast Notifications ── */}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            <span>{t.type === 'success' ? '✅' : t.type === 'error' ? '❌' : 'ℹ️'}</span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// =============================================
// Settings Page (nâng cấp từ placeholder)
// =============================================
const SettingsPage = ({ currentUser }: { currentUser: any }) => (
  <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden">
    <div className="p-5 bg-[#1f232b] border-b border-[#20242b]">
      <h2 className="text-xl font-bold text-white uppercase tracking-widest">Settings</h2>
    </div>
    <div className="p-6 space-y-4">
      {/* Account Info */}
      <div className="bg-[#20252e] rounded-xl border border-[#2a2e38] p-5 flex items-center gap-4">
        <img src={currentUser.avatar} alt="avatar" className="w-14 h-14 rounded-xl border-2 border-[#00aaff]/30" />
        <div>
          <p className="text-white font-bold text-lg">{currentUser.personaname}</p>
          <p className="text-[#8f98a0] text-sm">Steam ID: {currentUser.steamid}</p>
          <a href={currentUser.profileurl} target="_blank" rel="noreferrer" className="text-[#00aaff] text-xs hover:underline">
            Xem trang Steam →
          </a>
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-[#20252e] rounded-xl border border-[#2a2e38] p-4">
          <p className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-1">Quốc gia</p>
          <p className="text-white font-bold">{currentUser.loccountrycode || 'N/A'}</p>
        </div>
        <div className="bg-[#20252e] rounded-xl border border-[#2a2e38] p-4">
          <p className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-1">Ngày tham gia</p>
          <p className="text-white font-bold">{currentUser.createdAt ? new Date(currentUser.createdAt).toLocaleDateString('vi-VN') : 'N/A'}</p>
        </div>
      </div>

      {/* Logout */}
      <div className="pt-2">
        <button
          onClick={() => { window.location.href = 'http://localhost:5000/auth/logout'; }}
          className="px-6 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-bold rounded-lg text-sm transition-colors uppercase tracking-wider"
        >
          Đăng xuất
        </button>
      </div>
    </div>
  </div>
);

export default App;
