import React from 'react';

interface TopSalesProps {
  saleLoading: boolean;
  saleGames: any[];
  onGameClick: (appId: string) => void;
}

const TopSales: React.FC<TopSalesProps> = ({ saleLoading, saleGames, onGameClick }) => {
  return (
    <div className="mb-8 bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
      <div className="p-4 bg-[#1f232b] border-b border-[#20242b] flex items-center gap-2">
        <span className="text-2xl animate-bounce">🔥</span>
        <h2 className="text-xl font-bold text-white">Top Game Sales</h2>
      </div>
      <div className="p-4">
        {saleLoading ? (
           <div className="text-center text-[#8f98a0] py-8">Đang tải dữ liệu Sales từ Steam...</div>
        ) : (
           <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
             {saleGames.map(game => (
               <div 
                 key={game.id} 
                 className="bg-[#20252e] rounded-lg overflow-hidden shadow-lg border border-[#2a2e38] hover:border-[#00aaff]/50 transition-all cursor-pointer group flex flex-col"
                 onClick={() => onGameClick(game.id.toString())}
               >
                 <img src={game.img} alt={game.name} className="w-full h-[150px] object-cover group-hover:opacity-90 transition-opacity" />
                 <div className="p-3 flex flex-col flex-1 justify-between gap-3">
                   <h3 className="text-white font-bold text-sm truncate group-hover:text-[#00aaff] transition-colors" title={game.name}>{game.name}</h3>
                   
                   <div className="flex items-center rounded overflow-hidden mt-auto ml-auto">
                     <div className="bg-[#4c6b22] text-[#a4d007] font-black text-sm px-2 py-1 flex items-center justify-center">
                       -{game.discountPercent}%
                     </div>
                     <div className="bg-[#344654] flex flex-col px-2 py-0.5 justify-center text-right min-w-[70px] h-[28px]">
                       <span className="text-[#738895] line-through text-[10px] leading-tight">{game.originalPrice}</span>
                       <span className="text-[#a4d007] text-xs font-bold leading-tight">{game.finalPrice}</span>
                     </div>
                   </div>
                 </div>
               </div>
             ))}
           </div>
        )}
      </div>
    </div>
  );
};

export default TopSales;
