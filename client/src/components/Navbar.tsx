import React, { useState, useRef, useEffect } from 'react';
import PriceAlerts from './PriceAlerts';

interface NavbarProps {
  currentUser: any;
  currency: string;
  onCurrencyChange: (newCurrency: string) => void;
  onSearch: (query: string, currency?: string) => void;
  searchLoading: boolean;
  steamLevel: string | number;
  bans: any;
  onNavigate: (tab: string) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentUser, currency, onCurrencyChange, onSearch, searchLoading, onNavigate }) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [searchId, setSearchId] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceRef = useRef<any>(null);
  const wrapperRef = useRef<HTMLFormElement>(null);

  const handleLogin = () => {
    window.location.href = 'http://localhost:5000/auth/steam';
  };
  const handleLogout = () => {
    window.location.href = 'http://localhost:5000/auth/logout';
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchId(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length >= 2) {
      debounceRef.current = setTimeout(async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/search/suggest?q=${encodeURIComponent(value)}&cc=${currency}`);
          const data = await res.json();
          if (data.success) {
            setSuggestions(data.data);
            setShowSuggestions(true);
          }
        } catch (error) {
          console.error("Lỗi khi gọi API gợi ý:", error);
        }
      }, 300);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const highlightText = (text: string, highlight: string) => {
    if (!highlight.trim()) return <span>{text}</span>;
    const regex = new RegExp(`(${highlight})`, 'gi');
    const parts = text.split(regex);
    return (
      <span>
        {parts.map((part, i) => 
          regex.test(part) ? (
            <span key={i} className="text-[#00aaff] font-bold">{part}</span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  const onSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchId, currency);
    setShowSuggestions(false);
  };

  return (
    <div className="flex flex-col md:flex-row justify-between items-center mb-8 bg-[#1b1e25] p-5 rounded-lg shadow-lg border border-[#20242b]">
      <h1 className="text-3xl font-bold text-white mb-4 md:mb-0 tracking-wide cursor-pointer flex-shrink-0" onClick={() => onNavigate('home')}>
        SteamDB <span className="text-[#00aaff]">Lite</span>
      </h1>
      
      <div className="flex gap-4 items-center w-full md:w-auto">
        
        {/* User Profile / Login */}
        {currentUser ? (
          <div className="flex items-center gap-3">
            {/* Price Alerts Bell */}
            <PriceAlerts onGameClick={(appId) => { onSearch(appId); }} />
            
            {/* USER DROPDOWN */}
            <div
              className="relative h-[60px] flex items-center"
              onMouseEnter={() => setIsUserMenuOpen(true)}
              onMouseLeave={() => setIsUserMenuOpen(false)}
            >
              <div className="w-11 h-11 rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-purple-500 transition-all border-2 border-white/5 relative z-[110]">
                <img src={currentUser?.avatar} alt="Avatar" className="w-full h-full object-cover" />
              </div>

              <div className={`absolute top-[60px] right-0 w-[240px] bg-[#1b1e25] rounded-xl border border-[#20242b] shadow-2xl transition-all duration-200 origin-top-right overflow-hidden z-[120]
                ${isUserMenuOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-4 pointer-events-none'}`}>

                <div className="flex flex-col py-2">
                  <button onClick={() => { onNavigate('profile'); setIsUserMenuOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a2e38] transition-colors text-[#00aaff] font-semibold text-[15px] text-left w-full group">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    Your Profile
                  </button>
                  <button onClick={() => { onNavigate('games'); setIsUserMenuOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a2e38] transition-colors text-[#00aaff] font-semibold text-[15px] text-left w-full group">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
                    Your Games
                  </button>
                  <button onClick={() => { onNavigate('wishlist'); setIsUserMenuOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a2e38] transition-colors text-[#00aaff] font-semibold text-[15px] text-left w-full group">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                    Your Wishlist
                  </button>
                  <button onClick={() => { onNavigate('watchlist'); setIsUserMenuOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a2e38] transition-colors text-[#00aaff] font-semibold text-[15px] text-left w-full group">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                    Your Watchlist
                  </button>

                  <div className="h-px bg-[#20242b] my-2"></div>

                  <button onClick={() => { onNavigate('settings'); setIsUserMenuOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#2a2e38] transition-colors text-[#00aaff] font-semibold text-[15px] text-left w-full group">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                    Settings
                  </button>
                  <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 hover:bg-red-500/10 transition-colors text-[#00aaff] font-semibold text-[15px] text-left w-full group">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <button
            onClick={handleLogin}
            className="flex items-center gap-3 bg-[#171a21] hover:bg-[#2a2e38] border border-white/10 text-white px-5 py-3 rounded-xl font-[800] transition-colors h-[45px] shadow-lg group"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" className="text-white group-hover:scale-110 transition-transform">
              <path d="M12 0C5.373 0 0 5.373 0 12c0 4.978 3.042 9.244 7.425 11.085l3.528-5.115a4.264 4.264 0 0 1-2.072-3.141l-2.925.86c-.024-.131-.038-.266-.038-.403 0-1.558 1.263-2.821 2.822-2.821.218 0 .43.025.632.072L12.446 7.6c-.035-.164-.055-.333-.055-.506 0-1.636 1.327-2.963 2.964-2.963 1.636 0 2.963 1.327 2.963 2.963 0 1.637-1.327 2.964-2.963 2.964-.46 0-.895-.107-1.282-.296l-2.85 4.672c.083.212.132.443.132.686 0 1.071-.869 1.94-1.94 1.94a1.942 1.942 0 0 1-1.785-1.189l-2.61.767c.307.973 1.226 1.68 2.308 1.68 1.341 0 2.428-1.087 2.428-2.428 0-.306-.057-.597-.158-.865l2.871-4.707c.367.165.775.26 1.203.26 1.636 0 2.963-1.327 2.963-2.964 0-1.636-1.327-2.963-2.963-2.963-1.637 0-2.964 1.327-2.964 2.963 0 .47.113.913.313 1.306l-3.046 4.887a4.237 4.237 0 0 0-1.71-.365c-2.348 0-4.252 1.904-4.252 4.252 0 .546.104 1.068.293 1.55l-3.834 5.56C3.04 19.864 0 16.273 0 12 0 5.373 5.373 0 12 0z" />
            </svg>
            <span className="tracking-widest uppercase text-[12px]">Đăng nhập</span>
          </button>
        )}

        {/* Tiền tệ Dropdown */}
        <select 
          value={currency} 
          onChange={(e) => onCurrencyChange(e.target.value)}
          className="bg-[#2a2e38] text-white px-3 py-2.5 rounded font-bold border border-[#3e4451] focus:outline-none focus:border-[#00aaff] cursor-pointer"
        >
          <option value="VN">₫ VND</option>
          <option value="US">$ USD</option>
          <option value="EU">€ EUR</option>
        </select>

        <form onSubmit={onSubmitForm} className="flex gap-2 w-full md:w-auto relative flex-1" ref={wrapperRef}>
          <div className="relative w-full md:w-[350px]">
            <input 
              type="text" 
              value={searchId}
              onChange={handleInputChange}
              onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
              placeholder="Nhập Tên Game hoặc AppID..." 
              className="bg-[#2a2e38] text-white px-4 py-2.5 rounded focus:outline-none focus:ring-1 focus:ring-[#00aaff] w-full"
              autoComplete="off"
            />
            
            {/* Dropdown Gợi ý */}
            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute z-50 w-full bg-[#1b1e25] border border-[#20242b] mt-1 rounded shadow-2xl max-h-[400px] overflow-y-auto">
                {suggestions.map(game => (
                  <li 
                    key={game.appid} 
                    onClick={() => {
                      setSearchId(game.name);
                      setShowSuggestions(false);
                      onSearch(game.appid, currency);
                    }}
                    className="flex items-center gap-3 p-2 hover:bg-[#2a2e38] cursor-pointer border-b border-[#20242b] last:border-0 transition-colors"
                  >
                    <img 
                      src={game.icon || `https://via.placeholder.com/32?text=NA`} 
                      alt={game.name} 
                      className="w-[32px] h-[32px] object-cover rounded" 
                    />
                    <span className="text-[#e2e8f0] truncate">
                      {highlightText(game.name, searchId)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button 
            type="submit" 
            disabled={searchLoading}
            className="bg-[#00aaff] hover:bg-[#0088cc] text-white px-6 py-2.5 rounded font-semibold transition-colors disabled:opacity-50"
          >
            {searchLoading ? 'Đang tìm...' : 'Tìm kiếm'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Navbar;
