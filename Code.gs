/* PropFind backend. Paste into Extensions > Apps Script of your Google Sheet. */
const CFG = {
  USER: 'broker',            // default username
  PASS: 'Broker@123',        // default password (change it after first login)
  EMAIL: 'your-email@gmail.com' // OTP + new-enquiry emails go here
};
const P = PropertiesService.getScriptProperties();
const C = CacheService.getScriptCache();
const HEAD = {
  Properties: ['id','title','type','area','address','price','beds','baths','sqft','desc','photos','createdAt'],
  Enquiries: ['Date','Name','Phone','Type','Area','Budget','Message','Property']
};

function setup() { // run once from the editor to authorise and create the tabs
  Object.keys(HEAD).forEach(sheet); folder(); creds();
}
function sheet(n) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(n);
  if (!s) { s = ss.insertSheet(n); s.appendRow(HEAD[n]); s.setFrozenRows(1); }
  return s;
}
function folder() {
  const id = P.getProperty('folder');
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder('PropFind Photos'); P.setProperty('folder', f.getId()); return f;
}
const hash = s => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s + '|propfind'));
function creds() {
  if (!P.getProperty('hash')) P.setProperties({ user: CFG.USER, hash: hash(CFG.PASS) });
  return { u: P.getProperty('user'), h: P.getProperty('hash') };
}
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const rows = n => { const v = sheet(n).getDataRange().getValues(); const h = v.shift(); return v.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
const authed = t => t && C.get('t_' + t);

function doGet() {
  const list = rows('Properties').map(p => ({ ...p, photos: JSON.parse(p.photos || '[]') })).reverse();
  return out({ ok: true, properties: list });
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents), a = d.action;
    if (a === 'enquire') return enquire(d);
    if (a === 'login') return login(d);
    if (a === 'forgot') return forgot();
    if (a === 'reset') return reset(d);
    if (!authed(d.token)) return out({ ok: false, error: 'Session expired. Please sign in again.' });
    if (a === 'add') return add(d);
    if (a === 'delete') return del(d);
    if (a === 'enquiries') return out({ ok: true, items: rows('Enquiries').reverse() });
    if (a === 'changePass') return changePass(d);
    return out({ ok: false, error: 'Unknown action' });
  } catch (err) { return out({ ok: false, error: err.message }); }
}

function enquire(d) {
  const t = k => String(d[k] || '').slice(0, 500);
  if (!t('name') || t('phone').replace(/\D/g, '').length < 10) return out({ ok: false, error: 'Name and a 10-digit phone are required.' });
  sheet('Enquiries').appendRow([new Date(), t('name'), "'" + t('phone'), t('type'), t('area'), t('budget'), t('msg'), t('property')]);
  try { MailApp.sendEmail(CFG.EMAIL, 'New enquiry: ' + t('name'), t('name') + ' · ' + t('phone') + '\n' + t('type') + ' · ' + t('area') + ' · ' + t('budget') + '\n' + t('msg')); } catch (x) {}
  return out({ ok: true });
}

function login(d) {
  const fails = +C.get('fails') || 0;
  if (fails >= 5) return out({ ok: false, error: 'Too many attempts. Try again in 10 minutes.' });
  const c = creds();
  if (String(d.user).trim() !== c.u || hash(String(d.pass)) !== c.h) {
    C.put('fails', fails + 1, 600); return out({ ok: false, error: 'Wrong username or password.' });
  }
  C.remove('fails');
  const t = Utilities.getUuid() + Utilities.getUuid();
  C.put('t_' + t, '1', 21600); // 6 hours
  return out({ ok: true, token: t, isDefault: c.h === hash(CFG.PASS) });
}

function forgot() {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  C.put('otp', hash(otp), 600);
  MailApp.sendEmail(CFG.EMAIL, 'PropFind password reset code', 'Your code is ' + otp + '. It works for 10 minutes.');
  return out({ ok: true, sentTo: CFG.EMAIL.replace(/(.).+(@.+)/, '$1***$2') });
}
function reset(d) {
  const o = C.get('otp');
  if (!o || hash(String(d.otp).trim()) !== o) return out({ ok: false, error: 'Wrong or expired code.' });
  if (String(d.pass).length < 6) return out({ ok: false, error: 'Password must be at least 6 characters.' });
  P.setProperty('hash', hash(String(d.pass))); C.remove('otp');
  return out({ ok: true });
}
function changePass(d) {
  if (hash(String(d.old)) !== creds().h) return out({ ok: false, error: 'Current password is wrong.' });
  if (String(d.pass).length < 6) return out({ ok: false, error: 'Password must be at least 6 characters.' });
  P.setProperty('hash', hash(String(d.pass))); return out({ ok: true });
}

function add(d) {
  const p = d.p, urls = [], f = folder();
  (d.photos || []).slice(0, 6).forEach((b64, i) => {
    const file = f.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', Date.now() + '_' + i + '.jpg'));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    urls.push('https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200');
  });
  const s = k => String(p[k] || '').slice(0, 1000);
  sheet('Properties').appendRow(['p' + Date.now().toString(36), s('title'), s('type'), s('area'), s('address'), +p.price || 0, s('beds'), s('baths'), s('sqft'), s('desc'), JSON.stringify(urls), new Date()]);
  return out({ ok: true });
}
function del(d) {
  const s = sheet('Properties'), v = s.getDataRange().getValues();
  for (let i = v.length - 1; i >= 1; i--) if (v[i][0] === d.id) {
    JSON.parse(v[i][10] || '[]').forEach(u => { try { DriveApp.getFileById(u.match(/id=([^&]+)/)[1]).setTrashed(true); } catch (x) {} });
    s.deleteRow(i + 1);
  }
  return out({ ok: true });
}
