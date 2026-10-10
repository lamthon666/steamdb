const express = require('express');
const router = express.Router();
const { PlayerHistory } = require('../db');
const { getCachedTopGames } = require('../cron/historyCron');

const PLAYER_COUNT_API = "https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=";
const APP_DETAILS_API = "https://store.steampowered.com/api/appdetails?appids=";

router.get('/top-games', async (req, res) => {
  const cachedTopGames = getCachedTopGames();
  if (cachedTopGames) {
    return res.json({ success: true, data: cachedTopGames });
  } else {
    return res.status(503).json({ success: false, message: "Server đang lấy dữ liệu, thử lại sau ít giây..." });
  }
});

router.get('/trending', async (req, res) => {
  const cc = req.query.cc || 'VN';
  try {
    const response = await fetch(`https://store.steampowered.com/api/featuredcategories?cc=${cc}`);
    const data = await response.json();
    if (data.top_sellers && data.top_sellers.items) {
      const trending = data.top_sellers.items.slice(0, 15).map(item => {
         let priceStr = "Free";
         if (item.final_price && item.final_price > 0) {
            priceStr = (item.final_price / 100).toLocaleString() + (item.currency === 'VND' ? '₫' : ` ${item.currency}`);
         }
         return {
            id: item.id,
            name: item.name,
            price: priceStr,
            img: item.header_image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/capsule_sm_120.jpg`
         };
      });
      res.json({ success: true, data: trending });
    } else {
      res.json({ success: true, data: [] });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi Server Trending" });
  }
});

router.get('/history/:appid', async (req, res) => {
  try {
    const history = await PlayerHistory.findAll({
      where: { appId: req.params.appid },
      order: [['timestamp', 'ASC']]
    });
    res.json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi Database" });
  }
});

router.get('/sales', async (req, res) => {
  const cc = req.query.cc || 'VN';
  try {
    const response = await fetch(`https://store.steampowered.com/api/featuredcategories?cc=${cc}`);
    const data = await response.json();
    if (data.specials && data.specials.items) {
      const sales = data.specials.items.slice(0, 8).map(item => {
         let originalPrice = "";
         let finalPrice = "";
         if (item.original_price && item.original_price > 0) {
            originalPrice = (item.original_price / 100).toLocaleString() + (item.currency === 'VND' ? '₫' : ` ${item.currency}`);
         }
         if (item.final_price && item.final_price > 0) {
            finalPrice = (item.final_price / 100).toLocaleString() + (item.currency === 'VND' ? '₫' : ` ${item.currency}`);
         }
         return {
            id: item.id,
            name: item.name,
            discountPercent: item.discount_percent,
            originalPrice: originalPrice,
            finalPrice: finalPrice,
            img: item.large_capsule_image || item.header_image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/capsule_sm_120.jpg`
         };
      });
      res.json({ success: true, data: sales });
    } else {
      res.json({ success: true, data: [] });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi Server Sales" });
  }
});

router.get('/search/suggest', async (req, res) => {
  const { q } = req.query;
  const cc = req.query.cc || 'VN';
  if (!q) return res.json({ success: true, data: [] });
  
  try {
    const searchRes = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=english&cc=${cc}`);
    const searchData = await searchRes.json();
    
    const formattedData = (searchData.items || []).map(item => ({
      appid: item.id.toString(),
      name: item.name,
      icon: item.tiny_image
    }));
    
    res.json({ success: true, data: formattedData });
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi Server" });
  }
});

router.get('/game/:appid', async (req, res) => {
  let { appid } = req.params;
  const cc = req.query.cc || 'VN';
  
  try {
    if (isNaN(appid)) {
      const searchRes = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(appid)}&l=english&cc=${cc}`);
      const searchData = await searchRes.json();
      if (searchData.items && searchData.items.length > 0) {
        appid = searchData.items[0].id.toString();
      } else {
        return res.status(404).json({ success: false, message: "Không tìm thấy game có tên này" });
      }
    }

    const detailsResponse = await fetch(`${APP_DETAILS_API}${appid}&cc=${cc}`);
    const detailsData = await detailsResponse.json();
    const playerResponse = await fetch(`${PLAYER_COUNT_API}${appid}`);
    const playerData = await playerResponse.json();
    
    let reviewDesc = "N/A";
    let reviewScore = 0;
    try {
      const reviewRes = await fetch(`https://store.steampowered.com/appreviews/${appid}?json=1&language=english`);
      const reviewData = await reviewRes.json();
      if(reviewData.query_summary) {
          reviewDesc = reviewData.query_summary.review_score_desc || "N/A";
          reviewScore = reviewData.query_summary.review_score || 0;
      }
    } catch(e) { console.error("Lỗi lấy review:", e); }

    if (detailsData[appid] && detailsData[appid].success) {
      const gameData = detailsData[appid].data;
      let price = "Không bán trực tiếp";
      if (gameData.is_free) {
        price = "Miễn phí (Free to Play)";
      } else if (gameData.price_overview) {
        price = gameData.price_overview.final_formatted;
      }
      
      let playerCount = "N/A";
      if (playerData.response && playerData.response.result === 1) {
        playerCount = playerData.response.player_count;
      }
      
      const releaseDate = gameData.release_date && gameData.release_date.date ? gameData.release_date.date : "N/A";

      res.json({
        success: true,
        data: {
          appId: appid,
          name: gameData.name,
          developers: gameData.developers || [],
          price: price,
          headerImage: gameData.header_image,
          playerCount: playerCount,
          reviewDesc: reviewDesc,
          reviewScore: reviewScore,
          releaseDate: releaseDate
        }
      });
    } else {
      res.status(404).json({ success: false, message: "Không tìm thấy game trên Steam Store" });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi Server" });
  }
});

module.exports = router;
