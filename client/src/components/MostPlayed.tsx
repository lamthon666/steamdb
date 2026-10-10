import React, { useMemo, useState } from 'react';

interface MostPlayedProps {
  topGames: any[];
  loading: boolean;
  onGameClick: (appId: string) => void;
}

const MostPlayed: React.FC<MostPlayedProps> = ({ topGames, loading, onGameClick }) => {
  const [sortConfig, setSortConfig] = useState<{key: string, direction: 'asc'|'desc'}>({ key: 'playersNow', direction: 'desc' });

  const sortedTopGames = useMemo(() => {
    let sortableGames = [...topGames];
    sortableGames.sort((a, b) => {
      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });
    return sortableGames;
  }, [topGames, sortConfig]);

  const requestSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'desc';
    if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = 'asc';
    }
    setSortConfig({ key, direction });
  };

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortConfig.key !== columnKey) return <span className="opacity-30 ml-1">⇅</span>;
    return sortConfig.direction === 'asc' ? <span className="text-[#00aaff] ml-1">↑</span> : <span className="text-[#00aaff] ml-1">↓</span>;
  };

  return (
    <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
      <div className="p-4 bg-[#1f232b] border-b border-[#20242b]">
        <h2 className="text-xl font-bold text-white flex items-center">
          Most Played Games 
          <span className="ml-3 text-xs bg-[#00aaff]/20 text-[#00aaff] px-2 py-1 rounded">LIVE</span>
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#181a20] text-[#8f98a0] text-sm uppercase tracking-wider">
              <th className="p-4 font-bold cursor-pointer hover:text-white transition-colors" onClick={() => requestSort('name')}>
                Game <SortIcon columnKey="name" />
              </th>
              <th className="p-4 font-bold cursor-pointer hover:text-white transition-colors text-right" onClick={() => requestSort('playersNow')}>
                Current <SortIcon columnKey="playersNow" />
              </th>
              <th className="p-4 font-bold cursor-pointer hover:text-white transition-colors text-right" onClick={() => requestSort('peak24h')}>
                24h Peak <SortIcon columnKey="peak24h" />
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={3} className="p-8 text-center text-[#8f98a0]">Đang tải dữ liệu...</td></tr>
            ) : (
              sortedTopGames.map((game, idx) => (
                <tr 
                  key={game.appId} 
                  className="border-b border-[#20242b] last:border-0 hover:bg-[#20252e] transition-colors cursor-pointer group"
                  onClick={() => onGameClick(game.appId.toString())}
                >
                  <td className="p-3">
                    <div className="flex items-center gap-4">
                      <span className="text-[#525b66] font-bold w-6 text-center">{idx + 1}</span>
                      <img src={game.iconUrl} alt={game.name} className="w-[120px] h-[45px] object-cover rounded opacity-90 group-hover:opacity-100" />
                      <span className="font-semibold text-[15px] group-hover:text-[#00aaff] transition-colors">{game.name}</span>
                    </div>
                  </td>
                  <td className="p-3 text-right font-mono text-[15px] text-[#a3d65c] font-bold">
                    {game.playersNow.toLocaleString()}
                  </td>
                  <td className="p-3 text-right font-mono text-[15px] text-[#8f98a0]">
                    {game.peak24h.toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MostPlayed;
