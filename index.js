// Load DNS & SNI bypass và global.fetch đầu tiên trước các modules khác
require('./patch');
global.fetch = require('node-fetch');

const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('./passport-setup'); // Passport Config
const { initDatabase } = require('./db');
const { fetchAndSaveHistory, checkWatchlistPrices } = require('./cron/historyCron');

const app = express();
const PORT = 5000;
const FRONTEND_URL = 'http://localhost:5173';

app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));
app.use(express.json());

// Session config
app.use(session({
  secret: 'steamdb-super-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false,
    maxAge: 24 * 60 * 60 * 1000,
    sameSite: 'lax'
  }
}));

app.use(passport.initialize());
app.use(passport.session());

// Routes
app.use('/auth', require('./routes/authRoutes'));
app.use('/api/user', require('./routes/userRoutes'));
app.use('/api', require('./routes/gameRoutes'));

initDatabase().then(() => {
  // Bật cron lấy dữ liệu top games (5 phút)
  fetchAndSaveHistory();
  setInterval(fetchAndSaveHistory, 300000);

  // Bật cron kiểm tra giá watchlist (15 phút)
  setTimeout(() => {
    checkWatchlistPrices();
    setInterval(checkWatchlistPrices, 15 * 60 * 1000);
  }, 10000); // Delay 10s sau khi server start
  
  app.listen(PORT, () => {
    console.log(`✅ Backend Server đang chạy tại http://localhost:${PORT}`);
  });
});
