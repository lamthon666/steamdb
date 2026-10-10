const express = require('express');
const router = express.Router();
const { Watchlist, PriceAlert } = require('../db');

const STEAM_API_KEY = '4DE19565EE39B57DA58335FBDA7EDA67';

router.get('/', (req, res) => {
  if (req.isAuthenticated()) {
    res.json({ success: true, user: req.user });
  } else {
    res.status(401).json({ success: false, message: 'Not authenticated' });
  }
});

router.get('/games', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const steamid = req.user.steamid;
    const response = await fetch(`https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${STEAM_API_KEY}&steamid=${steamid}&include_appinfo=true&include_played_free_games=true`);
    const data = await response.json();
    if (data.response && data.response.games) {
      const sortedGames = data.response.games.sort((a, b) => b.playtime_forever - a.playtime_forever);
      res.json({ success: true, data: sortedGames });
    } else {
      res.json({ success: true, data: [] });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi lấy game' });
  }
});

router.get('/extra', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  
  const steamid = req.user.steamid;
  try {
    const urls = [
      fetch(`https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=${STEAM_API_KEY}&steamid=${steamid}&count=6`),
      fetch(`https://api.steampowered.com/IPlayerService/GetSteamLevel/v1/?key=${STEAM_API_KEY}&steamid=${steamid}`),
      fetch(`https://api.steampowered.com/ISteamUser/GetPlayerBans/v1/?key=${STEAM_API_KEY}&steamids=${steamid}`),
      fetch(`https://api.steampowered.com/ISteamUser/GetFriendList/v1/?key=${STEAM_API_KEY}&steamid=${steamid}&relationship=friend`)
    ];

    const [recentRes, levelRes, bansRes, friendsRes] = await Promise.all(urls);
    const recentData = await recentRes.json();
    const levelData = await levelRes.json();
    const bansData = await bansRes.json();
    const friendsDataRaw = await friendsRes.json();

    let friendsList = [];
    if (friendsDataRaw.friendslist && friendsDataRaw.friendslist.friends) {
      const topFriendsIds = friendsDataRaw.friendslist.friends.slice(0, 50).map(f => f.steamid).join(',');
      const summariesRes = await fetch(`https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/?key=${STEAM_API_KEY}&steamids=${topFriendsIds}`);
      const summariesData = await summariesRes.json();
      if (summariesData.response && summariesData.response.players) {
        friendsList = summariesData.response.players.sort((a, b) => {
          // Sort in-game first, then online, then offline
          if (a.gameextrainfo && !b.gameextrainfo) return -1;
          if (!a.gameextrainfo && b.gameextrainfo) return 1;
          return b.personastate - a.personastate;
        }).slice(0, 12); // Trả về 12 bạn bè ưu tiên nhất
      }
    }

    res.json({
      success: true,
      data: {
        recentlyPlayed: (recentData.response && recentData.response.games) ? recentData.response.games : [],
        steamLevel: (levelData.response && levelData.response.player_level) !== undefined ? levelData.response.player_level : 'N/A',
        bans: (bansData.players && bansData.players.length > 0) ? bansData.players[0] : null,
        friends: friendsList
      }
    });

  } catch (error) {
    console.error("Lỗi khi lấy thông tin extra:", error);
    res.status(500).json({ success: false, message: 'Lỗi lấy thông tin extra' });
  }
});

// ================= API WISHLIST =================
router.get('/wishlist', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  
  const steamid = req.user.steamid;
  const profileurl = req.user.profileurl;
  
  try {
    // API Của Steam Store lấy Wishlist
    // Xây dựng URL đúng chuẩn dựa theo profileurl (hỗ trợ cả /id/ và /profiles/)
    let wishlistUrl = '';
    if (profileurl) {
       const urlObj = new URL(profileurl);
       wishlistUrl = `https://store.steampowered.com/wishlist${urlObj.pathname}wishlistdata/`;
    } else {
       wishlistUrl = `https://store.steampowered.com/wishlist/profiles/${steamid}/wishlistdata/`;
    }
    
    const response = await fetch(wishlistUrl);
    
    // Nếu bị redirect về trang chủ Steam (tức là không lấy được)
    if (response.redirected && response.url.includes('store.steampowered.com/?')) {
       // Thử dự phòng nếu bị lỗi
       const fallbackResponse = await fetch(`https://store.steampowered.com/wishlist/profiles/${steamid}/wishlistdata/`);
       if (!fallbackResponse.ok) throw new Error("Fallback failed");
       const data = await fallbackResponse.json();
       if (!data || Object.keys(data).length === 0 || data.success === 2) {
         return res.json({ success: true, data: [], isPrivate: true });
       }
       const wishlistArray = Object.keys(data).map(appId => ({
         appid: appId,
         ...data[appId]
       })).sort((a, b) => a.priority - b.priority);
       return res.json({ success: true, data: wishlistArray, isPrivate: false });
    }

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch(e) {
      // Bị redirect ra trang HTML
      return res.json({ success: true, data: [], isPrivate: true });
    }
    
    // Nếu profile private, Steam trả về mảng rỗng hoặc lỗi
    if (!data || Object.keys(data).length === 0 || data.success === 2) {
       return res.json({ success: true, data: [], isPrivate: true });
    }

    // Convert object to array
    const wishlistArray = Object.keys(data).map(appId => ({
       appid: appId,
       ...data[appId]
    })).sort((a, b) => a.priority - b.priority);

    res.json({ success: true, data: wishlistArray, isPrivate: false });
  } catch (error) {
    console.error("Lỗi lấy wishlist:", error);
    res.status(500).json({ success: false, message: 'Lỗi lấy wishlist' });
  }
});

// ================= API WATCHLIST =================
router.get('/watchlist', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const list = await Watchlist.findAll({
      where: { steamid: req.user.steamid },
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, data: list });
  } catch (error) {
    console.error("Lỗi lấy watchlist:", error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

router.post('/watchlist', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const { appId, name, image } = req.body;
    if (!appId || !name) return res.status(400).json({ success: false, message: 'Thiếu thông tin' });

    await Watchlist.findOrCreate({
      where: { steamid: req.user.steamid, appId: appId.toString() },
      defaults: { name, image }
    });
    res.json({ success: true, message: 'Đã thêm vào Watchlist' });
  } catch (error) {
    console.error("Lỗi thêm watchlist:", error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

router.delete('/watchlist/:appid', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const { appid } = req.params;
    await Watchlist.destroy({
      where: { steamid: req.user.steamid, appId: appid.toString() }
    });
    res.json({ success: true, message: 'Đã xóa khỏi Watchlist' });
  } catch (error) {
    console.error("Lỗi xóa watchlist:", error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// Cập nhật target price cho watchlist item
router.put('/watchlist/:appid/target-price', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const { appid } = req.params;
    const { targetPrice } = req.body; // null để xóa target
    await Watchlist.update(
      { targetPrice: targetPrice || null },
      { where: { steamid: req.user.steamid, appId: appid.toString() } }
    );
    res.json({ success: true, message: 'Đã cập nhật giá mục tiêu' });
  } catch (error) {
    console.error("Lỗi cập nhật target price:", error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// ================= API PRICE ALERTS =================
// Lấy tất cả alerts chưa đọc của user
router.get('/alerts', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const alerts = await PriceAlert.findAll({
      where: { steamid: req.user.steamid },
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    const unreadCount = alerts.filter(a => !a.isRead).length;
    res.json({ success: true, data: alerts, unreadCount });
  } catch (error) {
    console.error("Lỗi lấy alerts:", error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// Đánh dấu tất cả alerts là đã đọc
router.put('/alerts/read-all', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    await PriceAlert.update(
      { isRead: true },
      { where: { steamid: req.user.steamid, isRead: false } }
    );
    res.json({ success: true, message: 'Đã đánh dấu đã đọc' });
  } catch (error) {
    console.error("Lỗi mark read:", error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

// ================= API LIBRARY ANALYTICS =================
router.get('/library-stats', async (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  try {
    const steamid = req.user.steamid;
    const response = await fetch(
      `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${STEAM_API_KEY}&steamid=${steamid}&include_appinfo=true&include_played_free_games=true`
    );
    const data = await response.json();
    const games = (data.response && data.response.games) ? data.response.games : [];

    if (games.length === 0) {
      return res.json({ success: true, data: { totalGames: 0 } });
    }

    // --- Thống kê cơ bản ---
    const totalGames = games.length;
    const totalPlaytimeMinutes = games.reduce((sum, g) => sum + g.playtime_forever, 0);
    const totalPlaytimeHours = parseFloat((totalPlaytimeMinutes / 60).toFixed(1));
    const playedGames = games.filter(g => g.playtime_forever > 0);
    const unplayedCount = totalGames - playedGames.length;
    const completionRate = parseFloat(((playedGames.length / totalGames) * 100).toFixed(1));

    // --- Top 5 game chơi nhiều nhất ---
    const top5 = [...games]
      .sort((a, b) => b.playtime_forever - a.playtime_forever)
      .slice(0, 5)
      .map(g => ({
        appid: g.appid,
        name: g.name,
        playtimeHours: parseFloat((g.playtime_forever / 60).toFixed(1)),
        img: `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.appid}/capsule_sm_120.jpg`
      }));

    // --- Phân tích thời gian 2 tuần gần nhất ---
    const recentRes = await fetch(
      `https://api.steampowered.com/IPlayerService/GetRecentlyPlayedGames/v1/?key=${STEAM_API_KEY}&steamid=${steamid}&count=20`
    );
    const recentData = await recentRes.json();
    const recentGames = (recentData.response && recentData.response.games) ? recentData.response.games : [];
    const recentPlaytimeHours = parseFloat(
      (recentGames.reduce((sum, g) => sum + (g.playtime_2weeks || 0), 0) / 60).toFixed(1)
    );

    // --- Phân tích phân phối giờ chơi (bucket) ---
    const distribution = [
      { label: '< 1h', count: games.filter(g => g.playtime_forever < 60).length },
      { label: '1-10h', count: games.filter(g => g.playtime_forever >= 60 && g.playtime_forever < 600).length },
      { label: '10-50h', count: games.filter(g => g.playtime_forever >= 600 && g.playtime_forever < 3000).length },
      { label: '50-100h', count: games.filter(g => g.playtime_forever >= 3000 && g.playtime_forever < 6000).length },
      { label: '> 100h', count: games.filter(g => g.playtime_forever >= 6000).length }
    ];

    // --- Ước tính giá trị thư viện (lấy giá Steam VN) ---
    // Chỉ lấy giá của top 10 game để tránh quá nhiều API call
    let estimatedValue = null;
    try {
      const top10AppIds = [...games]
        .sort((a, b) => b.playtime_forever - a.playtime_forever)
        .slice(0, 10)
        .map(g => g.appid);
      
      const pricePromises = top10AppIds.map(appid =>
        fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&cc=VN&filters=price_overview`)
          .then(r => r.json())
          .then(d => {
            const info = d[appid];
            if (info && info.success && info.data && info.data.price_overview) {
              return info.data.price_overview.initial || 0; // giá gốc (xu)
            }
            return 0;
          })
          .catch(() => 0)
      );
      const prices = await Promise.all(pricePromises);
      const totalCents = prices.reduce((sum, p) => sum + p, 0);
      estimatedValue = Math.round(totalCents / 100); // convert xu → đơn vị chính
    } catch(e) {
      console.error("Lỗi ước tính giá trị thư viện:", e);
    }

    res.json({
      success: true,
      data: {
        totalGames,
        totalPlaytimeHours,
        playedCount: playedGames.length,
        unplayedCount,
        completionRate,
        recentPlaytimeHours,
        recentGamesCount: recentGames.length,
        top5,
        distribution,
        estimatedValueVND: estimatedValue // Giá trị ước tính top 10 game (VND)
      }
    });
  } catch (error) {
    console.error('Lỗi library stats:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

module.exports = router;
