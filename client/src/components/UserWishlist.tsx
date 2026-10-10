import React, { useState, useEffect } from 'react';

interface UserWishlistProps {
  onGameClick: (appId: string) => void;
}

const UserWishlist: React.FC<UserWishlistProps> = ({ onGameClick }) => {
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);

  useEffect(() => {
    fetch('http://localhost:5000/api/user/wishlist', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          if (data.isPrivate) setIsPrivate(true);
          else setWishlist(data.data);
        }
      })
      .catch(err => console.error("Lỗi lấy wishlist:", err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-center py-8 text-[#8f98a0]">Đang đồng bộ dữ liệu Wishlist từ Steam...</div>;
  }

  if (isPrivate) {
    return (
      <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-8 text-center shadow-lg">
        <h2 className="text-2xl font-bold text-white mb-2 uppercase tracking-widest">Hồ Sơ Riêng Tư</h2>
        <p className="text-[#8f98a0]">Tính năng Wishlist yêu cầu bạn phải cài đặt Quyền riêng tư của Steam sang trạng thái Công khai (Public).</p>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="bg-[#1b1e25] rounded-xl border border-[#20242b] p-8 text-center shadow-lg">
        <h2 className="text-2xl font-bold text-white mb-2 uppercase tracking-widest">Danh Sách Ước (Wishlist)</h2>
        <p className="text-[#8f98a0]">Bạn chưa thêm game nào vào danh sách ước trên Steam.</p>
      </div>
    );
  }

  return (
    <div className="mb-8 bg-[#1b1e25] rounded-xl border border-[#20242b] overflow-hidden shadow-lg">
      <div className="p-4 bg-[#1f232b] border-b border-[#20242b] flex items-center justify-between">
        <h2 className="text-xl font-bold text-white uppercase tracking-wider">Danh Sách Ước (Wishlist)</h2>
        <span className="text-[#8f98a0] font-bold bg-[#2a2e38] px-3 py-1 rounded">{wishlist.length} Games</span>
      </div>
      <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {wishlist.map(game => (
          <div 
            key={game.appid} 
            className="bg-[#20252e] rounded-lg overflow-hidden border border-[#2a2e38] hover:border-[#00aaff]/70 transition-all cursor-pointer group flex flex-col shadow"
            onClick={() => onGameClick(game.appid.toString())}
          >
            <img src={game.capsule} alt={game.name} className="w-full aspect-[2.6] object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
            <div className="p-3 flex flex-col flex-1">
              <h3 className="text-white font-bold text-sm truncate group-hover:text-[#00aaff] transition-colors mb-2" title={game.name}>{game.name}</h3>
              <div className="mt-auto flex justify-between items-center text-xs">
                 <span className="text-[#8f98a0] uppercase font-bold tracking-widest text-[10px]">Ưu tiên</span>
                 <span className="text-[#00aaff] font-black">{game.priority === 0 ? 'CAO' : game.priority}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserWishlist;
