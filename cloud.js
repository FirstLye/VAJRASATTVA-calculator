/* 云端存储：把 Firebase 实时数据库接到页面上。每人匿名登录，只能写自己的记录和自己那一行排行榜。 */
{
const boot = (async () => {
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), base = firebase.database().ref('mantra');
  const user = await new Promise((ok, no) => { const un = auth.onAuthStateChanged(u => { if (u) { un(); ok(u) } else auth.signInAnonymously().catch(no) }, no) });
  /* 专属链接：网址带 #k=… 时，记录放在 p/<钥匙>，任何手机打开都是同一个账号 */
  const sv = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v) } catch (e) { return null } };
  const KEY = /^[A-Za-z0-9]{20,40}$/, rnd = n => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', o = []; while (o.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 224 && o.length < n) o.push(A[b % 56]); return o.join('') };
  const hk = (location.hash.match(/k=([A-Za-z0-9]{20,40})/) || [])[1] || '', old = sv('mantra-key') || '', pub = async k => KEY.test(k) ? (await base.child('p/' + k + '/pub').get()).val() : null;
  let home = 'users/' + user.uid, who = user.uid;
  const LINK = window.LINK = { key: '', temp: false, bad: false, check: pub, url: k => location.origin + location.pathname + '#k=' + k,
    make: async (row, M, cfg) => { const k = rnd(24), id = 'L' + rnd(15), b = base.child('p/' + k); await b.child('pub').set(id); await base.child('own/' + id + '/' + user.uid).set(k); if (cfg) await b.child('settings').set(JSON.stringify(cfg)); for (const m in M) await b.child('months/' + m).set(JSON.stringify({ m, d: M[m] })); await base.child('board/' + id).set(row); return k } };
  for (const k of [hk, old]) { if (!k || LINK.key) continue; const id = await pub(k); if (!id) { if (k === hk) LINK.bad = true; continue } await base.child('own/' + id + '/' + user.uid).set(k); home = 'p/' + k; who = id; LINK.key = k; LINK.temp = k === hk && k !== old && (!!old || sv('mantra-cloud') === '1'); if (!LINK.temp) sv('mantra-key', k) }
  await base.child(home + '/settings').get();   // 没有权限或没有网络时，这里会失败，页面改存本机
  const map = p => p.replace(/^data\/users\/[^/]+/, home).replace('/lists/months', '/months');
  const isRow = p => p.startsWith('board/');
  const snap = (id, v, row) => ({ id, exists: v != null, data: () => v == null ? undefined : row ? v : JSON.parse(v), metadata: { fromCache: false } });
  const fail = e => { throw { code: /permission/i.test(e.code + e.message) ? 'invalid_argument' : 'unavailable', message: e.message } };
  const db = {
    doc(p) { const r = base.child(map(p)), id = p.split('/').pop(), row = isRow(p); return {
      get: () => r.get().then(s => snap(id, s.val(), row)),
      set: d => r.set(row ? d : JSON.stringify(d)).catch(fail),
      delete: () => r.remove().catch(fail),
      onSnapshot(f, err) { const h = s => f(snap(id, s.val(), row)); r.on('value', h, err); return () => r.off('value', h) } } },
    collection(p) { const r = base.child(map(p)), row = p === 'board'; const all = s => { const docs = []; s.forEach(c => { docs.push(snap(c.key, c.val(), row)) }); return { docs, metadata: { fromCache: false } } }; return {
      get: () => r.get().then(all),
      onSnapshot(f, err) { const h = s => f(all(s)); r.on('value', h, err); return () => r.off('value', h) } } }
  };
  return { db, user: { id: async () => who, can: async () => true, isOwner: async () => false }, row: base.child('push/' + user.uid), teach: base.child('teach'), news: base.child('news'), tr: base.child('tr'), newsimg: base.child('newsimg') };
})();
/* 推送通知：把这台手机的通知地址和时间存进数据库，由定时程序发送 */
if ('serviceWorker' in navigator && 'PushManager' in window) {
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kuala_Lumpur';
  const token = async () => {
    const reg = await navigator.serviceWorker.register('firebase-messaging-sw.js', { updateViaCache: 'none' }); await navigator.serviceWorker.ready;
    const m = firebase.messaging(), t = await m.getToken({ serviceWorkerRegistration: reg });
    return { t, reg };
  };
  const put = async (t, times) => (await boot).row.set({ t, h: times.join(','), z: zone() });
  let last = '';
  window.PUSH = {
    load: async () => (await (await boot).row.get()).val(),
    enable: async times => { const { t, reg } = await token(); last = t; await put(t, times); try { const en = window.LANG?.() === 'en', tt = [...times].sort(); await reg.showNotification(en ? 'Notifications are on' : '通知开启成功', { body: en ? 'You will be reminded daily at ' + tt.join(', ') + '.' : '每天 ' + tt.join('、') + ' 会提醒你念咒。', icon: 'icon.png', tag: 'homework-on' }) } catch (e) {} },
    save: async times => { if (!last) last = (await token()).t; await put(last, times) },
    refresh: async times => { last = (await token()).t; await put(last, times) },
    disable: async () => { await (await boot).row.remove(); try { await firebase.messaging().deleteToken() } catch (e) {} last = '' }
  };
}
window.claude = { use: n => boot.then(x => x[n] ?? null, () => null) };
}
