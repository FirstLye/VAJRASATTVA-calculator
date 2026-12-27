/* 云端存储：把 Firebase 实时数据库接到页面上。每人匿名登录，只能写自己的记录和自己那一行排行榜。 */
{
const boot = (async () => {
  firebase.initializeApp(window.FIREBASE_CONFIG);
  const auth = firebase.auth(), base = firebase.database().ref('mantra');
  const user = await new Promise((ok, no) => { const un = auth.onAuthStateChanged(u => { if (u) { un(); ok(u) } else auth.signInAnonymously().catch(no) }, no) });
  await base.child('users/' + user.uid + '/settings').get();   // 没有权限或没有网络时，这里会失败，页面改存本机
  const map = p => p.replace(/^data\/users\//, 'users/').replace('/lists/months', '/months');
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
  return { db, user: { id: async () => user.uid, can: async () => true, isOwner: async () => false } };
})();
window.claude = { use: n => boot.then(x => x[n] ?? null, () => null) };
}
