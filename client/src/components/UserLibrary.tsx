import React from 'react';
import LibraryAnalytics from './LibraryAnalytics';

interface UserLibraryProps {
  currentUser: any;
  userGames: any[];
  userGamesLoading: boolean;
  onGameClick: (appId: string) => void;
}

const UserLibrary: React.FC<UserLibraryProps> = ({ currentUser, userGames, userGamesLoading, onGameClick }) => {
  if (!currentUser) return null;

  const totalGames = userGames.length;
  const unplayedGames = userGames.filter(g => g.playtime_forever === 0).length;
  const playedGames = totalGames - unplayedGames;
  const totalPlaytimeMinutes = userGames.reduce((sum, g) => sum + g.playtime_forever, 0);
  const totalPlaytimeHours = (totalPlaytimeMinutes / 60).toFixed(1);
  const completionRate = totalGames > 0 ? ((playedGames / totalGames) * 100).toFixed(1) : "0.0";
  const unplayedPercentage = totalGames > 0 ? ((unplayedGames / totalGames) * 100).toFixed(1) : "0.0";

  return (
    <div className="mb-8 bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
      <div className="p-4 bg-[#1f232b] border-b border-[#20242b] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={currentUser.avatar} alt="avatar" className="w-8 h-8 rounded border border-[#00aaff]" />
          <h2 className="text-xl font-bold text-white">Thư viện của <span className="text-[#00aaff]">{currentUser.personaname}</span></h2>
        </div>
        <span className="text-[#8f98a0] font-bold bg-[#2a2e38] px-3 py-1 rounded">THƯ VIỆN</span>
      </div>

      {!userGamesLoading && userGames.length > 0 && (
        <div className="bg-[#181a20] p-4 border-b border-[#20242b] grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex flex-col border-r border-[#20242b] pr-4">
            <span className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-1">TỔNG SỐ GAME</span>
            <span className="text-xl text-white font-black">{totalGames}</span>
          </div>
          <div className="flex flex-col border-r border-[#20242b] pr-4">
            <span className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-1">TỔNG GIỜ CHƠI</span>
            <span className="text-xl text-[#00aaff] font-black">{totalPlaytimeHours}h</span>
          </div>
          <div className="flex flex-col border-r border-[#20242b] pr-4">
            <span className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-1">CHƯA TỪNG CHƠI</span>
            <span className="text-xl text-[#ff5555] font-black">{unplayedGames} <span className="text-sm font-medium text-[#8f98a0] tracking-normal">({unplayedPercentage}%)</span></span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-1">TỶ LỆ ĐÃ CHƠI</span>
            <span className="text-xl text-[#a4d007] font-black">{completionRate}%</span>
          </div>
        </div>
      )}

      {/* Library Analytics Section */}
      {!userGamesLoading && userGames.length > 0 && (
        <div className="px-4 pt-4">
          <LibraryAnalytics onGameClick={onGameClick} />
        </div>
      )}

      <div className="p-4">
        {userGamesLoading ? (
           <div className="text-center text-[#8f98a0] py-8 font-medium">Đang đồng bộ dữ liệu thư viện từ Steam...</div>
        ) : (
           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
             {userGames.slice(0, 18).map(game => (
               <div 
                 key={game.appid} 
                 className="bg-[#20252e] rounded-lg overflow-hidden shadow border border-[#2a2e38] hover:border-[#00aaff]/70 transition-all cursor-pointer group flex flex-col"
                 onClick={() => onGameClick(game.appid.toString())}
               >
                 <img src={`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.appid}/capsule_sm_120.jpg`} alt={game.name} className="w-full aspect-[2.6] object-cover group-hover:opacity-80 transition-opacity" />
                 <div className="p-3 flex flex-col flex-1">
                   <h3 className="text-white font-bold text-xs truncate group-hover:text-[#00aaff] transition-colors mb-3" title={game.name}>{game.name}</h3>
                   <div className="mt-auto flex justify-between items-center bg-[#181a20] p-1.5 rounded">
                      <span className="text-[9px] text-[#8f98a0] uppercase font-bold tracking-wider">Giờ chơi</span>
                      <span className="text-xs text-[#a4d007] font-black">{(game.playtime_forever / 60).toFixed(1)}h</span>
                   </div>
                 </div>
               </div>
             ))}
           </div>
        )}
      </div>
      {userGames.length > 18 && (
         <div className="p-3 bg-[#1f232b] border-t border-[#20242b] text-center">
            <span className="text-sm text-[#8f98a0] font-medium hover:text-white cursor-pointer transition-colors">Hiển thị thêm {userGames.length - 18} tựa game khác...</span>
         </div>
      )}
    </div>
  );
};

export default UserLibrary;
