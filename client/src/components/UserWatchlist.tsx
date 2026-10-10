import React, { useState, useEffect } from 'react';

interface WatchlistGame {
  appId: string;
  name: string;
  image: string;
  createdAt: string;
  currentPrice: number | null;
  originalPrice: number | null;
  currentDiscount: number;
  targetPrice: number | null;
  lastPriceCheck: string | null;
}

interface UserWatchlistProps {
  onGameClick: (appId: string) => void;
}

const formatPrice = (cents: number | null, currency = 'VND') => {
  if (cents === null || cents === undefined) return 'N/A';
  if (cents === 0) return 'Free';
  const val = Math.round(cents / 100);
  if (currency === 'VND') return val.toLocaleString('vi-VN') + '₫';
  return '$' + (cents / 100).toFixed(2);
};

const UserWatchlist: React.FC<UserWatchlistProps> = ({ onGameClick }) => {
  const [watchlist, setWatchlist] = useState<WatchlistGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [targetInputs, setTargetInputs] = useState<Record<string, string>>({});
  const [savingTarget, setSavingTarget] = useState<string | null>(null);

  const fetchWatchlist = () => {
    fetch('http://localhost:5000/api/user/watchlist', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setWatchlist(data.data);
          // Khởi tạo input với target price hiện tại
          const inputs: Record<string, string> = {};
          data.data.forEach((g: WatchlistGame) => {
            if (g.targetPrice) {
              inputs[g.appId] = String(Math.round(g.targetPrice / 100));
            }
          });
          setTargetInputs(inputs);
        }
      })
      .catch(err => console.error("Lỗi lấy watchlist:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const handleRemove = async (e: React.MouseEvent, appId: string) => {
    e.stopPropagation();
    try {
      await fetch(`http://localhost:5000/api/user/watchlist/${appId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      fetchWatchlist();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSetTargetPrice = async (e: React.FormEvent, appId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSavingTarget(appId);
    try {
      const inputVal = targetInputs[appId];
      const targetPrice = inputVal ? parseInt(inputVal) * 100 : null; // chuyển về cents
      await fetch(`http://localhost:5000/api/user/watchlist/${appId}/target-price`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ targetPrice })
      });
      fetchWatchlist();
    } catch (err) {
      console.error(err);
    } finally {
      setSavingTarget(null);
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-[#8f98a0]">Đang tải danh sách theo dõi...</div>;
  }

  if (watchlist.length === 0) {
    return (
      <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-8 text-center shadow-lg">
        <h2 className="text-2xl font-bold text-white mb-2 uppercase tracking-widest">Theo Dõi Giá (Watchlist)</h2>
        <p className="text-[#8f98a0]">Bạn chưa thêm game nào vào danh sách theo dõi.</p>
        <p className="text-sm text-[#3e4451] mt-2">Gợi ý: Tìm kiếm một tựa game và bấm "THEO DÕI GIÁ ⭐"</p>
      </div>
    );
  }

  const onSaleCount = watchlist.filter(g => (g.currentDiscount || 0) > 0).length;
  const targetHitCount = watchlist.filter(g =>
    g.targetPrice !== null && g.currentPrice !== null && g.currentPrice <= (g.targetPrice || Infinity)
  ).length;

  return (
    <div className="mb-8 bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
      {/* Header */}
      <div className="p-4 bg-[#1f232b] border-b border-[#20242b] flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-bold text-white uppercase tracking-wider">Theo Dõi Giá (Watchlist)</h2>
        <div className="flex items-center gap-2">
          {onSaleCount > 0 && (
            <span className="bg-[#a4d007] text-black text-xs font-black px-2 py-1 rounded animate-pulse">
              🔥 {onSaleCount} đang SALE
            </span>
          )}
          {targetHitCount > 0 && (
            <span className="bg-[#ffa040] text-black text-xs font-black px-2 py-1 rounded animate-pulse">
              🎯 {targetHitCount} đạt mục tiêu
            </span>
          )}
          <span className="text-[#8f98a0] font-bold bg-[#2a2e38] px-3 py-1 rounded">{watchlist.length} Games</span>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {watchlist.map(game => {
          const isOnSale = (game.currentDiscount || 0) > 0;
          const isTargetHit = game.targetPrice !== null && game.currentPrice !== null && game.currentPrice <= (game.targetPrice || Infinity);
          const hasPrice = game.currentPrice !== null;

          return (
            <div
              key={game.appId}
              className={`bg-[#20252e] rounded-lg overflow-hidden border transition-all cursor-pointer group flex flex-col shadow relative
                ${isTargetHit ? 'border-[#ffa040]/70 shadow-[#ffa040]/10 shadow-lg' : isOnSale ? 'border-[#a4d007]/60 shadow-[#a4d007]/10 shadow-md' : 'border-[#2a2e38] hover:border-[#00aaff]/70'}`}
              onClick={() => onGameClick(game.appId)}
            >
              {/* Remove button */}
              <button
                onClick={(e) => handleRemove(e, game.appId)}
                className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 font-bold"
                title="Bỏ theo dõi"
              >✕</button>

              {/* Sale / Target badge */}
              {isTargetHit && (
                <div className="absolute top-2 left-2 bg-[#ffa040] text-black text-[10px] font-black px-1.5 py-0.5 rounded z-10">
                  🎯 GIÁ MỤC TIÊU
                </div>
              )}
              {isOnSale && !isTargetHit && (
                <div className="absolute top-2 left-2 bg-[#a4d007] text-black text-[10px] font-black px-1.5 py-0.5 rounded z-10">
                  -{game.currentDiscount}% SALE
                </div>
              )}

              {/* Image */}
              <img
                src={game.image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.appId}/capsule_sm_120.jpg`}
                alt={game.name}
                className="w-full aspect-[2.6] object-cover opacity-90 group-hover:opacity-100 transition-opacity"
              />

              {/* Content */}
              <div className="p-3 flex flex-col flex-1">
                <h3 className="text-white font-bold text-sm truncate group-hover:text-[#00aaff] transition-colors mb-2" title={game.name}>
                  {game.name}
                </h3>

                {/* Price Info */}
                {hasPrice && (
                  <div className="bg-[#181a20] rounded p-2 mb-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-[#8f98a0]">Hiện tại</span>
                      <span className={`font-black ${isOnSale ? 'text-[#a4d007]' : 'text-white'}`}>
                        {formatPrice(game.currentPrice)}
                      </span>
                    </div>
                    {isOnSale && game.originalPrice && (
                      <div className="flex justify-between items-center mt-0.5">
                        <span className="text-[#8f98a0]">Gốc</span>
                        <span className="text-[#ff5555] line-through">{formatPrice(game.originalPrice)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Target Price Form */}
                <form
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={(e) => handleSetTargetPrice(e, game.appId)}
                  className="flex gap-1 mb-2"
                >
                  <input
                    type="number"
                    placeholder="Giá mục tiêu (₫)"
                    value={targetInputs[game.appId] || ''}
                    onChange={(e) => setTargetInputs(prev => ({ ...prev, [game.appId]: e.target.value }))}
                    className="flex-1 text-xs bg-[#181a20] border border-[#2a2e38] text-white rounded px-2 py-1 focus:outline-none focus:border-[#00aaff]/50 placeholder-[#3e4451]"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <button
                    type="submit"
                    disabled={savingTarget === game.appId}
                    className="text-[10px] font-bold bg-[#00aaff]/20 hover:bg-[#00aaff]/40 border border-[#00aaff]/30 text-[#00aaff] px-2 py-1 rounded transition-colors"
                    title="Đặt giá mục tiêu"
                  >
                    {savingTarget === game.appId ? '...' : '✓'}
                  </button>
                </form>

                {/* Ngày thêm + last check */}
                <div className="mt-auto flex justify-between items-center text-xs border-t border-[#2a2e38] pt-2">
                  <span className="text-[#8f98a0] uppercase font-bold tracking-widest text-[10px]">Ngày thêm</span>
                  <span className="text-[#8f98a0] font-bold">{new Date(game.createdAt).toLocaleDateString('vi-VN')}</span>
                </div>
                {game.lastPriceCheck && (
                  <div className="flex justify-between items-center text-xs mt-1">
                    <span className="text-[#3e4451] text-[9px]">Cập nhật giá</span>
                    <span className="text-[#3e4451] text-[9px]">
                      {new Date(game.lastPriceCheck).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UserWatchlist;
