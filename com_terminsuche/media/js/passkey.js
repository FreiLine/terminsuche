// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * terminsuche – Anmeldung mit Passkey ohne Passwort (seit 2.133.0). Gegenstück zu admin/src/Core/Passkey.php.
 *
 * Aufgaben (für die Konto-Seite, survey.js):
 *  1. TSU_PK.login(host)        – «Mit Passkey anmelden»: liefert { user, auth, vkRaw, j } wie eine Passwort-Anmeldung.
 *  2. TSU_PK.offer(host)        – einmalige Einladung nach dem Erstellen eines Kontos bzw. beim nächsten Login (Dialog).
 *  3. TSU_PK.mount(host, root)  – Verwaltung in «Mein Konto»: Liste, Umbenennen, Entfernen, Hinzufügen.
 *  4. TSU_PK.sync(host, j)      – nach einer Passwort-Anmeldung den Block «a» prüfen und bei Bedarf erneuern.
 *  5. TSU_PK.authBlob(vkRaw, user, auth) – Block «a» für den Passwortwechsel (acc_password/acc_reset, Feld «pkAuth»).
 *
 * ZERO-KNOWLEDGE (nur im Browser):
 *  - PRF-Ausgabe des Passkeys (Eingabe: SHA-256 von «terminsuche.ch passkey vault v1») → HKDF → Schlüssel W; W verpackt den Tresor-Schlüssel VK («w»).
 *  - HKDF(VK) → Schlüssel K; K verschlüsselt { u: Benutzername, a: Anmelde-Nachweis } («a») und den Namen des Passkeys («n»).
 *  Der Server sieht nur verschlüsselte Blöcke, den öffentlichen Schlüssel und Zeitpunkte. Kein Cookie, kein Storage, keine externen Skripte.
 *
 * Schnittstelle zur Seite (host): { lang(), user(), auth(), vkRaw(), tok(), setTok(t), post(action, body), toast(msg),
 *   seen()?: bool, markSeen()?, settings()?: zu «Mein Konto» wechseln, mfaReload()? }.
 * BROWSER-KOMPATIBILITAET: echte Schaltflächen und <dialog> (Rückfall ohne showModal: offenes Element), keine transform-Effekte,
 * kein backdrop-filter. Firefox, Safari und Chromium gleichrangig; ohne PRF (z. B. ältere Geräte) wird der Passkey zum zweiten Faktor.
 */
(function () {
  'use strict';
  if (window.TSU_PK) return;

  /* ---------- Texte ---------- */
  var D = {
    de: {
      title: 'Passkeys', intro: 'Mit einem Passkey meldest du dich per Fingerabdruck, Gesichtserkennung oder Geräte-PIN an, ohne Passwort. Du kannst mehrere hinzufügen, zum Beispiel für Laptop und Handy.',
      statusOn: 'Anmeldung ohne Passwort aktiv', none: 'Noch kein Passkey eingerichtet.', badge: 'Ohne Passwort', nameless: 'Passkey',
      added: 'Hinzugefügt {d}', used: 'Zuletzt verwendet {d}', onDomain: 'gilt für {d}',
      rename: 'Umbenennen', save: 'Speichern', cancel: 'Abbrechen', remove: 'Entfernen', renameL: 'Neuer Name',
      removeC: 'Passkey «{n}» entfernen? Danach kannst du dich damit nicht mehr anmelden. Lösche ihn auch in deinem Passwortmanager oder in den Geräteeinstellungen.',
      addBtn: 'Passkey hinzufügen', addH: 'Passkey hinzufügen',
      addText: 'Dein Browser oder Passwortmanager fragt gleich nach der Bestätigung. Unterstützt dein Gerät die Anmeldung ohne Passwort, richten wir sie automatisch ein. Sonst schützt der Passkey dein Konto als zweiter Schritt.',
      nameL: 'Name (damit du ihn wiedererkennst)', nameHint: 'Vorschlag aus Gerät und Browser. Der Name wird verschlüsselt gespeichert.', create: 'Passkey erstellen',
      privacy: 'Datenschutz: Der geheime Schlüssel verlässt dein Gerät nie. Wir speichern pro Passkey nur den öffentlichen Schlüssel und eine verschlüsselte Kopie deines Tresor-Schlüssels, die nur dein Passkey öffnen kann.',
      twofaNote: 'Passkeys, die nur als zweiter Schritt dienen, findest du bei der Zwei-Faktor-Authentifizierung.',
      unsupported: 'Dieser Browser unterstützt keine Passkeys.',
      stale: 'Dein Passwort oder deine E-Mail-Adresse wurde geändert. Melde dich einmal mit Passwort an, dann funktionieren deine Passkeys wieder.',
      path: 'Mein Konto › Passkeys',
      dH: 'Schneller anmelden mit Passkey', dP: 'Melde dich künftig mit Fingerabdruck, Gesichtserkennung oder der PIN deines Geräts an, ohne dein Passwort einzutippen.',
      b1h: 'Sicherer als ein Passwort.', b1: 'Ein Passkey lässt sich nicht erraten und funktioniert nicht auf gefälschten Seiten.',
      b2h: 'Zero-Knowledge bleibt.', b2: 'Der geheime Schlüssel bleibt auf deinem Gerät. Wir speichern nur einen öffentlichen Schlüssel.',
      b3h: 'Dein Passwort bleibt gültig', b3: 'als Ersatz, falls du dein Gerät einmal nicht dabeihast.',
      once: 'Diese Frage erscheint nur einmal. Du kannst einen Passkey jederzeit unter {p} einrichten.', later: 'Später', setup: 'Passkey einrichten',
      wH: 'Bestätige auf deinem Gerät', wP: 'Dein Browser oder Passwortmanager öffnet ein eigenes Fenster. Bestätige dort mit Fingerabdruck, Gesichtserkennung oder PIN.', wS: 'Warte auf die Bestätigung …',
      okH: 'Passkey eingerichtet', okP: 'Ab jetzt meldest du dich mit «Mit Passkey anmelden» an. Gib dem Passkey einen Namen, damit du ihn später wiedererkennst.', nameDlg: 'Name des Passkeys', done: 'Fertig',
      fbH: 'Passkey als zweiter Schritt eingerichtet', fbP: 'Dein Gerät oder Passwortmanager unterstützt die Anmeldung ohne Passwort noch nicht. Dein Passkey schützt das Konto darum als zweiter Schritt nach dem Passwort.',
      fbNote: 'Damit ist die Zwei-Faktor-Authentifizierung aktiv. Speichere jetzt deine Wiederherstellungscodes, falls du das Gerät verlierst.', toCodes: 'Weiter zu den Codes',
      errH: 'Der Passkey wurde nicht erstellt', errP: 'Die Bestätigung wurde abgebrochen oder ist abgelaufen. Es wurde nichts gespeichert.', errHint: 'Du kannst es gleich nochmals versuchen oder später unter {p}.', retry: 'Nochmals versuchen',
      laterToast: 'Alles klar. Du findest Passkeys jederzeit unter {p}.', addedT: 'Passkey hinzugefügt.', removedT: 'Passkey entfernt.', savedT: 'Gespeichert.',
      loginBtn: 'Mit Passkey anmelden', or: 'oder mit Passwort', loginWait: 'Bitte bestätige auf deinem Gerät …',
      orgDenied: 'Deine Organisation erlaubt die Anmeldung ohne Passwort mit Passkey nicht. Vorhandene Passkeys ruhen, bis sie wieder erlaubt wird. Du kannst sie weiterhin umbenennen oder entfernen. Passkeys als zweiter Faktor findest du bei der Zwei-Faktor-Authentifizierung.', eOrgDenied: 'Deine Organisation erlaubt die Anmeldung mit Passkey nicht. Melde dich mit Passwort an.',
      eLoginNo: 'Dieser Passkey wurde nicht erkannt. Melde dich mit Passwort an.', eNoPrf: 'Dieser Passkey oder dieses Gerät unterstützt die Anmeldung ohne Passwort nicht. Melde dich mit Passwort an.',
      eStale: 'Dein Passwort oder deine E-Mail-Adresse wurde geändert. Melde dich einmal mit Passwort an, dann funktioniert dein Passkey wieder.',
      eCancel: 'Die Bestätigung wurde abgebrochen oder ist abgelaufen.', eExists: 'Dieser Passkey ist bereits hinzugefügt.', eLimit: 'Du hast die höchste Anzahl Passkeys erreicht.',
      eLocked: 'Zu viele Fehlversuche: Das Konto ist vorübergehend gesperrt. Bitte versuche es später erneut.', eNet: 'Netzwerkfehler. Bitte versuche es erneut.', eGen: 'Das hat nicht geklappt ({c}).', eSession: 'Deine Sitzung ist abgelaufen. Bitte melde dich neu an.'
    },
    ch: {
      title: 'Passkeys', intro: 'Mit eme Passkey meldisch di per Fingerabdruck, Gsichtserkennig oder Gerät-PIN aa, ohni Passwort. Du chasch mehreri zuefüege, zum Bispil für Laptop und Handy.',
      statusOn: 'Aamäldig ohni Passwort aktiv', none: 'No kei Passkey iigrichtet.', badge: 'Ohni Passwort', nameless: 'Passkey',
      added: 'Zuegfüegt {d}', used: 'Zletscht brucht {d}', onDomain: 'gilt für {d}',
      rename: 'Umbenänne', save: 'Speichere', cancel: 'Abbräche', remove: 'Entfärne', renameL: 'Neue Name',
      removeC: 'Passkey «{n}» entfärne? Nachher chasch di nüm demit aamälde. Lösch en au i dim Passwortmanager oder i de Gerät-Iistellige.',
      addBtn: 'Passkey zuefüege', addH: 'Passkey zuefüege',
      addText: 'Din Browser oder Passwortmanager fragt grad nach de Bestätigung. Wenn dis Gerät d Aamäldig ohni Passwort unterstützt, richted mir si automatisch ii. Susch schützt de Passkey dis Konto als zwöite Schritt.',
      nameL: 'Name (damit du en wiedererkennsch)', nameHint: 'Vorschlag us Gerät und Browser. De Name wird verschlüsslet gspeicheret.', create: 'Passkey erstelle',
      privacy: 'Datenschutz: De gheim Schlüssel verlaat dis Gerät nie. Mir speicheret pro Passkey nur de öffentlich Schlüssel und e verschlüsseleti Kopie vo dim Tresor-Schlüssel, wo nur din Passkey cha ufmache.',
      twofaNote: 'Passkeys, wo nur als zwöite Schritt diened, findsch bi de Zwei-Faktor-Authentifizierig.',
      unsupported: 'Dä Browser unterstützt kei Passkeys.',
      stale: 'Dis Passwort oder dini E-Mail-Adrässe isch gänderet worde. Mäld di einisch mit Passwort aa, denn funktioniered dini Passkeys wieder.',
      path: 'Mis Konto › Passkeys',
      dH: 'Schnäller aamälde mit Passkey', dP: 'Mäld di in Zuekunft mit Fingerabdruck, Gsichtserkennig oder de PIN vo dim Gerät aa, ohni dis Passwort iiztippe.',
      b1h: 'Sicherer als es Passwort.', b1: 'En Passkey laat sich nöd errate und funktioniert nöd uf gfälschte Siite.',
      b2h: 'Zero-Knowledge bliibt.', b2: 'De gheim Schlüssel bliibt uf dim Gerät. Mir speicheret nur en öffentliche Schlüssel.',
      b3h: 'Dis Passwort bliibt gültig', b3: 'als Ersatz, falls du dis Gerät emal nöd debii häsch.',
      once: 'Die Frag chunnt nur einisch. Du chasch en Passkey jederziit under {p} iirichte.', later: 'Spöter', setup: 'Passkey iirichte',
      wH: 'Bestätig uf dim Gerät', wP: 'Din Browser oder Passwortmanager macht es eigets Fänster uf. Bestätig det mit Fingerabdruck, Gsichtserkennig oder PIN.', wS: 'Warte uf d Bestätigung …',
      okH: 'Passkey iigrichtet', okP: 'Ab jetzt meldisch di mit «Mit Passkey aamälde» aa. Gib em Passkey en Name, damit du en spöter wiedererkennsch.', nameDlg: 'Name vom Passkey', done: 'Fertig',
      fbH: 'Passkey als zwöite Schritt iigrichtet', fbP: 'Dis Gerät oder din Passwortmanager unterstützt d Aamäldig ohni Passwort no nöd. Din Passkey schützt s Konto drum als zwöite Schritt nach em Passwort.',
      fbNote: 'Demit isch d Zwei-Faktor-Authentifizierig aktiv. Speicher jetzt dini Wiederherstelligscodes, falls du s Gerät verlüürsch.', toCodes: 'Wiiter zu de Codes',
      errH: 'De Passkey isch nöd erstellt worde', errP: 'D Bestätigung isch abbroche worde oder abglaufe. Es isch nüt gspeicheret worde.', errHint: 'Du chasch es grad nomal probiere oder spöter under {p}.', retry: 'Nomal probiere',
      laterToast: 'Alles klar. Du findsch Passkeys jederziit under {p}.', addedT: 'Passkey zuegfüegt.', removedT: 'Passkey entfärnt.', savedT: 'Gspeicheret.',
      loginBtn: 'Mit Passkey aamälde', or: 'oder mit Passwort', loginWait: 'Bitte bestätig uf dim Gerät …',
      orgDenied: 'Dini Organisation erlaubt d Aamäldig ohni Passwort mit Passkey nöd. Vorhandeni Passkeys sind inaktiv, bis es wider erlaubt isch. Du chasch si witerhin umbenänne oder entferne. Passkeys als zweite Faktor findsch bi de Zwei-Faktor-Authentifizierig.', eOrgDenied: 'Dini Organisation erlaubt d Aamäldig mit Passkey nöd. Mäld di mit Passwort aa.',
      eLoginNo: 'Dä Passkey isch nöd erkannt worde. Mäld di mit Passwort aa.', eNoPrf: 'Dä Passkey oder das Gerät unterstützt d Aamäldig ohni Passwort nöd. Mäld di mit Passwort aa.',
      eStale: 'Dis Passwort oder dini E-Mail-Adrässe isch gänderet worde. Mäld di einisch mit Passwort aa, denn funktioniert din Passkey wieder.',
      eCancel: 'D Bestätigung isch abbroche worde oder abglaufe.', eExists: 'Dä Passkey isch scho zuegfüegt.', eLimit: 'Du häsch di höchscht Aazahl Passkeys erreicht.',
      eLocked: 'Z vill Fehlversüech: S Konto isch vorübergehend gsperrt. Bitte probier s spöter nomal.', eNet: 'Netzwerkfehler. Bitte probier s nomal.', eGen: 'Das het nöd klappt ({c}).', eSession: 'Dini Sitzig isch abglaufe. Bitte mäld di neu aa.'
    },
    fr: {
      title: 'Clés d’accès', intro: 'Avec une clé d’accès, tu te connectes par empreinte digitale, reconnaissance faciale ou code PIN de l’appareil, sans mot de passe. Tu peux en ajouter plusieurs, par exemple pour l’ordinateur et le téléphone.',
      statusOn: 'Connexion sans mot de passe active', none: 'Aucune clé d’accès configurée.', badge: 'Sans mot de passe', nameless: 'Clé d’accès',
      added: 'Ajoutée le {d}', used: 'Dernière utilisation le {d}', onDomain: 'valable pour {d}',
      rename: 'Renommer', save: 'Enregistrer', cancel: 'Annuler', remove: 'Supprimer', renameL: 'Nouveau nom',
      removeC: 'Supprimer la clé d’accès «{n}» ? Tu ne pourras plus te connecter avec elle. Supprime-la aussi dans ton gestionnaire de mots de passe ou dans les réglages de l’appareil.',
      addBtn: 'Ajouter une clé d’accès', addH: 'Ajouter une clé d’accès',
      addText: 'Ton navigateur ou ton gestionnaire de mots de passe va demander une confirmation. Si ton appareil prend en charge la connexion sans mot de passe, nous l’activons automatiquement. Sinon, la clé protège ton compte comme deuxième étape.',
      nameL: 'Nom (pour la reconnaître)', nameHint: 'Proposition tirée de l’appareil et du navigateur. Le nom est enregistré chiffré.', create: 'Créer la clé d’accès',
      privacy: 'Protection des données : la clé secrète ne quitte jamais ton appareil. Pour chaque clé d’accès, nous enregistrons uniquement la clé publique et une copie chiffrée de la clé de ton coffre, que seule ta clé d’accès peut ouvrir.',
      twofaNote: 'Les clés d’accès qui servent uniquement de deuxième étape se trouvent dans l’authentification à deux facteurs.',
      unsupported: 'Ce navigateur ne prend pas en charge les clés d’accès.',
      stale: 'Ton mot de passe ou ton adresse e-mail a changé. Connecte-toi une fois avec le mot de passe, puis tes clés d’accès fonctionneront à nouveau.',
      path: 'Mon compte › Clés d’accès',
      dH: 'Se connecter plus vite avec une clé d’accès', dP: 'Connecte-toi désormais par empreinte digitale, reconnaissance faciale ou code PIN de ton appareil, sans taper ton mot de passe.',
      b1h: 'Plus sûr qu’un mot de passe.', b1: 'Une clé d’accès ne peut pas être devinée et ne fonctionne pas sur les faux sites.',
      b2h: 'Le Zero-Knowledge est préservé.', b2: 'La clé secrète reste sur ton appareil. Nous n’enregistrons qu’une clé publique.',
      b3h: 'Ton mot de passe reste valable', b3: 'comme solution de secours si tu n’as pas ton appareil.',
      once: 'Cette question n’apparaît qu’une fois. Tu peux configurer une clé d’accès à tout moment sous {p}.', later: 'Plus tard', setup: 'Configurer une clé d’accès',
      wH: 'Confirme sur ton appareil', wP: 'Ton navigateur ou ton gestionnaire de mots de passe ouvre sa propre fenêtre. Confirme par empreinte digitale, reconnaissance faciale ou code PIN.', wS: 'En attente de la confirmation …',
      okH: 'Clé d’accès configurée', okP: 'Désormais, connecte-toi avec «Se connecter avec une clé d’accès». Donne-lui un nom pour la reconnaître plus tard.', nameDlg: 'Nom de la clé d’accès', done: 'Terminé',
      fbH: 'Clé d’accès configurée comme deuxième étape', fbP: 'Ton appareil ou ton gestionnaire de mots de passe ne prend pas encore en charge la connexion sans mot de passe. Ta clé protège donc le compte comme deuxième étape après le mot de passe.',
      fbNote: 'L’authentification à deux facteurs est maintenant active. Enregistre tes codes de récupération au cas où tu perdrais l’appareil.', toCodes: 'Voir les codes',
      errH: 'La clé d’accès n’a pas été créée', errP: 'La confirmation a été annulée ou a expiré. Rien n’a été enregistré.', errHint: 'Tu peux réessayer maintenant ou plus tard sous {p}.', retry: 'Réessayer',
      laterToast: 'D’accord. Tu trouves les clés d’accès à tout moment sous {p}.', addedT: 'Clé d’accès ajoutée.', removedT: 'Clé d’accès supprimée.', savedT: 'Enregistré.',
      loginBtn: 'Se connecter avec une clé d’accès', or: 'ou avec le mot de passe', loginWait: 'Confirme sur ton appareil …',
      orgDenied: 'Ton organisation n’autorise pas la connexion sans mot de passe avec une clé d’accès. Les clés d’accès existantes sont inactives jusqu’à ce que ce soit de nouveau autorisé. Tu peux toujours les renommer ou les supprimer. Les clés d’accès servant de second facteur se trouvent dans l’authentification à deux facteurs.', eOrgDenied: 'Ton organisation n’autorise pas la connexion avec une clé d’accès. Connecte-toi avec le mot de passe.',
      eLoginNo: 'Cette clé d’accès n’a pas été reconnue. Connecte-toi avec le mot de passe.', eNoPrf: 'Cette clé d’accès ou cet appareil ne prend pas en charge la connexion sans mot de passe. Connecte-toi avec le mot de passe.',
      eStale: 'Ton mot de passe ou ton adresse e-mail a changé. Connecte-toi une fois avec le mot de passe, puis ta clé d’accès fonctionnera à nouveau.',
      eCancel: 'La confirmation a été annulée ou a expiré.', eExists: 'Cette clé d’accès est déjà ajoutée.', eLimit: 'Tu as atteint le nombre maximal de clés d’accès.',
      eLocked: 'Trop de tentatives : le compte est temporairement bloqué. Réessaie plus tard.', eNet: 'Erreur réseau. Réessaie.', eGen: 'Cela n’a pas fonctionné ({c}).', eSession: 'Ta session a expiré. Connecte-toi à nouveau.'
    },
    it: {
      title: 'Passkey', intro: 'Con una passkey accedi con impronta digitale, riconoscimento del volto o PIN del dispositivo, senza password. Puoi aggiungerne più di una, per esempio per computer e telefono.',
      statusOn: 'Accesso senza password attivo', none: 'Nessuna passkey configurata.', badge: 'Senza password', nameless: 'Passkey',
      added: 'Aggiunta il {d}', used: 'Ultimo utilizzo il {d}', onDomain: 'valida per {d}',
      rename: 'Rinomina', save: 'Salva', cancel: 'Annulla', remove: 'Rimuovi', renameL: 'Nuovo nome',
      removeC: 'Rimuovere la passkey «{n}»? Non potrai più accedere con essa. Eliminala anche dal tuo gestore di password o dalle impostazioni del dispositivo.',
      addBtn: 'Aggiungi passkey', addH: 'Aggiungi passkey',
      addText: 'Il browser o il gestore di password ti chiederà una conferma. Se il dispositivo supporta l’accesso senza password, lo attiviamo automaticamente. Altrimenti la passkey protegge il conto come secondo passaggio.',
      nameL: 'Nome (per riconoscerla)', nameHint: 'Proposta da dispositivo e browser. Il nome viene salvato cifrato.', create: 'Crea passkey',
      privacy: 'Protezione dei dati: la chiave segreta non lascia mai il tuo dispositivo. Per ogni passkey salviamo solo la chiave pubblica e una copia cifrata della chiave della tua cassaforte, che solo la tua passkey può aprire.',
      twofaNote: 'Le passkey usate solo come secondo passaggio si trovano nell’autenticazione a due fattori.',
      unsupported: 'Questo browser non supporta le passkey.',
      stale: 'La password o l’indirizzo e-mail è cambiato. Accedi una volta con la password, poi le passkey funzioneranno di nuovo.',
      path: 'Il mio conto › Passkey',
      dH: 'Accedi più in fretta con una passkey', dP: 'D’ora in poi accedi con impronta digitale, riconoscimento del volto o PIN del dispositivo, senza digitare la password.',
      b1h: 'Più sicura di una password.', b1: 'Una passkey non si può indovinare e non funziona sui siti falsi.',
      b2h: 'Lo Zero-Knowledge resta.', b2: 'La chiave segreta resta sul tuo dispositivo. Salviamo solo una chiave pubblica.',
      b3h: 'La password resta valida', b3: 'come riserva, se non hai con te il dispositivo.',
      once: 'Questa domanda appare una sola volta. Puoi configurare una passkey in qualsiasi momento in {p}.', later: 'Più tardi', setup: 'Configura passkey',
      wH: 'Conferma sul dispositivo', wP: 'Il browser o il gestore di password apre una finestra propria. Conferma con impronta digitale, riconoscimento del volto o PIN.', wS: 'In attesa della conferma …',
      okH: 'Passkey configurata', okP: 'D’ora in poi accedi con «Accedi con passkey». Dai un nome alla passkey per riconoscerla in seguito.', nameDlg: 'Nome della passkey', done: 'Fatto',
      fbH: 'Passkey configurata come secondo passaggio', fbP: 'Il dispositivo o il gestore di password non supporta ancora l’accesso senza password. La passkey protegge quindi il conto come secondo passaggio dopo la password.',
      fbNote: 'L’autenticazione a due fattori ora è attiva. Salva i codici di recupero nel caso in cui perdessi il dispositivo.', toCodes: 'Vai ai codici',
      errH: 'La passkey non è stata creata', errP: 'La conferma è stata annullata o è scaduta. Non è stato salvato nulla.', errHint: 'Puoi riprovare subito o più tardi in {p}.', retry: 'Riprova',
      laterToast: 'D’accordo. Trovi le passkey in qualsiasi momento in {p}.', addedT: 'Passkey aggiunta.', removedT: 'Passkey rimossa.', savedT: 'Salvato.',
      loginBtn: 'Accedi con passkey', or: 'o con la password', loginWait: 'Conferma sul dispositivo …',
      orgDenied: 'La tua organizzazione non consente l’accesso senza password con passkey. Le passkey esistenti sono inattive finché non sarà di nuovo consentito. Puoi comunque rinominarle o rimuoverle. Le passkey come secondo fattore si trovano nell’autenticazione a due fattori.', eOrgDenied: 'La tua organizzazione non consente l’accesso con passkey. Accedi con la password.',
      eLoginNo: 'Questa passkey non è stata riconosciuta. Accedi con la password.', eNoPrf: 'Questa passkey o questo dispositivo non supporta l’accesso senza password. Accedi con la password.',
      eStale: 'La password o l’indirizzo e-mail è cambiato. Accedi una volta con la password, poi la passkey funzionerà di nuovo.',
      eCancel: 'La conferma è stata annullata o è scaduta.', eExists: 'Questa passkey è già stata aggiunta.', eLimit: 'Hai raggiunto il numero massimo di passkey.',
      eLocked: 'Troppi tentativi: il conto è bloccato temporaneamente. Riprova più tardi.', eNet: 'Errore di rete. Riprova.', eGen: 'Non ha funzionato ({c}).', eSession: 'La sessione è scaduta. Accedi di nuovo.'
    },
    en: {
      title: 'Passkeys', intro: 'With a passkey you sign in with your fingerprint, face or device PIN, without a password. You can add several, for example for your laptop and phone.',
      statusOn: 'Passwordless sign-in active', none: 'No passkey set up yet.', badge: 'Passwordless', nameless: 'Passkey',
      added: 'Added {d}', used: 'Last used {d}', onDomain: 'valid for {d}',
      rename: 'Rename', save: 'Save', cancel: 'Cancel', remove: 'Remove', renameL: 'New name',
      removeC: 'Remove passkey “{n}”? You will no longer be able to sign in with it. Delete it in your password manager or device settings as well.',
      addBtn: 'Add passkey', addH: 'Add passkey',
      addText: 'Your browser or password manager will ask you to confirm. If your device supports passwordless sign-in, we set it up automatically. Otherwise the passkey protects your account as a second step.',
      nameL: 'Name (so you recognise it)', nameHint: 'Suggested from your device and browser. The name is stored encrypted.', create: 'Create passkey',
      privacy: 'Privacy: the secret key never leaves your device. For each passkey we store only the public key and an encrypted copy of your vault key that only your passkey can open.',
      twofaNote: 'Passkeys used only as a second step are listed under two-factor authentication.',
      unsupported: 'This browser does not support passkeys.',
      stale: 'Your password or email address has changed. Sign in once with your password, then your passkeys will work again.',
      path: 'My account › Passkeys',
      dH: 'Sign in faster with a passkey', dP: 'From now on, sign in with your fingerprint, face or your device PIN instead of typing your password.',
      b1h: 'Safer than a password.', b1: 'A passkey cannot be guessed and does not work on fake websites.',
      b2h: 'Zero-knowledge stays.', b2: 'The secret key stays on your device. We store only a public key.',
      b3h: 'Your password stays valid', b3: 'as a backup if you do not have your device with you.',
      once: 'You will only be asked this once. You can set up a passkey at any time under {p}.', later: 'Later', setup: 'Set up passkey',
      wH: 'Confirm on your device', wP: 'Your browser or password manager opens its own window. Confirm there with your fingerprint, face or PIN.', wS: 'Waiting for confirmation …',
      okH: 'Passkey set up', okP: 'From now on, sign in with “Sign in with passkey”. Give the passkey a name so you recognise it later.', nameDlg: 'Passkey name', done: 'Done',
      fbH: 'Passkey set up as a second step', fbP: 'Your device or password manager does not support passwordless sign-in yet. Your passkey therefore protects your account as a second step after the password.',
      fbNote: 'Two-factor authentication is now active. Save your recovery codes in case you lose the device.', toCodes: 'Continue to the codes',
      errH: 'The passkey was not created', errP: 'The confirmation was cancelled or timed out. Nothing was saved.', errHint: 'You can try again now or later under {p}.', retry: 'Try again',
      laterToast: 'All right. You can find passkeys at any time under {p}.', addedT: 'Passkey added.', removedT: 'Passkey removed.', savedT: 'Saved.',
      loginBtn: 'Sign in with passkey', or: 'or with password', loginWait: 'Please confirm on your device …',
      orgDenied: 'Your organisation does not allow passwordless sign-in with a passkey. Existing passkeys are inactive until it is allowed again. You can still rename or remove them. Passkeys used as a second factor are under two-factor authentication.', eOrgDenied: 'Your organisation does not allow signing in with a passkey. Sign in with your password.',
      eLoginNo: 'This passkey was not recognised. Sign in with your password.', eNoPrf: 'This passkey or device does not support passwordless sign-in. Sign in with your password.',
      eStale: 'Your password or email address has changed. Sign in once with your password, then your passkey will work again.',
      eCancel: 'The confirmation was cancelled or timed out.', eExists: 'This passkey has already been added.', eLimit: 'You have reached the maximum number of passkeys.',
      eLocked: 'Too many failed attempts: the account is temporarily locked. Please try again later.', eNet: 'Network error. Please try again.', eGen: 'That did not work ({c}).', eSession: 'Your session has expired. Please sign in again.'
    }
  };
  var H = null;
  function lg(host) { var l = (host && host.lang && host.lang()) || 'de'; return D[l] ? l : 'de'; }
  function tr(key, vars, host) {
    var s = D[lg(host || H)][key] || D.de[key] || key;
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
  function btn(text, onclick, cls) { return el('button', { type: 'button', class: 'btn ' + (cls || ''), text: text, onclick: onclick }); }
  function icon(paths) { // dekorativ, Strich-Symbol (currentColor)
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('class', 'pk-ic');
    paths.forEach(function (d) { var x; if (d.charAt(0) === 'c') { var a = d.slice(1).split(','); x = document.createElementNS(NS, 'circle'); x.setAttribute('cx', a[0]); x.setAttribute('cy', a[1]); x.setAttribute('r', a[2]); } else if (d.charAt(0) === 'r') { var b = d.slice(1).split(','); x = document.createElementNS(NS, 'rect'); x.setAttribute('x', b[0]); x.setAttribute('y', b[1]); x.setAttribute('width', b[2]); x.setAttribute('height', b[3]); x.setAttribute('rx', '2'); } else { x = document.createElementNS(NS, 'path'); x.setAttribute('d', d); } s.appendChild(x); });
    return s;
  }
  var IC = { key: ['c8,15,4', 'M10.8 12.2 20 3', 'm16 7 3 3', 'm18 5 2 2'], shield: ['M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6z', 'm9 12 2 2 4-4'], lock: ['r4,11,16,10', 'M8 11V7a4 4 0 0 1 8 0v4'], back: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'], check: ['m5 12 5 5 9-10'] };
  function b64(buf) { var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function fmtD(sec) { var d = new Date(sec * 1000); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }
  function supported() { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && navigator.credentials.get && window.crypto && crypto.subtle); }
  function err(code) { var e = new Error(code); e.code = code; return e; }
  function errText(e) {
    var c = e && (e.code || e.name);
    var m = { network: 'eNet', locked: 'eLocked', mfa_limit: 'eLimit', mfa_exists: 'eExists', InvalidStateError: 'eExists', pk_stale: 'eStale', pk_noprf: 'eNoPrf', pk_org_denied: 'eOrgDenied', forbidden: 'eLoginNo',
      NotAllowedError: 'eCancel', AbortError: 'eCancel', mfa_expired: 'eCancel', mfa_required: 'eSession' };
    return m[c] ? tr(m[c]) : tr('eGen', { c: c || '?' });
  }
  /** Vorschlag für den Namen: «Gerät · Browser» (nur lokal, aus dem User-Agent). */
  function suggestName() {
    var u = navigator.userAgent || '', dev = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Macintosh|Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : '';
    var br = /Edg\//.test(u) ? 'Edge' : /Firefox\/|FxiOS/.test(u) ? 'Firefox' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /OPR\//.test(u) ? 'Opera' : /Chrome\/|CriOS/.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : '';
    return [dev, br].filter(Boolean).join(' · ') || tr('nameless');
  }

  /* ---------- Kryptografie (nur im Browser) ---------- */
  var enc = new TextEncoder(), dec = new TextDecoder();
  var AAD_W = enc.encode('tsu1-pkwrap'), AAD_A = enc.encode('tsu1-pkauth'), AAD_N = enc.encode('tsu1-pkname');
  var SALT = null;
  function prfSalt() { return SALT ? Promise.resolve(SALT) : crypto.subtle.digest('SHA-256', enc.encode('terminsuche.ch passkey vault v1')).then(function (h) { SALT = new Uint8Array(h); return SALT; }); }
  function hkdf(raw, info) {
    return crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('tsu1-pk'), info: enc.encode(info) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function seal(key, bytes, aad) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: aad }, key, bytes).then(function (ct) { var o = new Uint8Array(12 + ct.byteLength); o.set(iv); o.set(new Uint8Array(ct), 12); return b64(o); });
  }
  function open(key, blob, aad) { var d = unb64(blob); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: aad }, key, d.slice(12)).then(function (p) { return new Uint8Array(p); }); }
  function authKey(vkRaw) { return hkdf(vkRaw, 'tsu1-pk-auth'); }
  function authBlob(vkRaw, user, auth) { return authKey(vkRaw).then(function (k) { return seal(k, enc.encode(JSON.stringify({ u: user, a: auth })), AAD_A); }); }
  function encName(vkRaw, name) { name = String(name || '').trim().slice(0, 40); if (!name) return Promise.resolve(''); return authKey(vkRaw).then(function (k) { return seal(k, enc.encode(name), AAD_N); }); }
  function decName(vkRaw, blob) { if (!blob) return Promise.resolve(''); return authKey(vkRaw).then(function (k) { return open(k, blob, AAD_N); }).then(function (u) { return dec.decode(u); }, function () { return ''; }); }
  function prfOut(cred) { try { var x = cred.getClientExtensionResults ? cred.getClientExtensionResults() : {}; return { out: x.prf && x.prf.results && x.prf.results.first, enabled: x.prf ? x.prf.enabled : undefined }; } catch (e) { return { out: null }; } }

  function call(host, action, body) {
    return host.post(action, Object.assign({ user: host.user(), auth: host.auth(), mfaTok: host.tok() || undefined }, body || {})).then(function (r) {
      if (r && r.mfaTok) host.setTok(r.mfaTok);
      return r;
    });
  }

  /**
   * Einrichten: Optionen holen, Passkey mit PRF erstellen. Ohne PRF-Ergebnis bei der Erstellung, aber mit «enabled», wird die PRF-Ausgabe
   * mit einer zweiten Bestätigung geholt (Chromium ältere Stände, Windows Hello). Ohne PRF → als zweiter Faktor (mode «2fa»).
   * @return Promise<{mode:'prf'|'2fa', res:object}>
   */
  function create(host, name) {
    var salt, cred, pub;
    return prfSalt().then(function (s) { salt = s; return call(host, 'acc_pk_begin'); }).then(function (o) {
      pub = o.options.publicKey;
      pub.challenge = unb64(pub.challenge); pub.user.id = unb64(pub.user.id);
      (pub.excludeCredentials || []).forEach(function (c) { c.id = unb64(c.id); });
      pub.extensions = { prf: { eval: { first: salt } } };
      return navigator.credentials.create({ publicKey: pub });
    }).then(function (c) {
      cred = c; var p = prfOut(c);
      if (p.out || p.enabled !== true) return p.out || null;
      // BROWSER-KOMPATIBILITAET: PRF bei der Erstellung nur «enabled» → Ausgabe mit einer Anmeldung desselben Passkeys holen (Challenge ohne Serverbedeutung)
      return navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: pub.rp.id, allowCredentials: [{ type: 'public-key', id: c.rawId }], userVerification: 'required', timeout: 120000, extensions: { prf: { eval: { first: salt } } } } })
        .then(function (g) { return prfOut(g).out || null; });
    }).then(function (out) {
      var r = cred.response, base = { clientDataJSON: b64(r.clientDataJSON), attestationObject: b64(r.attestationObject) };
      if (!out) return call(host, 'acc_pk_add', Object.assign(base, { mode: '2fa', name: String(name || '').trim().slice(0, 40) || tr('nameless') })).then(function (res) { return { mode: '2fa', res: res }; });
      var vk = host.vkRaw();
      return hkdf(new Uint8Array(out), 'tsu1-pk-wrap').then(function (wk) {
        return Promise.all([seal(wk, vk, AAD_W), authBlob(vk, host.user(), host.auth()), encName(vk, name)]);
      }).then(function (x) {
        return call(host, 'acc_pk_add', Object.assign(base, { mode: 'prf', w: x[0], a: x[1], n: x[2] }));
      }).then(function (res) { return { mode: 'prf', res: res }; });
    });
  }

  /* ===================================================================== Anmelden */
  /** @return Promise<{user, auth, vkRaw, j}>; Fehler mit code (pk_noprf, pk_stale, forbidden, NotAllowedError …) */
  function login(host) {
    H = host;
    if (!supported()) return Promise.reject(err('pk_unsupported'));
    var o, out, cred;
    return Promise.all([host.post('acc_pk_options', {}), prfSalt()]).then(function (x) {
      o = x[0]; var p = o.options.publicKey;
      p.challenge = unb64(p.challenge); p.extensions = { prf: { eval: { first: x[1] } } };
      return navigator.credentials.get({ publicKey: p });
    }).then(function (c) {
      cred = c; out = prfOut(c).out;
      if (!out) throw err('pk_noprf');
      var r = c.response;
      return host.post('acc_pk_login', { ch: o.ch, id: b64(c.rawId), clientDataJSON: b64(r.clientDataJSON), authenticatorData: b64(r.authenticatorData), signature: b64(r.signature), userHandle: r.userHandle ? b64(r.userHandle) : '' });
    }).then(function (j) {
      return hkdf(new Uint8Array(out), 'tsu1-pk-wrap').then(function (wk) { return open(wk, j.w, AAD_W); }).then(function (vkRaw) {
        return authKey(vkRaw).then(function (k) { return open(k, j.a, AAD_A); }).then(function (u) {
          var x = JSON.parse(dec.decode(u));
          if (!x || typeof x.u !== 'string' || typeof x.a !== 'string') throw err('pk_stale');
          return { user: x.u, auth: x.a, vkRaw: vkRaw, j: j };
        });
      });
    });
  }

  /** Nach einer Passwort-Anmeldung: Block «a» prüfen; stimmt er nicht (Passwort/Adresse geändert), neu verschlüsseln und speichern. */
  function sync(host, j) {
    if (!j || !j.pk || !host.vkRaw()) return Promise.resolve(false);
    var vk = host.vkRaw(), user = host.user(), auth = host.auth();
    var same = j.pka ? authKey(vk).then(function (k) { return open(k, j.pka, AAD_A); }).then(function (u) { var x = JSON.parse(dec.decode(u)); return x && x.u === user && x.a === auth; }, function () { return false; }) : Promise.resolve(false);
    return same.then(function (ok) {
      if (ok) return false;
      return authBlob(vk, user, auth).then(function (a) { return call(host, 'acc_pk_sync', { a: a }); }).then(function () { return true; }, function () { return false; });
    });
  }

  /* ===================================================================== Wiederherstellungscodes (Rückfall 2FA) */
  function codesView(host, codes, onDone) {
    var M = window.TSU_MFA, t = function (k, v) { return M ? M.text(host, k, v) : k; };
    var box = el('div', { class: 'mfa-codes pk-codes' }, [el('h3', { class: 'pk-h3', text: t('codesH') }), el('p', { class: 'hint', text: t('codesInfo') }), el('pre', { class: 'mfa-codelist', text: codes.join('\n') })]);
    box.appendChild(el('div', { class: 'pk-acts' }, [
      btn(t('codesCopy'), function () { navigator.clipboard.writeText(codes.join('\n')).then(function () { host.toast(t('copied')); }, function () {}); }),
      btn(t('codesDl'), function () {
        var blob = new Blob([t('codesFile', { user: host.user(), codes: codes.join('\n') })], { type: 'text/plain;charset=utf-8' });
        var a = el('a', { href: URL.createObjectURL(blob), download: 'terminsuche-2fa-wiederherstellungscodes.txt' }); document.body.appendChild(a); a.click(); a.remove();
      }),
      btn(t('codesDone'), onDone, 'btn-accent')
    ]));
    return box;
  }

  /* ===================================================================== Einmaliger Dialog */
  /* Seit 2.134.0: Vorabprüfung – verbietet eine Organisation die Anmeldung ohne Passwort, erscheint die Einladung nicht und gilt NICHT als gesehen
     (sie kommt später, falls die Organisation Passkeys wieder erlaubt). Bei einem Fehler der Prüfung erscheint sie ebenfalls nicht. */
  function offer(host) {
    H = host;
    if (!supported() || typeof HTMLDialogElement === 'undefined') return Promise.resolve(false);
    return call(host, 'acc_pk_list').then(function (r) { return r && r.orgDenied ? false : offerDialog(host); }, function () { return false; });
  }
  function offerDialog(host) {
    if (host.markSeen) { try { host.markSeen(); } catch (e) { /* ignorieren */ } } // gilt als gesehen, sobald er erscheint (einmalig, kontoweit)
    return new Promise(function (resolve) {
      var back = document.activeElement, done = false, created = null;
      var d = el('dialog', { class: 'mfa-dlg pk-dlg', 'aria-labelledby': 'pkDlgH' });
      var live = el('div', { class: 'pk-dlg-in' });
      d.appendChild(live); document.body.appendChild(d);
      function end(v) { if (done) return; done = true; try { d.close(); } catch (e) {} d.remove(); try { if (back && back.focus) back.focus(); } catch (e) {} resolve(v); }
      function later() { end(false); host.toast(tr('laterToast', { p: tr('path') })); }
      function head(ic, cls, h) { return [el('div', { class: 'pk-badge ' + (cls || '') }, [icon(ic)]), el('h2', { id: 'pkDlgH', text: h })]; }
      function acts(list) { return el('div', { class: 'pk-acts pk-acts-end' }, list); }
      function show(kids, focus) { live.textContent = ''; kids.forEach(function (k) { if (k) live.appendChild(k); }); setTimeout(function () { var f = focus || live.querySelector('.btn-accent') || live.querySelector('button'); if (f) f.focus(); }, 30); }
      function offerView() {
        var li = function (ic, h, p) { return el('li', {}, [icon(ic), el('span', {}, [el('strong', { text: h }), ' ' + p])]); };
        show(head(IC.key, '', tr('dH')).concat([
          el('p', { class: 'pk-lead', text: tr('dP') }),
          el('ul', { class: 'pk-points' }, [li(IC.shield, tr('b1h'), tr('b1')), li(IC.lock, tr('b2h'), tr('b2')), li(IC.back, tr('b3h'), tr('b3'))]),
          el('p', { class: 'pk-note', text: tr('once', { p: tr('path') }) }),
          acts([btn(tr('later'), later), btn(tr('setup'), start, 'btn-accent')])
        ]));
      }
      function waitView() {
        show([el('h2', { id: 'pkDlgH', text: tr('wH') }), el('p', { class: 'pk-lead', text: tr('wP') }),
          el('p', { class: 'pk-wait', role: 'status', text: tr('wS') })], d);
      }
      function start() {
        waitView();
        create(host, suggestName()).then(function (r) {
          created = r;
          if (r.mode === 'prf') return okView(r.res);
          if (host.mfaReload) { try { host.mfaReload(); } catch (e) {} }
          fbView(r.res);
        }, function (e) { errView(e); });
      }
      function okView(res) {
        var p = res && res.passkeys ? res.passkeys[res.passkeys.length - 1] : null;
        var inp = el('input', { type: 'text', id: 'pkDlgName', maxlength: '40', autocomplete: 'off', value: suggestName() });
        show(head(IC.check, 'pk-badge-ok', tr('okH')).concat([el('p', { class: 'pk-lead', text: tr('okP') }),
          el('label', { class: 'field', for: 'pkDlgName' }, [el('span', { text: tr('nameDlg') }), inp]),
          acts([btn(tr('done'), function () {
            var nm = inp.value.trim();
            if (!p || !nm || nm === suggestName()) { host.toast(tr('addedT')); return end(true); }
            encName(host.vkRaw(), nm).then(function (n) { return call(host, 'acc_pk_rename', { id: p.id, n: n }); }).then(function () { host.toast(tr('addedT')); end(true); }, function () { end(true); });
          }, 'btn-accent')])]), inp);
      }
      function fbView(res) {
        show(head(IC.shield, 'pk-badge-ok', tr('fbH')).concat([el('p', { class: 'pk-lead', text: tr('fbP') }),
          res && res.codes ? el('p', { class: 'pk-note', text: tr('fbNote') }) : null,
          acts([btn(res && res.codes ? tr('toCodes') : tr('done'), function () {
            if (!res || !res.codes) return end(true);
            show([codesView(host, res.codes, function () { end(true); })]);
          }, 'btn-accent')])]));
      }
      function errView(e) {
        var cancelled = e && (e.name === 'NotAllowedError' || e.name === 'AbortError');
        show([el('h2', { id: 'pkDlgH', text: tr('errH') }),
          el('p', { class: 'pk-err', role: 'alert', text: cancelled ? tr('errP') : errText(e) }),
          el('p', { class: 'hint', text: tr('errHint', { p: tr('path') }) }),
          acts([btn(tr('later'), later), btn(tr('retry'), start, 'btn-accent')])]);
      }
      d.addEventListener('cancel', function (e) { e.preventDefault(); if (live.querySelector('.pk-wait')) return; if (created) return end(true); later(); }); // Esc = «Später» (während des Wartens: Browser-Fenster zuerst)
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
      offerView();
    });
  }

  /* ===================================================================== Verwaltung in «Mein Konto» */
  function mount(host, root) {
    H = host; root.textContent = '';
    var st = { data: null, names: {}, add: false, edit: '', codes: null, busy: false };
    var box = el('section', { class: 'panel pk-box', id: 'passkeys', 'aria-labelledby': 'pkH' });
    root.appendChild(box);
    function fail(e) { host.toast(errText(e)); }
    function load() {
      return call(host, 'acc_pk_list').then(function (r) {
        st.data = r;
        return Promise.all((r.passkeys || []).map(function (p) { return decName(host.vkRaw(), p.n).then(function (n) { st.names[p.id] = n || tr('nameless'); }); }));
      }, function (e) { st.data = { passkeys: [], err: true }; if (e && e.code !== 'demo') fail(e); }).then(draw);
    }
    function draw() {
      box.textContent = '';
      var d = st.data, list = d && d.passkeys || [];
      var top = el('div', { class: 'pk-top' }, [el('h3', { id: 'pkH', class: 'pk-h3', text: tr('title') })]);
      if (list.length) top.appendChild(el('span', { class: 'pk-pill pk-pill-on', text: tr('statusOn') }));
      box.appendChild(top);
      box.appendChild(el('p', { class: 'hint', text: tr('intro') }));
      if (!d) return;
      if (st.codes) { box.appendChild(codesView(host, st.codes, function () { st.codes = null; load(); })); return; }
      if (d.stale) box.appendChild(el('p', { class: 'warn pk-stale', text: tr('stale') }));
      if (!list.length) box.appendChild(el('p', { class: 'hint', text: tr('none') }));
      else box.appendChild(el('ul', { class: 'pk-list' }, list.map(item)));
      // Seit 2.134.0: Verbietet eine Organisation die Anmeldung ohne Passwort, gibt es nur Hinweis, Umbenennen und Entfernen (kein Hinzufügen).
      if (d.orgDenied) { box.appendChild(el('p', { class: 'warn pk-denied', role: 'status', text: tr('orgDenied') })); return; }
      if (!supported()) box.appendChild(el('p', { class: 'hint', text: tr('unsupported') }));
      else if (st.add) box.appendChild(addPanel());
      else box.appendChild(el('div', { class: 'pk-acts' }, [btn(tr('addBtn'), function () { st.add = true; draw(); var f = box.querySelector('#pkNewName'); if (f) f.focus(); }, 'btn-accent')]));
      box.appendChild(el('p', { class: 'pk-privacy', text: tr('privacy') }));
      box.appendChild(el('p', { class: 'hint', text: tr('twofaNote') }));
    }
    function item(p) {
      var name = st.names[p.id] || tr('nameless');
      var here = location.hostname.replace(/^www\./, '');
      var meta = tr('added', { d: fmtD(p.created) }) + (p.last ? ' · ' + tr('used', { d: fmtD(p.last) }) : '') + (p.rp && p.rp !== here ? ' · ' + tr('onDomain', { d: p.rp }) : '');
      if (st.edit === p.id) {
        var inp = el('input', { type: 'text', id: 'pkRen', maxlength: '40', autocomplete: 'off', value: name });
        var save = function () {
          var nm = inp.value.trim(); if (!nm) return inp.focus();
          encName(host.vkRaw(), nm).then(function (n) { return call(host, 'acc_pk_rename', { id: p.id, n: n }); }).then(function () { st.edit = ''; st.names[p.id] = nm; host.toast(tr('savedT')); draw(); }, fail);
        };
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') { e.preventDefault(); st.edit = ''; draw(); } });
        setTimeout(function () { inp.focus(); inp.select(); }, 30);
        return el('li', { class: 'pk-item' }, [el('label', { class: 'field pk-ren', for: 'pkRen' }, [el('span', { text: tr('renameL') }), inp]),
          el('div', { class: 'pk-acts' }, [btn(tr('save'), save, 'btn-accent'), btn(tr('cancel'), function () { st.edit = ''; draw(); })])]);
      }
      return el('li', { class: 'pk-item' }, [
        el('div', { class: 'pk-info' }, [el('div', { class: 'pk-name' }, [el('strong', { text: name }), el('span', { class: 'pk-pill', text: tr('badge') })]), el('span', { class: 'hint', text: meta })]),
        el('div', { class: 'pk-acts' }, [
          btn(tr('rename'), function () { st.edit = p.id; draw(); }),
          btn(tr('remove'), function () {
            var ask = window.TSU_CONFIRM ? TSU_CONFIRM(tr('removeC', { n: name }), { ok: tr('remove'), cancel: tr('cancel') }) : Promise.resolve(window.confirm(tr('removeC', { n: name })));
            ask.then(function (yes) { if (!yes) return; return call(host, 'acc_pk_remove', { id: p.id }).then(function () { host.toast(tr('removedT')); return load(); }, fail); });
          }, 'btn-danger')
        ])
      ]);
    }
    function addPanel() {
      var inp = el('input', { type: 'text', id: 'pkNewName', maxlength: '40', autocomplete: 'off', value: suggestName(), 'aria-describedby': 'pkNewHint' });
      var go = btn(tr('create'), function () {
        if (st.busy) return; st.busy = true; go.disabled = true; wait.hidden = false;
        create(host, inp.value).then(function (r) {
          st.busy = false; st.add = false;
          if (r.mode === '2fa') { if (host.mfaReload) { try { host.mfaReload(); } catch (e) {} } host.toast(tr('fbH')); if (r.res && r.res.codes) { st.codes = r.res.codes; draw(); return; } return load(); }
          host.toast(tr('addedT')); return load();
        }, function (e) { st.busy = false; go.disabled = false; wait.hidden = true; host.toast(e && (e.name === 'NotAllowedError' || e.name === 'AbortError') ? tr('errP') : errText(e)); });
      }, 'btn-accent');
      var wait = el('p', { class: 'pk-wait', role: 'status', hidden: true, text: tr('wS') });
      return el('div', { class: 'pk-add' }, [el('h4', { class: 'pk-h4', text: tr('addH') }), el('p', { class: 'hint', text: tr('addText') }),
        el('label', { class: 'field', for: 'pkNewName' }, [el('span', { text: tr('nameL') }), inp]), el('p', { class: 'hint pk-fine', id: 'pkNewHint', text: tr('nameHint') }),
        wait, el('div', { class: 'pk-acts' }, [go, btn(tr('cancel'), function () { st.add = false; draw(); })])]);
    }
    draw(); load();
    return { reload: load };
  }

  /* ===================================================================== Knopf auf der Anmeldeseite */
  /** Fügt «Mit Passkey anmelden» und die Trennlinie oben ins Formular ein (nur mit Passkey-fähigem Browser). onClick erhält den Knopf. */
  function loginButton(host, form, onClick) {
    H = host;
    if (!form || !supported() || form.querySelector('.pk-login')) return null;
    var b = el('button', { type: 'button', class: 'btn btn-accent pk-login' }, [icon(IC.key), el('span', { text: tr('loginBtn') })]);
    b.addEventListener('click', function () { onClick(b); });
    var wrap = el('div', { class: 'pk-login-wrap' }, [b, el('p', { class: 'pk-or', text: tr('or') })]);
    form.insertBefore(wrap, form.firstChild);
    return { button: b, relabel: function () { b.lastChild.textContent = tr('loginBtn'); wrap.lastChild.textContent = tr('or'); } };
  }

  window.TSU_PK = { supported: supported, login: login, offer: offer, mount: mount, sync: sync, authBlob: authBlob, loginButton: loginButton,
    text: function (host, key, vars) { return tr(key, vars, host); }, errText: function (host, e) { H = host; return errText(e); } };
  try { document.dispatchEvent(new Event('tsu-pk-ready')); } catch (e) { /* ignorieren */ }
})();
