const { PlayerHistory, Watchlist, PriceAlert } = require('../db');

const APP_DETAILS_API = "https://store.steampowered.com/api/appdetails?appids=";
const TOP_GAMES_API = "https://api.steampowered.com/ISteamChartsService/GetGamesByConcurrentPlayers/v1/";

let cachedTopGames = null;
let lastCacheTime = 0;

const delay = ms => new Promise(res => setTimeout(res, ms));

// ========== CRON CHÍNH: Lấy top games & lưu history ==========
const fetchAndSaveHistory = async () => {
  console.log("⏳ [CRON] Bắt đầu lấy dữ liệu và lưu vào Database...");
  try {
    const response = await fetch(TOP_GAMES_API);
    const data = await response.json();
    
    if (data.response && data.response.ranks) {
      const top15 = data.response.ranks.slice(0, 15);
      const topGames = [];
      
      for (const game of top15) {
        const appId = game.appid;
        try {
          const detailsRes = await fetch(`${APP_DETAILS_API}${appId}`);
          const detailsData = await detailsRes.json();
          const appInfo = detailsData[appId] && detailsData[appId].success ? detailsData[appId].data : null;
          
          let priceStr = "N/A";
          if (appInfo) {
             if (appInfo.is_free) priceStr = "Free";
             else if (appInfo.price_overview) priceStr = appInfo.price_overview.final_formatted;
          }
          
          const gameData = {
            rank: game.rank,
            appId: appId,
            name: appInfo ? appInfo.name : `Unknown Game (${appId})`,
            playersNow: game.concurrent_in_game,
            peak24h: game.peak_in_game,
            iconUrl: appInfo ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/capsule_sm_120.jpg` : `https://via.placeholder.com/120x45?text=No+Image`
          };
          
          topGames.push(gameData);
          
          await PlayerHistory.create({
            appId: gameData.appId,
            name: gameData.name,
            playersNow: gameData.playersNow,
            price: priceStr
          });

          await delay(100);
        } catch (e) {
          console.error(`Lỗi khi lấy/lưu game ${appId}:`, e);
        }
      }
      
      cachedTopGames = topGames;
      lastCacheTime = Date.now();
      console.log("✅ [CRON] Đã cập nhật Cache và lưu Database thành công.");
    }
  } catch (err) {
    console.error("❌ [CRON] Lỗi lấy dữ liệu gốc:", err);
  }
};

// ========== CRON PHỤ: Theo dõi giá watchlist & phát hiện sale ==========
const checkWatchlistPrices = async () => {
  console.log("🔍 [PRICE CRON] Bắt đầu kiểm tra giá watchlist...");
  try {
    // Lấy tất cả watchlist entries duy nhất theo appId
    const allWatchlistItems = await Watchlist.findAll();
    
    if (!allWatchlistItems || allWatchlistItems.length === 0) {
      console.log("ℹ️ [PRICE CRON] Không có game nào trong watchlist.");
      return;
    }

    // Group theo appId để tránh gọi API trùng lặp
    const uniqueAppIds = [...new Set(allWatchlistItems.map(item => item.appId))];
    console.log(`🔍 [PRICE CRON] Kiểm tra ${uniqueAppIds.length} game unique...`);

    for (const appId of uniqueAppIds) {
      try {
        // Gọi Steam Store API lấy giá hiện tại (region VN)
        const detailsRes = await fetch(`${APP_DETAILS_API}${appId}&cc=VN&filters=price_overview`);
        const detailsData = await detailsRes.json();
        
        const appData = detailsData[appId];
        if (!appData || !appData.success) {
          await delay(200);
          continue;
        }

        const priceOverview = appData.data?.price_overview;
        let currentPrice = null;
        let originalPrice = null;
        let discountPercent = 0;
        let currency = 'VND';

        if (priceOverview) {
          currentPrice = priceOverview.final;           // đã nhân 100 (tính bằng xu)
          originalPrice = priceOverview.initial;
          discountPercent = priceOverview.discount_percent || 0;
          currency = priceOverview.currency || 'VND';
        } else if (appData.data?.is_free) {
          currentPrice = 0;
          originalPrice = 0;
          discountPercent = 0;
        }

        // Cập nhật giá cho tất cả watchlist items có appId này
        const itemsWithThisApp = allWatchlistItems.filter(item => item.appId === appId);
        
        for (const watchItem of itemsWithThisApp) {
          const wasOnSale = (watchItem.currentDiscount || 0) > 0;
          const isNowOnSale = discountPercent > 0;

          // Cập nhật giá mới vào watchlist
          await watchItem.update({
            currentPrice: currentPrice,
            originalPrice: originalPrice,
            currentDiscount: discountPercent,
            lastPriceCheck: new Date()
          });

          // Nếu game mới bắt đầu sale (trước đó không sale, bây giờ sale)
          if (isNowOnSale && !wasOnSale && currentPrice !== null && originalPrice !== null) {
            // Kiểm tra đã có alert trong 24h chưa để tránh spam
            const recentAlert = await PriceAlert.findOne({
              where: {
                steamid: watchItem.steamid,
                appId: appId
              },
              order: [['createdAt', 'DESC']]
            });

            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const isRecentAlert = recentAlert && new Date(recentAlert.createdAt) > oneDayAgo;

            if (!isRecentAlert) {
              await PriceAlert.create({
                steamid: watchItem.steamid,
                appId: appId,
                name: watchItem.name,
                salePrice: currentPrice,
                originalPrice: originalPrice,
                discountPercent: discountPercent,
                currency: currency,
                isRead: false
              });
              console.log(`🔔 [PRICE CRON] Sale alert! ${watchItem.name} giảm ${discountPercent}% cho user ${watchItem.steamid}`);
            }
          }

          // Kiểm tra target price: nếu user set giá mục tiêu và giá hiện tại <= target
          if (watchItem.targetPrice && currentPrice !== null && currentPrice <= watchItem.targetPrice) {
            const recentTargetAlert = await PriceAlert.findOne({
              where: { steamid: watchItem.steamid, appId: appId },
              order: [['createdAt', 'DESC']]
            });
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            if (!recentTargetAlert || new Date(recentTargetAlert.createdAt) < oneDayAgo) {
              await PriceAlert.create({
                steamid: watchItem.steamid,
                appId: appId,
                name: watchItem.name,
                salePrice: currentPrice,
                originalPrice: originalPrice || currentPrice,
                discountPercent: discountPercent,
                currency: currency,
                isRead: false
              });
              console.log(`🎯 [PRICE CRON] Target price hit! ${watchItem.name} = ${currentPrice} <= ${watchItem.targetPrice} cho user ${watchItem.steamid}`);
            }
          }
        }
        
        await delay(300); // Tránh bị rate limit
      } catch (e) {
        console.error(`❌ [PRICE CRON] Lỗi check giá game ${appId}:`, e.message);
        await delay(300);
      }
    }
    
    console.log("✅ [PRICE CRON] Hoàn thành kiểm tra giá watchlist.");
  } catch (err) {
    console.error("❌ [PRICE CRON] Lỗi tổng thể:", err);
  }
};

const getCachedTopGames = () => cachedTopGames;

module.exports = {
  fetchAndSaveHistory,
  checkWatchlistPrices,
  getCachedTopGames
};
