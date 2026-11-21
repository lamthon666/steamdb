const express = require('express');
const passport = require('passport');
const router = express.Router();

const FRONTEND_URL = 'http://localhost:5173';

router.get('/steam',
  passport.authenticate('steam', { failureRedirect: FRONTEND_URL })
);

router.get('/steam/return',
  passport.authenticate('steam', { failureRedirect: `${FRONTEND_URL}?login_error=1` }),
  function(req, res) {
    res.redirect(FRONTEND_URL);
  }
);

router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) {
      console.error('Lỗi khi logout:', err);
    }
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.redirect(FRONTEND_URL);
    });
  });
});

module.exports = router;
