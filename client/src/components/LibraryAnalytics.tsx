import React, { useState, useEffect } from 'react';

interface LibraryStatsData {
  totalGames: number;
  totalPlaytimeHours: number;
  playedCount: number;
  unplayedCount: number;
  completionRate: number;
  recentPlaytimeHours: number;
  recentGamesCount: number;
  top5: { appid: number; name: string; playtimeHours: number; img: string }[];
  distribution: { label: string; count: number }[];
  estimatedValueVND: number | null;
}

interface LibraryAnalyticsProps {
  onGameClick: (appId: string) => void;
}

const LibraryAnalytics: React.FC<LibraryAnalyticsProps> = ({ onGameClick }) => {
  const [stats, setStats] = useState<LibraryStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('http://localhost:5000/api/user/library-stats', { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.success) setStats(data.data);
        else setError('Không thể tải thống kê thư viện.');
      })
      .catch(() => setError('Lỗi kết nối server.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-8 mb-6 animate-pulse">
        <div className="h-6 bg-[#20242b] rounded w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-[#20242b] rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats || stats.totalGames === 0) {
    return null;
  }

  const maxDistCount = Math.max(...stats.distribution.map(d => d.count), 1);

  const formatVND = (value: number | null) => {
    if (!value) return 'N/A';
    return value.toLocaleString('vi-VN') + '₫';
  };

  const playedPercent = stats.totalGames > 0 ? (stats.playedCount / stats.totalGames) * 100 : 0;
  const unplayedPercent = 100 - playedPercent;

  return (
    <div className="mb-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-1 h-6 bg-gradient-to-b from-[#00aaff] to-[#a4d007] rounded-full" />
        <h3 className="text-lg font-bold text-white uppercase tracking-widest">Phân Tích Thư Viện</h3>
        <div className="flex-1 h-px bg-gradient-to-r from-[#20242b] to-transparent" />
        <span className="text-[10px] text-[#3e4451] uppercase tracking-widest font-bold">Analytics</span>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <StatCard
          label="Tổng giờ chơi"
          value={`${stats.totalPlaytimeHours.toLocaleString()}h`}
          sub="all-time"
          color="#00aaff"
          icon="🕹️"
        />
        <StatCard
          label="2 tuần qua"
          value={`${stats.recentPlaytimeHours}h`}
          sub={`${stats.recentGamesCount} game gần đây`}
          color="#a4d007"
          icon="📅"
        />
        <StatCard
          label="Chưa từng chơi"
          value={`${stats.unplayedCount}`}
          sub={`${(unplayedPercent).toFixed(1)}% thư viện`}
          color="#ff5555"
          icon="😴"
        />
        <StatCard
          label="Giá trị top 10"
          value={formatVND(stats.estimatedValueVND)}
          sub="ước tính Steam VN"
          color="#ffa040"
          icon="💰"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Played / Unplayed Donut */}
        <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-5">
          <p className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-4">Tỷ lệ đã chơi</p>
          <div className="flex items-center gap-6">
            {/* Circle */}
            <div className="relative w-24 h-24 flex-shrink-0">
              <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#20242b" strokeWidth="3.5" />
                <circle
                  cx="18" cy="18" r="15.9"
                  fill="none"
                  stroke="#ff5555"
                  strokeWidth="3.5"
                  strokeDasharray={`${unplayedPercent} ${100 - unplayedPercent}`}
                  strokeDashoffset="0"
                />
                <circle
                  cx="18" cy="18" r="15.9"
                  fill="none"
                  stroke="#a4d007"
                  strokeWidth="3.5"
                  strokeDasharray={`${playedPercent} ${100 - playedPercent}`}
                  strokeDashoffset={`-${unplayedPercent}`}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-white font-black text-lg">{stats.completionRate}%</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-[#a4d007]" />
                <span className="text-sm text-[#c2c8d0]">Đã chơi</span>
                <span className="ml-auto text-white font-bold">{stats.playedCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-sm bg-[#ff5555]" />
                <span className="text-sm text-[#c2c8d0]">Chưa chơi</span>
                <span className="ml-auto text-white font-bold">{stats.unplayedCount}</span>
              </div>
              <div className="border-t border-[#20242b] pt-2">
                <span className="text-[10px] text-[#8f98a0]">Tổng cộng</span>
                <span className="ml-2 text-white font-black">{stats.totalGames} games</span>
              </div>
            </div>
          </div>
        </div>

        {/* Distribution Bar Chart */}
        <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-5">
          <p className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-4">Phân phối giờ chơi</p>
          <div className="flex items-end gap-2 h-28">
            {stats.distribution.map((bucket, i) => {
              const heightPct = maxDistCount > 0 ? (bucket.count / maxDistCount) * 100 : 0;
              const colors = ['#ff5555', '#ffa040', '#a4d007', '#00aaff', '#cc55ff'];
              return (
                <div key={bucket.label} className="flex flex-col items-center flex-1 gap-1">
                  <span className="text-[10px] text-[#8f98a0] font-bold">{bucket.count}</span>
                  <div className="w-full rounded-t relative overflow-hidden" style={{ height: `${Math.max(heightPct * 0.7, 4)}px` }}>
                    <div
                      className="absolute inset-0 rounded-t opacity-80"
                      style={{ backgroundColor: colors[i], boxShadow: `0 0 8px ${colors[i]}40` }}
                    />
                  </div>
                  <span className="text-[9px] text-[#8f98a0] text-center leading-tight">{bucket.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top 5 Most Played */}
      {stats.top5.length > 0 && (
        <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-5 mt-4">
          <p className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest mb-4">🏆 Top 5 game chơi nhiều nhất</p>
          <div className="space-y-2">
            {stats.top5.map((game, idx) => {
              const maxHours = stats.top5[0].playtimeHours;
              const barWidth = maxHours > 0 ? (game.playtimeHours / maxHours) * 100 : 0;
              const rankColors = ['#ffd700', '#c0c0c0', '#cd7f32', '#8f98a0', '#8f98a0'];
              return (
                <div
                  key={game.appid}
                  className="flex items-center gap-3 group cursor-pointer hover:bg-[#20252e] rounded-lg p-2 transition-colors"
                  onClick={() => onGameClick(game.appid.toString())}
                >
                  <span className="text-sm font-black w-5 text-center" style={{ color: rankColors[idx] }}>
                    #{idx + 1}
                  </span>
                  <img src={game.img} alt={game.name} className="w-14 h-[22px] object-cover rounded opacity-80 group-hover:opacity-100 transition-opacity" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-bold truncate group-hover:text-[#00aaff] transition-colors">{game.name}</p>
                    <div className="relative h-1.5 bg-[#20242b] rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${barWidth}%`,
                          background: `linear-gradient(90deg, #00aaff, #a4d007)`
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-[#00aaff] font-black text-sm flex-shrink-0">{game.playtimeHours.toLocaleString()}h</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// Sub-component: Stat Card
const StatCard = ({
  label, value, sub, color, icon
}: { label: string; value: string; sub: string; color: string; icon: string }) => (
  <div
    className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-4 flex flex-col gap-1 hover:border-opacity-70 transition-all"
    style={{ borderColor: `${color}20` }}
  >
    <div className="flex items-center gap-2 mb-1">
      <span className="text-lg">{icon}</span>
      <span className="text-[10px] text-[#8f98a0] uppercase font-bold tracking-widest">{label}</span>
    </div>
    <span className="text-2xl font-black" style={{ color }}>{value}</span>
    <span className="text-[11px] text-[#3e4451]">{sub}</span>
  </div>
);

export default LibraryAnalytics;
