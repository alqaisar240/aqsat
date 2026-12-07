/* طبقة التشغيل خارج Claude: Firebase (أوفلاين + مزامنة) + تنزيل الملفات */
(function () {
  var CFGK = 'aqsat_fb_cfg';
  var ready, started = false;
  var dbP = new Promise(function (r) { ready = function (v) { if (!started) { started = true; r(v); } }; });
  var FS = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var DEFAULT_CFG = {
    apiKey: "AIzaSyDlg9Mk_44DI8_J5oY4_GVkzioQXXyqd30",
    authDomain: "al-qaisar-motors.firebaseapp.com",
    projectId: "al-qaisar-motors",
    storageBucket: "al-qaisar-motors.firebasestorage.app",
    messagingSenderId: "810470404708",
    appId: "1:810470404708:web:b4bf95130bdd7db9d02571"
  };
  function getCfg() { try { return JSON.parse(localStorage.getItem(CFGK)) || DEFAULT_CFG; } catch (e) { return DEFAULT_CFG; } }
  function parseCfg(t) {
    var o = {};
    ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'].forEach(function (k) {
      var m = t.match(new RegExp('["\']?' + k + '["\']?\\s*:\\s*["\']([^"\']+)["\']'));
      if (m) o[k] = m[1];
    });
    return o.apiKey && o.projectId && o.appId ? o : null;
  }

  function ov(html) {
    var e = document.getElementById('fbov');
    if (!e) { e = document.createElement('div'); e.id = 'fbov'; document.body.appendChild(e); }
    e.innerHTML = '<div class="fbbox">' + html + '</div>';
    e.style.display = 'flex';
  }
  function hide() { var e = document.getElementById('fbov'); if (e) e.style.display = 'none'; }

  function showSetup(err) {
    ov('<h1>🚗 أقساط العربيات</h1><div class="b" style="margin-bottom:6px">إعداد أول مرة (مرة واحدة بس)</div>' +
      '<div class="mu" style="margin-bottom:10px">الصق هنا الكود اللي نسخته من Firebase (اللي فيه <b>apiKey</b> و <b>projectId</b>).</div>' +
      (err ? '<div class="red" style="margin-bottom:8px">' + esc(err) + '</div>' : '') +
      '<textarea id="fbcfg" rows="9" dir="ltr" placeholder="const firebaseConfig = { apiKey: ... }"></textarea>' +
      '<button style="width:100%" id="fbcfgok">حفظ</button>');
    document.getElementById('fbcfgok').onclick = function () {
      var c = parseCfg(document.getElementById('fbcfg').value);
      if (!c) { showSetup('الكود ناقص. انسخ الجزء كله اللي بين { و }'); return; }
      localStorage.setItem(CFGK, JSON.stringify(c));
      location.reload();
    };
  }

  var AUTHERR = {
    'auth/invalid-credential': 'الإيميل أو الباسورد غلط',
    'auth/wrong-password': 'الباسورد غلط',
    'auth/user-not-found': 'مفيش حساب بالإيميل ده، دوس «أول مرة؟ اعمل حساب»',
    'auth/invalid-email': 'الإيميل مكتوب غلط',
    'auth/email-already-in-use': 'الإيميل ده عليه حساب خلاص، دوس «دخول»',
    'auth/weak-password': 'الباسورد لازم يكون ٦ حروف أو أرقام على الأقل',
    'auth/network-request-failed': 'محتاج نت أول مرة بس علشان تسجّل الدخول',
    'auth/operation-not-allowed': 'لسه ما فعّلتش «Email/Password» في Firebase (خطوة ٣)',
    'auth/too-many-requests': 'محاولات كتير، استنى دقيقة وجرّب تاني'
  };
  function showLogin(err) {
    ov('<h1>🚗 أقساط العربيات</h1><div class="b" style="margin-bottom:10px">تسجيل الدخول</div>' +
      (err ? '<div class="red" style="margin-bottom:8px">' + esc(err) + '</div>' : '') +
      '<label>الإيميل</label><input id="fbem" type="email" dir="ltr" autocomplete="username">' +
      '<label>الباسورد</label><input id="fbpw" type="password" dir="ltr" autocomplete="current-password">' +
      '<button style="width:100%" id="fbin">دخول</button>' +
      '<button class="g" style="width:100%;margin-top:8px" id="fbup">أول مرة؟ اعمل حساب</button>' +
      '<div class="mu" style="margin-top:14px;font-size:12px">بعد أول دخول مش هيطلب منك تاني، وهيشتغل من غير نت.</div>' +
      '');
    function go(up) {
      var em = document.getElementById('fbem').value.trim(), pw = document.getElementById('fbpw').value;
      if (!em || !pw) { showLogin('اكتب الإيميل والباسورد'); return; }
      var a = firebase.auth();
      (up ? a.createUserWithEmailAndPassword(em, pw) : a.signInWithEmailAndPassword(em, pw)).catch(function (e) {
        showLogin(AUTHERR[e && e.code] || ('حصلت مشكلة: ' + (e && e.code || '')));
      });
    }
    document.getElementById('fbin').onclick = function () { go(false); };
    document.getElementById('fbup').onclick = function () { go(true); };
  }
  function resetCfg() { localStorage.removeItem(CFGK); location.reload(); }

  /* غلاف بنفس شكل قاعدة بيانات Claude اللي البرنامج متعود عليها */
  function wrapSnap(s) {
    var online = navigator.onLine;
    if (s.docs) {
      return { fromCache: s.metadata.fromCache && s.empty && online,
        docs: s.docs.map(function (d) { return { id: d.id, data: function () { return d.data(); } }; }) };
    }
    return { fromCache: s.metadata.fromCache && !s.exists && online, exists: s.exists, data: function () { return s.data(); } };
  }
  function clean(v) { return JSON.parse(JSON.stringify(v)); }
  function wrap(fs) {
    return {
      doc: function (p) {
        var r = fs.doc(p);
        return {
          set: function (v) { return r.set(clean(v)); },
          delete: function () { return r.delete(); },
          onSnapshot: function (ok, er) { return r.onSnapshot({ includeMetadataChanges: false }, function (s) { ok(wrapSnap(s)); }, er || function () {}); }
        };
      },
      collection: function (p) {
        var r = fs.collection(p);
        return { onSnapshot: function (ok, er) { return r.onSnapshot(function (s) { ok(wrapSnap(s)); }, er || function () {}); } };
      }
    };
  }

  /* شريط حالة النت */
  function pill() {
    var e = document.getElementById('fbpill');
    if (!e) {
      e = document.createElement('div'); e.id = 'fbpill'; document.body.appendChild(e);
      e.onclick = menu;
    }
    if (navigator.onLine) { e.className = 'on'; e.textContent = '☁️ متصل ⚙️'; }
    else { e.className = 'off'; e.textContent = '📴 من غير نت · بيتحفظ على التليفون ⚙️'; }
  }
  function toast(m) { if (window.tell) window.tell(m); }
  function menu() {
    var u = firebase.auth().currentUser;
    ov('<div class="b" style="margin-bottom:8px">⚙️ الإعدادات</div>' +
      '<div class="mu" style="margin-bottom:12px">' + (navigator.onLine ? '☁️ متصل بالنت، كل حاجة بتتحفظ على السيرفر.' : '📴 مفيش نت دلوقتي. اشتغل عادي، كل اللي بتسجله محفوظ على التليفون وهيترفع لوحده أول ما النت يرجع.') + '</div>' +
      (u ? '<div class="mu" style="margin-bottom:12px">الحساب: <span dir="ltr">' + esc(u.email) + '</span></div>' : '') +
      '<button style="width:100%" id="fbclose">رجوع</button>' +
      '<button class="g" style="width:100%;margin-top:8px" id="fbout">تسجيل خروج</button>');
    document.getElementById('fbclose').onclick = hide;
    document.getElementById('fbout').onclick = function () {
      if (!navigator.onLine) { alert('اعمل تسجيل خروج وانت على النت بس، علشان ما يضيعش حاجة لسه ما اترفعتش'); return; }
      FS.waitForPendingWrites().then(function () { return firebase.auth().signOut(); }).then(function () { location.reload(); });
    };
  }
  var wasOff = !navigator.onLine;
  window.addEventListener('offline', function () { wasOff = true; pill(); toast('📴 النت فصل. اشتغل عادي، كله بيتحفظ على التليفون'); });
  window.addEventListener('online', function () {
    pill();
    if (wasOff && FS) {
      wasOff = false;
      toast('☁️ النت رجع، بيرفع اللي اتسجل...');
      FS.waitForPendingWrites().then(function () { toast('✅ كل اللي اتسجل من غير نت اتحفظ على السيرفر'); });
    }
  });

  function start() {
    if (!window.firebase) {
      if (!getCfg()) ov('<h1>🚗 أقساط العربيات</h1><div>افتح التطبيق وانت على النت أول مرة بس، وبعد كده هيشتغل من غير نت.</div><button style="width:100%;margin-top:12px" onclick="location.reload()">جرّب تاني</button>');
      ready(null); return;
    }
    var cfg = getCfg();
    if (!cfg) { showSetup(); return; }
    try { firebase.initializeApp(cfg); } catch (e) { showSetup('الإعدادات دي مش شغالة: ' + e.message); return; }
    FS = firebase.firestore();
    FS.enablePersistence({ synchronizeTabs: true }).catch(function () {});
    firebase.auth().onAuthStateChanged(function (u) {
      if (u) { hide(); pill(); ready(wrap(FS)); }
      else if (!started) showLogin();
    });
  }

  function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function dl(b, name) {
    var u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    return Promise.resolve();
  }
  var downloads = {
    save: function (o) {
      var type = /\.json$/.test(o.filename) ? 'application/json' : /\.pdf$/.test(o.filename) ? 'application/pdf' : 'text/plain';
      var b = o.data instanceof Blob ? o.data : new Blob([o.data], { type: type }), f = null;
      try { f = new File([b], o.filename, { type: b.type || type }); } catch (e) {}
      if (isIOS() && f && navigator.canShare && navigator.canShare({ files: [f] })) {
        return navigator.share({ files: [f] }).catch(function (e) { if (e && e.name === 'AbortError') throw { code: 'declined' }; return dl(b, o.filename); });
      }
      return dl(b, o.filename);
    }
  };

  window.claude = {
    use: function (name) {
      if (name === 'db') return dbP;
      if (name === 'downloads') return Promise.resolve(downloads);
      return Promise.resolve(null);
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
})();
