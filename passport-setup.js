const passport = require('passport');
const { Strategy } = require('passport-strategy');
const { User } = require('./db');

const PORT = 5000;
const STEAM_API_KEY = '4DE19565EE39B57DA58335FBDA7EDA67';
const STEAM_OPENID_URL = 'https://steamcommunity.com/openid/login';

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((obj, done) => {
  done(null, obj);
});

class SteamStrategy extends Strategy {
  constructor(options, validate) {
    super();
    this.name = 'steam';
    this.returnURL = options.returnURL;
    this.realm = options.realm;
    this.apiKey = options.apiKey;
    this.validate = validate;
  }

  async authenticate(req, options) {
    // 1. Khi bắt đầu đăng nhập: Chuyển hướng người dùng sang trang đăng nhập chính thức của Steam
    if (!req.query || !req.query['openid.mode']) {
      const params = new URLSearchParams({
        'openid.ns': 'http://specs.openid.net/auth/2.0',
        'openid.mode': 'checkid_setup',
        'openid.return_to': this.returnURL,
        'openid.realm': this.realm,
        'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
        'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select'
      });
      return this.redirect(`${STEAM_OPENID_URL}?${params.toString()}`);
    }

    // 2. Người dùng hủy đăng nhập
    if (req.query['openid.mode'] === 'cancel') {
      return this.fail({ message: 'Người dùng đã hủy đăng nhập qua Steam.' });
    }

    try {
      // 3. Xác thực chữ ký OpenID với máy chủ Steam (check_authentication)
      const validationParams = new URLSearchParams();
      for (const [key, value] of Object.entries(req.query)) {
        validationParams.append(key, value);
      }
      validationParams.set('openid.mode', 'check_authentication');

      const verifyRes = await fetch(STEAM_OPENID_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: validationParams.toString()
      });

      const verifyText = await verifyRes.text();
      const isValid = verifyText.split('\n').some(line => line.trim() === 'is_valid:true');
      if (!isValid) {
        console.error('Steam OpenID verification failed:', verifyText);
        return this.fail({ message: 'Xác thực chữ ký Steam thất bại.' });
      }

      // 4. Lấy SteamID 64-bit từ openid.claimed_id
      const claimedId = req.query['openid.claimed_id'];
      const match = claimedId && claimedId.match(/\/openid\/id\/(\d+)$/);
      if (!match) {
        return this.fail({ message: 'Không tìm thấy SteamID hợp lệ.' });
      }
      const steamId = match[1];

      // 5. Lấy thông tin User Profile từ Steam Web API
      const profileRes = await fetch(
        `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${this.apiKey}&steamids=${steamId}`
      );
      const profileData = await profileRes.json();
      const player = profileData?.response?.players?.[0];
      if (!player) {
        return this.fail({ message: 'Không lấy được thông tin hồ sơ Steam của người dùng.' });
      }

      const profile = {
        provider: 'steam',
        _json: player,
        id: player.steamid,
        displayName: player.personaname,
        photos: [
          { value: player.avatar },
          { value: player.avatarmedium },
          { value: player.avatarfull }
        ]
      };

      // 6. Chuyển thông tin cho callback validate lưu vào DB
      this.validate(claimedId, profile, (err, user, info) => {
        if (err) return this.error(err);
        if (!user) return this.fail(info);
        this.success(user, info);
      });
    } catch (err) {
      console.error('Lỗi trong quá trình xác thực Steam:', err);
      return this.error(err);
    }
  }
}

passport.use(new SteamStrategy({
    returnURL: `http://localhost:${PORT}/auth/steam/return`,
    realm: `http://localhost:${PORT}/`,
    apiKey: STEAM_API_KEY
  },
  async function(identifier, profile, done) {
    try {
      const userData = profile._json;
      
      // Upsert: Cập nhật hoặc tạo mới thông tin User trong DB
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
