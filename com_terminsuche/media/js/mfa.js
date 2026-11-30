// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * terminsuche – Zwei-Faktor-Authentifizierung (2FA) im Browser (seit 2.54.0).
 *
 * Zwei Aufgaben, beide für Konto-Seite (survey.js) und Terminsuche (termin.js):
 *  1. TSU_MFA.challenge(host, j, creds, kind) – zweiter Schritt der Anmeldung (Dialog): Authenticator-App (TOTP), Passkey /
 *     Sicherheitsschlüssel (WebAuthn, z. B. YubiKey) oder Wiederherstellungscode. Liefert die endgültige Serverantwort (mit «mfaTok»).
 *  2. TSU_MFA.mount(host, root) – Verwaltung im Konto: Methoden anzeigen, hinzufügen (mehrere möglich), entfernen,
 *     Wiederherstellungscodes erzeugen.
 *
 * Schnittstelle zur Seite (host): { lang(), user(), auth(), tok(), setTok(t), post(action, body), toast(msg), orgRequired?() }.
 * Die Prüfung der Codes und Signaturen geschieht auf dem Server (lbuchs/WebAuthn, RobThree/TwoFactorAuth, beide MIT).
 * Keine Cookies, keine externen Skripte, alle Ausgaben über textContent. Das Token («mfaTok») steht nur im sessionStorage des Tabs.
 */
(function () {
  'use strict';
  if (window.TSU_MFA) return;

  /* ---------- Texte ---------- */
  var D = {
    de: {
      title: 'Zwei-Faktor-Authentifizierung (2FA)',
      intro: 'Schütze dein Konto zusätzlich: Nach dem Passwort bestätigst du die Anmeldung mit einer zweiten Methode. Du kannst mehrere Methoden hinzufügen, zum Beispiel eine Authenticator-App und einen Passkey.',
      privacy: 'Dein Tresor bleibt nur mit deinem Passwort lesbar – die 2FA ist eine zusätzliche Sperre beim Anmelden. Von Passkeys speichern wir nur den öffentlichen Schlüssel, Authenticator-Geheimnisse liegen verschlüsselt auf dem Server.',
      on: 'Die 2FA ist aktiv.', off: 'Die 2FA ist ausgeschaltet.', methodsH: 'Deine Methoden', none: 'Noch keine Methode hinzugefügt.',
      typeTotp: 'Authenticator-App', typeWa: 'Passkey / Sicherheitsschlüssel', added: 'Hinzugefügt {d}', used: 'Zuletzt verwendet {d}',
      remove: 'Entfernen', removeC: 'Diese Methode entfernen?', removeLast: 'Das ist deine letzte Methode. Danach ist die 2FA ausgeschaltet. Fortfahren?',
      addH: 'Methode hinzufügen', addTotp: 'Authenticator-App', addWa: 'Passkey oder Sicherheitsschlüssel', nameL: 'Name (z. B. «Handy» oder «YubiKey»)',
      totp1: 'Scanne den QR-Code mit deiner Authenticator-App (zum Beispiel Aegis, 2FAS, Google Authenticator, Microsoft Authenticator oder Proton Authenticator).',
      totpManual: 'Oder gib diesen Schlüssel von Hand ein:', totpCodeL: 'Code aus der App (6 Ziffern)', totpOk: 'Bestätigen und hinzufügen', cancel: 'Abbrechen',
      waHint: 'Dein Gerät oder dein Sicherheitsschlüssel (zum Beispiel ein YubiKey) fragt dich nach der Bestätigung: Fingerabdruck, Gesichtserkennung, PIN oder Berühren des Schlüssels.',
      waOk: 'Jetzt hinzufügen', waNo: 'Dieser Browser unterstützt keine Passkeys oder Sicherheitsschlüssel.',
      codesH: 'Deine Wiederherstellungscodes', codesInfo: 'Bewahre diese Codes sicher auf, zum Beispiel im Passwortmanager oder ausgedruckt. Jeder Code funktioniert einmal, falls du dein Gerät verlierst. Sie werden nur jetzt angezeigt.',
      codesCopy: 'Kopieren', codesDl: 'Als Datei speichern', codesDone: 'Ich habe die Codes gespeichert', copied: 'Kopiert.',
      codesLeft: 'Noch {n} Wiederherstellungscodes übrig.', codesNew: 'Neue Codes erzeugen', codesNewC: 'Neue Codes erzeugen? Die bisherigen Codes werden ungültig.',
      codesFile: 'Wiederherstellungscodes für die 2FA von terminsuche.ch\nKonto: {user}\n\nJeder Code funktioniert einmal.\n\n{codes}\n',
      orgReq: 'Deine Organisation verlangt die 2FA. Die letzte Methode kann nicht entfernt werden.',
      resetNote: 'Deine 2FA wurde am {d} von deiner Organisation zurückgesetzt. Richte sie neu ein, um die Teams wieder zu sehen.',
      lH: 'Zweiter Schritt der Anmeldung', lIntro: 'Bestätige deine Anmeldung mit einer deiner Methoden.', lTotp: 'Authenticator-App', lWa: 'Passkey / Schlüssel', lBackup: 'Wiederherstellungscode',
      lLostDel: 'Gerät verloren und keine Codes? Konto per E-Mail löschen', lCodeL: 'Code aus der App (6 Ziffern)', lBackupL: 'Wiederherstellungscode (z. B. ABCDE-FGHJK)', lOk: 'Bestätigen', lWaBtn: 'Mit Passkey oder Schlüssel bestätigen', lWaWait: 'Bitte bestätige auf deinem Gerät …', waOther: 'Dein Passkey gehört zu {d}. Auf dieser Domain funktioniert er nicht – melde dich dort an oder nutze die App oder einen Wiederherstellungscode.', onDomain: 'gilt für {d}',
      errBad: 'Das hat nicht gestimmt. Bitte versuche es erneut.', errExpired: 'Die Anmeldung ist abgelaufen. Bitte starte sie neu.', errLocked: 'Zu viele Fehlversuche: Das Konto ist vorübergehend gesperrt. Bitte versuche es später erneut.',
      errWa: 'Die Bestätigung mit dem Gerät hat nicht geklappt. Bitte versuche es erneut.', errLimit: 'Du hast die höchste Anzahl Methoden erreicht.', errExists: 'Dieser Passkey ist bereits hinzugefügt.',
      errNet: 'Netzwerkfehler. Bitte versuche es erneut.', errGeneric: 'Das hat nicht geklappt ({c}).', errSession: 'Deine Sitzung ist abgelaufen. Bitte melde dich neu an.'
    },
    ch: {
      title: 'Zwei-Faktor-Authentifizierig (2FA)',
      intro: 'Schütz dis Konto zuesätzlich: Nach em Passwort bestätigsch d Aamäldig mit ere zwöite Methode. Du chasch mehreri Methode zuefüege, zum Bispil e Authenticator-App und en Passkey.',
      privacy: 'Din Tresor bliibt nur mit dim Passwort läsbar – d 2FA isch e zuesätzlichi Sperr bim Aamälde. Vo Passkeys speichere mir nur de öffentlich Schlüssel, Authenticator-Gheimnis ligged verschlüsslet uf em Server.',
      on: 'D 2FA isch aktiv.', off: 'D 2FA isch usgschalte.', methodsH: 'Dini Methode', none: 'No kei Methode zuegfüegt.',
      typeTotp: 'Authenticator-App', typeWa: 'Passkey / Sicherheitsschlüssel', added: 'Zuegfüegt {d}', used: 'Zletscht brucht {d}',
      remove: 'Entfärne', removeC: 'Die Methode entfärne?', removeLast: 'Das isch dini letscht Methode. Nachher isch d 2FA usgschalte. Wiiterfahre?',
      addH: 'Methode zuefüege', addTotp: 'Authenticator-App', addWa: 'Passkey oder Sicherheitsschlüssel', nameL: 'Name (z. B. «Handy» oder «YubiKey»)',
      totp1: 'Scan de QR-Code mit dinere Authenticator-App (zum Bispil Aegis, 2FAS, Google Authenticator, Microsoft Authenticator oder Proton Authenticator).',
      totpManual: 'Oder gib de Schlüssel vo Hand ii:', totpCodeL: 'Code vo de App (6 Ziffere)', totpOk: 'Bestätige und zuefüege', cancel: 'Abbräche',
      waHint: 'Dis Gerät oder dä Sicherheitsschlüssel (zum Bispil en YubiKey) fragt di nach de Bestätigung: Fingerabdruck, Gsichtserkennig, PIN oder Berüehre vom Schlüssel.',
      waOk: 'Jetzt zuefüege', waNo: 'Dä Browser unterstützt kei Passkeys oder Sicherheitsschlüssel.',
      codesH: 'Dini Wiederherstelligscodes', codesInfo: 'Heb die Codes sicher uf, zum Bispil im Passwortmanager oder usdruckt. Jede Code funktioniert eimal, falls du dis Gerät verlüürsch. Si werded nur jetzt aazeigt.',
      codesCopy: 'Kopiere', codesDl: 'Als Datei speichere', codesDone: 'Ich ha d Codes gspeicheret', copied: 'Kopiert.',
      codesLeft: 'No {n} Wiederherstelligscodes übrig.', codesNew: 'Neui Codes erzüge', codesNewC: 'Neui Codes erzüge? D bisherige Codes werded ungültig.',
      codesFile: 'Wiederherstelligscodes für d 2FA vo terminsuche.ch\nKonto: {user}\n\nJede Code funktioniert eimal.\n\n{codes}\n',
      orgReq: 'Dini Organisation verlangt d 2FA. D letscht Methode cha nöd entfärnt werde.',
      resetNote: 'Dini 2FA isch am {d} vo diner Organisation zruggsetzt worde. Richt si neu ii, zum d Teams wider gseh.',
      lH: 'Zwöite Schritt vo de Aamäldig', lIntro: 'Bestätig dini Aamäldig mit eire vo dine Methode.', lTotp: 'Authenticator-App', lWa: 'Passkey / Schlüssel', lBackup: 'Wiederherstelligscode',
      lLostDel: 'Gerät verlore und kei Codes? Konto per E-Mail lösche', lCodeL: 'Code vo de App (6 Ziffere)', lBackupL: 'Wiederherstelligscode (z. B. ABCDE-FGHJK)', lOk: 'Bestätige', lWaBtn: 'Mit Passkey oder Schlüssel bestätige', lWaWait: 'Bitte bestätig uf dim Gerät …', waOther: 'Din Passkey ghört zu {d}. Uf dere Domain funktioniert er nöd – meld di det aa oder bruuch d App oder en Wiederherstelligscode.', onDomain: 'gilt für {d}',
      errBad: 'Das het nöd gstimmt. Bitte probier s nomal.', errExpired: 'D Aamäldig isch abgloffe. Bitte start si nöi.', errLocked: 'Zviel Fählversuech: S Konto isch vorübergehend gsperrt. Bitte probier s spöter nomal.',
      errWa: 'D Bestätigung mit em Gerät het nöd klappet. Bitte probier s nomal.', errLimit: 'Du hesch d höchsti Aazahl Methode erreicht.', errExists: 'De Passkey isch scho zuegfüegt.',
      errNet: 'Netzwärchfähler. Bitte probier s nomal.', errGeneric: 'Das het nöd klappet ({c}).', errSession: 'Dini Sitzig isch abgloffe. Bitte mäld di nöi aa.'
    },
    fr: {
      title: 'Authentification à deux facteurs (2FA)',
      intro: 'Protège ton compte davantage : après le mot de passe, tu confirmes la connexion avec une deuxième méthode. Tu peux ajouter plusieurs méthodes, par exemple une application d’authentification et une clé d’accès.',
      privacy: 'Ton coffre reste lisible uniquement avec ton mot de passe : la 2FA est un verrou supplémentaire à la connexion. Pour les clés d’accès, nous ne stockons que la clé publique ; les secrets des applications d’authentification sont chiffrés sur le serveur.',
      on: 'La 2FA est activée.', off: 'La 2FA est désactivée.', methodsH: 'Tes méthodes', none: 'Aucune méthode ajoutée pour l’instant.',
      typeTotp: 'Application d’authentification', typeWa: 'Clé d’accès / clé de sécurité', added: 'Ajoutée le {d}', used: 'Dernière utilisation : {d}',
      remove: 'Supprimer', removeC: 'Supprimer cette méthode ?', removeLast: 'C’est ta dernière méthode. La 2FA sera ensuite désactivée. Continuer ?',
      addH: 'Ajouter une méthode', addTotp: 'Application d’authentification', addWa: 'Clé d’accès ou clé de sécurité', nameL: 'Nom (p. ex. « Téléphone » ou « YubiKey »)',
      totp1: 'Scanne le code QR avec ton application d’authentification (par exemple Aegis, 2FAS, Google Authenticator, Microsoft Authenticator ou Proton Authenticator).',
      totpManual: 'Ou saisis cette clé à la main :', totpCodeL: 'Code de l’application (6 chiffres)', totpOk: 'Confirmer et ajouter', cancel: 'Annuler',
      waHint: 'Ton appareil ou ta clé de sécurité (par exemple une YubiKey) te demandera une confirmation : empreinte digitale, reconnaissance faciale, code PIN ou toucher de la clé.',
      waOk: 'Ajouter maintenant', waNo: 'Ce navigateur ne prend pas en charge les clés d’accès ni les clés de sécurité.',
      codesH: 'Tes codes de récupération', codesInfo: 'Conserve ces codes en lieu sûr, par exemple dans ton gestionnaire de mots de passe ou imprimés. Chaque code ne fonctionne qu’une fois, au cas où tu perdrais ton appareil. Ils ne sont affichés que maintenant.',
      codesCopy: 'Copier', codesDl: 'Enregistrer en fichier', codesDone: 'J’ai enregistré les codes', copied: 'Copié.',
      codesLeft: 'Il te reste {n} codes de récupération.', codesNew: 'Générer de nouveaux codes', codesNewC: 'Générer de nouveaux codes ? Les anciens codes deviendront invalides.',
      codesFile: 'Codes de récupération pour la 2FA de terminsuche.ch\nCompte : {user}\n\nChaque code ne fonctionne qu’une fois.\n\n{codes}\n',
      orgReq: 'Ton organisation exige la 2FA. La dernière méthode ne peut pas être supprimée.',
      resetNote: 'Ta 2FA a été réinitialisée le {d} par ton organisation. Configure-la à nouveau pour revoir les équipes.',
      lH: 'Deuxième étape de la connexion', lIntro: 'Confirme ta connexion avec l’une de tes méthodes.', lTotp: 'Application', lWa: 'Clé d’accès / clé', lBackup: 'Code de récupération',
      lLostDel: 'Appareil perdu et aucun code ? Supprimer le compte par e-mail', lCodeL: 'Code de l’application (6 chiffres)', lBackupL: 'Code de récupération (p. ex. ABCDE-FGHJK)', lOk: 'Confirmer', lWaBtn: 'Confirmer avec une clé d’accès ou une clé', lWaWait: 'Confirme sur ton appareil …', waOther: 'Ta clé d’accès appartient à {d}. Elle ne fonctionne pas sur ce domaine : connecte-toi là-bas ou utilise l’application ou un code de récupération.', onDomain: 'valable pour {d}',
      errBad: 'Ce n’est pas correct. Réessaie.', errExpired: 'La connexion a expiré. Recommence.', errLocked: 'Trop de tentatives : le compte est temporairement bloqué. Réessaie plus tard.',
      errWa: 'La confirmation avec l’appareil a échoué. Réessaie.', errLimit: 'Tu as atteint le nombre maximal de méthodes.', errExists: 'Cette clé d’accès est déjà ajoutée.',
      errNet: 'Erreur réseau. Réessaie.', errGeneric: 'Ça n’a pas fonctionné ({c}).', errSession: 'Ta session a expiré. Connecte-toi à nouveau.'
    },
    it: {
      title: 'Autenticazione a due fattori (2FA)',
      intro: 'Proteggi ancora meglio il tuo account: dopo la password confermi l’accesso con un secondo metodo. Puoi aggiungere più metodi, ad esempio un’app di autenticazione e una passkey.',
      privacy: 'Il tuo caveau resta leggibile solo con la tua password: la 2FA è un blocco aggiuntivo all’accesso. Delle passkey salviamo solo la chiave pubblica; i segreti delle app di autenticazione sono cifrati sul server.',
      on: 'La 2FA è attiva.', off: 'La 2FA è disattivata.', methodsH: 'I tuoi metodi', none: 'Nessun metodo aggiunto finora.',
      typeTotp: 'App di autenticazione', typeWa: 'Passkey / chiave di sicurezza', added: 'Aggiunto il {d}', used: 'Ultimo utilizzo: {d}',
      remove: 'Rimuovi', removeC: 'Rimuovere questo metodo?', removeLast: 'È il tuo ultimo metodo. Dopo, la 2FA sarà disattivata. Continuare?',
      addH: 'Aggiungi un metodo', addTotp: 'App di autenticazione', addWa: 'Passkey o chiave di sicurezza', nameL: 'Nome (p. es. «Telefono» o «YubiKey»)',
      totp1: 'Inquadra il codice QR con la tua app di autenticazione (ad esempio Aegis, 2FAS, Google Authenticator, Microsoft Authenticator o Proton Authenticator).',
      totpManual: 'Oppure inserisci questa chiave a mano:', totpCodeL: 'Codice dell’app (6 cifre)', totpOk: 'Conferma e aggiungi', cancel: 'Annulla',
      waHint: 'Il tuo dispositivo o la tua chiave di sicurezza (ad esempio una YubiKey) ti chiederà una conferma: impronta digitale, riconoscimento del volto, PIN o tocco sulla chiave.',
      waOk: 'Aggiungi ora', waNo: 'Questo browser non supporta passkey né chiavi di sicurezza.',
      codesH: 'I tuoi codici di recupero', codesInfo: 'Conserva questi codici in un posto sicuro, ad esempio nel gestore di password o stampati. Ogni codice funziona una sola volta, nel caso tu perda il dispositivo. Vengono mostrati solo adesso.',
      codesCopy: 'Copia', codesDl: 'Salva come file', codesDone: 'Ho salvato i codici', copied: 'Copiato.',
      codesLeft: 'Ti restano {n} codici di recupero.', codesNew: 'Genera nuovi codici', codesNewC: 'Generare nuovi codici? I codici attuali non saranno più validi.',
      codesFile: 'Codici di recupero per la 2FA di terminsuche.ch\nAccount: {user}\n\nOgni codice funziona una sola volta.\n\n{codes}\n',
      orgReq: 'La tua organizzazione richiede la 2FA. L’ultimo metodo non può essere rimosso.',
      resetNote: 'La tua 2FA è stata reimpostata il {d} dalla tua organizzazione. Configurala di nuovo per rivedere i team.',
      lH: 'Secondo passaggio dell’accesso', lIntro: 'Conferma l’accesso con uno dei tuoi metodi.', lTotp: 'App', lWa: 'Passkey / chiave', lBackup: 'Codice di recupero',
      lLostDel: 'Dispositivo perso e nessun codice? Elimina l’account via e-mail', lCodeL: 'Codice dell’app (6 cifre)', lBackupL: 'Codice di recupero (p. es. ABCDE-FGHJK)', lOk: 'Conferma', lWaBtn: 'Conferma con passkey o chiave', lWaWait: 'Conferma sul tuo dispositivo …', waOther: 'La tua passkey appartiene a {d}. Su questo dominio non funziona: accedi lì oppure usa l’app o un codice di recupero.', onDomain: 'valida per {d}',
      errBad: 'Non è corretto. Riprova.', errExpired: 'L’accesso è scaduto. Ricomincia.', errLocked: 'Troppi tentativi: l’account è bloccato temporaneamente. Riprova più tardi.',
      errWa: 'La conferma con il dispositivo non è riuscita. Riprova.', errLimit: 'Hai raggiunto il numero massimo di metodi.', errExists: 'Questa passkey è già stata aggiunta.',
      errNet: 'Errore di rete. Riprova.', errGeneric: 'Non ha funzionato ({c}).', errSession: 'La tua sessione è scaduta. Accedi di nuovo.'
    },
    en: {
      title: 'Two-factor authentication (2FA)',
      intro: 'Protect your account further: after your password, you confirm sign-in with a second method. You can add several methods, for example an authenticator app and a passkey.',
      privacy: 'Your vault stays readable only with your password – 2FA is an extra lock at sign-in. For passkeys we store only the public key; authenticator secrets are stored encrypted on the server.',
      on: '2FA is on.', off: '2FA is off.', methodsH: 'Your methods', none: 'No method added yet.',
      typeTotp: 'Authenticator app', typeWa: 'Passkey / security key', added: 'Added {d}', used: 'Last used {d}',
      remove: 'Remove', removeC: 'Remove this method?', removeLast: 'This is your last method. 2FA will then be turned off. Continue?',
      addH: 'Add a method', addTotp: 'Authenticator app', addWa: 'Passkey or security key', nameL: 'Name (e.g. “Phone” or “YubiKey”)',
      totp1: 'Scan the QR code with your authenticator app (for example Aegis, 2FAS, Google Authenticator, Microsoft Authenticator or Proton Authenticator).',
      totpManual: 'Or enter this key by hand:', totpCodeL: 'Code from the app (6 digits)', totpOk: 'Confirm and add', cancel: 'Cancel',
      waHint: 'Your device or security key (for example a YubiKey) will ask you to confirm: fingerprint, face recognition, PIN or touching the key.',
      waOk: 'Add now', waNo: 'This browser does not support passkeys or security keys.',
      codesH: 'Your recovery codes', codesInfo: 'Keep these codes safe, for example in your password manager or printed out. Each code works once, in case you lose your device. They are shown only now.',
      codesCopy: 'Copy', codesDl: 'Save as file', codesDone: 'I have saved the codes', copied: 'Copied.',
      codesLeft: '{n} recovery codes left.', codesNew: 'Generate new codes', codesNewC: 'Generate new codes? The current codes will stop working.',
      codesFile: 'Recovery codes for the terminsuche.ch 2FA\nAccount: {user}\n\nEach code works once.\n\n{codes}\n',
      orgReq: 'Your organisation requires 2FA. The last method cannot be removed.',
      resetNote: 'Your 2FA was reset by your organisation on {d}. Set it up again to see the teams.',
      lH: 'Second step of sign-in', lIntro: 'Confirm your sign-in with one of your methods.', lTotp: 'Authenticator app', lWa: 'Passkey / key', lBackup: 'Recovery code',
      lLostDel: 'Lost your device and have no codes? Delete the account by email', lCodeL: 'Code from the app (6 digits)', lBackupL: 'Recovery code (e.g. ABCDE-FGHJK)', lOk: 'Confirm', lWaBtn: 'Confirm with passkey or key', lWaWait: 'Please confirm on your device …', waOther: 'Your passkey belongs to {d}. It does not work on this domain – sign in there, or use the app or a recovery code.', onDomain: 'valid for {d}',
      errBad: 'That was not correct. Please try again.', errExpired: 'The sign-in has expired. Please start again.', errLocked: 'Too many attempts: the account is temporarily locked. Please try again later.',
      errWa: 'Confirming with the device did not work. Please try again.', errLimit: 'You have reached the maximum number of methods.', errExists: 'This passkey has already been added.',
      errNet: 'Network error. Please try again.', errGeneric: 'That did not work ({c}).', errSession: 'Your session has expired. Please sign in again.'
    }
  };
  var H = null;
  function tr(key, vars) {
    var lg = (H && H.lang && H.lang()) || 'de', s = (D[lg] && D[lg][key]) || D.de[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  /* ---------- Helfer ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'onclick') e.addEventListener('click', attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function btn(text, onclick, cls) { return el('button', { type: 'button', class: 'btn btn-sm ' + (cls || 'btn-ghost'), text: text, onclick: onclick }); }
  function b64(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function fmtD(sec) { var d = new Date(sec * 1000); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }
  function waSupported() { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create); }
  function errText(e) {
    var c = e && e.code;
    var m = { network: 'errNet', bad_code: 'errBad', forbidden: 'errBad', mfa_expired: 'errExpired', locked: 'errLocked', mfa_limit: 'errLimit', mfa_exists: 'errExists', mfa_org_required: 'orgReq', mfa_required: 'errSession' };
    return m[c] ? tr(m[c]) : tr('errGeneric', { c: c || (e && e.message) || '?' });
  }

  /* WebAuthn: Server-Optionen (Base64url) → Browser-Optionen (ArrayBuffer) */
  function toCreate(o) {
    var p = o.publicKey;
    p.challenge = unb64(p.challenge); p.user.id = unb64(p.user.id);
    (p.excludeCredentials || []).forEach(function (c) { c.id = unb64(c.id); });
    return o;
  }
  function toGet(o) {
    var p = o.publicKey;
    p.challenge = unb64(p.challenge);
    (p.allowCredentials || []).forEach(function (c) { c.id = unb64(c.id); });
    return o;
  }

  /* ===================================================================== Anmelde-Schritt */
  function challenge(host, j, creds, kind) {
    H = host;
    return new Promise(function (resolve, reject) {
      var methods = (j.methods || []).slice();
      var dlg = el('dialog', { class: 'mfa-dlg', 'aria-labelledby': 'mfaDlgH' });
      var form = el('form', { method: 'dialog', novalidate: true });
      var err = el('p', { class: 'mfa-err', role: 'alert', hidden: true });
      var body = el('div', { class: 'mfa-body' });
      var tabs = el('div', { class: 'mfa-tabs', role: 'tablist' });
      var cur = null, busy = false, done = false;

      function finish(fn, v) { if (done) return; done = true; try { dlg.close(); } catch (e) {} dlg.remove(); fn(v); }
      function showErr(m) { err.textContent = m; err.hidden = !m; }
      function post(extra) {
        var b = Object.assign({ user: creds.user, kind: kind, pending: j.pending }, kind === 'rec' ? { authRec: creds.authRec } : { auth: creds.auth }, extra);
        return H.post('acc_mfa_verify', b);
      }
      async function submit(extra) {
        if (busy) return; busy = true; showErr('');
        form.querySelectorAll('button,input').forEach(function (x) { x.disabled = true; });
        try { var r = await post(extra); finish(resolve, r); }
        catch (e) {
          busy = false; form.querySelectorAll('button,input').forEach(function (x) { x.disabled = false; });
          if (e && e.code === 'mfa_expired') return finish(reject, e);
          showErr(errText(e));
          var inp = body.querySelector('input'); if (inp) { inp.select(); inp.focus(); }
        }
      }
      async function useWa(manual) {
        if (!waSupported()) { showErr(tr('waNo')); return; }
        showErr(''); var st = body.querySelector('.mfa-wait'); if (st) st.hidden = false;
        try {
          var cred = await navigator.credentials.get(toGet(JSON.parse(JSON.stringify(j.wa))));
          var r = cred.response;
          await submit({ method: 'wa', id: b64(cred.rawId), clientDataJSON: b64(r.clientDataJSON), authenticatorData: b64(r.authenticatorData), signature: b64(r.signature) });
        } catch (e) { if (st) st.hidden = true; if (e && e.name !== 'AbortError') showErr(tr('errWa')); if (!manual) return; }
      }
      function panel(m) {
        cur = m; body.textContent = '';
        if (j.waOther && j.waOther.length) body.appendChild(el('p', { class: 'hint', text: tr('waOther', { d: j.waOther.join(', ') }) })); // 2.58.0: Passkey gehört zu einer anderen Domain
        tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.m === m)); });
        if (m === 'wa') {
          body.appendChild(el('p', { class: 'hint', text: tr('waHint') }));
          body.appendChild(btn(tr('lWaBtn'), function () { useWa(true); }, 'btn-accent'));
          body.appendChild(el('p', { class: 'hint mfa-wait', hidden: true, text: tr('lWaWait') }));
        } else {
          var isB = m === 'backup';
          var inp = el('input', { type: 'text', id: 'mfaCode', autocomplete: isB ? 'off' : 'one-time-code', inputmode: isB ? 'text' : 'numeric', maxlength: isB ? '16' : '8', spellcheck: 'false', autocapitalize: 'characters' });
          body.appendChild(el('label', { class: 'field', for: 'mfaCode' }, [el('span', { text: tr(isB ? 'lBackupL' : 'lCodeL') }), inp]));
          body.appendChild(btn(tr('lOk'), function () { var c = inp.value.trim(); if (c) submit({ method: m, code: c }); }, 'btn-accent'));
          inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var c = inp.value.trim(); if (c) submit({ method: m, code: c }); } });
          setTimeout(function () { inp.focus(); }, 30);
        }
      }
      var labels = { totp: 'lTotp', wa: 'lWa', backup: 'lBackup' };
      if (methods.length > 1) methods.forEach(function (m) { var b = btn(tr(labels[m]), function () { showErr(''); panel(m); }, 'btn-ghost mfa-tab'); b.dataset.m = m; b.setAttribute('role', 'tab'); tabs.appendChild(b); });
      form.appendChild(el('h2', { id: 'mfaDlgH', text: tr('lH') }));
      form.appendChild(el('p', { class: 'hint', text: tr('lIntro') }));
      if (methods.length > 1) form.appendChild(tabs);
      form.appendChild(body); form.appendChild(err);
      // Seit 2.140.0: Ausweg für Personen ohne Gerät und ohne Codes (Konto per E-Mail-Bestätigung löschen). Nur, wenn die Seite eine Konto-Adresse liefert.
      if (typeof H.accountUrl === 'function') {
        form.appendChild(el('p', { class: 'hint mfa-lost' }, [btn(tr('lLostDel'), function () {
          var u = H.accountUrl() + '#delmail';
          finish(reject, Object.assign(new Error('cancelled'), { code: 'cancelled' }));
          location.href = u;
        }, 'btn-ghost')]));
      }
      form.appendChild(el('div', { class: 'mfa-actions' }, [btn(tr('cancel'), function () { finish(reject, Object.assign(new Error('cancelled'), { code: 'cancelled' })); })]));
      form.addEventListener('submit', function (e) { e.preventDefault(); });
      dlg.addEventListener('cancel', function (e) { e.preventDefault(); finish(reject, Object.assign(new Error('cancelled'), { code: 'cancelled' })); });
      dlg.appendChild(form); document.body.appendChild(dlg);
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      var first = methods.indexOf('totp') >= 0 ? 'totp' : (methods[0] || 'backup');
      panel(first);
    });
  }

  /* ===================================================================== Verwaltung im Konto */
  function mount(host, root) {
    H = host; root.textContent = '';
    var state = { data: null, codes: null, add: null, busy: false };
    var box = el('section', { class: 'mfa-box panel dash-mfa', id: 'mfa', 'aria-labelledby': 'mfaH' });
    root.appendChild(box);
    function call(action, body) {
      return H.post(action, Object.assign({ user: H.user(), auth: H.auth(), mfaTok: H.tok() || undefined }, body || {})).then(function (r) {
        if (r && r.mfaTok) H.setTok(r.mfaTok);
        if (action !== 'acc_mfa_list' && action.indexOf('_begin') < 0 && H.changed) { try { H.changed(); } catch (e) { /* ignorieren */ } } // z. B. Organisation neu laden (Pflicht-2FA)
        return r;
      });
    }
    function fail(e) { H.toast(errText(e)); }
    async function load() {
      try { state.data = await call('acc_mfa_list'); } catch (e) { fail(e); state.data = null; }
      draw();
    }
    function typeLabel(t) { return tr(t === 'wa' ? 'typeWa' : 'typeTotp'); }
    function showCodes(codes) {
      state.codes = codes; state.add = null; draw();
    }
    function draw() {
      box.textContent = '';
      box.appendChild(el('h3', { id: 'mfaH', text: tr('title') }));
      box.appendChild(el('p', { class: 'hint', text: tr('intro') }));
      var d = state.data;
      if (!d) return;
      var on = d.factors.length > 0;
      box.appendChild(el('p', { class: 'mfa-status ' + (on ? 'on' : 'off'), text: tr(on ? 'on' : 'off') }));
      if (state.codes) {
        var c = el('div', { class: 'mfa-codes' }, [el('h4', { text: tr('codesH') }), el('p', { class: 'hint', text: tr('codesInfo') })]);
        var list = el('pre', { class: 'mfa-codelist', text: state.codes.join('\n') });
        c.appendChild(list);
        c.appendChild(el('div', { class: 'row' }, [
          btn(tr('codesCopy'), function () { navigator.clipboard.writeText(state.codes.join('\n')).then(function () { H.toast(tr('copied')); }, function () {}); }),
          btn(tr('codesDl'), function () {
            var blob = new Blob([tr('codesFile', { user: H.user(), codes: state.codes.join('\n') })], { type: 'text/plain;charset=utf-8' });
            var a = el('a', { href: URL.createObjectURL(blob), download: 'terminsuche-2fa-wiederherstellungscodes.txt' }); document.body.appendChild(a); a.click(); a.remove();
          }),
          btn(tr('codesDone'), function () { state.codes = null; load(); }, 'btn-accent')
        ]));
        box.appendChild(c); return;
      }
      box.appendChild(el('h4', { class: 'mfa-sub', text: tr('methodsH') }));
      if (!on) box.appendChild(el('p', { class: 'hint', text: tr('none') }));
      d.factors.forEach(function (f) {
        var info = el('div', { class: 'mfa-info' }, [el('strong', { text: f.name }), el('span', { class: 'hint', text: typeLabel(f.type) + ' · ' + tr('added', { d: fmtD(f.created) }) + (f.last ? ' · ' + tr('used', { d: fmtD(f.last) }) : '') + (f.type === 'wa' && f.rp && f.rp !== location.hostname.replace(/^www\./, '') ? ' · ' + tr('onDomain', { d: f.rp }) : '') })]);
        var rm = btn(tr('remove'), async function () {
          if (!window.confirm(tr(d.factors.length === 1 ? 'removeLast' : 'removeC'))) return;
          try { state.data = await call('acc_mfa_remove', { id: f.id }); state.data.orgRequired = d.orgRequired; draw(); } catch (e) { fail(e); }
        });
        box.appendChild(el('div', { class: 'mfa-item' }, [info, rm]));
      });
      if (on) {
        box.appendChild(el('p', { class: 'hint', text: tr('codesLeft', { n: d.backup }) }));
        box.appendChild(btn(tr('codesNew'), async function () {
          if (!window.confirm(tr('codesNewC'))) return;
          try { var r = await call('acc_mfa_backup'); showCodes(r.codes); } catch (e) { fail(e); }
        }));
      }
      if (d.orgRequired && on) box.appendChild(el('p', { class: 'hint', text: tr('orgReq') }));
      if (d.resetAt && !on) box.appendChild(el('p', { class: 'hint mfa-reset', text: tr('resetNote', { d: fmtD(d.resetAt) }) }));
      box.appendChild(el('h4', { class: 'mfa-sub', text: tr('addH') }));
      if (state.add === 'totp' && state.totp) { drawTotp(); return; }
      if (state.add === 'wa') { drawWa(); return; }
      box.appendChild(el('div', { class: 'row' }, [
        btn(tr('addTotp'), startTotp, 'mfa-primary'),
        btn(tr('addWa'), function () { state.add = 'wa'; draw(); }, 'mfa-primary')
      ]));
    }
    async function startTotp() {
      try { state.totp = await call('acc_mfa_totp_begin'); state.add = 'totp'; draw(); } catch (e) { fail(e); }
    }
    function drawTotp() {
      var t = state.totp;
      var img = el('img', { class: 'mfa-qr', alt: '', width: '200', height: '200', src: t.qr });
      var name = el('input', { type: 'text', id: 'mfaName', maxlength: '40', autocomplete: 'off', value: tr('typeTotp') });
      var code = el('input', { type: 'text', id: 'mfaNewCode', maxlength: '8', inputmode: 'numeric', autocomplete: 'one-time-code' });
      box.appendChild(el('p', { class: 'hint', text: tr('totp1') }));
      box.appendChild(img);
      box.appendChild(el('p', { class: 'hint', text: tr('totpManual') }));
      box.appendChild(el('code', { class: 'mfa-secret', text: t.secret.replace(/(.{4})/g, '$1 ').trim() }));
      box.appendChild(el('label', { class: 'field', for: 'mfaNewCode' }, [el('span', { text: tr('totpCodeL') }), code]));
      box.appendChild(el('label', { class: 'field', for: 'mfaName' }, [el('span', { text: tr('nameL') }), name]));
      box.appendChild(el('div', { class: 'row' }, [
        btn(tr('totpOk'), async function () {
          try {
            var r = await call('acc_mfa_totp_add', { code: code.value.trim(), name: name.value.trim() });
            state.totp = null; state.add = null;
            if (r.codes) showCodes(r.codes); else { state.data = r; load(); }
          } catch (e) { fail(e); code.select(); }
        }, 'btn-accent'),
        btn(tr('cancel'), function () { state.add = null; state.totp = null; draw(); })
      ]));
    }
    function drawWa() {
      if (!waSupported()) { box.appendChild(el('p', { class: 'hint', text: tr('waNo') })); box.appendChild(btn(tr('cancel'), function () { state.add = null; draw(); })); return; }
      var name = el('input', { type: 'text', id: 'mfaName', maxlength: '40', autocomplete: 'off', value: tr('typeWa') });
      box.appendChild(el('p', { class: 'hint', text: tr('waHint') }));
      box.appendChild(el('label', { class: 'field', for: 'mfaName' }, [el('span', { text: tr('nameL') }), name]));
      box.appendChild(el('div', { class: 'row' }, [
        btn(tr('waOk'), async function () {
          try {
            var o = await call('acc_mfa_wa_begin');
            var cred = await navigator.credentials.create(toCreate(o.options));
            var r = cred.response;
            var res = await call('acc_mfa_wa_add', { name: name.value.trim(), clientDataJSON: b64(r.clientDataJSON), attestationObject: b64(r.attestationObject) });
            state.add = null;
            if (res.codes) showCodes(res.codes); else { state.data = res; load(); }
          } catch (e) { if (e && e.code) fail(e); else if (!e || e.name !== 'AbortError') H.toast(tr('errWa')); }
        }, 'btn-accent'),
        btn(tr('cancel'), function () { state.add = null; draw(); })
      ]));
    }
    draw(); load();
    return { reload: load };
  }

  window.TSU_MFA = { challenge: challenge, mount: mount, text: function (host, key, vars) { H = host; return tr(key, vars); } };
  try { document.dispatchEvent(new Event('tsu-mfa-ready')); } catch (e) { /* ignorieren */ }
})();
