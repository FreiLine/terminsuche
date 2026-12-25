// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 FreiLine GmbH
/**
 * terminsuche – Organisation (Plan «Organisation», seit 2.46.0).
 *
 * Teams mit eigenen verschlüsselten Tresoren (Ordner + Umfrage-Links). Alles Fachliche (Namen, Ordner, Links) wird im BROWSER
 * verschlüsselt (AES-256-GCM). Der Teamschlüssel wird pro Mitglied mit dessen öffentlichem ECDH-Schlüssel (P-256) verpackt;
 * der private Schlüssel liegt im verschlüsselten Konto-Tresor des Mitglieds (Feld «ecdh»), der Organisationsschlüssel des Admins
 * ebenfalls dort (Feld «org»). Der Server kennt nur zufällige IDs, die Zuordnung Mitglied ↔ Team und verschlüsselte Blöcke.
 *
 * Schnittstelle zur Seite (host): { lang(), user(), auth(), post(action, body), getPrefs(), setPrefs(fn), toast(msg),
 *   adminUrl(entry), entryFromLink(text)?, accountUrl() }. Die Seiten (survey.js, termin.js) liefern diese Funktionen.
 * Keine Cookies, keine externen Skripte, alle Ausgaben über textContent.
 *
 * BACKWARD COMPATIBILITY: Der bisherige Team-Bereich (team.js, Einladungslink) bleibt unverändert; Konten ohne Organisation
 * sehen nur einen eingeklappten Hinweis. Neue, optionale Tresorfelder «ecdh» und «org» – ältere Tresore bleiben gültig.
 */
(function () {
  'use strict';
  if (window.TSU_ORG) return;

  var enc = new TextEncoder(), dec = new TextDecoder();
  var AAD_TEAM = enc.encode('tsu-org-team'), AAD_ORG = enc.encode('tsu-org-vault'), AAD_TK = enc.encode('tsu-org-tk'), INFO = enc.encode('tsu-org-wrap');
  var INV_KEY = 'tsu_org_inv';

  /* ---------- Texte ---------- */
  var D = {
    de: {
      pkOpt: 'Anmeldung mit Passkey ohne Passwort zulassen', pkOptHint: 'Ausgeschaltet melden sich alle Mitglieder nur noch mit Passwort (und 2FA) an. Das gilt für das ganze Konto jedes Mitglieds, auch wenn eine andere Organisation Passkeys erlaubt. Vorhandene Passkeys bleiben gespeichert, ruhen aber. Passkeys als zweiter Faktor (2FA) bleiben möglich.', pkUpdate: 'Dafür fehlt die Datenbank-Aktualisierung (Version 2.134.0). Bitte den Betreiber informieren.',
      mfaOpt: '2FA für alle Mitglieder verlangen', mfaOptHint: 'Mitglieder ohne 2FA sehen die Teams erst, nachdem sie in ihrem Konto die 2FA eingerichtet haben. Du brauchst dafür selbst eine aktive 2FA.', mfaOn: '2FA aktiv', mfaOff: '2FA fehlt', mfaBanner: 'Deine Organisation verlangt die Zwei-Faktor-Authentifizierung (2FA). Richte sie in deinem Konto ein – danach siehst du die Teams.', mfaGoto: 'Zur 2FA-Einrichtung', errMfaFirst: 'Richte zuerst selbst die 2FA in deinem Konto ein.', mfaSaved: 'Gespeichert.', mReset: '2FA zurücksetzen', mResetC: 'Die 2FA von «{n}» jetzt zurücksetzen? Die Person kann sich danach nur noch mit dem Passwort anmelden und muss die 2FA neu einrichten, um die Teams wieder zu sehen. Passwort und Daten bleiben unverändert.', mResetDone: '2FA zurückgesetzt.', errMfaNotReq: 'Das Zurücksetzen ist nur möglich, solange die 2FA-Pflicht eingeschaltet ist.',
      title: 'Organisation', intro: 'Mit dem Organisationsplan bildest du Teams: Mitglieder sehen nur die Umfragen ihrer Teams und ordnen sie in Ordnern.',
      privacy: 'Der Server kennt die Zuordnung (wer in welchem Team ist), aber keine Namen, Ordner oder Links – alles andere ist verschlüsselt.',
      setupH: 'Organisation einrichten', licL: 'Lizenzschlüssel (Plan «Organisation»)', setupBtn: 'Organisation erstellen',
      // Seit 2.128.0: Verwaltungscode
      admL: 'Verwaltungscode', admHint: 'Zum Einrichten braucht es zusätzlich den Verwaltungscode. Du findest ihn in der E-Mail mit dem Lizenzschlüssel; er stellt sicher, dass nur der Käufer die Organisation anlegt.', errAdmReq: 'Gib den Verwaltungscode ein (aus der E-Mail mit dem Lizenzschlüssel).', errAdmBad: 'Der Verwaltungscode stimmt nicht.', errAdmKey: 'Das ist der Lizenzschlüssel. Gib den Verwaltungscode ein (Vierergruppen, XXXX-XXXX-XXXX-XXXX-XXXX).', errAdmMissing: 'Für diese Lizenz gibt es noch keinen Verwaltungscode. Lass ihn auf der Premium-Seite unter «Mein Abo» an die Rechnungsadresse senden.',
      setupHint: 'Dein Konto wird Admin der Organisation. Du erstellst Teams und lädst Mitglieder ein.',
      invBanner: 'Du wurdest zu einer Organisation eingeladen.', invBtn: 'Der Organisation beitreten', invLogin: 'Du wurdest zu einer Organisation eingeladen. Erstelle dein Konto, um beizutreten. Falls du bereits registriert bist, melde dich mit deinem bestehenden Konto an – danach kannst du beitreten.', invH: 'Du wurdest zu einer Organisation eingeladen', invP: 'So trittst du bei:', invS1b: 'Konto erstellen', invS1r: ' (Registerkarte «Konto erstellen» unten) – oder anmelden, falls du schon ein Konto hast.', invS2b: '«Der Organisation beitreten»', invS2r: ' anklicken. Danach siehst du die Team-Ablage deiner Organisation.',
      invBad: 'Die Einladung ist ungültig oder abgelaufen.', joined: 'Du bist der Organisation beigetreten.', setupDone: 'Organisation erstellt.',
      tabWork: 'Team-Ablage', tabAdmin: 'Verwaltung', newBtn: 'Neu', teamL: 'Team', teamsH: 'Teams', tmMenu: 'Position von «{n}» ändern', tmUp: '↑ Nach oben', tmDown: '↓ Nach unten', tmTop: 'An den Anfang', tmMoved: '«{n}» verschoben', tmHint: 'Die Reihenfolge gilt nur für dein Konto.', noTeams: 'Du bist noch keinem Team zugeordnet. Der Admin der Organisation weist dich einem Team zu.',
      noTeamsAdmin: 'Erstelle zuerst ein Team unter «Verwaltung».', folders: 'Ordner', fAll: 'Alle', fNone: 'Ohne Ordner', fNew: 'Neuer Ordner', fName: 'Ordnername', fCreate: 'Ordner erstellen',
      fRename: 'Ordner umbenennen', fDelete: 'Ordner löschen', fDeleteC: 'Ordner «{n}» löschen? Die Umfragen bleiben im Team (ohne Ordner).',
      emptyItems: 'Noch keine Umfragen hier.', openBtn: 'Öffnen', move: 'Ordner', removeItem: 'Aus dem Team entfernen', removeC: 'Aus dem Team entfernen? Die Umfrage selbst bleibt bestehen.',
      kindTermin: 'Terminsuche', kindSurvey: 'Umfrage', addedOn: 'Hinzugefügt {d}', expired: 'abgelaufen',
      addLinkH: 'Umfrage per Admin-Link hinzufügen', addLinkPh: 'Admin-Link der Umfrage', addLinkBtn: 'Hinzufügen', errLinkFormat: 'Das ist kein gültiger Admin-Link.',
      teamsH: 'Teams', teamName: 'Teamname', teamCreate: 'Team erstellen', teamRename: 'Umbenennen', teamDelete: 'Team löschen',
      teamDeleteC: 'Team «{n}» löschen? Die Liste und die Ordner des Teams gehen verloren, die Umfragen selbst bleiben bestehen.',
      membersH: 'Mitglieder', noMembers: 'Noch keine Mitglieder eingeladen.', inviteH: 'Mitglied einladen', inviteName: 'Name (freiwillig, nur für dich sichtbar)', inviteBtn: 'Einladung erstellen',
      // Seit 2.61.0: Einladung per E-Mail (freiwillig)
      inviteMail: 'E-Mail der Person (freiwillig)', inviteMailHint: 'Mit E-Mail-Adresse senden wir der Person den Einladungslink automatisch. Die Adresse wird nicht gespeichert; der Einladungslink (samt verschlüsseltem Teamzugang) läuft dafür einmal kurz über unseren Server und wird nicht gespeichert. Ohne Adresse erhältst du nur den Link zum Weitergeben. Ohne Namen zeigen wir dir die Adresse als Bezeichnung – verschlüsselt, nur für dich lesbar.', inviteMailLang: 'Sprache der E-Mail', inviteSent: 'Einladung per E-Mail gesendet.', inviteMailFailed: 'Die E-Mail konnte nicht gesendet werden. Die Einladung ist gültig – gib den Link unten selbst weiter.', mSendMail: 'Per E-Mail senden', mSendMailPrompt: 'E-Mail-Adresse der eingeladenen Person (ein neuer Link wird erzeugt, der alte wird ungültig):', errMail: 'Bitte eine gültige E-Mail-Adresse eingeben.', errMailOff: 'Der E-Mail-Versand ist auf diesem Server nicht verfügbar.', errRate: 'Zu viele Versuche. Bitte warte einen Moment.',
      inviteLink: 'Einladungslink', inviteInfo: 'Gültig 14 Tage. Wer den Link hat, kann beitreten – nur an die vorgesehene Person senden.', copy: 'Kopieren', copied: 'Kopiert.',
      stActive: 'Aktiv', stInv: 'Eingeladen (bis {d})', stInvExp: 'Einladung abgelaufen', roleAdmin: 'Admin', mRemove: 'Entfernen', mRemoveC: '«{n}» aus der Organisation entfernen? {n} sieht danach keine Teams und Ablagen dieser Organisation mehr. Admin-Links, die {n} bereits kopiert oder gespeichert hat, funktionieren aber weiter – diese lassen sich nicht sperren.',
      mRename: 'Name ändern', mNewLink: 'Neuer Link', mTeams: 'Teams', teamLabel: 'Name', orgDelete: 'Organisation löschen', orgDeleteC: 'Die ganze Organisation mit allen Teams, Ordnern und Zuordnungen löschen? Die Umfragen selbst bleiben bestehen.',
      saveH: 'Im Team-Bereich speichern', saveBtn: 'Speichern', moveBtn: 'Verschieben', curIn: 'Aktuell abgelegt in: {n}', saved: 'Im Team «{n}» gespeichert.', licInactive: 'Die Lizenz der Organisation ist nicht aktiv: Änderungen sind gesperrt, Lesen bleibt möglich.',
      errNet: 'Netzwerkfehler. Bitte erneut versuchen.', errGeneric: 'Das hat nicht geklappt ({c}).', errPlan: 'Dieser Lizenzschlüssel gehört nicht zum Plan «Organisation».', errKey: 'Lizenzschlüssel unbekannt.',
      errLic: 'Die Lizenz ist nicht aktiv.', errMember: 'Dieses Konto gehört bereits zu einer Organisation.', errExists: 'Für diese Lizenz besteht bereits eine Organisation.', errFull: 'Der Speicher des Teams ist voll.',
      errOrgKey: 'Der Organisationsschlüssel fehlt in diesem Konto. Bitte mit dem Admin-Konto anmelden, das die Organisation erstellt hat.', errTeamKey: 'Der Teamschlüssel für dein Konto fehlt. Bitte den Admin, dich dem Team erneut zuzuweisen.',
      errAdminDel: 'Dieses Konto ist Admin einer Organisation. Bitte zuerst die Organisation löschen.', loading: 'Wird geladen …', members: 'Mitglieder', adminYou: 'Admin (du)'
    },
    ch: {
      pkOpt: 'Aamäldig mit Passkey ohni Passwort zuelah', pkOptHint: 'Usgschaltet mäldet sich alli Mitgliider nume no mit Passwort (und 2FA) aa. Das gilt für s ganze Konto vo jedem Mitglid, au wenn en andere Organisation Passkeys erlaubt. Vorhandeni Passkeys blibed gspeicheret, sind aber inaktiv. Passkeys als zweite Faktor (2FA) blibed möglich.', pkUpdate: 'Dafür fählt d Datebank-Aktualisierig (Version 2.134.0). Bitte de Betreiber informiere.',
      mfaOpt: '2FA für alli Mitgliider verlange', mfaOptHint: 'Mitgliider ohni 2FA gsehnd d Teams erscht, nachdem si i irem Konto d 2FA iigrichtet händ. Du bruuchsch dafür sälber e aktivi 2FA.', mfaOn: '2FA aktiv', mfaOff: '2FA fählt', mfaBanner: 'Dini Organisation verlangt d Zwei-Faktor-Authentifizierig (2FA). Richt si i dim Konto ii – nachher gsehsch d Teams.', mfaGoto: 'Zur 2FA-Iirichtig', errMfaFirst: 'Richt zerscht sälber d 2FA i dim Konto ii.', mfaSaved: 'Gspeicheret.', mReset: '2FA zruggsetze', mResetC: 'D 2FA vo «{n}» jetzt zruggsetze? D Person cha sich nachher nume no mit em Passwort aamälde und muess d 2FA neu iirichte, zum d Teams wider gseh. Passwort und Date blibed unverändert.', mResetDone: '2FA zrugggsetzt.', errMfaNotReq: 'S Zruggsetze goht nur, solangs d 2FA-Pflicht igschaltet isch.',
      title: 'Organisation', intro: 'Mit em Organisationsplan bildisch Teams: Mitgliider gsehnd nur d Umfrage vo ihrne Teams und ordnet sie i Ordner.',
      privacy: 'De Server kennt d Zueordnig (wer i welem Team isch), aber kei Name, Ordner oder Links – alles anderi isch verschlüsselt.',
      setupH: 'Organisation iirichte', licL: 'Lizänzschlüssel (Plan «Organisation»)', setupBtn: 'Organisation erstelle',
      // Seit 2.128.0: Verwaltungscode
      admL: 'Verwaltigscode', admHint: 'Zum Iirichte bruchts zuesätzlich de Verwaltigscode. Du findsch en i de E-Mail mit em Lizänzschlüssel; er sorgt defür, dass nume de Chäufer d Organisation aaleit.', errAdmReq: 'Gib de Verwaltigscode ii (us de E-Mail mit em Lizänzschlüssel).', errAdmBad: 'De Verwaltigscode stimmt nöd.', errAdmKey: 'Das isch de Lizänzschlüssel. Gib de Verwaltigscode ii (Vierergruppe, XXXX-XXXX-XXXX-XXXX-XXXX).', errAdmMissing: 'Für die Lizänz gits no kein Verwaltigscode. Lah en uf de Premium-Siite under «Mis Abo» a d Rächnigsadrässe schicke.',
      setupHint: 'Dis Konto wird Admin vo de Organisation. Du erstellsch Teams und ladsch Mitgliider ii.',
      invBanner: 'Du bisch zu ere Organisation iiglade worde.', invBtn: 'D Organisation beitrete', invLogin: 'Du bisch zu ere Organisation iiglade worde. Erstell dis Konto, zum beitrete. Wenn du scho registriert bisch, mäld di mit dim bestehende Konto aa – nachher chasch beitrete.', invH: 'Du bisch zu ere Organisation iiglade worde', invP: 'So trittsch bi:', invS1b: 'Konto erstelle', invS1r: ' (Registerkarte «Konto erstelle» unde) – oder aamälde, wenn du scho es Konto hesch.', invS2b: '«D Organisation beitrete»', invS2r: ' aaglicke. Nachher gsesch d Team-Ablag vo diner Organisation.',
      invBad: 'D Iiladig isch ungültig oder abgloffe.', joined: 'Du bisch de Organisation beigetrete.', setupDone: 'Organisation erstellt.',
      tabWork: 'Team-Ablag', tabAdmin: 'Verwaltig', newBtn: 'Neu', teamL: 'Team', teamsH: 'Teams', tmMenu: 'Position vo «{n}» ändere', tmUp: '↑ Nach obe', tmDown: '↓ Nach une', tmTop: 'Is Afang', tmMoved: '«{n}» verschobe', tmHint: 'D Reihefolg gilt nume für dis Konto.', noTeams: 'Du bisch no keim Team zueteilt. De Admin vo de Organisation teilt dich eme Team zue.',
      noTeamsAdmin: 'Erstell zerscht es Team under «Verwaltig».', folders: 'Ordner', fAll: 'Alli', fNone: 'Ohni Ordner', fNew: 'Neue Ordner', fName: 'Ordnername', fCreate: 'Ordner erstelle',
      fRename: 'Ordner umbenänne', fDelete: 'Ordner lösche', fDeleteC: 'Ordner «{n}» lösche? D Umfrage blibed im Team (ohni Ordner).',
      emptyItems: 'No kei Umfrage da.', openBtn: 'Öffne', move: 'Ordner', removeItem: 'Usem Team entferne', removeC: 'Usem Team entferne? D Umfrag sälber blibt bestah.',
      kindTermin: 'Terminsuechi', kindSurvey: 'Umfrag', addedOn: 'Zuegfüegt am {d}', expired: 'abgloffe',
      addLinkH: 'Umfrag per Admin-Link zuefüege', addLinkPh: 'Admin-Link vo de Umfrag', addLinkBtn: 'Zuefüege', errLinkFormat: 'Das isch kei gültige Admin-Link.',
      teamsH: 'Teams', teamName: 'Teamname', teamCreate: 'Team erstelle', teamRename: 'Umbenänne', teamDelete: 'Team lösche',
      teamDeleteC: 'Team «{n}» lösche? D Liste und d Ordner vom Team gönd verlore, d Umfrage sälber blibed bestah.',
      membersH: 'Mitgliider', noMembers: 'No kei Mitgliider iiglade.', inviteH: 'Mitglied iilade', inviteName: 'Name (freiwillig, nur für dich sichtbar)', inviteBtn: 'Iiladig erstelle',
      // Seit 2.61.0: Einladung per E-Mail (freiwillig)
      inviteMail: 'E-Mail vo de Person (freiwillig)', inviteMailHint: 'Mit E-Mail-Adrässe schicked mir de Person de Iiladigslink automatisch. D Adrässe wird nöd gspeicheret; de Iiladigslink (samt verschlüsseltem Teamzuegang) louft debi einisch churz über eusen Server und wird nöd gspeicheret. Ohni Adrässe überchunnsch nur de Link zum Wiitergäh. Ohni Name zeiged mir dir d Adrässe als Bezeichnig – verschlüsslet, nur für dich läsbar.', inviteMailLang: 'Sprach vo de E-Mail', inviteSent: 'Iiladig per E-Mail gschickt.', inviteMailFailed: 'D E-Mail het nöd chönne gschickt werde. D Iiladig isch gültig – gib de Link unde sälber wiiter.', mSendMail: 'Per E-Mail schicke', mSendMailPrompt: 'E-Mail-Adrässe vo de iiglade Person (es neue Link wird erzüügt, de alt wird ungültig):', errMail: 'Bitte e gültigi E-Mail-Adrässe iigäh.', errMailOff: 'De E-Mail-Versand isch uf dem Server nöd verfüegbar.', errRate: 'Zviel Versüech. Bitte wart en Augeblick.',
      inviteLink: 'Iiladigslink', inviteInfo: 'Gültig 14 Täg. Wer de Link het, cha beitrete – nur a d vorgseh Person schicke.', copy: 'Kopiere', copied: 'Kopiert.',
      stActive: 'Aktiv', stInv: 'Iiglade (bis {d})', stInvExp: 'Iiladig abgloffe', roleAdmin: 'Admin', mRemove: 'Entferne', mRemoveC: '«{n}» us de Organisation entferne? {n} gseht dänn kei Teams und Ablage vo dere Organisation me. Admin-Links, wo {n} scho kopiert oder gspeicheret hät, funktioniered aber wiiter – die chönd nöd gsperrt werde.',
      mRename: 'Name ändere', mNewLink: 'Neue Link', mTeams: 'Teams', teamLabel: 'Name', orgDelete: 'Organisation lösche', orgDeleteC: 'Di ganzi Organisation mit allne Teams, Ordner und Zueordnige lösche? D Umfrage sälber blibed bestah.',
      saveH: 'Im Team-Bereich spichere', saveBtn: 'Spichere', moveBtn: 'Verschiebe', curIn: 'Ufgnoh i: {n}', saved: 'Im Team «{n}» gspeicheret.', licInactive: 'D Lizänz vo de Organisation isch nöd aktiv: Änderige sind gsperrt, Lese blibt möglich.',
      errNet: 'Netzwerkfehler. Bitte nomal probiere.', errGeneric: 'Das het nöd klappt ({c}).', errPlan: 'Dä Lizänzschlüssel ghört nöd zum Plan «Organisation».', errKey: 'Lizänzschlüssel unbekannt.',
      errLic: 'D Lizänz isch nöd aktiv.', errMember: 'Das Konto ghört scho zu ere Organisation.', errExists: 'Für die Lizänz git es scho e Organisation.', errFull: 'De Spicher vom Team isch voll.',
      errOrgKey: 'De Organisationsschlüssel fehlt i dem Konto. Bitte mit em Admin-Konto aamälde, wo d Organisation erstellt het.', errTeamKey: 'De Teamschlüssel für dis Konto fehlt. Bitte de Admin, dich em Team nomal zuezteile.',
      errAdminDel: 'Das Konto isch Admin vo ere Organisation. Bitte zerscht d Organisation lösche.', loading: 'Wird glade …', members: 'Mitgliider', adminYou: 'Admin (du)'
    },
    fr: {
      pkOpt: 'Autoriser la connexion sans mot de passe avec une clé d’accès', pkOptHint: 'Si l’option est désactivée, tous les membres se connectent uniquement avec le mot de passe (et la 2FA). Cela s’applique à l’ensemble du compte de chaque membre, même si une autre organisation autorise les clés d’accès. Les clés d’accès existantes restent enregistrées, mais sont inactives. Les clés d’accès comme second facteur (2FA) restent possibles.', pkUpdate: 'La mise à jour de la base de données (version 2.134.0) manque pour cette fonction. Informe l’exploitant.',
      mfaOpt: 'Exiger la 2FA pour tous les membres', mfaOptHint: 'Les membres sans 2FA ne voient les équipes qu’après avoir configuré la 2FA dans leur compte. Tu dois toi-même avoir activé la 2FA.', mfaOn: '2FA active', mfaOff: '2FA manquante', mfaBanner: 'Ton organisation exige l’authentification à deux facteurs (2FA). Configure-la dans ton compte – tu verras ensuite les équipes.', mfaGoto: 'Configurer la 2FA', errMfaFirst: 'Active d’abord toi-même la 2FA dans ton compte.', mfaSaved: 'Enregistré.', mReset: 'Réinitialiser la 2FA', mResetC: 'Réinitialiser maintenant la 2FA de « {n} » ? Ensuite, la personne ne pourra se connecter qu’avec son mot de passe et devra reconfigurer la 2FA pour revoir les équipes. Le mot de passe et les données restent inchangés.', mResetDone: '2FA réinitialisée.', errMfaNotReq: 'La réinitialisation n’est possible que tant que l’obligation de 2FA est activée.',
      title: 'Organisation', intro: 'Avec le plan Organisation, tu formes des équipes : les membres ne voient que les sondages de leurs équipes et les classent dans des dossiers.',
      privacy: 'Le serveur connaît l’affectation (qui est dans quelle équipe), mais ni noms, ni dossiers, ni liens – tout le reste est chiffré.',
      setupH: 'Créer l’organisation', licL: 'Clé de licence (plan « Organisation »)', setupBtn: 'Créer l’organisation',
      // Seit 2.128.0: Verwaltungscode
      admL: 'Code de gestion', admHint: 'Il faut en plus le code de gestion pour créer l’organisation. Tu le trouves dans l’e-mail contenant la clé de licence ; il garantit que seul l’acheteur crée l’organisation.', errAdmReq: 'Saisis le code de gestion (de l’e-mail contenant la clé de licence).', errAdmBad: 'Le code de gestion est incorrect.', errAdmKey: 'C’est la clé de licence. Saisis le code de gestion (groupes de quatre, XXXX-XXXX-XXXX-XXXX-XXXX).', errAdmMissing: 'Cette licence n’a pas encore de code de gestion. Fais-le envoyer à l’adresse de facturation sur la page Premium, sous « Mon abonnement ».',
      setupHint: 'Ton compte devient administrateur de l’organisation. Tu crées des équipes et invites des membres.',
      invBanner: 'Tu as été invité à rejoindre une organisation.', invBtn: 'Rejoindre l’organisation', invLogin: 'Tu as été invité à rejoindre une organisation. Crée ton compte pour la rejoindre. Si tu es déjà inscrit, connecte-toi avec ton compte existant, puis rejoins-la.', invH: 'Tu as été invité à rejoindre une organisation', invP: 'Pour la rejoindre :', invS1b: 'Crée ton compte', invS1r: ' (onglet « Créer un compte » ci-dessous) – ou connecte-toi si tu en as déjà un.', invS2b: '«Rejoindre l’organisation»', invS2r: ' : clique dessus. Tu verras ensuite l’espace d’équipe de ton organisation.',
      invBad: 'L’invitation est invalide ou expirée.', joined: 'Tu as rejoint l’organisation.', setupDone: 'Organisation créée.',
      tabWork: 'Espace d’équipe', tabAdmin: 'Administration', newBtn: 'Nouveau', teamL: 'Équipe', teamsH: 'Équipes', tmMenu: 'Modifier la position de « {n} »', tmUp: '↑ Monter', tmDown: '↓ Descendre', tmTop: 'Tout en haut', tmMoved: '« {n} » déplacée', tmHint: 'L’ordre ne vaut que pour ton compte.', noTeams: 'Tu n’es encore dans aucune équipe. L’administrateur t’affectera à une équipe.',
      noTeamsAdmin: 'Crée d’abord une équipe sous « Administration ».', folders: 'Dossiers', fAll: 'Tous', fNone: 'Sans dossier', fNew: 'Nouveau dossier', fName: 'Nom du dossier', fCreate: 'Créer le dossier',
      fRename: 'Renommer le dossier', fDelete: 'Supprimer le dossier', fDeleteC: 'Supprimer le dossier « {n} » ? Les sondages restent dans l’équipe (sans dossier).',
      emptyItems: 'Aucun sondage ici pour l’instant.', openBtn: 'Ouvrir', move: 'Dossier', removeItem: 'Retirer de l’équipe', removeC: 'Retirer de l’équipe ? Le sondage lui-même est conservé.',
      kindTermin: 'Sondage de dates', kindSurvey: 'Sondage', addedOn: 'Ajouté le {d}', expired: 'expiré',
      addLinkH: 'Ajouter un sondage via son lien d’administration', addLinkPh: 'Lien d’administration du sondage', addLinkBtn: 'Ajouter', errLinkFormat: 'Ce n’est pas un lien d’administration valide.',
      teamsH: 'Équipes', teamName: 'Nom de l’équipe', teamCreate: 'Créer l’équipe', teamRename: 'Renommer', teamDelete: 'Supprimer l’équipe',
      teamDeleteC: 'Supprimer l’équipe « {n} » ? La liste et les dossiers de l’équipe seront perdus, les sondages eux-mêmes sont conservés.',
      membersH: 'Membres', noMembers: 'Aucun membre invité pour l’instant.', inviteH: 'Inviter un membre', inviteName: 'Nom (facultatif, visible par toi seul)', inviteBtn: 'Créer l’invitation',
      // Seit 2.61.0: Einladung per E-Mail (freiwillig)
      inviteMail: 'E-mail de la personne (facultatif)', inviteMailHint: 'Avec une adresse e-mail, nous envoyons automatiquement le lien d’invitation à la personne. L’adresse n’est pas conservée ; le lien d’invitation (avec l’accès chiffré à l’équipe) transite brièvement par notre serveur à cet effet et n’est pas conservé. Sans adresse, tu obtiens uniquement le lien à transmettre. Sans nom, l’adresse sert de désignation – chiffrée, lisible par toi seul.', inviteMailLang: 'Langue de l’e-mail', inviteSent: 'Invitation envoyée par e-mail.', inviteMailFailed: 'L’e-mail n’a pas pu être envoyé. L’invitation est valable : transmets toi-même le lien ci-dessous.', mSendMail: 'Envoyer par e-mail', mSendMailPrompt: 'Adresse e-mail de la personne invitée (un nouveau lien est créé, l’ancien devient invalide) :', errMail: 'Saisis une adresse e-mail valide.', errMailOff: 'L’envoi d’e-mails n’est pas disponible sur ce serveur.', errRate: 'Trop de tentatives. Patiente un instant.',
      inviteLink: 'Lien d’invitation', inviteInfo: 'Valable 14 jours. Quiconque possède le lien peut rejoindre : ne l’envoie qu’à la personne concernée.', copy: 'Copier', copied: 'Copié.',
      stActive: 'Actif', stInv: 'Invité (jusqu’au {d})', stInvExp: 'Invitation expirée', roleAdmin: 'Admin', mRemove: 'Retirer', mRemoveC: 'Retirer « {n} » de l’organisation ? {n} ne verra plus ses équipes ni leur classement. Les liens admin que {n} a déjà copiés ou enregistrés restent toutefois valables – ils ne peuvent pas être bloqués.',
      mRename: 'Changer le nom', mNewLink: 'Nouveau lien', mTeams: 'Équipes', teamLabel: 'Nom', orgDelete: 'Supprimer l’organisation', orgDeleteC: 'Supprimer toute l’organisation avec ses équipes, dossiers et affectations ? Les sondages eux-mêmes sont conservés.',
      saveH: 'Enregistrer dans l’espace d’équipe', saveBtn: 'Enregistrer', moveBtn: 'Déplacer', curIn: 'Actuellement dans : {n}', saved: 'Enregistré dans l’équipe « {n} ».', licInactive: 'La licence de l’organisation n’est pas active : modifications bloquées, lecture possible.',
      errNet: 'Erreur réseau. Réessaie.', errGeneric: 'Échec ({c}).', errPlan: 'Cette clé de licence n’appartient pas au plan « Organisation ».', errKey: 'Clé de licence inconnue.',
      errLic: 'La licence n’est pas active.', errMember: 'Ce compte appartient déjà à une organisation.', errExists: 'Une organisation existe déjà pour cette licence.', errFull: 'Le stockage de l’équipe est plein.',
      errOrgKey: 'La clé d’organisation manque dans ce compte. Connecte-toi avec le compte administrateur qui a créé l’organisation.', errTeamKey: 'La clé d’équipe manque pour ton compte. Demande à l’administrateur de te réaffecter.',
      errAdminDel: 'Ce compte administre une organisation. Supprime d’abord l’organisation.', loading: 'Chargement …', members: 'Membres', adminYou: 'Admin (toi)'
    },
    it: {
      pkOpt: 'Consenti l’accesso senza password con passkey', pkOptHint: 'Se disattivato, tutti i membri accedono solo con la password (e la 2FA). Vale per l’intero account di ogni membro, anche se un’altra organizzazione consente le passkey. Le passkey esistenti restano salvate, ma sono inattive. Le passkey come secondo fattore (2FA) restano possibili.', pkUpdate: 'Per questa funzione manca l’aggiornamento del database (versione 2.134.0). Informa il gestore.',
      mfaOpt: 'Richiedi la 2FA a tutti i membri', mfaOptHint: 'I membri senza 2FA vedono i team solo dopo aver configurato la 2FA nel loro account. Devi avere tu stesso la 2FA attiva.', mfaOn: '2FA attiva', mfaOff: '2FA mancante', mfaBanner: 'La tua organizzazione richiede l’autenticazione a due fattori (2FA). Configurala nel tuo account – poi vedrai i team.', mfaGoto: 'Configura la 2FA', errMfaFirst: 'Attiva prima tu la 2FA nel tuo account.', mfaSaved: 'Salvato.', mReset: 'Reimposta la 2FA', mResetC: 'Reimpostare ora la 2FA di «{n}»? Poi la persona potrà accedere solo con la password e dovrà configurare di nuovo la 2FA per rivedere i team. Password e dati restano invariati.', mResetDone: '2FA reimpostata.', errMfaNotReq: 'La reimpostazione è possibile solo finché l’obbligo di 2FA è attivo.',
      title: 'Organizzazione', intro: 'Con il piano Organizzazione formi dei team: i membri vedono solo i sondaggi dei propri team e li organizzano in cartelle.',
      privacy: 'Il server conosce l’assegnazione (chi è in quale team), ma non nomi, cartelle o link – tutto il resto è cifrato.',
      setupH: 'Configura l’organizzazione', licL: 'Chiave di licenza (piano «Organizzazione»)', setupBtn: 'Crea organizzazione',
      // Seit 2.128.0: Verwaltungscode
      admL: 'Codice di gestione', admHint: 'Per configurare l’organizzazione serve anche il codice di gestione. Lo trovi nell’e-mail con la chiave di licenza; garantisce che solo l’acquirente crei l’organizzazione.', errAdmReq: 'Inserisci il codice di gestione (dall’e-mail con la chiave di licenza).', errAdmBad: 'Il codice di gestione non è corretto.', errAdmKey: 'Questa è la chiave di licenza. Inserisci il codice di gestione (gruppi di quattro, XXXX-XXXX-XXXX-XXXX-XXXX).', errAdmMissing: 'Questa licenza non ha ancora un codice di gestione. Fallo inviare all’indirizzo di fatturazione nella pagina Premium, in «Il mio abbonamento».',
      setupHint: 'Il tuo account diventa amministratore dell’organizzazione. Crei i team e inviti i membri.',
      invBanner: 'Sei stato invitato a unirti a un’organizzazione.', invBtn: 'Unisciti all’organizzazione', invLogin: 'Sei stato invitato a unirti a un’organizzazione. Crea il tuo account per unirti. Se sei già registrato, accedi con il tuo account esistente, poi potrai unirti.', invH: 'Sei stato invitato a unirti a un’organizzazione', invP: 'Per unirti:', invS1b: 'Crea il tuo account', invS1r: ' (scheda «Crea account» qui sotto) – oppure accedi se ne hai già uno.', invS2b: '«Unisciti all’organizzazione»', invS2r: ' : cliccaci sopra. Poi vedrai l’area del team della tua organizzazione.',
      invBad: 'L’invito non è valido o è scaduto.', joined: 'Ti sei unito all’organizzazione.', setupDone: 'Organizzazione creata.',
      tabWork: 'Area del team', tabAdmin: 'Amministrazione', newBtn: 'Nuovo', teamL: 'Team', teamsH: 'Team', tmMenu: 'Cambia la posizione di «{n}»', tmUp: '↑ Sposta su', tmDown: '↓ Sposta giù', tmTop: 'All’inizio', tmMoved: '«{n}» spostato', tmHint: 'L’ordine vale solo per il tuo account.', noTeams: 'Non sei ancora in nessun team. L’amministratore ti assegnerà a un team.',
      noTeamsAdmin: 'Crea prima un team in «Amministrazione».', folders: 'Cartelle', fAll: 'Tutti', fNone: 'Senza cartella', fNew: 'Nuova cartella', fName: 'Nome della cartella', fCreate: 'Crea cartella',
      fRename: 'Rinomina cartella', fDelete: 'Elimina cartella', fDeleteC: 'Eliminare la cartella «{n}»? I sondaggi restano nel team (senza cartella).',
      emptyItems: 'Ancora nessun sondaggio qui.', openBtn: 'Apri', move: 'Cartella', removeItem: 'Rimuovi dal team', removeC: 'Rimuovere dal team? Il sondaggio stesso resta disponibile.',
      kindTermin: 'Sondaggio sulle date', kindSurvey: 'Sondaggio', addedOn: 'Aggiunto il {d}', expired: 'scaduto',
      addLinkH: 'Aggiungi un sondaggio tramite il link di amministrazione', addLinkPh: 'Link di amministrazione del sondaggio', addLinkBtn: 'Aggiungi', errLinkFormat: 'Non è un link di amministrazione valido.',
      teamsH: 'Team', teamName: 'Nome del team', teamCreate: 'Crea team', teamRename: 'Rinomina', teamDelete: 'Elimina team',
      teamDeleteC: 'Eliminare il team «{n}»? L’elenco e le cartelle del team andranno persi, i sondaggi stessi restano.',
      membersH: 'Membri', noMembers: 'Nessun membro invitato.', inviteH: 'Invita un membro', inviteName: 'Nome (facoltativo, visibile solo a te)', inviteBtn: 'Crea invito',
      // Seit 2.61.0: Einladung per E-Mail (freiwillig)
      inviteMail: 'E-mail della persona (facoltativa)', inviteMailHint: 'Con un indirizzo e-mail inviamo automaticamente alla persona il link di invito. L’indirizzo non viene salvato; a tal fine il link (con l’accesso cifrato al team) passa brevemente dal nostro server e non viene salvato. Senza indirizzo ricevi solo il link da inoltrare. Senza nome, l’indirizzo funge da etichetta – cifrato, leggibile solo da te.', inviteMailLang: 'Lingua dell’e-mail', inviteSent: 'Invito inviato per e-mail.', inviteMailFailed: 'Non è stato possibile inviare l’e-mail. L’invito è valido: inoltra tu stesso il link qui sotto.', mSendMail: 'Invia per e-mail', mSendMailPrompt: 'Indirizzo e-mail della persona invitata (viene creato un nuovo link, il vecchio non sarà più valido):', errMail: 'Inserisci un indirizzo e-mail valido.', errMailOff: 'L’invio di e-mail non è disponibile su questo server.', errRate: 'Troppi tentativi. Attendi un momento.',
      inviteLink: 'Link di invito', inviteInfo: 'Valido 14 giorni. Chi ha il link può unirsi: invialo solo alla persona prevista.', copy: 'Copia', copied: 'Copiato.',
      stActive: 'Attivo', stInv: 'Invitato (fino al {d})', stInvExp: 'Invito scaduto', roleAdmin: 'Admin', mRemove: 'Rimuovi', mRemoveC: 'Rimuovere «{n}» dall’organizzazione? {n} non vedrà più i suoi team e i loro archivi. I link admin che {n} ha già copiato o salvato restano però validi – non possono essere bloccati.',
      mRename: 'Cambia nome', mNewLink: 'Nuovo link', mTeams: 'Team', teamLabel: 'Nome', orgDelete: 'Elimina organizzazione', orgDeleteC: 'Eliminare l’intera organizzazione con team, cartelle e assegnazioni? I sondaggi stessi restano.',
      saveH: 'Salva nell’area del team', saveBtn: 'Salva', moveBtn: 'Sposta', curIn: 'Attualmente in: {n}', saved: 'Salvato nel team «{n}».', licInactive: 'La licenza dell’organizzazione non è attiva: modifiche bloccate, lettura possibile.',
      errNet: 'Errore di rete. Riprova.', errGeneric: 'Operazione non riuscita ({c}).', errPlan: 'Questa chiave di licenza non appartiene al piano «Organizzazione».', errKey: 'Chiave di licenza sconosciuta.',
      errLic: 'La licenza non è attiva.', errMember: 'Questo account appartiene già a un’organizzazione.', errExists: 'Per questa licenza esiste già un’organizzazione.', errFull: 'Lo spazio del team è esaurito.',
      errOrgKey: 'La chiave dell’organizzazione manca in questo account. Accedi con l’account amministratore che ha creato l’organizzazione.', errTeamKey: 'Manca la chiave del team per il tuo account. Chiedi all’amministratore di assegnarti di nuovo al team.',
      errAdminDel: 'Questo account amministra un’organizzazione. Elimina prima l’organizzazione.', loading: 'Caricamento …', members: 'Membri', adminYou: 'Admin (tu)'
    },
    en: {
      pkOpt: 'Allow passwordless sign-in with a passkey', pkOptHint: 'When turned off, all members sign in with their password (and 2FA) only. This applies to each member’s whole account, even if another organisation allows passkeys. Existing passkeys stay saved but are inactive. Passkeys as a second factor (2FA) remain possible.', pkUpdate: 'The database update (version 2.134.0) is missing for this feature. Please tell the operator.',
      mfaOpt: 'Require 2FA for all members', mfaOptHint: 'Members without 2FA see the teams only after they have set up 2FA in their account. You need to have 2FA turned on yourself.', mfaOn: '2FA on', mfaOff: '2FA missing', mfaBanner: 'Your organisation requires two-factor authentication (2FA). Set it up in your account – then you will see the teams.', mfaGoto: 'Set up 2FA', errMfaFirst: 'Please turn on 2FA in your own account first.', mfaSaved: 'Saved.', mReset: 'Reset 2FA', mResetC: 'Reset the 2FA of “{n}” now? Afterwards the person can sign in with the password only and has to set up 2FA again to see the teams. Password and data stay unchanged.', mResetDone: '2FA reset.', errMfaNotReq: 'Resetting is only possible while the 2FA requirement is turned on.',
      title: 'Organisation', intro: 'With the Organisation plan you form teams: members only see the polls of their teams and sort them into folders.',
      privacy: 'The server knows the assignment (who is in which team) but no names, folders or links – everything else is encrypted.',
      setupH: 'Set up organisation', licL: 'Licence key (plan “Organisation”)', setupBtn: 'Create organisation',
      // Seit 2.128.0: Verwaltungscode
      admL: 'Management code', admHint: 'You also need the management code to set up the organisation. You will find it in the email with the licence key; it ensures that only the buyer creates the organisation.', errAdmReq: 'Enter the management code (from the email with the licence key).', errAdmBad: 'The management code is not correct.', errAdmKey: 'That is the licence key. Enter the management code (groups of four, XXXX-XXXX-XXXX-XXXX-XXXX).', errAdmMissing: 'This licence does not have a management code yet. Have it sent to the billing address on the Premium page under “My subscription”.',
      setupHint: 'Your account becomes the organisation’s admin. You create teams and invite members.',
      invBanner: 'You have been invited to an organisation.', invBtn: 'Join the organisation', invLogin: 'You have been invited to an organisation. Create your account to join. If you are already registered, sign in with your existing account, then join.', invH: 'You have been invited to an organisation', invP: 'To join:', invS1b: 'Create your account', invS1r: ' (“Create account” tab below) – or sign in if you already have one.', invS2b: '“Join the organisation”', invS2r: ' – click it. You will then see your organisation’s team space.',
      invBad: 'The invitation is invalid or has expired.', joined: 'You have joined the organisation.', setupDone: 'Organisation created.',
      tabWork: 'Team space', tabAdmin: 'Administration', newBtn: 'New', teamL: 'Team', teamsH: 'Teams', tmMenu: 'Change position of “{n}”', tmUp: '↑ Move up', tmDown: '↓ Move down', tmTop: 'Move to top', tmMoved: '“{n}” moved', tmHint: 'The order applies to your account only.', noTeams: 'You are not in any team yet. The organisation’s admin will assign you to a team.',
      noTeamsAdmin: 'Create a team first under “Administration”.', folders: 'Folders', fAll: 'All', fNone: 'No folder', fNew: 'New folder', fName: 'Folder name', fCreate: 'Create folder',
      fRename: 'Rename folder', fDelete: 'Delete folder', fDeleteC: 'Delete folder “{n}”? The polls stay in the team (without a folder).',
      emptyItems: 'No polls here yet.', openBtn: 'Open', move: 'Folder', removeItem: 'Remove from team', removeC: 'Remove from the team? The poll itself is kept.',
      kindTermin: 'Date poll', kindSurvey: 'Survey', addedOn: 'Added {d}', expired: 'expired',
      addLinkH: 'Add a poll via its admin link', addLinkPh: 'Admin link of the poll', addLinkBtn: 'Add', errLinkFormat: 'That is not a valid admin link.',
      teamsH: 'Teams', teamName: 'Team name', teamCreate: 'Create team', teamRename: 'Rename', teamDelete: 'Delete team',
      teamDeleteC: 'Delete team “{n}”? The team’s list and folders will be lost; the polls themselves are kept.',
      membersH: 'Members', noMembers: 'No members invited yet.', inviteH: 'Invite a member', inviteName: 'Name (optional, visible only to you)', inviteBtn: 'Create invitation',
      // Seit 2.61.0: Einladung per E-Mail (freiwillig)
      inviteMail: 'Email of the person (optional)', inviteMailHint: 'With an email address, we send the invitation link to the person automatically. The address is not stored; the invitation link (including the encrypted team access) passes briefly through our server to do so and is not stored. Without an address you only get the link to pass on yourself. Without a name, the address is shown as the label – encrypted, readable only by you.', inviteMailLang: 'Email language', inviteSent: 'Invitation sent by email.', inviteMailFailed: 'The email could not be sent. The invitation is valid – please pass on the link below yourself.', mSendMail: 'Send by email', mSendMailPrompt: 'Email address of the invited person (a new link is created, the old one becomes invalid):', errMail: 'Please enter a valid email address.', errMailOff: 'Email sending is not available on this server.', errRate: 'Too many attempts. Please wait a moment.',
      inviteLink: 'Invitation link', inviteInfo: 'Valid for 14 days. Anyone with the link can join – send it only to the intended person.', copy: 'Copy', copied: 'Copied.',
      stActive: 'Active', stInv: 'Invited (until {d})', stInvExp: 'Invitation expired', roleAdmin: 'Admin', mRemove: 'Remove', mRemoveC: 'Remove “{n}” from the organisation? {n} will no longer see its teams and files. Admin links that {n} has already copied or saved will keep working – they cannot be blocked.',
      mRename: 'Change name', mNewLink: 'New link', mTeams: 'Teams', teamLabel: 'Name', orgDelete: 'Delete organisation', orgDeleteC: 'Delete the whole organisation with all teams, folders and assignments? The polls themselves are kept.',
      saveH: 'Save to team space', saveBtn: 'Save', moveBtn: 'Move', curIn: 'Currently filed in: {n}', saved: 'Saved to team “{n}”.', licInactive: 'The organisation’s licence is not active: changes are locked, reading remains possible.',
      errNet: 'Network error. Please try again.', errGeneric: 'That did not work ({c}).', errPlan: 'This licence key does not belong to the “Organisation” plan.', errKey: 'Unknown licence key.',
      errLic: 'The licence is not active.', errMember: 'This account already belongs to an organisation.', errExists: 'An organisation already exists for this licence.', errFull: 'The team’s storage is full.',
      errOrgKey: 'The organisation key is missing in this account. Please sign in with the admin account that created the organisation.', errTeamKey: 'The team key is missing for your account. Please ask the admin to assign you to the team again.',
      errAdminDel: 'This account is the admin of an organisation. Please delete the organisation first.', loading: 'Loading …', members: 'Members', adminYou: 'Admin (you)'
    }
  };

  /* Seit 2.63.0: Unterordner, Löschrecht und Team-Admins (neue Schlüssel; bestehende Texte unverändert) */
  var X = {
    de: {
      invPlanH: 'Zugriff und Rechte', invPlanHint: 'Ohne Haken hat die Person nach dem Beitritt noch keinen Zugriff auf ein Team. «Admin» macht sie zum Team-Admin dieses Teams. Die Person erhält das Team sofort beim Beitritt – du musst dafür nicht online sein.', invAccess: 'Zugriff', invAdmin: 'Admin', invPlanPending: 'Nach dem Beitritt: {l}', invPlanApplied: 'Zuordnung übernommen.',
      fSub: 'Unterordner erstellen', fSubName: 'Name des Unterordners', fDeleteS: 'Ordner «{n}» samt allen Unterordnern löschen? Die Umfragen bleiben im Team und rücken in den übergeordneten Ordner (bzw. ohne Ordner).',
      fAdminOnly: 'Ordner löschen können nur Admins.', fDepth: 'Unterordner sind bis {n} Ebenen tief möglich.', fMax: 'Pro Team sind höchstens {n} Ordner möglich.', crumbs: 'Ordnerpfad',
      roleTeamAdmin: 'Team-Admin', mTeamAdmin: 'Team-Admin', mTeamAdminHint: 'Team-Admins können im Team Personen einladen, zuordnen und entfernen, das Team umbenennen und Ordner löschen. Teams erstellen oder löschen bleibt beim Organisations-Admin.',
      tabTeamAdmin: 'Team-Verwaltung', taIntro: 'Du bist Admin dieser Teams: Du kannst Personen einladen, zuordnen und entfernen, das Team umbenennen und Ordner löschen.',
      taAssign: 'Zum Team hinzufügen', taWait: 'Wartet auf Zuordnung', taRemove: 'Aus dem Team entfernen', taRemoveC: '«{n}» aus dem Team «{t}» entfernen? {n} sieht die Ablage dieses Teams danach nicht mehr. Admin-Links, die {n} bereits kopiert oder gespeichert hat, funktionieren aber weiter – diese lassen sich nicht sperren.',
      taInviteH: 'Person in «{t}» einladen', taInviteHint: 'Die Person erhält das Team sofort beim Beitritt. Nur bei älteren Einladungen erscheint sie hier unter «Wartet auf Zuordnung»; dann ordnest du sie dem Team zu.', taNoOthers: 'Noch keine weiteren Mitglieder.',
      errUpdate: 'Für diese Funktion fehlt die Datenbank-Aktualisierung (Version 2.63.0). Bitte den Betreiber informieren.', errForbidden: 'Dafür fehlt dir die Berechtigung.', errInvites: 'Für dieses Team sind schon zu viele Einladungen offen.'
    },
    ch: {
      invPlanH: 'Zuegriff und Rächt', invPlanHint: 'Ohni Hägli het d Person nach em Beitritt no kei Zuegriff uf es Team. «Admin» macht si zum Team-Admin vo dem Team. D Person überchunnt s Team sofort bim Beitritt – du muesch defür nöd online sii.', invAccess: 'Zuegriff', invAdmin: 'Admin', invPlanPending: 'Nach em Beitritt: {l}', invPlanApplied: 'Zueteilig übernoh.',
      fSub: 'Unterordner erstelle', fSubName: 'Name vom Unterordner', fDeleteS: 'Ordner «{n}» samt allne Unterordner lösche? D Umfrage blibed im Team und rücked i de übergordnet Ordner (bzw. ohni Ordner).',
      fAdminOnly: 'Ordner lösche chönd nur Admins.', fDepth: 'Unterordner sind bis {n} Ebene tüf möglich.', fMax: 'Pro Team sind maximal {n} Ordner möglich.', crumbs: 'Ordnerpfad',
      roleTeamAdmin: 'Team-Admin', mTeamAdmin: 'Team-Admin', mTeamAdminHint: 'Team-Admins chönd im Team Persone iilade, zuteile und entferne, s Team umbenänne und Ordner lösche. Teams erstelle oder lösche blibt bim Organisations-Admin.',
      tabTeamAdmin: 'Team-Verwaltig', taIntro: 'Du bisch Admin vo dene Teams: Du chasch Persone iilade, zuteile und entferne, s Team umbenänne und Ordner lösche.',
      taAssign: 'Zum Team zuefüege', taWait: 'Wartet uf d Zueteilig', taRemove: 'Usem Team entferne', taRemoveC: '«{n}» usem Team «{t}» entferne? {n} gseht d Ablag vo dem Team dänn nüme. Admin-Links, wo {n} scho kopiert oder gspeicheret hät, funktioniered aber wiiter – die chönd nöd gsperrt werde.',
      taInviteH: 'Person i «{t}» iilade', taInviteHint: 'D Person überchunnt s Team sofort bim Beitritt. Nur bi ältere Iiladige erschiint si da under «Wartet uf d Zueteilig»; denn teilsch si em Team zue.', taNoOthers: 'No kei witere Mitgliider.',
      errUpdate: 'Für die Funktion fehlt d Datebank-Aktualisierig (Version 2.63.0). Bitte de Betreiber informiere.', errForbidden: 'Dafür fehlt dir d Berechtigung.', errInvites: 'Für das Team sind scho z vil Iiladige offe.'
    },
    fr: {
      invPlanH: 'Accès et droits', invPlanHint: 'Sans case cochée, la personne n’a encore accès à aucune équipe après son adhésion. « Admin » en fait l’admin d’équipe de cette équipe. La personne obtient l’équipe immédiatement à l’adhésion – tu n’as pas besoin d’être en ligne.', invAccess: 'Accès', invAdmin: 'Admin', invPlanPending: 'Après l’adhésion : {l}', invPlanApplied: 'Affectation appliquée.',
      fSub: 'Créer un sous-dossier', fSubName: 'Nom du sous-dossier', fDeleteS: 'Supprimer le dossier « {n} » avec tous ses sous-dossiers ? Les sondages restent dans l’équipe et passent dans le dossier parent (ou sans dossier).',
      fAdminOnly: 'Seuls les admins peuvent supprimer des dossiers.', fDepth: 'Les sous-dossiers sont possibles jusqu’à {n} niveaux.', fMax: 'Au maximum {n} dossiers par équipe.', crumbs: 'Chemin du dossier',
      roleTeamAdmin: 'Admin d’équipe', mTeamAdmin: 'Admin d’équipe', mTeamAdminHint: 'Les admins d’équipe peuvent inviter, affecter et retirer des personnes, renommer l’équipe et supprimer des dossiers. Créer ou supprimer des équipes reste réservé à l’administrateur de l’organisation.',
      tabTeamAdmin: 'Gestion d’équipe', taIntro: 'Tu es admin de ces équipes : tu peux inviter, affecter et retirer des personnes, renommer l’équipe et supprimer des dossiers.',
      taAssign: 'Ajouter à l’équipe', taWait: 'En attente d’affectation', taRemove: 'Retirer de l’équipe', taRemoveC: 'Retirer « {n} » de l’équipe « {t} » ? {n} ne verra plus le classement de cette équipe. Les liens admin que {n} a déjà copiés ou enregistrés restent toutefois valables – ils ne peuvent pas être bloqués.',
      taInviteH: 'Inviter une personne dans « {t} »', taInviteHint: 'La personne obtient l’équipe immédiatement à l’adhésion. Seules les anciennes invitations apparaissent ici sous « En attente d’affectation » ; tu l’affectes alors à l’équipe.', taNoOthers: 'Pas encore d’autres membres.',
      errUpdate: 'La mise à jour de la base de données (version 2.63.0) manque pour cette fonction. Informe l’exploitant.', errForbidden: 'Tu n’as pas l’autorisation pour cela.', errInvites: 'Trop d’invitations sont déjà ouvertes pour cette équipe.'
    },
    it: {
      invPlanH: 'Accesso e diritti', invPlanHint: 'Senza spunte, dopo l’adesione la persona non ha ancora accesso ad alcun team. «Admin» la rende admin del team. La persona ottiene il team subito all’adesione – non devi essere online.', invAccess: 'Accesso', invAdmin: 'Admin', invPlanPending: 'Dopo l’adesione: {l}', invPlanApplied: 'Assegnazione applicata.',
      fSub: 'Crea sottocartella', fSubName: 'Nome della sottocartella', fDeleteS: 'Eliminare la cartella «{n}» con tutte le sottocartelle? I sondaggi restano nel team e passano nella cartella superiore (o senza cartella).',
      fAdminOnly: 'Solo gli admin possono eliminare le cartelle.', fDepth: 'Le sottocartelle sono possibili fino a {n} livelli.', fMax: 'Al massimo {n} cartelle per team.', crumbs: 'Percorso della cartella',
      roleTeamAdmin: 'Admin del team', mTeamAdmin: 'Admin del team', mTeamAdminHint: 'Gli admin del team possono invitare, assegnare e rimuovere persone, rinominare il team ed eliminare cartelle. Creare o eliminare team resta riservato all’amministratore dell’organizzazione.',
      tabTeamAdmin: 'Gestione del team', taIntro: 'Sei admin di questi team: puoi invitare, assegnare e rimuovere persone, rinominare il team ed eliminare cartelle.',
      taAssign: 'Aggiungi al team', taWait: 'In attesa di assegnazione', taRemove: 'Rimuovi dal team', taRemoveC: 'Rimuovere «{n}» dal team «{t}»? {n} non vedrà più l’archivio di questo team. I link admin che {n} ha già copiato o salvato restano però validi – non possono essere bloccati.',
      taInviteH: 'Invita una persona in «{t}»', taInviteHint: 'La persona ottiene il team subito all’adesione. Solo i vecchi inviti compaiono qui sotto «In attesa di assegnazione»; poi la assegni al team.', taNoOthers: 'Ancora nessun altro membro.',
      errUpdate: 'Per questa funzione manca l’aggiornamento del database (versione 2.63.0). Informa il gestore.', errForbidden: 'Non hai l’autorizzazione per farlo.', errInvites: 'Ci sono già troppi inviti aperti per questo team.'
    },
    en: {
      invPlanH: 'Access and rights', invPlanHint: 'Without a tick, the person has no access to any team after joining. “Admin” makes them the team admin of that team. The person gets the team immediately on joining – you do not need to be online.', invAccess: 'Access', invAdmin: 'Admin', invPlanPending: 'After joining: {l}', invPlanApplied: 'Assignment applied.',
      fSub: 'Create subfolder', fSubName: 'Subfolder name', fDeleteS: 'Delete folder “{n}” with all its subfolders? The polls stay in the team and move up to the parent folder (or to no folder).',
      fAdminOnly: 'Only admins can delete folders.', fDepth: 'Subfolders can be nested up to {n} levels deep.', fMax: 'A team can hold at most {n} folders.', crumbs: 'Folder path',
      roleTeamAdmin: 'Team admin', mTeamAdmin: 'Team admin', mTeamAdminHint: 'Team admins can invite, assign and remove people in the team, rename the team and delete folders. Creating or deleting teams stays with the organisation’s admin.',
      tabTeamAdmin: 'Team management', taIntro: 'You are an admin of these teams: you can invite, assign and remove people, rename the team and delete folders.',
      taAssign: 'Add to team', taWait: 'Waiting to be assigned', taRemove: 'Remove from team', taRemoveC: 'Remove “{n}” from team “{t}”? {n} will no longer see this team’s files. Admin links that {n} has already copied or saved will keep working – they cannot be blocked.',
      taInviteH: 'Invite a person to “{t}”', taInviteHint: 'The person gets the team immediately on joining. Only older invitations appear here under “Waiting to be assigned”; then you assign them to the team.', taNoOthers: 'No other members yet.',
      errUpdate: 'The database update (version 2.63.0) is missing for this feature. Please tell the operator.', errForbidden: 'You do not have permission for that.', errInvites: 'There are already too many open invitations for this team.'
    }
  };
  Object.keys(X).forEach(function (l) { if (D[l]) Object.assign(D[l], X[l]); });

  /* Seit 2.65.2: Ordner-Seitenleiste (Baum, «+» und Menü je Ordner) – zusätzliche Schlüssel */
  var Y = {
    de: { fSubsH:'Unterordner',fFoldersH:'Ordner',fCreate:'Erstellen',fSave:'Speichern',fCancel:'Abbrechen',fNewShort:'Ordner',fAddIn:'Unterordner erstellen in «{n}»',fMenu:'Menü für Ordner «{n}»',fExpand:'«{n}» aufklappen',fCollapse:'«{n}» zuklappen',fEmptyHint:'Noch keine Ordner. Mit «+ Ordner» legst du den ersten an; danach hat jeder Ordner ein «+» für Unterordner.' },
    ch: { fSubsH:'Unterordner',fFoldersH:'Ordner',fCreate:'Erstelle',fSave:'Spichere',fCancel:'Abbräche',fNewShort:'Ordner',fAddIn:'Unterordner erstelle i «{n}»',fMenu:'Menü für Ordner «{n}»',fExpand:'«{n}» ufchlappe',fCollapse:'«{n}» zuechlappe',fEmptyHint:'No kei Ordner. Mit «+ Ordner» leisch de erscht a; denn het jede Ordner es «+» für Unterordner.' },
    fr: { fSubsH:'Sous-dossiers',fFoldersH:'Dossiers',fCreate:'Créer',fSave:'Enregistrer',fCancel:'Annuler',fNewShort:'Dossier',fAddIn:'Créer un sous-dossier dans « {n} »',fMenu:'Menu du dossier « {n} »',fExpand:'Déplier « {n} »',fCollapse:'Replier « {n} »',fEmptyHint:'Pas encore de dossiers. Avec « + Dossier », tu crées le premier ; ensuite chaque dossier a un « + » pour les sous-dossiers.' },
    it: { fSubsH:'Sottocartelle',fFoldersH:'Cartelle',fCreate:'Crea',fSave:'Salva',fCancel:'Annulla',fNewShort:'Cartella',fAddIn:'Crea sottocartella in «{n}»',fMenu:'Menu della cartella «{n}»',fExpand:'Espandi «{n}»',fCollapse:'Comprimi «{n}»',fEmptyHint:'Ancora nessuna cartella. Con «+ Cartella» crei la prima; poi ogni cartella ha un «+» per le sottocartelle.' },
    en: { fSubsH:'Subfolders',fFoldersH:'Folders',fCreate:'Create',fSave:'Save',fCancel:'Cancel',fNewShort:'Folder',fAddIn:'Create subfolder in “{n}”',fMenu:'Menu for folder “{n}”',fExpand:'Expand “{n}”',fCollapse:'Collapse “{n}”',fEmptyHint:'No folders yet. Use “+ Folder” to create the first one; after that every folder has a “+” for subfolders.' }
  };
  Object.keys(Y).forEach(function (l) { if (D[l]) Object.assign(D[l], Y[l]); });

  /* Seit 2.66.0: Vorlagen & Branding mit Vererbung, Ordner-Zuweisung, Erstellen aus dem Ordner */
  var Z = {
    de: { tabBrand: 'Vorlagen & Branding', bOrgH: 'Vorgaben für alle Teams', bOrgIntro: 'Logo, Farbe und Vorlagen, die du hier festlegst, gelten für alle Teams. Ein Team kann sie für sich überschreiben; bis dahin gelten deine Vorgaben.', bTeamH: 'Team «{n}»', bTeamIntro: 'Solange dieses Team nichts Eigenes festlegt, gelten die Vorgaben der Organisation. Sobald hier ein eigenes Logo, eine eigene Farbe oder eine gleichnamige Vorlage hinterlegt ist, gilt sie nur für dieses Team.', bColor: 'Farbe', bColorReset: 'Farbe entfernen', bSize: 'Logo-Grösse', bSizeReset: 'Standardgrösse', bLogo: 'Logo', bLogoPick: 'Logo wählen', bLogoRemove: 'Logo entfernen', bLogoErr: 'Das Logo konnte nicht verarbeitet werden. Erlaubt sind PNG, JPEG oder WebP.', bNone: 'nicht festgelegt', bOwn: 'eigene Einstellung', bFromOrg: 'von der Organisation', bFromTeam: 'vom Team', bFromFolder: 'vom Ordner «{n}»', bTplH: 'Vorlagen', bTplEmpty: 'Noch keine Vorlagen. Speichere sie beim Erstellen einer Terminsuche oder Umfrage mit «Als Vorlage für Organisation oder Team speichern».', bTplOrg: 'von der Organisation', bTplOwn: 'eigene Vorlage', bTplOver: 'ersetzt die Vorlage der Organisation', bTplDel: 'Löschen', bTplDelC: 'Vorlage «{n}» löschen?', bKindT: 'Terminsuche', bKindS: 'Umfrage', bResetTeam: 'Logo und Farbe auf Organisation zurücksetzen', bResetC: 'Eigenes Logo und eigene Farbe dieses Teams entfernen? Danach gelten wieder die Vorgaben der Organisation.', bSaved: 'Gespeichert.', bSavedAll: 'Gespeichert und an alle Teams verteilt.', bSyncFail: 'Bei {n} Team(s) konnten die Vorgaben nicht aktualisiert werden. Bitte später erneut versuchen.', errVaultSize: 'Der Speicher ist voll (Logos und Vorlagen). Entferne ein Logo oder eine Vorlage und versuche es erneut.', fBrandMenu: 'Vorlage, Logo und Farbe', fBrandH: 'Ordner «{n}»: Vorlage, Logo und Farbe', fTplT: 'Vorlage für neue Terminsuchen', fTplS: 'Vorlage für neue Umfragen', fTplInherit: 'Wie übergeordnet (keine eigene Zuweisung)', fBrandHint: 'Gilt für diesen Ordner und alle Unterordner. Ohne eigene Angabe gilt die Einstellung des übergeordneten Ordners, dann des Teams, dann der Organisation.', fEffective: 'Wirksam in diesem Ordner:', fClose: 'Fertig', createTermin: 'Terminsuche erstellen', createSurvey: 'Umfrage erstellen', createHint: 'Öffnet das Werkzeug mit Vorlage, Logo und Farbe dieses Ordners. Die fertige Umfrage wird automatisch hier abgelegt.', createHintT: 'Öffnet das Werkzeug mit Vorlage, Logo und Farbe dieses Teams. Die fertige Umfrage wird automatisch hier abgelegt.', noTpl: 'keine' },
    ch: { tabBrand: 'Vorlage & Branding', bOrgH: 'Vorgabe für alli Teams', bOrgIntro: 'Logo, Farb und Vorlage, wo du da festlegsch, gälted für alli Teams. Es Team cha si für sich überschriibe; bis dahin gälted dini Vorgabe.', bTeamH: 'Team «{n}»', bTeamIntro: 'Solang das Team nüt Eigets festlegt, gälted d Vorgabe vo de Organisation. Sobald da es eigets Logo, e eigeni Farb oder e gliichnamigi Vorlag hinterleit isch, gilt si nume für das Team.', bColor: 'Farb', bColorReset: 'Farb entferne', bSize: 'Logo-Grössi', bSizeReset: 'Standardgrössi', bLogo: 'Logo', bLogoPick: 'Logo wähle', bLogoRemove: 'Logo entferne', bLogoErr: 'S Logo hät nöd chöne verarbeitet werde. Erlaubt sind PNG, JPEG oder WebP.', bNone: 'nöd festgleit', bOwn: 'eigeni Iistellig', bFromOrg: 'vo de Organisation', bFromTeam: 'vom Team', bFromFolder: 'vom Ordner «{n}»', bTplH: 'Vorlage', bTplEmpty: 'No kei Vorlage. Spicher si bim Erstelle vo ere Terminsuechi oder Umfrag mit «Als Vorlag für Organisation oder Team spichere».', bTplOrg: 'vo de Organisation', bTplOwn: 'eigeni Vorlag', bTplOver: 'ersetzt d Vorlag vo de Organisation', bTplDel: 'Lösche', bTplDelC: 'Vorlag «{n}» lösche?', bKindT: 'Terminsuechi', bKindS: 'Umfrag', bResetTeam: 'Logo und Farb uf Organisation zrugsetze', bResetC: 'Eigets Logo und eigeni Farb vo dem Team entferne? Nachher gälted wieder d Vorgabe vo de Organisation.', bSaved: 'Gspeicheret.', bSavedAll: 'Gspeicheret und a alli Teams verteilt.', bSyncFail: 'Bi {n} Team(s) händ d Vorgabe nöd chöne aktualisiert werde. Bitte spöter nomal probiere.', errVaultSize: 'De Spicher isch voll (Logos und Vorlage). Entfern es Logo oder e Vorlag und probier nomal.', fBrandMenu: 'Vorlag, Logo und Farb', fBrandH: 'Ordner «{n}»: Vorlag, Logo und Farb', fTplT: 'Vorlag für neui Terminsuechine', fTplS: 'Vorlag für neui Umfrage', fTplInherit: 'Wie übergordnet (kei eigeni Zuewiisig)', fBrandHint: 'Gilt für dä Ordner und alli Unterordner. Ohni eigeni Aagab gilt d Iistellig vom übergordnete Ordner, denn vom Team, denn vo de Organisation.', fEffective: 'Wirksam i dem Ordner:', fClose: 'Fertig', createTermin: 'Terminsuechi erstelle', createSurvey: 'Umfrag erstelle', createHint: 'Öffnet s Werchzüg mit Vorlag, Logo und Farb vo dem Ordner. D fertigi Umfrag wird automatisch da abgleit.', createHintT: 'Öffnet s Werchzüg mit Vorlag, Logo und Farb vo dem Team. D fertigi Umfrag wird automatisch da abgleit.', noTpl: 'kei' },
    fr: { tabBrand: 'Modèles et image de marque', bOrgH: 'Paramètres pour toutes les équipes', bOrgIntro: 'Le logo, la couleur et les modèles définis ici s’appliquent à toutes les équipes. Une équipe peut les remplacer pour elle-même ; jusque-là, tes paramètres s’appliquent.', bTeamH: 'Équipe « {n} »', bTeamIntro: 'Tant que cette équipe ne définit rien de propre, les paramètres de l’organisation s’appliquent. Dès qu’un logo, une couleur ou un modèle du même nom est enregistré ici, il ne vaut que pour cette équipe.', bColor: 'Couleur', bColorReset: 'Supprimer la couleur', bSize: 'Taille du logo', bSizeReset: 'Taille standard', bLogo: 'Logo', bLogoPick: 'Choisir un logo', bLogoRemove: 'Supprimer le logo', bLogoErr: 'Le logo n’a pas pu être traité. Formats acceptés : PNG, JPEG ou WebP.', bNone: 'non défini', bOwn: 'réglage propre', bFromOrg: 'de l’organisation', bFromTeam: 'de l’équipe', bFromFolder: 'du dossier « {n} »', bTplH: 'Modèles', bTplEmpty: 'Pas encore de modèles. Enregistre-les lors de la création d’un sondage de dates ou d’un sondage avec « Enregistrer comme modèle pour l’organisation ou l’équipe ».', bTplOrg: 'de l’organisation', bTplOwn: 'modèle propre', bTplOver: 'remplace le modèle de l’organisation', bTplDel: 'Supprimer', bTplDelC: 'Supprimer le modèle « {n} » ?', bKindT: 'Sondage de dates', bKindS: 'Sondage', bResetTeam: 'Rétablir le logo et la couleur de l’organisation', bResetC: 'Supprimer le logo et la couleur propres à cette équipe ? Les paramètres de l’organisation s’appliqueront de nouveau.', bSaved: 'Enregistré.', bSavedAll: 'Enregistré et distribué à toutes les équipes.', bSyncFail: 'Les paramètres n’ont pas pu être mis à jour pour {n} équipe(s). Réessaie plus tard.', errVaultSize: 'L’espace est plein (logos et modèles). Supprime un logo ou un modèle et réessaie.', fBrandMenu: 'Modèle, logo et couleur', fBrandH: 'Dossier « {n} » : modèle, logo et couleur', fTplT: 'Modèle pour les nouveaux sondages de dates', fTplS: 'Modèle pour les nouveaux sondages', fTplInherit: 'Comme le niveau supérieur (aucune attribution propre)', fBrandHint: 'Vaut pour ce dossier et tous ses sous-dossiers. Sans indication propre, le réglage du dossier parent s’applique, puis celui de l’équipe, puis celui de l’organisation.', fEffective: 'En vigueur dans ce dossier :', fClose: 'Terminé', createTermin: 'Créer un sondage de dates', createSurvey: 'Créer un sondage', createHint: 'Ouvre l’outil avec le modèle, le logo et la couleur de ce dossier. Le sondage terminé est classé automatiquement ici.', createHintT: 'Ouvre l’outil avec le modèle, le logo et la couleur de cette équipe. Le sondage terminé est classé automatiquement ici.', noTpl: 'aucun' },
    it: { tabBrand: 'Modelli e marchio', bOrgH: 'Impostazioni per tutti i team', bOrgIntro: 'Logo, colore e modelli definiti qui valgono per tutti i team. Un team può sostituirli per sé; fino ad allora valgono le tue impostazioni.', bTeamH: 'Team «{n}»', bTeamIntro: 'Finché questo team non definisce nulla di proprio, valgono le impostazioni dell’organizzazione. Non appena qui è salvato un logo, un colore o un modello con lo stesso nome, vale solo per questo team.', bColor: 'Colore', bColorReset: 'Rimuovi colore', bSize: 'Dimensione del logo', bSizeReset: 'Dimensione standard', bLogo: 'Logo', bLogoPick: 'Scegli logo', bLogoRemove: 'Rimuovi logo', bLogoErr: 'Impossibile elaborare il logo. Formati ammessi: PNG, JPEG o WebP.', bNone: 'non definito', bOwn: 'impostazione propria', bFromOrg: 'dall’organizzazione', bFromTeam: 'dal team', bFromFolder: 'dalla cartella «{n}»', bTplH: 'Modelli', bTplEmpty: 'Ancora nessun modello. Salvali durante la creazione di un sondaggio sulle date o di un sondaggio con «Salva come modello per organizzazione o team».', bTplOrg: 'dall’organizzazione', bTplOwn: 'modello proprio', bTplOver: 'sostituisce il modello dell’organizzazione', bTplDel: 'Elimina', bTplDelC: 'Eliminare il modello «{n}»?', bKindT: 'Sondaggio sulle date', bKindS: 'Sondaggio', bResetTeam: 'Ripristina logo e colore dell’organizzazione', bResetC: 'Rimuovere logo e colore propri di questo team? Torneranno a valere le impostazioni dell’organizzazione.', bSaved: 'Salvato.', bSavedAll: 'Salvato e distribuito a tutti i team.', bSyncFail: 'Impossibile aggiornare le impostazioni per {n} team. Riprova più tardi.', errVaultSize: 'Lo spazio è esaurito (logo e modelli). Rimuovi un logo o un modello e riprova.', fBrandMenu: 'Modello, logo e colore', fBrandH: 'Cartella «{n}»: modello, logo e colore', fTplT: 'Modello per i nuovi sondaggi sulle date', fTplS: 'Modello per i nuovi sondaggi', fTplInherit: 'Come il livello superiore (nessuna assegnazione propria)', fBrandHint: 'Vale per questa cartella e tutte le sottocartelle. Senza indicazione propria vale l’impostazione della cartella superiore, poi quella del team, poi quella dell’organizzazione.', fEffective: 'In vigore in questa cartella:', fClose: 'Fatto', createTermin: 'Crea sondaggio sulle date', createSurvey: 'Crea sondaggio', createHint: 'Apre lo strumento con modello, logo e colore di questa cartella. Il sondaggio finito viene archiviato qui automaticamente.', createHintT: 'Apre lo strumento con modello, logo e colore di questo team. Il sondaggio finito viene archiviato qui automaticamente.', noTpl: 'nessuno' },
    en: { tabBrand: 'Templates & branding', bOrgH: 'Defaults for all teams', bOrgIntro: 'The logo, colour and templates you set here apply to all teams. A team can override them for itself; until then your defaults apply.', bTeamH: 'Team “{n}”', bTeamIntro: 'As long as this team sets nothing of its own, the organisation’s defaults apply. Once a logo, colour or same-named template is stored here, it applies to this team only.', bColor: 'Colour', bColorReset: 'Remove colour', bSize: 'Logo size', bSizeReset: 'Default size', bLogo: 'Logo', bLogoPick: 'Choose logo', bLogoRemove: 'Remove logo', bLogoErr: 'The logo could not be processed. Allowed: PNG, JPEG or WebP.', bNone: 'not set', bOwn: 'own setting', bFromOrg: 'from the organisation', bFromTeam: 'from the team', bFromFolder: 'from folder “{n}”', bTplH: 'Templates', bTplEmpty: 'No templates yet. Save them while creating a date poll or survey with “Save as template for organisation or team”.', bTplOrg: 'from the organisation', bTplOwn: 'own template', bTplOver: 'replaces the organisation’s template', bTplDel: 'Delete', bTplDelC: 'Delete template “{n}”?', bKindT: 'Date poll', bKindS: 'Survey', bResetTeam: 'Reset logo and colour to the organisation’s', bResetC: 'Remove this team’s own logo and colour? The organisation’s defaults will apply again.', bSaved: 'Saved.', bSavedAll: 'Saved and distributed to all teams.', bSyncFail: 'The defaults could not be updated for {n} team(s). Please try again later.', errVaultSize: 'Storage is full (logos and templates). Remove a logo or a template and try again.', fBrandMenu: 'Template, logo and colour', fBrandH: 'Folder “{n}”: template, logo and colour', fTplT: 'Template for new date polls', fTplS: 'Template for new surveys', fTplInherit: 'Same as parent (no own assignment)', fBrandHint: 'Applies to this folder and all subfolders. Without its own setting, the parent folder’s applies, then the team’s, then the organisation’s.', fEffective: 'In effect in this folder:', fClose: 'Done', createTermin: 'Create date poll', createSurvey: 'Create survey', createHint: 'Opens the tool with this folder’s template, logo and colour. The finished poll is filed here automatically.', createHintT: 'Opens the tool with this team’s template, logo and colour. The finished poll is filed here automatically.', noTpl: 'none' },
  };
  Object.keys(Z).forEach(function (l) { if (D[l]) Object.assign(D[l], Z[l]); });

  /* Seit 2.68.0: Mehrere Organisationen pro Konto – Umschalter, Austreten, Organisationsname (neue Schlüssel; bestehende Texte unverändert) */
  var M = {
    de: { pickL: 'Organisation wählen', pickHint: 'Premium, Dateianhang, Branding und Vorlagen gelten für die gewählte Organisation.', orgFallback: 'Organisation #{n}', orgAdminMark: '{n} (Admin)', orgLicOff: '{n} – Lizenz nicht aktiv',
      leaveBtn: 'Organisation verlassen', leaveC: 'Diese Organisation wirklich verlassen? Du siehst danach ihre Teams und Umfragen nicht mehr. Die Umfragen selbst bleiben bestehen. Ein Admin kann dich später wieder einladen.', left: 'Du hast die Organisation verlassen.',
      errTooMany: 'Ein Konto kann höchstens zu 10 Organisationen gehören.', invAlready: 'Du bist bereits Mitglied dieser Organisation.', invMore: 'Nach dem Beitritt wählst du oben, mit welcher Organisation du arbeitest.',
      orgNameL: 'Name der Organisation', orgNameHint: 'Erscheint bei allen Mitgliedern im Umschalter (verschlüsselt gespeichert). Wichtig, wenn Personen zu mehreren Organisationen gehören.', orgNameBtn: 'Namen speichern', orgNamePh: 'z. B. Turnverein Muster' },
    ch: { pickL: 'Organisation wähle', pickHint: 'Premium, Dateiaahang, Branding und Vorlage gälted für die gwählt Organisation.', orgFallback: 'Organisation #{n}', orgAdminMark: '{n} (Admin)', orgLicOff: '{n} – Lizänz nöd aktiv',
      leaveBtn: 'Organisation verlah', leaveC: 'Die Organisation würkli verlah? Du gsehsch nachher ihri Teams und Umfraage nüme. D Umfraage selber blibed bestah. En Admin cha di spöter wieder iilade.', left: 'Du hesch d Organisation verlah.',
      errTooMany: 'Es Konto cha höchstens zu 10 Organisatione ghöre.', invAlready: 'Du bisch scho Mitglied vo dere Organisation.', invMore: 'Nach em Biitritt wählsch obe, mit welere Organisation du schaffsch.',
      orgNameL: 'Name vo dr Organisation', orgNameHint: 'Erschiint bi allne Mitglieder im Umschalter (verschlüsslet gspeicheret). Wichtig, wenn Persone zu mehrere Organisatione ghöred.', orgNameBtn: 'Name speichere', orgNamePh: 'z. B. Turnverein Muster' },
    fr: { pickL: 'Choisir l’organisation', pickHint: 'Premium, pièces jointes, image de marque et modèles s’appliquent à l’organisation choisie.', orgFallback: 'Organisation #{n}', orgAdminMark: '{n} (admin)', orgLicOff: '{n} – licence inactive',
      leaveBtn: 'Quitter l’organisation', leaveC: 'Quitter vraiment cette organisation ? Tu ne verras plus ses équipes ni ses sondages. Les sondages eux-mêmes restent. Un admin peut te réinviter plus tard.', left: 'Tu as quitté l’organisation.',
      errTooMany: 'Un compte peut appartenir à 10 organisations au maximum.', invAlready: 'Tu es déjà membre de cette organisation.', invMore: 'Après avoir rejoint l’organisation, choisis en haut avec laquelle tu travailles.',
      orgNameL: 'Nom de l’organisation', orgNameHint: 'Visible par tous les membres dans le sélecteur (stocké chiffré). Utile si des personnes appartiennent à plusieurs organisations.', orgNameBtn: 'Enregistrer le nom', orgNamePh: 'p. ex. Société de gym Exemple' },
    it: { pickL: 'Scegli l’organizzazione', pickHint: 'Premium, allegati, marchio e modelli valgono per l’organizzazione scelta.', orgFallback: 'Organizzazione #{n}', orgAdminMark: '{n} (admin)', orgLicOff: '{n} – licenza non attiva',
      leaveBtn: 'Lascia l’organizzazione', leaveC: 'Lasciare davvero questa organizzazione? Non vedrai più i suoi team e i suoi sondaggi. I sondaggi stessi restano. Un admin potrà invitarti di nuovo.', left: 'Hai lasciato l’organizzazione.',
      errTooMany: 'Un account può appartenere al massimo a 10 organizzazioni.', invAlready: 'Sei già membro di questa organizzazione.', invMore: 'Dopo l’adesione scegli in alto con quale organizzazione lavori.',
      orgNameL: 'Nome dell’organizzazione', orgNameHint: 'Visibile a tutti i membri nel selettore (salvato cifrato). Utile se alcune persone appartengono a più organizzazioni.', orgNameBtn: 'Salva nome', orgNamePh: 'ad es. Società di ginnastica Esempio' },
    en: { pickL: 'Choose organisation', pickHint: 'Premium, file attachments, branding and templates apply to the selected organisation.', orgFallback: 'Organisation #{n}', orgAdminMark: '{n} (admin)', orgLicOff: '{n} – licence not active',
      leaveBtn: 'Leave organisation', leaveC: 'Really leave this organisation? You will no longer see its teams and polls. The polls themselves stay. An admin can invite you again later.', left: 'You have left the organisation.',
      errTooMany: 'An account can belong to at most 10 organisations.', invAlready: 'You are already a member of this organisation.', invMore: 'After joining, choose at the top which organisation you work with.',
      orgNameL: 'Organisation name', orgNameHint: 'Shown to all members in the selector (stored encrypted). Useful when people belong to several organisations.', orgNameBtn: 'Save name', orgNamePh: 'e.g. Example Gym Club' }
  };
  Object.keys(M).forEach(function (l) { if (D[l]) Object.assign(D[l], M[l]); });

  /* Seit 2.89.1: Organisation gegliedert – Tabs «Team-Ablage · Mitglieder · Teams · Vorlagen & Branding · Einstellungen» (früher «Verwaltung» als lange Sammelseite).
     Nur neue Schlüssel; noTeamsAdmin verweist neu auf «Teams». BACKWARD COMPATIBILITY: bestehende Schlüssel (tabAdmin, membersH, teamsH …) bleiben unverändert vorhanden. */
  var G = {
    de: { tabMembers: 'Mitglieder', tabTeams: 'Teams', tabOrgSet: 'Einstellungen', mTeamsSum: 'Teams: {l}', mNoTeams: 'Keinem Team zugeordnet', dangerH: 'Gefahrenzone', noTeamsAdmin: 'Erstelle zuerst ein Team unter «Teams».' },
    ch: { tabMembers: 'Mitgliider', tabTeams: 'Teams', tabOrgSet: 'Iistellige', mTeamsSum: 'Teams: {l}', mNoTeams: 'Keim Team zueteilt', dangerH: 'Gfahrezone', noTeamsAdmin: 'Erstell zerscht es Team under «Teams».' },
    fr: { tabMembers: 'Membres', tabTeams: 'Équipes', tabOrgSet: 'Paramètres', mTeamsSum: 'Équipes : {l}', mNoTeams: 'Aucune équipe attribuée', dangerH: 'Zone dangereuse', noTeamsAdmin: 'Crée d’abord une équipe sous « Équipes ».' },
    it: { tabMembers: 'Membri', tabTeams: 'Team', tabOrgSet: 'Impostazioni', mTeamsSum: 'Team: {l}', mNoTeams: 'Nessun team assegnato', dangerH: 'Zona di pericolo', noTeamsAdmin: 'Crea prima un team in «Team».' },
    en: { tabMembers: 'Members', tabTeams: 'Teams', tabOrgSet: 'Settings', mTeamsSum: 'Teams: {l}', mNoTeams: 'No team assigned', dangerH: 'Danger zone', noTeamsAdmin: 'Create a team first under “Teams”.' }
  };
  Object.keys(G).forEach(function (l) { if (D[l]) Object.assign(D[l], G[l]); });
  /* Seit 2.101.0: vereinfachte Oberfläche (Segment-Leiste mit 4 Reitern, Zeilen mit Menü «⋯», Mitglieder-Filter). Nur neue Schlüssel; bestehende Texte unverändert. */
  var U = {
    de: { tabWorkS: 'Ablage', orgMeta: 'Teams: {t} · Mitglieder: {m}', orgMetaT: 'Teams: {t}', addExisting: 'Bestehende per Admin-Link hinzufügen', itemMenu: 'Aktionen für «{n}»', moveTo: 'In Ordner verschieben …', copyAdmin: 'Admin-Link kopieren', until: 'bis {d}', fltL: 'Mitglieder filtern', fltInv: 'Eingeladen', mAssign: 'Teams zuweisen', polls: 'Umfragen', teamMenu: 'Aktionen für Team «{n}»', tmOrder: 'Reihenfolge der Teams', folderPick: 'Ordner wählen', tNewH: 'Neues Team', fltNone: 'Keine Mitglieder in dieser Auswahl.' },
    ch: { tabWorkS: 'Ablag', orgMeta: 'Teams: {t} · Mitgliider: {m}', orgMetaT: 'Teams: {t}', addExisting: 'Bestehendi per Admin-Link hinzuefüege', itemMenu: 'Aktione für «{n}»', moveTo: 'In Ordner verschiebe …', copyAdmin: 'Admin-Link kopiere', until: 'bis {d}', fltL: 'Mitgliider filtere', fltInv: 'Iiglade', mAssign: 'Teams zueteile', polls: 'Umfrage', teamMenu: 'Aktione für Team «{n}»', tmOrder: 'Reihefolg vo de Teams', folderPick: 'Ordner wähle', tNewH: 'Neus Team', fltNone: 'Kei Mitgliider i dere Uswahl.' },
    fr: { tabWorkS: 'Classement', orgMeta: 'Équipes : {t} · Membres : {m}', orgMetaT: 'Équipes : {t}', addExisting: 'Ajouter un sondage existant via le lien admin', itemMenu: 'Actions pour « {n} »', moveTo: 'Déplacer dans un dossier …', copyAdmin: 'Copier le lien admin', until: 'jusqu’au {d}', fltL: 'Filtrer les membres', fltInv: 'Invités', mAssign: 'Attribuer des équipes', polls: 'Sondages', teamMenu: 'Actions pour l’équipe « {n} »', tmOrder: 'Ordre des équipes', folderPick: 'Choisir le dossier', tNewH: 'Nouvelle équipe', fltNone: 'Aucun membre dans cette sélection.' },
    it: { tabWorkS: 'Archivio', orgMeta: 'Team: {t} · Membri: {m}', orgMetaT: 'Team: {t}', addExisting: 'Aggiungi un sondaggio esistente tramite link admin', itemMenu: 'Azioni per «{n}»', moveTo: 'Sposta in una cartella …', copyAdmin: 'Copia link admin', until: 'fino al {d}', fltL: 'Filtra i membri', fltInv: 'Invitati', mAssign: 'Assegna team', polls: 'Sondaggi', teamMenu: 'Azioni per il team «{n}»', tmOrder: 'Ordine dei team', folderPick: 'Scegli la cartella', tNewH: 'Nuovo team', fltNone: 'Nessun membro in questa selezione.' },
    en: { tabWorkS: 'Files', orgMeta: 'Teams: {t} · Members: {m}', orgMetaT: 'Teams: {t}', addExisting: 'Add an existing poll via admin link', itemMenu: 'Actions for “{n}”', moveTo: 'Move to folder …', copyAdmin: 'Copy admin link', until: 'until {d}', fltL: 'Filter members', fltInv: 'Invited', mAssign: 'Assign teams', polls: 'Polls', teamMenu: 'Actions for team “{n}”', tmOrder: 'Team order', folderPick: 'Choose folder', tNewH: 'New team', fltNone: 'No members in this selection.' }
  };
  Object.keys(U).forEach(function (l) { if (D[l]) Object.assign(D[l], U[l]); });
  /* Seit 2.102.0: Team-Admin-Ansicht im selben Muster (ein Team zur Zeit, eine Liste mit Status, Menü «⋯»). Nur neue Schlüssel. */
  var V = {
    de: { tabMyTeam: 'Mein Team', tabMyTeams: 'Meine Teams', taInvBtn: 'Person einladen', taMeta: 'Mitglieder: {m} · Umfragen: {u}', stWaitS: 'Wartet auf Zuordnung' },
    ch: { tabMyTeam: 'Mis Team', tabMyTeams: 'Mini Teams', taInvBtn: 'Person iilade', taMeta: 'Mitgliider: {m} · Umfrage: {u}', stWaitS: 'Wartet uf Zueteilig' },
    fr: { tabMyTeam: 'Mon équipe', tabMyTeams: 'Mes équipes', taInvBtn: 'Inviter une personne', taMeta: 'Membres : {m} · Sondages : {u}', stWaitS: 'En attente d’attribution' },
    it: { tabMyTeam: 'Il mio team', tabMyTeams: 'I miei team', taInvBtn: 'Invita una persona', taMeta: 'Membri: {m} · Sondaggi: {u}', stWaitS: 'In attesa di assegnazione' },
    en: { tabMyTeam: 'My team', tabMyTeams: 'My teams', taInvBtn: 'Invite someone', taMeta: 'Members: {m} · Polls: {u}', stWaitS: 'Waiting to be added' }
  };
  Object.keys(V).forEach(function (l) { if (D[l]) Object.assign(D[l], V[l]); });
  /* Seit 2.103.0: Klick auf den Namen eines Mitglieds bzw. Teams öffnet/schliesst die Bearbeitung. Nur neue Schlüssel. */
  var T103 = {
    de: { editT: 'Bearbeiten', editOpen: '{n} bearbeiten', tMemH: 'Mitglieder im Team', tNoAct: 'Noch keine aktiven Mitglieder (ausser Admins).', tBrandH: 'Vorlage, Logo und Farbe', adminsAll: 'Admins der Organisation haben immer Zugriff auf alle Teams.' },
    ch: { editT: 'Bearbeite', editOpen: '{n} bearbeite', tMemH: 'Mitgliider im Team', tNoAct: 'No kei aktivi Mitgliider (usser Admins).', tBrandH: 'Vorlag, Logo und Farb', adminsAll: 'Admins vo de Organisation händ immer Zuegriff uf alli Teams.' },
    fr: { editT: 'Modifier', editOpen: 'Modifier {n}', tMemH: 'Membres de l’équipe', tNoAct: 'Aucun membre actif pour l’instant (hors admins).', tBrandH: 'Modèle, logo et couleur', adminsAll: 'Les admins de l’organisation ont toujours accès à toutes les équipes.' },
    it: { editT: 'Modifica', editOpen: 'Modifica {n}', tMemH: 'Membri del team', tNoAct: 'Ancora nessun membro attivo (admin esclusi).', tBrandH: 'Modello, logo e colore', adminsAll: 'Gli admin dell’organizzazione hanno sempre accesso a tutti i team.' },
    en: { editT: 'Edit', editOpen: 'Edit {n}', tMemH: 'Team members', tNoAct: 'No active members yet (apart from admins).', tBrandH: 'Template, logo and colour', adminsAll: 'Organisation admins always have access to all teams.' }
  };
  Object.keys(T103).forEach(function (l) { if (D[l]) Object.assign(D[l], T103[l]); });
  /* Seit 2.104.0: Rolle je Team als Segment-Schalter (Kein Zugriff · Mitglied · Team-Admin). Kurzformen für schmale Bildschirme. */
  var T104 = {
    de: { rNone: 'Kein Zugriff', rNoneS: 'Kein', rMem: 'Mitglied', rMemS: 'Mitglied', rTA: 'Team-Admin', rTAS: 'Admin', roleFor: 'Rolle für {n}', roleH: 'Rolle je Team', roleTeamH: 'Rollen im Team' },
    ch: { rNone: 'Kei Zuegriff', rNoneS: 'Kei', rMem: 'Mitglied', rMemS: 'Mitglied', rTA: 'Team-Admin', rTAS: 'Admin', roleFor: 'Rolle für {n}', roleH: 'Rolle pro Team', roleTeamH: 'Rolle im Team' },
    fr: { rNone: 'Aucun accès', rNoneS: 'Aucun', rMem: 'Membre', rMemS: 'Membre', rTA: 'Admin d’équipe', rTAS: 'Admin', roleFor: 'Rôle pour {n}', roleH: 'Rôle par équipe', roleTeamH: 'Rôles dans l’équipe' },
    it: { rNone: 'Nessun accesso', rNoneS: 'Nessuno', rMem: 'Membro', rMemS: 'Membro', rTA: 'Admin del team', rTAS: 'Admin', roleFor: 'Ruolo per {n}', roleH: 'Ruolo per team', roleTeamH: 'Ruoli nel team' },
    en: { rNone: 'No access', rNoneS: 'None', rMem: 'Member', rMemS: 'Member', rTA: 'Team admin', rTAS: 'Admin', roleFor: 'Role for {n}', roleH: 'Role per team', roleTeamH: 'Roles in the team' }
  };
  Object.keys(T104).forEach(function (l) { if (D[l]) Object.assign(D[l], T104[l]); });
  /* Seit 2.105.0: Beitritt per Code mit Freigabe durch den Org-Admin. Nur neue Schlüssel. */
  var T105 = {
    de: { jKeyBadS: 'Schlüssel verändert', jKeyBad: 'Achtung: Der Schlüssel dieser Anfrage wurde unterwegs verändert. Nicht freigeben – lehne sie ab und erstelle einen neuen Code.', jKeyOld: 'Ältere Anfrage ohne Schlüsselprüfung. Gib sie nur frei, wenn du die Person kennst.', errJoinKey: 'Freigabe abgebrochen: Der Schlüssel der Anfrage stimmt nicht. Es wurden keine Teams zugeteilt.', jH: 'Beitritt per Code', jIntro: 'Mitarbeitende können mit einem Code selbst eine Beitrittsanfrage stellen. Beitreten kann nur, wen du freigibst – dabei teilst du gleich die Teams zu.', jSwitch: 'Beitritt per Code erlauben', jCodeL: 'Beitrittscode', jCopy: 'Code kopieren', jCopyLink: 'Beitrittslink kopieren', jNew: 'Neuen Code erstellen', jNewC: 'Neuen Code erstellen? Der bisherige Code funktioniert danach nicht mehr. Offene Anfragen bleiben erhalten.', jHint: 'Ein neuer Code macht den bisherigen ungültig. Ausschalten stoppt neue Anfragen sofort; offene Anfragen kannst du weiterhin bearbeiten.', jOnDone: 'Beitritt per Code ist eingeschaltet.', jOffDone: 'Beitritt per Code ist ausgeschaltet.', jNewDone: 'Neuer Code erstellt.', jLost: 'Der Code ist nicht mehr lesbar (z. B. nach dem Speichern mit einem älteren Programmstand). Erstelle einen neuen Code.', jMailL: 'Info-Mail bei neuen Anfragen', jMailPh: 'E-Mail-Adresse', jMailHint: 'Höchstens alle 10 Minuten eine kurze Nachricht ohne Namen. Die Adresse wird nur dafür gespeichert und beim Ausschalten gelöscht.', jMailSave: 'Speichern', jMailSaved: 'Info-Mail gespeichert.', jMailOff: 'Info-Mail ausgeschaltet.',
      jJoinH: 'Einer Organisation beitreten', jJoinIntro: 'Den Beitrittscode erhältst du von deiner Organisation.', jCodeFmt: '16 Zeichen, z. B. 7K4Q-M9XD-2PWA-H3TN', jOrgOk: 'Organisation: {n}', jOrgFound: 'Organisation gefunden', jCodeBad: 'Diesen Code kennen wir nicht. Prüfe die Eingabe oder frage nach dem aktuellen Code.', jNameL: 'Dein Name', jNameHint: 'So sieht dich der Admin in der Anfrage – zusammen mit deinem Login ({u}).', jSend: 'Anfrage senden', jNeedName: 'Bitte gib deinen Namen an.', jSent: 'Anfrage gesendet.', jWaitH: 'Anfrage gesendet', jWaitT: '«{n}» muss deine Anfrage noch freigeben. Du siehst die Team-Ablage, sobald du freigegeben bist.', jWaitTx: 'Die Organisation muss deine Anfrage noch freigeben. Du siehst die Team-Ablage, sobald du freigegeben bist.', jWaitMeta: 'Gesendet am {d}', jWithdraw: 'Anfrage zurückziehen', jWithdrawC: 'Anfrage zurückziehen?', jWithdrawn: 'Anfrage zurückgezogen.', jJoinBtn: 'Mit Beitrittscode beitreten', jLoginH: 'Du hast einen Beitrittscode erhalten', jS2b: '«Anfrage senden»', jS2r: ' anklicken. Sobald die Organisation dich freigibt, siehst du ihre Team-Ablage.',
      fltReq: 'Anfragen', stReq: 'Anfrage', jReqMeta: 'angefragt am {d}', jLoginOk: 'Login bestätigt', jLoginBad: 'Login passt nicht zum Konto', jLoginBadC: 'Der angegebene Login passt nicht zum anfragenden Konto. Trotzdem freigeben?', jUnknown: 'Unbekannte Person', jUnread: 'Die Angaben dieser Anfrage sind nicht lesbar (älterer Code). Lehne sie im Zweifel ab.', jAssignH: 'Teams zuteilen', jApprove: 'Freigeben', jApprove1: 'Freigeben & 1 Team zuteilen', jApproveN: 'Freigeben & {n} Teams zuteilen', jDecline: 'Ablehnen', jDeclineC: 'Anfrage von «{n}» ablehnen?', jApproved: '{n} ist jetzt Mitglied.', jDeclined: 'Anfrage abgelehnt.', jBanner1: '1 Beitrittsanfrage wartet', jBannerN: '{n} Beitrittsanfragen warten', jShow: 'Ansehen', jBadgeSr: '{n} offene Anfragen', errReqMany: 'Zu viele offene Anfragen. Bitte versuche es später nochmals.', errReqExp: 'Diese Anfrage ist abgelaufen.', errJoinCode: 'Diesen Code kennen wir nicht.' },
    ch: { jKeyBadS: 'Schlüssel veränderet', jKeyBad: 'Achtung: De Schlüssel vo dere Aafroog isch unterwegs veränderet worde. Nöd freigä – lehn si ab und erstell en neue Code.', jKeyOld: 'Älteri Aafroog ohni Schlüsselprüefig. Gib si nur frei, wenn du d Person kennsch.', errJoinKey: 'Freigab abbroche: De Schlüssel vo de Aafroog stimmt nöd. Es sind kei Teams zueteilt worde.', jH: 'Biitritt per Code', jIntro: 'Mitarbeitendi chönd mit eme Code sälber e Biitrittsaafroog stelle. Biitrete cha nur, wär du freigisch – debii teilsch grad d Teams zue.', jSwitch: 'Biitritt per Code erlaube', jCodeL: 'Biitrittscode', jCopy: 'Code kopiere', jCopyLink: 'Biitrittslink kopiere', jNew: 'Neue Code erstelle', jNewC: 'Neue Code erstelle? De bisherig Code funktioniert nachher nüme. Offeni Aafrooge bliibed erhalte.', jHint: 'En neue Code macht de bisherig ungültig. Uusschalte stoppt neui Aafrooge sofort; offeni Aafrooge chasch wiiterhin bearbeite.', jOnDone: 'Biitritt per Code isch iigschalte.', jOffDone: 'Biitritt per Code isch uusgschalte.', jNewDone: 'Neue Code erstellt.', jLost: 'De Code isch nüme läsbar (z. B. nach em Speichere mit eme ältere Programmstand). Erstell en neue Code.', jMailL: 'Info-Mail bi neue Aafrooge', jMailPh: 'E-Mail-Adrässe', jMailHint: 'Höchstens alli 10 Minute e churzi Nachricht ohni Name. D Adrässe wird nur debii gspeicheret und bim Uusschalte glöscht.', jMailSave: 'Speichere', jMailSaved: 'Info-Mail gspeicheret.', jMailOff: 'Info-Mail uusgschalte.',
      jJoinH: 'Ere Organisation biitrete', jJoinIntro: 'De Biitrittscode überchunsch vo dinere Organisation.', jCodeFmt: '16 Zeiche, z. B. 7K4Q-M9XD-2PWA-H3TN', jOrgOk: 'Organisation: {n}', jOrgFound: 'Organisation gfunde', jCodeBad: 'Dä Code kenned mir nöd. Prüef d Iigab oder frog nach em aktuelle Code.', jNameL: 'Din Name', jNameHint: 'So gseht di de Admin i de Aafroog – zäme mit dim Login ({u}).', jSend: 'Aafroog sände', jNeedName: 'Bitte gib din Name aa.', jSent: 'Aafroog gsändet.', jWaitH: 'Aafroog gsändet', jWaitT: '«{n}» mues dini Aafroog no freigä. Du gsehsch d Team-Ablag, sobald du freigä bisch.', jWaitTx: 'D Organisation mues dini Aafroog no freigä. Du gsehsch d Team-Ablag, sobald du freigä bisch.', jWaitMeta: 'Gsändet am {d}', jWithdraw: 'Aafroog zruggzieh', jWithdrawC: 'Aafroog zruggzieh?', jWithdrawn: 'Aafroog zruggzoge.', jJoinBtn: 'Mit Biitrittscode biitrete', jLoginH: 'Du häsch en Biitrittscode übercho', jS2b: '«Aafroog sände»', jS2r: ' aaglicke. Sobald d Organisation di freigit, gsehsch ihri Team-Ablag.',
      fltReq: 'Aafrooge', stReq: 'Aafroog', jReqMeta: 'aagfrogt am {d}', jLoginOk: 'Login bestätigt', jLoginBad: 'Login passt nöd zum Konto', jLoginBadC: 'De aagä Login passt nöd zum aafroogende Konto. Glich freigä?', jUnknown: 'Unbekannti Person', jUnread: 'D Aagabe vo dere Aafroog sind nöd läsbar (älterer Code). Lehn si im Zwiifel ab.', jAssignH: 'Teams zueteile', jApprove: 'Freigä', jApprove1: 'Freigä & 1 Team zueteile', jApproveN: 'Freigä & {n} Teams zueteile', jDecline: 'Ablehne', jDeclineC: 'Aafroog vo «{n}» ablehne?', jApproved: '{n} isch jetzt Mitglied.', jDeclined: 'Aafroog abglehnt.', jBanner1: '1 Biitrittsaafroog wartet', jBannerN: '{n} Biitrittsaafrooge warted', jShow: 'Aaluege', jBadgeSr: '{n} offeni Aafrooge', errReqMany: 'Z vill offeni Aafrooge. Bitte probier s spöter nomol.', errReqExp: 'Die Aafroog isch abgloffe.', errJoinCode: 'Dä Code kenned mir nöd.' },
    fr: { jKeyBadS: 'Clé modifiée', jKeyBad: 'Attention : la clé de cette demande a été modifiée en chemin. Ne l’accepte pas – refuse-la et crée un nouveau code.', jKeyOld: 'Ancienne demande sans vérification de clé. Accepte-la seulement si tu connais la personne.', errJoinKey: 'Acceptation annulée : la clé de la demande ne correspond pas. Aucune équipe n’a été attribuée.', jH: 'Adhésion par code', jIntro: 'Les collaborateurs peuvent envoyer eux-mêmes une demande d’adhésion avec un code. Seules les personnes que tu acceptes peuvent rejoindre l’organisation – et tu leur attribues directement les équipes.', jSwitch: 'Autoriser l’adhésion par code', jCodeL: 'Code d’adhésion', jCopy: 'Copier le code', jCopyLink: 'Copier le lien d’adhésion', jNew: 'Créer un nouveau code', jNewC: 'Créer un nouveau code ? L’ancien code ne fonctionnera plus. Les demandes en attente sont conservées.', jHint: 'Un nouveau code invalide l’ancien. La désactivation arrête immédiatement les nouvelles demandes ; tu peux toujours traiter celles en attente.', jOnDone: 'L’adhésion par code est activée.', jOffDone: 'L’adhésion par code est désactivée.', jNewDone: 'Nouveau code créé.', jLost: 'Le code n’est plus lisible (p. ex. après un enregistrement avec une ancienne version). Crée un nouveau code.', jMailL: 'E-mail d’information pour les nouvelles demandes', jMailPh: 'Adresse e-mail', jMailHint: 'Au plus un court message sans nom toutes les 10 minutes. L’adresse n’est enregistrée qu’à cette fin et supprimée à la désactivation.', jMailSave: 'Enregistrer', jMailSaved: 'E-mail d’information enregistré.', jMailOff: 'E-mail d’information désactivé.',
      jJoinH: 'Rejoindre une organisation', jJoinIntro: 'Ton organisation te transmet le code d’adhésion.', jCodeFmt: '16 caractères, p. ex. 7K4Q-M9XD-2PWA-H3TN', jOrgOk: 'Organisation : {n}', jOrgFound: 'Organisation trouvée', jCodeBad: 'Nous ne connaissons pas ce code. Vérifie la saisie ou demande le code actuel.', jNameL: 'Ton nom', jNameHint: 'C’est ainsi que l’admin te voit dans la demande – avec ton identifiant ({u}).', jSend: 'Envoyer la demande', jNeedName: 'Indique ton nom.', jSent: 'Demande envoyée.', jWaitH: 'Demande envoyée', jWaitT: '« {n} » doit encore accepter ta demande. Tu verras l’espace d’équipe dès que tu seras accepté.', jWaitTx: 'L’organisation doit encore accepter ta demande. Tu verras l’espace d’équipe dès que tu seras accepté.', jWaitMeta: 'Envoyée le {d}', jWithdraw: 'Retirer la demande', jWithdrawC: 'Retirer la demande ?', jWithdrawn: 'Demande retirée.', jJoinBtn: 'Rejoindre avec un code', jLoginH: 'Tu as reçu un code d’adhésion', jS2b: '« Envoyer la demande »', jS2r: ' : clique dessus. Dès que l’organisation t’accepte, tu vois son espace d’équipe.',
      fltReq: 'Demandes', stReq: 'Demande', jReqMeta: 'demande du {d}', jLoginOk: 'Identifiant confirmé', jLoginBad: 'L’identifiant ne correspond pas au compte', jLoginBadC: 'L’identifiant indiqué ne correspond pas au compte demandeur. Accepter quand même ?', jUnknown: 'Personne inconnue', jUnread: 'Les données de cette demande ne sont pas lisibles (ancien code). En cas de doute, refuse-la.', jAssignH: 'Attribuer des équipes', jApprove: 'Accepter', jApprove1: 'Accepter & attribuer 1 équipe', jApproveN: 'Accepter & attribuer {n} équipes', jDecline: 'Refuser', jDeclineC: 'Refuser la demande de « {n} » ?', jApproved: '{n} est maintenant membre.', jDeclined: 'Demande refusée.', jBanner1: '1 demande d’adhésion en attente', jBannerN: '{n} demandes d’adhésion en attente', jShow: 'Voir', jBadgeSr: '{n} demandes en attente', errReqMany: 'Trop de demandes en attente. Réessaie plus tard.', errReqExp: 'Cette demande a expiré.', errJoinCode: 'Nous ne connaissons pas ce code.' },
    it: { jKeyBadS: 'Chiave modificata', jKeyBad: 'Attenzione: la chiave di questa richiesta è stata modificata lungo il percorso. Non approvarla – rifiutala e crea un nuovo codice.', jKeyOld: 'Richiesta precedente senza verifica della chiave. Approvala solo se conosci la persona.', errJoinKey: 'Approvazione annullata: la chiave della richiesta non corrisponde. Nessun team è stato assegnato.', jH: 'Adesione con codice', jIntro: 'I collaboratori possono inviare da soli una richiesta di adesione con un codice. Entra solo chi approvi tu – e gli assegni subito i team.', jSwitch: 'Consenti l’adesione con codice', jCodeL: 'Codice di adesione', jCopy: 'Copia codice', jCopyLink: 'Copia link di adesione', jNew: 'Crea nuovo codice', jNewC: 'Creare un nuovo codice? Il codice attuale non funzionerà più. Le richieste in sospeso restano.', jHint: 'Un nuovo codice rende non valido quello precedente. Disattivando, le nuove richieste si fermano subito; quelle in sospeso puoi continuare a gestirle.', jOnDone: 'Adesione con codice attivata.', jOffDone: 'Adesione con codice disattivata.', jNewDone: 'Nuovo codice creato.', jLost: 'Il codice non è più leggibile (p. es. dopo un salvataggio con una versione precedente). Crea un nuovo codice.', jMailL: 'E-mail informativa per nuove richieste', jMailPh: 'Indirizzo e-mail', jMailHint: 'Al massimo un breve messaggio senza nomi ogni 10 minuti. L’indirizzo viene salvato solo a questo scopo ed eliminato alla disattivazione.', jMailSave: 'Salva', jMailSaved: 'E-mail informativa salvata.', jMailOff: 'E-mail informativa disattivata.',
      jJoinH: 'Unisciti a un’organizzazione', jJoinIntro: 'Il codice di adesione te lo dà la tua organizzazione.', jCodeFmt: '16 caratteri, p. es. 7K4Q-M9XD-2PWA-H3TN', jOrgOk: 'Organizzazione: {n}', jOrgFound: 'Organizzazione trovata', jCodeBad: 'Non conosciamo questo codice. Controlla l’inserimento o chiedi il codice attuale.', jNameL: 'Il tuo nome', jNameHint: 'Così ti vede l’admin nella richiesta – insieme al tuo login ({u}).', jSend: 'Invia richiesta', jNeedName: 'Indica il tuo nome.', jSent: 'Richiesta inviata.', jWaitH: 'Richiesta inviata', jWaitT: '«{n}» deve ancora approvare la tua richiesta. Vedrai l’archivio del team non appena sarai approvato.', jWaitTx: 'L’organizzazione deve ancora approvare la tua richiesta. Vedrai l’archivio del team non appena sarai approvato.', jWaitMeta: 'Inviata il {d}', jWithdraw: 'Ritira richiesta', jWithdrawC: 'Ritirare la richiesta?', jWithdrawn: 'Richiesta ritirata.', jJoinBtn: 'Unisciti con un codice', jLoginH: 'Hai ricevuto un codice di adesione', jS2b: '«Invia richiesta»', jS2r: ': cliccaci. Appena l’organizzazione ti approva, vedi il suo archivio del team.',
      fltReq: 'Richieste', stReq: 'Richiesta', jReqMeta: 'richiesta del {d}', jLoginOk: 'Login confermato', jLoginBad: 'Il login non corrisponde all’account', jLoginBadC: 'Il login indicato non corrisponde all’account richiedente. Approvare comunque?', jUnknown: 'Persona sconosciuta', jUnread: 'I dati di questa richiesta non sono leggibili (codice precedente). Nel dubbio, rifiutala.', jAssignH: 'Assegna team', jApprove: 'Approva', jApprove1: 'Approva & assegna 1 team', jApproveN: 'Approva & assegna {n} team', jDecline: 'Rifiuta', jDeclineC: 'Rifiutare la richiesta di «{n}»?', jApproved: '{n} ora è membro.', jDeclined: 'Richiesta rifiutata.', jBanner1: '1 richiesta di adesione in attesa', jBannerN: '{n} richieste di adesione in attesa', jShow: 'Vedi', jBadgeSr: '{n} richieste in sospeso', errReqMany: 'Troppe richieste in sospeso. Riprova più tardi.', errReqExp: 'Questa richiesta è scaduta.', errJoinCode: 'Non conosciamo questo codice.' },
    en: { jKeyBadS: 'Key changed', jKeyBad: 'Warning: the key of this request was changed on the way. Don’t approve it – decline it and create a new code.', jKeyOld: 'Older request without key check. Only approve it if you know the person.', errJoinKey: 'Approval stopped: the request’s key doesn’t match. No teams were assigned.', jH: 'Join by code', jIntro: 'Employees can send a join request themselves using a code. Only people you approve can join – and you assign their teams right away.', jSwitch: 'Allow joining by code', jCodeL: 'Join code', jCopy: 'Copy code', jCopyLink: 'Copy join link', jNew: 'Create new code', jNewC: 'Create a new code? The current code will stop working. Pending requests are kept.', jHint: 'A new code invalidates the previous one. Turning this off stops new requests immediately; you can still handle pending ones.', jOnDone: 'Joining by code is on.', jOffDone: 'Joining by code is off.', jNewDone: 'New code created.', jLost: 'The code can no longer be read (e.g. after saving with an older version). Create a new code.', jMailL: 'Info email for new requests', jMailPh: 'Email address', jMailHint: 'At most one short message without names every 10 minutes. The address is stored only for this and deleted when you turn it off.', jMailSave: 'Save', jMailSaved: 'Info email saved.', jMailOff: 'Info email turned off.',
      jJoinH: 'Join an organisation', jJoinIntro: 'Your organisation gives you the join code.', jCodeFmt: '16 characters, e.g. 7K4Q-M9XD-2PWA-H3TN', jOrgOk: 'Organisation: {n}', jOrgFound: 'Organisation found', jCodeBad: 'We don’t recognise this code. Check what you entered or ask for the current code.', jNameL: 'Your name', jNameHint: 'This is how the admin sees you in the request – together with your login ({u}).', jSend: 'Send request', jNeedName: 'Please enter your name.', jSent: 'Request sent.', jWaitH: 'Request sent', jWaitT: '“{n}” still has to approve your request. You’ll see the team files as soon as you’re approved.', jWaitTx: 'The organisation still has to approve your request. You’ll see the team files as soon as you’re approved.', jWaitMeta: 'Sent on {d}', jWithdraw: 'Withdraw request', jWithdrawC: 'Withdraw the request?', jWithdrawn: 'Request withdrawn.', jJoinBtn: 'Join with a code', jLoginH: 'You received a join code', jS2b: '“Send request”', jS2r: ': click it. As soon as the organisation approves you, you’ll see its team files.',
      fltReq: 'Requests', stReq: 'Request', jReqMeta: 'requested on {d}', jLoginOk: 'Login confirmed', jLoginBad: 'Login doesn’t match the account', jLoginBadC: 'The login given doesn’t match the requesting account. Approve anyway?', jUnknown: 'Unknown person', jUnread: 'The details of this request can’t be read (older code). If in doubt, decline it.', jAssignH: 'Assign teams', jApprove: 'Approve', jApprove1: 'Approve & assign 1 team', jApproveN: 'Approve & assign {n} teams', jDecline: 'Decline', jDeclineC: 'Decline the request from “{n}”?', jApproved: '{n} is now a member.', jDeclined: 'Request declined.', jBanner1: '1 join request waiting', jBannerN: '{n} join requests waiting', jShow: 'Review', jBadgeSr: '{n} pending requests', errReqMany: 'Too many pending requests. Please try again later.', errReqExp: 'This request has expired.', errJoinCode: 'We don’t recognise this code.' }
  };
  Object.keys(T105).forEach(function (l) { if (D[l]) Object.assign(D[l], T105[l]); });
  /* Seit 2.106.0: Einstellungen neu gegliedert (Abschnitte, durchgehend Schalter) und Einladungsnachricht zum Beitritt per Code. Nur neue Schlüssel. */
  var T106 = {
    de: { setGenH: 'Allgemein', setSecH: 'Sicherheit', jMsgOpen: 'Einladungsnachricht erstellen', jMsgH: 'Einladungsnachricht', jMsgIntro: 'Fertige Nachricht mit Beitrittslink, Code und Anleitung. Sie entsteht in deinem Browser – der Code gelangt dabei nicht zu unserem Server. Kopiere sie und füge sie in eine E-Mail an deine Mitarbeitenden ein.', jMsgLang: 'Sprache der Nachricht', jMsgPrev: 'Vorschau der Einladungsnachricht', jMsgCopy: 'Nachricht kopieren', jMsgCopyT: 'Als Text kopieren', jMsgMail: 'Im Mailprogramm öffnen', jMsgCopied: 'Nachricht kopiert. Füge sie jetzt in eine neue E-Mail ein.', jMsgHint: '«Nachricht kopieren» übernimmt die gestaltete Fassung mit Logo. «Im Mailprogramm öffnen» und «Als Text kopieren» verwenden die Textfassung.' },
    ch: { setGenH: 'Allgemein', setSecH: 'Sicherheit', jMsgOpen: 'Iiladigsnachricht erstelle', jMsgH: 'Iiladigsnachricht', jMsgIntro: 'Fertigi Nachricht mit Biitrittslink, Code und Aaleitig. Si entstaht i dim Browser – de Code chunnt debii nöd zu eusem Server. Kopier si und füeg si i es E-Mail a dini Mitarbeitende ii.', jMsgLang: 'Sproch vo de Nachricht', jMsgPrev: 'Vorschau vo de Iiladigsnachricht', jMsgCopy: 'Nachricht kopiere', jMsgCopyT: 'Als Text kopiere', jMsgMail: 'Im Mailprogramm ufmache', jMsgCopied: 'Nachricht kopiert. Füeg si jetzt i es neus E-Mail ii.', jMsgHint: '«Nachricht kopiere» übernimmt di gstalteti Fassig mit Logo. «Im Mailprogramm ufmache» und «Als Text kopiere» bruuched d Textfassig.' },
    fr: { setGenH: 'Général', setSecH: 'Sécurité', jMsgOpen: 'Créer le message d’invitation', jMsgH: 'Message d’invitation', jMsgIntro: 'Message prêt à l’emploi avec le lien d’adhésion, le code et la marche à suivre. Il est créé dans ton navigateur – le code ne parvient pas à notre serveur. Copie-le et colle-le dans un e-mail à tes collaborateurs.', jMsgLang: 'Langue du message', jMsgPrev: 'Aperçu du message d’invitation', jMsgCopy: 'Copier le message', jMsgCopyT: 'Copier en texte', jMsgMail: 'Ouvrir dans la messagerie', jMsgCopied: 'Message copié. Colle-le maintenant dans un nouvel e-mail.', jMsgHint: '« Copier le message » reprend la version mise en forme avec le logo. « Ouvrir dans la messagerie » et « Copier en texte » utilisent la version texte.' },
    it: { setGenH: 'Generale', setSecH: 'Sicurezza', jMsgOpen: 'Crea messaggio di invito', jMsgH: 'Messaggio di invito', jMsgIntro: 'Messaggio pronto con link di adesione, codice e istruzioni. Viene creato nel tuo browser – il codice non arriva al nostro server. Copialo e incollalo in un’e-mail ai tuoi collaboratori.', jMsgLang: 'Lingua del messaggio', jMsgPrev: 'Anteprima del messaggio di invito', jMsgCopy: 'Copia messaggio', jMsgCopyT: 'Copia come testo', jMsgMail: 'Apri nel programma di posta', jMsgCopied: 'Messaggio copiato. Ora incollalo in una nuova e-mail.', jMsgHint: '«Copia messaggio» riprende la versione formattata con il logo. «Apri nel programma di posta» e «Copia come testo» usano la versione testuale.' },
    en: { setGenH: 'General', setSecH: 'Security', jMsgOpen: 'Create invitation message', jMsgH: 'Invitation message', jMsgIntro: 'A ready-made message with the join link, the code and instructions. It is created in your browser – the code never reaches our server. Copy it and paste it into an email to your employees.', jMsgLang: 'Message language', jMsgPrev: 'Preview of the invitation message', jMsgCopy: 'Copy message', jMsgCopyT: 'Copy as text', jMsgMail: 'Open in mail app', jMsgCopied: 'Message copied. Now paste it into a new email.', jMsgHint: '“Copy message” uses the designed version with the logo. “Open in mail app” and “Copy as text” use the text version.' }
  };
  Object.keys(T106).forEach(function (l) { if (D[l]) Object.assign(D[l], T106[l]); });
  /* Seit 2.106.0: Texte der Einladungsnachricht (Beitritt per Code) in der gewählten Nachrichtensprache – unabhängig von der Sprache der Oberfläche.
     {org} = Name der Organisation in Anführungszeichen, {tab}/{send} = Beschriftungen der Oberfläche in dieser Sprache. */
  var JM = {
    de: { q: ['«', '»'], create: 'Konto erstellen', subj: 'Einladung: {name} auf terminsuche.ch', subjX: 'Einladung zu terminsuche.ch', hi: 'Hallo', lead: 'Du bist eingeladen, der Organisation {org} auf terminsuche.ch beizutreten. Dort findest du unsere gemeinsamen Terminsuchen und Umfragen.', leadX: 'Du bist eingeladen, unserer Organisation auf terminsuche.ch beizutreten. Dort findest du unsere gemeinsamen Terminsuchen und Umfragen.', stepsH: 'So trittst du bei', s1: 'Öffne den Beitrittslink.', cta: 'Beitritt starten', s2: 'Melde dich mit deinem Konto an – oder wähle «{create}», falls du noch keines hast. Das Konto ist kostenlos.', s3: 'Öffne den Reiter «{tab}». Der Beitrittscode ist bereits eingetragen: Gib deinen Namen ein und klicke auf «{send}».', s4: 'Sobald wir deine Anfrage freigegeben haben, siehst du dort die Team-Ablage.', codeH: 'Beitrittscode', codeT: 'Ist der Code nicht schon eingetragen? Öffne den Link nochmals oder tippe den Code im Reiter «{tab}» ein.', note: 'Der Code ist nur für Personen bestimmt, die zu uns gehören – bitte nicht weitergeben. In deiner Anfrage sehen wir deinen Namen und deinen Login.', foot: 'Diese Einladung wurde mit terminsuche.ch erstellt.', alt: 'terminsuche.ch Logo' },
    ch: { q: ['«', '»'], create: 'Konto erstelle', subj: 'Iiladig: {name} uf terminsuche.ch', subjX: 'Iiladig zu terminsuche.ch', hi: 'Hoi', lead: 'Du bisch iiglade, de Organisation {org} uf terminsuche.ch biiztrete. Det findsch eusi gmeinsame Terminsuechine und Umfrage.', leadX: 'Du bisch iiglade, eusere Organisation uf terminsuche.ch biiztrete. Det findsch eusi gmeinsame Terminsuechine und Umfrage.', stepsH: 'So trittsch bi', s1: 'Mach de Biitrittslink uf.', cta: 'Biitritt starte', s2: 'Mäld di mit dim Konto aa – oder wähl «{create}», wenn du no keis hesch. S Konto isch gratis.', s3: 'Mach de Riiter «{tab}» uf. De Biitrittscode isch scho iitreit: Gib din Name aa und glick uf «{send}».', s4: 'Sobald mir dini Aafroog freigä händ, gsehsch det d Team-Ablag.', codeH: 'Biitrittscode', codeT: 'Isch de Code nonig iitreit? Mach de Link nomol uf oder tipp de Code im Riiter «{tab}» ii.', note: 'De Code isch nur für Lüüt bestimmt, wo zu eus ghöred – bitte nöd wiitergä. I dinere Aafroog gsehnd mir din Name und dis Login.', foot: 'Die Iiladig isch mit terminsuche.ch erstellt worde.', alt: 'terminsuche.ch Logo' },
    fr: { q: ['« ', ' »'], create: 'Créer un compte', subj: 'Invitation : {name} sur terminsuche.ch', subjX: 'Invitation à terminsuche.ch', hi: 'Bonjour', lead: 'Nous t’invitons à rejoindre l’organisation {org} sur terminsuche.ch. Tu y trouveras les sondages de dates et les sondages de notre équipe.', leadX: 'Nous t’invitons à rejoindre notre organisation sur terminsuche.ch. Tu y trouveras les sondages de dates et les sondages de notre équipe.', stepsH: 'Comment nous rejoindre', s1: 'Ouvre le lien d’adhésion.', cta: 'Commencer l’adhésion', s2: 'Connecte-toi avec ton compte – ou choisis « {create} » si tu n’en as pas encore. Le compte est gratuit.', s3: 'Ouvre l’onglet « {tab} ». Le code d’adhésion est déjà saisi : indique ton nom et clique sur « {send} ».', s4: 'Dès que nous aurons accepté ta demande, tu y verras l’espace d’équipe.', codeH: 'Code d’adhésion', codeT: 'Le code n’est pas encore saisi ? Rouvre le lien ou saisis le code dans l’onglet « {tab} ».', note: 'Ce code est réservé aux personnes de notre organisation – merci de ne pas le transmettre. Dans ta demande, nous voyons ton nom et ton identifiant.', foot: 'Cette invitation a été créée avec terminsuche.ch.', alt: 'Logo terminsuche.ch' },
    it: { q: ['«', '»'], create: 'Crea account', subj: 'Invito: {name} su terminsuche.ch', subjX: 'Invito a terminsuche.ch', hi: 'Ciao', lead: 'Ti invitiamo a unirti all’organizzazione {org} su terminsuche.ch. Lì trovi i sondaggi sulle date e i sondaggi del nostro team.', leadX: 'Ti invitiamo a unirti alla nostra organizzazione su terminsuche.ch. Lì trovi i sondaggi sulle date e i sondaggi del nostro team.', stepsH: 'Come unirti', s1: 'Apri il link di adesione.', cta: 'Inizia l’adesione', s2: 'Accedi con il tuo account – oppure scegli «{create}» se non ne hai ancora uno. L’account è gratuito.', s3: 'Apri la scheda «{tab}». Il codice di adesione è già inserito: indica il tuo nome e clicca su «{send}».', s4: 'Appena avremo approvato la tua richiesta, lì vedrai l’archivio del team.', codeH: 'Codice di adesione', codeT: 'Il codice non è ancora inserito? Riapri il link oppure digita il codice nella scheda «{tab}».', note: 'Il codice è riservato alle persone della nostra organizzazione – per favore non inoltrarlo. Nella tua richiesta vediamo il tuo nome e il tuo login.', foot: 'Questo invito è stato creato con terminsuche.ch.', alt: 'Logo terminsuche.ch' },
    en: { q: ['“', '”'], create: 'Create account', subj: 'Invitation: {name} on terminsuche.ch', subjX: 'Invitation to terminsuche.ch', hi: 'Hello', lead: 'You’re invited to join the organisation {org} on terminsuche.ch. That’s where you’ll find our team’s date polls and surveys.', leadX: 'You’re invited to join our organisation on terminsuche.ch. That’s where you’ll find our team’s date polls and surveys.', stepsH: 'How to join', s1: 'Open the join link.', cta: 'Start joining', s2: 'Sign in with your account – or choose “{create}” if you don’t have one yet. The account is free.', s3: 'Open the “{tab}” tab. The join code is already filled in: enter your name and click “{send}”.', s4: 'As soon as we approve your request, you’ll see the team files there.', codeH: 'Join code', codeT: 'Code not filled in yet? Open the link again or type the code in the “{tab}” tab.', note: 'This code is only for people who belong to our organisation – please don’t pass it on. In your request we see your name and your login.', foot: 'This invitation was created with terminsuche.ch.', alt: 'terminsuche.ch logo' }
  };
  var H = null; // aktuelle Seite (host)
  /* Seit 2.149.0: Info-Mail bei Beitrittsanfragen: sofort (höchstens alle 10 Minuten) oder einmal täglich zur gewählten Stunde; Standard eingeschaltet. */
  var T149 = {
    de: { jMailHint2: 'Du erhältst eine Mail, wenn eine Person den Beitritt anfordert. Die Mail nennt keine Namen. Die Adresse wird nur dafür gespeichert und beim Ausschalten gelöscht.', jMailAddr: 'E-Mail-Adresse für die Info-Mail', jWhen: 'Wann möchtest du informiert werden?', jNow: 'Sofort bei neuen Anfragen', jNowHint: 'Höchstens alle 10 Minuten eine Mail. So vermeiden wir Spam und sparen Ressourcen.', jDay: 'Einmal täglich', jDayHint: 'Eine Zusammenfassung zur gewählten Uhrzeit. Ohne neue Anfragen kommt keine Mail.', jHour: 'Uhrzeit (Schweizer Zeit)', jMailAuto: 'Info-Mail für Beitrittsanfragen eingeschaltet. Du kannst sie unter Beitritt per Code anpassen.' },
    ch: { jMailHint2: 'Du überchunsch e Mail, wenn öpper de Biitritt aafroget. D Mail nennt kei Name. D Adrässe wird nur debii gspeicheret und bim Uusschalte glöscht.', jMailAddr: 'E-Mail-Adrässe für d Info-Mail', jWhen: 'Wänn wotsch informiert wärde?', jNow: 'Sofort bi neue Aafrooge', jNowHint: 'Höchstens alli 10 Minute e Mail. So vermeided mir Spam und spared Ressource.', jDay: 'Eimal am Tag', jDayHint: 'E Zämefassig zur gwählte Uhrziit. Ohni neui Aafrooge chunt kei Mail.', jHour: 'Uhrziit (Schwiizer Ziit)', jMailAuto: 'Info-Mail für Biitrittsaafrooge iigschalte. Du chasch si under Biitritt per Code aapasse.' },
    fr: { jMailHint2: 'Tu reçois un e-mail lorsqu’une personne demande à rejoindre l’organisation. L’e-mail ne contient aucun nom. L’adresse n’est enregistrée qu’à cette fin et supprimée à la désactivation.', jMailAddr: 'Adresse e-mail pour l’e-mail d’information', jWhen: 'Quand souhaites-tu être informé ?', jNow: 'Immédiatement pour les nouvelles demandes', jNowHint: 'Au plus un e-mail toutes les 10 minutes. Cela évite le spam et économise des ressources.', jDay: 'Une fois par jour', jDayHint: 'Un résumé à l’heure choisie. Sans nouvelle demande, aucun e-mail n’est envoyé.', jHour: 'Heure (heure suisse)', jMailAuto: 'E-mail d’information pour les demandes d’adhésion activé. Tu peux l’ajuster sous Adhésion par code.' },
    it: { jMailHint2: 'Ricevi un’e-mail quando una persona chiede di unirsi. L’e-mail non contiene nomi. L’indirizzo viene salvato solo a questo scopo e cancellato alla disattivazione.', jMailAddr: 'Indirizzo e-mail per l’e-mail informativa', jWhen: 'Quando vuoi essere informato?', jNow: 'Subito per le nuove richieste', jNowHint: 'Al massimo un’e-mail ogni 10 minuti. Così evitiamo lo spam e risparmiamo risorse.', jDay: 'Una volta al giorno', jDayHint: 'Un riepilogo all’ora scelta. Senza nuove richieste non arriva nessuna e-mail.', jHour: 'Ora (ora svizzera)', jMailAuto: 'E-mail informativa per le richieste di adesione attivata. Puoi modificarla in Adesione con codice.' },
    en: { jMailHint2: 'You receive an email when someone asks to join. The email contains no names. The address is only stored for this and deleted when you turn it off.', jMailAddr: 'Email address for the info email', jWhen: 'When would you like to be informed?', jNow: 'Right away for new requests', jNowHint: 'At most one email every 10 minutes. This avoids spam and saves resources.', jDay: 'Once a day', jDayHint: 'A summary at the time you choose. No email if there are no new requests.', jHour: 'Time (Swiss time)', jMailAuto: 'Info email for join requests turned on. You can adjust it under Join by code.' }
  };
  Object.keys(T149).forEach(function (l) { if (D[l]) Object.assign(D[l], T149[l]); });

  function tr(key, vars) {
    var lg = (H && H.lang && H.lang()) || 'de', s = (D[lg] && D[lg][key]) || D.de[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  }

  /* ---------- Hilfen ---------- */
  function b64u(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function rid(n) { return b64u(rnd(n)); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) return;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function btn(text, onclick, cls) { return el('button', { type: 'button', class: 'btn btn-sm ' + (cls || 'btn-ghost'), text: text, onclick: onclick }); }
  function fmtD(sec) { var d = new Date(sec * 1000); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); }
  function errText(e) {
    var c = e && e.code;
    var m = { admin_required: 'errAdmReq', admin_invalid: 'errAdmBad', admin_is_key: 'errAdmKey', admin_missing: 'errAdmMissing', // seit 2.128.0
      network: 'errNet', plan_required: 'errPlan', unknown_key: 'errKey', license_inactive: 'errLic', already_member: 'errMember', too_many_orgs: 'errTooMany', exists: 'errExists', bad_blob: 'errFull', org_admin: 'errAdminDel', bad_invite: 'invBad', mfa_setup_first: 'errMfaFirst', mfa_not_required: 'errMfaNotReq', mfa_org_required: 'mfaBanner', bad_email: 'errMail', mail_unavailable: 'errMailOff', rate_limited: 'errRate', update_required: 'errUpdate', forbidden: 'errForbidden', too_many_invites: 'errInvites', too_many_requests: 'errReqMany', request_expired: 'errReqExp', not_found_join: 'errJoinCode' };
    if (c === 'pkUpdate') return e.message; // seit 2.134.0: eigener Text statt des allgemeinen Update-Hinweises (2.63.0)
    if (c === 'errOrgKey' || c === 'errTeamKey' || c === 'errLinkFormat' || c === 'errVaultSize' || c === 'errJoinKey') return tr(c);
    return m[c] ? tr(m[c]) : tr('errGeneric', { c: c || (e && e.message) || '?' });
  }
  /* Seit 2.68.0 (BACKWARD COMPATIBILITY): Gewählte Organisation dieses Browser-Tabs (sessionStorage, nur die Kennung) und zwischengespeicherte Anzeigenamen.
     Der Server erhält sie als «orgSel»; fehlt sie, gilt die älteste Mitgliedschaft (= bisheriges Verhalten bei nur einer Organisation). */
  var SEL_KEY = 'tsu_org_sel', LBL_KEY = 'tsu_org_lbl', SEL_MEM = '', LBL_MEM = {};
  function getSel() { try { var v = sessionStorage.getItem(SEL_KEY); return v && /^[A-Za-z0-9_-]{16,32}$/.test(v) ? v : SEL_MEM; } catch (e) { return SEL_MEM; } }
  function setSel(v) { SEL_MEM = v || ''; try { if (v) sessionStorage.setItem(SEL_KEY, v); else sessionStorage.removeItem(SEL_KEY); } catch (e) { /* ignorieren */ } }
  function getLbls() { try { var o = JSON.parse(sessionStorage.getItem(LBL_KEY) || 'null'); return o && typeof o === 'object' ? o : LBL_MEM; } catch (e) { return LBL_MEM; } }
  function setLbl(id, name) {
    var o = Object.assign({}, getLbls()); o[id] = String(name || '').slice(0, 80); LBL_MEM = o;
    try { sessionStorage.setItem(LBL_KEY, JSON.stringify(o)); } catch (e) { /* ignorieren */ }
  }
  async function call(action, body) {
    var sel = getSel();
    var b = Object.assign({ user: H.user(), auth: H.auth() }, sel ? { orgSel: sel } : {}, body || {});
    return H.post(action, b);
  }

  /* ---------- Kryptografie ---------- */
  function aesKey(raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async function seal(raw, obj, aad) {
    var iv = rnd(12), key = await aesKey(raw);
    var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: aad }, key, enc.encode(JSON.stringify(obj))));
    var out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12); return b64u(out);
  }
  async function open(raw, blob, aad) {
    var d = unb64u(blob), key = await aesKey(raw);
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: aad }, key, d.slice(12))));
  }
  var ECDH = { name: 'ECDH', namedCurve: 'P-256' };
  async function genEcdh() {
    var kp = await crypto.subtle.generateKey(ECDH, true, ['deriveBits']);
    return { pub: b64u(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), priv: b64u(new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey))) };
  }
  /* Seit 2.83.0: Teamzuordnung schon beim Einladen vorbereiten. Der Teamschlüssel wird mit einem Schlüsselteil «k» gesperrt, der nur im Einladungslink steht
     (nie beim Server; bei Einladung per E-Mail läuft er einmal kurz für den Versand durch den Server). Das neue Mitglied öffnet das Paket mit dem Link und
     verpackt den Teamschlüssel beim Beitritt für den eigenen Schlüssel – ohne dass ein Admin online sein muss. */
  var INFO_PRE = enc.encode('tsu-org-invite-pre');
  async function preKey(k, usage) {
    var base = await crypto.subtle.importKey('raw', enc.encode(k), 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: INFO_PRE }, base, { name: 'AES-GCM', length: 256 }, false, [usage]);
  }
  async function sealPre(k, teamId, tkRaw) {
    var iv = rnd(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode('tsu-org-pre|' + teamId) }, await preKey(k, 'encrypt'), tkRaw));
    var out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12); return b64u(out);
  }
  async function openPre(k, teamId, blob) {
    var d = unb64u(blob);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: enc.encode('tsu-org-pre|' + teamId) }, await preKey(k, 'decrypt'), d.slice(12)));
  }
  async function wrapKeyFor(tkRaw, pubB64) {
    var eph = await crypto.subtle.generateKey(ECDH, true, ['deriveBits']);
    var peer = await crypto.subtle.importKey('raw', unb64u(pubB64), ECDH, false, []);
    var bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, eph.privateKey, 256);
    var hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    var iv = rnd(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: AAD_TK }, key, tkRaw));
    var ep = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey)), out = new Uint8Array(ep.length + 12 + ct.length);
    out.set(ep, 0); out.set(iv, ep.length); out.set(ct, ep.length + 12); return b64u(out);
  }
  async function unwrapKeyWith(wrapped, privB64) {
    var d = unb64u(wrapped), ep = d.slice(0, 65), iv = d.slice(65, 77), ct = d.slice(77);
    var priv = await crypto.subtle.importKey('pkcs8', unb64u(privB64), ECDH, false, ['deriveBits']);
    var peer = await crypto.subtle.importKey('raw', ep, ECDH, false, []);
    var bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, priv, 256);
    var hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: INFO }, hk, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv, additionalData: AAD_TK }, key, ct));
  }

  /* ---------- Beitritt per Code (seit 2.105.0) ----------
     Der Code (16 Zeichen, 80 Bit, ohne verwechselbare Zeichen I/L/O/U) entsteht im Browser des Org-Admins und liegt nur in seinem Organisations-Tresor.
     Der Server erhält eine daraus abgeleitete Kennung («lookup», speichert nur deren Hash) und Blobs, die mit einem ebenfalls aus dem Code abgeleiteten
     Schlüssel verschlüsselt sind: Name der Organisation (für «Organisation: …» beim Eingeben) und Name/Login der anfragenden Person (nur der Admin liest sie). */
  var JOIN_KEY = 'tsu_org_join', JOIN_RE = /^[0-9A-HJKMNP-TV-Z]{16}$/, B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  var AAD_JINFO = enc.encode('tsu-join-info'), AAD_JNOTE = enc.encode('tsu-join-note'), INFO_JOIN = enc.encode('tsu-org-join');
  function joinNorm(s) { s = String(s || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, ''); return JOIN_RE.test(s) ? s : ''; }
  function joinNew() { var b = rnd(10), out = '', acc = 0, bits = 0; for (var i = 0; i < b.length; i++) { acc = (acc << 8) | b[i]; bits += 8; while (bits >= 5) { bits -= 5; out += B32[(acc >> bits) & 31]; } acc &= (1 << bits) - 1; } return out; }
  function joinFmt(c) { return (String(c).match(/.{1,4}/g) || []).join('-'); }
  async function joinLookup(c) { return b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('tsu-join-id|' + c)))); }
  async function joinKey(c, usage) {
    var base = await crypto.subtle.importKey('raw', enc.encode('tsu-join|' + c), 'HKDF', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: INFO_JOIN }, base, { name: 'AES-GCM', length: 256 }, false, [usage]);
  }
  async function sealJoin(c, obj, aad) {
    var iv = rnd(12), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: aad }, await joinKey(c, 'encrypt'), enc.encode(JSON.stringify(obj))));
    var out = new Uint8Array(12 + ct.length); out.set(iv, 0); out.set(ct, 12); return b64u(out);
  }
  async function openJoin(c, blob, aad) { var d = unb64u(blob); return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12), additionalData: aad }, await joinKey(c, 'decrypt'), d.slice(12)))); }
  /** Beitrittslink #join=CODE (Fragment, gelangt nie zum Server) in den Tab übernehmen; bleibt bis zum Absenden der Anfrage gemerkt. */
  function readJoin() {
    try {
      var m = location.hash.match(/^#join=([0-9A-Za-z-]{16,24})$/);
      if (m && joinNorm(m[1])) { sessionStorage.setItem(JOIN_KEY, joinNorm(m[1])); history.replaceState(null, '', location.pathname + location.search); }
      return joinNorm(sessionStorage.getItem(JOIN_KEY) || '');
    } catch (e) { return ''; }
  }
  function clearJoin() { try { sessionStorage.removeItem(JOIN_KEY); } catch (e) { /* ignorieren */ } }

  /* ---------- Tresor-Inhalte (bereinigt) ---------- */
  var ID_RE = /^[A-Za-z0-9_-]{16,32}$/;
  /* Seit 2.63.0: Unterordner (Feld «parent», höchstens MAX_DEPTH Ebenen) und Namensliste «members» (Anzeige für Team-Admins).
     BACKWARD COMPATIBILITY: Tresore ohne diese Felder sind unverändert gültig (alle Ordner liegen dann auf oberster Ebene).
     Ungültige Verweise (unbekannter oder zyklischer Elternordner, zu tiefe Verschachtelung) werden einzeln auf die oberste Ebene gesetzt, nie der ganze Tresor verworfen.
     Hinweis: Ältere, noch geladene Programmstände kennen «parent»/«members» nicht und würden sie beim Speichern weglassen (Unterordner erschienen dann flach). */
  var MAX_DEPTH = 4, MAX_FOLDERS = 100;

  /* ---------- Vorlagen und Branding mit Vererbung (seit 2.66.0) ----------
     Drei Schichten: Organisation (Organisations-Tresor: «brand», «tpl») → Team (Team-Tresor: «brand», «tpl») → Ordner (Feld «brand», «tp», «ts» am Ordner).
     Der Org-Admin verteilt seine Vorgaben als Kopie «od» in jeden Team-Tresor (der Server kann nichts lesen). Wirksam ist jeweils die nächste Schicht mit einem Wert,
     Logo und Farbe getrennt. Gleichnamige Team-Vorlagen ersetzen Organisations-Vorlagen nur in diesem Team.
     BACKWARD COMPATIBILITY: alle Felder sind optional; Tresore ohne sie verhalten sich unverändert (keine Vorgaben). Ältere, noch geladene Programmstände
     kennen die Felder nicht und würden sie beim Speichern weglassen (Seite neu laden). */
  var LOGO_MAX = 24000, LOGO_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/, TPL_MAX = 20, TPL_BYTES = 40000, TPL_SUM = 120000, VAULT_SOFT = 250000, NEW_KEY = 'tsu_org_new';
  function cleanBrand(b) {
    if (!b || typeof b !== 'object') return null;
    var color = typeof b.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(b.color) ? b.color.toLowerCase() : '';
    var logo = typeof b.logo === 'string' && b.logo.length <= LOGO_MAX && LOGO_RE.test(b.logo) ? b.logo : '';
    /* Seit 2.66.5: optionale Standard-Logogrösse «size» (Höhe in px, 24–69), unabhängig vom Logo vererbbar. BACKWARD COMPATIBILITY: fehlt sie, gilt die Standardgrösse; ältere Stände ignorieren das Feld. */
    var size = Number.isInteger(b.size) && b.size >= 24 && b.size <= 69 ? b.size : 0;
    if (!(color || logo || size)) return null;
    var r = { color: color, logo: logo }; if (size) r.size = size;
    return r;
  }
  function cleanTpl(a) {
    var out = [], sum = 0, seen = {};
    (Array.isArray(a) ? a : []).forEach(function (x) {
      if (out.length >= TPL_MAX || !x || typeof x.n !== 'string' || !x.n.trim() || !x.d || typeof x.d !== 'object' || Array.isArray(x.d)) return;
      if (!(x.d.kind === 'termin' || Array.isArray(x.d.questions))) return;
      var n = x.n.slice(0, 60), len = JSON.stringify(x.d).length;
      if (seen[n] || len > TPL_BYTES || sum + len > TPL_SUM) return;
      seen[n] = 1; sum += len; out.push({ n: n, d: x.d });
    });
    return out;
  }
  function cleanOd(o) {
    if (!o || typeof o !== 'object') return null;
    var r = {}, b = cleanBrand(o.brand), t = cleanTpl(o.tpl), n = typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '';
    if (b) r.brand = b; if (t.length) r.tpl = t; if (n) r.name = n; // «name» seit 2.68.0: Organisationsname für die Mitglieder (Umschalter)
    return r.brand || r.tpl || r.name ? r : null;
  }
  function cleanTeam(v) {
    v = v && typeof v === 'object' ? v : {};
    var folders = (Array.isArray(v.folders) ? v.folders : []).filter(function (f) { return f && typeof f.id === 'string' && /^[A-Za-z0-9_-]{6,16}$/.test(f.id) && typeof f.name === 'string'; }).slice(0, MAX_FOLDERS).map(function (f) { return { id: f.id, name: f.name.slice(0, 60), parent: typeof f.parent === 'string' ? f.parent : '', tp: typeof f.tp === 'string' ? f.tp.slice(0, 60) : '', ts: typeof f.ts === 'string' ? f.ts.slice(0, 60) : '', brand: cleanBrand(f.brand) }; });
    var fids = {}; folders.forEach(function (f) { fids[f.id] = f; });
    folders.forEach(function (f) {
      var p = f.parent, seen = {}, d = 1, ok = true; seen[f.id] = 1;
      while (p) { if (!fids[p] || seen[p]) { ok = false; break; } seen[p] = 1; d++; p = fids[p].parent; }
      if (!ok || d > MAX_DEPTH) f.parent = '';
    });
    folders = folders.map(function (f) { var o = { id: f.id, name: f.name }; if (f.parent) o.parent = f.parent; if (f.tp) o.tp = f.tp; if (f.ts) o.ts = f.ts; if (f.brand) o.brand = f.brand; return o; }); // seit 2.66.0: Vorlage (tp = Terminumfrage, ts = Umfrage) und Branding je Ordner
    var items = (Array.isArray(v.items) ? v.items : []).filter(function (e) { return e && typeof e.id === 'string' && ID_RE.test(e.id) && typeof e.k === 'string' && typeof e.tok === 'string' && (e.kind === 'termin' || typeof e.d === 'string'); }).slice(0, 1000).map(function (e) {
      var o = { id: e.id, title: String(e.title || '').slice(0, 150), k: e.k, d: typeof e.d === 'string' ? e.d : '', tok: e.tok, created: +e.created || 0, exp: +e.exp || 0, folder: typeof e.folder === 'string' && fids[e.folder] ? e.folder : '' };
      if (e.kind === 'termin') o.kind = 'termin'; if (e.added) o.added = 1; return o;
    });
    var out = { v: 1, name: String(v.name || '').slice(0, 60), folders: folders, items: items };
    var mem = (Array.isArray(v.members) ? v.members : []).filter(function (m) { return m && typeof m.id === 'string' && /^[A-Za-z0-9_-]{12}$/.test(m.id) && typeof m.label === 'string' && m.label; }).slice(0, 500).map(function (m) { return { id: m.id, label: m.label.slice(0, 60) }; });
    if (mem.length) out.members = mem;
    var tb = cleanBrand(v.brand), tt = cleanTpl(v.tpl), od = cleanOd(v.od); // seit 2.66.0: eigenes Branding/Vorlagen des Teams, geerbte Vorgaben der Organisation
    if (tb) out.brand = tb; if (tt.length) out.tpl = tt; if (od) out.od = od;
    return out;
  }
  /* ---------- Ordnerbaum (seit 2.63.0) ---------- */
  function fById(v, id) { for (var i = 0; i < v.folders.length; i++) if (v.folders[i].id === id) return v.folders[i]; return null; }
  function fKids(v, pid) { return v.folders.filter(function (f) { return (f.parent || '') === (pid || ''); }); }
  function fDepth(v, id) { var d = 0, f = fById(v, id); while (f && d < 20) { d++; f = f.parent ? fById(v, f.parent) : null; } return d; }
  function fSubtree(v, id) { var out = [id]; for (var i = 0; i < out.length; i++) fKids(v, out[i]).forEach(function (k) { out.push(k.id); }); return out; }
  function fPath(v, id) { var parts = [], f = fById(v, id), n = 0; while (f && n++ < 20) { parts.unshift(f.name); f = f.parent ? fById(v, f.parent) : null; } return parts.join(' › '); }
  /** Alle Ordner in Baumreihenfolge mit Pfadname (für Auswahllisten). */
  function fOptions(v) { var out = []; (function walk(pid) { fKids(v, pid).forEach(function (f) { out.push({ id: f.id, label: fPath(v, f.id) }); walk(f.id); }); })(''); return out; }
  function fCount(v, f) { // f: '*' alle, '-' ohne Ordner, sonst Ordner-ID (inkl. Unterordner)
    if (f === '*') return v.items.length;
    if (f === '-') return v.items.filter(function (i) { return !i.folder; }).length;
    var ids = fSubtree(v, f); return v.items.filter(function (i) { return ids.indexOf(i.folder) >= 0; }).length;
  }
  function cleanOrg(v) {
    v = v && typeof v === 'object' ? v : {};
    /* Seit 2.63.0: optionales Feld «plan» je Mitglied = beim Einladen gewählte Zuordnung [{t: Team-ID, a: 1 = Team-Admin}], wird nach dem Beitritt automatisch angewendet und dann entfernt. Fehlt es, ändert sich nichts. */
    var res = { v: 1, members: (Array.isArray(v.members) ? v.members : []).filter(function (m) { return m && typeof m.id === 'string' && typeof m.label === 'string'; }).slice(0, 500).map(function (m) {
      var o = { id: m.id, label: m.label.slice(0, 60) };
      var pl = (Array.isArray(m.plan) ? m.plan : []).filter(function (q) { return q && typeof q.t === 'string' && ID_RE.test(q.t); }).slice(0, 50).map(function (q) { return { t: q.t, a: q.a ? 1 : 0 }; });
      if (pl.length) o.plan = pl; return o;
    }) };
    var ob = cleanBrand(v.brand), ot = cleanTpl(v.tpl); // seit 2.66.0: Vorgaben der Organisation für alle Teams
    if (ob) res.brand = ob; if (ot.length) res.tpl = ot;
    var on = typeof v.name === 'string' ? v.name.trim().slice(0, 60) : ''; if (on) res.name = on; // seit 2.68.0: Name der Organisation (Umschalter)
    /* Seit 2.105.0 (BACKWARD COMPATIBILITY, additiv): «join» = aktueller Beitrittscode {c} und frühere Codes {old} (zum Lesen noch offener Anfragen). Fehlt das Feld, ist kein Code eingerichtet. */
    if (v.join && typeof v.join === 'object') {
      var jc = typeof v.join.c === 'string' && JOIN_RE.test(v.join.c) ? v.join.c : '', jo = (Array.isArray(v.join.old) ? v.join.old : []).filter(function (x) { return typeof x === 'string' && JOIN_RE.test(x); }).slice(0, 5);
      if (jc || jo.length) { res.join = {}; if (jc) res.join.c = jc; if (jo.length) res.join.old = jo; }
    }
    return res;
  }

  /* ---------- Zustand ---------- */
  var S = { user: '', loaded: false, org: null, teams: {}, order: [], members: [], orgVault: null, orgKey: null, prefs: null, sel: '', folder: '*', open: {}, menu: '', tab: 'work', invite: null, newLink: null };

  function readInvite() {
    try {
      /* Seit 2.83.0: optionaler 4. Teil = Schlüsselteil für die vorbereiteten Teampakete (BACKWARD COMPATIBILITY: Links mit 3 Teilen funktionieren wie bisher). */
      var m = location.hash.match(/^#org=([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{12})\.([A-Za-z0-9_-]{20,64})(?:\.([A-Za-z0-9_-]{20,64}))?$/);
      if (m) { sessionStorage.setItem(INV_KEY, m.slice(1, 5).filter(Boolean).join('.')); history.replaceState(null, '', location.pathname + location.search); }
      var s = sessionStorage.getItem(INV_KEY), p = s ? s.split('.') : null;
      return p && (p.length === 3 || p.length === 4) ? { org: p[0], member: p[1], code: p[2], k: p[3] || '' } : null;
    } catch (e) { return null; }
  }
  function clearInvite() { try { sessionStorage.removeItem(INV_KEY); } catch (e) { /* ignorieren */ } }

  /* BUGFIX 2.67.6: Direkt nach der Anmeldung starten «Werkzeug-Init» (toolInit) und die Organisations-Ansicht (mount) gleichzeitig loadAll(). Beide setzten
     den gemeinsamen Zustand S zurück und füllten ihn schrittweise; die eine Ladung leerte ihn, während die andere zeichnete – Teams und Ordner erschienen erst
     nach einem Neuladen. Jetzt: Ladungen laufen nacheinander (Warteschlange) und werden erst am Ende vollständig übernommen (atomar). */
  var loadQ = Promise.resolve();
  function loadAll() {
    var run = loadQ.then(loadAllRaw);
    loadQ = run.then(function () {}, function () {});
    return run;
  }
  /* Seit 2.145.0: Nach dem Beitritt (Einladung oder Code) die Organisation selbständig nachladen.
     Ursache: Der Teamschlüssel eines neuen Mitglieds wird erst von einem Admin-Browser verpackt (Zero-Knowledge). Bis dahin sind Vorlagen und Branding
     im Browser des Mitglieds nicht lesbar, und eine geöffnete Seite erfuhr vom späteren Eintreffen nichts (erst nach einem Neuladen).
     Jetzt: Der Beitritt setzt eine Marke (sessionStorage, nur Zeitstempel, 30 Minuten). Solange sie gilt und noch kein lesbares Team da ist, lädt die Seite alle
     30 Sekunden (nur bei sichtbarem Tab) den Organisationszustand neu und übernimmt Branding und Vorlagen sofort, sobald ein Team lesbar ist.
     BACKWARD COMPATIBILITY: ohne Beitritt in diesem Tab keine zusätzlichen Aufrufe; gleiche API-Aufrufe wie bisher (org_state), keine neuen Daten. */
  var WAIT_KEY = 'tsu_org_wait', WAIT_MS = 30 * 60000, WAIT_MEM = 0, waitTimer = 0;
  function waitActive() { var t = WAIT_MEM; try { t = +sessionStorage.getItem(WAIT_KEY) || WAIT_MEM; } catch (e) { /* ignorieren */ } return !!t && Date.now() - t < WAIT_MS; }
  function clearWait() { WAIT_MEM = 0; try { sessionStorage.removeItem(WAIT_KEY); } catch (e) { /* ignorieren */ } if (waitTimer) { clearInterval(waitTimer); waitTimer = 0; } }
  function usableTeamIds() { return S.order.filter(function (id) { return S.teams[id] && S.teams[id].tk && S.teams[id].vault; }); }
  function startWaitPoll() {
    if (waitTimer || !waitActive()) return;
    waitTimer = setInterval(function () {
      if (!waitActive()) return clearWait();
      if (document.hidden || !H || !H.user || !H.user()) return;
      loadAll().then(function () {
        if (S.org && usableTeamIds().length) { clearWait(); if (H && H.orgChanged) H.orgChanged(); }
      }).catch(function () { /* nächster Versuch in 30 s */ });
    }, 30000);
  }
  function markWait() { WAIT_MEM = Date.now(); try { sessionStorage.setItem(WAIT_KEY, String(WAIT_MEM)); } catch (e) { /* ignorieren */ } startWaitPoll(); }
  async function loadAllRaw() {
    var prefs = await H.getPrefs();
    var j = await call('org_state');
    // Seit 2.68.0: War die gemerkte Organisation nicht (mehr) gültig – z. B. ausgetreten oder anderes Konto im selben Tab –, gilt die älteste.
    if (!j.org && j.orgs && j.orgs.length && getSel()) { setSel(''); j = await call('org_state'); }
    var joinReqs = [], teams = {}, order = [], members = [], orgVault = null, orgKey = null, org = j.org || null, teamIds = j.teamIds || [], mfaMissing = !!(j.org && j.org.mfaMissing); // seit 2.54.0: Organisation verlangt 2FA, dieses Konto hat keine
    if (org) {
      var ec = prefs && prefs.ecdh;
      for (var i = 0; i < (j.teams || []).length; i++) {
        var t = j.teams[i], rec = { id: t.id, rev: t.rev, tk: null, vault: null, error: '', role: 'member' };
        try {
          if (!ec) throw new Error('nokey');
          rec.tk = await unwrapKeyWith(t.wrapped, ec.priv);
          rec.vault = cleanTeam(await open(rec.tk, t.vault, AAD_TEAM));
        } catch (e) { rec.error = 'errTeamKey'; }
        rec.role = t.role === 'admin' ? 'admin' : 'member'; // seit 2.63.0: Team-Admin
        teams[t.id] = rec; order.push(t.id);
      }
      if (org.role === 'admin') {
        members = j.members || [];
        var ok = prefs && prefs.org && prefs.org.id === org.id ? unb64u(prefs.org.ok) : null;
        if (ok && org.vault) { try { orgKey = ok; orgVault = cleanOrg(await open(ok, org.vault, AAD_ORG)); } catch (e) { orgKey = null; } }
        /* Seit 2.105.0: Beitrittsanfragen (status «requested») getrennt führen – alle übrigen Ansichten sehen sie nicht als Mitglieder.
           Name/Login mit dem aktuellen oder einem früheren Code entschlüsseln; nicht lesbar → info = null. */
        joinReqs = members.filter(function (m) { return m.status === 'requested'; });
        members = members.filter(function (m) { return m.status !== 'requested'; });
        var codes = orgVault && orgVault.join ? [orgVault.join.c].concat(orgVault.join.old || []).filter(Boolean) : [];
        for (var q = 0; q < joinReqs.length; q++) {
          joinReqs[q].info = null;
          for (var ci = 0; ci < codes.length && !joinReqs[q].info; ci++) {
            try { var x = await openJoin(codes[ci], joinReqs[q].note || '', AAD_JNOTE); joinReqs[q].info = { n: typeof x.n === 'string' ? x.n.trim().slice(0, 60) : '', l: typeof x.l === 'string' ? x.l.slice(0, 254) : '', p: typeof x.p === 'string' ? x.p : '' }; } catch (e) { /* anderer Code */ }
          }
        }
      } else if (j.members) {
        members = j.members.filter(function (m) { return m.status !== 'requested'; }); // Team-Admins: nur die Mitglieder der eigenen Teams (seit 2.63.0)
      }
    }
    // Seit 2.105.0: eigene offene Anfragen; Name der Organisation ist für den eigenen Schlüssel verschlüsselt («mine»)
    var requests = [];
    for (var rq = 0; rq < (j.requests || []).length; rq++) {
      var rr = j.requests[rq], ro = { org: rr.org, member: rr.member, created: rr.created || 0, name: '' };
      if (rr.mine && prefs && prefs.ecdh) { try { var xo = JSON.parse(dec.decode(await unwrapKeyWith(rr.mine, prefs.ecdh.priv))); ro.name = typeof xo.n === 'string' ? xo.n.slice(0, 60) : ''; } catch (e) { /* nicht lesbar */ } }
      requests.push(ro);
    }
    // Übernahme in einem Schritt (kein halbfertiger Zustand sichtbar)
    /* BACKWARD COMPATIBILITY (seit 2.89.3): Persönliche Team-Reihenfolge aus dem Konto-Tresor (prefs.tord[orgId], additiv). Fehlt sie, bleibt die Reihenfolge des Servers; unbekannte/neue Teams werden hinten angehängt, gelöschte ignoriert. */
    if (org && prefs && prefs.tord && Array.isArray(prefs.tord[org.id])) order = applyTeamOrder(order, prefs.tord[org.id]);
    S.prefs = prefs; S.teams = teams; S.order = order; S.members = members; S.orgVault = orgVault; S.orgKey = orgKey; S.org = org; S.teamIds = teamIds; S.mfaMissing = mfaMissing; S.orgs = j.orgs || []; S.requests = requests; S.joinReqs = joinReqs;
    if (org) { setSel(org.id); if (!mfaMissing) setLbl(org.id, selLabel()); }
    if (org && (!S.sel || !S.teams[S.sel])) S.sel = S.order[0] || '';
    S.loaded = true;
    S.dataUser = H && H.user ? H.user() : ''; // seit 2.113.0: zu welchem Konto die geladenen Team-Daten gehören (für visIndex)
    visChanged();
    if (org && org.join && org.join.freq === '') setTimeout(function () { joinAutoMail(); }, 0); // seit 2.149.0
  }
  function isOrgAdmin() { return !!(S.org && S.org.role === 'admin'); }
  /** Seit 2.68.0: Anzeigename der geladenen Organisation: Name (Admin legt ihn fest), sonst die Namen der eigenen Teams. */
  function nameFrom(orgVault, teamVaults) {
    if (orgVault && orgVault.name) return orgVault.name;
    for (var i = 0; i < teamVaults.length; i++) if (teamVaults[i] && teamVaults[i].od && teamVaults[i].od.name) return teamVaults[i].od.name;
    var tn = teamVaults.map(function (v) { return v && v.name; }).filter(Boolean);
    return tn.length ? tn.slice(0, 3).join(', ') + (tn.length > 3 ? ' …' : '') : '';
  }
  function selLabel() { return S.org ? nameFrom(S.orgVault, S.order.map(function (id) { return S.teams[id] && S.teams[id].vault; })) : ''; }
  /** Namen der übrigen Organisationen einmalig holen (nur Zustandsabfrage + Entschlüsselung im Browser); Rückgabe true, wenn etwas dazukam. */
  async function ensureLabels() {
    if (!S.orgs || S.orgs.length < 2) return false;
    var lbl = getLbls(), prefs = S.prefs, ec = prefs && prefs.ecdh, got = false, cur = S.org && S.org.id;
    for (var i = 0; i < S.orgs.length; i++) {
      var o = S.orgs[i]; if (o.id === cur || lbl[o.id] !== undefined) continue;
      try {
        var j = await call('org_state', { orgSel: o.id }), ov = null, tv = [];
        if (j.org && !j.org.mfaMissing) {
          if (j.org.role === 'admin' && prefs && prefs.org && prefs.org.id === o.id && j.org.vault) { try { ov = cleanOrg(await open(unb64u(prefs.org.ok), j.org.vault, AAD_ORG)); } catch (e) { ov = null; } }
          for (var k = 0; ec && k < (j.teams || []).length; k++) { try { tv.push(cleanTeam(await open(await unwrapKeyWith(j.teams[k].wrapped, ec.priv), j.teams[k].vault, AAD_TEAM))); } catch (e) { /* Team nicht lesbar: ignorieren */ } }
        }
        setLbl(o.id, nameFrom(ov, tv)); got = true;
      } catch (e) { /* best effort */ }
    }
    return got;
  }
  /** Seit 2.68.0: Auswahlfeld «Organisation wählen» (nur bei mehr als einer Organisation). onPick wird nach dem Umschalten aufgerufen und lädt den Zustand neu. */
  var pickN = 0;
  function pickerEl(onPick) {
    if (!S.org || !S.orgs || S.orgs.length < 2) return null;
    var cur = S.org.id, id = 'orgPickSel' + (++pickN), sel = el('select', { id: id });
    function opts() {
      var l = getLbls(); sel.textContent = '';
      S.orgs.forEach(function (o) {
        var n = l[o.id] || tr('orgFallback', { n: o.id.slice(0, 4) });
        if (o.role === 'admin') n = tr('orgAdminMark', { n: n });
        if (o.license && ['active', 'grace'].indexOf(o.license.state) < 0) n = tr('orgLicOff', { n: n });
        sel.appendChild(el('option', { value: o.id, text: n }));
      });
      sel.value = cur;
    }
    opts();
    sel.addEventListener('change', function () { var v = sel.value; sel.disabled = true; setSel(v); S.sel = ''; Promise.resolve(onPick && onPick()).then(function () { sel.disabled = false; }, function () { sel.disabled = false; }); });
    ensureLabels().then(function (g) { if (g) opts(); }, function () {});
    return el('div', { class: 'field org-pick' }, [el('label', { for: id, text: tr('pickL') }), sel, el('p', { class: 'hint', text: tr('pickHint') })]);
  }
  /** Darf dieses Konto im Team verwalten (Org-Admin oder Admin dieses Teams)? Seit 2.63.0. */
  function canAdminTeam(id) { return isOrgAdmin() || !!(S.teams[id] && S.teams[id].role === 'admin'); }
  function adminTeamIds() { return S.order.filter(function (id) { return canAdminTeam(id); }); }
  function applyTeamOrder(ids, saved) {
    var out = [], seen = {};
    saved.forEach(function (id) { if (ids.indexOf(id) >= 0 && !seen[id]) { seen[id] = 1; out.push(id); } });
    ids.forEach(function (id) { if (!seen[id]) { seen[id] = 1; out.push(id); } });
    return out;
  }
  /** Seit 2.89.3: Team verschieben (dir: -1 hoch, 1 runter, 'top' an den Anfang). Lokal sofort, dann verschlüsselt im Konto gespeichert (nur für dieses Konto). */
  function moveTeam(id, dir) {
    var o = S.order.slice(), i = o.indexOf(id); if (i < 0) return;
    var j = dir === 'top' ? 0 : i + dir; if (j < 0 || j >= o.length || j === i) return;
    o.splice(i, 1); o.splice(j, 0, id);
    S.order = o; S.menu = '';
    var oid = S.org && S.org.id; if (!oid) { draw(); return; }
    say(tr('tmMoved', { n: teamName(id) }));
    draw();
    try { var fb = ctl.root && ctl.root.querySelector('[data-tm="' + id + '"]'); if (fb) fb.focus(); } catch (e) { /* ignorieren */ }
    H.setPrefs(function (p) { var t = Object.assign({}, p && p.tord || {}); t[oid] = o.slice(0, 100); return Object.assign({}, p, { tord: t }); })
      .then(function () { if (S.prefs) { S.prefs.tord = Object.assign({}, S.prefs.tord || {}); S.prefs.tord[oid] = o.slice(); } })
      .catch(function (e) { say(errText(e)); });
  }
  function teamName(id) { var t = S.teams[id]; return t && t.vault ? (t.vault.name || '…') : '…'; }
  function memberLabel(m) {
    if (m.role === 'admin') return tr('adminYou');
    var x = S.orgVault && S.orgVault.members.find(function (z) { return z.id === m.id; });
    if (x && x.label) return x.label;
    return '#' + m.id.slice(0, 4);
  }
  /** Bezeichnung eines Mitglieds im Kontext eines Teams: Org-Namensliste, sonst die (unverschlüsselt nicht sichtbare) Namensliste im Team-Tresor. */
  function memberLabelIn(teamId, m) {
    if (m.role === 'admin') return isOrgAdmin() && m.id === (S.org && S.org.member) ? tr('adminYou') : tr('roleAdmin');
    var x = S.orgVault && S.orgVault.members.find(function (z) { return z.id === m.id; });
    if (x && x.label) return x.label;
    var t = S.teams[teamId], y = t && t.vault && t.vault.members && t.vault.members.find(function (z) { return z.id === m.id; });
    return y ? y.label : '#' + m.id.slice(0, 4);
  }
  /** Name im Team-Tresor merken (für Team-Admins, die den Organisations-Tresor nicht lesen). Best effort. */
  async function syncLabel(teamId, memberId, label) {
    var t = S.teams[teamId]; if (!t || !t.tk || !t.vault || !label) return;
    await saveTeamVault(t, function (v) { v.members = (v.members || []).filter(function (z) { return z.id !== memberId; }).concat([{ id: memberId, label: label.slice(0, 60) }]); return v; });
  }


  /* ---------- Wirksame Vorgaben (Ordner → Team → Organisation), seit 2.66.0 ---------- */
  function tplKind(x) { return x && x.d && x.d.kind === 'termin' ? 'termin' : 'survey'; }
  /** Vorlagen eines Teams: Organisations-Vorlagen (ausser gleichnamig überschriebene) plus eigene. */
  function tplMerged(teamId) {
    var t = S.teams[teamId], v = t && t.vault; if (!v) return [];
    var own = v.tpl || [], names = {}; own.forEach(function (x) { names[x.n] = 1; });
    var out = ((v.od && v.od.tpl) || []).filter(function (x) { return !names[x.n]; }).map(function (x) { return { n: x.n, d: x.d, src: 'org' }; });
    var ov = {}; ((v.od && v.od.tpl) || []).forEach(function (x) { ov[x.n] = 1; });
    return out.concat(own.map(function (x) { return { n: x.n, d: x.d, src: 'team', over: !!ov[x.n] }; }));
  }
  function folderChain(v, folderId) { var c = [], f = folderId ? fById(v, folderId) : null, n = 0; while (f && n++ < 20) { c.push(f); f = f.parent ? fById(v, f.parent) : null; } return c; }
  /** Logo und Farbe getrennt: der nächste Ordner nach oben, dann das Team, dann die Organisation, die einen Wert hat. */
  function effBrand(teamId, folderId) {
    var t = S.teams[teamId], v = t && t.vault, out = { color: '', logo: '', size: 0, cs: '', ls: '', cn: '', ln: '', ss: '', sn: '' };
    if (!v) return out;
    var layers = folderChain(v, folderId).map(function (f) { return { b: f.brand, s: 'folder', n: f.name }; }).concat([{ b: v.brand, s: 'team', n: '' }, { b: v.od && v.od.brand, s: 'org', n: '' }]);
    layers.forEach(function (L) {
      if (!L.b) return;
      if (!out.color && L.b.color) { out.color = L.b.color; out.cs = L.s; out.cn = L.n; }
      if (!out.logo && L.b.logo) { out.logo = L.b.logo; out.ls = L.s; out.ln = L.n; }
      if (!out.size && L.b.size) { out.size = L.b.size; out.ss = L.s; out.sn = L.n; }
    });
    return out;
  }
  /* ---------- Sichtbarkeit im Dashboard (seit 2.113.0) ----------
     Liefert für die Liste «Letzte Umfragen und Terminsuchen», in welchen Team-Ablagen ein Eintrag liegt. Rein lesend aus den bereits
     geladenen, im Browser entschlüsselten Team-Tresoren (kein zusätzlicher Serveraufruf, keine Daten an den Server).
     Rückgabe: null = noch nicht geladen (Aufrufer zeigt nichts an); { org:false } = keine Organisation (Aufrufer zeigt nichts an);
     sonst { org:true, complete, find(entry) → [{ id, name, color }] }.
     complete = false, wenn nicht alle Team-Ablagen dieses Kontos lesbar sind (Team-Schlüssel fehlt, 2FA-Pflicht nicht erfüllt) oder das Konto
     mehreren Organisationen angehört (geladen ist nur die gewählte): dann darf ein Eintrag ohne Treffer NICHT als «Nur ich» gelten.
     Grenze (Zero-Knowledge): Teams, in denen dieses Konto nicht Mitglied ist, sind nicht sichtbar.
     BACKWARD COMPATIBILITY: Treffer nur bei gleicher Umfrage-ID UND gleichem Schlüssel (k); Einträge ohne k zählen nicht. */
  function visIndex(host) {
    if (host) H = host;
    var u = H && H.user ? H.user() : '';
    if (!u || !S.loaded || S.dataUser !== u) return null;
    if (!S.org) return { org: false };
    var ok = !S.mfaMissing && (S.orgs || []).length <= 1 && S.order.every(function (id) { return S.teams[id] && S.teams[id].vault; });
    var idx = {};
    S.order.forEach(function (id) {
      var t = S.teams[id]; if (!t || !t.vault) return;
      var info = { id: id, name: teamName(id), color: effBrand(id, '').color || '' };
      t.vault.items.forEach(function (it) { var key = it.id + '|' + it.k; if (!idx[key]) idx[key] = []; if (idx[key].indexOf(info) < 0) idx[key].push(info); });
    });
    return { org: true, complete: ok, find: function (e) { return (e && typeof e.id === 'string' && typeof e.k === 'string' && idx[e.id + '|' + e.k]) || []; } };
  }
  /** Meldet geänderte Team-Daten an die Seite (Ereignis «tsu-org-data»); gebündelt, damit mehrere Speichervorgänge nur einmal neu zeichnen. */
  var visTimer = 0;
  function visChanged() {
    if (visTimer) return;
    visTimer = setTimeout(function () { visTimer = 0; try { document.dispatchEvent(new Event('tsu-org-data')); } catch (e) { /* ignorieren */ } }, 0);
  }
  /** Zugewiesene Vorlage (kind: 'termin' | 'survey'): nächster Ordner nach oben mit einer vorhandenen Vorlage dieses Namens. */
  function effTpl(teamId, folderId, kind) {
    var t = S.teams[teamId], v = t && t.vault; if (!v) return null;
    var key = kind === 'termin' ? 'tp' : 'ts', all = tplMerged(teamId).filter(function (x) { return tplKind(x) === kind; }), chain = folderChain(v, folderId);
    for (var i = 0; i < chain.length; i++) {
      var nm = chain[i][key]; if (!nm) continue;
      var hit = all.filter(function (x) { return x.n === nm; })[0]; if (hit) return { n: hit.n, d: hit.d, src: hit.src, from: chain[i].name };
    }
    return null;
  }
  function srcText(s, n) { return s === 'folder' ? tr('bFromFolder', { n: n }) : s === 'team' ? tr('bFromTeam') : s === 'org' ? tr('bFromOrg') : tr('bNone'); }
  function odWanted() { var o = {}, ov = S.orgVault; if (ov && ov.brand) o.brand = ov.brand; if (ov && ov.tpl && ov.tpl.length) o.tpl = ov.tpl; if (ov && ov.name) o.name = ov.name; return o; }
  /** Der Org-Admin verteilt seine Vorgaben in jeden Team-Tresor (Kopie «od»). Ein Team, das nicht aktualisiert werden kann, bremst die anderen nicht. */
  async function syncInherited() {
    var res = { n: 0, fail: 0 };
    if (!isOrgAdmin() || !S.orgKey || !S.orgVault) return res;
    var want = JSON.stringify(odWanted());
    for (var i = 0; i < S.order.length; i++) {
      var t = S.teams[S.order[i]]; if (!t || !t.tk || !t.vault) continue;
      if (JSON.stringify(t.vault.od || {}) === want) continue;
      try { await saveTeamVault(t, function (x) { var w = odWanted(); if (Object.keys(w).length) x.od = w; else delete x.od; return x; }); res.n++; }
      catch (e) { res.fail++; }
    }
    return res;
  }
  function mergeBrand(b, patch) { var o = Object.assign({ color: '', logo: '' }, b || {}, patch); return cleanBrand(o); }
  function loadLogo(file) {
    return new Promise(function (resolve, reject) {
      if (!file || file.size > 4 * 1024 * 1024) return reject(new Error('size'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height; if (!w || !h) throw 0;
          var widths = [240, 180, 120];
          for (var a = 0; a < widths.length; a++) {
            var sc = Math.min(1, widths[a] / w, (widths[a] * 0.4) / h), cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
            var c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(img, 0, 0, cw, ch);
            var tries = [['image/webp', 0.85], ['image/webp', 0.6], ['image/png', undefined]];
            for (var k = 0; k < tries.length; k++) { var u = c.toDataURL(tries[k][0], tries[k][1]); if (u.length <= LOGO_MAX && LOGO_RE.test(u)) { URL.revokeObjectURL(url); return resolve(u); } }
          }
          throw 0;
        } catch (e) { URL.revokeObjectURL(url); reject(new Error('big')); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('img')); };
      img.src = url;
    });
  }
  async function setOrgName(n) {
    n = String(n || '').trim().slice(0, 60);
    await saveOrgVault(function (v) { if (n) v.name = n; else delete v.name; return v; });
    if (S.org.join && S.org.join.on && S.orgVault.join && S.orgVault.join.c) { try { await joinUpdate(S.org.join.mail); } catch (e) { /* Name im Code-Hinweis ist nur Komfort */ } } // seit 2.105.0
    var sy = await syncInherited(); if (sy.fail) say(tr('bSyncFail', { n: sy.fail }));
  }
  async function setOrgBrand(patch) { await saveOrgVault(function (v) { var b = mergeBrand(v.brand, patch); if (b) v.brand = b; else delete v.brand; return v; }); }
  async function setTeamBrand(teamId, patch) { await saveTeamVault(S.teams[teamId], function (x) { var b = mergeBrand(x.brand, patch); if (b) x.brand = b; else delete x.brand; return x; }); }
  async function setFolderBrand(teamId, fid, patch) { await saveTeamVault(S.teams[teamId], function (x) { x.folders.forEach(function (f) { if (f.id === fid) { var b = mergeBrand(f.brand, patch); if (b) f.brand = b; else delete f.brand; } }); return x; }); }
  async function setFolderTpl(teamId, fid, key, name) { await saveTeamVault(S.teams[teamId], function (x) { x.folders.forEach(function (f) { if (f.id === fid) { if (name) f[key] = name; else delete f[key]; } }); return x; }); }
  async function delOrgTpl(name) { await saveOrgVault(function (v) { v.tpl = (v.tpl || []).filter(function (x) { return x.n !== name; }); if (!v.tpl.length) delete v.tpl; return v; }); }
  async function delTeamTpl(teamId, name) { await saveTeamVault(S.teams[teamId], function (x) { x.tpl = (x.tpl || []).filter(function (z) { return z.n !== name; }); if (!x.tpl.length) delete x.tpl; return x; }); }

  /* ---------- Speichern ---------- */
  async function saveTeamVault(team, fn) {
    for (var attempt = 0; attempt < 3; attempt++) {
      var nv = cleanTeam(fn(JSON.parse(JSON.stringify(team.vault))));
      try {
        var blob = await seal(team.tk, nv, AAD_TEAM);
        if (blob.length > VAULT_SOFT) throw Object.assign(new Error('size'), { code: 'errVaultSize' }); // seit 2.66.0: Logos/Vorlagen können den Tresor füllen
        var r = await call('org_team_save', { team: team.id, rev: team.rev, vault: blob });
        team.rev = r.rev; team.vault = nv; visChanged(); return; // seit 2.113.0: Dashboard-Abzeichen aktualisieren
      } catch (e) {
        if (e.code !== 'conflict' || !e.data) throw e;
        team.vault = cleanTeam(await open(team.tk, e.data.vault, AAD_TEAM)); team.rev = e.data.rev;
      }
    }
    throw Object.assign(new Error('conflict'), { code: 'conflict' });
  }
  async function saveOrgVault(fn) {
    if (!S.orgKey) throw Object.assign(new Error('key'), { code: 'errOrgKey' });
    for (var attempt = 0; attempt < 3; attempt++) {
      var nv = cleanOrg(fn(JSON.parse(JSON.stringify(S.orgVault))));
      try {
        var blob = await seal(S.orgKey, nv, AAD_ORG);
        if (blob.length > VAULT_SOFT) throw Object.assign(new Error('size'), { code: 'errVaultSize' });
        var r = await call('org_save', { rev: S.org.rev, vault: blob });
        S.org.rev = r.rev; S.orgVault = nv; return;
      } catch (e) {
        if (e.code !== 'conflict' || !e.data) throw e;
        S.orgVault = cleanOrg(await open(S.orgKey, e.data.vault, AAD_ORG)); S.org.rev = e.data.rev;
      }
    }
    throw Object.assign(new Error('conflict'), { code: 'conflict' });
  }

  /** Eintrag in ein Team legen (auch von Terminsuche/Umfragen aus). */
  async function addEntry(teamId, folderId, entry) {
    var team = S.teams[teamId]; if (!team || !team.tk) throw Object.assign(new Error('key'), { code: 'errTeamKey' });
    var e = Object.assign({}, entry, { folder: folderId || '' });
    await saveTeamVault(team, function (v) { v.items = [e].concat(v.items.filter(function (x) { return x.id !== e.id; })); return v; });
  }

  /** Seit 2.151.0: Gelöschte Umfrage bzw. Terminsuche aus allen lesbaren Team-Ablagen dieses Kontos entfernen (alle Ordner). Best effort:
      Ein Team, das nicht gespeichert werden kann, bremst die anderen nicht. Kein neues Tresorfeld, gleicher Weg wie «Aus Ablage entfernen».
      Rückgabe: Anzahl bereinigter Teams. BACKWARD COMPATIBILITY: ohne Organisation oder ohne Treffer passiert nichts. */
  async function forget(host, id) {
    if (host) H = host;
    if (!H || !H.user || !H.user() || typeof id !== 'string' || !id) return 0;
    if (!S.loaded || S.dataUser !== H.user()) { try { await loadAll(); } catch (e) { return 0; } }
    if (!S.org) return 0;
    var n = 0;
    for (var i = 0; i < S.order.length; i++) {
      var t = S.teams[S.order[i]];
      if (!t || !t.tk || !t.vault || !t.vault.items.some(function (x) { return x.id === id; })) continue;
      try { await saveTeamVault(t, function (x) { x.items = x.items.filter(function (z) { return z.id !== id; }); return x; }); n++; } catch (e) { /* nächstes Team */ }
    }
    if (n && ctl.root && document.contains(ctl.root)) { try { draw(); } catch (e) { /* Ansicht zeichnet beim nächsten Mal neu */ } }
    return n;
  }

  /** Ordner samt Unterordnern löschen (nur Org-Admin/Team-Admin). Umfragen rücken in den übergeordneten Ordner bzw. ohne Ordner; keine Umfrage geht verloren. */
  async function deleteFolder(team, id) {
    if (!canAdminTeam(team.id)) throw Object.assign(new Error('forbidden'), { code: 'forbidden' });
    await saveTeamVault(team, function (x) {
      var f = fById(x, id); if (!f) return x;
      var gone = fSubtree(x, id), up = f.parent || '';
      x.folders = x.folders.filter(function (z) { return gone.indexOf(z.id) < 0; });
      x.items.forEach(function (i) { if (gone.indexOf(i.folder) >= 0) i.folder = up; });
      return x;
    });
  }

  /** Seit 2.63.0: Beim Einladen gewählte Zuordnung (Team-Zugriff, Team-Admin) anwenden, sobald die Person beigetreten ist. Nur der Org-Admin (braucht Organisations- und Teamschlüssel). */
  async function applyPlans() {
    if (!isOrgAdmin() || !S.orgKey || !S.orgVault) return false;
    var did = false;
    for (var i = 0; i < S.members.length; i++) {
      var m = S.members[i], ent = S.orgVault.members.find(function (z) { return z.id === m.id; });
      if (!ent || !ent.plan || !ent.plan.length || m.status !== 'active' || !m.pub) continue;
      for (var j = 0; j < ent.plan.length; j++) {
        var q = ent.plan[j], t = S.teams[q.t];
        if (!t || !t.tk) continue; // Team gelöscht oder Schlüssel fehlt: überspringen
        if ((m.teams || []).indexOf(q.t) < 0) { await addToTeam(q.t, m); m.teams = (m.teams || []).concat([q.t]); }
        if (q.a && S.org.teamRoles) await call('org_team_role', { team: q.t, member: m.id, admin: true });
      }
      await saveOrgVault(function (v) { var x = v.members.find(function (z) { return z.id === m.id; }); if (x) delete x.plan; return v; });
      did = true;
    }
    return did;
  }
  async function refresh() {
    await loadAll();
    try { await checkJoins(); } catch (e) { /* Prüfung ist Komfort */ } // seit 2.105.0
    try { if (await applyPlans()) { say(tr('invPlanApplied')); await loadAll(); } } catch (e) { say(errText(e)); }
    try { var sy = await syncInherited(); if (sy.fail && !S.syncWarned) { S.syncWarned = true; say(tr('bSyncFail', { n: sy.fail })); } if (!sy.fail) S.syncWarned = false; } catch (e) { /* Verteilung ist best effort */ }
  }

  /* ---------- Aktionen (Admin) ---------- */
  /* Seit 2.128.0 (SICHERHEIT): zusätzlich der Verwaltungscode der Lizenz – vorher wurde Admin, wer zuerst mit dem Schlüssel kam */
  async function setupOrg(licKey, adm) {
    var prefs = await H.getPrefs(), ec = prefs && prefs.ecdh;
    if (!ec) { ec = await genEcdh(); }
    var ok = rnd(32);
    var r = await call('org_create', { licenseKey: licKey, adminCode: String(adm || ''), vault: await seal(ok, { v: 1, members: [] }, AAD_ORG), pub: ec.pub });
    // erst NACH erfolgreichem Anlegen im Konto-Tresor merken (Schlüssel zur Organisation)
    await H.setPrefs(function (p) { return Object.assign({}, p, { ecdh: ec, org: { id: r.id, ok: b64u(ok) } }); });
  }
  async function createTeam(name) {
    var ec = S.prefs.ecdh, me = S.members.find(function (m) { return m.role === 'admin'; });
    if (!ec || !me) throw Object.assign(new Error('key'), { code: 'errOrgKey' });
    var tk = rnd(32), vault = { v: 1, name: name.slice(0, 60), folders: [], items: [] };
    var w0 = odWanted(); if (Object.keys(w0).length) vault.od = w0; // seit 2.66.0: neues Team erhält die Vorgaben der Organisation sofort
    await call('org_team_create', { vault: await seal(tk, vault, AAD_TEAM), wrapped: await wrapKeyFor(tk, me.pub) });
  }
  async function renameTeam(id, name) { var t = S.teams[id]; await saveTeamVault(t, function (v) { v.name = name.slice(0, 60); return v; }); }
  async function deleteTeam(id) { await call('org_team_delete', { team: id }); }
  async function addToTeam(teamId, member) {
    var t = S.teams[teamId]; if (!t.tk) throw Object.assign(new Error('key'), { code: 'errTeamKey' });
    await call('org_team_set', { team: teamId, add: [{ m: member.id, wrapped: await wrapKeyFor(t.tk, member.pub) }], remove: [] });
    try { await syncLabel(teamId, member.id, memberLabel(member).charAt(0) === '#' ? '' : memberLabel(member)); } catch (e) { /* Namensanzeige ist nur Komfort */ }
  }
  function withoutMember(vault, mid) { var c = JSON.parse(JSON.stringify(vault)); if (c.members) c.members = c.members.filter(function (z) { return z.id !== mid; }); if (!c.members || !c.members.length) delete c.members; return c; }
  /** Mitglied aus Team entfernen: neuer Teamschlüssel, Tresor neu verschlüsselt, für alle verbleibenden neu verpackt. */
  async function removeFromTeam(teamId, member) {
    // Der Tresor kann sich inzwischen geändert haben (andere Mitglieder speichern laufend): vor dem Drehen frisch laden, bei Konflikt wiederholen.
    for (var attempt = 0; attempt < 4; attempt++) {
      await loadAll();
      var t = S.teams[teamId]; if (!t || !t.tk || !t.vault) throw Object.assign(new Error('key'), { code: 'errTeamKey' });
      var m = S.members.find(function (x) { return x.id === member.id; }) || member;
      var remaining = S.members.filter(function (x) { return x.id !== m.id && (x.teams || []).indexOf(teamId) >= 0 && x.pub; });
      var tk2 = rnd(32), rew = [];
      for (var i = 0; i < remaining.length; i++) rew.push({ m: remaining[i].id, wrapped: await wrapKeyFor(tk2, remaining[i].pub) });
      try {
        await call('org_team_set', { team: teamId, add: [], remove: [m.id], rotate: { vault: await seal(tk2, withoutMember(t.vault, m.id), AAD_TEAM), rev: t.rev, rewrap: rew } });
        return;
      } catch (e) { if (e.code !== 'conflict' || attempt === 3) throw e; }
    }
  }
  /* Seit 2.61.0: Name und E-Mail sind freiwillig. Mit E-Mail stellt der Server den Link zu (Adresse wird nicht gespeichert).
     Rückgabe: { url, mailed } – mailed ist null (keine Adresse), true oder false (Versand fehlgeschlagen, Link bleibt gültig). */
  /** Seit 2.83.0: Pakete für die vorgesehenen Teams (specs = [{t, a}]) mit dem Schlüsselteil k verschlüsseln. Teams ohne Teamschlüssel werden übersprungen (dann übernimmt wie bisher ein Admin). */
  async function buildPre(k, specs) {
    var out = [];
    for (var i = 0; i < (specs || []).length && out.length < 10; i++) {
      var q = specs[i], t = q && S.teams[q.t];
      if (!t || !t.tk || out.some(function (x) { return x.t === q.t; })) continue;
      out.push({ t: q.t, a: q.a ? 1 : 0, w: await sealPre(k, q.t, t.tk) });
    }
    return out;
  }
  /** Für eine erneuerte Einladung: vorgesehene Teams aus dem Organisations-Tresor (Zuordnung) und dem beim Einladen vermerkten Team. */
  function specsFor(m) {
    var ent = S.orgVault && (S.orgVault.members || []).find(function (z) { return z.id === m.id; }), sp = ent && ent.plan ? ent.plan.slice() : [];
    if (m.invitedTeam && !sp.some(function (q) { return q.t === m.invitedTeam; })) sp.push({ t: m.invitedTeam, a: 0 });
    return sp;
  }
  async function inviteMember(label, email, mlang, teamId, plan) {
    var code = rid(24), k = rid(24), body = { code: code };
    if (teamId) body.team = teamId; // seit 2.63.0: Einladung durch einen Team-Admin für sein Team
    plan = (plan || []).filter(function (q) { return q && S.teams[q.t]; });
    var pre = []; try { pre = await buildPre(k, teamId ? [{ t: teamId, a: 0 }] : plan); } catch (e) { pre = []; } // seit 2.83.0: Team ab Beitritt sofort zugänglich
    if (pre.length) body.pre = pre;
    if (email) { body.email = email; body.lang = mlang; if (pre.length) body.k = k; }
    var r = await call('org_invite', body);
    /* Seit 2.61.1: Ohne Namen dient die E-Mail-Adresse als Bezeichnung (nur im verschlüsselten Organisations-Tresor, nie im Klartext auf dem Server). */
    label = label || email || '';
    if ((label || plan.length) && S.orgKey) await saveOrgVault(function (v) { var o = { id: r.member, label: (label || '').slice(0, 60) }; if (plan.length) o.plan = plan; v.members.push(o); return v; });
    if (label && teamId) { try { await syncLabel(teamId, r.member, label); } catch (e) { /* nur Anzeige */ } }
    return { url: inviteUrl(r.org, r.member, code, pre.length ? k : ''), mailed: email ? r.mailed === true : null };
  }
  async function newInviteLink(m, email, mlang) {
    var code = rid(24), k = rid(24), body = { member: m.id, code: code };
    var pre = []; try { pre = await buildPre(k, specsFor(m)); } catch (e) { pre = []; }
    if (pre.length) body.pre = pre;
    if (email) { body.email = email; body.lang = mlang; if (pre.length) body.k = k; }
    var r = await call('org_reinvite', body);
    return { url: inviteUrl(r.org, r.member, code, pre.length ? k : ''), mailed: email ? r.mailed === true : null };
  }
  function validMail(a) { return a.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(a); }
  function mailOn() { return !!(H && H.mailOk && H.mailOk()); }
  var MAIL_LANGS = [['de', 'Deutsch'], ['ch', 'Schweizerdeutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['en', 'English']];
  function curLang() { var l = (H && H.lang && H.lang()) || 'de'; return MAIL_LANGS.some(function (x) { return x[0] === l; }) ? l : 'de'; }
  function inviteUrl(org, member, code, k) { return (H.accountUrl ? H.accountUrl() : location.origin + location.pathname) + '#org=' + org + '.' + member + '.' + code + (k ? '.' + k : ''); }
  async function removeMember(m) {
    var teams = (m.teams || []).slice();
    for (var i = 0; i < teams.length; i++) await removeFromTeam(teams[i], m);
    await call('org_member_remove', { member: m.id });
    if (S.orgKey) await saveOrgVault(function (v) { v.members = v.members.filter(function (x) { return x.id !== m.id; }); return v; });
  }
  async function joinOrg(inv) {
    var prefs = await H.getPrefs(), ec = prefs && prefs.ecdh;
    if (!ec) ec = await genEcdh();
    // Schlüsselpaar zuerst im Konto sichern, damit der verpackte Teamschlüssel später lesbar ist
    await H.setPrefs(function (p) { return Object.assign({}, p, { ecdh: p.ecdh || ec }); });
    var cur = await H.getPrefs(); ec = cur.ecdh || ec;
    /* Seit 2.83.0: Vorbereitete Teams (Pakete der Einladung) mit dem Schlüsselteil aus dem Link öffnen und für den eigenen Schlüssel neu verpacken.
       BACKWARD COMPATIBILITY: Link ohne Schlüsselteil, ältere Einladung oder ältere Serverversion → Beitritt wie bisher, ein Admin ordnet später zu. */
    var claims = [];
    if (inv.k) {
      try {
        var info = await call('org_invite_info', { org: inv.org, member: inv.member, code: inv.code });
        for (var i = 0; i < (info.pre || []).length; i++) {
          try { var tk = await openPre(inv.k, info.pre[i].t, info.pre[i].w); claims.push({ t: info.pre[i].t, w: await wrapKeyFor(tk, ec.pub) }); } catch (e) { /* Paket nicht lesbar: übergehen */ }
        }
      } catch (e) { claims = []; }
    }
    await call('org_join', claims.length ? { org: inv.org, member: inv.member, code: inv.code, pub: ec.pub, teams: claims } : { org: inv.org, member: inv.member, code: inv.code, pub: ec.pub });
    clearInvite(); markWait();
    setSel(inv.org); S.sel = ''; // seit 2.68.0: nach dem Beitritt mit der neuen Organisation weiterarbeiten
    if (H && H.orgChanged) H.orgChanged();
  }

  /* ---------- Beitritt per Code: Aktionen (seit 2.105.0) ---------- */
  async function joinInfoBlob(c) { return sealJoin(c, { n: (S.orgVault && S.orgVault.name) || selLabel() || '' }, AAD_JINFO); }
  function joinKeepOld(o) { return [o && o.c].concat((o && o.old) || []).filter(Boolean).slice(0, 5); }
  /** Neuen Code einschalten (auch «Neuer Code»): zuerst im Tresor sichern, dann beim Server anmelden – so geht ein gültiger Code nie verloren. */
  async function joinEnable(c, mail) {
    if (!S.orgKey) throw Object.assign(new Error('key'), { code: 'errOrgKey' });
    // Seit 2.149.0: Info-Mail standardmässig eingeschaltet (Login-Adresse des Admins). Wer sie bei diesem Code ausdrücklich ausgeschaltet hat, behält «aus» beim Erneuern.
    var j = (S.org && S.org.join) || {}, keepOff = !!j.on && j.freq === 'off';
    if (!mail && !keepOff) mail = joinDefMail();
    var freq = mailOn() && mail ? (j.freq === 'day' ? 'day' : 'now') : 'off';
    await saveOrgVault(function (v) { var old = joinKeepOld(v.join); v.join = { c: c }; if (old.length) v.join.old = old; return v; });
    await call('org_join_set', { lookup: await joinLookup(c), info: await joinInfoBlob(c), mail: mailOn() ? (mail || '') : '', lang: curLang(), freq: freq, hour: joinHour(j) });
  }
  /** Seit 2.149.0: Standard-Adresse der Info-Mail = Login des Admins, falls es eine E-Mail-Adresse ist und der Server Mails versenden kann. */
  function joinDefMail() { var me = String((H && H.user && H.user()) || '').trim().toLowerCase(); return mailOn() && validMail(me) ? me : ''; }
  function joinHour(j) { var h = j && typeof j.hour === 'number' ? j.hour : 7; return Math.max(0, Math.min(23, h | 0)); }
  async function joinDisable() {
    await call('org_join_set', { lookup: '' });
    if (S.orgKey) await saveOrgVault(function (v) { var old = joinKeepOld(v.join); if (old.length) v.join = { old: old }; else delete v.join; return v; });
  }
  /** freq/hour (seit 2.149.0) nur mitsenden, wenn sie sich ändern sollen. Ohne Angabe bleibt die Einstellung auf dem Server unverändert. */
  async function joinUpdate(mail, freq, hour) { var c = S.orgVault.join.c; await call('org_join_set', Object.assign({ lookup: await joinLookup(c), info: await joinInfoBlob(c), mail: mail || '', lang: curLang() }, freq ? { freq: freq, hour: typeof hour === 'number' ? hour : joinHour(S.org.join) } : {})); }
  /**
   * Seit 2.149.0 (Entscheid des Inhabers 03.12.2026): Auch bei bestehenden Codes ist die Info-Mail standardmässig eingeschaltet. War sie nie festgelegt
   * (Server meldet freq '') und ist keine Adresse hinterlegt, schaltet der Browser des Org-Admins sie einmal mit seiner Login-Adresse ein (sofort).
   * Wer sie danach ausschaltet, hat freq 'off' und wird nicht erneut eingeschaltet. Ohne Update 2.149.0 (freq fehlt) geschieht nichts.
   */
  async function joinAutoMail() {
    var j = S.org && S.org.join;
    if (S.jAuto || !isOrgAdmin() || !j || !j.on || j.freq !== '' || j.mail || !S.orgKey || !(S.orgVault && S.orgVault.join && S.orgVault.join.c)) return;
    var me = joinDefMail(); if (!me) return;
    S.jAuto = true;
    try { await joinUpdate(me, 'now', joinHour(j)); j.mail = me; j.freq = 'now'; say(tr('jMailAuto')); draw(); } catch (e) { /* nächster Versuch beim nächsten Laden */ S.jAuto = false; }
  }
  /** Angegebenen Login beim Server gegen das anfragende Konto prüfen (Ergebnis: ja/nein; der Login wird dort nicht gespeichert). */
  async function checkJoins() {
    S.jchk = S.jchk || {};
    for (var i = 0; i < (S.joinReqs || []).length; i++) {
      var r = S.joinReqs[i], k = r.id + '|' + (r.info ? r.info.l : '');
      if (!r.info || !r.info.l || S.jchk[k] !== undefined) continue;
      try { S.jchk[k] = !!(await call('org_join_check', { member: r.id, login: r.info.l })).ok; } catch (e) { /* bleibt offen */ }
    }
  }
  async function joinRequest(c, name, orgName) {
    var prefs = await H.getPrefs(), ec = prefs && prefs.ecdh;
    if (!ec) { ec = await genEcdh(); await H.setPrefs(function (p) { return Object.assign({}, p, { ecdh: p.ecdh || ec }); }); ec = (await H.getPrefs()).ecdh || ec; }
    var body = { lookup: await joinLookup(c), pub: ec.pub, note: await sealJoin(c, { n: name.slice(0, 60), l: String(H.user() || '').slice(0, 254), p: ec.pub }, AAD_JNOTE) }; // seit 2.105.1: öffentlicher Schlüssel in der verschlüsselten Notiz (Schlüssel-Bindung)
    try { if (orgName) body.mine = await wrapKeyFor(enc.encode(JSON.stringify({ n: String(orgName).slice(0, 60) })), ec.pub); } catch (e) { /* nur Anzeige */ }
    try { await call('org_join_request', body); }
    catch (e) {
      if (e.code === 'not_found') e.code = 'not_found_join';
      /* Seit 2.144.0: Beitritt per Code nur mit bestätigter E-Mail-Adresse. Fehlt die Bestätigung (ältere Konten), Code oder Link senden und erneut anfragen.
         BACKWARD COMPATIBILITY: Konten mit Benutzername und bereits bestätigte Konten merken davon nichts. Abbrechen = kein Beitritt (keine Fehlermeldung). */
      if (e.code !== 'mail_unverified' || !window.TSU_MAILVERIFY) throw e;
      var proof = await window.TSU_MAILVERIFY(H.user(), { post: H.post, lang: curLang() });
      if (!proof) throw Object.assign(new Error('cancelled'), { code: 'cancelled' });
      body.mailProof = proof;
      await call('org_join_request', body);
    }
    clearJoin(); S.joinOpen = false; S.jd = null;
  }
  /* Seit 2.105.1 (SICHERHEIT): Schlüssel-Bindung. Die anfragende Person legt ihren öffentlichen Schlüssel in die mit dem Code verschlüsselte Notiz.
     Der Server kennt den Code nicht und kann die Notiz weder lesen noch fälschen. Weicht der vom Server gelieferte Schlüssel davon ab, wurde er ausgetauscht
     (z. B. manipulierte Datenbank) – dann werden keine Teamschlüssel verpackt. BACKWARD COMPATIBILITY: Notizen aus 2.105.0 ohne «p» gelten als «ältere Anfrage» (Hinweis, keine Sperre). */
  function joinKeyState(r) { return !r.info ? 'none' : !r.info.p ? 'old' : r.info.p === r.pub ? 'ok' : 'bad'; }
  async function joinApprove(r, plan) {
    if (joinKeyState(r) === 'bad') throw Object.assign(new Error('key'), { code: 'errJoinKey' });
    await call('org_join_decide', { member: r.id, accept: true });
    await loadAll();
    var m = S.members.find(function (x) { return x.id === r.id; }); if (!m) return;
    if (r.info && r.info.p && m.pub !== r.info.p) throw Object.assign(new Error('key'), { code: 'errJoinKey' }); // erneut prüfen: Schlüssel nach der Freigabe frisch vom Server
    var name = r.info && r.info.n ? r.info.n : '';
    if (name && S.orgKey) await saveOrgVault(function (v) { if (!v.members.some(function (z) { return z.id === m.id; })) v.members.push({ id: m.id, label: name }); return v; });
    var ids = S.order.filter(function (id) { return (plan[id] || 0) > 0 && S.teams[id] && S.teams[id].tk; });
    for (var i = 0; i < ids.length; i++) {
      await addToTeam(ids[i], m);
      if (plan[ids[i]] === 2 && S.org.teamRoles) await call('org_team_role', { team: ids[i], member: m.id, admin: true });
    }
    if (S.jplan) delete S.jplan[r.id];
  }

  /* ---------- Beitritt per Code: Oberfläche (seit 2.105.0) ---------- */
  /** Eingabe des Codes (Mitarbeitende). Prüft den Code beim Tippen und zeigt den Namen der Organisation zur Bestätigung. */
  function joinCard() {
    var lc = readJoin();
    var st = S.jd || (S.jd = { code: lc ? joinFmt(lc) : '', name: '', org: null, bad: false, look: '' });
    var card = el('section', { class: 'org-join', 'aria-labelledby': 'orgJoinT' });
    card.appendChild(el('h4', { id: 'orgJoinT', text: tr('jJoinH') }));
    card.appendChild(el('p', { class: 'hint', text: tr('jJoinIntro') }));
    var ci = el('input', { type: 'text', id: 'orgJoinCode', class: 'org-jcode-in', maxlength: '24', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: st.code, 'aria-describedby': 'orgJoinStat' });
    var stat = el('p', { class: 'hint org-jstat', id: 'orgJoinStat', 'aria-live': 'polite' });
    var showStat = function () {
      stat.className = 'hint org-jstat' + (st.org ? ' ok' : st.bad ? ' bad' : '');
      stat.textContent = st.org ? (st.org.n ? tr('jOrgOk', { n: st.org.n }) : tr('jOrgFound')) : st.bad ? tr('jCodeBad') : tr('jCodeFmt');
      ci.setAttribute('aria-invalid', st.bad ? 'true' : 'false');
    };
    var check = async function () {
      st.code = ci.value; var c = joinNorm(ci.value);
      if (!c) { st.org = null; st.look = ''; st.bad = ci.value.replace(/[^0-9A-Za-z]/g, '').length >= 16; showStat(); return; }
      if (st.look === c) return;
      st.look = c; st.org = null; st.bad = false; stat.className = 'hint org-jstat'; stat.textContent = tr('loading');
      try {
        var j = await call('org_join_info', { lookup: await joinLookup(c) }), info = {};
        try { info = (await openJoin(c, j.info, AAD_JINFO)) || {}; } catch (e) { info = {}; }
        if (st.look !== c) return;
        st.org = { id: j.org, n: typeof info.n === 'string' ? info.n.slice(0, 60) : '' };
        if (ci.value !== joinFmt(c)) { ci.value = joinFmt(c); st.code = ci.value; } // gültigen Code einheitlich in Vierergruppen zeigen
      } catch (e) { if (st.look !== c) return; st.bad = e.code === 'not_found'; if (!st.bad) { st.look = ''; say(errText(e)); } }
      showStat();
    };
    ci.addEventListener('input', function () { check(); });
    var ni = el('input', { type: 'text', id: 'orgJoinName', maxlength: '60', autocomplete: 'name', value: st.name });
    ni.addEventListener('input', function () { st.name = ni.value; });
    card.appendChild(el('div', { class: 'field' }, [el('label', { for: 'orgJoinCode', text: tr('jCodeL') }), ci, stat]));
    card.appendChild(el('div', { class: 'field' }, [el('label', { for: 'orgJoinName', text: tr('jNameL') }), ni, el('p', { class: 'hint', text: tr('jNameHint', { u: H.user() }) })]));
    card.appendChild(el('div', { class: 'row org-jact' }, [btn(tr('jSend'), function () {
      var c = joinNorm(ci.value), n = ni.value.trim();
      if (!c) { st.bad = true; showStat(); ci.focus(); return; }
      if (!n) { say(tr('jNeedName')); ni.focus(); return; }
      run(function () { return joinRequest(c, n, st.org ? st.org.n : '').then(markWait); }, tr('jSent'));
    }, 'btn-accent'), (S.org || (S.requests || []).length) ? btn(tr('fCancel'), function () { S.joinOpen = false; clearJoin(); S.jd = null; draw(); }) : null]));
    showStat();
    if (joinNorm(st.code) && !st.org && !st.bad) setTimeout(check, 0);
    return card;
  }
  /** Offene eigene Anfragen («Anfrage gesendet» mit Zurückziehen). */
  function pendingEls() {
    return (S.requests || []).map(function (r) {
      return el('div', { class: 'org-jwait', role: 'status' }, [
        el('strong', { text: tr('jWaitH') }),
        el('p', { text: r.name ? tr('jWaitT', { n: r.name }) : tr('jWaitTx') }),
        el('div', { class: 'org-jwait-f' }, [el('span', { class: 'hint', text: tr('jWaitMeta', { d: fmtD(r.created) }) }),
          btn(tr('jWithdraw'), function () { if (!window.confirm(tr('jWithdrawC'))) return; run(function () { return call('org_join_withdraw', { member: r.member }); }, tr('jWithdrawn')); })])
      ]);
    });
  }
  /* Seit 2.106.0: Schalterzeile der Einstellungen – Titel und Erklärung links, Schieberegler rechts (ersetzt die Kontrollkästchen).
     Echte Schaltfläche mit role="switch"; die Beschriftung ist ein <label for>, ein Klick darauf schaltet ebenfalls um.
     BROWSER-KOMPATIBILITAET: kein unsichtbares Overlay-Feld, kein :has(); gleiches Verhalten in Chromium, Firefox und Safari. */
  function switchRow(o) {
    var hid = o.id + 'Hint';
    var sw = el('button', { type: 'button', id: o.id, class: 'org-switch', role: 'switch', 'aria-checked': String(!!o.on), 'aria-label': o.aria || null, title: o.aria || null, 'aria-describedby': o.hint ? hid : null,
      onclick: function () { o.toggle(!o.on, sw); } }, [el('span', { class: 'org-switch-k', 'aria-hidden': 'true' })]);
    var lab = el('label', { for: o.id, text: o.label });
    return el('div', { class: 'org-srow' + (o.cls ? ' ' + o.cls : '') }, [el('div', { class: 'org-srow-t' }, [o.head ? el('h4', null, [lab]) : el('div', { class: 'org-srow-l' }, [lab]),
      o.hint ? el('p', { class: 'hint', id: hid, text: o.hint }) : null]), sw]);
  }
  /* ---------- Einladungsnachricht zum Beitritt per Code (seit 2.106.0) ----------
     Entsteht vollständig im Browser: Der Beitrittscode ist ein Schlüssel (er entschlüsselt Organisationsname und Anfragen) und darf nicht zum Server.
     Darum versendet nicht der Server, sondern der Admin fügt die Nachricht in sein eigenes Mailprogramm ein. Aufbau und Farben wie die Server-Mails (MailHtml.php):
     nur Tabellen und Inline-Styles, keine Skripte; alle dynamischen Werte maskiert (mEsc). */
  function mEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function mFill(s, v) { Object.keys(v).forEach(function (k) { s = s.split('{' + k + '}').join(v[k]); }); return s; }
  /** Adresse des Kontos in der Nachrichtensprache. Seit 2.107.1 aus den Sprach-Adressen des Servers (TSU.routesL[sprache].account, z. B. /fr/sondages?mode=account;
      bei mehreren Domains bereits absolut). Fehler in 2.107.0 (Testserver): Die Konto-Adresse lautet /umfragen?mode=account, das angenommene Muster «/konto»
      passte nicht – alle Sprachen erhielten die deutsche Adresse. Fallback: aktuelle Konto-Adresse wie «Beitrittslink kopieren». */
  /** Seit 2.107.2: Seitenkonfiguration. «TSU» ist in survey.js/termin.js als const deklariert – global erreichbar, aber NICHT als window.TSU
      (Fehler in 2.107.1 auf dem Testserver: Sprach-Adressen nicht gefunden). Ohne TSU wird der JSON-Block «tsu-config» der Joomla-Ansicht gelesen. */
  function tsuCfg() {
    try { if (typeof TSU !== 'undefined' && TSU) return TSU; } catch (e) { /* nicht vorhanden */ }
    try { var el = document.getElementById('tsu-config'); return el ? JSON.parse(el.textContent) : null; } catch (e) { return null; }
  }
  function joinMsgUrl(lang, code) {
    var base = '';
    try { var c = tsuCfg(), rl = c && c.routesL, a = rl && rl[lang] && rl[lang].account; if (a) base = new URL(a, location.href).href; } catch (e) { base = ''; }
    if (!base) base = H.accountUrl ? H.accountUrl() : location.origin + location.pathname;
    return base + '#join=' + joinFmt(code);
  }
  function joinMsgLogo() {
    var c = tsuCfg(), b = (c && c.i18n && c.i18n.base) || '/media/com_terminsuche/i18n/';
    try { return new URL(String(b).replace(/i18n\/?$/, '') + 'images/icon-192.png', location.href).href; } catch (e) { return location.origin + '/media/com_terminsuche/images/icon-192.png'; }
  }
  /** Liefert { subject, text, html } der Einladungsnachricht. */
  function joinMsg(lang, orgName, code) {
    var t = JM[lang] || JM.de, L = D[lang] || D.de, name = String(orgName || '').trim();
    var v = { name: name, org: t.q[0] + name + t.q[1], create: t.create, tab: L.title || D.de.title, send: L.jSend || D.de.jSend };
    var url = joinMsgUrl(lang, code), c = joinFmt(code), site = location.origin;
    var subject = name ? mFill(t.subj, v) : t.subjX, lead = name ? mFill(t.lead, v) : t.leadX;
    var steps = [t.s1, mFill(t.s2, v), mFill(t.s3, v), t.s4], codeT = mFill(t.codeT, v);
    var text = [t.hi, lead, t.stepsH + ':\n1. ' + steps[0] + '\n   ' + url + '\n2. ' + steps[1] + '\n3. ' + steps[2] + '\n4. ' + steps[3], t.codeH + ': ' + c + '\n' + codeT, t.note, t.foot + '\n' + site].join('\n\n');
    var F = 'font-family:Arial,Helvetica,sans-serif;', A = '#5b43e8', INK = '#1b1633';
    var P = '<p style="margin:0 0 16px 0;' + F + 'font-size:15px;line-height:1.55;color:' + INK + ';">';
    var logo = function (px, r) { return '<img src="' + mEsc(joinMsgLogo()) + '" width="' + px + '" height="' + px + '" alt="' + mEsc(t.alt) + '" style="display:block;border:0;border-radius:' + r + 'px;">'; };
    var word = function (c1, c2, size) { return '<span style="' + F + 'font-size:' + size + ';font-weight:700;letter-spacing:-0.5px;color:' + c1 + ';">termin<span style="color:' + c2 + ';">suche</span></span>'; };
    var cta = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:10px 0 4px 0;"><tr><td bgcolor="' + A + '" style="background:' + A + ';border-radius:10px;">'
      + '<a href="' + mEsc(url) + '" style="display:inline-block;padding:12px 22px;' + F + 'font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;">' + mEsc(t.cta) + '</a></td></tr></table>';
    var rows = steps.map(function (s, i) {
      return '<tr><td valign="top" style="padding:0 12px 14px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" valign="middle" width="28" height="28" bgcolor="#f2f0ff" style="width:28px;min-width:28px;height:28px;padding:0;background:#f2f0ff;border-radius:14px;' + F + 'font-size:14px;line-height:28px;font-weight:700;text-align:center;color:' + A + ';">' + (i + 1) + '</td></tr></table></td>'
        + '<td valign="top" style="padding:3px 0 14px 0;' + F + 'font-size:15px;line-height:1.55;color:' + INK + ';">' + mEsc(s) + (i === 0 ? cta : '') + '</td></tr>';
    }).join('');
    var html = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f3fb;"><tr><td align="center" style="padding:24px 12px;">'
      + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e6e3f7;">'
      + '<tr><td bgcolor="' + A + '" style="background:' + A + ';padding:22px 28px;"><a href="' + mEsc(site) + '" style="text-decoration:none;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
      + '<td style="padding-right:12px;">' + logo(44, 10) + '</td><td style="vertical-align:middle;">' + word('#ffffff', '#d9d4ff', '26px') + '</td></tr></table></a></td></tr>'
      + '<tr><td style="padding:28px 28px 12px 28px;"><h1 style="margin:0 0 18px 0;' + F + 'font-size:20px;line-height:1.3;color:' + INK + ';">' + mEsc(subject) + '</h1>'
      + P + mEsc(t.hi) + '</p>' + P + mEsc(lead) + '</p>'
      + '<h2 style="margin:22px 0 12px 0;' + F + 'font-size:16px;line-height:1.3;color:' + INK + ';">' + mEsc(t.stepsH) + '</h2>'
      + '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;">' + rows + '</table>'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px 0;"><tr><td style="padding:14px 16px;background:#f7f6ff;border:1px solid #e6e3f7;border-radius:12px;">'
      + '<p style="margin:0 0 6px 0;' + F + 'font-size:12px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#6b6786;">' + mEsc(t.codeH) + '</p>'
      + '<p style="margin:0 0 8px 0;"><span style="display:inline-block;padding:8px 12px;background:#f2f0ff;border:1px dashed ' + A + ';border-radius:8px;font-family:Consolas,\'Courier New\',monospace;font-size:16px;font-weight:700;white-space:nowrap;color:' + INK + ';">' + mEsc(c) + '</span></p>'
      + '<p style="margin:0;' + F + 'font-size:13px;line-height:1.5;color:#4a4566;">' + mEsc(codeT) + '</p></td></tr></table>'
      + '<p style="margin:0 0 16px 0;' + F + 'font-size:13px;line-height:1.5;color:#4a4566;">' + mEsc(t.note) + '</p></td></tr>'
      + '<tr><td style="padding:18px 28px 26px 28px;border-top:1px solid #ece9fa;" align="center"><a href="' + mEsc(site) + '" style="text-decoration:none;display:inline-block;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>'
      + '<td style="padding-right:8px;">' + logo(32, 8) + '</td><td style="vertical-align:middle;">' + word(INK, A, '20px') + '</td></tr></table></a>'
      + '<p style="margin:10px 0 0 0;' + F + 'font-size:12px;line-height:1.5;color:#6b6786;">' + mEsc(t.foot) + '</p></td></tr></table></td></tr></table>';
    return { subject: subject, text: text, html: html };
  }
  /** Gestaltete Nachricht (HTML + Text) in die Zwischenablage. BROWSER-KOMPATIBILITAET: ClipboardItem fehlt in älteren Firefox-Versionen (vor 127) –
      dann wird die sichtbare Vorschau markiert und klassisch kopiert (übernimmt ebenfalls die Gestaltung). */
  function copyRich(msg, node) {
    var ok = function () { say(tr('jMsgCopied')); };
    var legacy = function () {
      var done = false;
      try {
        var sel = window.getSelection(), r = document.createRange(); r.selectNodeContents(node); sel.removeAllRanges(); sel.addRange(r);
        done = document.execCommand('copy'); sel.removeAllRanges();
      } catch (e) { done = false; }
      if (done) ok(); else say(tr('errGeneric', { c: 'clipboard' }));
    };
    try {
      if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
        navigator.clipboard.write([new window.ClipboardItem({ 'text/html': new Blob([msg.html], { type: 'text/html' }), 'text/plain': new Blob([msg.text], { type: 'text/plain' }) })]).then(ok, legacy);
        return;
      }
    } catch (e) { /* klassischer Weg */ }
    legacy();
  }
  /** Aufklappbarer Bereich «Einladungsnachricht»: Sprache, Vorschau, Kopieren, Mailprogramm. */
  function joinMsgPanel(code) {
    var st = S.jmsg || (S.jmsg = {}), lang = st.lang || curLang();
    var msg = joinMsg(lang, S.orgVault && S.orgVault.name, code);
    var p = el('div', { class: 'org-jmsg', id: 'orgJoinMsg', role: 'region', 'aria-labelledby': 'orgJoinMsgH' });
    p.appendChild(el('h5', { id: 'orgJoinMsgH', text: tr('jMsgH') }));
    p.appendChild(el('p', { class: 'hint', text: tr('jMsgIntro') }));
    var sel = el('select', { id: 'orgJoinMsgLang' }, MAIL_LANGS.map(function (x) { return el('option', { value: x[0], text: x[1] }); }));
    sel.value = lang;
    sel.addEventListener('change', function () { st.lang = sel.value; draw(); try { var f = ctl.root.querySelector('#orgJoinMsgLang'); if (f) f.focus(); } catch (e) { /* ignorieren */ } });
    p.appendChild(el('div', { class: 'field org-jmsg-lang' }, [el('label', { for: 'orgJoinMsgLang', text: tr('jMsgLang') }), sel]));
    // Vorschau: dieselbe Zeichenkette, die kopiert wird – über einen inaktiven Parser eingefügt (keine Skripte, nur maskierte Werte). Bleibt auch im Dunkelmodus hell (wie Druck/PDF).
    var prev = el('div', { class: 'org-jmsg-prev', role: 'group', 'aria-label': tr('jMsgPrev'), tabindex: '0', lang: lang === 'ch' ? 'de-CH' : lang, translate: 'no' });
    try { var doc = new DOMParser().parseFromString('<!DOCTYPE html><html><body>' + msg.html + '</body></html>', 'text/html'); Array.prototype.slice.call(doc.body.childNodes).forEach(function (n) { prev.appendChild(document.importNode(n, true)); }); }
    catch (e) { prev.appendChild(el('pre', { text: msg.text })); }
    Array.prototype.slice.call(prev.querySelectorAll('a')).forEach(function (a) { a.setAttribute('tabindex', '-1'); a.addEventListener('click', function (ev) { ev.preventDefault(); }); }); // Vorschau: Links nicht auslösen (kopiert wird die Zeichenkette, nicht dieser Knoten)
    p.appendChild(prev);
    var mailto = 'mailto:?subject=' + encodeURIComponent(msg.subject) + '&body=' + encodeURIComponent(msg.text.replace(/\n/g, '\r\n'));
    p.appendChild(el('div', { class: 'row org-jmsg-act' }, [
      btn(tr('jMsgCopy'), function () { copyRich(msg, prev); }, 'btn-accent'),
      el('a', { class: 'btn btn-sm btn-ghost', href: mailto, text: tr('jMsgMail') }),
      btn(tr('jMsgCopyT'), function () { copyText(msg.subject + '\n\n' + msg.text); })
    ]));
    p.appendChild(el('p', { class: 'hint', text: tr('jMsgHint') }));
    return p;
  }
  /** Einstellungen › Beitritt per Code (nur Org-Admin; nur wenn der Server das Update 2.105.0 hat). */
  function joinSection() {
    var j = S.org && S.org.join; if (!j) return null;
    var on = !!j.on, code = S.orgVault && S.orgVault.join && S.orgVault.join.c;
    var sec = el('section', { class: 'org-tsec org-jsec org-ssec' });
    // Seit 2.106.0: gleiche Schalterzeile wie die übrigen Einstellungen (zuvor eigener Kopf «org-jhead»)
    sec.appendChild(switchRow({ id: 'orgJoinOn', head: true, label: tr('jH'), hint: tr('jIntro'), aria: tr('jSwitch'), on: on, toggle: function (want, sw) {
      if (!S.orgKey && !on) { say(tr('errOrgKey')); return; }
      sw.setAttribute('aria-checked', String(!on)); // sofort sichtbar umschalten; bei Fehler zeichnet run() den echten Stand
      if (on) S.jmsg = null;
      run(function () { return on ? joinDisable() : joinEnable(joinNew(), j.mail); }, tr(on ? 'jOffDone' : 'jOnDone'));
    } }));
    if (on && !code) {
      sec.appendChild(el('p', { class: 'warn', text: tr('jLost') }));
      if (S.orgKey) sec.appendChild(el('div', { class: 'row' }, [btn(tr('jNew'), function () { run(function () { return joinEnable(joinNew(), j.mail); }, tr('jNewDone')); }, 'btn-accent')]));
    }
    if (on && code) {
      sec.appendChild(el('strong', { class: 'org-side-l', text: tr('jCodeL') }));
      sec.appendChild(el('div', { class: 'org-jcode', translate: 'no' }, [el('span', { text: joinFmt(code) })]));
      var mOpenMsg = !!(S.jmsg && S.jmsg.open);
      sec.appendChild(el('div', { class: 'row org-jbtns' }, [
        // Seit 2.106.0: Hauptaktion ist die fertige Einladungsnachricht (ein Hauptknopf je Abschnitt); «Code kopieren» ist darum eine Nebenaktion.
        el('button', { type: 'button', class: 'btn btn-sm btn-accent', id: 'orgJoinMsgBtn', 'aria-expanded': String(mOpenMsg), 'aria-controls': 'orgJoinMsg', text: tr('jMsgOpen'), onclick: function () {
          S.jmsg = S.jmsg || {}; S.jmsg.open = !mOpenMsg; draw(); try { var b = ctl.root.querySelector('#orgJoinMsgBtn'); if (b) b.focus(); } catch (e) { /* ignorieren */ }
        } }),
        btn(tr('jCopy'), function () { copyText(joinFmt(code)); }),
        btn(tr('jCopyLink'), function () { copyText((H.accountUrl ? H.accountUrl() : location.origin + location.pathname) + '#join=' + joinFmt(code)); }),
        btn(tr('jNew'), function () { if (!window.confirm(tr('jNewC'))) return; run(function () { return joinEnable(joinNew(), j.mail); }, tr('jNewDone')); })
      ]));
      sec.appendChild(el('p', { class: 'hint', text: tr('jHint') }));
      if (mOpenMsg) sec.appendChild(joinMsgPanel(code));
      if (mailOn() || j.mail) {
        var mOpen = S.jmail !== undefined ? S.jmail : !!j.mail;
        var hasFreq = j.freq !== undefined; // seit 2.149.0: Server kennt Häufigkeit und Uhrzeit (Update 2.149.0)
        // Seit 2.106.0: Schieberegler statt Kontrollkästchen (gleiche Kennung «orgJoinMail», gleiches Verhalten)
        var mbox = el('div', { class: 'org-jmail' }, [switchRow({ id: 'orgJoinMail', label: tr('jMailL'), hint: tr(hasFreq ? 'jMailHint2' : 'jMailHint'), on: mOpen, toggle: function (want, sw) {
          S.jmail = want; sw.setAttribute('aria-checked', String(want));
          if (!want && j.mail) { run(function () { return hasFreq ? joinUpdate('', 'off') : joinUpdate(''); }, tr('jMailOff')); return; }
          draw(); try { var f = ctl.root.querySelector(want ? '#orgJoinMailIn' : '#orgJoinMail'); if (f) f.focus(); } catch (e) { /* ignorieren */ }
        } })]);
        if (mOpen && mailOn()) {
          var me = String(H.user() || ''), mi = el('input', { type: 'email', id: 'orgJoinMailIn', maxlength: '254', autocomplete: 'email', spellcheck: 'false', placeholder: tr('jMailPh'), 'aria-label': tr(hasFreq ? 'jMailAddr' : 'jMailPh'), value: S.jmailA !== undefined ? S.jmailA : (j.mail || (validMail(me) ? me : '')) });
          mi.addEventListener('input', function () { S.jmailA = mi.value; });
          var fq = S.jmailF || (j.freq === 'day' ? 'day' : 'now'), hr = typeof S.jmailH === 'number' ? S.jmailH : joinHour(j);
          if (hasFreq) {
            /* Seit 2.149.0: Wann informieren? Echte Radio-Knöpfe in einer Gruppe mit Legende (Firefox/Safari ohne Sonderfall), ganze Zeile als Klickziel.
               Die Uhrzeit erscheint nur bei «Einmal täglich» (volle Stunden, Zeitzone Schweiz; der Cron läuft stündlich). */
            var fs = el('fieldset', { class: 'org-jfreq' }, [el('legend', { text: tr('jWhen') })]);
            [['now', 'jNow', 'jNowHint'], ['day', 'jDay', 'jDayHint']].forEach(function (o) {
              var rid = 'orgJoinFreq-' + o[0], inp = el('input', { type: 'radio', name: 'orgJoinFreq', id: rid, value: o[0], checked: fq === o[0], 'aria-describedby': rid + '-h' });
              inp.addEventListener('change', function () { if (!inp.checked) return; S.jmailA = mi.value; S.jmailF = o[0]; draw(); try { var f = ctl.root.querySelector('#' + rid); if (f) f.focus(); } catch (e) { /* ignorieren */ } });
              fs.appendChild(el('label', { class: 'org-jopt' + (fq === o[0] ? ' on' : ''), for: rid }, [inp, el('span', { class: 'org-jopt-t' }, [el('strong', { text: tr(o[1]) }), el('span', { class: 'hint', id: rid + '-h', text: tr(o[2]) })])]));
            });
            if (fq === 'day') {
              var hs = el('select', { id: 'orgJoinHour' });
              for (var h = 0; h < 24; h++) hs.appendChild(el('option', { value: String(h), text: (h < 10 ? '0' : '') + h + ':00' }));
              hs.value = String(hr);
              hs.addEventListener('change', function () { S.jmailH = +hs.value; });
              fs.appendChild(el('div', { class: 'field org-jhour' }, [el('label', { for: 'orgJoinHour', text: tr('jHour') }), hs]));
            }
            mbox.appendChild(el('div', { class: 'field org-jaddr' }, [el('label', { for: 'orgJoinMailIn', text: tr('jMailAddr') }), mi]));
            mbox.appendChild(fs);
            mbox.appendChild(el('div', { class: 'row org-jsave' }, [btn(tr('jMailSave'), function () {
              var a = mi.value.trim().toLowerCase(); if (!validMail(a)) { say(tr('errMail')); mi.focus(); return; }
              var sh = ctl.root.querySelector('#orgJoinHour'), hh = sh ? +sh.value : hr;
              run(function () { return joinUpdate(a, fq, hh).then(function () { S.jmailA = undefined; S.jmailF = undefined; S.jmailH = undefined; }); }, tr('jMailSaved'));
            }, 'btn-accent')]));
          } else {
            mbox.appendChild(el('div', { class: 'row org-new' }, [mi, btn(tr('jMailSave'), function () {
              var a = mi.value.trim().toLowerCase(); if (!validMail(a)) { say(tr('errMail')); mi.focus(); return; }
              run(function () { return joinUpdate(a); }, tr('jMailSaved'));
            }, 'btn-accent')]));
          }
        }
        sec.appendChild(mbox);
      }
    }
    return sec;
  }
  function approveLabel(plan) { var n = S.order.filter(function (id) { return (plan[id] || 0) > 0; }).length; return n === 0 ? tr('jApprove') : n === 1 ? tr('jApprove1') : tr('jApproveN', { n: n }); }
  /** Zeile einer Beitrittsanfrage (Mitglieder): Name, Login (geprüft), Datum; aufgeklappt Rollen je Team und «Ablehnen» / «Freigeben». */
  function reqRow(r, first) {
    S.jplan = S.jplan || {}; S.jchk = S.jchk || {};
    var info = r.info, name = info && info.n ? info.n : tr('jUnknown'), login = info && info.l ? info.l : '', chk = S.jchk[r.id + '|' + login];
    var open = S.jopen === r.id || (S.jopen === undefined && first), pid = 'orgRQ-' + r.id;
    var plan = S.jplan[r.id] || (S.jplan[r.id] = {});
    var meta = el('span', { class: 'org-lmeta org-pills' }, [el('span', { class: 'pill pill-wait', text: tr('stReq') }),
      login ? el('span', { class: 'org-jlogin', text: login }) : null,
      chk === true ? el('span', { class: 'pill pill-ok', text: tr('jLoginOk') }) : chk === false ? el('span', { class: 'pill pill-bad', text: tr('jLoginBad') }) : null,
      joinKeyState(r) === 'bad' ? el('span', { class: 'pill pill-bad', text: tr('jKeyBadS') }) : null, // seit 2.105.1
      el('span', { class: 'org-jdate', text: tr('jReqMeta', { d: fmtD(r.created) }) })]);
    var row = el('div', { class: 'org-lrow org-jreq' + (open ? ' open' : ''), role: 'listitem' }, [el('div', { class: 'org-lmain' }, [nameToggle(name, open, pid, function () { S.jopen = open ? '' : r.id; }), meta])]);
    if (!open) return row;
    var pnl = el('div', { class: 'org-lpanel org-ledit', id: pid });
    if (!info) pnl.appendChild(el('p', { class: 'warn', text: tr('jUnread') }));
    var ks = joinKeyState(r); // seit 2.105.1
    if (ks === 'bad') pnl.appendChild(el('p', { class: 'warn org-jkeybad', role: 'alert', text: tr('jKeyBad') }));
    else if (ks === 'old') pnl.appendChild(el('p', { class: 'hint', text: tr('jKeyOld') }));
    var ab = btn(approveLabel(plan), function () {
      if (chk === false && !window.confirm(tr('jLoginBadC'))) return;
      run(function () { return joinApprove(r, plan); }, tr('jApproved', { n: name }));
    }, 'btn-accent');
    if (ks === 'bad') { ab.disabled = true; ab.setAttribute('aria-disabled', 'true'); }
    if (S.order.length) {
      var tw = el('div', { class: 'org-roles', role: 'group', 'aria-label': tr('jAssignH') });
      S.order.forEach(function (id) {
        var tn = teamName(id);
        tw.appendChild(el('div', { class: 'org-rolerow' }, [el('span', { class: 'org-rolerow-n', text: tn }), roleSeg(tn, plan[id] || 0, !!S.org.teamRoles, function (to) { plan[id] = to; ab.textContent = approveLabel(plan); })]));
      });
      pnl.appendChild(el('strong', { class: 'org-side-l', text: tr('jAssignH') }));
      pnl.appendChild(tw);
    } else pnl.appendChild(el('p', { class: 'hint', text: tr('noTeamsAdmin') }));
    pnl.appendChild(el('div', { class: 'row org-jact' }, [btn(tr('jDecline'), function () {
      if (!window.confirm(tr('jDeclineC', { n: name }))) return;
      run(function () { return call('org_join_decide', { member: r.id, accept: false }); }, tr('jDeclined'));
    }, 'btn-ghost org-jdecl'), ab]));
    row.appendChild(pnl);
    return row;
  }

  /* ---------- Oberfläche ---------- */
  var ctl = { root: null, busy: false, msg: '' };
  function say(msg) { if (H && H.toast) H.toast(msg); }
  async function run(fn, okMsg) {
    if (ctl.busy) return; ctl.busy = true;
    try { await fn(); if (okMsg) say(okMsg); }
    catch (e) { if (!(e && e.code === 'cancelled')) say(errText(e)); } // seit 2.144.0: abgebrochene E-Mail-Bestätigung ohne Meldung
    finally { ctl.busy = false; }
    try { await refresh(); } catch (e) { say(errText(e)); }
    draw();
  }
  function ask(msg, def) { return window.prompt(msg, def || ''); }

  /* ---------- Erstellen-Knopf «schwebt» beim Reiterwechsel (seit 2.109.0) ----------
     In der Team-Ablage heisst die Erstellen-Funktion «+ Neu» (rechts in der Ablage); in den übrigen Reitern stehen oben «+ Neue Terminsuche» und
     «+ Neue Umfrage» (survey.js blendet sie ein/aus). Beim Wechsel fliegt ein Stellvertreter in einem Bogen von der alten zur neuen Lage und teilt sich
     in die zwei Knöpfe bzw. vereint sich wieder (common.js, TSU_TABS.fly) – man sieht, wohin die Funktion wandert.
     Nur direkt nach einem Klick auf einen Reiter der Segment-Leiste (auch Pfeiltasten), nie beim Neuzeichnen im Hintergrund. Ohne TSU_TABS.fly, ohne die
     oberen Knöpfe (z. B. Terminsuche-Seite) oder bei reduzierter Bewegung bleibt es beim bisherigen Ein-/Ausblenden. Reine Darstellung. */
  var flyClick = 0;
  function flyVis(n) { return !!(n && n.offsetParent !== null && n.getBoundingClientRect().width > 0); }
  function flyInfo(n) { var cs = window.getComputedStyle(n); return { rect: n.getBoundingClientRect(), text: (n.textContent || '').trim(), fs: cs.fontSize, rad: parseFloat(cs.borderTopLeftRadius) || 15 }; }
  function flyBefore(root) {
    try {
      if (!window.TSU_TABS || !window.TSU_TABS.fly || Date.now() - flyClick > 400) return null;
      var dn = document.querySelector('.dash-new'); if (!dn) return null;
      var neu = root.querySelector('.org-newbtn'), tops = Array.prototype.slice.call(dn.querySelectorAll('.btn'));
      return { dn: dn, work: root.getAttribute('data-orgwork') === '1', neu: flyVis(neu) ? flyInfo(neu) : null, tops: !dn.hidden && tops.length && tops.every(flyVis) ? tops.map(flyInfo) : null };
    } catch (e) { return null; }
  }
  function flyAfter(root, pre) {
    if (!pre) return;
    flyClick = 0;
    var T = window.TSU_TABS, dn = pre.dn, now = root.getAttribute('data-orgwork') === '1', tops = Array.prototype.slice.call(dn.querySelectorAll('.btn'));
    if (pre.work && !now && pre.neu && tops.length) {
      // Ablage -> anderer Reiter: «+ Neu» steigt auf und teilt sich in die zwei oberen Knöpfe (deren Ziel-Lage kennt reveal bereits)
      var rects = dn._rv && dn._rvRects && dn._rvRects.length === tops.length ? dn._rvRects : (!dn.hidden ? tops.map(function (x) { return x.getBoundingClientRect(); }) : null);
      if (!rects) return;
      var list = tops.map(function (x, i) { var d = flyInfo(x); return { from: pre.neu.rect, to: rects[i], a: pre.neu.text, b: d.text, fs: pre.neu.fs, ts: d.fs, fr: pre.neu.rad, tr: d.rad }; });
      if (T.fly(list)) tops.forEach(function (x) { T.flyHide(x, T.FLY_MS); });
    } else if (!pre.work && now && pre.tops) {
      // anderer Reiter -> Ablage: die zwei oberen Knöpfe schweben herunter und vereinen sich zu «+ Neu»
      var neu = root.querySelector('.org-newbtn'); if (!flyVis(neu)) return;
      var d2 = flyInfo(neu), sh = dn._rv ? (dn._rvShift || 0) : 0; // der Inhalt wandert noch um die Höhe der oberen Knopfzeile nach oben
      var to = { left: d2.rect.left, top: d2.rect.top - sh, width: d2.rect.width, height: d2.rect.height };
      var list2 = pre.tops.map(function (s) { return { from: s.rect, to: to, a: s.text, b: d2.text, fs: s.fs, ts: d2.fs, fr: s.rad, tr: d2.rad }; });
      if (T.fly(list2)) { T.flyHide(neu, T.FLY_MS); tops.forEach(function (x) { T.flyHide(x, T.FLY_MS, false); }); }
    }
  }
  function draw() {
    var root = ctl.root; if (!root) return;
    var flyPre = flyBefore(root); // seit 2.109.0: Lagen der Erstellen-Knöpfe vor dem Neuaufbau merken
    root.textContent = '';
    /* Seit 2.89.4: In der Team-Ablage blendet survey.js die globalen Buttons «+ Neue Terminsuche/Umfrage» aus (ein Hauptknopf pro Ansicht). */
    root.setAttribute('data-orgwork', S.loaded && S.org && S.tab === 'work' && S.order.length ? '1' : '');
    try { document.dispatchEvent(new Event('tsu-org-view')); } catch (e) { /* ignorieren */ }
    var box = el('section', { class: 'org-box panel' });
    box.appendChild(el('h3', { class: 'org-h', text: tr('title') }));
    if (!S.loaded) { box.appendChild(el('p', { class: 'hint', text: tr('loading') })); root.appendChild(box); return; }
    var inv = S.invite;
    var pk = pickerEl(function () { S.tab = 'work'; S.folder = '*'; return refresh().then(function () { draw(); if (H && H.orgChanged) H.orgChanged(); }); });
    if (pk) box.appendChild(pk);
    if (inv && S.org) { // Seit 2.68.0: Einladung in eine weitere Organisation
      if ((S.orgs || []).some(function (o) { return o.id === inv.org; })) { clearInvite(); S.invite = null; box.appendChild(el('p', { class: 'hint', text: tr('invAlready') })); }
      else box.appendChild(el('div', { class: 'warn org-inv' }, [el('span', { text: tr('invBanner') + ' ' + tr('invMore') }), btn(tr('invBtn'), function () { run(function () { return joinOrg(inv); }, tr('joined')); }, 'btn-accent')]));
    }
    pendingEls().forEach(function (x) { box.appendChild(x); }); // seit 2.105.0: eigene offene Beitrittsanfragen
    if (!S.org) {
      if (inv) {
        box.appendChild(el('div', { class: 'warn org-inv' }, [el('span', { text: tr('invBanner') }), btn(tr('invBtn'), function () { run(function () { return joinOrg(inv); }, tr('joined')); }, 'btn-accent')]));
      }
      /* Seit 2.105.0: Mit Beitrittscode beitreten. Ohne offene Anfrage direkt sichtbar, sonst auf Klick (weitere Organisation). */
      if (!inv) {
        if (!(S.requests || []).length || S.joinOpen || readJoin()) box.appendChild(joinCard());
        else box.appendChild(el('div', { class: 'row org-jmore' }, [btn(tr('jJoinBtn'), function () { S.joinOpen = true; draw(); })]));
      }
      var d = el('details', { class: 'org-setup' }, [el('summary', { text: tr('setupH') })]);
      if (S.setupOpen) d.open = true; d.addEventListener('toggle', function () { S.setupOpen = d.open; });
      d.appendChild(el('p', { class: 'hint', text: tr('intro') }));
      var inp = el('input', { type: 'text', id: 'orgLic', maxlength: '40', autocomplete: 'off', spellcheck: 'false', value: S.licDraft || (S.prefs && S.prefs.lic) || '' });
      inp.addEventListener('input', function () { S.licDraft = inp.value; });
      d.appendChild(el('div', { class: 'field' }, [el('label', { for: 'orgLic', text: tr('licL') }), inp]));
      // Seit 2.128.0: Verwaltungscode (vorbelegt aus dem Konto-Tresor, falls dort gespeichert)
      var adm = el('input', { type: 'text', id: 'orgAdm', maxlength: '40', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters', placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX', 'aria-describedby': 'orgAdmHint orgAdmErr', value: S.admDraft || (S.prefs && S.prefs.adm) || '' });
      if (S.admErr) adm.setAttribute('aria-invalid', 'true');
      // 2.128.1 (ui-ux-pro-max): Code-Fehler direkt unter dem Feld (zusätzlich zur Kurzmeldung), beim Tippen zurücksetzen
      var admErr = el('p', { class: 'hint org-adm-err', id: 'orgAdmErr', role: 'alert', text: S.admErr || '' }); admErr.hidden = !S.admErr;
      var setAdmErr = function (m) { S.admErr = m || ''; admErr.textContent = S.admErr; admErr.hidden = !S.admErr; if (S.admErr) adm.setAttribute('aria-invalid', 'true'); else adm.removeAttribute('aria-invalid'); };
      adm.addEventListener('input', function () { S.admDraft = adm.value; S.admTyped = true; if (S.admErr) setAdmErr(''); });
      // S.prefs stammt vom letzten Laden, die Ansicht wird beim Reiterwechsel nicht neu gezeichnet; der Code kann inzwischen im Konto geändert worden sein
      // → beim Zeichnen, Aufklappen und Fokus den aktuellen Stand nachlesen, solange nichts eingetippt wurde
      var freshAdm = function () { if (!S.admTyped && H && H.getPrefs) H.getPrefs().then(function (p) { if (!S.admTyped && p && typeof p.adm === 'string') { adm.value = p.adm; S.admDraft = p.adm; } }).catch(function () { /* nur Komfort */ }); };
      freshAdm(); adm.addEventListener('focus', freshAdm); d.addEventListener('toggle', function () { if (d.open) freshAdm(); });
      d.appendChild(el('div', { class: 'field' }, [el('label', { for: 'orgAdm', text: tr('admL') }), adm, admErr, el('p', { class: 'hint', id: 'orgAdmHint', text: tr('admHint') })]));
      d.appendChild(el('p', { class: 'hint', text: tr('setupHint') }));
      d.appendChild(btn(tr('setupBtn'), function () {
        var k = inp.value.trim(), a = adm.value.trim(); if (!k) return;
        if (!a) { setAdmErr(tr('errAdmReq')); adm.focus(); return; }
        setAdmErr('');
        run(async function () {
          try { await setupOrg(k, a); S.admErr = ''; }
          catch (e) { if (e && /^admin_/.test(e.code || '')) S.admErr = errText(e); throw e; }
        }, tr('setupDone'));
      }, 'btn-accent'));
      box.appendChild(d); root.appendChild(box); return;
    }
    var admin = S.org.role === 'admin';
    if (S.mfaMissing) { // Seit 2.54.0: Pflicht-2FA – bis zur Einrichtung nur dieser Hinweis
      var goto = (H.accountUrl ? H.accountUrl() : '') + '#mfa';
      box.appendChild(el('div', { class: 'warn' }, [el('span', { text: tr('mfaBanner') }), el('a', { class: 'btn btn-sm btn-accent', href: goto, text: tr('mfaGoto') })]));
      root.appendChild(box); return;
    }
    if (S.org.license && ['active', 'grace'].indexOf(S.org.license.state) < 0) box.appendChild(el('div', { class: 'warn', text: tr('licInactive') }));
    if (S.joinOpen || (readJoin() && !inv)) box.appendChild(joinCard()); // seit 2.105.0: weitere Organisation per Code
    /* Seit 2.101.0: Kopf mit Name der Organisation und Kennzahlen; Unterreiter als Segment-Leiste (4 statt 5 – «Vorlagen & Branding» ist auf Einstellungen und Teams verteilt). */
    var oname = selLabel() || tr('title');
    box.appendChild(el('div', { class: 'org-top' }, [el('strong', { class: 'org-top-name', text: oname }),
      el('span', { class: 'org-top-meta', text: admin ? tr('orgMeta', { t: S.order.length, m: S.members.length }) : tr('orgMetaT', { t: S.order.length }) })]));
    var nReq = admin ? (S.joinReqs || []).length : 0; // seit 2.105.0: offene Beitrittsanfragen
    if (nReq && S.tab !== 'members') box.appendChild(el('div', { class: 'org-jbanner', role: 'status' }, [el('span', { text: nReq === 1 ? tr('jBanner1') : tr('jBannerN', { n: nReq }) }), btn(tr('jShow'), function () { S.tab = 'members'; S.mfilt = 'req'; S.menu = ''; draw(); })]));
    var tabs = el('div', { class: 'org-tabs org-seg', role: 'tablist' });
    var tadmin = !admin && adminTeamIds().length > 0; // seit 2.63.0: Admin mindestens eines Teams
    if (S.tab === 'admin') S.tab = 'members'; // BACKWARD COMPATIBILITY (seit 2.89.1): früherer Sammel-Tab «Verwaltung» ist in Mitglieder/Teams/Einstellungen geteilt
    if (S.tab === 'brand') S.tab = 'osettings'; // BACKWARD COMPATIBILITY (seit 2.101.0): Reiter «Vorlagen & Branding» ist in Einstellungen (alle Teams) und Teams (je Team) aufgegangen
    if (S.tab === 'tadmin' && !tadmin) S.tab = 'work';
    if (['members', 'teams', 'osettings'].indexOf(S.tab) >= 0 && !admin) S.tab = 'work';
    /* Seit 2.102.0: Team-Admins sehen «Mein Team» bzw. «Meine Teams» statt «Team-Verwaltung». */
    [['work', 'tabWorkS']].concat(admin ? [['members', 'tabMembers'], ['teams', 'tabTeams'], ['osettings', 'tabOrgSet']] : tadmin ? [['tadmin', adminTeamIds().length > 1 ? 'tabMyTeams' : 'tabMyTeam']] : []).forEach(function (x) {
      var b = el('button', { type: 'button', class: 'org-tab' + (x[0] === 'osettings' ? ' org-tab-set' : ''), role: 'tab', 'aria-selected': String(S.tab === x[0]), tabindex: S.tab === x[0] ? '0' : '-1', title: tr(x[1]), onclick: function () { S.tab = x[0]; S.menu = ''; flyClick = Date.now(); draw(); } });
      if (x[0] === 'osettings') b.appendChild(el('span', { class: 'org-gear', 'aria-hidden': 'true' }));
      b.appendChild(el('span', { class: 'org-tab-t', text: tr(x[1]) }));
      if (x[0] === 'members' && nReq) b.appendChild(el('span', { class: 'org-tbadge' }, [el('span', { 'aria-hidden': 'true', text: String(nReq) }), el('span', { class: 'org-sr', text: ' (' + tr('jBadgeSr', { n: nReq }) + ')' })]));
      tabs.appendChild(b);
    });
    tabs.addEventListener('keydown', function (ev) { // Pfeiltasten wie bei Reitern üblich
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      var bs = Array.prototype.slice.call(tabs.querySelectorAll('.org-tab')), i = bs.indexOf(document.activeElement); if (i < 0) return;
      ev.preventDefault(); var n = bs[(i + (ev.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.click(); try { var f = ctl.root.querySelectorAll('.org-tab')[bs.indexOf(n)]; if (f) f.focus(); } catch (e) { /* ignorieren */ }
    });
    box.appendChild(tabs);
    box.appendChild(S.tab === 'members' && admin ? drawAdmin('members') : S.tab === 'teams' && admin ? drawAdmin('teams') : S.tab === 'osettings' && admin ? drawAdmin('settings') : S.tab === 'tadmin' && tadmin ? drawTeamAdmin() : drawWork());
    box.appendChild(el('p', { class: 'hint org-priv', text: tr('privacy') }));
    // Seit 2.68.0: Mitglieder können eine Organisation selbst verlassen (Admins löschen zuerst die Organisation). Seit 2.105.0 daneben: weitere Organisation per Code.
    box.appendChild(el('div', { class: 'org-leave row' }, [S.joinOpen ? null : btn(tr('jJoinBtn'), function () { S.joinOpen = true; draw(); try { ctl.root.querySelector('#orgJoinCode').focus(); } catch (e) { /* ignorieren */ } }, 'btn-ghost'), admin ? null : btn(tr('leaveBtn'), function () {
        if (!window.confirm(tr('leaveC'))) return;
        run(async function () { await call('org_leave'); setSel(''); S.sel = ''; if (H && H.orgChanged) H.orgChanged(); }, tr('left'));
      }, 'btn-ghost')]));
    root.appendChild(box);
    /* Seit 2.101.0: Segment-Leiste ohne gleitende Tab-Linie (TSU_TABS bleibt für die Dashboard-Reiter aktiv).
       Seit 2.107.0: Die Markierung der Segment-Leiste gleitet zum gewählten Reiter (common.js, TSU_TABS.seg). Ohne diese Funktion (älterer, noch
       geladener Stand von common.js) trägt der gewählte Reiter seine Farbe wie bisher selbst. */
    try { if (window.TSU_TABS && window.TSU_TABS.seg) window.TSU_TABS.seg(tabs, 'org'); } catch (e) { /* reine Darstellung */ }
    try { flyAfter(root, flyPre); } catch (e) { /* reine Darstellung */ }
  }

  /* ---------- Menü «⋯» (seit 2.101.0) ----------
     Ein Menü je Zeile (Umfrage, Mitglied, Team). Desktop: Aufklappmenü; schmale Bildschirme (≤ 600 px): Blatt von unten mit Hintergrund (nur CSS, gleiches Markup).
     Tastatur: Pfeile ↑/↓ im Menü, Escape schliesst und setzt den Fokus zurück auf «⋯». Keine Animation über transform (Firefox: Klickziele bewegen sich nicht). */
  function focusMenu() { try { var f = ctl.root.querySelector('.org-menu button[role="menuitem"]'); if (f) f.focus(); } catch (e) { /* ignorieren */ } }
  function refocusMore(key) { try { var b = ctl.root.querySelector('[data-mk="' + (window.CSS && CSS.escape ? CSS.escape(key) : key) + '"]'); if (b) b.focus(); } catch (e) { /* ignorieren */ } }
  function closeMenu(refocus) { var k = S.menu; if (!k) return; S.menu = ''; draw(); if (refocus) refocusMore(k); }
  function moreMenu(key, label, head, items, note) {
    var open = S.menu === key, wrap = el('span', { class: 'org-menu-wrap' });
    wrap.appendChild(el('button', { type: 'button', class: 'org-more', title: label, 'aria-label': label, 'aria-haspopup': 'menu', 'aria-expanded': String(open), 'data-mk': key, onclick: function (ev) {
      ev.stopPropagation(); S.menu = open ? '' : key; draw(); if (S.menu) focusMenu(); else refocusMore(key);
    } }, [el('span', { 'aria-hidden': 'true', text: '⋯' })]));
    if (open) {
      var list = items.filter(Boolean).map(function (it) { return el('button', { type: 'button', role: 'menuitem', class: it.danger ? 'danger' : null, text: it.t, onclick: function (ev) { ev.stopPropagation(); S.menu = ''; draw(); it.fn(); } }); });
      var m = el('div', { class: 'org-menu org-sheet', role: 'menu', 'aria-label': label }, [head ? el('strong', { class: 'org-sheet-h', 'aria-hidden': 'true', text: head }) : null].concat(list, [note ? el('p', { class: 'hint', text: note }) : null]));
      m.addEventListener('keydown', function (ev) {
        if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
        var bs = Array.prototype.slice.call(m.querySelectorAll('button[role="menuitem"]')), i = bs.indexOf(document.activeElement);
        ev.preventDefault(); var n = bs[(i + (ev.key === 'ArrowDown' ? 1 : bs.length - 1) + bs.length) % bs.length]; if (n) n.focus();
      });
      wrap.appendChild(el('span', { class: 'org-sheet-bg', 'aria-hidden': 'true', onclick: function (ev) { ev.stopPropagation(); closeMenu(true); } }));
      wrap.appendChild(m);
    }
    return wrap;
  }
  function menuCloseInit() {
    if (window.__orgMenuClose) return;
    window.__orgMenuClose = true;
    document.addEventListener('click', function (ev) { if (S.menu && !(ev.target && ev.target.closest && ev.target.closest('.org-menu-wrap'))) { S.menu = ''; draw(); } });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && S.menu) { ev.preventDefault(); closeMenu(true); } });
  }
  function copyText(text) {
    try { navigator.clipboard.writeText(text).then(function () { say(tr('copied')); }, function () { say(tr('errGeneric', { c: 'clipboard' })); }); } catch (e) { say(tr('errGeneric', { c: 'clipboard' })); }
  }

  /* Seit 2.103.0: Name als Schalter (Button mit aria-expanded); ein Klick öffnet die Bearbeitung darunter, ein weiterer schliesst sie. */
  function nameToggle(label, open, panelId, onToggle) {
    return el('button', { type: 'button', class: 'org-lname org-ltoggle', 'aria-expanded': String(!!open), 'aria-controls': panelId, title: tr('editOpen', { n: label }), onclick: function () { onToggle(); draw(); try { var b = ctl.root.querySelector('[aria-controls="' + panelId + '"]'); if (b) b.focus(); } catch (e) { /* ignorieren */ } } },
      [el('span', { class: 'org-ltoggle-t', text: label }), el('span', { class: 'org-caret', 'aria-hidden': 'true', text: '▾' })]);
  }
  /* Seit 2.104.0: Segment-Schalter für die Rolle in einem Team (0 = kein Zugriff, 1 = Mitglied, 2 = Team-Admin).
     Echte Radio-Knöpfe (Tastatur ←/→, Screenreader); Klickziel ist die sichtbare Beschriftung (label), kein unsichtbares Overlay-Feld.
     BROWSER-KOMPATIBILITAET: Auswahlzustand als Klasse statt :has() (ältere Firefox/Safari). Ohne Datenbank-Update 2.63.0 nur zwei Stufen. */
  var roleSeq = 0;
  /* Seit 2.104.2: Die Markierung gleitet wie die Tab-Linie (320 ms, gleiche Kurve) und reagiert sofort beim Klick (optimistisch);
     der Server bestätigt danach. Bei Fehler oder Abbruch der Rückfrage gleitet sie zurück. Läuft gerade eine Speicherung, wird der Klick ignoriert. */
  function roleSeg(label, cur, allowAdmin, onPick) {
    var opts = [[0, 'rNone', 'rNoneS'], [1, 'rMem', 'rMemS']].concat(allowAdmin ? [[2, 'rTA', 'rTAS']] : []);
    var gid = 'orgRole' + (++roleSeq), box = el('div', { class: 'org-role', role: 'radiogroup', 'aria-label': tr('roleFor', { n: label }), 'data-rg': label });
    var thumb = el('span', { class: 'org-role-thumb' + (cur === 2 ? ' adm' : ''), 'aria-hidden': 'true' });
    box.style.setProperty('--n', String(opts.length)); box.style.setProperty('--i', String(Math.max(0, cur)));
    box.appendChild(thumb);
    var labels = [], inputs = [], vis = cur;
    var move = function (i) {
      vis = i; box.style.setProperty('--i', String(i)); thumb.classList.toggle('adm', i === 2);
      labels.forEach(function (lb, k) { var on = opts[k][0] === i; lb.classList.toggle('on', on); lb.classList.toggle('adm', on && i === 2); inputs[k].checked = on; });
    };
    opts.forEach(function (o) {
      var on = cur === o[0], inp = el('input', { type: 'radio', name: gid, value: String(o[0]), checked: on });
      inp.addEventListener('change', function () {
        if (!inp.checked || o[0] === vis) return;
        if (ctl.busy) { move(vis); return; } // Speicherung läuft noch: Klick ignorieren
        var prev = vis; move(o[0]);
        onPick(o[0], cur, function () { move(prev); });
      });
      var lb = el('label', { class: 'org-role-o' + (on ? ' on' : '') + (on && o[0] === 2 ? ' adm' : '') }, [inp,
        el('span', { class: 'org-role-l', text: tr(o[1]) + (o[0] === 2 ? ' ★' : '') }), el('span', { class: 'org-role-s', 'aria-hidden': 'true', text: tr(o[2]) + (o[0] === 2 ? ' ★' : '') })]);
      labels.push(lb); inputs.push(inp); box.appendChild(lb);
    });
    return box;
  }
  /** Rolle eines aktiven Mitglieds in einem Team setzen (gleiche Serveraufrufe wie bisher: org_team_set über addToTeam/removeFromTeam, org_team_role). */
  function setRole(teamId, m, to, from, focusKey, revert) {
    if (to === 0 && !window.confirm(tr('taRemoveC', { n: memberLabel(m), t: teamName(teamId) }))) { if (revert) revert(); else draw(); return; }
    run(async function () {
      if (from === 0) await addToTeam(teamId, m);
      if (to === 0) { await removeFromTeam(teamId, m); return; }
      if (to === 2 || from === 2) await call('org_team_role', { team: teamId, member: m.id, admin: to === 2 });
    }).then(function () { try { var g = ctl.root.querySelector('[data-rg="' + (window.CSS && CSS.escape ? CSS.escape(focusKey) : focusKey) + '"] input:checked'); if (g) g.focus(); } catch (e) { /* ignorieren */ } });
  }
  function roleOf(m, teamId) { return (m.teams || []).indexOf(teamId) < 0 ? 0 : ((m.teamAdmin || []).indexOf(teamId) >= 0 ? 2 : 1); }
  function nameEdit(id, label, value, onSave) {
    var inp = el('input', { type: 'text', id: id, maxlength: '60', autocomplete: 'off', value: value || '' });
    var save = function () { var v = inp.value.trim(); if (!v || v === value) return; onSave(v); };
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); save(); } });
    return el('div', { class: 'field org-ledit-name' }, [el('label', { for: id, text: label }), el('div', { class: 'row' }, [inp, btn(tr('fSave'), save)])]);
  }

  function drawWork() {
    menuCloseInit();
    var w = el('div', { class: 'org-work' });
    if (!S.order.length) { w.appendChild(el('p', { class: 'hint', text: tr(S.org.role === 'admin' ? 'noTeamsAdmin' : 'noTeams') })); return w; }
    var team = S.teams[S.sel];
    /* Seit 2.101.0: Team-Wahl als Auswahlfeld (ersetzt die aufklappbare Teamliste aus 2.89.3): der Ordnerbaum bleibt an seinem Platz, andere Teams rutschen nicht nach unten.
       Die persönliche Reihenfolge (prefs.tord) gilt weiter – sie bestimmt die Reihenfolge im Auswahlfeld und lässt sich über «⋯» neben dem Feld ändern. */
    var teamPick = function () {
      var box = el('div', { class: 'org-teampick' }), last = S.order.length - 1;
      box.appendChild(el('label', { class: 'org-side-l', for: 'orgTeamSel', text: tr('teamL') }));
      if (last < 1) { box.appendChild(el('div', { class: 'org-team1', id: 'orgTeamSel' }, [el('strong', { text: teamName(S.order[0]) }), el('span', { class: 'org-cnt', text: String(S.teams[S.order[0]] && S.teams[S.order[0]].vault ? S.teams[S.order[0]].vault.items.length : '') })])); return box; }
      var sel = el('select', { id: 'orgTeamSel' });
      S.order.forEach(function (id) { var t = S.teams[id]; var o = el('option', { value: id, text: teamName(id) + (t && t.vault ? ' (' + t.vault.items.length + ')' : '') }); if (id === S.sel) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { S.sel = sel.value; S.folder = '*'; S.menu = ''; S.fpanel = ''; S.ftree = false; S.moveId = ''; S.addOpen = false; draw(); try { var n = ctl.root.querySelector('#orgTeamSel'); if (n) n.focus(); } catch (e) { /* ignorieren */ } });
      var i = S.order.indexOf(S.sel), id = S.sel, nm = teamName(id);
      var items = [i > 0 ? { t: tr('tmUp'), fn: function () { moveTeam(id, -1); } } : null, i < last ? { t: tr('tmDown'), fn: function () { moveTeam(id, 1); } } : null, i > 1 ? { t: tr('tmTop'), fn: function () { moveTeam(id, 'top'); } } : null];
      box.appendChild(el('div', { class: 'org-teampick-row' }, [sel, i >= 0 ? moreMenu('t:' + id, tr('tmMenu', { n: nm }), nm, items, tr('tmHint')) : null]));
      return box;
    };
    if (!team || !team.vault) { w.appendChild(teamPick()); w.appendChild(el('p', { class: 'warn', text: tr(team && team.error ? team.error : 'errTeamKey') })); return w; }
    var v = team.vault;
    if (S.folder !== '*' && S.folder !== '-' && !fById(v, S.folder)) S.folder = '*'; // Ordner wurde inzwischen gelöscht
    var mayDelete = canAdminTeam(team.id), cur = fById(v, S.folder);
    /* Seit 2.89.14/2.89.15: Ordner/Unterordner werden direkt in der Ordnerablage (Baum) benannt: eine Ordnerzeile mit Textfeld erscheint dort, wo der Ordner entsteht (Unterordner zuerst), statt über das Browser-Dialogfenster. */
    var addFolder = function (parentId) {
      if (v.folders.length >= MAX_FOLDERS) { say(tr('fMax', { n: MAX_FOLDERS })); return; }
      if (parentId && fDepth(v, parentId) >= MAX_DEPTH) { say(tr('fDepth', { n: MAX_DEPTH })); return; }
      S.add = { parent: parentId || '' }; S.ren = ''; S.draft = ''; S.menu = ''; S.ftree = true;
      if (parentId) S.open[parentId] = true; // übergeordneten Ordner aufklappen: die Eingabezeile erscheint im Baum genau dort, wo der Ordner entsteht
      draw();
    };
    var createFolderNamed = function (parentId, name) {
      var n = (name || '').trim().slice(0, 60); if (!n) return;
      var id = rid(6);
      S.add = null; S.draft = '';
      if (parentId) S.open[parentId] = true;
      run(function () { return saveTeamVault(team, function (x) { var o = { id: id, name: n }; if (parentId && fById(x, parentId)) o.parent = parentId; x.folders.push(o); return x; }); }).then(function () { draw(); });
    };
    var renameFolder = function (f) { S.ren = f.id; S.add = null; S.draft = f.name; S.menu = ''; S.ftree = true; draw(); };
    var renameFolderNamed = function (f, name) {
      var n = (name || '').trim().slice(0, 60); S.ren = ''; S.draft = ''; if (!n) { draw(); return; }
      run(function () { return saveTeamVault(team, function (x) { x.folders.forEach(function (g) { if (g.id === f.id) g.name = n; }); return x; }); });
    };
    var deleteFolderUi = function (f) {
      var hasSub = fKids(v, f.id).length > 0 || !!f.parent;
      if (!window.confirm(hasSub ? tr('fDeleteS', { n: f.name }) : tr('fDeleteC', { n: f.name }))) return;
      if (S.folder === f.id || fSubtree(v, f.id).indexOf(S.folder) >= 0) S.folder = f.parent || '*';
      run(function () { return deleteFolder(team, f.id); });
    };
    var pickFolder = function (id) { S.folder = id; S.ftree = false; S.moveId = ''; draw(); }; // seit 2.101.0: auf schmalen Bildschirmen klappt der Baum nach der Wahl zu
    /* Seit 2.65.2: Ordner als Baum in einer Seitenleiste (wie in Outlook): aufklappbar, Menü «⋯» je Ordner */
    if (cur) { var anc = cur.parent ? fById(v, cur.parent) : null, g0 = 0; while (anc && g0++ < 20) { S.open[anc.id] = true; anc = anc.parent ? fById(v, anc.parent) : null; } }
    var layout = el('div', { class: 'org-ablage' }), side = el('div', { class: 'org-side' + (S.ftree ? ' ftree-open' : '') }), tnav = el('nav', { class: 'org-tree', id: 'orgTree', 'aria-label': tr('folders') }), main = el('div', { class: 'org-main' });
    tnav.appendChild(el('div', { class: 'org-tree-head' }, [el('strong', { text: tr('folders') }), el('button', { type: 'button', class: 'org-tree-new', onclick: function () { addFolder(''); }, title: tr('fNew'), 'aria-label': tr('fNew') }, [el('span', { 'aria-hidden': 'true', text: '+' }), ' ' + tr('fNewShort')])]));
    if (S.add && S.add.parent && !fById(v, S.add.parent)) S.add = null;
    if (S.ren && !fById(v, S.ren)) S.ren = '';
    var tree = el('ul', { class: 'org-tree-list', role: 'tree' });
    var simple = function (id, label) {
      var on = S.folder === id;
      return el('li', { class: 'org-node', role: 'none' }, [el('div', { class: 'org-trow' + (on ? ' on' : '') }, [el('span', { class: 'org-tog-sp' }), el('button', { type: 'button', class: 'org-name', role: 'treeitem', 'aria-selected': String(on), onclick: function () { pickFolder(id); } }, [el('span', { class: 'org-name-t', text: label }), el('span', { class: 'org-cnt', text: String(fCount(v, id)) })])])]);
    };
    tree.appendChild(simple('*', tr('fAll'))); tree.appendChild(simple('-', tr('fNone')));
    var nameForm = function (ph, okLabel, onOk) {
      var inp = el('input', { type: 'text', maxlength: '60', autocomplete: 'off', placeholder: ph, 'aria-label': ph, value: S.draft || '' });
      inp.addEventListener('input', function () { S.draft = inp.value; }); // Entwurf bleibt bei einer Aktualisierung der Ansicht erhalten
      var cancel = function () { S.add = null; S.ren = ''; S.draft = ''; draw(); };
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); cancel(); } });
      var form = el('form', { class: 'org-treeform', novalidate: 'novalidate' }, [inp,
        el('button', { type: 'submit', class: 'org-tf-ok', title: okLabel, 'aria-label': okLabel, text: '✓' }),
        el('button', { type: 'button', class: 'org-tf-no', title: tr('fCancel'), 'aria-label': tr('fCancel'), onclick: cancel, text: '✕' })]);
      form.addEventListener('submit', function (ev) { ev.preventDefault(); onOk(inp.value); });
      setTimeout(function () { try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) { /* ignorieren */ } }, 0);
      return form;
    };
    var editRow = function (level, form) { return el('li', { class: 'org-node', role: 'none' }, [el('div', { class: 'org-trow org-edit lv' + level }, [el('span', { class: 'org-tog-sp' }), form])]); };
    var node = function (f, level) {
      var kids = fKids(v, f.id), adding = !!S.add && S.add.parent === f.id, open = (!!S.open[f.id] && kids.length > 0) || adding, on = S.folder === f.id, canSub = fDepth(v, f.id) < MAX_DEPTH;
      var li = el('li', { class: 'org-node', role: 'none' });
      var row = el('div', { class: 'org-trow lv' + level + (on ? ' on' : '') });
      if (S.ren === f.id) { var rli = el('li', { class: 'org-node', role: 'none' }, [el('div', { class: 'org-trow org-edit lv' + level }, [el('span', { class: 'org-tog-sp' }), nameForm(tr('fName'), tr('fSave'), function (nm) { renameFolderNamed(f, nm); })])]); if (open) { var rul = el('ul', { role: 'group', class: 'org-tree-list' }); kids.forEach(function (k) { rul.appendChild(node(k, level + 1)); }); rli.appendChild(rul); } return rli; }
      row.appendChild(kids.length ? el('button', { type: 'button', class: 'org-tog' + (open ? ' open' : ''), 'aria-label': tr(open ? 'fCollapse' : 'fExpand', { n: f.name }), 'aria-expanded': String(open), onclick: function () { S.open[f.id] = !open; draw(); } }, [el('span', { 'aria-hidden': 'true', text: '▸' })]) : el('span', { class: 'org-tog-sp' }));
      row.appendChild(el('button', { type: 'button', class: 'org-name', role: 'treeitem', 'aria-level': String(level), 'aria-selected': String(on), 'aria-expanded': kids.length ? String(open) : null, onclick: function () { if (kids.length) S.open[f.id] = true; pickFolder(f.id); } }, [el('span', { class: 'org-name-t', text: f.name }), el('span', { class: 'org-cnt', text: String(fCount(v, f.id)) })]));
      /* Seit 2.89.4: Unterordner nur noch über das Menü «⋯» (kein «+» je Zeile); «+ Ordner» für die oberste Stufe bleibt. */
      row.appendChild(moreMenu(f.id, tr('fMenu', { n: f.name }), f.name, [
        canSub ? { t: tr('fSub'), fn: function () { addFolder(f.id); } } : null,
        { t: tr('fRename'), fn: function () { renameFolder(f); } },
        mayDelete ? { t: tr('fBrandMenu'), fn: function () { S.folder = f.id; S.fpanel = f.id; S.ftree = false; draw(); } } : null, // seit 2.66.0
        mayDelete ? { t: tr('fDelete'), danger: true, fn: function () { deleteFolderUi(f); } } : null
      ], mayDelete ? '' : tr('fAdminOnly')));
      li.appendChild(row);
      if (open) { var ul = el('ul', { role: 'group', class: 'org-tree-list' }); if (adding) ul.appendChild(editRow(level + 1, nameForm(tr('fSubName'), tr('fCreate'), function (nm) { createFolderNamed(f.id, nm); }))); kids.forEach(function (k) { ul.appendChild(node(k, level + 1)); }); li.appendChild(ul); }
      return li;
    };
    if (S.add && S.add.parent === '') tree.appendChild(editRow(1, nameForm(tr('fName'), tr('fCreate'), function (nm) { createFolderNamed('', nm); }))); // neuer oberster Ordner: zuerst
    fKids(v, '').forEach(function (f) { tree.appendChild(node(f, 1)); });
    tnav.appendChild(tree);
    if (!v.folders.length) tnav.appendChild(el('p', { class: 'hint org-tree-empty', text: tr('fEmptyHint') }));
    /* Seit 2.101.0: Auf schmalen Bildschirmen (≤ 760 px) ist der Baum hinter dem Feld «Ordner» eingeklappt; so steht die Liste der Umfragen direkt unter der Team-Wahl. */
    var curLabel = S.folder === '*' ? tr('fAll') : S.folder === '-' ? tr('fNone') : fPath(v, S.folder);
    side.appendChild(teamPick());
    side.appendChild(el('div', { class: 'org-fpick' }, [el('span', { class: 'org-side-l', 'aria-hidden': 'true', text: tr('folders') }),
      el('button', { type: 'button', class: 'org-ftoggle', 'aria-expanded': String(!!S.ftree), 'aria-controls': 'orgTree', 'aria-label': tr('folderPick') + ': ' + curLabel, onclick: function () { S.ftree = !S.ftree; draw(); } }, [el('span', { class: 'org-ftoggle-t', text: curLabel }), el('span', { 'aria-hidden': 'true', class: 'org-caret', text: '▾' })])]));
    side.appendChild(tnav);
    layout.appendChild(side); layout.appendChild(main); w.appendChild(layout);
    var startNew = function (kind) { try { sessionStorage.setItem(NEW_KEY, JSON.stringify({ t: team.id, f: cur ? cur.id : '', k: kind, at: Date.now() })); } catch (e) { /* ohne sessionStorage keine Vorbelegung */ } H.startCreate(kind); };
    /* Seit 2.89.5: Pfad mit Teamname als Start und «+ Neu ▾» / «Vorlage, Logo und Farbe» auf jeder Ebene. Seit 2.101.0 enthält «+ Neu ▾» auch «Bestehende per Admin-Link hinzufügen» (ersetzt das Formular am Seitenende). */
    {
      var atRoot = S.folder === '*', crumbs = el('nav', { class: 'org-crumbs', 'aria-label': tr('crumbs') }, [atRoot ? el('strong', { class: 'org-crumb-cur', 'aria-current': 'page', text: teamName(team.id) }) : el('button', { type: 'button', class: 'org-crumb', text: teamName(team.id), onclick: function () { pickFolder('*'); } })]);
      if (S.folder === '-') { crumbs.appendChild(el('span', { class: 'org-crumb-sep', 'aria-hidden': 'true', text: '›' })); crumbs.appendChild(el('strong', { class: 'org-crumb-cur', 'aria-current': 'page', text: tr('fNone') })); }
      var chain = [], c = cur; while (c && chain.length < 20) { chain.unshift(c); c = c.parent ? fById(v, c.parent) : null; }
      chain.forEach(function (f, ix) {
        crumbs.appendChild(el('span', { class: 'org-crumb-sep', 'aria-hidden': 'true', text: '›' }));
        crumbs.appendChild(ix === chain.length - 1 ? el('strong', { class: 'org-crumb-cur', 'aria-current': 'page', text: f.name }) : el('button', { type: 'button', class: 'org-crumb', text: f.name, onclick: function () { pickFolder(f.id); } }));
      });
      var tools = [], pkey = cur ? cur.id : '*';
      if (mayDelete) tools.push(el('button', { type: 'button', class: 'btn btn-sm btn-ghost org-brandbtn', 'aria-expanded': String(S.fpanel === pkey), text: tr('fBrandMenu'), onclick: function () { S.fpanel = S.fpanel === pkey ? '' : pkey; draw(); } }));
      var canCreate = !!(H.startCreate && team.tk), canAdd = !!H.entryFromLink;
      if (canCreate || canAdd) {
        var nOpen = S.menu === 'new', nWrap = el('span', { class: 'org-menu-wrap' });
        nWrap.appendChild(el('button', { type: 'button', class: 'btn btn-sm btn-accent org-newbtn', 'aria-haspopup': 'menu', 'aria-expanded': String(nOpen), 'data-mk': 'new', onclick: function (ev) {
          ev.stopPropagation(); S.menu = nOpen ? '' : 'new'; draw(); if (S.menu) focusMenu();
        } }, ['+ ' + tr('newBtn') + ' ', el('span', { 'aria-hidden': 'true', text: '▾' })]));
        if (nOpen) {
          nWrap.appendChild(el('span', { class: 'org-sheet-bg', 'aria-hidden': 'true', onclick: function (ev) { ev.stopPropagation(); closeMenu(true); } }));
          var nm2 = el('div', { class: 'org-menu org-menu-r org-sheet', role: 'menu', 'aria-label': tr('newBtn') }, [
            canCreate ? el('button', { type: 'button', role: 'menuitem', text: tr('createTermin'), onclick: function () { S.menu = ''; startNew('termin'); } }) : null,
            canCreate ? el('button', { type: 'button', role: 'menuitem', text: tr('createSurvey'), onclick: function () { S.menu = ''; startNew('survey'); } }) : null,
            canAdd ? el('button', { type: 'button', role: 'menuitem', text: tr('addExisting'), onclick: function () { S.menu = ''; S.addOpen = true; draw(); try { var f = ctl.root.querySelector('.org-addlink input'); if (f) f.focus(); } catch (e) { /* ignorieren */ } } }) : null,
            canCreate ? el('p', { class: 'hint', text: tr(cur ? 'createHint' : 'createHintT') }) : null]);
          nm2.addEventListener('keydown', function (ev) {
            if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
            var bs = Array.prototype.slice.call(nm2.querySelectorAll('button[role="menuitem"]')), i = bs.indexOf(document.activeElement);
            ev.preventDefault(); var n = bs[(i + (ev.key === 'ArrowDown' ? 1 : bs.length - 1) + bs.length) % bs.length]; if (n) n.focus();
          });
          nWrap.appendChild(nm2);
        }
        tools.push(nWrap);
      }
      main.appendChild(el('div', { class: 'org-bar' }, [crumbs, tools.length ? el('div', { class: 'org-folder-tools' }, tools) : null]));
      if (S.fpanel === pkey && mayDelete) main.appendChild(cur ? folderPanel(team, cur) : teamPanel(team));
    }
    if (S.addOpen && H.entryFromLink) {
      var li = el('input', { type: 'url', id: 'orgAddLink', maxlength: '400', placeholder: tr('addLinkPh'), autocomplete: 'off', spellcheck: 'false' });
      var doAdd = function () {
        var link = li.value.trim(); if (!link) return;
        run(async function () { var entry = await H.entryFromLink(link); if (!entry) throw Object.assign(new Error('link'), { code: 'errLinkFormat' }); await addEntry(team.id, S.folder !== '*' && S.folder !== '-' ? S.folder : '', entry); S.addOpen = false; }, null);
      };
      li.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); doAdd(); } else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); S.addOpen = false; draw(); } });
      main.appendChild(el('div', { class: 'org-addlink' }, [el('label', { class: 'org-addlink-h', for: 'orgAddLink', text: tr('addLinkH') }), el('div', { class: 'row' }, [li, btn(tr('addLinkBtn'), doAdd, 'btn-accent'), btn(tr('fCancel'), function () { S.addOpen = false; draw(); })])]));
    }
    var list = v.items.filter(function (i) { return S.folder === '*' || i.folder === (S.folder === '-' ? '' : S.folder); }).sort(function (a, b) { return b.created - a.created; });
    var now = Date.now() / 1000, lst = el('div', { class: 'org-items', role: 'list' });
    if (!list.length) lst.appendChild(el('p', { class: 'hint org-empty', text: tr('emptyItems') }));
    /* Seit 2.101.0: eine Zeile je Umfrage (Titel = Link zum Öffnen, Art, Ordner, Ablaufdatum) und Menü «⋯» für Verschieben, Admin-Link kopieren und Entfernen.
       BACKWARD COMPATIBILITY: gleiche Einträge, gleiche Aktionen (saveTeamVault), keine neuen Tresorfelder. */
    list.forEach(function (e) {
      var termin = e.kind === 'termin', exp = e.exp && e.exp < now, title = e.title || '–';
      var url = exp ? '' : H.adminUrl(e).replace(location.origin, '');
      var bits = [];
      if (S.folder === '*' || (cur && fKids(v, cur.id).length)) bits.push(e.folder ? fPath(v, e.folder) : tr('fNone'));
      bits.push(exp ? tr('expired') : (e.exp ? tr('until', { d: fmtD(e.exp) }) : (e.created ? tr('addedOn', { d: fmtD(e.created / 1000) }) : '')));
      var meta = el('span', { class: 'org-imeta' }, [el('span', { class: 'pill', text: tr(termin ? 'kindTermin' : 'kindSurvey') }), el('span', { class: 'org-imeta-t', text: bits.filter(Boolean).join(' · ') })]);
      var info = url ? el('a', { class: 'org-ilink', href: url }, [el('span', { class: 'org-ititle', text: title }), meta]) : el('div', { class: 'org-ilink' }, [el('span', { class: 'org-ititle', text: title }), meta]);
      var row = el('div', { class: 'org-irow' + (exp ? ' expired' : ''), role: 'listitem' }, [info,
        url ? el('a', { class: 'btn btn-sm btn-ghost org-iopen', href: url, text: tr('openBtn') }) : el('span', { class: 'org-iopen-sp' }),
        moreMenu('i:' + e.id, tr('itemMenu', { n: title }), title, [
          { t: tr('moveTo'), fn: function () { S.moveId = e.id; draw(); try { var s = ctl.root.querySelector('.org-imove select'); if (s) s.focus(); } catch (x) { /* ignorieren */ } } },
          url ? { t: tr('copyAdmin'), fn: function () { copyText(H.adminUrl(e)); } } : null,
          { t: tr('removeItem'), danger: true, fn: function () { if (!window.confirm(tr('removeC'))) return; run(function () { return saveTeamVault(team, function (x) { x.items = x.items.filter(function (i) { return i.id !== e.id; }); return x; }); }); } }
        ])]);
      if (S.moveId === e.id) {
        var sel = el('select', { id: 'orgMove', 'aria-label': tr('moveTo') }, [el('option', { value: '', text: tr('fNone') })].concat(fOptions(v).map(function (f) { return el('option', { value: f.id, text: f.label }); })));
        sel.value = e.folder || '';
        sel.addEventListener('change', function () { var nf = sel.value; S.moveId = ''; run(function () { return saveTeamVault(team, function (x) { x.items.forEach(function (i) { if (i.id === e.id) i.folder = nf; }); return x; }); }); });
        sel.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); S.moveId = ''; draw(); } });
        row.appendChild(el('div', { class: 'org-imove' }, [el('label', { for: 'orgMove', text: tr('moveTo') }), sel, btn(tr('fCancel'), function () { S.moveId = ''; draw(); })]));
      }
      lst.appendChild(row);
    });
    main.appendChild(lst);
    return w;
  }

  /* ---------- Vorlagen & Branding: Oberfläche (seit 2.66.0) ---------- */
  function brandRows(own, eff, setter, ownLayer) {
    var box = el('div', { class: 'org-brand' });
    var ci = el('input', { type: 'color', value: (eff && eff.color) || '#5b43e8', 'aria-label': tr('bColor') });
    ci.addEventListener('change', function () { setter({ color: ci.value.toLowerCase() }); });
    var cs = own && own.color ? tr('bOwn') : srcText(eff && eff.color ? eff.cs : '', eff && eff.cn);
    box.appendChild(el('div', { class: 'org-brand-row' }, [el('span', { class: 'org-brand-l', text: tr('bColor') }), ci, el('span', { class: 'pill', text: cs }), own && own.color ? btn(tr('bColorReset'), function () { setter({ color: '' }); }) : null]));
    /* Seit 2.101.0: Dateiauswahl als Schaltfläche (Label um ein visuell verstecktes, weiterhin fokussierbares Dateifeld) statt des nativen «Datei auswählen». BROWSER-KOMPATIBILITAET: Label-Klick öffnet die Auswahl in Chromium, Firefox und Safari ohne showPicker(). */
    var fi = el('input', { type: 'file', class: 'org-sr', accept: 'image/png,image/jpeg,image/webp' });
    fi.addEventListener('change', function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      loadLogo(f).then(function (u) { setter({ logo: u }); }).catch(function () { say(tr('bLogoErr')); });
    });
    var ls = own && own.logo ? tr('bOwn') : srcText(eff && eff.logo ? eff.ls : '', eff && eff.ln);
    var lg = el('div', { class: 'org-brand-row' }, [el('span', { class: 'org-brand-l', text: tr('bLogo') })]);
    if (eff && eff.logo) lg.appendChild(el('img', { class: 'org-brand-logo', src: eff.logo, alt: '' }));
    lg.appendChild(el('label', { class: 'btn btn-sm btn-ghost org-filebtn' }, [fi, tr('bLogoPick')])); lg.appendChild(el('span', { class: 'pill', text: ls }));
    if (own && own.logo) lg.appendChild(btn(tr('bLogoRemove'), function () { setter({ logo: '' }); }));
    box.appendChild(lg);
    /* Seit 2.66.5: Standard-Logogrösse (Slider, 24–69 px); Herkunft wie bei Logo und Farbe */
    var cur = (own && own.size) || (eff && eff.size) || 40;
    var sl = el('input', { type: 'range', min: '24', max: '69', step: '1', value: String(cur), 'aria-label': tr('bSize') });
    var so = el('output', { class: 'org-size-out', text: cur + ' px' });
    sl.addEventListener('input', function () { so.textContent = sl.value + ' px'; });
    sl.addEventListener('change', function () { setter({ size: +sl.value === 40 ? 0 : +sl.value }); });
    box.appendChild(el('div', { class: 'org-brand-row' }, [el('span', { class: 'org-brand-l', text: tr('bSize') }), sl, so,
      el('span', { class: 'pill', text: own && own.size ? tr('bOwn') : srcText(eff && eff.size ? eff.ss : '', eff && eff.sn) }),
      own && own.size ? btn(tr('bSizeReset'), function () { setter({ size: 0 }); }) : null]));
    return box;
  }
  function tplRows(entries, onDelete) {
    var wrap = el('div', { class: 'org-tpls' });
    if (!entries.length) { wrap.appendChild(el('p', { class: 'hint', text: tr('bTplEmpty') })); return wrap; }
    entries.forEach(function (x) {
      var note = x.src === 'org' ? tr('bTplOrg') : (x.over ? tr('bTplOver') : tr('bTplOwn'));
      wrap.appendChild(el('div', { class: 'org-tplrow' }, [el('span', { class: 'pill', text: tr(tplKind(x) === 'termin' ? 'bKindT' : 'bKindS') }), el('strong', { text: x.n }), el('span', { class: 'hint', text: note }),
        onDelete && x.src !== 'org' || (onDelete && x.deletable) ? btn(tr('bTplDel'), function () { if (!window.confirm(tr('bTplDelC', { n: x.n }))) return; onDelete(x); }) : null]));
    });
    return wrap;
  }
  function teamBrandSection(id) {
    var t = S.teams[id], sec = el('section', { class: 'org-tsec org-bsec' });
    sec.appendChild(el('h4', { text: tr('bTeamH', { n: teamName(id) }) }));
    if (!t || !t.vault || !t.tk) { sec.appendChild(el('p', { class: 'warn', text: tr('errTeamKey') })); return sec; }
    sec.appendChild(el('p', { class: 'hint', text: tr('bTeamIntro') }));
    sec.appendChild(brandRows(t.vault.brand, effBrand(id, ''), function (patch) { run(function () { return setTeamBrand(id, patch); }, tr('bSaved')); }));
    if (t.vault.brand && isOrgAdmin()) sec.appendChild(el('div', { class: 'row' }, [btn(tr('bResetTeam'), function () { if (!window.confirm(tr('bResetC'))) return; run(function () { return setTeamBrand(id, { color: '', logo: '', size: 0 }); }, tr('bSaved')); })]));
    sec.appendChild(el('h5', { text: tr('bTplH') }));
    sec.appendChild(tplRows(tplMerged(id), function (x) { run(function () { return delTeamTpl(id, x.n); }, tr('bSaved')); }));
    return sec;
  }
  /** Vorgaben für alle Teams (Logo, Farbe, Vorlagen der Organisation). Seit 2.101.0 im Reiter «Einstellungen» (zuvor eigener Reiter «Vorlagen & Branding»). */
  function orgBrandSection() {
    if (!S.orgKey || !S.orgVault) return el('p', { class: 'warn', text: tr('errOrgKey') });
    var ov = S.orgVault, sec = el('section', { class: 'org-tsec org-bsec' });
    sec.appendChild(el('h4', { text: tr('bOrgH') }));
    sec.appendChild(el('p', { class: 'hint', text: tr('bOrgIntro') }));
    sec.appendChild(brandRows(ov.brand, ov.brand ? { color: ov.brand.color, logo: ov.brand.logo, size: ov.brand.size || 0, cs: 'org', ls: 'org', ss: 'org' } : null, function (patch) { run(function () { return setOrgBrand(patch); }, tr('bSavedAll')); }));
    sec.appendChild(el('h5', { text: tr('bTplH') }));
    sec.appendChild(tplRows((ov.tpl || []).map(function (x) { return { n: x.n, d: x.d, src: 'team' }; }), function (x) { run(function () { return delOrgTpl(x.n); }, tr('bSavedAll')); }));
    return sec;
  }
  /** Früherer Reiter «Vorlagen & Branding» (bis 2.100.x). Seit 2.101.0 nicht mehr verlinkt; bleibt als Sammelansicht erhalten (BACKWARD COMPATIBILITY für allfällige Aufrufe). */
  function drawBrand() {
    var w = el('div', { class: 'org-admin org-brandtab' });
    if (!S.orgKey || !S.orgVault) { w.appendChild(el('p', { class: 'warn', text: tr('errOrgKey') })); return w; }
    var ov = S.orgVault, sec = el('section', { class: 'org-tsec org-bsec' });
    sec.appendChild(el('h4', { text: tr('bOrgH') }));
    sec.appendChild(el('p', { class: 'hint', text: tr('bOrgIntro') }));
    sec.appendChild(brandRows(ov.brand, ov.brand ? { color: ov.brand.color, logo: ov.brand.logo, size: ov.brand.size || 0, cs: 'org', ls: 'org', ss: 'org' } : null, function (patch) { run(function () { return setOrgBrand(patch); }, tr('bSavedAll')); }));
    sec.appendChild(el('h5', { text: tr('bTplH') }));
    sec.appendChild(tplRows((ov.tpl || []).map(function (x) { return { n: x.n, d: x.d, src: 'team' }; }), function (x) { run(function () { return delOrgTpl(x.n); }, tr('bSavedAll')); }));
    w.appendChild(sec);
    S.order.forEach(function (id) { w.appendChild(teamBrandSection(id)); });
    return w;
  }
  /** Ordner-Zuweisung: Vorlage für neue Terminumfragen/Umfragen sowie Logo und Farbe (gilt auch für Unterordner). */
  /* Seit 2.89.5: Vorlage, Logo und Farbe auf Team-Ebene (gleiche Einstellungen wie im Tab «Vorlagen & Branding») direkt in der Team-Ablage. */
  function teamPanel(team) {
    var p = el('section', { class: 'org-fpanel panel' });
    p.appendChild(teamBrandSection(team.id));
    p.appendChild(el('div', { class: 'row' }, [btn(tr('fClose'), function () { S.fpanel = ''; draw(); })]));
    return p;
  }
  function folderPanel(team, f) {
    var all = tplMerged(team.id), p = el('section', { class: 'org-fpanel panel' });
    p.appendChild(el('h4', { text: tr('fBrandH', { n: f.name }) }));
    p.appendChild(el('p', { class: 'hint', text: tr('fBrandHint') }));
    [['termin', 'tp', 'fTplT'], ['survey', 'ts', 'fTplS']].forEach(function (k) {
      var sel = el('select', { 'aria-label': tr(k[2]) }, [el('option', { value: '', text: tr('fTplInherit') })].concat(all.filter(function (x) { return tplKind(x) === k[0]; }).map(function (x) { return el('option', { value: x.n, text: x.n }); })));
      sel.value = f[k[1]] || ''; if (sel.value !== (f[k[1]] || '')) sel.value = '';
      sel.addEventListener('change', function () { run(function () { return setFolderTpl(team.id, f.id, k[1], sel.value); }, tr('bSaved')); });
      p.appendChild(el('div', { class: 'field' }, [el('label', { text: tr(k[2]) }), sel]));
    });
    p.appendChild(brandRows(f.brand, effBrand(team.id, f.id), function (patch) { run(function () { return setFolderBrand(team.id, f.id, patch); }, tr('bSaved')); }));
    var et = effTpl(team.id, f.id, 'termin'), es = effTpl(team.id, f.id, 'survey');
    p.appendChild(el('p', { class: 'hint', text: tr('fEffective') + ' ' + tr('bKindT') + ': ' + (et ? et.n : tr('noTpl')) + ' · ' + tr('bKindS') + ': ' + (es ? es.n : tr('noTpl')) }));
    p.appendChild(el('div', { class: 'row' }, [btn(tr('fClose'), function () { S.fpanel = ''; draw(); })]));
    return p;
  }

  function drawAdmin(part) { // part: 'members' | 'teams' | 'settings' (seit 2.89.1; zuvor eine Sammelseite)
    menuCloseInit();
    var w = el('div', { class: 'org-admin' });
    if (!S.orgKey) w.appendChild(el('p', { class: 'warn', text: tr('errOrgKey') }));
    if (part === 'settings') {
    // Seit 2.68.0: Name der Organisation (erscheint im Umschalter bei allen Mitgliedern)
    var nin = el('input', { type: 'text', id: 'orgNameIn', maxlength: '60', autocomplete: 'off', placeholder: tr('orgNamePh'), value: (S.orgVault && S.orgVault.name) || '' });
    /* Seit 2.106.0: Seite in Abschnitte gegliedert (Allgemein · Sicherheit · Beitritt per Code · Vorgaben · Gefahrenzone), jeder mit Überschrift und gleichem Abstand;
       alles Ein-/Ausschaltbare ist ein Schieberegler (zuvor teils Kontrollkästchen). Aktionen, Kennungen und gespeicherte Daten unverändert. */
    w.classList.add('org-set');
    w.appendChild(el('section', { class: 'org-ssec' }, [el('h4', { text: tr('setGenH') }),
      el('div', { class: 'field org-name' }, [el('label', { for: 'orgNameIn', text: tr('orgNameL') }), el('div', { class: 'row' }, [nin, btn(tr('orgNameBtn'), function () { run(async function () { await setOrgName(nin.value); }, tr('mfaSaved')); }, 'btn-accent')]), el('p', { class: 'hint', text: tr('orgNameHint') })])]));
    // Seit 2.54.0: Pflicht-2FA für alle Mitglieder (seit 2.106.0 als Schieberegler; Kennung «orgMfaReq» unverändert)
    w.appendChild(el('section', { class: 'org-ssec' }, [el('h4', { text: tr('setSecH') }),
      switchRow({ id: 'orgMfaReq', label: tr('mfaOpt'), hint: tr('mfaOptHint'), on: !!S.org.mfaRequired, toggle: function (want, sw) {
        sw.setAttribute('aria-checked', String(want)); // sofort sichtbar umschalten; bei Fehler zeichnet run() den echten Stand
        run(async function () { await call('org_mfa_set', { on: want }); S.org.mfaRequired = want; }, tr('mfaSaved'));
      } }),
      /* Seit 2.134.0: Anmeldung ohne Passwort mit Passkey zulassen (Schieberegler an = erlaubt = bisheriges Verhalten). Gespeichert wird «verbieten» (orgs.pk_denied). */
      switchRow({ id: 'orgPkAllow', cls: 'org-srow-next', label: tr('pkOpt'), hint: tr('pkOptHint'), on: !S.org.pkDenied, toggle: function (want, sw) {
        sw.setAttribute('aria-checked', String(want));
        run(async function () {
          try { await call('org_pk_set', { deny: !want }); }
          catch (e) { if (e && e.code === 'update_required') { var u = new Error(tr('pkUpdate')); u.code = 'pkUpdate'; throw u; } throw e; }
          S.org.pkDenied = !want;
        }, tr('mfaSaved'));
      } })]));
    var js = joinSection(); if (js) w.appendChild(js); // seit 2.105.0
    // Seit 2.101.0: Vorgaben für alle Teams (zuvor Reiter «Vorlagen & Branding»)
    if (S.orgKey && S.orgVault) { var bs = orgBrandSection(); bs.classList.add('org-ssec'); w.appendChild(bs); }
    w.appendChild(el('section', { class: 'org-danger org-ssec' }, [el('h4', { text: tr('dangerH') }), btn(tr('orgDelete'), function () { if (!window.confirm(tr('orgDeleteC'))) return; run(async function () { await call('org_delete'); await H.setPrefs(function (p) { var o = Object.assign({}, p); o.org = null; return o; }); }); })]));
    }
    if (part === 'teams') {
    /* Seit 2.101.0: Teams als Liste mit Kennzahlen und Menü «⋯» (Umbenennen, Vorlage/Logo/Farbe, Löschen); «Neues Team» steht oben. */
    var tn = el('input', { type: 'text', id: 'orgTeamNew', maxlength: '60', placeholder: tr('teamName') });
    var mkTeam = function () { var n = tn.value.trim(); if (!n) return; run(function () { return createTeam(n); }); };
    tn.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); mkTeam(); } });
    w.appendChild(el('div', { class: 'org-newteam' }, [el('label', { for: 'orgTeamNew', class: 'org-side-l', text: tr('tNewH') }), el('div', { class: 'row org-new' }, [tn, btn(tr('teamCreate'), mkTeam, 'btn-accent')])]));
    var tl = el('div', { class: 'org-rows', role: 'list', 'aria-label': tr('teamsH') });
    if (!S.order.length) tl.appendChild(el('p', { class: 'hint org-empty', text: tr('noTeamsAdmin') }));
    S.order.forEach(function (id) {
      var t = S.teams[id], n = S.members.filter(function (m) { return (m.teams || []).indexOf(id) >= 0; }).length, nm = teamName(id), open = S.tedit === id, pid = 'orgTP-' + id;
      /* Seit 2.103.0: Klick auf den Teamnamen öffnet/schliesst die Bearbeitung (Name, Mitglieder, Vorlage/Logo/Farbe); nur ein Team zur Zeit offen. */
      var toggle = function () { S.tedit = open ? '' : id; };
      var row = el('div', { class: 'org-lrow' + (open ? ' open' : ''), role: 'listitem' }, [el('div', { class: 'org-lmain' }, [nameToggle(nm, open, pid, toggle),
        el('span', { class: 'org-lmeta', text: tr('members') + ': ' + n + (t && t.vault ? ' · ' + tr('polls') + ': ' + t.vault.items.length : '') })]),
        moreMenu('tm:' + id, tr('teamMenu', { n: nm }), nm, [
          { t: tr('editT'), fn: function () { S.tedit = id; draw(); } },
          { t: tr('teamDelete'), danger: true, fn: function () { if (!window.confirm(tr('teamDeleteC', { n: nm }))) return; run(function () { return deleteTeam(id); }); } }
        ])]);
      if (open) {
        var pnl = el('div', { class: 'org-lpanel org-ledit', id: pid });
        if (t && t.vault) pnl.appendChild(nameEdit('orgTN-' + id, tr('teamName'), nm, function (v) { run(function () { return renameTeam(id, v); }); }));
        // Mitglieder des Teams (gleiche Aktionen wie bei «Mitglieder» › Teams zuweisen)
        var cand = S.members.filter(function (m) { return m.role !== 'admin' && m.status === 'active'; });
        var tw = el('div', { class: 'org-roles', role: 'group', 'aria-label': tr('roleTeamH') });
        cand.forEach(function (m) { // seit 2.104.0: Rolle je Mitglied als Segment-Schalter
          var lb = memberLabel(m);
          tw.appendChild(el('div', { class: 'org-rolerow' }, [el('span', { class: 'org-rolerow-n', text: lb }), roleSeg(lb, roleOf(m, id), !!S.org.teamRoles, function (to, from, rv) { setRole(id, m, to, from, lb, rv); })]));
        });
        if (!cand.length) tw.appendChild(el('span', { class: 'hint', text: tr('tNoAct') }));
        pnl.appendChild(el('strong', { class: 'org-side-l', text: tr('roleTeamH') }));
        pnl.appendChild(tw);
        pnl.appendChild(el('p', { class: 'hint org-tahint', text: tr('adminsAll') }));
        if (t && t.vault && t.tk) pnl.appendChild(teamBrandSection(id));
        pnl.appendChild(el('div', { class: 'row' }, [btn(tr('fClose'), function () { S.tedit = ''; draw(); })]));
        row.appendChild(pnl);
      }
      tl.appendChild(row);
    });
    w.appendChild(tl);
    }
    if (part === 'members') {
    /* Seit 2.101.0: «+ Mitglied einladen» als Hauptknopf, Filter (Alle/Aktiv/Eingeladen/2FA fehlt), Teams als Chips und Menü «⋯» je Mitglied.
       BACKWARD COMPATIBILITY: gleiche Aktionen und Serveraufrufe wie bisher, nur anders angeordnet. */
    var nowMs = Date.now();
    var isExp = function (m) { return m.status !== 'active' && m.role !== 'admin' && m.inviteExp * 1000 < nowMs; };
    var cnt = { all: S.members.length, act: 0, inv: 0, nomfa: 0 };
    S.members.forEach(function (m) { if (m.status === 'active') { cnt.act++; if (!m.mfa) cnt.nomfa++; } else cnt.inv++; });
    var hasOthers = S.members.some(function (m) { return m.role !== 'admin'; });
    var ivOpen = !!S.invOpen || !hasOthers;
    w.appendChild(el('div', { class: 'org-mtop' }, [el('button', { type: 'button', class: 'btn btn-accent org-invbtn', 'aria-expanded': String(ivOpen), 'aria-controls': 'orgInvPanel', text: '+ ' + tr('inviteH'), onclick: function () { S.invOpen = !ivOpen; if (!S.invOpen) S.invPlan = {}; draw(); if (S.invOpen) { try { var f = ctl.root.querySelector('#orgInvPanel input'); if (f) f.focus(); } catch (e) { /* ignorieren */ } } } })]));
    if (ivOpen) {
    var ivBox = el('div', { class: 'org-invbox', id: 'orgInvPanel', role: 'group', 'aria-label': tr('inviteH') });
    // Einladen
    var nm = el('input', { type: 'text', maxlength: '60', placeholder: tr('inviteName'), 'aria-label': tr('inviteName') });
    var out = el('div', { class: 'org-invite-out' });
    // Seit 2.61.0: Name und E-Mail-Adresse sind freiwillig; mit Adresse wird der Einladungslink automatisch zugestellt.
    var mailOk = mailOn(), em = null, ml = null;
    if (mailOk) {
      em = el('input', { type: 'email', maxlength: '254', autocomplete: 'off', spellcheck: 'false', placeholder: tr('inviteMail'), 'aria-label': tr('inviteMail') });
      ml = el('select', { 'aria-label': tr('inviteMailLang'), title: tr('inviteMailLang') });
      MAIL_LANGS.forEach(function (o) { var op = el('option', { value: o[0], text: o[1] }); if (o[0] === curLang()) op.selected = true; ml.appendChild(op); });
    }
    // Seit 2.63.0: Zugriff und Team-Admin-Rechte schon beim Einladen wählen (Checkboxen je Team)
    var planBoxes = [];
    var planGrid = null;
    if (S.order.length) {
      planGrid = el('fieldset', { class: 'org-invplan' }, [el('legend', { text: tr('invPlanH') })]);
      S.invPlan = S.invPlan || {};
      S.order.forEach(function (id) { // seit 2.104.0: Rolle je Team als Segment-Schalter (vorgemerkt, wird beim Beitritt angewendet)
        var tn3 = teamName(id), cur = S.invPlan[id] || 0;
        planBoxes.push({ id: id, get: function () { return S.invPlan[id] || 0; } });
        planGrid.appendChild(el('div', { class: 'org-rolerow' }, [el('span', { class: 'org-rolerow-n', text: tn3 }), roleSeg(tn3, cur, !!S.org.teamRoles, function (to) { S.invPlan[id] = to; })])); // seit 2.104.2: Anzeige wechselt direkt im Schalter, kein Neuzeichnen
      });
      planGrid.appendChild(el('p', { class: 'hint', text: tr('invPlanHint') }));
    }
    var invBtn = btn(tr('inviteBtn'), function () {
      var label = nm.value.trim(), email = em ? em.value.trim().toLowerCase() : '';
      var plan = planBoxes.filter(function (b) { return b.get() > 0; }).map(function (b) { return { t: b.id, a: b.get() === 2 ? 1 : 0 }; });
      if (email && !validMail(email)) { say(tr('errMail')); return; }
      if ((label || email || plan.length) && !S.orgKey) { say(tr('errOrgKey')); return; }
      if (ctl.busy) return; ctl.busy = true;
      inviteMember(label, email, ml ? ml.value : curLang(), '', plan).then(function (r) { ctl.busy = false; S.invOpen = true; S.invPlan = {}; return loadAll().then(function () { draw(); if (r.mailed !== null) say(tr(r.mailed ? 'inviteSent' : 'inviteMailFailed')); var o = ctl.root.querySelector('.org-invite-out'); if (o) { o.textContent = ''; o.appendChild(linkBox(r.url)); } }); })
        .catch(function (e) { ctl.busy = false; say(errText(e)); });
    }, 'btn-accent');
    ivBox.appendChild(el('div', { class: 'row org-new' }, [nm, em, ml]));
    if (planGrid) ivBox.appendChild(planGrid);
    ivBox.appendChild(el('div', { class: 'row org-new' }, [invBtn, hasOthers ? btn(tr('fCancel'), function () { S.invOpen = false; S.invPlan = {}; draw(); }) : null]));
    if (mailOk) ivBox.appendChild(el('p', { class: 'hint', text: tr('inviteMailHint') }));
    ivBox.appendChild(out);
    w.appendChild(ivBox);
    }
    // Filter
    var reqs = S.joinReqs || []; // seit 2.105.0: Beitrittsanfragen stehen zuoberst in der Liste und haben einen eigenen Filter
    var flt = S.mfilt || 'all'; if ((flt === 'nomfa' && !cnt.nomfa) || (flt === 'req' && !reqs.length)) flt = 'all';
    var chips = el('div', { class: 'org-fchips', role: 'group', 'aria-label': tr('fltL') });
    [['all', tr('fAll'), cnt.all + reqs.length], ['act', tr('stActive'), cnt.act], ['inv', tr('fltInv'), cnt.inv]].concat(reqs.length ? [['req', tr('fltReq'), reqs.length]] : []).concat(cnt.nomfa ? [['nomfa', tr('mfaOff'), cnt.nomfa]] : []).forEach(function (x) {
      chips.appendChild(el('button', { type: 'button', class: 'org-fchip', 'aria-pressed': String(flt === x[0]), onclick: function () { S.mfilt = x[0]; draw(); } }, [x[1] + ' ', el('span', { class: 'org-fchip-n', text: String(x[2]) })]));
    });
    if (hasOthers || reqs.length) w.appendChild(chips);
    var mList = el('div', { class: 'org-members org-rows', role: 'list', 'aria-label': tr('membersH') });
    if (!hasOthers && !reqs.length) mList.appendChild(el('p', { class: 'hint', text: tr('noMembers') }));
    if (flt === 'all' || flt === 'req') reqs.forEach(function (r, i) { mList.appendChild(reqRow(r, i === 0)); });
    var shown = S.members.filter(function (m) { return flt === 'all' || (flt === 'act' && m.status === 'active') || (flt === 'inv' && m.status !== 'active') || (flt === 'nomfa' && m.status === 'active' && !m.mfa); });
    if (hasOthers && !shown.length && flt !== 'req') mList.appendChild(el('p', { class: 'hint org-empty', text: tr('fltNone') }));
    shown.forEach(function (m) {
      var adminRow = m.role === 'admin', exp = isExp(m), label = memberLabel(m);
      var status = adminRow ? tr('roleAdmin') : m.status === 'active' ? tr('stActive') : (exp ? tr('stInvExp') : tr('stInv', { d: fmtD(m.inviteExp) }));
      var pills = el('span', { class: 'org-lmeta org-pills' }, [el('span', { class: 'pill ' + (adminRow ? '' : m.status === 'active' ? 'pill-ok' : exp ? 'pill-bad' : 'pill-wait'), text: status }),
        m.status === 'active' ? el('span', { class: 'org-badge ' + (m.mfa ? 'mfa-yes' : 'mfa-no'), text: tr(m.mfa ? 'mfaOn' : 'mfaOff') }) : null]);
      var tchips = null;
      if (!adminRow && m.status === 'active') {
        var names = S.order.filter(function (id) { return (m.teams || []).indexOf(id) >= 0; });
        tchips = el('span', { class: 'org-tchips' }, names.length ? names.map(function (id) { var ta = (m.teamAdmin || []).indexOf(id) >= 0; return el('span', { class: 'org-tchip', title: ta ? tr('mTeamAdmin') : null }, [teamName(id), ta ? el('span', { class: 'org-star', 'aria-hidden': 'true', text: ' ★' }) : null, ta ? el('span', { class: 'org-sr', text: ' (' + tr('mTeamAdmin') + ')' }) : null]); }) : [el('span', { class: 'hint', text: tr('mNoTeams') })]);
      }
      var mpid = 'orgMP-' + m.id, mOpen = S.medit === m.id, canEdit = !adminRow && (!!S.orgKey || m.status === 'active');
      var saveName = function (v) { run(function () { return saveOrgVault(function (vv) { var x = vv.members.find(function (z) { return z.id === m.id; }); if (x) x.label = v; else vv.members.push({ id: m.id, label: v }); return vv; }); }); };
      var reinvite = function () { run(async function () { S.newLink = { id: m.id, url: (await newInviteLink(m)).url }; }); };
      var quick = !adminRow && exp ? btn(tr('mNewLink'), reinvite) : null;
      var menu = adminRow ? null : moreMenu('m:' + m.id, tr('itemMenu', { n: label }), label, [
        canEdit ? { t: tr('editT'), fn: function () { S.medit = m.id; draw(); } } : null, // seit 2.103.0: «Teams zuweisen» und «Name ändern» sind in der Bearbeitung (Klick auf den Namen)
        m.status === 'invited' && !exp ? { t: tr('mNewLink'), fn: reinvite } : null,
        (m.status === 'invited' && mailOn()) ? { t: tr('mSendMail'), fn: function () {
          var addr = ask(tr('mSendMailPrompt'), ''); if (addr === null || !addr.trim()) return;
          addr = addr.trim().toLowerCase(); if (!validMail(addr)) { say(tr('errMail')); return; }
          run(async function () { var r = await newInviteLink(m, addr, curLang()); S.newLink = { id: m.id, url: r.url };
            /* Seit 2.61.1: Hat die Einladung noch keinen Namen, wird die E-Mail-Adresse als Bezeichnung übernommen. */
            if (S.orgKey && !((S.orgVault && S.orgVault.members) || []).some(function (z) { return z.id === m.id; })) await saveOrgVault(function (v) { v.members.push({ id: m.id, label: addr.slice(0, 60) }); return v; });
            say(tr(r.mailed ? 'inviteSent' : 'inviteMailFailed')); });
        } } : null,
        (m.status === 'active' && m.mfa && S.org.mfaRequired) ? { t: tr('mReset'), fn: function () { if (!window.confirm(tr('mResetC', { n: label }))) return; run(async function () { await call('org_mfa_reset', { member: m.id }); m.mfa = false; }, tr('mResetDone')); } } : null,
        { t: tr('mRemove'), danger: true, fn: function () { if (!window.confirm(tr('mRemoveC', { n: label }))) return; run(function () { return removeMember(m); }); } }
      ]);
      /* Seit 2.103.0: Klick auf den Namen öffnet/schliesst die Bearbeitung (Name, Teams, Team-Admin); nur ein Mitglied zur Zeit offen. */
      var nameEl = canEdit ? nameToggle(label, mOpen, mpid, function () { S.medit = mOpen ? '' : m.id; }) : el('strong', { class: 'org-lname', text: label });
      var row = el('div', { class: 'org-lrow org-member' + (mOpen ? ' open' : ''), role: 'listitem' }, [el('div', { class: 'org-lmain' }, [nameEl, pills, tchips]), quick, menu]);
      if (canEdit && mOpen && m.status !== 'active') row.appendChild(el('div', { class: 'org-lpanel org-ledit', id: mpid }, [nameEdit('orgMN-' + m.id, tr('teamLabel'), label, saveName), el('div', { class: 'row' }, [btn(tr('fClose'), function () { S.medit = ''; draw(); })])]));
      if (canEdit && mOpen && m.status === 'active') {
        var tw = el('div', { class: 'org-roles', role: 'group', 'aria-label': tr('roleH') });
        S.order.forEach(function (id) { // seit 2.104.0: Rolle je Team als Segment-Schalter statt zwei Häkchen
          var tn2 = teamName(id);
          tw.appendChild(el('div', { class: 'org-rolerow' }, [el('span', { class: 'org-rolerow-n', text: tn2 }), roleSeg(tn2, roleOf(m, id), !!S.org.teamRoles, function (to, from, rv) { setRole(id, m, to, from, tn2, rv); })]));
        });
        if (!S.order.length) tw.appendChild(el('span', { class: 'hint', text: tr('noTeamsAdmin') }));
        var pnl = el('div', { class: 'org-lpanel org-ledit', id: mpid }, [S.orgKey ? nameEdit('orgMN-' + m.id, tr('teamLabel'), label, saveName) : null, el('strong', { class: 'org-side-l', text: tr('roleH') }), tw]);
        if (S.order.length && S.org.teamRoles) pnl.appendChild(el('p', { class: 'hint org-tahint', text: tr('mTeamAdminHint') }));
        pnl.appendChild(el('div', { class: 'row' }, [btn(tr('fClose'), function () { S.medit = ''; draw(); })]));
        row.appendChild(pnl);
      }
      var ent = S.orgVault && S.orgVault.members.find(function (z) { return z.id === m.id; });
      if (!adminRow && ent && ent.plan && ent.plan.length) { // Seit 2.63.0: gewählte Zuordnung, die nach dem Beitritt angewendet wird
        row.appendChild(el('p', { class: 'hint org-tahint', text: tr('invPlanPending', { l: ent.plan.map(function (q) { return (S.teams[q.t] ? teamName(q.t) : '?') + (q.a ? ' (' + tr('invAdmin') + ')' : ''); }).join(', ') }) }));
      }
      if (S.newLink && S.newLink.id === m.id) row.appendChild(linkBox(S.newLink.url));
      mList.appendChild(row);
    });
    w.appendChild(mList);
    }
    return w;
  }
  /** Verwaltung für Team-Admins (seit 2.63.0): nur die eigenen Teams; keine Teams erstellen/löschen, keine übrigen Mitglieder der Organisation.
      Seit 2.102.0 im selben Muster wie «Mitglieder» des Org-Admins: ein Team zur Zeit (Auswahlfeld bei mehreren), eine Liste mit Status-Pillen,
      die nächste nötige Aktion direkt («Zum Team hinzufügen», «Neuer Link»), übrige Aktionen im Menü «⋯»; Einladen und Vorlage/Logo/Farbe erst auf Klick.
      BACKWARD COMPATIBILITY: gleiche Rechte und Serveraufrufe (addToTeam, removeFromTeam, inviteMember mit Team, newInviteLink, renameTeam, teamBrandSection). */
  function drawTeamAdmin() {
    menuCloseInit();
    var w = el('div', { class: 'org-admin org-tadmin' });
    var ids = adminTeamIds(); if (!ids.length) return w;
    if (ids.indexOf(S.tasel) < 0) S.tasel = ids.indexOf(S.sel) >= 0 ? S.sel : ids[0];
    var id = S.tasel, t = S.teams[id], nm = teamName(id), myId = S.org.member;
    if (ids.length > 1) {
      var sel = el('select', { id: 'orgTaSel' });
      ids.forEach(function (x) { var o = el('option', { value: x, text: teamName(x) }); if (x === id) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { S.tasel = sel.value; S.taInv = false; S.tabrand = false; S.menu = ''; S.newLink = null; draw(); try { var n = ctl.root.querySelector('#orgTaSel'); if (n) n.focus(); } catch (e) { /* ignorieren */ } });
      w.appendChild(el('div', { class: 'org-teampick' }, [el('label', { class: 'org-side-l', for: 'orgTaSel', text: tr('teamL') }), el('div', { class: 'org-teampick-row' }, [sel])]));
    }
    var inTeam = S.members.filter(function (m) { return (m.teams || []).indexOf(id) >= 0; });
    var waiting = S.members.filter(function (m) { return m.invitedTeam === id && (m.teams || []).indexOf(id) < 0; });
    /* Seit 2.103.0: Klick auf den Teamnamen öffnet/schliesst die Bearbeitung (Name, Vorlage/Logo/Farbe). */
    var canTE = !!(t && t.vault);
    var head = el('div', { class: 'org-tahead' }, [el('div', { class: 'org-lmain' }, [canTE ? nameToggle(nm, !!S.tabrand, 'orgTaEdit', function () { S.tabrand = !S.tabrand; }) : el('strong', { class: 'org-tahead-name', text: nm }),
      el('span', { class: 'org-lmeta', text: tr('taMeta', { m: inTeam.length, u: t && t.vault ? t.vault.items.length : 0 }) })]),
      el('button', { type: 'button', class: 'btn btn-sm btn-ghost org-invbtn', 'aria-expanded': String(!!S.taInv), 'aria-controls': 'orgTaInv', text: '+ ' + tr('taInvBtn'), onclick: function () { S.taInv = !S.taInv; draw(); if (S.taInv) { try { var f = ctl.root.querySelector('#orgTaInv input'); if (f) f.focus(); } catch (e) { /* ignorieren */ } } } }),
      moreMenu('ta:' + id, tr('teamMenu', { n: nm }), nm, [
        canTE ? { t: tr('editT'), fn: function () { S.tabrand = true; draw(); } } : null
      ])]);
    w.appendChild(head);
    if (S.tabrand && canTE) w.appendChild(el('div', { class: 'org-lpanel org-tapanel org-ledit', id: 'orgTaEdit' }, [nameEdit('orgTaN', tr('teamName'), nm, function (v) { run(function () { return renameTeam(id, v); }); }), t.tk ? teamBrandSection(id) : null, el('div', { class: 'row' }, [btn(tr('fClose'), function () { S.tabrand = false; draw(); })])]));
    if (S.taInv) { // Einladen (nur für dieses Team vorgemerkt); sichtbare Beschriftungen statt nur Platzhalter
      var nmI = el('input', { type: 'text', id: 'orgTaName', maxlength: '60', autocomplete: 'off' });
      var mailOk = mailOn(), em = null, ml = null;
      var fields = [el('div', { class: 'field' }, [el('label', { for: 'orgTaName', text: tr('inviteName') }), nmI])];
      if (mailOk) {
        em = el('input', { type: 'email', id: 'orgTaMail', maxlength: '254', autocomplete: 'off', spellcheck: 'false' });
        ml = el('select', { id: 'orgTaLang' });
        MAIL_LANGS.forEach(function (o) { var op = el('option', { value: o[0], text: o[1] }); if (o[0] === curLang()) op.selected = true; ml.appendChild(op); });
        fields.push(el('div', { class: 'field' }, [el('label', { for: 'orgTaMail', text: tr('inviteMail') }), em]));
        fields.push(el('div', { class: 'field' }, [el('label', { for: 'orgTaLang', text: tr('inviteMailLang') }), ml]));
      }
      var send = btn(tr('inviteBtn'), function () {
        var label = nmI.value.trim(), email = em ? em.value.trim().toLowerCase() : '';
        if (email && !validMail(email)) { say(tr('errMail')); return; }
        if (ctl.busy) return; ctl.busy = true; send.disabled = true;
        inviteMember(label, email, ml ? ml.value : curLang(), id).then(function (r) {
          ctl.busy = false;
          return loadAll().then(function () { draw(); if (r.mailed !== null) say(tr(r.mailed ? 'inviteSent' : 'inviteMailFailed')); var o = ctl.root.querySelector('#orgTaInv .org-invite-out'); if (o) { o.textContent = ''; o.appendChild(linkBox(r.url)); } });
        }).catch(function (e) { ctl.busy = false; send.disabled = false; say(errText(e)); });
      }, 'btn-accent');
      w.appendChild(el('div', { class: 'org-invbox org-tainv', id: 'orgTaInv', role: 'group', 'aria-label': tr('taInviteH', { t: nm }) }, [el('strong', { class: 'org-tainv-h', text: tr('taInviteH', { t: nm }) }),
        el('div', { class: 'org-tainv-f' }, fields), el('div', { class: 'row org-new' }, [send, btn(tr('fCancel'), function () { S.taInv = false; draw(); })]),
        mailOk ? el('p', { class: 'hint', text: tr('inviteMailHint') }) : null, el('p', { class: 'hint', text: tr('taInviteHint') }), el('div', { class: 'org-invite-out' })]));
    }
    var list = el('div', { class: 'org-rows org-members', role: 'list', 'aria-label': tr('membersH') }), nowMs = Date.now();
    var row = function (m, kids, quick, menu) { var r = el('div', { class: 'org-lrow org-member', role: 'listitem' }, [el('div', { class: 'org-lmain' }, kids), quick, menu]); if (S.newLink && S.newLink.id === m.id) r.appendChild(linkBox(S.newLink.url)); return r; };
    var pill = function (txt, cls) { return el('span', { class: 'pill ' + (cls || ''), text: txt }); };
    inTeam.forEach(function (m) {
      var isTA = (m.teamAdmin || []).indexOf(id) >= 0, self = m.id === myId, org = m.role === 'admin', label = self ? tr('adminYou').replace(/Admin|admin/, tr('roleTeamAdmin')) : memberLabelIn(id, m);
      var pills = (self || org) ? null : el('span', { class: 'org-lmeta org-pills' }, [pill(tr('stActive'), 'pill-ok'), isTA ? el('span', { class: 'org-tchip' }, [tr('roleTeamAdmin'), el('span', { class: 'org-star', 'aria-hidden': 'true', text: ' ★' })]) : null]); // eigene Zeile und Org-Admin: Rolle steht schon im Namen
      var menu = (self || org || isTA) ? null : moreMenu('tm:' + id + ':' + m.id, tr('itemMenu', { n: label }), label, [{ t: tr('taRemove'), danger: true, fn: function () { if (!window.confirm(tr('taRemoveC', { n: label, t: nm }))) return; run(function () { return removeFromTeam(id, m); }); } }]);
      list.appendChild(row(m, [el('strong', { class: 'org-lname', text: label }), pills], null, menu));
    });
    waiting.forEach(function (m) {
      var active = m.status === 'active', exp = !active && m.inviteExp * 1000 < nowMs, label = memberLabelIn(id, m);
      var reinvite = function () { run(async function () { S.newLink = { id: m.id, url: (await newInviteLink(m)).url }; }); };
      var st = active ? pill(tr('stWaitS'), 'pill-wait') : exp ? pill(tr('stInvExp'), 'pill-bad') : pill(tr('stInv', { d: fmtD(m.inviteExp) }), 'pill-wait');
      var quick = active ? btn(tr('taAssign'), function () { run(function () { return addToTeam(id, m); }); }) : exp ? btn(tr('mNewLink'), reinvite) : null;
      var menu = !active && !exp ? moreMenu('tw:' + id + ':' + m.id, tr('itemMenu', { n: label }), label, [{ t: tr('mNewLink'), fn: reinvite }]) : null;
      list.appendChild(row(m, [el('strong', { class: 'org-lname', text: label }), el('span', { class: 'org-lmeta org-pills' }, [st])], quick, menu));
    });
    if (!inTeam.filter(function (m) { return m.id !== myId; }).length && !waiting.length) list.appendChild(el('p', { class: 'hint org-empty', text: tr('taNoOthers') }));
    w.appendChild(list);
    w.appendChild(el('p', { class: 'hint org-tanote', text: tr('taIntro') }));
    return w;
  }
  function linkBox(url) {
    var i = el('input', { type: 'text', readonly: true, value: url, 'aria-label': tr('inviteLink'), onfocus: function (e) { e.target.select(); } });
    return el('div', { class: 'org-link' }, [el('label', { text: tr('inviteLink') }), el('div', { class: 'row' }, [i, btn(tr('copy'), function () { try { navigator.clipboard.writeText(url).then(function () { say(tr('copied')); }); } catch (e) { i.select(); } }, 'btn-ghost')]), el('p', { class: 'hint', text: tr('inviteInfo') })]);
  }

  /* ---------- Öffentliche Schnittstelle ---------- */
  function mount(host, root) {
    H = host; ctl.root = root;
    if (S.user !== host.user()) { S = { user: host.user(), loaded: false, orgs: [], org: null, teams: {}, order: [], members: [], orgVault: null, orgKey: null, prefs: null, sel: '', folder: '*', open: {}, menu: '', tab: 'work', invite: null, newLink: null }; }
    S.invite = readInvite();
    watchStart(); // seit 2.82.2
    draw();
    return refresh().then(draw).catch(function (e) { S.loaded = true; draw(); if (e && e.code !== 'not_found' && e.code !== 'org_unavailable') say(errText(e)); });
  }
  /** Hinweis für die Anmelde-Seite, wenn eine Einladung vorliegt. */
  function inviteNote(host) { H = host; return !!readInvite() || !!readJoin(); } // seit 2.105.0 auch Beitrittslink (#join=…)
  function inviteText(host) { H = host; return tr('invLogin'); }
  /** Seit 2.83.1: Einladungshinweis als gut sichtbare Karte mit zwei Schritten (Konto erstellen/anmelden → «Organisation beitreten»). */
  function inviteCard(host) {
    H = host;
    if (!readInvite() && readJoin()) return { h: tr('jLoginH'), p: tr('invP'), steps: [[tr('invS1b'), tr('invS1r')], [tr('jS2b'), tr('jS2r')]] }; // seit 2.105.0
    return { h: tr('invH'), p: tr('invP'), steps: [[tr('invS1b'), tr('invS1r')], [tr('invS2b'), tr('invS2r')]] };
  }

  /** «Im Team speichern» (Terminsuche/Umfragen nach dem Erstellen). */
  function saveBox(host, root, getEntry) {
    var api = {
      refresh: async function () {
        H = host; root.textContent = ''; root.hidden = true;
        if (!host.user()) return;
        try { await loadAll(); } catch (e) { return; }
        if (!S.org) return;
        var usable = S.order.filter(function (id) { return S.teams[id] && S.teams[id].tk; });
        if (!usable.length) return;
        var pk = pickerEl(function () { return api.refresh(); }); // seit 2.68.0: Zielorganisation wählbar
        if (pk) root.appendChild(pk);
        var ts = el('select', { 'aria-label': tr('teamL') }, usable.map(function (id) { return el('option', { value: id, text: teamName(id) }); }));
        var fs = el('select', { 'aria-label': tr('move') });
        var fill = function (pre) { fs.textContent = ''; fs.appendChild(el('option', { value: '', text: tr('fNone') })); fOptions(S.teams[ts.value].vault).forEach(function (f) { fs.appendChild(el('option', { value: f.id, text: f.label })); }); if (pre) fs.value = pre; };
        ts.addEventListener('change', function () { fill(''); });
        /* Seit 2.89.6: Liegt die Umfrage schon in einem Team, wird der Ort angezeigt und vorgewählt; Speichern verschiebt dann (kein Duplikat in einem zweiten Team).
           BACKWARD COMPATIBILITY: Einträge ohne Ablage verhalten sich wie bisher (neu ablegen). */
        var cur0 = getEntry(), here = null;
        if (cur0) usable.forEach(function (id) { var v = S.teams[id].vault; if (!here && v && v.items) { var hit = v.items.filter(function (i) { return i.id === cur0.id; })[0]; if (hit) here = { team: id, folder: hit.folder || '' }; } });
        if (here) { ts.value = here.team; fill(here.folder); } else fill('');
        var b = btn(tr(here ? 'moveBtn' : 'saveBtn'), async function () {
          var entry = getEntry(); if (!entry) return; b.disabled = true;
          try {
            var oldSrc = here && here.team !== ts.value ? here.team : '';
            await addEntry(ts.value, fs.value, entry);
            if (oldSrc) { var ot = S.teams[oldSrc]; try { await saveTeamVault(ot, function (x) { x.items = x.items.filter(function (i) { return i.id !== entry.id; }); return x; }); } catch (e2) { /* alter Eintrag bleibt: nicht kritisch */ } }
            say(tr('saved', { n: teamName(ts.value) }));
            await api.refresh();
            root.insertBefore(el('p', { class: 'offer', role: 'status', text: tr('saved', { n: teamName(ts.value) }) }), root.firstChild);
          } catch (e) { say(errText(e)); b.disabled = false; }
        }, 'btn-accent');
        var kids = [el('span', { text: tr('saveH') }), ts, fs, b];
        if (here) kids.splice(1, 0, el('span', { class: 'hint org-here', text: tr('curIn', { n: teamName(here.team) + (here.folder ? ' › ' + fPath(S.teams[here.team].vault, here.folder) : '') }) }));
        root.appendChild(el('div', { class: 'offer org-save' }, kids));
        root.hidden = false;
      }
    };
    return api;
  }


  /* ---------- Schnittstelle für die Werkzeug-Seiten (seit 2.66.0) ---------- */
  function pendingNew(kind) {
    try {
      var o = JSON.parse(sessionStorage.getItem(NEW_KEY) || 'null');
      if (o && ID_RE.test(o.t) && /^[A-Za-z0-9_-]{0,16}$/.test(o.f || '') && (o.k === 'termin' || o.k === 'survey') && Date.now() - (+o.at || 0) < 15 * 60000 && (!kind || o.k === kind)) return o;
    } catch (e) { /* ignorieren */ }
    return null;
  }
  function clearNew() { try { sessionStorage.removeItem(NEW_KEY); } catch (e) { /* ignorieren */ } }
  /** Lädt die Organisation für ein Werkzeug (kind: 'termin' | 'survey'): Lizenzstatus, verfügbare Vorlagen, Ordner-Kontext (falls aus der Team-Ablage gestartet), Standard-Branding. null = keine Organisation. */
  async function toolInit(host, kind) {
    H = host; if (!host.user()) return null;
    startWaitPoll(); // seit 2.145.0: nur aktiv, solange nach einem Beitritt noch kein Team lesbar ist
    try { await loadAll(); } catch (e) { return null; }
    if (!S.org) return null;
    var ls = S.org.license && S.org.license.state, out = { orgOk: ls === 'active' || ls === 'grace', templates: [], ctx: null, defBrand: null, targets: [] };
    var usable = usableTeamIds(), seenOrg = {};
    if (usable.length) clearWait(); // Team lesbar: Nachladen nach dem Beitritt ist erledigt
    usable.forEach(function (id) {
      tplMerged(id).forEach(function (x) {
        if (tplKind(x) !== kind) return;
        if (x.src === 'org') { if (seenOrg[x.n]) return; seenOrg[x.n] = 1; }
        out.templates.push({ n: x.n, d: x.d, src: x.src, team: teamName(id), teamId: id, multi: usable.length > 1 });
      });
      if (canAdminTeam(id)) out.targets.push({ k: 'team', id: id, name: teamName(id) });
    });
    if (isOrgAdmin() && S.orgKey && S.orgVault) out.targets.unshift({ k: 'org' });
    var p = pendingNew(kind);
    if (p && usable.indexOf(p.t) >= 0) {
      var v = S.teams[p.t].vault, f = p.f && fById(v, p.f) ? p.f : '';
      out.ctx = { teamId: p.t, folderId: f, teamName: teamName(p.t), folderName: f ? fPath(v, f) : '', brand: effBrand(p.t, f), tpl: effTpl(p.t, f, kind) };
    } else if (usable.length === 1) {
      var b = effBrand(usable[0], ''); if (b.color || b.logo || b.size) out.defBrand = b;
    } else if (usable.length > 1) {
      /* Seit 2.145.0: Mitglied mehrerer Teams: Sind Logo und Farbe aller Teams gleich (z. B. nur von der Organisation geerbt), gelten sie als Standard.
         Unterscheiden sie sich, gilt die Vorgabe der Organisation (Kopie «od» im Teamtresor). BACKWARD COMPATIBILITY: bisher kein Standard bei mehreren Teams. */
      var bs = usable.map(function (id) { return effBrand(id, ''); }), j0 = JSON.stringify(bs[0]);
      var pick = bs.every(function (x) { return JSON.stringify(x) === j0; }) ? bs[0] : null;
      if (!pick) { var ob = S.teams[usable[0]].vault.od && S.teams[usable[0]].vault.od.brand; if (ob) pick = { color: ob.color || '', logo: ob.logo || '', size: ob.size || 0 }; }
      if (pick && (pick.color || pick.logo || pick.size)) out.defBrand = pick;
    }
    return out;
  }
  /** Fertige Umfrage automatisch im gewählten Team/Ordner ablegen. */
  async function fileEntry(host, ctx, entry) { H = host; clearNew(); await addEntry(ctx.teamId, ctx.folderId, entry); }
  /** Vorlage für die ganze Organisation (target.k = 'org', Org-Admin) oder für ein Team (target.k = 'team', Team-/Org-Admin) speichern. */
  async function saveTemplate(host, target, name, d) {
    H = host; name = String(name || '').trim().slice(0, 60);
    if (!name || !d || typeof d !== 'object') throw Object.assign(new Error('bad'), { code: 'bad_blob' });
    var upd = function (list) { list = (list || []).filter(function (z) { return z.n !== name; }); list.push({ n: name, d: d }); return list; };
    var has;
    if (target.k === 'org') {
      if (!isOrgAdmin()) throw Object.assign(new Error('forbidden'), { code: 'forbidden' });
      await saveOrgVault(function (v) { v.tpl = upd(v.tpl); return v; });
      has = (S.orgVault.tpl || []).some(function (z) { return z.n === name; });
      if (has) { var sy = await syncInherited(); if (sy.fail) say(tr('bSyncFail', { n: sy.fail })); }
    } else {
      if (!canAdminTeam(target.id)) throw Object.assign(new Error('forbidden'), { code: 'forbidden' });
      var team = S.teams[target.id];
      await saveTeamVault(team, function (x) { x.tpl = upd(x.tpl); return x; });
      has = (team.vault.tpl || []).some(function (z) { return z.n === name; });
    }
    if (!has) throw Object.assign(new Error('full'), { code: 'bad_blob' }); // zu gross oder Limit erreicht: von der Bereinigung entfernt
  }

  /** Seit 2.68.0: Umschalter für die Werkzeug-Seiten (Terminsuche/Umfragen). root = leeres Element; bleibt verborgen, wenn es nur eine Organisation gibt. */
  function picker(host, root) {
    H = host; root.textContent = ''; root.hidden = true;
    var pk = pickerEl(async function () { try { await loadAll(); } catch (e) { /* ignorieren */ } if (host.orgChanged) host.orgChanged(); });
    if (pk) { root.appendChild(pk); root.hidden = false; }
  }
  /* BUGFIX 2.82.2: Teams erscheinen ohne Neuladen. Den Teamschlüssel kann nur ein Admin-Browser für das neue Mitglied verpacken (Zero-Knowledge: der Server
     kennt keine Schlüssel). Bisher geschah das erst, wenn der Admin die Seite neu öffnete, und das neue Mitglied sah das Team erst nach seinem eigenen Neuladen.
     Jetzt fragt die offene Organisations-Ansicht in kurzen Abständen nach, solange etwas aussteht: Mitglied ohne Team = wartet auf Zuordnung; Admin mit
     vorgemerkter Zuordnung (Einladung mit Team) = wendet sie an, sobald die Person beigetreten ist. Nur Anzeige-Logik; Daten, API, Schlüssel unverändert.
     BACKWARD COMPATIBILITY: ohne ausstehende Zuordnung wird nichts zusätzlich abgefragt. */
  var W = { timer: 0, ticks: 0, busy: false, dirty: false, tools: false }, W_MS = 12000, W_MAX = 150; // 12 s; höchstens ca. 30 Min. Dauerabfrage je Fensterfokus
  function pendingPlans() { return !!(S.orgVault && (S.orgVault.members || []).some(function (m) { return m && m.plan && m.plan.length; })); }
  function watchNeeded() {
    if (!ctl.root || !H || !H.user || !H.user() || !S.loaded || !S.org || S.mfaMissing || ctl.busy || document.hidden || !ctl.root.offsetParent) return false;
    return isOrgAdmin() ? (pendingPlans() || !!(S.org.join && S.org.join.on)) : (S.order.length === 0 || (S.requests || []).length > 0); // seit 2.105.0: neue Beitrittsanfragen bzw. Freigabe der eigenen Anfrage erkennen
  }
  function watchSig() { return S.order.join(',') + '|' + (S.joinReqs || []).map(function (r) { return r.id; }).join(',') + '|' + (S.requests || []).length + '|' + (S.members || []).map(function (m) { return m.id + ':' + m.status + ':' + (m.teams || []).length; }).join(','); }
  async function watchTick() {
    if (W.busy || !watchNeeded() || ++W.ticks > W_MAX) return;
    W.busy = true;
    try {
      var before = watchSig(), wasEmpty = !isOrgAdmin() && S.order.length === 0;
      if (isOrgAdmin()) await refresh(); else await loadAll();
      if (watchSig() !== before) { W.dirty = true; if (wasEmpty && S.order.length) W.tools = true; }
      if (!W.dirty) return;
      var a = document.activeElement; // nicht mitten in einer Eingabe neu zeichnen
      if (a && ctl.root && ctl.root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.value) return;
      W.dirty = false; draw();
      if (W.tools) { W.tools = false; if (H && H.orgChanged) H.orgChanged(); } // Werkzeug-Seiten (Vorlagen, Branding) neu laden
    } catch (e) { /* nächster Versuch */ }
    finally { W.busy = false; }
  }
  function watchStart() {
    if (W.timer) return;
    W.timer = setInterval(watchTick, W_MS);
    var kick = function () { W.ticks = 0; watchTick(); };
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    window.addEventListener('focus', kick);
  }
  window.addEventListener('hashchange', function () {
    if (/^#join=/.test(location.hash)) { readJoin(); S.jd = null; if (ctl.root && H) draw(); return; } // seit 2.105.0
    if (!/^#org=/.test(location.hash)) return; S.invite = readInvite(); if (ctl.root && H) { draw(); }
  });
  readJoin(); // seit 2.105.0: Beitrittslink sofort übernehmen (auch vor der Anmeldung), Fragment aus der Adresszeile entfernen
  window.TSU_ORG = { text: function (host, key) { H = host; return tr(key); }, mount: mount, saveBox: saveBox, toolInit: toolInit, picker: picker, selected: getSel, fileEntry: fileEntry, saveTemplate: saveTemplate, pending: pendingNew, clearPending: clearNew, inviteNote: inviteNote, inviteText: inviteText, inviteCard: inviteCard, visIndex: visIndex, forget: forget, _crypto: { genEcdh: genEcdh, wrapKeyFor: wrapKeyFor, unwrapKeyWith: unwrapKeyWith, seal: seal, open: open, sealJoin: sealJoin, openJoin: openJoin, joinNew: joinNew, joinLookup: joinLookup, joinFmt: joinFmt } };
  try { document.dispatchEvent(new Event('tsu-org-ready')); } catch (e) { /* ignorieren */ }
})();
