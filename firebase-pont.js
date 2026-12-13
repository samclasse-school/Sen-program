// Relie l'application à Firebase (base de données et identification)
(function () {
  function info(t) {
    var p = document.createElement('p');
    p.style.cssText = 'text-align:center;font-size:12px;padding:8px;word-break:break-all';
    p.textContent = t;
    document.body.appendChild(p);
  }
  var c = window.FIREBASE_CONFIG;
  if (!window.firebase || !c || c.apiKey === 'A_REMPLACER') {
    info('Base de données non disponible : vérifiez config.js et la connexion.');
    return;
  }
  firebase.initializeApp(c);
  var db = firebase.firestore();
  var session = new Promise(function (ok) {
    firebase.auth().onAuthStateChanged(function (u) {
      if (u) ok(u);
      else firebase.auth().signInAnonymously().catch(function () { info('Connexion impossible.'); });
    });
  });
  session.then(function (u) { info('Mon identifiant : ' + u.uid); });
  window.claude = {
    use: function (nom) {
      return session.then(function (u) {
        if (nom === 'db') return db;
        return {
          id: function () { return u.uid; },
          canEdit: function () {
            return db.doc('admins/' + u.uid).get().then(function (s) { return s.exists; });
          }
        };
      });
    }
  };
})();
