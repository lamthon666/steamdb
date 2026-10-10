const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');

// Khởi tạo kết nối tới file SQLite cục bộ
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, 'steam_history.sqlite'),
  logging: false // Tắt log query để console đỡ bị rối
});

// Định nghĩa Bảng PlayerHistory
const PlayerHistory = sequelize.define('PlayerHistory', {
  appId: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  playersNow: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  price: {
    type: DataTypes.STRING,
    allowNull: true // Cho phép null cho các dòng dữ liệu cũ
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: Sequelize.NOW
  }
}, {
  timestamps: false // Không cần createdAt, updatedAt mặc định vì ta đã có timestamp
});

// Định nghĩa Bảng User
const User = sequelize.define('User', {
  steamid: {
    type: DataTypes.STRING,
    primaryKey: true,
    allowNull: false
  },
  personaname: {
    type: DataTypes.STRING,
    allowNull: true
  },
  profileurl: {
    type: DataTypes.STRING,
    allowNull: true
  },
  avatar: {
    type: DataTypes.STRING,
    allowNull: true
  },
  loccountrycode: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  timestamps: true // Tự động thêm createdAt và updatedAt
});

// Định nghĩa Bảng Watchlist
const Watchlist = sequelize.define('Watchlist', {
  steamid: {
    type: DataTypes.STRING,
    allowNull: false
  },
  appId: {
    type: DataTypes.STRING,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true
  },
  // Giá hiện tại (raw number, VND cents hoặc USD cents)
  currentPrice: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // Phần trăm giảm giá hiện tại (0 nếu không sale)
  currentDiscount: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  // Giá gốc (trước khi giảm)
  originalPrice: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // Giá mục tiêu user muốn mua (null = chưa set)
  targetPrice: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  // Lần cuối cập nhật giá
  lastPriceCheck: {
    type: DataTypes.DATE,
    allowNull: true
  }
}, {
  timestamps: true
});

// Định nghĩa Bảng PriceAlert - lưu lịch sử sale
const PriceAlert = sequelize.define('PriceAlert', {
  steamid: {
    type: DataTypes.STRING,
    allowNull: false
  },
  appId: {
    type: DataTypes.STRING,
    allowNull: false
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  // Giá khi phát hiện sale
  salePrice: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // Giá gốc
  originalPrice: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // % giảm
  discountPercent: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  // Đơn vị tiền tệ
  currency: {
    type: DataTypes.STRING,
    allowNull: true,
    defaultValue: 'VND'
  },
  // User đã xem thông báo chưa
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
}, {
  timestamps: true
});

// Hàm khởi tạo và đồng bộ Database
const initDatabase = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Kết nối Database thành công (SQLite).');
    
    // Đồng bộ cấu trúc bảng (Tự động thêm cột mới nếu có)
    await sequelize.sync({ alter: true });
    console.log('✅ Đã đồng bộ cấu trúc bảng Database.');
  } catch (error) {
    console.error('❌ Lỗi kết nối Database:', error);
  }
};

module.exports = {
  sequelize,
  PlayerHistory,
  User,
  Watchlist,
  PriceAlert,
  initDatabase
};
