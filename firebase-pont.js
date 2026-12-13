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
  function ecran() {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;background:var(--bg);overflow:auto;padding:40px 16px';
    d.innerHTML = '<form style="display:block;max-width:360px;margin:0 auto;text-align:center">' +
      '<img src="icon-192.png" alt="" width="96" height="96" style="border-radius:20px">' +
      '<h1>Sen Program</h1>' +
      '<input name="tel" type="tel" value="+221 " required aria-label="Téléphone" style="margin-bottom:8px">' +
      '<input name="mdp" type="password" minlength="6" required placeholder="Mot de passe (6 caractères minimum)" aria-label="Mot de passe" style="margin-bottom:8px">' +
      '<button type="button" class="chip" id="voir" style="margin-bottom:12px">👁️ Voir le mot de passe</button>' +
      '<button value="in" class="btn" style="width:100%">🔑 Se connecter</button>' +
      '<button value="new" class="chip" style="width:100%;margin-top:8px">➕ Créer mon compte</button>' +
      '<p class="msg" role="alert"></p></form>';
    document.body.appendChild(d);
    var f = d.querySelector('form'), m = d.querySelector('p');
    var voir = d.querySelector('#voir');
    voir.onclick = function () {
      var cache = f.mdp.type === 'password';
      f.mdp.type = cache ? 'text' : 'password';
      voir.textContent = cache ? '🙈 Cacher le mot de passe' : '👁️ Voir le mot de passe';
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      var n = f.tel.value.replace(/\D/g, '').replace(/^00/, '');
      if (n.length === 9) n = '221' + n;
      if (!/^221\d{9}$/.test(n)) { m.textContent = 'Numéro attendu : +221 suivi de 9 chiffres.'; return; }
      var nouveau = e.submitter && e.submitter.value === 'new';
      var auth = firebase.auth(), mail = n + '@planning-beton.invalid';
      m.textContent = 'Patientez…';
      (nouveau ? auth.createUserWithEmailAndPassword(mail, f.mdp.value) : auth.signInWithEmailAndPassword(mail, f.mdp.value))
        .catch(function (err) {
          m.textContent = err.code === 'auth/email-already-in-use' ? 'Ce numéro a déjà un compte : connectez-vous.'
            : err.code === 'auth/network-request-failed' ? 'Pas de connexion internet.'
            : nouveau ? 'Création impossible (' + err.code + ').' : 'Numéro ou mot de passe incorrect.';
        });
    };
    return d;
  }
  var session = new Promise(function (ok) {
    var vue = null;
    firebase.auth().onAuthStateChanged(function (u) {
      if (u && !u.isAnonymous) { if (vue) vue.remove(); ok(u); }
      else if (!vue) vue = ecran();
    });
  });
  session.then(function (u) {
    info('Mon identifiant : ' + u.uid);
    var b = document.createElement('button');
    b.className = 'chip';
    b.textContent = '🚪 Se déconnecter';
    b.style.cssText = 'display:block;margin:0 auto 20px';
    b.onclick = function () { firebase.auth().signOut().then(function () { location.reload(); }); };
    document.body.appendChild(b);
  });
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
