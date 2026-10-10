import React from 'react';

interface TrendingGamesProps {
  trendingGames: any[];
  trendingLoading: boolean;
  onGameClick: (appId: string) => void;
}

const TrendingGames: React.FC<TrendingGamesProps> = ({ trendingGames, trendingLoading, onGameClick }) => {
  return (
    <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
      <div className="p-4 bg-[#1f232b] border-b border-[#20242b]">
        <h2 className="text-xl font-bold text-white">Trending / Top Sellers</h2>
      </div>
      
      <div className="flex flex-col p-2">
        {trendingLoading ? (
          <div className="p-8 text-center text-[#8f98a0]">Đang tải...</div>
        ) : (
          trendingGames.map((game, idx) => (
            <div 
              key={game.id} 
              className="flex justify-between items-center p-2 hover:bg-[#20252e] rounded transition-colors group cursor-pointer border-b border-[#20242b] last:border-0" 
              onClick={() => onGameClick(game.id.toString())}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className="text-[#525b66] font-bold text-xs w-4">{idx + 1}</span>
                <img src={game.img} className="w-[60px] h-[28px] object-cover rounded" alt={game.name} />
                <span className="font-semibold text-sm truncate max-w-[140px] group-hover:text-[#00aaff] transition-colors">
                  {game.name}
                </span>
              </div>
              <div className="text-right text-sm font-bold text-white shrink-0">
                {game.price}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TrendingGames;
