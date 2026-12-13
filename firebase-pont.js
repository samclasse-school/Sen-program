// Relie l'application à Firebase : connexion, création d'entreprise, adhésion par code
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

  var EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PIED='<p style="text-align:center;font-size:12px;color:var(--mu);margin-top:32px;line-height:1.6">Élaborée par Daouda Ndiaye<br><a href="mailto:Devemi40@gmail.com" style="color:var(--mu)">Devemi40@gmail.com</a></p>';

  function normaliserTel(v) {
    var n = v.replace(/\D/g, '').replace(/^00/, '');
    if (n.length === 9) n = '221' + n;
    return /^221\d{9}$/.test(n) ? '+' + n : '';
  }

  function codeAleatoire() {
    var alph = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', t = '', a = new Uint32Array(12);
    crypto.getRandomValues(a);
    for (var i = 0; i < 12; i++) t += alph[a[i] % alph.length];
    return t;
  }

  function ecran() {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:99;background:var(--bg);overflow:auto;padding:40px 16px';
    d.innerHTML = '<form style="display:block;max-width:360px;margin:0 auto;text-align:center">' +
      '<img src="icon-192.png" alt="" width="96" height="96" style="border-radius:20px">' +
      '<h1>Sen Program</h1>' +
      '<input name="mail" type="email" required placeholder="Adresse e-mail" aria-label="Adresse e-mail" style="margin-bottom:8px">' +
      '<input name="mdp" type="password" minlength="6" required placeholder="Mot de passe (6 caractères minimum)" aria-label="Mot de passe" style="margin-bottom:8px">' +
      '<button type="button" class="chip" id="voir" style="margin-bottom:12px">👁️ Voir le mot de passe</button>' +
      '<button value="in" class="btn" style="width:100%">🔑 Se connecter</button>' +
      '<button value="new" class="chip" style="width:100%;margin-top:8px">➕ Créer mon compte</button>' +
      '<button type="button" class="chip" id="oubli" style="width:100%;margin-top:8px">🔁 Mot de passe oublié ?</button>' +
      '<p class="msg" role="alert"></p></form>' + PIED;
    document.body.appendChild(d);
    var f = d.querySelector('form'), m = d.querySelector('p');
    var voir = d.querySelector('#voir'), oubli = d.querySelector('#oubli');

    voir.onclick = function () {
      var cache = f.mdp.type === 'password';
      f.mdp.type = cache ? 'text' : 'password';
      voir.textContent = cache ? '🙈 Cacher le mot de passe' : '👁️ Voir le mot de passe';
    };

    f.onsubmit = function (e) {
      e.preventDefault();
      var mail = f.mail.value.trim();
      if (!EMAIL_OK.test(mail)) { m.textContent = 'Adresse e-mail invalide.'; return; }
      var nouveau = e.submitter && e.submitter.value === 'new';
      var auth = firebase.auth();
      m.textContent = 'Patientez…';
      (nouveau ? auth.createUserWithEmailAndPassword(mail, f.mdp.value) : auth.signInWithEmailAndPassword(mail, f.mdp.value))
        .catch(function (err) {
          m.textContent = err.code === 'auth/email-already-in-use' ? 'Cette adresse a déjà un compte : connectez-vous.'
            : err.code === 'auth/invalid-email' ? 'Adresse e-mail invalide.'
            : err.code === 'auth/network-request-failed' ? 'Pas de connexion internet.'
            : nouveau ? 'Création impossible (' + err.code + ').'
            : (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential')
              ? 'E-mail ou mot de passe incorrect.'
            : 'Connexion impossible (' + err.code + ').';
        });
    };

    oubli.onclick = function () {
      var mail = f.mail.value.trim();
      if (!EMAIL_OK.test(mail)) { m.textContent = 'Saisissez d’abord votre adresse e-mail.'; return; }
      m.textContent = 'Envoi…';
      firebase.auth().sendPasswordResetEmail(mail)
        .then(function () { m.textContent = 'Si un compte existe pour ' + mail + ', un lien de réinitialisation a été envoyé. Vérifiez aussi vos spams.'; })
        .catch(function (err) {
          m.textContent = err.code === 'auth/network-request-failed' ? 'Pas de connexion internet.'
            : err.code === 'auth/invalid-email' ? 'Adresse e-mail invalide.'
            : 'Envoi impossible (' + err.code + ').';
        });
    };
    return d;
  }

  // Écran affiché aux comptes sans entreprise : créer ou rejoindre.
  function choixEntreprise(u) {
    return new Promise(function (resolve) {
      var d = document.createElement('div');
      d.style.cssText = 'position:fixed;inset:0;z-index:98;background:var(--bg);overflow:auto;padding:40px 16px';
      d.innerHTML = '<div style="max-width:360px;margin:0 auto;text-align:center">' +
        '<img src="icon-192.png" alt="" width="96" height="96" style="border-radius:20px">' +
        '<h1>Sen Program</h1>' +
        '<p style="color:var(--mu)">Votre compte n’est rattaché à aucune entreprise.</p>' +
        '<button class="btn" id="cr" style="width:100%;margin-bottom:8px">🏢 Créer mon entreprise</button>' +
        '<button class="chip" id="jo" style="width:100%">🔗 Rejoindre une entreprise</button>' +
        '<p class="msg">Identifiant du compte : ' + u.uid + '</p>' +
        '<button class="chip" id="out" style="width:100%;margin-bottom:12px">🚪 Se déconnecter</button>' +
        '<div id="zone" style="margin-top:12px"></div>' +
        '<p class="msg" id="m" role="alert"></p></div>' + PIED;
      document.body.appendChild(d);
      var z = d.querySelector('#zone'), m = d.querySelector('#m');
      d.querySelector('#out').onclick = function () { firebase.auth().signOut().then(function () { location.reload(); }); };

      function fin(eid) { window.EID = eid; d.remove(); resolve(eid); }

      function champs(extra) {
        return extra +
          '<input name="prenom" required placeholder="Prénom" style="width:100%;margin-bottom:8px">' +
          '<input name="nom" required placeholder="Nom" style="width:100%;margin-bottom:8px">' +
          '<input name="tel" type="tel" required value="+221 " placeholder="Téléphone +221…" style="width:100%;margin-bottom:8px">';
      }

      d.querySelector('#cr').onclick = function () {
        m.textContent = '';
        z.innerHTML = '<form>' + champs('<input name="entreprise" required placeholder="Nom de l’entreprise" style="width:100%;margin-bottom:8px">') +
          '<button class="btn" style="width:100%">Créer l’entreprise</button></form>';
        z.querySelector('form').onsubmit = function (e) {
          e.preventDefault();
          var f = e.target, tel = normaliserTel(f.tel.value);
          if (!tel) { m.textContent = 'Téléphone : +221 suivi de 9 chiffres.'; return; }
          var ref = db.collection('entreprises').doc(), eid = ref.id, code = codeAleatoire();
          m.textContent = 'Création…';
          // Les écritures sont enchaînées : chaque règle vérifie le document écrit juste avant.
          ref.set({ nom: f.entreprise.value.trim(), proprietaire: u.uid, ts: Date.now() })
            .then(function () { return db.doc('admins/' + u.uid).set({ role: 'planificateur', entrepriseId: eid, codeInvitation: code }); })
            .then(function () {
              return db.doc('membres/' + u.uid).set({
                prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), tel: tel,
                fonction: 'Dispatcher', canal: 'wa', entrepriseId: eid, ts: Date.now()
              });
            })
            .then(function () { return db.doc('invitations/' + code).set({ entrepriseId: eid, actif: true }); })
            .then(function () {
              z.innerHTML = '<p>Entreprise créée.</p><p>Code d’invitation pour votre personnel :</p>' +
                '<p style="font-size:22px;font-weight:700;letter-spacing:2px;word-break:break-all">' + code + '</p>' +
                '<p class="msg">Notez-le : il permet à vos employés de rejoindre l’entreprise.</p>' +
                '<button class="btn" id="ok" style="width:100%">Continuer</button>';
              z.querySelector('#ok').onclick = function () { fin(eid); };
            })
            .catch(function (err) { m.textContent = 'Création impossible (' + err.code + ').'; });
        };
      };

      d.querySelector('#jo').onclick = function () {
        m.textContent = '';
        z.innerHTML = '<form>' + champs('<input name="code" required placeholder="Code d’invitation" style="width:100%;margin-bottom:8px;text-transform:uppercase">') +
          '<button class="btn" style="width:100%">Rejoindre</button></form>';
        z.querySelector('form').onsubmit = function (e) {
          e.preventDefault();
          var f = e.target, tel = normaliserTel(f.tel.value);
          if (!tel) { m.textContent = 'Téléphone : +221 suivi de 9 chiffres.'; return; }
          var code = f.code.value.trim().toUpperCase().replace(/\s/g, '');
          m.textContent = 'Vérification…';
          db.doc('invitations/' + code).get()
            .then(function (s) {
              if (!s.exists || s.data().actif !== true) throw { code: 'code-invalide' };
              var eid = s.data().entrepriseId;
              return db.doc('membres/' + u.uid).set({
                prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), tel: tel,
                fonction: '', canal: 'wa', equipes: [], entrepriseId: eid,
                invitation: code, ts: Date.now()
              }).then(function () { return eid; });
            })
            .then(function (eid) { fin(eid); })
            .catch(function (err) {
              m.textContent = err.code === 'code-invalide' ? 'Code invalide ou désactivé.' : 'Adhésion impossible (' + err.code + ').';
            });
        };
      };
    });
  }

  var session = new Promise(function (ok) {
    var vue = null;
    firebase.auth().onAuthStateChanged(function (u) {
      if (u && !u.isAnonymous) { if (vue) vue.remove(); ok(u); }
      else if (!vue) vue = ecran();
    });
  });

  // L'entreprise est lue dans membres ; sinon l'utilisateur choisit créer ou rejoindre.
  function lireCode(u) {
    return db.doc('admins/' + u.uid).get().then(function (a) {
      if (a.exists) window.CODE_INV = a.data().codeInvitation || '';
      return u;
    });
  }

  // Retrouve l'entreprise existante : d'abord membres, puis admins (compte planificateur).
  var ready = session.then(function (u) {
    return db.doc('membres/' + u.uid).get().then(function (s) {
      if (s.exists && s.data().entrepriseId) {
        window.EID = s.data().entrepriseId;
        return lireCode(u);
      }
      return db.doc('admins/' + u.uid).get().then(function (a) {
        if (a.exists && a.data().entrepriseId) {
          window.EID = a.data().entrepriseId;
          return db.doc('membres/' + u.uid).set({
            entrepriseId: window.EID, prenom: '', nom: '', tel: '',
            fonction: 'Planificateur', canal: 'wa', ts: Date.now()
          }).then(function () { return lireCode(u); })
            .catch(function () { return choixEntreprise(u).then(function () { return lireCode(u); }); });
        }
        return choixEntreprise(u).then(function () { return lireCode(u); });
      });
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
      return ready.then(function (u) {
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
