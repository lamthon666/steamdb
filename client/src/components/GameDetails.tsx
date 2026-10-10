import React, { useState, useEffect } from 'react';

interface GameDetailsProps {
  searchResult: any;
  setSearchResult: (val: any) => void;
  currentUser: any;
}

const GameDetails: React.FC<GameDetailsProps> = ({ searchResult, setSearchResult, currentUser }) => {
  const [isWatched, setIsWatched] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser && searchResult) {
      // Gọi API check xem game đã có trong watchlist chưa
      fetch('http://localhost:5000/api/user/watchlist', { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
          if (data.success && data.data) {
            const found = data.data.find((item: any) => item.appId === searchResult.appId.toString());
            setIsWatched(!!found);
          }
        });
    }
  }, [currentUser, searchResult]);

  const toggleWatchlist = async () => {
    if (!currentUser) return alert('Bạn cần đăng nhập để dùng tính năng này!');
    setLoading(true);
    try {
      if (isWatched) {
        await fetch(`http://localhost:5000/api/user/watchlist/${searchResult.appId}`, {
          method: 'DELETE',
          credentials: 'include'
        });
        setIsWatched(false);
      } else {
        await fetch('http://localhost:5000/api/user/watchlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            appId: searchResult.appId.toString(),
            name: searchResult.name,
            image: searchResult.headerImage
          })
        });
        setIsWatched(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!searchResult) return null;

  return (
    <div className="mb-6 bg-[#1b1e25] rounded-xl overflow-hidden shadow-2xl border border-[#00aaff]/40 transition-all hover:border-[#00aaff]/60 relative">
      <div className="flex flex-col md:flex-row">
        {searchResult.headerImage && (
          <img 
            src={searchResult.headerImage} 
            alt={searchResult.name} 
            className="w-full md:w-[460px] h-auto object-cover"
          />
        )}
        <div className="p-6 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <h2 className="text-3xl font-bold text-white">{searchResult.name}</h2>
              <button 
                onClick={() => setSearchResult(null)}
                className="text-[#8f98a0] hover:text-white transition-colors text-xl font-bold"
              >
                ✕
              </button>
            </div>
            <p className="text-[#8f98a0] mb-3">
              Nhà phát triển: <span className="text-[#00aaff]">{Array.isArray(searchResult.developers) ? searchResult.developers.join(', ') : 'N/A'}</span>
            </p>
            
            {/* Deep Analytics Badges */}
            <div className="flex flex-wrap gap-2 mb-4">
              <span className={`px-2.5 py-1 text-xs font-bold uppercase rounded border ${(searchResult.reviewDesc || '').toLowerCase().includes('positive') ? 'bg-green-500/10 text-green-400 border-green-500/30' : (searchResult.reviewDesc || '').toLowerCase().includes('mixed') ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30' : 'bg-red-500/10 text-red-400 border-red-500/30'}`}>
                ⭐ {searchResult.reviewDesc || 'N/A'}
              </span>
              <span className="px-2.5 py-1 text-xs font-bold uppercase rounded border bg-blue-500/10 text-blue-400 border-blue-500/30">
                📅 Release: {searchResult.releaseDate || 'N/A'}
              </span>
            </div>
          </div>
          
          <div className="flex justify-between items-end border-t border-[#20242b] pt-4 mt-4">
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-xs text-[#8f98a0] uppercase font-bold tracking-wider mb-1">Giá tiền</p>
                <p className="text-xl font-bold text-white">{searchResult.price}</p>
              </div>
              <button 
                onClick={toggleWatchlist} 
                disabled={loading}
                className={`px-4 py-2 text-sm font-bold uppercase tracking-wider rounded border transition-colors flex items-center gap-2 w-fit ${
                  isWatched 
                    ? 'bg-blue-500/20 text-[#00aaff] border-[#00aaff]/50 hover:bg-blue-500/30' 
                    : 'bg-[#2a2e38] text-white border-[#3e4451] hover:bg-[#3e4451]'
                }`}
              >
                {isWatched ? 'ĐÃ THEO DÕI ⭐' : 'THEO DÕI GIÁ ⭐'}
              </button>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#8f98a0] uppercase font-bold tracking-wider mb-1">Người chơi Online</p>
              <p className="text-3xl font-black text-[#a3d65c] flex items-center justify-end gap-3">
                <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.7)]"></span>
                {searchResult.playerCount !== 'N/A' ? searchResult.playerCount.toLocaleString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameDetails;
