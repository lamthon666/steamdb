import React from 'react';

interface UserProfileStatsProps {
  currentUser: any;
  recentlyPlayed: any[];
  steamLevel: string | number;
  bans: any;
  friends: any[];
  onGameClick: (appId: string) => void;
}

const UserProfileStats: React.FC<UserProfileStatsProps> = ({ currentUser, recentlyPlayed, steamLevel, bans, friends, onGameClick }) => {
  if (!currentUser) return null;

  const hasVacBan = bans && bans.VACBanned;
  const hasCommunityBan = bans && bans.CommunityBanned;
  const hasEconomyBan = bans && bans.EconomyBan !== 'none';

  return (
    <div className="mb-8 grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-8">
      
      {/* CỘT TRÁI: Hồ sơ & Hoạt động gần đây */}
      <div className="flex flex-col gap-8">
        
        {/* HỒ SƠ CHUNG */}
        <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-6 flex flex-col sm:flex-row gap-6 items-center sm:items-start shadow-lg">
          <img src={currentUser.avatarfull || currentUser.avatar} alt="Avatar" className="w-32 h-32 rounded-xl shadow-lg border-2 border-[#00aaff]/30" />
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-3xl font-black text-white mb-2">{currentUser.personaname}</h2>
            <div className="flex flex-wrap gap-3 justify-center sm:justify-start mb-4">
              <span className="px-3 py-1 bg-[#2a2e38] text-white text-sm font-bold rounded uppercase tracking-wider">
                LEVEL <span className="text-[#00aaff]">{steamLevel}</span>
              </span>
              <span className={`px-3 py-1 text-sm font-bold rounded uppercase tracking-wider ${hasVacBan ? 'bg-red-500/10 text-[#ff5555] border border-[#ff5555]/30' : 'bg-[#181a20] text-[#a4d007] border border-[#a4d007]/30'}`}>
                {hasVacBan ? 'BỊ CẤM VAC' : 'HỒ SƠ SẠCH (NO VAC)'}
              </span>
              {(hasCommunityBan || hasEconomyBan) && (
                <span className="px-3 py-1 bg-red-500/10 text-[#ff5555] border border-[#ff5555]/30 text-sm font-bold rounded uppercase tracking-wider">
                  BỊ CẤM GIAO DỊCH/CỘNG ĐỒNG
                </span>
              )}
            </div>
            <a href={currentUser.profileurl} target="_blank" rel="noreferrer" className="text-xs uppercase font-bold tracking-widest text-[#8f98a0] hover:text-white transition-colors underline">
              XEM TRÊN STEAM
            </a>
          </div>
        </div>

        {/* RECENTLY PLAYED */}
        {recentlyPlayed && recentlyPlayed.length > 0 && (
          <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
            <div className="p-4 bg-[#1f232b] border-b border-[#20242b]">
              <h3 className="text-lg font-bold text-white uppercase tracking-wider">CHƠI GẦN ĐÂY (2 TUẦN)</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4">
              {recentlyPlayed.map(game => (
                <div 
                  key={game.appid} 
                  className="bg-[#20252e] rounded-lg overflow-hidden border border-[#2a2e38] hover:border-[#00aaff]/50 transition-colors cursor-pointer group flex flex-col"
                  onClick={() => onGameClick(game.appid.toString())}
                >
                  <img src={`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.appid}/capsule_sm_120.jpg`} alt={game.name} className="w-full aspect-[2.6] object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                  <div className="p-3">
                    <h4 className="text-sm font-bold text-white truncate mb-2 group-hover:text-[#00aaff] transition-colors">{game.name}</h4>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[#8f98a0] font-bold uppercase tracking-widest text-[9px]">GẦN ĐÂY</span>
                      <span className="text-[#a4d007] font-black">{(game.playtime_2weeks / 60).toFixed(1)}h</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CỘT PHẢI: BẠN BÈ */}
      <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg flex flex-col h-full max-h-[600px]">
        <div className="p-4 bg-[#1f232b] border-b border-[#20242b] flex justify-between items-center shrink-0">
          <h3 className="text-lg font-bold text-white uppercase tracking-wider">BẠN BÈ</h3>
          <span className="text-xs bg-[#2a2e38] text-[#8f98a0] px-2 py-1 rounded font-bold">{friends ? friends.length : 0} ONLINE</span>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {(!friends || friends.length === 0) ? (
            <div className="text-center p-8 text-[#8f98a0] text-sm uppercase tracking-wider font-bold">Không có bạn bè đang Online</div>
          ) : (
            friends.map(friend => {
              const isPlaying = !!friend.gameextrainfo;
              const isOnline = friend.personastate > 0;
              return (
                <div key={friend.steamid} className="flex items-center gap-3 p-3 hover:bg-[#20252e] rounded-lg transition-colors border-b border-[#20242b] last:border-0">
                  <div className="relative shrink-0">
                    <img src={friend.avatar} alt={friend.personaname} className={`w-10 h-10 rounded ${isPlaying ? 'border-2 border-[#a4d007]' : isOnline ? 'border-2 border-[#00aaff]' : 'border-2 border-[#8f98a0] opacity-50'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-bold truncate ${isPlaying ? 'text-[#a4d007]' : isOnline ? 'text-[#00aaff]' : 'text-[#8f98a0]'}`}>
                      {friend.personaname}
                    </p>
                    {isPlaying ? (
                      <p className="text-xs text-[#a4d007] font-medium truncate uppercase tracking-wider mt-0.5">
                        IN-GAME: {friend.gameextrainfo}
                      </p>
                    ) : isOnline ? (
                      <p className="text-[10px] text-[#00aaff] font-bold uppercase tracking-widest mt-0.5">ONLINE</p>
                    ) : (
                      <p className="text-[10px] text-[#8f98a0] font-bold uppercase tracking-widest mt-0.5">OFFLINE</p>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

    </div>
  );
};

export default UserProfileStats;
