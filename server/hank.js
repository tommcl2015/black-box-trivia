// /hank: a private page with Frontline Command behind a terminal-style sign-in.
// The password is checked here on the server, and the game files are only sent to someone who has signed in.
// This repository is public, so it holds a scrypt hash and never the password. To change the password, set
// HANK_PASSWORD in the host's environment settings (HANK_USER changes the name).
const crypto = require('crypto');
const path = require('path');
const express = require('express');

const USER = (process.env.HANK_USER || 'hank').toLowerCase();
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SALT = '021b1ffad5a146441e0fb1f1bc6ec851';
const HASH = process.env.HANK_PASSWORD
  ? crypto.scryptSync(process.env.HANK_PASSWORD, SALT, 32, COST)
  : Buffer.from('21b1d00f3d4f440a05d78ae3c1873923893142b44182c01c0aad91b87e94d6a9', 'hex');

const COOKIE = 'hank_session';
const DAYS = 30;
const KEY = crypto.randomBytes(32); // new on every restart, so a deploy signs everyone out
const sign = exp => crypto.createHmac('sha256', KEY).update(String(exp)).digest('hex');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

function signedIn(req) {
  const m = /(?:^|;\s*)hank_session=(\d+)\.([0-9a-f]{64})/.exec(req.headers.cookie || '');
  return !!m && Number(m[1]) > Date.now() && same(Buffer.from(m[2]), Buffer.from(sign(m[1])));
}

// at most 10 wrong tries per address in 10 minutes
const tries = new Map();
const WINDOW = 10 * 60 * 1000;
setInterval(() => { const t = Date.now(); for (const [k, v] of tries) if (v.until < t) tries.delete(k); }, WINDOW).unref();

const page = (msg = '') => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Terminal</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<style>
*{box-sizing:border-box}html,body{height:100%;margin:0}
body{background:#000;color:#d6d6d6;font:18px/1.7 Menlo,Consolas,"DejaVu Sans Mono",monospace;padding:max(24px,6vh) max(20px,6vw)}
p{margin:0}form{margin:1.7em 0 0}.r{display:flex;gap:1ch}
input{flex:1;min-width:0;background:none;border:0;outline:0;padding:0;color:#fff;font:inherit;caret-color:#fff;caret-shape:block}
input:-webkit-autofill{-webkit-text-fill-color:#fff;box-shadow:inset 0 0 0 99px #000}
.r:focus-within label{color:#fff}
.e{color:#ff6b5e;margin-top:1.7em}
button{margin-top:1.7em;min-height:44px;padding:0 1.5ch;background:#000;color:#fff;border:1px solid #777;font:inherit;cursor:pointer}
button:hover,button:focus-visible{background:#fff;color:#000;outline:0}
</style></head><body>
<p>Black Box Terminal</p><p>Sign in to continue.</p>
${msg ? `<p class="e" role="alert">${msg}</p>` : ''}
<form method="post" action="/hank/login">
<div class="r"><label for="u">login:</label><input id="u" name="user" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60" required autofocus></div>
<div class="r"><label for="p">password:</label><input id="p" name="pass" type="password" autocomplete="current-password" maxlength="200" required></div>
<button>Sign in</button>
</form>
<script>
const u=document.getElementById('u'),p=document.getElementById('p');
u.addEventListener('keydown',e=>{if(e.key==='Enter'&&!p.value){e.preventDefault();p.focus()}});
</script></body></html>`;

const router = express.Router();
router.use((req, res, next) => { res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'private, no-cache' }); next(); });

router.post('/login', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
  const now = Date.now();
  let t = tries.get(req.ip);
  if (!t || t.until < now) { t = { n: 0, until: now + WINDOW }; tries.set(req.ip, t); }
  if (t.n >= 10) return res.status(429).send(page('Too many tries. Wait 10 minutes and try again.'));
  t.n++; // counted before the slow check, so many requests at once cannot slip past
  const { user, pass } = req.body || {};
  crypto.scrypt(String(pass || ''), SALT, 32, COST, (err, got) => {
    if (err) return res.status(500).send(page('Something went wrong. Try again.'));
    const ok = same(got, HASH) && String(user || '').trim().toLowerCase() === USER;
    if (!ok) return res.status(401).send(page('Login incorrect'));
    tries.delete(req.ip);
    const exp = now + DAYS * 864e5;
    res.cookie(COOKIE, `${exp}.${sign(exp)}`, { httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/hank', maxAge: DAYS * 864e5 });
    res.redirect(303, '/hank/');
  });
});

router.use((req, res, next) => {
  const root = req.path === '/';
  if (!signedIn(req)) return root ? res.send(page()) : res.redirect(302, '/hank/');
  // the game loads its files by relative path, so the address needs the closing slash
  if (root && !req.originalUrl.split('?')[0].endsWith('/')) return res.redirect(302, '/hank/');
  next();
});
router.use(express.static(path.join(__dirname, '..', 'hank'), { cacheControl: false }));
router.use((req, res) => res.status(404).type('text').send('Not found'));

module.exports = router;
