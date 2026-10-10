const passport = require('passport');
const SteamStrategy = require('passport-steam').Strategy;
const { User } = require('./db');

const PORT = 5000;
const STEAM_API_KEY = '4DE19565EE39B57DA58335FBDA7EDA67';

passport.serializeUser((user, done) => {
  done(null, user);
});
passport.deserializeUser((obj, done) => {
  done(null, obj);
});

passport.use(new SteamStrategy({
    returnURL: `http://localhost:${PORT}/auth/steam/return`,
    realm: `http://localhost:${PORT}/`,
    apiKey: STEAM_API_KEY
  },
  async function(identifier, profile, done) {
    try {
      const userData = profile._json;
      
      // Upsert: Cập nhật hoặc tạo mới thông tin User
      await User.upsert({
        steamid: userData.steamid,
        personaname: userData.personaname,
        profileurl: userData.profileurl,
        avatar: userData.avatarfull || userData.avatar,
        loccountrycode: userData.loccountrycode
      });

      return done(null, userData);
    } catch (err) {
      console.error("Lỗi khi lưu User vào DB:", err);
      return done(err);
    }
  }
));

module.exports = passport;
