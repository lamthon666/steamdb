import React, { useState, useEffect, useCallback } from 'react';

interface Alert {
  id: number;
  appId: string;
  name: string;
  salePrice: number;
  originalPrice: number;
  discountPercent: number;
  currency: string;
  isRead: boolean;
  createdAt: string;
}

interface PriceAlertsProps {
  onGameClick: (appId: string) => void;
}

const formatPrice = (cents: number, currency: string) => {
  const val = Math.round(cents / 100);
  if (currency === 'VND') return val.toLocaleString('vi-VN') + '₫';
  return '$' + (cents / 100).toFixed(2);
};

const PriceAlerts: React.FC<PriceAlertsProps> = ({ onGameClick }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:5000/api/user/alerts', { credentials: 'include' });
      const data = await res.json();
      if (data.success) {
        setAlerts(data.data);
        setUnreadCount(data.unreadCount);
      }
    } catch (err) {
      console.error('Lỗi lấy alerts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
    // Poll mỗi 2 phút để check alert mới
    const interval = setInterval(fetchAlerts, 120000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const handleMarkAllRead = async () => {
    await fetch('http://localhost:5000/api/user/alerts/read-all', {
      method: 'PUT',
      credentials: 'include'
    });
    setAlerts(prev => prev.map(a => ({ ...a, isRead: true })));
    setUnreadCount(0);
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (unreadCount > 0) handleMarkAllRead();
  };

  if (loading) return null;

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={() => (isOpen ? setIsOpen(false) : handleOpen())}
        className="relative flex items-center justify-center w-9 h-9 rounded-lg bg-[#20252e] border border-[#2a2e38] hover:border-[#00aaff]/50 hover:bg-[#25292f] transition-all"
        title="Thông báo giảm giá"
      >
        <span className="text-base">🔔</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-[#ff5555] text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          <div className="absolute right-0 top-12 z-50 w-[360px] bg-[#1b1e25] border border-[#20242b] rounded-xl shadow-2xl shadow-black/60 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#1f232b] border-b border-[#20242b]">
              <div className="flex items-center gap-2">
                <span className="text-base">🔔</span>
                <span className="text-sm font-bold text-white uppercase tracking-wider">Thông Báo Giảm Giá</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-[#8f98a0] hover:text-white text-lg leading-none transition-colors"
              >✕</button>
            </div>

            {/* Alert List */}
            <div className="max-h-[420px] overflow-y-auto">
              {alerts.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="text-3xl mb-3">🔕</div>
                  <p className="text-[#8f98a0] text-sm">Chưa có thông báo giảm giá.</p>
                  <p className="text-[#3e4451] text-xs mt-1">Thêm game vào Watchlist để nhận thông báo!</p>
                </div>
              ) : (
                alerts.map(alert => (
                  <div
                    key={alert.id}
                    onClick={() => { onGameClick(alert.appId); setIsOpen(false); }}
                    className={`flex items-start gap-3 p-3 border-b border-[#20242b] cursor-pointer hover:bg-[#20252e] transition-colors ${!alert.isRead ? 'bg-[#1f2833]' : ''}`}
                  >
                    {/* Game Image */}
                    <img
                      src={`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${alert.appId}/capsule_sm_120.jpg`}
                      alt={alert.name}
                      className="w-16 h-[25px] object-cover rounded flex-shrink-0 mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-bold text-sm truncate leading-tight">{alert.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="bg-[#a4d007] text-black text-[10px] font-black px-1.5 py-0.5 rounded">
                          -{alert.discountPercent}%
                        </span>
                        <span className="text-[#ff5555] text-xs line-through">
                          {formatPrice(alert.originalPrice, alert.currency)}
                        </span>
                        <span className="text-[#a4d007] text-sm font-black">
                          {formatPrice(alert.salePrice, alert.currency)}
                        </span>
                      </div>
                      <p className="text-[#3e4451] text-[10px] mt-1">
                        {new Date(alert.createdAt).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    {!alert.isRead && (
                      <div className="w-2 h-2 rounded-full bg-[#00aaff] mt-2 flex-shrink-0" />
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {alerts.length > 0 && (
              <div className="px-4 py-2 bg-[#1f232b] border-t border-[#20242b] text-center">
                <span className="text-[11px] text-[#3e4451]">
                  {alerts.length} thông báo • Cron check mỗi 15 phút
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default PriceAlerts;
