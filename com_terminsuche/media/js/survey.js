/**
 * terminsuche – Umfragen (Frontend der Joomla-Komponente com_terminsuche).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * INTEGRATION: Adressen, API-Endpunkt und Texte kommen aus dem JSON-Block
 * «tsu-config», den die Joomla-Ansicht ausgibt. Ohne Joomla gelten die
 * eingebauten Vorgaben, damit die Datei eigenstaendig lauffaehig bleibt.
 */
const TSU = (function () {
  var d = {
    api: '/index.php?option=com_terminsuche&task=api.form&format=raw',
    apiTermin: '/index.php?option=com_terminsuche&task=api.termin&format=raw',
    mode: 'start',
    pollLinkBase: location.origin + '/',
    formLinkBase: location.origin + '/u/',
    routes: { home: '/', termin: '/', survey: '/', account: '/' },
    texts: null
  };
  try {
    var el = document.getElementById('tsu-config');
    if (el) { var c = JSON.parse(el.textContent); for (var k in c) if (c[k] !== null && c[k] !== undefined) d[k] = c[k]; }
  } catch (e) { /* Vorgaben behalten */ }
  return d;
})();
'use strict';
/* =====================================================================
   terminsuche · Umfragen
   Zero-Knowledge-Modell:
   - Formular: AES-256-GCM mit Zufallsschlüssel K (nur im URL-Fragment).
   - Antworten: hybrid (ephemeres ECDH P-256 → HKDF-SHA-256 → AES-256-GCM)
     mit dem öffentlichen Schlüssel der erstellenden Person. Der private
     Schlüssel steht NUR im Admin-Link. Teilnehmende können daher keine
     fremden Antworten lesen, der Server gar nichts.
   Teilnehmer-Link: …/f/?s=<ID>#<K>
   Admin-Link:      …/f/?s=<ID>#<K>.<D>.<TOKEN>
   ===================================================================== */

/* ---------- i18n ---------- */
const I18N={
de:{betaNotice:'Diese Seite befindet sich im Beta-Test. Feedbacks und Verbesserungsvorschläge können gemeldet werden über das',betaMailLabel:'Kontaktformular',brandPill:'Umfragen',backHome:'Zur Startseite',startBadge:'Anonym · Verschlüsselt · Open Source',startH1:'Eigene Umfrage erstellen. Privat.',
startLede:'Erstelle eine Umfrage wie mit Google Forms – aber Ende-zu-Ende verschlüsselt. Nur du kannst die Antworten lesen. Ohne Konto, ohne Tracking.',
ctaCreate:'Umfrage erstellen',step1:'Fragen zusammenstellen',step2:'Teilnehmer-Link teilen',step3:'Antworten auswerten & als Excel exportieren',featuresTitle:'Alles für eine private Umfrage',featuresIntro:'Vom kurzen Stimmungsbild bis zum ausführlichen Fragebogen – verschlüsselt in deinem Browser.',featureTypesTitle:'Zehn Fragetypen',featureTypesText:'Einfach- und Mehrfachauswahl, Dropdown, Bilder, Skala, Sterne, Datum, Zahl sowie kurze und lange Antworten.',featurePrivateTitle:'Nur du liest die Antworten',featurePrivateText:'Jede Antwort wird mit deinem Schlüssel verschlüsselt. Weder andere Teilnehmende noch der Server können sie lesen.',featureResultsTitle:'Auswerten & nach Excel',featureResultsText:'Übersicht mit Balken und Durchschnitt, einzelne Antworten und Export als Excel-Datei – direkt im Browser.',serverNote:'Zero-Knowledge verschlüsselt – der Server kann deine Daten nicht lesen.',
privacyNote:'Die Schlüssel stehen im Link hinter dem #-Zeichen und werden nie an den Server übertragen. Der Server speichert nur unlesbare, verschlüsselte Daten.',
builderH:'Neue Umfrage',fTitle:'Titel *',fDesc:'Beschreibung (optional)',questionsH:'Fragen',addQuestion:'Frage hinzufügen',fThanks:'Dankestext nach dem Absenden (optional)',
thanksDefault:'Vielen Dank für deine Teilnahme!',fExpire:'Automatische Löschung',e7:'nach 1 Woche',e30:'nach 1 Monat',e90:'nach 3 Monaten',e180:'nach 6 Monaten (Standard)',e365:'nach 1 Jahr',e548:'nach 1,5 Jahren',e730:'nach 2 Jahren',
showRes:'Teilnehmende sehen nach dem Ausfüllen die grafische Auswertung',showResHint:'Es werden nur Diagramme gezeigt (Auswahl-, Skala-, Zahlen- und Datumsfragen) – ohne Namen und ohne Freitexte. Dafür wird bei jeder Antwort eine anonyme, verschlüsselte Kopie dieser Angaben hinterlegt, die alle mit dem Teilnehmer-Link lesen können. Der Server kann sie nicht lesen.',showResAdmin:'Teilnehmende sehen nach dem Ausfüllen die grafische Auswertung',fExpireHint:'Danach werden Umfrage und alle Antworten unwiderruflich vom Server gelöscht.',preview:'Vorschau',create:'Umfrage erstellen',creating:'Wird verschlüsselt …',
t_single:'Einfachauswahl',t_multi:'Mehrfachauswahl',t_dropdown:'Dropdown',t_image:'Bilderauswahl',t_short:'Kurze Antwort',t_long:'Lange Antwort',t_scale:'Skala',t_rating:'Sterne-Bewertung',t_date:'Datum',t_number:'Zahl',
qTitle:'Frage *',qHelp:'Hinweis (optional)',qRequired:'Pflichtfrage',qType:'Fragetyp',optN:'Option {n}',addOption:'+ Option',addImage:'+ Bild',imgPick:'Bild wählen',imgLabel:'Beschriftung (optional)',
allowMulti:'Mehrere Bilder wählbar',scaleFrom:'Von',scaleTo:'Bis',scaleMinLabel:'Beschriftung links (optional)',scaleMaxLabel:'Beschriftung rechts (optional)',ratingMax:'Anzahl Sterne',
numMin:'Minimum (optional)',numMax:'Maximum (optional)',numDecimals:'Dezimalzahlen erlauben',numUnit:'Einheit (optional, z. B. CHF)',moveUp:'Nach oben',moveDown:'Nach unten',duplicate:'Duplizieren',remove:'Entfernen',removeOpt:'Option entfernen',
sizeInfo:'Grösse: {kb} KB von max. {max} KB',previewBanner:'Vorschau – Antworten werden nicht gespeichert.',backToEditor:'← Zurück zum Editor',
linksH:'Deine Umfrage ist bereit',shareL:'Teilnehmer-Link (an alle Teilnehmenden senden):',adminL:'Admin-Link – vertraulich! Nur damit kannst du die Antworten lesen:',
linksWarn:'Wichtig: Speichere den Admin-Link jetzt. Er enthält den einzigen Schlüssel zu den Antworten und kann nicht wiederhergestellt werden – auch nicht von uns.',
copy:'Kopieren',copied:'Kopiert!',downloadLinks:'Links als Textdatei speichern',openAdmin:'Zur Auswertung →',openForm:'Umfrage ansehen',
linksFile:'Umfrage: {title}\n\nTeilnehmer-Link (zum Teilen):\n{share}\n\nAdmin-Link (VERTRAULICH – nur damit lassen sich die Antworten lesen):\n{admin}\n',
fillNote:'Deine Antworten werden in deinem Browser verschlüsselt. Nur die Person, die diese Umfrage erstellt hat, kann sie lesen.',
abuseNote:'Diese Umfrage wurde von einer Drittperson erstellt. Gib hier niemals Passwörter oder Bankdaten ein. Missbrauch melden über das',
choose:'Bitte wählen',submit:'Absenden',sending:'Wird gesendet …',errRequired:'Bitte beantworte diese Frage.',errNumber:'Bitte eine gültige Zahl eingeben.',errInt:'Bitte eine ganze Zahl eingeben.',
errMin:'Mindestens {n}.',errMax:'Höchstens {n}.',errDate:'Bitte ein gültiges Datum wählen.',errForm:'Bitte prüfe die markierten Fragen.',
thanksH:'Antwort gespeichert',another:'Weitere Antwort abgeben',closedH:'Diese Umfrage ist geschlossen.',closedP:'Es können keine Antworten mehr abgegeben werden.',
descEdit:'Beschreibung bearbeiten',descSave:'Beschreibung speichern',descCancel:'Abbrechen',descSaved:'Beschreibung gespeichert.',descEmptyHint:'Leer lassen, um die Beschreibung zu entfernen.',partLinkTitle:'Teilnehmer-Link zum Teilen',partLinkHint:'Diesen Link an alle senden, die abstimmen oder antworten sollen. Er enthält keinen Admin-Zugriff.',partLinkCopy:'Link kopieren',adminH:'Auswertung',responsesLbl:'Antworten',tabSummary:'Übersicht',tabResponses:'Einzelne Antworten',exportExcel:'Excel-Export',refresh:'Aktualisieren',copyShare:'Teilnehmer-Link kopieren',
closeForm:'Umfrage schliessen',reopen:'Wieder öffnen',deleteForm:'Umfrage löschen',newForm:'+ Neue Umfrage',confirmDelete:'Umfrage und alle Antworten endgültig löschen?',confirmDeleteResp:'Diese Antwort endgültig löschen?',
deleted:'Umfrage gelöscht.',respDeleted:'Antwort gelöscht.',statusOpen:'Offen für Antworten',statusClosed:'Geschlossen',expires:'Automatische Löschung am {date}',noResponses:'Noch keine Antworten.',
answered:'{n} von {m} beantwortet',avg:'Durchschnitt',median:'Median',min:'Minimum',max:'Maximum',responseN:'Antwort {n}',received:'eingegangen am {date}',del:'Löschen',
xNr:'Nr.',xDate:'Datum',xQuestion:'Frage',xAnswer:'Antwort',xCount:'Anzahl',xPercent:'Anteil',xSheetResp:'Antworten',xSheetSum:'Übersicht',exported:'Excel-Export erstellt.',
errNet:'Serverfehler – bitte erneut versuchen.',errNotFound:'Umfrage nicht gefunden oder bereits gelöscht.',errKey:'Link unvollständig: Der Schlüssel (#-Teil) fehlt oder ist falsch.',
errForbidden:'Kein Zugriff – der Admin-Link ist ungültig.',errRate:'Zu viele Anfragen – bitte kurz warten.',errTooLarge:'Die Umfrage ist zu gross (zu viele oder zu grosse Bilder).',
errTitle:'Bitte einen Titel eingeben.',errNoQuestions:'Bitte mindestens eine Frage hinzufügen.',errQTitle:'Frage {n}: Bitte den Fragetext eingeben.',errQOptions:'Frage {n}: Bitte mindestens zwei Optionen angeben.',
errQImages:'Frage {n}: Bitte mindestens zwei Bilder hinzufügen.',errScale:'Frage {n}: Ungültiger Bereich.',errImage:'Das Bild konnte nicht gelesen werden.',errClosed:'Die Umfrage ist geschlossen.',
errFull:'Die maximale Anzahl Antworten ist erreicht.',errCrypto:'Dein Browser unterstützt die benötigte Verschlüsselung nicht. Bitte aktualisiere ihn.',leaveWarn:'Nicht gespeicherte Änderungen gehen verloren.',
loading:'Wird geladen und entschlüsselt …',adminHint:'Dieser Admin-Link ist vertraulich. Wer ihn hat, kann alle Antworten lesen und die Umfrage löschen.',
starsOf:'{n} von {m} Sternen',starsAvg:'Ø {v} von {m}',yesSel:'gewählt',footer:'terminsuche · Umfragen · Ende-zu-Ende verschlüsselt',footerPrivacy:'Datenschutz',footerFeatures:'Funktionen',footerGuide:'Anleitung',footerPricing:'Preise',footerImprint:'Impressum',footerTerms:'AGB',footerFaq:'FAQ',footerFeedback:'Feedback',undecryptable:'{n} Antwort(en) konnten nicht entschlüsselt werden und werden ignoriert.',
accBtn:'Anmelden',myAccount:'Konto',accBadge:'Freiwillig · Kostenlos · Du entscheidest',accH:'Konto für deine Admin-Links',
accLede:'Du entscheidest und behältst die Kontrolle: «Ultra-sicher» als Zero-Knowledge-Konto oder «Super-sicher» als Komfort-Konto mit erhöhtem Schweizer Datenschutz. Mit einem Konto gehen deine Admin-Links nicht verloren: Sie werden in deinem Browser verschlüsselt, bevor sie unseren Server erreichen. Passwort vergessen? Je nach Wahl hilft dir dein Ersatzschlüssel aus dem Postfach oder ein Link per E-Mail. Das Konto ist freiwillig.',
accUserOrMail:'E-Mail oder Benutzername',accMail:'E-Mail-Adresse',accMailHint:'Hierhin schicken wir deinen Ersatzschlüssel. Wir speichern die Adresse nicht im Klartext und schreiben dir keine Werbung.',
accTypeQ:'Wie möchtest du dein Konto absichern?',typeMail:'Mit E-Mail',typeMailText:'Anmeldung mit E-Mail. Deinen Ersatzschlüssel bekommst du per Mail – bewahre sie gut auf. Passwort vergessen? Link in der Mail öffnen, neues Passwort setzen.',
typeZk:'Ohne E-Mail',typeZkText:'Anmeldung mit Benutzername. Deinen Ersatzschlüssel notierst du selbst, z. B. ausgedruckt oder im Passwort-Manager.',
typeBoth:'Deine Daten werden immer in deinem Browser verschlüsselt. Ohne E-Mail verlässt dein Schlüssel den Browser nie. Mit E-Mail läuft er einmal kurz über unseren Server, damit wir ihn dir mailen können. Bei «Ultra-sicher» speichern wir ihn dort nicht. Beim Komfort-Konto («Super-sicher», Standard) liegt er verschlüsselt auf dem Server. So ist ein Reset per E-Mail-Link möglich.',
mailOff:'Konten mit E-Mail sind auf diesem Server noch nicht eingerichtet (E-Mail-Versand fehlt).',accPwHintShort:'Mindestens 10 Zeichen.',
errMail:'Bitte eine gültige E-Mail-Adresse eingeben.',errMailTaken:'Für diese E-Mail-Adresse gibt es bereits ein Konto. Passwort vergessen? Öffne den Link in deiner Schlüssel-Mail.',
errMailFailed:'Die E-Mail konnte nicht gesendet werden. Bitte später erneut versuchen.',errMailWait:'Bitte eine Minute warten, bevor du eine weitere E-Mail anforderst.',errMailOff:'Konten mit E-Mail sind auf diesem Server noch nicht verfügbar.',
errBadKey:'Dieser Schlüssel-Link ist ungültig oder wurde durch eine neuere Schlüssel-Mail ersetzt.',
recModeHint:'Konto mit E-Mail: Öffne einfach den Link in deiner Schlüssel-Mail. Oder gib hier E-Mail-Adresse bzw. Benutzername und den Wiederherstellungscode ein.',
verifyOk:'E-Mail-Adresse bestätigt. Danke!',keyPill:'✓ Konto verifiziert',keyH:'Dein Konto ist verifiziert',keyVerified:'Deine E-Mail-Adresse {user} ist bestätigt und dein Schlüssel funktioniert. Du kannst Terminsuche.ch jetzt nutzen – du musst nichts weiter tun.',
keyPwQ:'Nur nötig, wenn du dein Passwort vergessen hast:',keyKeep:'Bewahre die Schlüssel-Mail gut auf: Mit ihrem Link kannst du später jederzeit ein neues Passwort setzen, falls du dein Passwort vergisst.',keyMore:'Passwort vergessen? Neues Passwort setzen',keySave:'Neues Passwort speichern',keyToLogin:'Jetzt anmelden',
verifySent:'Konto erstellt. Wir haben dir die Schlüssel-Mail geschickt – bitte bestätige den Link darin innerhalb von 7 Tagen und bewahre die Mail auf.',regDone:'Konto erstellt. Deine E-Mail-Adresse ist bestätigt. Wir haben dir die Schlüssel-Mail geschickt. Bewahre sie gut auf.',errMailUnverified:'Bitte bestätige zuerst deine E-Mail-Adresse.',
verifyWarn:'Deine E-Mail-Adresse ist noch nicht bestätigt. Öffne den Link in der Schlüssel-Mail. Ohne Bestätigung wird die Adresse nach 7 Tagen wieder freigegeben.',resend:'Schlüssel-Mail erneut senden',resent:'Neue Schlüssel-Mail gesendet. Die alte ist damit ungültig.',
comfortH:'Wie soll sich dein Passwort zurücksetzen lassen?',sliderMax:'Ultra-sicher',sliderComfort:'Super-sicher',sliderMaxSub:'Zero-Knowledge-Konto',sliderComfortSub:'Komfort-Konto',sliderComfortNote:'Wie gewohnt, mit erhöhtem Schweizer Datenschutz',comfortDescMax:'Dein Schlüssel wird in deinem Browser erzeugt und nicht bei uns gespeichert. Damit wir ihn dir per E-Mail zustellen können, läuft er einmal kurz über unseren Server – in diesem Moment könnte der Betreiber ihn theoretisch einsehen. Danach liegt er nur noch in deinem Postfach. Geht die Schlüssel-Mail verloren, kann dein Konto nicht wiederhergestellt werden. Noch strenger ist ein Konto ohne E-Mail: Dort verlässt der Schlüssel deinen Browser nie.',comfortDescComfort:'Dein Schlüssel wird in deinem Browser erzeugt, läuft einmal über unseren Server (für die E-Mail) und wird dort verschlüsselt hinterlegt, solange das Konto besteht. So kannst du dein Passwort jederzeit per E-Mail-Link zurücksetzen. Der Betreiber hat damit aber technisch jederzeit die Möglichkeit, den Schlüssel zu entschlüsseln und deine gespeicherten Admin-Links zu lesen. Empfohlen nur, wenn dir Bequemlichkeit wichtiger ist als maximale Privatsphäre.',forgotMailH:'Per E-Mail zurücksetzen',forgotMailText:'Nur für Komfort-Konten («Super-sicher»): Wir senden dir einen Link zum Zurücksetzen an deine E-Mail-Adresse.',forgotMailBtn:'Link per E-Mail senden',forgotMailSent:'Falls ein Komfort-Konto mit dieser Adresse existiert, haben wir einen Link gesendet.',typeInfoComfort:'Komfort-Konto mit E-Mail («Super-sicher»). Ein Passwort-Reset per E-Mail-Link ist möglich. Dein Schlüssel liegt verschlüsselt auf dem Server. Der Betreiber könnte deine Daten technisch lesen.',modeH:'Sicherheitsstufe',modeToComfort:'Auf «Super-sicher» umstellen',modeToMax:'Auf «Ultra-sicher» umstellen',modeComfortText:'Dein Konto ist «Super-sicher» (Komfort-Konto). Dein Schlüssel liegt verschlüsselt auf dem Server. Du kannst dein Passwort per E-Mail-Link zurücksetzen. Der Betreiber könnte deinen Tresor aber technisch lesen.',modeMaxText:'Dein Konto ist «Ultra-sicher» (Zero-Knowledge-Konto). Wir speichern deinen Schlüssel nicht. Er läuft nur beim Versand der Schlüssel-Mail einmal kurz über unseren Server. Ein Reset per E-Mail-Link ist deshalb nicht möglich. Du brauchst deine Schlüssel-Mail.',confirmToComfort:'Auf «Super-sicher» umstellen? Dein Schlüssel läuft einmal über unseren Server und wird dort verschlüsselt hinterlegt. Der Betreiber könnte deine Admin-Links dadurch technisch lesen. Du erhältst eine neue Schlüssel-Mail.',confirmToMax:'Auf «Ultra-sicher» umstellen? Die hinterlegte Kopie wird gelöscht. Du erhältst eine neue Schlüssel-Mail. Der alte Schlüssel wird ungültig.',modeChanged:'Gespeichert. Wir haben dir eine neue Schlüssel-Mail gesendet.',errComfort:'Komfort-Konten sind auf diesem Server nicht verfügbar.',typeInfoMail:'Zero-Knowledge-Konto mit E-Mail («Ultra-sicher»). Dein Ersatzschlüssel liegt in deinem Postfach. Wir speichern ihn nicht. Er lief nur einmal kurz über unseren Server, um dir die Mail zu senden.',typeInfoZk:'Zero-Knowledge-Konto ohne E-Mail. Dein Ersatzschlüssel ist ein Code. Der Schlüssel verlässt deinen Browser nie. Nicht einmal wir können deine Daten lesen.',
keyMailText:'Schlüssel-Mail gelöscht oder verloren? Fordere eine neue an. Die alte Mail wird dabei ungültig.',keyMailBtn:'Neue Schlüssel-Mail senden',
accLogin:'Anmelden',accRegister:'Konto erstellen',accRecover:'Passwort vergessen',accUser:'Benutzername',accUserHint:'3–40 Zeichen: Kleinbuchstaben, Zahlen, Punkt, Unterstrich, Bindestrich. Keine E-Mail-Adresse nötig.',
accPw:'Passwort',accPw2:'Passwort wiederholen',accPwHint:'Mindestens 10 Zeichen. Wir können es nicht zurücksetzen. Das kannst nur du mit deinem Wiederherstellungscode.',accPwHintC:'Mindestens 10 Zeichen. Falls du es vergisst, kannst du es per E-Mail-Link zurücksetzen.',accPwHintM:'Mindestens 10 Zeichen. Wir können es nicht zurücksetzen. Falls du es vergisst, brauchst du den Link aus deiner Schlüssel-Mail.',accCode:'Wiederherstellungscode',accNewPw:'Neues Passwort',
accWorking:'Wird verschlüsselt …',accPending:'Nach der Anmeldung wird «{title}» in deinem Konto gespeichert.',
recH:'Dein Wiederherstellungscode',recText:'Mit diesem Code kannst du ein neues Passwort setzen, falls du deines vergisst. Er wird nur jetzt angezeigt. Bewahre ihn sicher auf (z. B. ausgedruckt oder im Passwort-Manager).',
recDownload:'Als Textdatei speichern',recConfirm:'Ich habe den Code sicher aufbewahrt.',recContinue:'Weiter',
recFile:'terminsuche · Umfragen – Wiederherstellungscode\n\nBenutzername: {user}\nCode: {code}\n\nMit diesem Code kannst du auf {host}/konto unter «Passwort vergessen» ein neues Passwort setzen.\n',
myForms:'Letzte Umfragen und Terminsuchen',noForms:'Noch nichts gespeichert. Neue Umfragen und Terminsuchen werden beim Erstellen hier abgelegt – bestehende kannst du unten per Admin-Link hinzufügen.',kindSurvey:'Umfrage',kindTermin:'Terminsuche',openTermin:'Verwalten →',newTermin:'+ Neue Terminsuche',addedOn:'hinzugefügt am {date}',addLinkH:'Bestehende Umfrage oder Terminsuche hinzufügen',addLinkHint:'Füge den vertraulichen Admin-Link ein. Der Link wird nur in deinem verschlüsselten Tresor gespeichert – der Server sieht ihn nie.',addLinkPh:'https://terminsuche.ch/?p=…#…',addLinkBtn:'Hinzufügen',errLinkFormat:'Das ist kein gültiger Admin-Link (Teilnehmer-Links reichen nicht).',addedAcc:'Zum Konto hinzugefügt.',addLinkAfterLogin:'Melde dich an oder erstelle ein Konto – der Link wird danach gespeichert.',createdOn:'erstellt am {date}',expired:'abgelaufen',expiresOn:'Löschung am {date}',openResults:'Auswertung öffnen',removeFromList:'Aus Liste entfernen',
confirmRemove:'Nur aus deiner Liste entfernen? Die Umfrage selbst bleibt bestehen – ohne Admin-Link kommst du aber nicht mehr an die Antworten.',
logout:'Abmelden',accSettings:'Konto-Einstellungen',dashTabForms:'Umfragen',dashTabOrg:'Organisation',dashTabSet:'Mein Konto',billH:'Abrechnung und Belege',billIntro:'Rechnungen und Quittungen deiner Lizenz, jederzeit als PDF abrufbar.',billLoad:'Belege werden geladen …',billNone:'Noch keine Rechnungen vorhanden.',billErr:'Die Belege konnten gerade nicht geladen werden. Bitte später erneut versuchen.',billDlErr:'Der Beleg konnte nicht heruntergeladen werden. Bitte später erneut versuchen.',billInv:'Rechnung',billRec:'Quittung',billPaid:'Bezahlt',billOpen:'Offen',billReview:'In Prüfung',billNew:'Neue Lizenz',billRenewal:'Verlängerung',billSeats:'Zusätzliche Konten',billRetry:'Erneut laden',billFor:'Zeitraum',billManual:'Kostenlos ausgestellte Lizenz',billFree:'Kostenlos',billLicDoc:'Lizenzbeleg',licH:'Lizenz',licIntro:'Dein Lizenzschlüssel und der Stand deiner Lizenz. Der Schlüssel liegt verschlüsselt in deinem Konto.',licKey:'Lizenzschlüssel',licShow:'Anzeigen',licHide:'Verbergen',licPlan:'Lizenz',licSeats:'Konten',licUntil:'Gültig bis',licUnl:'unbefristet',licStActive:'Aktiv',licStGrace:'Nachfrist',licStExpired:'Abgelaufen',licStPending:'Zahlung ausstehend',licStBlocked:'Gesperrt',licNone:'In diesem Konto ist noch kein Lizenzschlüssel gespeichert. Gib deinen Schlüssel ein, um Lizenz und Belege hier zu sehen.',licSave:'Im Konto speichern',licBad:'Dieser Schlüssel wurde nicht gefunden.',licSaveErr:'Der Schlüssel konnte nicht im Konto gespeichert werden. Bitte später erneut versuchen.',licSaved:'Lizenzschlüssel im Konto gespeichert.',licNet:'Die Lizenzdaten konnten gerade nicht geladen werden.',changePw:'Passwort ändern',deleteAcc:'Konto löschen',deleteAccHint:'Löscht nur dein Konto und die darin gespeicherten Admin-Links. Deine Umfragen und Terminsuchen bleiben bestehen, bis sie automatisch gelöscht werden.',confirmDeleteAcc:'Konto endgültig löschen? Deine Umfragen bleiben bestehen, aber die gespeicherten Admin-Links sind weg.',
accDeleted:'Konto gelöscht.',pwChanged:'Passwort geändert.',savedAcc:'Im Konto gespeichert.',savedInAcc:'✓ Der Admin-Link ist in deinem Konto «{user}» gespeichert.',
accOffer:'Tipp: Speichere den Admin-Link in einem freiwilligen Konto – dann geht er nicht verloren.',saveToAcc:'Im Konto speichern',
errLogin:'Anmeldedaten falsch.',errRecCode:'Benutzername oder Wiederherstellungscode falsch.',errUser:'Ungültiger Benutzername (3–40 Zeichen: a–z, 0–9, . _ -).',
errPwShort:'Das Passwort muss mindestens 10 Zeichen lang sein.',errPwMatch:'Die Passwörter stimmen nicht überein.',errTaken:'Dieser Benutzername ist bereits vergeben.',
errLocked:'Zu viele Fehlversuche – das Konto ist 15 Minuten gesperrt.',errCodeFmt:'Der Code besteht aus 32 Zeichen (A–Z, 2–7).',
accReload:'Aus Sicherheitsgründen bleibst du nur angemeldet, bis du diese Seite neu lädst oder schliesst.'},
ch:{betaNotice:'Die Site isch im Beta-Test. Feedback und Verbesserigsvorschläg chönd gmäldet werde übers',betaMailLabel:'Kontaktformular',brandPill:'Umfrage',backHome:'Zur Startsiite',startBadge:'Anonym · Verschlüsslet · Open Source',startH1:'Eigeti Umfrag erstelle. Privat.',
startLede:'Mach e Umfrag wie mit Google Forms – aber Ände-zu-Ände verschlüsslet. Nur du chasch d Antworte läse. Ohni Konto, ohni Tracking.',
ctaCreate:'Umfrag erstelle',step1:'Frage zämestelle',step2:'Teilnehmer-Link teile',step3:'Antworte uswärte & als Excel exportiere',featuresTitle:'Alles für e privati Umfrag',featuresIntro:'Vom churze Stimmigsbild bis zum usfüehrliche Fragebogen – verschlüsslet i dim Browser.',featureTypesTitle:'Zäh Frageart',featureTypesText:'Eifach- und Mehrfachuswahl, Dropdown, Bilder, Skala, Stärn, Datum, Zahl und churzi und langi Antworte.',featurePrivateTitle:'Nur du liesch d Antworte',featurePrivateText:'Jedi Antwort wird mit dim Schlüssel verschlüsslet. Weder anderi Teilnähmendi no de Server chönd si läse.',featureResultsTitle:'Uswärte & nach Excel',featureResultsText:'Übersicht mit Balke und Durchschnitt, einzelni Antworte und Export als Excel-Datei – direkt im Browser.',serverNote:'Zero-Knowledge verschlüsslet – de Server cha dini Date nöd läse.',
privacyNote:'D Schlüssel sind im Link hinderem #-Zeiche und gönd nie zum Server. De Server speicheret nur unläsbari, verschlüssleti Date.',
builderH:'Neui Umfrag',fTitle:'Titel *',fDesc:'Beschriibig (optional)',questionsH:'Frage',addQuestion:'Frag dezuetue',fThanks:'Dankestext nach em Abschicke (optional)',
thanksDefault:'Merci viumal für dini Teilnahm!',fExpire:'Automatischs Lösche',e7:'nach 1 Wuche',e30:'nach 1 Monet',e90:'nach 3 Mönet',e180:'nach 6 Mönet (Standard)',e365:'nach 1 Jahr',e548:'nach 1,5 Jahr',e730:'nach 2 Jahr',
showRes:'Teilnehmendi gsehnd nach em Uusfülle d grafisch Uuswärtig',showResHint:'Es werded nume Diagramm zeigt (Uuswahl-, Skala-, Zahle- und Datumsfrage) – ohni Name und ohni Frei-Text. Dezue wird bi jedere Antwort e anonymi, verschlüsslet Kopie vo dene Aagabe hinterlegt, wo alli mit em Teilnehmer-Link chönd läse. De Server cha sie nöd läse.',showResAdmin:'Teilnehmendi gsehnd nach em Uusfülle d grafisch Uuswärtig',fExpireHint:'Denn werded d Umfrag und alli Antworte unwiderrueflich vom Server glöscht.',preview:'Vorschau',create:'Umfrag erstelle',creating:'Wird verschlüsslet …',
t_single:'Eifachuswahl',t_multi:'Mehrfachuswahl',t_dropdown:'Dropdown',t_image:'Bilderuswahl',t_short:'Churzi Antwort',t_long:'Langi Antwort',t_scale:'Skala',t_rating:'Stärnli-Bewärtig',t_date:'Datum',t_number:'Zahl',
qTitle:'Frag *',qHelp:'Hiwiis (optional)',qRequired:'Pflichtfrag',qType:'Fragetyp',optN:'Option {n}',addOption:'+ Option',addImage:'+ Bild',imgPick:'Bild uswähle',imgLabel:'Beschriftig (optional)',
allowMulti:'Mehreri Bilder wählbar',scaleFrom:'Vo',scaleTo:'Bis',scaleMinLabel:'Beschriftig links (optional)',scaleMaxLabel:'Beschriftig rächts (optional)',ratingMax:'Aazahl Stärnli',
numMin:'Minimum (optional)',numMax:'Maximum (optional)',numDecimals:'Dezimalzahle erlaube',numUnit:'Iiheit (optional, z. B. CHF)',moveUp:'Uufe',moveDown:'Abe',duplicate:'Dupliziere',remove:'Entferne',removeOpt:'Option entferne',
sizeInfo:'Grössi: {kb} KB vo max. {max} KB',previewBanner:'Vorschau – Antworte werded nöd gspeicheret.',backToEditor:'← Zrugg zum Editor',
linksH:'Dini Umfrag isch parat',shareL:'Teilnehmer-Link (a alli Teilnähmende schicke):',adminL:'Admin-Link – vertraulich! Nur demit chasch d Antworte läse:',
linksWarn:'Wichtig: Speicher de Admin-Link jetzt. Er enthaltet de einzig Schlüssel zu de Antworte und cha nöd wiederhergstellt werde – au nöd vo üs.',
copy:'Kopiere',copied:'Kopiert!',downloadLinks:'Links als Textdatei speichere',openAdmin:'Zur Uswärtig →',openForm:'Umfrag aaluege',
linksFile:'Umfrag: {title}\n\nTeilnehmer-Link (zum Teile):\n{share}\n\nAdmin-Link (VERTRAULICH – nur demit chönd d Antworte gläse werde):\n{admin}\n',
fillNote:'Dini Antworte werded i dim Browser verschlüsslet. Nur d Person, wo die Umfrag erstellt het, cha si läse.',
abuseNote:'Die Umfrag isch vonere Drittperson erstellt worde. Gib da nie Passwörter oder Bankdate ii. Missbruuch mälde übers',
choose:'Bitte wähle',submit:'Abschicke',sending:'Wird gschickt …',errRequired:'Bitte beantwort die Frag.',errNumber:'Bitte e gültigi Zahl iigäh.',errInt:'Bitte e ganzi Zahl iigäh.',
errMin:'Mindeschtens {n}.',errMax:'Höchschtens {n}.',errDate:'Bitte es gültigs Datum wähle.',errForm:'Bitte prüef di markierte Frage.',
thanksH:'Antwort gspeicheret',another:'No e Antwort abgäh',closedH:'Die Umfrag isch gschlosse.',closedP:'Mer cha kei Antworte meh abgäh.',
descEdit:'Beschriibig bearbeite',descSave:'Beschriibig speichere',descCancel:'Abbräche',descSaved:'Beschriibig gspeicheret.',descEmptyHint:'Leer loh, zum d Beschriibig entferne.',partLinkTitle:'Teilnehmer-Link zum Teile',partLinkHint:'Dä Link a alli schicke, wo abstimme oder antworte söled. Er het kein Admin-Zuegriff.',partLinkCopy:'Link kopiere',adminH:'Uswärtig',responsesLbl:'Antworte',tabSummary:'Übersicht',tabResponses:'Einzelni Antworte',exportExcel:'Excel-Export',refresh:'Aktualisiere',copyShare:'Teilnehmer-Link kopiere',
closeForm:'Umfrag schliesse',reopen:'Wieder öffne',deleteForm:'Umfrag lösche',newForm:'+ Neui Umfrag',confirmDelete:'Umfrag und alli Antworte definitiv lösche?',confirmDeleteResp:'Die Antwort definitiv lösche?',
deleted:'Umfrag glöscht.',respDeleted:'Antwort glöscht.',statusOpen:'Offe für Antworte',statusClosed:'Gschlosse',expires:'Wird am {date} automatisch glöscht',noResponses:'No kei Antworte.',
answered:'{n} vo {m} beantwortet',avg:'Durchschnitt',median:'Median',min:'Minimum',max:'Maximum',responseN:'Antwort {n}',received:'iigange am {date}',del:'Lösche',
xNr:'Nr.',xDate:'Datum',xQuestion:'Frag',xAnswer:'Antwort',xCount:'Aazahl',xPercent:'Aateil',xSheetResp:'Antworte',xSheetSum:'Übersicht',exported:'Excel-Export erstellt.',
errNet:'Serverfähler – bitte nomal probiere.',errNotFound:'Umfrag nöd gfunde oder scho glöscht.',errKey:'Link unvollständig: De Schlüssel (#-Teil) fählt oder isch falsch.',
errForbidden:'Kei Zuegriff – de Admin-Link isch ungültig.',errRate:'Z vill Aafrage – bitte churz warte.',errTooLarge:'D Umfrag isch z gross (z vill oder z grossi Bilder).',
errTitle:'Bitte en Titel iigäh.',errNoQuestions:'Bitte mindeschtens ei Frag dezuetue.',errQTitle:'Frag {n}: Bitte de Fragetext iigäh.',errQOptions:'Frag {n}: Bitte mindeschtens zwei Optione aagäh.',
errQImages:'Frag {n}: Bitte mindeschtens zwei Bilder dezuetue.',errScale:'Frag {n}: Ungültige Bereich.',errImage:'S Bild het nöd chöne gläse werde.',errClosed:'D Umfrag isch gschlosse.',
errFull:'Di maximal Aazahl Antworte isch erreicht.',errCrypto:'Din Browser unterstützt di nötig Verschlüsslig nöd. Bitte aktualisier en.',leaveWarn:'Nöd gspeicheret Änderige gönd verlore.',
loading:'Wird glade und entschlüsslet …',adminHint:'De Admin-Link isch vertraulich. Wär en het, cha alli Antworte läse und d Umfrag lösche.',
starsOf:'{n} vo {m} Stärnli',starsAvg:'Ø {v} vo {m}',yesSel:'gwählt',footer:'terminsuche · Umfrage · Ände-zu-Ände verschlüsslet',footerPrivacy:'Datenschutz',footerFeatures:'Funktione',footerGuide:'Aaleitig',footerPricing:'Priise',footerImprint:'Impressum',footerTerms:'AGB',footerFaq:'FAQ',footerFeedback:'Feedback',undecryptable:'{n} Antwort(e) händ nöd chöne entschlüsslet werde und werded ignoriert.',
accBtn:'Aamälde',myAccount:'Konto',accBadge:'Freiwillig · Gratis · Du entscheidisch',accH:'Konto für dini Admin-Links',
accLede:'Du entscheidisch und behaltsch d Kontrolle: «Ultra-sicher» als Zero-Knowledge-Konto oder «Super-sicher» als Komfort-Konto mit erhöhtem Schwiizer Datenschutz. Mit eme Konto gönd dini Admin-Links nöd verlore: Si werded i dim Browser verschlüsslet, bevor s zu eusem Server chömed. Passwort vergässe? Je nach Wahl hilft dir din Ersatzschlüssel us em Postfach oder en Link per E-Mail. S Konto isch freiwillig.',
accUserOrMail:'E-Mail oder Benutzername',accMail:'E-Mail-Adrässe',accMailHint:'Da drah schicked mir din Ersatzschlüssel. Mir speichered d Adrässe nöd im Klartext und schicked dir kei Wärbig.',
accTypeQ:'Wie wotsch dis Konto absichere?',typeMail:'Mit E-Mail',typeMailText:'Aamälde mit E-Mail. Din Ersatzschlüssel überchunnsch per Mail – bhalt si guet. Passwort vergässe? Link i de Mail ufmache, neus Passwort setze.',
typeZk:'Ohni E-Mail',typeZkText:'Aamälde mit Benutzername. Din Ersatzschlüssel notiersch sälber, z. B. uusdruckt oder im Passwort-Manager.',
typeBoth:'Dini Date werded immer i dim Browser verschlüsslet. Ohni E-Mail verlaat din Schlüssel de Browser nie. Mit E-Mail louft er einisch churz über eusen Server, damit mir en dir chönd maile. Bi «Ultra-sicher» speichered mir en det nöd. Bim Komfort-Konto («Super-sicher», Standard) liit er verschlüsslet uf em Server. So isch en Reset per E-Mail-Link möglich.',
mailOff:'Konte mit E-Mail sind uf dem Server no nöd iigrichtet (E-Mail-Versand fehlt).',accPwHintShort:'Mindeschtens 10 Zeiche.',
errMail:'Bitte e gültigi E-Mail-Adrässe iigäh.',errMailTaken:'Für die E-Mail-Adrässe gits scho es Konto. Passwort vergässe? Mach de Link i dinere Schlüssel-Mail uf.',
errMailFailed:'D E-Mail het nöd chöne gschickt werde. Bitte spöter nomal probiere.',errMailWait:'Bitte e Minute warte, bevor du e wiiteri E-Mail aaforderisch.',errMailOff:'Konte mit E-Mail sind uf dem Server no nöd verfüegbar.',
errBadKey:'De Schlüssel-Link isch ungültig oder dur e neueri Schlüssel-Mail ersetzt worde.',
recModeHint:'Konto mit E-Mail: Mach eifach de Link i dinere Schlüssel-Mail uf. Oder gib da E-Mail-Adrässe bzw. Benutzername und de Widerherstelligscode ii.',
verifyOk:'E-Mail-Adrässe bestätigt. Merci!',keyPill:'✓ Konto verifiziert',keyH:'Din Konto isch verifiziert',keyVerified:'Dini E-Mail-Adrässe {user} isch bestätigt und din Schlüssel funktioniert. Du chasch Terminsuche.ch jetzt bruuche – du muesch nüt witers mache.',
keyPwQ:'Nur nötig, wenn du dis Passwort vergässe hesch:',keyKeep:'Bhalt d Schlüssel-Mail guet: Mit irem Link chasch spöter jederziit es neus Passwort setze, falls du dis Passwort vergisch.',keyMore:'Passwort vergässe? Neus Passwort setze',keySave:'Neus Passwort speichere',keyToLogin:'Jetzt aamälde',
verifySent:'Konto erstellt. Mir händ dir d Schlüssel-Mail gschickt – bitte bestätig de Link drin innerhalb vo 7 Täg und bhalt d Mail.',regDone:'Konto erstellt. Dini E-Mail-Adrässe isch bestätigt. Mir händ dir d Schlüssel-Mail gschickt. Bhalt si guet uf.',errMailUnverified:'Bitte bestätig zerscht dini E-Mail-Adrässe.',
verifyWarn:'Dini E-Mail-Adrässe isch no nöd bestätigt. Mach de Link i de Schlüssel-Mail uf. Ohni Bestätigung wird d Adrässe nach 7 Täg wieder freigäh.',resend:'Schlüssel-Mail nomal schicke',resent:'Neui Schlüssel-Mail gschickt. Di alt isch demit ungültig.',
comfortH:'Wie söll sich dis Passwort zrugsetze lah?',sliderMax:'Ultra-sicher',sliderComfort:'Super-sicher',sliderMaxSub:'Zero-Knowledge-Konto',sliderComfortSub:'Komfort-Konto',sliderComfortNote:'Wie gwohnt, mit erhöhtem Schwiizer Datenschutz',comfortDescMax:'Din Schlüssel wird i dim Browser erzüügt und nöd bi eus gspeicheret. Damit mir en dir per E-Mail chönd zuestelle, louft er einisch churz über eusen Server – i dem Momänt chönnt de Betreiber en theoretisch ischaue. Danach liit er nur no i dim Postfach. Wenn d Schlüssel-Mail verlore gaht, chan s Konto nöd wiederhergstellt werde. Na strenger isch es Konto ohni E-Mail: Det verlaat de Schlüssel din Browser nie.',comfortDescComfort:'Din Schlüssel wird i dim Browser erzüügt, louft einisch über eusen Server (für d E-Mail) und wird det verschlüsslet hinterlegt, solangs s Konto git. So chasch dis Passwort jederziit per E-Mail-Link zrugsetze. De Betreiber het demit aber technisch jederziit d Möglichkeit, de Schlüssel z entschlüssle und dini gspeichereti Admin-Links z läse. Nur empfohle, wenn dir Bequemlichkeit wichtiger isch als maximali Privatsphäre.',forgotMailH:'Per E-Mail zrugsetze',forgotMailText:'Nur für Komfort-Konte («Super-sicher»): Mir schicked dir en Link zum Zrugsetze a dini E-Mail-Adrässe.',forgotMailBtn:'Link per E-Mail schicke',forgotMailSent:'Falls es Komfort-Konto mit dere Adrässe git, händ mir en Link gschickt.',typeInfoComfort:'Komfort-Konto mit E-Mail («Super-sicher»). En Passwort-Reset per E-Mail-Link isch möglich. Din Schlüssel liit verschlüsslet uf em Server. De Betreiber chönnt dini Date technisch läse.',modeH:'Sicherheitsstufe',modeToComfort:'Uf «Super-sicher» umstelle',modeToMax:'Uf «Ultra-sicher» umstelle',modeComfortText:'Dis Konto isch «Super-sicher» (Komfort-Konto). Din Schlüssel liit verschlüsslet uf em Server. Du chasch dis Passwort per E-Mail-Link zrugsetze. De Betreiber chönnt din Tresor aber technisch läse.',modeMaxText:'Dis Konto isch «Ultra-sicher» (Zero-Knowledge-Konto). Mir speicheret din Schlüssel nöd. Er louft nur bim Versand vo de Schlüssel-Mail einisch churz über eusen Server. En Reset per E-Mail-Link isch drum nöd möglich. Du bruchsch dini Schlüssel-Mail.',confirmToComfort:'Uf «Super-sicher» umstelle? Din Schlüssel louft einisch über eusen Server und wird det verschlüsslet hinterlegt. De Betreiber chönnt dini Admin-Links demit technisch läse. Du überchunnsch e neui Schlüssel-Mail.',confirmToMax:'Uf «Ultra-sicher» umstelle? D hinterlegti Kopie wird glöscht. Du überchunnsch e neui Schlüssel-Mail. De alt Schlüssel wird ungültig.',modeChanged:'Gspeicheret. Mir händ dir e neui Schlüssel-Mail gschickt.',errComfort:'Komfort-Konte sind uf dem Server nöd verfüegbar.',typeInfoMail:'Zero-Knowledge-Konto mit E-Mail («Ultra-sicher»). Din Ersatzschlüssel isch i dim Postfach. Mir speicheret en nöd. Er isch nur einisch churz über eusen Server glaufe, zum dir d Mail z schicke.',typeInfoZk:'Zero-Knowledge-Konto ohni E-Mail. Din Ersatzschlüssel isch en Code. De Schlüssel verlaat din Browser nie. Nöd emal mir chönd dini Date läse.',
keyMailText:'Schlüssel-Mail glöscht oder verlore? Forder e neui aa. Di alt Mail wird debii ungültig.',keyMailBtn:'Neui Schlüssel-Mail schicke',
accLogin:'Aamälde',accRegister:'Konto erstelle',accRecover:'Passwort vergässe',accUser:'Benutzername',accUserHint:'3–40 Zeiche: Chliibuechstabe, Zahle, Punkt, Understrich, Bindestrich. Kei E-Mail-Adrässe nötig.',
accPw:'Passwort',accPw2:'Passwort widerhole',accPwHint:'Mindeschtens 10 Zeiche. Mir chönd s nöd zruggsetze. Das chasch nume du mit dim Widerherstelligscode.',accPwHintC:'Mindeschtens 10 Zeiche. Falls du s vergissisch, chasch es per E-Mail-Link zruggsetze.',accPwHintM:'Mindeschtens 10 Zeiche. Mir chönd s nöd zruggsetze. Falls du s vergissisch, bruchsch de Link us dinere Schlüssel-Mail.',accCode:'Widerherstelligscode',accNewPw:'Neus Passwort',
accWorking:'Wird verschlüsslet …',accPending:'Nach em Aamälde wird «{title}» i dim Konto gspeicheret.',
recH:'Din Widerherstelligscode',recText:'Mit dem Code chasch es neus Passwort setze, falls du dis vergisch. Er wird nur jetzt aazeigt. Bhalt en sicher uf (z. B. usdruckt oder im Passwort-Manager).',
recDownload:'Als Textdatei speichere',recConfirm:'Ich ha de Code sicher ufbhalte.',recContinue:'Wiiter',
recFile:'terminsuche · Umfrage – Widerherstelligscode\n\nBenutzername: {user}\nCode: {code}\n\nMit dem Code chasch uf {host}/konto under «Passwort vergässe» es neus Passwort setze.\n',
myForms:'Letschti Umfrage und Terminsuechine',noForms:'No nüt gspeicheret. Neui Umfrage und Terminsuechine landed bim Erstelle automatisch da – bestehendi chasch unde per Admin-Link dezuefüege.',kindSurvey:'Umfrag',kindTermin:'Terminsuechi',openTermin:'Verwalte →',newTermin:'+ Neui Terminsuechi',addedOn:'dezuegfüegt am {date}',addLinkH:'Bestehendi Umfrag oder Terminsuechi dezuefüege',addLinkHint:'Füeg de vertrouliche Admin-Link ii. De Link wird nur i dim verschlüsslete Tresor gspeicheret – de Server gseht en nie.',addLinkPh:'https://terminsuche.ch/?p=…#…',addLinkBtn:'Dezuefüege',errLinkFormat:'Das isch kei gültige Admin-Link (Teilnehmer-Links länged nöd).',addedAcc:'Zum Konto dezuegfüegt.',addLinkAfterLogin:'Meld di aa oder erstell es Konto – de Link wird nachane gspeicheret.',createdOn:'erstellt am {date}',expired:'abgloffe',expiresOn:'Wird am {date} glöscht',openResults:'Uswärtig öffne',removeFromList:'Us de Lischte entferne',
confirmRemove:'Nur us dinere Lischte entferne? D Umfrag sälber bliibt – ohni Admin-Link chunsch aber nüme a d Antworte.',
logout:'Abmälde',accSettings:'Konto-Iistellige',dashTabForms:'Umfrage',dashTabOrg:'Organisation',dashTabSet:'Mis Konto',billH:'Abrächnig und Beleg',billIntro:'Rächnige und Quittige vo diire Lizänz, jedrzyt als PDF abrufbar.',billLoad:'Beleg wärde glade …',billNone:'No kei Rächnige vorhande.',billErr:'D Beleg hend grad nöd chönne glade werde. Bitte spöter nomal probiere.',billDlErr:'De Beleg het nöd chönne abegladen werde. Bitte spöter nomal probiere.',billInv:'Rächnig',billRec:'Quittig',billPaid:'Zahlt',billOpen:'Offe',billReview:'In Prüefig',billNew:'Neui Lizänz',billRenewal:'Verlängerig',billSeats:'Zuesätzlichi Konte',billRetry:'Nomal lade',billFor:'Zytrum',billManual:'Gratis usgstellti Lizänz',billFree:'Gratis',billLicDoc:'Lizänzbeleg',licH:'Lizänz',licIntro:'Din Lizänzschlüssel und de Stand vo dinere Lizänz. De Schlüssel isch verschlüsslet i dim Konto gspeicheret.',licKey:'Lizänzschlüssel',licShow:'Aazeige',licHide:'Verstecke',licPlan:'Lizänz',licSeats:'Konte',licUntil:'Gültig bis',licUnl:'unbefristet',licStActive:'Aktiv',licStGrace:'Nachfrischt',licStExpired:'Abgloffe',licStPending:'Zahlig usstehend',licStBlocked:'Gsperrt',licNone:'I dem Konto isch no kein Lizänzschlüssel gspeicheret. Gib din Schlüssel ii, zum d Lizänz und d Beleg do z gseh.',licSave:'Im Konto speichere',licBad:'De Schlüssel isch nöd gfunde worde.',licSaveErr:'De Schlüssel het nöd chönne im Konto gspeicheret werde. Bitte spöter nomal probiere.',licSaved:'Lizänzschlüssel im Konto gspeicheret.',licNet:'D Lizänzdate hend grad nöd chönne glade werde.',changePw:'Passwort ändere',deleteAcc:'Konto lösche',deleteAccHint:'Löscht nume dis Konto und di drin gspeicherete Admin-Links. Dini Umfrage und Terminsuechine bliibed, bis si automatisch glöscht wärded.',confirmDeleteAcc:'Konto definitiv lösche? Dini Umfrage bliibed, aber di gspeicherete Admin-Links sind weg.',
accDeleted:'Konto glöscht.',pwChanged:'Passwort gänderet.',savedAcc:'Im Konto gspeicheret.',savedInAcc:'✓ De Admin-Link isch i dim Konto «{user}» gspeicheret.',
accOffer:'Tipp: Speicher de Admin-Link imene freiwillige Konto – denn gaht er nöd verlore.',saveToAcc:'Im Konto speichere',
errLogin:'Aamäldedate falsch.',errRecCode:'Benutzername oder Widerherstelligscode falsch.',errUser:'Ungültige Benutzername (3–40 Zeiche: a–z, 0–9, . _ -).',
errPwShort:'S Passwort mues mindeschtens 10 Zeiche lang sii.',errPwMatch:'D Passwörter stimmed nöd überii.',errTaken:'De Benutzername isch scho vergäh.',
errLocked:'Z vill Fählversüech – s Konto isch 15 Minute gsperrt.',errCodeFmt:'De Code bestaht us 32 Zeiche (A–Z, 2–7).',
accReload:'Us Sicherheitsgründ bliibsch nur aagmäldet, bis du die Siite nöi ladsch oder schliessisch.'}
};
/* seit 2.99.0: Entwürfe */
/* seit 2.139.3: Rückfrage beim Hinzufügen eines Admin-Links, wenn schon einer gespeichert ist */
Object.assign(I18N.de,{"addReplaceQ": "Für «{title}» ist bereits ein Admin-Link in deinem Konto gespeichert. Durch den neuen Link ersetzen?", "addReplaceOk": "Ersetzen", "addKept": "Der gespeicherte Admin-Link bleibt unverändert."});
Object.assign(I18N.ch,{"addReplaceQ": "Für «{title}» isch scho en Admin-Link i dim Konto gspeicheret. Dur de nöi Link ersetze?", "addReplaceOk": "Ersetze", "addKept": "De gspeicheret Admin-Link blibt glich."});
/* Seit 2.140.0: Konto per E-Mail-Bestätigung löschen (de/ch stehen wie die übrigen Texte hier und in media/i18n/survey.<Sprache>.json) */
Object.assign(I18N.de,{"delMailH": "Kein Zugriff mehr auf dein Konto?", "delMailText": "Hast du Passwort und Ersatzschlüssel verloren? Dann kannst du dein Konto per E-Mail-Bestätigung löschen und danach mit derselben Adresse ein neues Konto erstellen. Gelöscht werden das Konto, die Passkeys und die gespeicherten Admin-Links.", "delMailBtn": "Löschlink per E-Mail senden", "delMailSent": "Falls ein Konto mit dieser Adresse existiert, haben wir dir einen Link gesendet. Er ist eine Stunde gültig. Prüfe auch den Spam-Ordner. Nach der Registrierung und zwischen zwei Mails gilt eine Wartezeit von 60 Sekunden.", "delPill": "Konto löschen", "delH": "Konto endgültig löschen?", "delText": "Du löschst das Konto {user}. Dabei werden das Konto, alle Passkeys und die im Konto gespeicherten Admin-Links endgültig gelöscht. Das lässt sich nicht rückgängig machen.", "delText2": "Deine Umfragen und Terminsuchen bleiben bis zu ihrem Ablauf bestehen. Du kannst sie aber nicht mehr verwalten, weil die Admin-Links mit dem Konto verschwinden. Auch eine eingerichtete Zwei-Faktor-Anmeldung wird gelöscht.", "delOk": "Ich verstehe, dass die Löschung endgültig ist.", "delGo": "Konto und Passkeys endgültig löschen", "delCancel": "Abbrechen", "delWorking": "Wird gelöscht …", "delDoneH": "Konto gelöscht", "delDoneText": "Dein Konto und deine Passkeys sind gelöscht. Du kannst jetzt mit derselben E-Mail-Adresse ein neues Konto erstellen.", "delDoneBtn": "Neues Konto erstellen", "delBad": "Dieser Löschlink ist ungültig oder abgelaufen. Fordere unter «Passwort vergessen» einen neuen an.", "delOrgAdmin": "Dieses Konto ist Admin einer Organisation und kann deshalb nicht per E-Mail gelöscht werden. Bitte melde dich bei uns.", "delWait": "Bitte warte noch {s} Sekunden. Nach der Registrierung und zwischen zwei Mails gilt eine Wartezeit von 60 Sekunden."});
Object.assign(I18N.ch,{"delMailH": "Kein Zuegriff meh uf dis Konto?", "delMailText": "Häsch s Passwort und de Ersatzschlüssel verlore? Denn chasch dis Konto per E-Mail-Bestätigung lösche und nachher mit dere glichlige Adrässe es neus Konto erstelle. Glöscht wärded s Konto, d Passkeys und d gspeichereti Admin-Links.", "delMailBtn": "Löschlink per E-Mail schicke", "delMailSent": "Falls es Konto mit dere Adrässe git, händ mir dir en Link gschickt. Er isch en Stund gültig. Lueg au im Spam-Ordner. Nach de Registrierig und zwüsche zwei Mails gilt e Wartizit vo 60 Sekunde.", "delPill": "Konto lösche", "delH": "Konto endgültig lösche?", "delText": "Du löschisch s Konto {user}. Debii wärded s Konto, alli Passkeys und d im Konto gspeichereti Admin-Links endgültig glöscht. Das cha nöd rückgängig gmacht wärde.", "delText2": "Dini Umfrage und Terminsuechi blibed bis zum Ablauf bestah. Du chasch si aber nüme verwalte, will d Admin-Links mit em Konto verschwinded. Au e iigrichtete Zwei-Faktor-Aamäldig wird glöscht.", "delOk": "Ich verstah, dass d Löschig endgültig isch.", "delGo": "Konto und Passkeys endgültig lösche", "delCancel": "Abbräche", "delWorking": "Wird glöscht …", "delDoneH": "Konto glöscht", "delDoneText": "Dis Konto und dini Passkeys sind glöscht. Du chasch jetzt mit dere glichlige E-Mail-Adrässe es neus Konto erstelle.", "delDoneBtn": "Neus Konto erstelle", "delBad": "Dä Löschlink isch ungültig oder abgloffe. Fordere under «Passwort vergässe» en neue aa.", "delOrgAdmin": "Das Konto isch Admin vo ere Organisation und cha drum nöd per E-Mail glöscht wärde. Bitte mäld dich bi eus.", "delWait": "Bitte wart na {s} Sekunde. Nach de Registrierig und zwüsche zwei Mails gilt e Wartizit vo 60 Sekunde."});
/* Seit 2.150.0: Bestätigung beim Wechsel auf «Ultra-sicher» in den Kontoeinstellungen (de/ch hier, alle Sprachen in media/i18n/survey.<Sprache>.json) */
Object.assign(I18N.de,{"modeMaxConfH": "Auf «Ultra-sicher» umstellen?", "modeMaxConf1": "Wir löschen die hinterlegte Kopie deines Ersatzschlüssels. Danach kann niemand ausser dir dein Konto öffnen, auch wir nicht.", "modeMaxConf2": "Passwort vergessen? Dann hilft nur noch der Link in deiner neuen Schlüssel-Mail. Ein Reset-Link per «Passwort vergessen» ist nicht mehr möglich.", "modeMaxConf3": "Verlierst du Passwort und Schlüssel-Mail, können wir dein Konto nicht wiederherstellen. Ein Abo bleibt aktiv, den Lizenzschlüssel hast du auch in der Quittung.", "modeMaxOk": "Ich habe verstanden und bewahre die neue Schlüssel-Mail sicher auf.", "modeMaxGo": "Jetzt auf «Ultra-sicher» umstellen", "modeCancel": "Abbrechen"});
Object.assign(I18N.ch,{"modeMaxConfH": "Uf «Ultra-sicher» umstelle?", "modeMaxConf1": "Mir lösched di hinterlegti Kopie vo dim Ersatzschlüssel. Denn cha niemert usser dir dis Konto ufmache, au mir nöd.", "modeMaxConf2": "Passwort vergässe? Denn hilft nume no de Link i dinere neue Schlüssel-Mail. En Reset-Link per «Passwort vergässe» isch nüme möglich.", "modeMaxConf3": "Verlüürsch Passwort und Schlüssel-Mail, chönd mir dis Konto nöd wiederherstelle. Es Abo blibt aktiv, de Lizänzschlüssel häsch au i de Quittig.", "modeMaxOk": "Ich ha s verstande und bewahr di nöi Schlüssel-Mail sicher uf.", "modeMaxGo": "Jetzt uf «Ultra-sicher» umstelle", "modeCancel": "Abbräche"});
Object.assign(I18N.de, {"drSave": "Als Entwurf speichern", "drSaving": "Speichert …", "drSavedAcc": "Entwurf im Konto gespeichert. Er steht auf allen Geräten bereit.", "drSavedLocal": "Entwurf in diesem Browser gespeichert. Mit einem Konto steht er auf allen Geräten bereit.", "drNoteImg": "Bildfragen sind nicht enthalten.", "drNeedContent": "Für einen Entwurf zuerst einen Titel oder Inhalt eingeben.", "drFull": "Es sind höchstens 20 Entwürfe möglich. Bitte zuerst einen alten Entwurf löschen.", "drBig": "Dieser Entwurf ist zu gross zum Speichern. Bitte den Inhalt kürzen.", "drFail": "Der Entwurf konnte nicht gespeichert werden. Bitte erneut versuchen.", "drH": "Entwürfe ({n})", "drEdit": "Weiterbearbeiten", "drDel": "Löschen", "drDelAsk": "Entwurf «{t}» löschen? Das kann nicht rückgängig gemacht werden.", "drDeleted": "Entwurf gelöscht.", "drUntitled": "Ohne Titel", "drSrcAcc": "Im Konto", "drSrcLocal": "Nur dieser Browser", "drKindT": "Terminsuche", "drKindS": "Umfrage", "drLoaded": "Entwurf geöffnet.", "drReplace": "Die aktuellen Eingaben werden durch den Entwurf ersetzt. Fortfahren?", "drEditing": "Bearbeitet wird der Entwurf «{t}» (im Konto gespeichert). Nach dem Erstellen wird er automatisch gelöscht.", "drDashH": "Entwürfe ({n})", "drHintT": "Weiterbearbeiten und danach wie gewohnt erstellen. Erst dann entstehen die Links.", "drHintS": "Weiterbearbeiten und danach wie gewohnt erstellen. Erst dann entstehen die Links.", "drEditingLocal": "Bearbeitet wird der Entwurf «{t}» (nur in diesem Browser gespeichert). Nach dem Erstellen wird er automatisch gelöscht."});
Object.assign(I18N.ch, {"drSave": "Als Entwurf spichere", "drSaving": "Spichered …", "drSavedAcc": "Entwurf im Konto gspeicheret. Er staht uf allne Gärät parat.", "drSavedLocal": "Entwurf i dem Browser gspeicheret. Mit emene Konto staht er uf allne Gärät parat.", "drNoteImg": "Bildfrage sind nöd drbii.", "drNeedContent": "Für en Entwurf zersch en Titel oder Inhalt iigäh.", "drFull": "Es sind maximal 20 Entwürf möglich. Bitte zersch en alte Entwurf lösche.", "drBig": "De Entwurf isch z gross zum Spichere. Bitte de Inhalt chürze.", "drFail": "De Entwurf het nöd chönne gspeicheret wärde. Bitte nomal probiere.", "drH": "Entwürf ({n})", "drEdit": "Wiiterbearbeite", "drDel": "Lösche", "drDelAsk": "Entwurf «{t}» lösche? Das cha nöd rückgängig gmacht wärde.", "drDeleted": "Entwurf glöscht.", "drUntitled": "Ohni Titel", "drSrcAcc": "Im Konto", "drSrcLocal": "Nume dä Browser", "drKindT": "Terminsuechi", "drKindS": "Umfrag", "drLoaded": "Entwurf göffnet.", "drReplace": "D aktuelle Iigabe wärded dur de Entwurf ersetzt. Wiiter?", "drEditing": "Bearbeitet wird de Entwurf «{t}» (im Konto gspeicheret). Nach em Erstelle wird er automatisch glöscht.", "drDashH": "Entwürf ({n})", "drHintT": "Wiiterbearbeite und denn wie gwohnt erstelle. Erscht denn entstönd d Links.", "drHintS": "Wiiterbearbeite und denn wie gwohnt erstelle. Erscht denn entstönd d Links.", "drEditingLocal": "Bearbeitet wird de Entwurf «{t}» (nume i dem Browser gspeicheret). Nach em Erstelle wird er automatisch glöscht."});
// JOOMLA-TEXTE (BACKWARD COMPATIBILITY): Texte aus Joomla ersetzen nur vorhandene, gleichartige Einträge;
// fehlt etwas, bleibt der eingebaute Text. Ausgabe erfolgt weiterhin nur als Text (kein HTML).
{const src=(TSU.texts)||(window.TSU_BOOT&&window.TSU_BOOT.texts)||null;if(src)for(const l of ['de','ch']){const x=src[l]||{};for(const k of Object.keys(x))if(typeof x[k]==='string'&&typeof I18N[l][k]==='string')I18N[l][k]=x[k];}}
// SPRACHEN (seit 2.23.0): Deutsch, Schweizerdeutsch (eingebaut), Französisch, Italienisch, Englisch (Wörterbuch aus
// media/com_terminsuche/i18n/survey.<sprache>.json – von der Seite mitgeliefert oder beim Umschalten nachgeladen).
// BACKWARD COMPATIBILITY: Neue Schlüssel stehen additiv in allen Wörterbüchern; fehlt einer, gilt Deutsch.
// Seit 2.118.0: Mein Konto › Laufzeit und Verlängerung
Object.assign(I18N.de,{"termH": "Laufzeit und Verlängerung", "termIntro": "Wann sich deine Lizenz verlängert, in welchem Rhythmus du bezahlst und wie du kündigst.", "termCycle": "Rhythmus", "termYear": "Jährlich", "termMonth": "Monatlich", "termYearL": "jährlich", "termMonthL": "monatlich", "termPerYear": "{a} pro Jahr", "termPerMonth": "{a} pro Monat", "termNext": "Nächste Verlängerung", "termEnds": "Läuft aus am", "termAuto": "Verlängert sich automatisch", "termCancelled": "Gekündigt", "termGrace": "Die Laufzeit ist am {d} abgelaufen. Bezahle die Verlängerungsrechnung, damit die Premium-Funktionen aktiv bleiben.", "termGraceOff": "Die Laufzeit ist am {d} abgelaufen.", "termPending": "Vorgemerkt: Ab {d} bezahlst du {cycle} ({price}).", "termUndoSwitch": "Wechsel zurücknehmen", "termOpenInv": "Die Verlängerungsrechnung {n} über {a} ist offen (fällig am {d}). Du findest sie unter «Abrechnung und Belege».", "termCycleH": "Rhythmus ab der nächsten Verlängerung", "termYearSave": "ein Monat gratis im Vergleich zu monatlich", "termMonthFlex": "flexibel, monatlich kündbar", "termMonthNa": "nicht verfügbar", "termMonthOffClub": "Mit Vereinsrabatt gibt es nur das Jahresabo.", "termMonthOffPay": "Das Monatsabo ist zurzeit nicht verfügbar (nur mit Online-Zahlung möglich).", "termConfirmSwitch": "Ab dem {d} bezahlst du {cycle} ({price}). Die bereits bezahlte Laufzeit bis dahin bleibt unverändert, es gibt keine Gutschrift.", "termConfirmBack": "Der vorgemerkte Wechsel wird zurückgenommen; du bezahlst weiterhin {cycle}.", "termConfirmInv": "Die offene Verlängerungsrechnung {n} wird storniert und durch eine neue ersetzt.", "termSwitchBtn": "Wechsel bestätigen", "termAbort": "Abbrechen", "termSwitched": "Gespeichert: Ab {d} bezahlst du {cycle}.", "termSwitchUndone": "Wechsel zurückgenommen. Der bisherige Rhythmus bleibt.", "termCancelH": "Abo kündigen", "termCancelledH": "Abo gekündigt", "termCancelText": "Die Kündigung gilt zum Ende der Laufzeit: Die Lizenz bleibt bis zum {d} aktiv und verlängert sich danach nicht mehr. Bis dahin kannst du die Kündigung zurücknehmen.", "termCancelledText": "Die Lizenz bleibt bis zum {d} aktiv und läuft dann aus. Möchtest du sie behalten, nimm die Kündigung zurück.", "termCancelBtn": "Abo kündigen …", "termCancelQ": "Abo wirklich kündigen?", "termCancelAskText": "Deine Lizenz bleibt bis zum {d} aktiv. Danach stehen die Premium-Funktionen nicht mehr zur Verfügung.", "termCancelAskInv": "Die offene Verlängerungsrechnung {n} wird storniert.", "termCancelYes": "Ja, Abo kündigen", "termCancelNo": "Nicht kündigen", "termResume": "Kündigung zurücknehmen", "termCancelDone": "Abo gekündigt. Die Lizenz bleibt bis zum {d} aktiv.", "termResumeDone": "Kündigung zurückgenommen. Die Lizenz verlängert sich am {d} wieder automatisch.", "termManual": "Diese Lizenz wurde kostenlos ausgestellt und ist unbefristet. Sie verlängert sich nicht und muss nicht gekündigt werden.", "termManualUntil": "Diese Lizenz wurde kostenlos ausgestellt und gilt bis zum {d}. Sie verlängert sich nicht und muss nicht gekündigt werden.", "termExpired": "Die Lizenz ist abgelaufen und verlängert sich nicht mehr. Eine neue Lizenz kannst du auf der Premium-Seite bestellen.", "termBlocked": "Die Lizenz ist gesperrt. Laufzeit und Verlängerung lassen sich nicht ändern.", "termPendingPay": "Die Lizenz wird aktiv, sobald die Zahlung eingegangen ist. Danach kannst du hier Rhythmus und Verlängerung verwalten.", "termUnavail": "Laufzeit und Verlängerung lassen sich für diese Lizenz nicht ändern.", "termSaving": "Wird gespeichert …", "termErr": "Das hat nicht geklappt. Bitte versuche es nochmals.", "termErrMonth": "Das Monatsabo ist für diese Lizenz nicht verfügbar.", "termUnavailNow": "Diese Änderung ist zurzeit nicht möglich. Bitte lade die Seite neu."});
Object.assign(I18N.ch,{"termH": "Laufziit und Verlängerig", "termIntro": "Wänn sich dini Lizänz verlängeret, i welem Rhythmus du zahlsch und wie du kündisch.", "termCycle": "Rhythmus", "termYear": "Jährlich", "termMonth": "Monetlich", "termYearL": "jährlich", "termMonthL": "monetlich", "termPerYear": "{a} pro Jahr", "termPerMonth": "{a} pro Monet", "termNext": "Nächschti Verlängerig", "termEnds": "Lauft us am", "termAuto": "Verlängeret sich automatisch", "termCancelled": "Kündet", "termGrace": "D Laufziit isch am {d} abglaufe. Zahl d Verlängerigsrächnig, damit d Premium-Funktione aktiv bliibed.", "termGraceOff": "D Laufziit isch am {d} abglaufe.", "termPending": "Vorgmerkt: Ab {d} zahlsch du {cycle} ({price}).", "termUndoSwitch": "Wächsel zruggnäh", "termOpenInv": "D Verlängerigsrächnig {n} über {a} isch offe (fällig am {d}). Du findsch si under «Abrächnig und Beleg».", "termCycleH": "Rhythmus ab de nächschte Verlängerig", "termYearSave": "en Monet gratis im Vergliich zu monetlich", "termMonthFlex": "flexibel, monetlich kündbar", "termMonthNa": "nöd verfüegbar", "termMonthOffClub": "Mit Vereinsrabatt gits nume s Jahresabo.", "termMonthOffPay": "S Monetsabo isch im Moment nöd verfüegbar (nume mit Online-Zahlig möglich).", "termConfirmSwitch": "Ab em {d} zahlsch du {cycle} ({price}). Di scho zahlti Laufziit bis dänn blibt glich, es git kei Guetschrift.", "termConfirmBack": "De vorgmerkti Wächsel wird zrugggnoh; du zahlsch wiiterhin {cycle}.", "termConfirmInv": "Di offe Verlängerigsrächnig {n} wird storniert und dur e nöii ersetzt.", "termSwitchBtn": "Wächsel bestätige", "termAbort": "Abbräche", "termSwitched": "Gspeicheret: Ab {d} zahlsch du {cycle}.", "termSwitchUndone": "Wächsel zrugggnoh. De bisherig Rhythmus blibt.", "termCancelH": "Abo künde", "termCancelledH": "Abo kündet", "termCancelText": "D Kündigung gilt uf s Änd vo de Laufziit: D Lizänz blibt bis am {d} aktiv und verlängeret sich dänn nümm. Bis dänn chasch d Kündigung zruggnäh.", "termCancelledText": "D Lizänz blibt bis am {d} aktiv und lauft dänn us. Wänn du si wotsch bhalte, nimm d Kündigung zrugg.", "termCancelBtn": "Abo künde …", "termCancelQ": "Abo würkli künde?", "termCancelAskText": "Dini Lizänz blibt bis am {d} aktiv. Dänach sind d Premium-Funktione nümm verfüegbar.", "termCancelAskInv": "Di offe Verlängerigsrächnig {n} wird storniert.", "termCancelYes": "Ja, Abo künde", "termCancelNo": "Nöd künde", "termResume": "Kündigung zruggnäh", "termCancelDone": "Abo kündet. D Lizänz blibt bis am {d} aktiv.", "termResumeDone": "Kündigung zrugggnoh. D Lizänz verlängeret sich am {d} wieder automatisch.", "termManual": "Die Lizänz isch gratis usgstellt worde und unbefrischtet. Si verlängeret sich nöd und mues nöd kündet werde.", "termManualUntil": "Die Lizänz isch gratis usgstellt worde und gilt bis am {d}. Si verlängeret sich nöd und mues nöd kündet werde.", "termExpired": "D Lizänz isch abglaufe und verlängeret sich nümm. E nöii Lizänz chasch uf de Premium-Siite bstelle.", "termBlocked": "D Lizänz isch gsperrt. Laufziit und Verlängerig chönd nöd gänderet werde.", "termPendingPay": "D Lizänz wird aktiv, sobald d Zahlig iitroffe isch. Dänn chasch do Rhythmus und Verlängerig verwalte.", "termUnavail": "Laufziit und Verlängerig chönd für die Lizänz nöd gänderet werde.", "termSaving": "Wird gspeicheret …", "termErr": "Das hät nöd klappt. Bitte probier s nomal.", "termErrMonth": "S Monetsabo isch für die Lizänz nöd verfüegbar.", "termUnavailNow": "Die Änderig isch im Moment nöd möglich. Bitte lad d Siite nöi."});
// Seit 2.119.0: automatische Belastung über Payrexx
Object.assign(I18N.de,{"termPay": "Zahlung", "termPayAuto": "Automatisch über Payrexx (Zahlungsmittel hinterlegt)", "termPayLink": "Über Zahlungslink – beim Bezahlen wird dein Zahlungsmittel bei Payrexx gespeichert", "termChargeOn": "Am {d} belasten wir {a} automatisch über dein Zahlungsmittel (Rechnung {n}).", "termCharging": "Die Belastung von {a} (Rechnung {n}) läuft gerade bei Payrexx.", "termChargeFail": "Die automatische Belastung von {a} (Rechnung {n}) hat nicht geklappt. Nächster Versuch am {d}. Du kannst auch jetzt bezahlen und dabei ein anderes Zahlungsmittel hinterlegen.", "termChargeFinal": "Die automatische Belastung von {a} (Rechnung {n}) hat nicht geklappt. Bitte bezahle jetzt, damit deine Lizenz aktiv bleibt.", "termPayNow": "Jetzt bezahlen", "termPayErr": "Der Zahlungslink konnte gerade nicht erstellt werden. Bitte versuche es später nochmals."});
Object.assign(I18N.ch,{"termPay": "Zahlig", "termPayAuto": "Automatisch über Payrexx (Zahligsmittel hinterleit)", "termPayLink": "Über Zahligslink – bim Zahle wird dis Zahligsmittel bi Payrexx gspeicheret", "termChargeOn": "Am {d} beläschted mir {a} automatisch über dis Zahligsmittel (Rächnig {n}).", "termCharging": "D Belaschtig vo {a} (Rächnig {n}) lauft grad bi Payrexx.", "termChargeFail": "D automatisch Belaschtig vo {a} (Rächnig {n}) hät nöd klappt. Nächschte Versuech am {d}. Du chasch au jetzt zahle und debii es anders Zahligsmittel hinterlegge.", "termChargeFinal": "D automatisch Belaschtig vo {a} (Rächnig {n}) hät nöd klappt. Bitte zahl jetzt, damit dini Lizänz aktiv blibt.", "termPayNow": "Jetzt zahle", "termPayErr": "De Zahligslink hät grad nöd chöne erstellt werde. Bitte probier s spöter nomal."});
// Seit 2.128.0: Verwaltungscode (Mein Konto › Lizenz, Belege, Laufzeit)
Object.assign(I18N.de,{"admL": "Verwaltungscode", "admIntro": "Der Verwaltungscode ist ein zweiter Wert neben dem Lizenzschlüssel. Du brauchst ihn zum Kündigen, für den Rhythmuswechsel, für «Jetzt bezahlen» und für die Belege. Er liegt verschlüsselt in deinem Konto; gib ihn nicht weiter.", "admNone": "Speichere deinen Verwaltungscode im Konto. Du findest ihn in der E-Mail mit deinem Lizenzschlüssel.", "admSave": "Im Konto speichern", "admSaved": "Verwaltungscode im Konto gespeichert.", "admBad": "Dieser Verwaltungscode stimmt nicht. Er hat 20 Zeichen in Vierergruppen (XXXX-XXXX-XXXX-XXXX-XXXX).", "admIsKey": "Das ist der Lizenzschlüssel. Der Verwaltungscode hat Vierergruppen (XXXX-XXXX-XXXX-XXXX-XXXX).", "admSaveErr": "Der Code konnte nicht im Konto gespeichert werden. Bitte versuche es später nochmals.", "admMissing": "Für deine Lizenz gibt es noch keinen Verwaltungscode. Lass ihn an die Rechnungsadresse senden und speichere ihn danach hier.", "admNoMail": "Für diese Lizenz ist keine E-Mail-Adresse hinterlegt. Bitte melde dich bei uns.", "admSend": "Code an Rechnungsadresse senden", "admLost": "Code verloren? Neuen Code senden", "admAsk": "Wir senden einen neuen Verwaltungscode an die E-Mail-Adresse der Rechnung. Der bisherige Code wird sofort ungültig, auch hier im Konto.", "admAskYes": "Neuen Code senden", "admAskNo": "Abbrechen", "admSent": "Der Verwaltungscode ist unterwegs an die Rechnungsadresse. Prüfe auch den Spam-Ordner und speichere den Code danach hier.", "admSendErr": "Der Code konnte gerade nicht gesendet werden. Bitte versuche es später nochmals.", "admRate": "Heute wurden schon mehrere Codes angefordert. Bitte versuche es morgen wieder.", "admChange": "Anderen Code eingeben", "admStoredBad": "Der gespeicherte Verwaltungscode gilt nicht mehr. Gib im Bereich «Lizenz» den aktuellen Code ein.", "billNeedAdm": "Belege siehst du, sobald dein Verwaltungscode im Konto gespeichert ist (Bereich «Lizenz»).", "termNeedAdm": "Zum Kündigen, für den Rhythmuswechsel und für «Jetzt bezahlen» brauchst du den Verwaltungscode. Speichere ihn im Bereich «Lizenz».", "termErrAdm": "Der Verwaltungscode fehlt oder stimmt nicht. Prüfe ihn im Bereich «Lizenz»."});
Object.assign(I18N.ch,{"admL": "Verwaltigscode", "admIntro": "De Verwaltigscode isch en zweite Wert näbem Lizänzschlüssel. Du bruchsch en zum Chündige, für de Rhythmuswächsel, für «Jetzt zahle» und für d Beleg. Er isch verschlüsslet i dim Konto gspeicheret; gib en nöd wiiter.", "admNone": "Speicher din Verwaltigscode im Konto. Du findsch en i de E-Mail mit dim Lizänzschlüssel.", "admSave": "Im Konto speichere", "admSaved": "Verwaltigscode im Konto gspeicheret.", "admBad": "De Verwaltigscode stimmt nöd. Er hät 20 Zeiche i Vierergruppe (XXXX-XXXX-XXXX-XXXX-XXXX).", "admIsKey": "Das isch de Lizänzschlüssel. De Verwaltigscode hät Vierergruppe (XXXX-XXXX-XXXX-XXXX-XXXX).", "admSaveErr": "De Code het nöd chönne im Konto gspeicheret werde. Bitte probier s spöter nomal.", "admMissing": "Für dini Lizänz gits no kein Verwaltigscode. Lah en a d Rächnigsadrässe schicke und speicher en dänn da.", "admNoMail": "Für die Lizänz isch kei E-Mail-Adrässe hinterleit. Bitte mäld dich bi eus.", "admSend": "Code a d Rächnigsadrässe schicke", "admLost": "Code verlore? Neue Code schicke", "admAsk": "Mir schicked en neue Verwaltigscode a d E-Mail-Adrässe vo de Rächnig. De bisherig Code gilt sofort nüme, au da im Konto.", "admAskYes": "Neue Code schicke", "admAskNo": "Abbräche", "admSent": "De Verwaltigscode isch unterwägs a d Rächnigsadrässe. Lueg au im Spam-Ordner und speicher de Code dänn da.", "admSendErr": "De Code het grad nöd chönne gschickt werde. Bitte probier s spöter nomal.", "admRate": "Hüt sind scho mehreri Codes aagforderet worde. Bitte probier s morn wieder.", "admChange": "Andere Code iigäh", "admStoredBad": "De gspeichereti Verwaltigscode gilt nüme. Gib im Bereich «Lizänz» de aktuell Code ii.", "billNeedAdm": "D Beleg gsehsch, sobald din Verwaltigscode im Konto gspeicheret isch (Bereich «Lizänz»).", "termNeedAdm": "Zum Chündige, für de Rhythmuswächsel und für «Jetzt zahle» bruchsch de Verwaltigscode. Speicher en im Bereich «Lizänz».", "termErrAdm": "De Verwaltigscode fählt oder stimmt nöd. Prüef en im Bereich «Lizänz»."});
// Seit 2.128.1: Ladeanzeige Verwaltungscode
Object.assign(I18N.de,{"admChecking": "Wird geprüft …", "admSending": "Wird gesendet …"});
Object.assign(I18N.ch,{"admChecking": "Wird prüeft …", "admSending": "Wird gschickt …"});
// Seit 2.118.1: laufende Online-Zahlung vor Wechsel/Kündigung
Object.assign(I18N.de,{"termPayPending": "Zu deiner offenen Verlängerungsrechnung läuft gerade eine Online-Zahlung, oder der Zahlungsanbieter ist nicht erreichbar. Bitte versuche es in einigen Minuten nochmals."});
Object.assign(I18N.ch,{"termPayPending": "Zu dinere offene Verlängerigsrächnig lauft grad e Online-Zahlig, oder de Zahligsaabieter isch nöd erreichbar. Bitte probier s i es paar Minute nomal."});
// Seit 2.114.0: Einführung im Dashboard
Object.assign(I18N.de,{"tourH": "Einführung", "tourIntro": "Die wichtigsten Funktionen des Dashboards in 4 kurzen Schritten.", "tourStart": "Einführung starten", "tourStep": "Schritt {n} von {m}", "tourNext": "Weiter", "tourBack": "Zurück", "tourSkip": "Überspringen", "tourDone": "Fertig", "tourClose": "Einführung schliessen", "tour1h": "Hier startest du", "tour1p": "Mit «+ Neue Terminsuche» findest du einen gemeinsamen Termin, mit «+ Neue Umfrage» sammelst du Antworten.", "tour2h": "Deine Umfragen und Terminsuchen", "tour2p": "Hier liegt alles, was du erstellt oder hinzugefügt hast. Tippe eine Karte an, um sie zu verwalten.", "tour2pOrg": "Hier liegt alles, was du erstellt oder hinzugefügt hast. «Nur ich» oder «Team …» zeigt, wer einen Eintrag sieht. Tippe eine Karte an, um sie zu verwalten.", "tour3h": "Organisation", "tour3p": "Mit einem Beitrittscode trittst du der Organisation deines Teams bei. Mit einer Lizenz richtest du eine eigene Organisation ein.", "tour3pOrg": "In der Team-Ablage findest du die Umfragen deiner Teams, geordnet in Ordnern.", "tour4h": "Mein Konto", "tour4p": "Sicherheit mit Zwei-Faktor, Passwort und Lizenz. Hier kannst du diese Einführung jederzeit wiederholen."});
Object.assign(I18N.ch,{"tourH": "Iiführig", "tourIntro": "Di wichtigste Funktione vom Dashboard i 4 churze Schritt.", "tourStart": "Iiführig starte", "tourStep": "Schritt {n} vo {m}", "tourNext": "Wiiter", "tourBack": "Zrugg", "tourSkip": "Überspringe", "tourDone": "Fertig", "tourClose": "Iiführig schliesse", "tour1h": "Da fangsch aa", "tour1p": "Mit «+ Neui Terminsuechi» findsch en gmeinsame Termin, mit «+ Neui Umfrag» sammlisch Antworte.", "tour2h": "Dini Umfrage und Terminsuechine", "tour2p": "Da isch alles, wo du erstellt oder dezuegfüegt häsch. Tipp e Charte aa, zum si verwalte.", "tour2pOrg": "Da isch alles, wo du erstellt oder dezuegfüegt häsch. «Nur ich» oder «Team …» zeigt, wer en Iitrag gseht. Tipp e Charte aa, zum si verwalte.", "tour3h": "Organisation", "tour3p": "Mit eme Biitrittscode trittsch de Organisation vo dim Team bi. Mit ere Lizänz richtsch e eigeti Organisation ii.", "tour3pOrg": "I de Team-Ablag findsch d Umfrage vo dine Teams, gordnet in Ordner.", "tour4h": "Mis Konto", "tour4p": "Sicherheit mit Zwei-Faktor, Passwort und Lizänz. Da chasch die Iiführig jederziit widerhole."});
// Seit 2.115.0: Einführungen «Terminsuche/Umfrage erstellen und auswerten» (tourH jetzt Mehrzahl)
Object.assign(I18N.de,{"tourH": "Einführungen", "tourDashL": "Dashboard", "tourTerminL": "Terminsuche erstellen und auswerten", "tourTerminHint": "Teil 1 im Editor, Teil 2 an deiner neuesten Terminsuche.", "tourSurveyL": "Umfrage erstellen und auswerten", "tourSurveyHint": "Teil 1 im Editor, Teil 2 an deiner neuesten Umfrage.", "tourEvalGo": "Zur Auswertung", "tourNoEvalS": "Die Auswertung zeigen wir dir, sobald du eine Umfrage erstellt hast: «Mein Konto» › «Einführungen».", "sc1h": "Titel und Beschreibung", "sc1p": "Gib der Umfrage einen klaren Titel. Die Beschreibung erklärt den Teilnehmenden, worum es geht.", "sc2h": "Fragen hinzufügen", "sc2p": "Wähle die Art der Frage: Auswahl, Text, Skala, Datum, Zahl, E-Mail und mehr. Jede Frage kannst du als Pflichtfrage markieren.", "sc3h": "Automatische Löschung", "sc3p": "Lege fest, wann die Umfrage samt allen Antworten automatisch gelöscht wird.", "sc4h": "Vorschau und erstellen", "sc4p": "«Vorschau» zeigt die Umfrage so, wie die Teilnehmenden sie sehen. «Umfrage erstellen» speichert sie verschlüsselt und gibt dir den Teilnehmer-Link und den vertraulichen Admin-Link.", "se1h": "Antworten auf einen Blick", "se1p": "Hier siehst du, wie viele Antworten bisher eingegangen sind.", "se2h": "Teilnehmer-Link teilen", "se2p": "Diesen Link schickst du an alle, die antworten sollen. Den Admin-Link (die Adresse dieser Seite) behältst du für dich.", "se3h": "Auswertung", "se3p": "«Übersicht» fasst die Antworten je Frage zusammen, «Einzelne Antworten» zeigt jede Antwort für sich.", "se4h": "Exportieren", "se4p": "Lade die Auswertung als Excel-Datei herunter oder drucke sie als PDF.", "se5h": "Schliessen oder löschen", "se5p": "Schliesse die Umfrage, wenn alle geantwortet haben. «Umfrage löschen» entfernt sie samt allen Antworten endgültig."});
Object.assign(I18N.ch,{"tourH": "Iiführige", "tourDashL": "Dashboard", "tourTerminL": "Terminsuechi erstelle und uswärte", "tourTerminHint": "Teil 1 im Editor, Teil 2 a dinere neuste Terminsuechi.", "tourSurveyL": "Umfrag erstelle und uswärte", "tourSurveyHint": "Teil 1 im Editor, Teil 2 a dinere neuste Umfrag.", "tourEvalGo": "Zur Uswärtig", "tourNoEvalS": "D Uswärtig zeiged mir dir, sobald du e Umfrag erstellt häsch: «Mis Konto» › «Iiführige».", "sc1h": "Titel und Beschriibig", "sc1p": "Gib de Umfrag en klare Titel. D Beschriibig erklärt de Teilnähmende, um was es gaht.", "sc2h": "Frage dezuefüege", "sc2p": "Wähl d Art vo de Frag: Uswahl, Text, Skala, Datum, Zahl, E-Mail und meh. Jedi Frag chasch als Pflichtfrag markiere.", "sc3h": "Automatischs Lösche", "sc3p": "Leg fescht, wänn d Umfrag mit allne Antworte automatisch glöscht wird.", "sc4h": "Vorschau und erstelle", "sc4p": "«Vorschau» zeigt d Umfrag so, wie d Teilnähmende si gsehnd. «Umfrag erstelle» spicheret si verschlüsslet und git dir de Teilnehmer-Link und de vertroulich Admin-Link.", "se1h": "Antworte uf ei Blick", "se1p": "Da gsehsch, wie vill Antworte bis jetzt iiggange sind.", "se2h": "Teilnehmer-Link teile", "se2p": "De Link schicksch a alli, wo sölled antworte. De Admin-Link (d Adrässe vo dere Siite) bhaltsch für dich.", "se3h": "Uswärtig", "se3p": "«Übersicht» fasst d Antworte pro Frag zäme, «Einzelni Antworte» zeigt jedi Antwort für sich.", "se4h": "Exportiere", "se4p": "Lad d Uswärtig als Excel-Datei abe oder druck si als PDF.", "se5h": "Schliesse oder lösche", "se5p": "Schliess d Umfrag, wänn alli gantwortet händ. «Umfrag lösche» entfernt si mit allne Antworte för immer."});
// Seit 2.115.2: «Einführungen / Hilfe», Schritt «Verteiler-Abgleich»
Object.assign(I18N.de,{"tourH": "Einführungen / Hilfe", "tourNoEvalS": "Die Auswertung zeigen wir dir, sobald du eine Umfrage erstellt hast: «Mein Konto» › «Einführungen / Hilfe».", "se7h": "Verteiler-Abgleich", "se7p": "Gleiche die Antworten mit deiner Verteilerliste ab (Excel, CSV oder eingefügt). Du siehst, wer noch nicht geantwortet hat, und kannst gezielt erinnern. Premium-Funktion.", "se3pMl": "Enthält die Umfrage eine Frage «E-Mail-Adresse», gibt es zusätzlich den Reiter «Verteiler-Abgleich» (Premium): Er zeigt, wer von deiner Verteilerliste noch nicht geantwortet hat."});
Object.assign(I18N.ch,{"tourH": "Iiführige / Hilf", "tourNoEvalS": "D Uswärtig zeiged mir dir, sobald du e Umfrag erstellt häsch: «Mis Konto» › «Iiführige / Hilf».", "se7h": "Verteiler-Abgliich", "se7p": "Gliich d Antworte mit dinere Verteilerlischte ab (Excel, CSV oder iigfüegt). Du gsehsch, wer no nöd gantwortet hät, und chasch gezielt erinnere. Premium-Funktion.", "se3pMl": "Hät d Umfrag e Frag «E-Mail-Adrässe», gits zuesätzlich de Reiter «Verteiler-Abgliich» (Premium): Er zeigt, wer vo dinere Verteilerlischte no nöd gantwortet hät."});
// Seit 2.116.0: Einführungen mit Beispielinhalten (tour-demo.js) – gleiche Einführung für alle
Object.assign(I18N.de,{"demoBadge": "Beispiel", "demoBand": "Beispiel mit erfundenen Daten. Nichts wird gespeichert oder gesendet.", "demoBlocked": "Das ist ein Beispiel: In der Einführung wird nichts gespeichert oder gesendet.", "tourIntro": "Die wichtigsten Funktionen des Dashboards in 4 kurzen Schritten, mit Beispielinhalten.", "tourTerminHint": "An einer Beispiel-Terminsuche: Teil 1 im Editor, Teil 2 in der Auswertung. Nichts wird gespeichert.", "tourSurveyHint": "An einer Beispiel-Umfrage: Teil 1 im Editor, Teil 2 in der Auswertung. Nichts wird gespeichert.", "tour3pAll": "Mit einem Beitrittscode trittst du der Organisation deines Teams bei, mit einer Lizenz richtest du eine eigene ein. Danach findest du hier die Team-Ablage mit den Umfragen deiner Teams, geordnet in Ordnern."});
Object.assign(I18N.ch,{"demoBadge": "Biispiel", "demoBand": "Biispiel mit erfundne Date. Nüüt wird gspeicheret oder gschickt.", "demoBlocked": "Das isch es Biispiel: I de Iiführig wird nüüt gspeicheret oder gschickt.", "tourIntro": "Di wichtigste Funktione vom Dashboard i 4 churze Schritt, mit Biispiel-Inhält.", "tourTerminHint": "A ere Biispiel-Terminsuechi: Teil 1 im Editor, Teil 2 i de Uswärtig. Nüüt wird gspeicheret.", "tourSurveyHint": "A ere Biispiel-Umfrag: Teil 1 im Editor, Teil 2 i de Uswärtig. Nüüt wird gspeicheret.", "tour3pAll": "Mit eme Biitrittscode trittsch de Organisation vo dim Team bi, mit ere Lizänz richtsch e eigeti ii. Dänn findsch da d Team-Ablag mit de Umfrage vo dine Teams, gordnet in Ordner."});
// Seit 2.113.0: Sichtbarkeit in «Letzte Umfragen und Terminsuchen»
Object.assign(I18N.de,{"visFilter": "Nach Sichtbarkeit filtern", "visAll": "Alle", "visMe": "Nur ich", "visTeam": "Team", "visTeamN": "Team {n}", "visNone": "Keine Einträge mit dieser Sichtbarkeit.", "visMeInfo": "Liegt in keiner deiner Team-Ablagen – im Dashboard siehst nur du den Eintrag. Wer den Link hat, kommt trotzdem an die Umfrage.", "visTeamInfo": "Liegt in der Team-Ablage {n}: Alle Mitglieder dieses Teams sehen den Eintrag.", "visTeamInfoN": "Liegt in den Team-Ablagen {n}: Alle Mitglieder dieser Teams sehen den Eintrag."});
Object.assign(I18N.ch,{"visFilter": "Nach Sichtbarkeit filtere", "visAll": "Alli", "visMe": "Nur ich", "visTeam": "Team", "visTeamN": "Team {n}", "visNone": "Kei Iiträg mit dere Sichtbarkeit.", "visMeInfo": "Liit i keinere vo dine Team-Ablage – im Dashboard gsehsch nur du de Iitrag. Wer de Link hät, chunnt trotzdem a d Umfrag.", "visTeamInfo": "Liit i de Team-Ablag {n}: Alli Mitglieder vo dem Team gsehnd de Iitrag.", "visTeamInfoN": "Liit i de Team-Ablage {n}: Alli Mitglieder vo dene Teams gsehnd de Iitrag."});
// Seit 2.100.0: unlesbare Antworten bereinigen
Object.assign(I18N.de,{"badRespInfo": "{n} Antwort(en) konnten nicht entschlüsselt werden und werden in der Auswertung nicht gezählt. Sie stammen nicht aus einem gültigen Teilnehmer-Link dieser Umfrage oder sind beschädigt.", "badRespDel": "Unlesbare Antworten löschen", "badRespAsk": "{n} unlesbare Antwort(en) endgültig löschen? Lesbare Antworten bleiben erhalten. Das kann nicht rückgängig gemacht werden.", "badRespDone": "{n} unlesbare Antwort(en) gelöscht."});
Object.assign(I18N.ch,{"badRespInfo": "{n} Antwort(e) händ nöd chöne entschlüsslet werde und werded i de Uswertig nöd zellt. Si chömed nöd vo eme gültige Teilnehmer-Link vo dere Umfrag oder sind kaputt.", "badRespDel": "Unläsbari Antworte lösche", "badRespAsk": "{n} unläsbari Antwort(e) definitiv lösche? Läsbari Antworte bliibed bestah. Das cha nöd rückgängig gmacht werde.", "badRespDone": "{n} unläsbari Antwort(e) glöscht."});
Object.assign(I18N.de,{"ariaPartLink": "Teilnehmer-Link", "langMenu": "Sprache", "defaultFileName": "Umfrage", "ariaTime": "Optionale Uhrzeit"});
Object.assign(I18N.ch,{"ariaPartLink": "Teilnehmer-Link", "langMenu": "Sprach", "defaultFileName": "Umfrag", "ariaTime": "Optionali Ziit"});
// Seit 2.61.0: «Konto und alle Daten löschen»
Object.assign(I18N.de,{"delAllH": "Konto und alle Daten löschen", "delAllIntro": "Entfernt dein Konto zusammen mit allen darin gespeicherten Umfragen und Terminsuchen – laufende und abgeschlossene – samt allen Antworten. Das lässt sich nicht rückgängig machen. Zur Sicherheit musst du es bestätigen und dein Passwort eingeben.", "delAllBtn": "Mein Konto und alle Daten löschen …", "delAllText": "Endgültig gelöscht werden dein Konto und die in diesem Konto gespeicherten Umfragen und Terminsuchen (Anzahl: {n}) – laufende und abgeschlossene, mit allen Antworten. Umfragen, deren Admin-Link nicht in diesem Konto liegt, bleiben bestehen. Eine allfällige Mitgliedschaft in einer Organisation endet. Bestellungen und Rechnungen eines Abos sind nicht betroffen.", "delAllNone": "Endgültig gelöscht wird dein Konto. In diesem Konto sind keine Umfragen oder Terminsuchen gespeichert. Eine allfällige Mitgliedschaft in einer Organisation endet. Bestellungen und Rechnungen eines Abos sind nicht betroffen.", "delAllOk": "Ich verstehe, dass alles endgültig gelöscht wird und sich nicht wiederherstellen lässt.", "delAllPw": "Aktuelles Passwort zur Bestätigung", "delAllGo": "Alles endgültig löschen", "delAllCancel": "Abbrechen", "delAllProg": "Wird gelöscht … {i} von {n}. Bitte lass dieses Fenster geöffnet.", "delAllDone": "Konto und alle Daten wurden gelöscht.", "delAllDoneSkip": "Konto gelöscht. {k} Einträge konnten nicht entfernt werden, weil ihr Link nicht mehr gültig ist.", "delAllPartial": "{k} Einträge konnten nicht gelöscht werden. Dein Konto wurde nicht gelöscht – bitte versuche es erneut.", "delAllNeedOk": "Bitte bestätige zuerst, dass du die Löschung verstehst.", "delAllNeedPw": "Bitte gib dein Passwort ein.", "errDelPw": "Das Passwort stimmt nicht."});
Object.assign(I18N.ch,{"delAllH": "Konto und alli Date lösche", "delAllIntro": "Entfernt dis Konto zäme mit allne drin gspeicherete Umfrage und Terminsuechine – laufendi und abgschlosseni – samt allne Antworte. Das cha me nöd rückgängig mache. Zur Sicherheit muesch das bestätige und dis Passwort iigäh.", "delAllBtn": "Mis Konto und alli Date lösche …", "delAllText": "Definitiv glöscht werded dis Konto und die i dem Konto gspeicherete Umfrage und Terminsuechine (Aazahl: {n}) – laufendi und abgschlosseni, mit allne Antworte. Umfrage, wo dr Admin-Link nöd i dem Konto liit, bliibed bestah. En allfälligi Mitgliedschaft i ere Organisation ändet. Bestellige und Rächnige vo eme Abo sind nöd betroffe.", "delAllNone": "Definitiv glöscht wird dis Konto. I dem Konto sind kei Umfrage oder Terminsuechine gspeicheret. En allfälligi Mitgliedschaft i ere Organisation ändet. Bestellige und Rächnige vo eme Abo sind nöd betroffe.", "delAllOk": "Ich verstah, dass alles definitiv glöscht wird und sich nöd wiederherstelle lat.", "delAllPw": "Aktuells Passwort zur Bestätigung", "delAllGo": "Alles definitiv lösche", "delAllCancel": "Abbräche", "delAllProg": "Wird glöscht … {i} vo {n}. Bitte lah das Fänster offe.", "delAllDone": "Konto und alli Date sind glöscht worde.", "delAllDoneSkip": "Konto glöscht. {k} Iiträg hend nöd chönne entfernt werde, will ihre Link nüme gültig isch.", "delAllPartial": "{k} Iiträg hend nöd chönne glöscht werde. Dis Konto isch nöd glöscht worde – bitte versuech s nomal.", "delAllNeedOk": "Bitte bestätig zerscht, dass du d Löschig verstahsch.", "delAllNeedPw": "Bitte gib dis Passwort ii.", "errDelPw": "S Passwort stimmt nöd."});
Object.assign(I18N.de,{"proTitle": "Pro: Eigenes Logo und Farbe", "proHint": "Optional. Logo und Farbe werden verschlüsselt in der Umfrage gespeichert; Teilnehmende sehen sie auf der Umfrageseite. Der Server sieht sie nicht.", "proColor": "Akzentfarbe", "proColorReset": "Standardfarbe", "proLogo": "Logo (PNG, JPG, WebP oder SVG)", "proLogoRemove": "Logo entfernen", "proLogoErr": "Das Bild konnte nicht verwendet werden. Bitte ein kleineres oder einfacheres Bild wählen.", "proLogoOk": "Logo übernommen.", "proKey": "Lizenzschlüssel", "proKeyCheck": "Prüfen", "proKeyOk": "Lizenz aktiv – Pro-Funktionen freigeschaltet.", "proKeyBad": "Dieser Schlüssel ist unbekannt oder nicht aktiv.", "proKeyNet": "Der Schlüssel konnte gerade nicht geprüft werden.", "proLocked": "Dafür ist eine aktive Premium-Lizenz nötig.", "proKeyStored": "Der Schlüssel wird nur in diesem Browser gespeichert.", "proPremiumLink": "Premium ansehen"});
Object.assign(I18N.ch,{"proTitle": "Pro: Eigets Logo und Farb", "proHint": "Optional. Logo und Farb wärdet verschlüsslet i de Umfrag gspeicheret; d Teilnähmende gsehnd si uf de Umfragsiite. De Server gseht si nöd.", "proColor": "Akzentfarb", "proColorReset": "Standardfarb", "proLogo": "Logo (PNG, JPG, WebP oder SVG)", "proLogoRemove": "Logo entferne", "proLogoErr": "S Bild het nöd chönne bruucht wärde. Bitte es chlineres oder eifacheres Bild wähle.", "proLogoOk": "Logo übernoo.", "proKey": "Lizänzschlüssel", "proKeyCheck": "Prüefe", "proKeyOk": "Lizänz aktiv – Pro-Funktione freigschaltet.", "proKeyBad": "De Schlüssel isch nöd bekannt oder nöd aktiv.", "proKeyNet": "De Schlüssel het grad nöd chönne prüeft wärde.", "proLocked": "Defür bruucht es e aktivi Premium-Lizänz.", "proKeyStored": "De Schlüssel wird nume i dem Browser gspeicheret.", "proPremiumLink": "Premium aaluege"});
Object.assign(I18N.de, {"lsTitle": "Logo-Grösse anpassen", "lsSaved": "Logo-Grösse gespeichert.", "proTitle": "Eigenes Logo und Farbe", "proBadge": "Premium-Funktion", "proHint": "Gib deiner Umfrage ein eigenes Gesicht: Logo und Farbe sehen alle Teilnehmenden. Beides wird verschlüsselt gespeichert, der Server sieht es nicht.", "proTrial": "Premium-Funktion: Du kannst Logo und Farbe hier frei ausprobieren und siehst rechts sofort das Ergebnis. Erstellen kannst du die Umfrage mit Logo oder Farbe aber nur mit einem aktiven Premium-Abo. Ohne Abo: Branding entfernen und normal erstellen.", "proActive": "✓ Premium-Abo aktiv – du kannst die Umfrage mit Logo und Farbe erstellen.", "proBlocked": "Erstellen nicht möglich: Logo und Farbe sind eine Premium-Funktion und brauchen ein aktives Abo. Gib oben deinen Lizenzschlüssel ein, oder entferne das Branding, um die Umfrage normal zu erstellen.", "proBlockedToast": "Logo/Farbe brauchen ein Premium-Abo – Schlüssel eingeben oder Branding entfernen.", "proDiscard": "Branding entfernen", "proPreview": "Live-Vorschau", "proPrevTitle": "Titel deiner Umfrage", "proPrevPill": "Fragebogen", "proPrevBtn": "Abstimmen"});
Object.assign(I18N.de, {"proAccSave": "Als Standard in meinem Konto speichern (gilt für alle neuen Umfragen)", "proAccOut": "Mit einem Konto legst du Farbe und Logo nur einmal fest: Sie werden als Standard im Konto gespeichert und für jede neue Umfrage automatisch verwendet.", "proAccLogin": "Anmelden", "proAccSaveHint": "Änderungen werden sofort als Standard in deinem Konto gespeichert.", "proAccSaved": "Als Standard im Konto gespeichert.", "proAccApplied": "Dein Standard aus dem Konto ist aktiv. Änderungen daran werden im Konto gespeichert.", "proAccFail": "Speichern im Konto fehlgeschlagen.", "proAccNeedPro": "Der Standard im Konto ist Teil von Premium. Lizenzschlüssel oben eingeben."});
Object.assign(I18N.ch, {"lsTitle": "Logo-Grössi aapasse", "lsSaved": "Logo-Grössi gspeicheret.", "proTitle": "Eigets Logo und Farb", "proBadge": "Premium-Funktion", "proHint": "Gib dinere Umfrag es eigets Gsicht: Logo und Farb gsehnd alli Teilnähmende. Beides wird verschlüsslet gspeicheret, de Server gseht es nöd.", "proTrial": "Premium-Funktion: Du chasch Logo und Farb do frei uusprobiere und gsehsch rächts sofort s Ergäbnis. Erstelle chasch d Umfrag mit Logo oder Farb aber nume mit emene aktive Premium-Abo. Ohni Abo: Branding entferne und normal erstelle.", "proActive": "✓ Premium-Abo aktiv – du chasch d Umfrag mit Logo und Farb erstelle.", "proBlocked": "Erstelle nöd möglich: Logo und Farb sind e Premium-Funktion und bruuched es aktivs Abo. Gib obe din Lizänzschlüssel ii, oder entfern s Branding, zum d Umfrag normal erstelle.", "proBlockedToast": "Logo/Farb bruuched es Premium-Abo – Schlüssel iigäh oder Branding entferne.", "proDiscard": "Branding entferne", "proPreview": "Live-Vorschau", "proPrevTitle": "Titel vo dinere Umfrag", "proPrevPill": "Fragebogä", "proPrevBtn": "Abstimme"});
Object.assign(I18N.ch, {"proAccSave": "Als Standard i mim Konto speichere (gilt für alli neue Umfrage)", "proAccOut": "Mit eme Konto leisch Farb und Logo nu eimal fescht: Si werded als Standard im Konto gspeicheret und bi jeder neue Umfrag automatisch bruucht.", "proAccLogin": "Aamälde", "proAccSaveHint": "Änderige werded sofort als Standard i dim Konto gspeicheret.", "proAccSaved": "Als Standard im Konto gspeicheret.", "proAccApplied": "Din Standard us em Konto isch aktiv. Änderige dra werded im Konto gspeicheret.", "proAccFail": "Speichere im Konto het nöd klappet.", "proAccNeedPro": "De Standard im Konto isch Teil vo Premium. Lizenzschlüssel obe iigäh."});
Object.assign(I18N.de,{"exportPdf":"PDF / Drucken"});
Object.assign(I18N.ch,{"exportPdf":"PDF / Drucke"});
// seit 2.123.0: Druckvorschau der Auswertung (PDF / Drucken)
Object.assign(I18N.de,{"pvTitle":"Druckvorschau","pvFormat":"Format","pvLand":"Querformat","pvPort":"Hochformat","pvShow":"Anzeigen","pvTexts":"Freitext-Antworten anzeigen","pvQr":"QR-Code anzeigen","pvQrHint":"Der QR-Code enthält den Teilnahmelink: Wer ihn scannt, kann an der Umfrage teilnehmen.","pvOne":"Alles auf 1 Seite","pvOneInfo":"Alles auf 1 Seite, verkleinert auf ca. {p} %.","pvOneSmall":"Die Schrift wird sehr klein: Blende die Freitext-Antworten aus oder drucke mehrseitig.","pvOneFail":"Zu viel Inhalt für eine lesbare Seite: Der Ausdruck bleibt mehrseitig.","pvScale":"Skalierung","pvScaleHint":"Wert zwischen 30 und 200 %.","pvPages":"Der Ausdruck umfasst voraussichtlich {n} Seiten.","pvPreviewAria":"Vorschau des Ausdrucks","pvPrint":"Drucken / Als PDF speichern","pvClose":"Schliessen","pvCount":"Antworten: {n}","pvPeriod":"Zeitraum: {a} – {b}","pvOn":"Eingegangen am {d}","pvAsOf":"Stand: {d}","pvOpen":"Umfrage offen · Zwischenstand, weitere Antworten sind möglich","pvClosed":"Umfrage geschlossen","pvScan":"Scannen und teilnehmen","pvPageOf":"Seite {i} von {n}","pvCont":"Fortsetzung","pvTxtHidden":"{n} Freitext-Antworten ausgeblendet"});
Object.assign(I18N.ch,{"pvTitle":"Druckvorschau","pvFormat":"Format","pvLand":"Querformat","pvPort":"Hochformat","pvShow":"Aazeige","pvTexts":"Freitext-Antworte aazeige","pvQr":"QR-Code aazeige","pvQrHint":"De QR-Code enthaltet de Teilnahmelink: Wer ihn scannt, cha a de Umfrag teilnäh.","pvOne":"Alles uf 1 Siite","pvOneInfo":"Alles uf 1 Siite, verchlinneret uf öppe {p} %.","pvOneSmall":"D Schrift wird sehr chlii: Bländ d Freitext-Antworte us oder druck mehrsiitig.","pvOneFail":"Zviel Inhalt für e läsbari Siite: De Uusdruck bliibt mehrsiitig.","pvScale":"Skalierig","pvScaleHint":"Wert zwüsche 30 und 200 %.","pvPages":"De Uusdruck umfasst voraussichtlich {n} Siite.","pvPreviewAria":"Vorschau vom Uusdruck","pvPrint":"Drucke / Als PDF speichere","pvClose":"Schliesse","pvCount":"Antworte: {n}","pvPeriod":"Ziitruum: {a} – {b}","pvOn":"Iigange am {d}","pvAsOf":"Stand: {d}","pvOpen":"Umfrag offe · Zwüschestand, es chönd no wiiteri Antworte cho","pvClosed":"Umfrag gschlosse","pvScan":"Scanne und mitmache","pvPageOf":"Siite {i} vo {n}","pvCont":"Fortsetzig","pvTxtHidden":"{n} Freitext-Antworte uusbländet"});
Object.assign(I18N.de, {"e1095": "nach 3 Jahren · Premium", "e1825": "nach 5 Jahren · Premium", "e3650": "nach 10 Jahren · Premium", "proRetNote": "Premium-Funktion: Aufbewahrung über 2 Jahre ist nur mit aktivem Premium-Abo möglich. Lizenzschlüssel im Bereich «Premium-Lizenz» unten eingeben – oder eine kürzere Aufbewahrung wählen.", "proLicTitle": "Premium-Lizenz", "proLicHint": "Für Premium-Funktionen: längere Aufbewahrung (3, 5, 10 Jahre) und eigenes Logo mit Farbe.", "proTrial": "Premium-Funktionen kannst du ausprobieren, erstellen kannst du sie aber nur mit einem aktiven Premium-Abo. Hast du eines? Gib unten den Lizenzschlüssel ein. Sonst: Branding entfernen und Aufbewahrung bis 2 Jahre wählen.", "proBlocked": "Erstellen nicht möglich: Aufbewahrung über 2 Jahre sowie Logo und Farbe sind Premium-Funktionen und brauchen ein aktives Abo. Gib hier deinen Lizenzschlüssel ein, oder wähle eine kürzere Aufbewahrung bzw. entferne das Branding.", "proBlockedToast": "Premium-Funktion – Lizenzschlüssel eingeben oder Einstellung zurücknehmen."});
Object.assign(I18N.ch, {"e1095": "nach 3 Jahr · Premium", "e1825": "nach 5 Jahr · Premium", "e3650": "nach 10 Jahr · Premium", "proRetNote": "Premium-Funktion: Ufbewahrig über 2 Jahr isch nume mit aktivem Premium-Abo möglich. Lizänzschlüssel im Bereich «Premium-Lizänz» une iigäh – oder e churzeri Ufbewahrig wähle.", "proLicTitle": "Premium-Lizänz", "proLicHint": "Für Premium-Funktione: längeri Ufbewahrig (3, 5, 10 Jahr) und eigets Logo mit Farb.", "proTrial": "Premium-Funktione chasch uusprobiere, erstelle chasch si aber nume mit emene aktive Premium-Abo. Hesch eis? Gib une de Lizänzschlüssel ii. Susch: Branding entferne und Ufbewahrig bis 2 Jahr wähle.", "proBlocked": "Erstelle nöd möglich: Ufbewahrig über 2 Jahr sowie Logo und Farb sind Premium-Funktione und bruuched es aktivs Abo. Gib do din Lizänzschlüssel ii, oder wähl e churzeri Ufbewahrig bzw. entfern s Branding.", "proBlockedToast": "Premium-Funktion – Lizänzschlüssel iigäh oder Iistellig zruggnäh."});
Object.assign(I18N.de, {"tplTitle": "Vorlagen", "tplHint": "Speichere diese Umfrage als Vorlage und starte künftig damit. Vorlagen bleiben nur in diesem Browser (nicht auf dem Server).", "tplLoadPh": "Vorlage laden …", "tplLoad": "Laden", "tplDel": "Löschen", "tplName": "Name der Vorlage", "tplSave": "Als Vorlage speichern", "tplSaved": "Vorlage gespeichert.", "tplLoaded": "Vorlage geladen.", "tplDeleted": "Vorlage gelöscht.", "tplNeedPro": "Premium-Funktion: Zum Speichern von Vorlagen braucht es ein aktives Premium-Abo (Lizenzschlüssel unten im Formular eingeben). Laden und Löschen geht immer.", "tplNeedProToast": "Dafür braucht es ein aktives Premium-Abo.", "tplNameReq": "Bitte einen Namen für die Vorlage eingeben.", "tplNoQ": "Keine Fragen zum Speichern (Bildfragen werden nicht in Vorlagen gespeichert).", "tplFull": "Vorlagen-Speicher voll: bitte eine Vorlage löschen.", "tplPick": "Bitte eine Vorlage wählen.", "tplReplace": "Der aktuelle Entwurf wird ersetzt. Fortfahren?", "tplDelConfirm": "Diese Vorlage löschen?"});
Object.assign(I18N.ch, {"tplTitle": "Vorlage", "tplHint": "Spicher die Umfrag als Vorlag und fang nächsts Mal demit a. Vorlage bliibed nume i dem Browser (nöd uf em Server).", "tplLoadPh": "Vorlag lade …", "tplLoad": "Lade", "tplDel": "Lösche", "tplName": "Name vo de Vorlag", "tplSave": "Als Vorlag spichere", "tplSaved": "Vorlag gspeicheret.", "tplLoaded": "Vorlag glade.", "tplDeleted": "Vorlag glöscht.", "tplNeedPro": "Premium-Funktion: Zum Vorlage spichere bruucht es es aktivs Premium-Abo (Lizenzschlüssel unde im Formular ifüege). Lade und Lösche gaht immer.", "tplNeedProToast": "Defür bruucht es es aktivs Premium-Abo.", "tplNameReq": "Bitte en Name für d Vorlag igä.", "tplNoQ": "Kei Frage zum Spichere (Bildfrage wärded nöd i Vorlage gspeicheret).", "tplFull": "Vorlage-Spicher voll: bitte e Vorlag lösche.", "tplPick": "Bitte e Vorlag wähle.", "tplReplace": "De aktuell Entwurf wird ersetzt. Wiiter?", "tplDelConfirm": "Die Vorlag lösche?"});
Object.assign(I18N.de, {"teamOffer": "Arbeitest du im Team? Speichere die Links im gemeinsamen Team-Bereich.", "teamSave": "Im Team-Bereich speichern", "teamSaved": "Im Team-Bereich gespeichert.", "teamErr": "Team-Bereich nicht erreichbar oder Zugriff fehlt.", "teamLic": "Die Team-Lizenz ist nicht aktiv."});
Object.assign(I18N.ch, {"teamOffer": "Schaffsch im Team? Spicher d Links im gmeinsame Team-Bereich.", "teamSave": "Im Team-Bereich spichere", "teamSaved": "Im Team-Bereich gspeicheret.", "teamErr": "Team-Bereich nöd erreichbar oder Zuegriff fehlt.", "teamLic": "D Team-Lizänz isch nöd aktiv."});
Object.assign(I18N.de, {"proTeamBrand": "Team-Branding übernehmen", "proTeamBrandOk": "Team-Branding übernommen.", "tplSaveTeam": "Als Team-Vorlage speichern", "tplTeamSaved": "Team-Vorlage gespeichert.", "tplTeamPrefix": "Team: "});
Object.assign(I18N.de, {"homePremBadge": "Premium", "homePremTitle": "Mehr herausholen mit Premium", "homePremLead": "Optional und klar gekennzeichnet: Die kostenlose Version bleibt, wie sie ist. Premium ergänzt sie um diese Funktionen – Verschlüsselung und Datenschutz bleiben in jedem Fall gleich.", "homePremI1": "Eigenes Logo und eigene Farbe", "homePremI2": "Vorlagen für wiederkehrende Umfragen", "homePremI3": "Zusatzfragen an Teilnehmende", "homePremI4": "Längere Aufbewahrung (3, 5 oder 10 Jahre)", "homePremI5": "Team-Bereich für gemeinsames Arbeiten", "homePremAcc": "Ein Premium-Konto ist ein Lizenzschlüssel – ohne Registrierung und ohne Passwort. Du kannst es jederzeit auf der Premium-Seite erstellen.", "homePremBtn": "Premium-Konto erstellen", "homePremCmp": "Alle Funktionen im Vergleich"});
Object.assign(I18N.ch, {"proTeamBrand": "Team-Branding übernäh", "proTeamBrandOk": "Team-Branding übernoh.", "tplSaveTeam": "Als Team-Vorlag spichere", "tplTeamSaved": "Team-Vorlag gspeicheret.", "tplTeamPrefix": "Team: "});
/* Seit 2.66.0: Organisation – Vorlagen, Logo und Farbe aus Organisation/Team/Ordner */
Object.assign(I18N.de, {"orgTplO": "Organisation: ", "orgTplT": "Team: ", "orgCtx": "Du erstellst für Team «{t}», Ordner «{f}»: Vorlage, Logo und Farbe kommen von diesem Ordner. Die fertige Umfrage wird automatisch dort abgelegt.", "orgCtx0": "Du erstellst für Team «{t}»: Logo und Farbe kommen vom Team. Die fertige Umfrage wird automatisch dort abgelegt.", "orgFiled": "Automatisch im Team «{t}» abgelegt.", "orgFiledFail": "Die Umfrage wurde erstellt, konnte aber nicht automatisch im Team abgelegt werden. Nutze «Im Team speichern».", "orgTplSaveLbl": "Als Vorlage für Organisation oder Team speichern", "orgTplTargetO": "Alle Teams (Organisation)", "orgTplTargetT": "Nur Team «{t}»", "orgTplSaveBtn": "Als Vorlage speichern", "orgTplSaved": "Vorlage gespeichert.", "orgTplErr": "Die Vorlage konnte nicht gespeichert werden (Speicher voll oder keine Berechtigung).", "orgTplManaged": "Vorlagen der Organisation werden im Konto unter Organisation › Einstellungen verwaltet, Vorlagen eines Teams unter Organisation › Teams."});
Object.assign(I18N.ch, {"orgTplO": "Organisation: ", "orgTplT": "Team: ", "orgCtx": "Du erstellsch für Team «{t}», Ordner «{f}»: Vorlag, Logo und Farb chömed vo dem Ordner. D fertigi Umfrag wird automatisch det abgleit.", "orgCtx0": "Du erstellsch für Team «{t}»: Logo und Farb chömed vom Team. D fertigi Umfrag wird automatisch det abgleit.", "orgFiled": "Automatisch im Team «{t}» abgleit.", "orgFiledFail": "D Umfrag isch erstellt worde, het aber nöd automatisch im Team chöne abgleit werde. Nimm «Im Team spichere».", "orgTplSaveLbl": "Als Vorlag für Organisation oder Team spichere", "orgTplTargetO": "Alli Teams (Organisation)", "orgTplTargetT": "Nume Team «{t}»", "orgTplSaveBtn": "Als Vorlag spichere", "orgTplSaved": "Vorlag gspeicheret.", "orgTplErr": "D Vorlag het nöd chöne gspeicheret werde (Spicher voll oder kei Berechtigung).", "orgTplManaged": "Vorlage vo de Organisation wärded im Konto under Organisation › Iistellige verwaltet, Vorlage vomene Team under Organisation › Teams."});
Object.assign(I18N.de, {"proBadgeOn": "Premium aktiv"});
Object.assign(I18N.ch, {"proBadgeOn": "Premium aktiv"});
Object.assign(I18N.de, {"proLogoSize": "Logo-Grösse", "proPrevMenu": "Anmelden", "proPrevLoc": "Ort", "proPrevLocPh": "Musterort", "proPrevDescPh": "Hier erscheint deine Beschreibung.", "proPrevQPh": "Deine erste Frage"});
Object.assign(I18N.ch, {"proLogoSize": "Logo-Grössi", "proPrevMenu": "Aamälde", "proPrevLoc": "Ort", "proPrevLocPh": "Musterort", "proPrevDescPh": "Da erschiint dini Bschriibig.", "proPrevQPh": "Dini erscht Frag"});
Object.assign(I18N.ch, {"homePremBadge": "Premium", "homePremTitle": "Meh useholä mit Premium", "homePremLead": "Optional und klar gchennzeichnet: D kostelosi Version blibt, wie si isch. Premium ergänzt sie um die Funktione – Verschlüsselig und Datenschutz blibed i jedem Fall gliich.", "homePremI1": "Eigets Logo und eigeni Farb", "homePremI2": "Vorlage für widerkehrendi Umfrage", "homePremI3": "Zuesatzfrage a Teilnähmendi", "homePremI4": "Lengeri Ufbewahrig (3, 5 oder 10 Jahr)", "homePremI5": "Team-Bereich für gmeinsams Schaffe", "homePremAcc": "Es Premium-Konto isch en Lizänzschlüssel – ohni Registrierig und ohni Passwort. Du chasch es jederziit uf de Premium-Syte erstelle.", "homePremBtn": "Premium-Konto erstelle", "homePremCmp": "Alli Funktione im Vergliich"});
/* Persönliche Auswertung (seit 2.62.0) */
Object.assign(I18N.de,{"scTitle": "Persönliche Auswertung (Score)", "scHint": "Teilnehmende sehen nach dem Absenden sofort ihr persönliches Ergebnis. Es wird in ihrem Browser berechnet; deine Regeln liegen verschlüsselt in der Umfrage, der Server sieht weder Regeln noch Antworten.", "scTrial": "Premium-Funktion: Du kannst die Auswertung hier ausprobieren, die Vorschau zeigt das Ergebnis. Erstellen kannst du die Umfrage mit Auswertung aber nur mit einem aktiven Premium-Abo (Lizenzschlüssel im Bereich «Premium-Lizenz» unten eingeben).", "scOn": "Persönliche Auswertung aktivieren", "scModeH": "Art der Auswertung", "scM_points": "Punkte & Gewichtung", "scMD_points": "Jede Antwort gibt Punkte, Fragen lassen sich gewichten. Ergebnis: Punktzahl, Prozent und Stufe.", "scM_quiz": "Quiz (richtig/falsch)", "scMD_quiz": "Du legst die richtigen Antworten fest. Ergebnis: Trefferquote und Stufe.", "scM_profile": "Profil (Kategorien)", "scMD_profile": "Antworten zählen auf Kategorien, z. B. Typen. Ergebnis: Profil mit der stärksten Kategorie.", "scResTitle": "Überschrift des Ergebnisses", "scTitleDef": "Dein Ergebnis", "scBreakdown": "Aufschlüsselung je Frage anzeigen", "scReveal": "Richtige Antworten anzeigen", "scBandsH": "Ergebnisstufen", "scBandsHint": "Eine Stufe gilt ab dem angegebenen Prozentwert, z. B. ab 0 % «Ausbaufähig», ab 50 % «Gut», ab 80 % «Sehr gut». Leere Stufen werden ignoriert.", "scBandFrom": "ab (%)", "scBandTitle": "Titel", "scBandText": "Beschreibung (optional)", "scAddBand": "+ Stufe", "scDelBand": "Stufe entfernen", "scBandD0": "Ausbaufähig", "scBandD1": "Gut", "scBandD2": "Sehr gut", "scCatsH": "Kategorien", "scCatsHint": "Lege 2 bis 8 Kategorien fest. Bei jeder Frage ordnest du den Antworten eine Kategorie zu; die Kategorie mit den meisten Punkten bestimmt das Profil.", "scCatName": "Name der Kategorie", "scCatText": "Text, wenn diese Kategorie vorn liegt", "scAddCat": "+ Kategorie", "scDelCat": "Kategorie entfernen", "scQHint": "Bei jeder Frage unten stellst du ein, wie sie zählt. Freitext- und Datumsfragen werden nicht bewertet. Unbeantwortete Fragen zählen 0 Punkte.", "scNoteRules": "Hinweis: Das Ergebnis wird im Browser der Teilnehmenden berechnet, die Regeln sind für sie technisch einsehbar. Für Prüfungen oder Wettbewerbe mit Preisen ist es daher nicht manipulationssicher.", "scTplTip": "Tipp: Unter «Vorlagen» findest du fertige Beispiele mit Auswertung (Quiz, Check, Profil).", "scQH": "Auswertung dieser Frage", "scW": "Gewichtung", "scWQuiz": "Punkte für richtig", "scPtsOf": "Punkte für {o}", "scCatOf": "Kategorie für {o}", "scOk": "richtig", "scQuizSingle": "Mehrere als richtig markierte Antworten gelten alle als richtig.", "scQuizMulti": "Genau die markierten Antworten müssen gewählt werden, nicht mehr und nicht weniger.", "scCatPick": "– keine Kategorie –", "scCatOfQ": "Kategorie", "scPm": "Max. Punkte", "scRev": "Umgekehrt werten (hoher Wert = wenig Punkte)", "scTg": "Richtiger Wert", "scTol": "Toleranz (±)", "scNone": "– keiner –", "scNeedRange": "Lege zuerst oben Minimum und Maximum fest, damit diese Frage bewertet werden kann.", "scNotScorable": "Diese Fragenart wird in der Auswertung nicht berücksichtigt.", "errScNone": "Auswertung: Vergib bei mindestens einer Frage Punkte.", "errScQuiz": "Auswertung: Lege bei mindestens einer Frage die richtige Antwort fest.", "errScProfile": "Auswertung: Ordne bei mindestens einer Frage Antworten einer Kategorie zu.", "errScCats": "Auswertung: Lege mindestens zwei Kategorien mit Namen an.", "errScBand": "Auswertung: Jede Stufe braucht einen Titel.", "scYouAre": "Dein Profil", "scNoProfile": "Aus deinen Antworten ergibt sich noch kein Profil.", "scPoints": "{got} von {max} Punkten", "scRightN": "{got} von {max} richtig", "scBrk": "Aufschlüsselung", "scRight": "Richtig", "scWrong": "Falsch", "scCorrectIs": "Richtig wäre: {a}", "scPrint": "Ergebnis speichern / drucken", "scPrevH": "Vorschau der Auswertung", "scPrevP": "So sehen Teilnehmende ihr Ergebnis nach dem Absenden. Es wird nichts gespeichert.", "scBack": "Zurück zur Vorschau", "scColQ": "Frage", "scColPts": "Punkte", "scColMax": "Maximum", "scColRes": "Ergebnis", "scColCorrect": "Richtige Antwort", "scColCat": "Kategorie", "scColShare": "Anteil", "scTotal": "Gesamt", "proBlocked": "Erstellen nicht möglich: Aufbewahrung über 2 Jahre, Logo und Farbe sowie die persönliche Auswertung sind Premium-Funktionen und brauchen ein aktives Abo. Gib hier deinen Lizenzschlüssel ein, oder wähle eine kürzere Aufbewahrung bzw. entferne Branding und Auswertung.", "proTrial": "Premium-Funktionen kannst du ausprobieren, erstellen kannst du sie aber nur mit einem aktiven Premium-Abo. Hast du eines? Gib unten den Lizenzschlüssel ein. Sonst: Branding und Auswertung entfernen und Aufbewahrung bis 2 Jahre wählen.", "proLicHint": "Für Premium-Funktionen: längere Aufbewahrung (3, 5, 10 Jahre), eigenes Logo mit Farbe und persönliche Auswertung."});
Object.assign(I18N.ch,{"scTitle": "Persönlichi Uswärtig (Score)", "scHint": "Teilnähmendi gsehnd nach em Abschicke sofort ihres persönlichs Ergäbnis. Es wird i ihrem Browser berächnet; dini Regle liged verschlüsslet i de Umfrag, de Server gseht weder Regle na Antworte.", "scTrial": "Premium-Funktion: Du chasch d Uswärtig do uusprobiere, d Vorschau zeigt s Ergäbnis. Erstelle chasch d Umfrag mit Uswärtig aber nume mit emene aktive Premium-Abo (Lizänzschlüssel im Bereich «Premium-Lizänz» une iigäh).", "scOn": "Persönlichi Uswärtig aktiviere", "scModeH": "Art vo de Uswärtig", "scM_points": "Punkt & Gwichtig", "scMD_points": "Jedi Antwort git Punkt, Frage lönd sich gwichte. Ergäbnis: Punktzahl, Prozänt und Stufe.", "scM_quiz": "Quiz (richtig/falsch)", "scMD_quiz": "Du leisch di richtige Antworte fescht. Ergäbnis: Trefferquote und Stufe.", "scM_profile": "Profil (Kategorie)", "scMD_profile": "Antworte zähled uf Kategorie, z. B. Typä. Ergäbnis: Profil mit de stärchste Kategorie.", "scResTitle": "Überschrift vom Ergäbnis", "scTitleDef": "Dis Ergäbnis", "scBreakdown": "Ufschlüsselig pro Frag aazeige", "scReveal": "Richtigi Antworte aazeige", "scBandsH": "Ergäbnisstufe", "scBandsHint": "Eini Stufe gilt ab em aagäbene Prozäntwert, z. B. ab 0 % «Usbaufähig», ab 50 % «Guet», ab 80 % «Sehr guet». Läri Stufe wärded ignoriert.", "scBandFrom": "ab (%)", "scBandTitle": "Titel", "scBandText": "Beschriibig (optional)", "scAddBand": "+ Stufe", "scDelBand": "Stufe entferne", "scBandD0": "Usbaufähig", "scBandD1": "Guet", "scBandD2": "Sehr guet", "scCatsH": "Kategorie", "scCatsHint": "Leg 2 bis 8 Kategorie fescht. Bi jedere Frag ordnisch du de Antworte e Kategorie zue; d Kategorie mit de meischte Punkt bestimmt s Profil.", "scCatName": "Name vo de Kategorie", "scCatText": "Text, wänn die Kategorie vorne liit", "scAddCat": "+ Kategorie", "scDelCat": "Kategorie entferne", "scQHint": "Bi jedere Frag une stellsch ii, wie si zellt. Freitext- und Datumsfrage wärded nöd bewertet. Nöd beantwortet Frage zelled 0 Punkt.", "scNoteRules": "Hiiwis: S Ergäbnis wird im Browser vo de Teilnähmende berächnet, d Regle sind für si technisch iisehbar. Für Prüefige oder Wettbewärb mit Priise isch es drum nöd manipulationssicher.", "scTplTip": "Tipp: Under «Vorlage» findsch fertigi Bispiil mit Uswärtig (Quiz, Check, Profil).", "scQH": "Uswärtig vo dere Frag", "scW": "Gwichtig", "scWQuiz": "Punkt für richtig", "scPtsOf": "Punkt für {o}", "scCatOf": "Kategorie für {o}", "scOk": "richtig", "scQuizSingle": "Mehreri als richtig markierti Antworte gälted alli als richtig.", "scQuizMulti": "Genau die markierte Antworte müend gwählt wärde, nöd meh und nöd weniger.", "scCatPick": "– kei Kategorie –", "scCatOfQ": "Kategorie", "scPm": "Max. Punkt", "scRev": "Umgekehrt wärte (hööche Wert = wenig Punkt)", "scTg": "Richtige Wert", "scTol": "Toleranz (±)", "scNone": "– kein –", "scNeedRange": "Leg zerscht obe Minimum und Maximum fescht, dass die Frag cha bewertet wärde.", "scNotScorable": "Die Fragenart wird i de Uswärtig nöd berücksichtiget.", "errScNone": "Uswärtig: Gib bi mindestens einere Frag Punkt.", "errScQuiz": "Uswärtig: Leg bi mindestens einere Frag di richtig Antwort fescht.", "errScProfile": "Uswärtig: Ordne bi mindestens einere Frag Antworte re Kategorie zue.", "errScCats": "Uswärtig: Leg mindestens zwei Kategorie mit Name aa.", "errScBand": "Uswärtig: Jedi Stufe bruucht en Titel.", "scYouAre": "Dis Profil", "scNoProfile": "Us dine Antworte ergit sich no kei Profil.", "scPoints": "{got} vo {max} Punkt", "scRightN": "{got} vo {max} richtig", "scBrk": "Ufschlüsselig", "scRight": "Richtig", "scWrong": "Falsch", "scCorrectIs": "Richtig wär: {a}", "scPrint": "Ergäbnis spichere / drucke", "scPrevH": "Vorschau vo de Uswärtig", "scPrevP": "So gsehnd Teilnähmendi ires Ergäbnis nach em Abschicke. Es wird nüt gspeicheret.", "scBack": "Zrugg zur Vorschau", "scColQ": "Frag", "scColPts": "Punkt", "scColMax": "Maximum", "scColRes": "Ergäbnis", "scColCorrect": "Richtigi Antwort", "scColCat": "Kategorie", "scColShare": "Aateil", "scTotal": "Gsamt", "proBlocked": "Erstelle nöd möglich: Ufbewahrig über 2 Jahr, Logo und Farb sowie d persönlich Uswärtig sind Premium-Funktione und bruuched es aktivs Abo. Gib do din Lizänzschlüssel ii, oder wähl e churzeri Ufbewahrig bzw. entfern Branding und Uswärtig.", "proTrial": "Premium-Funktione chasch uusprobiere, erstelle chasch si aber nume mit emene aktive Premium-Abo. Hesch eis? Gib une de Lizänzschlüssel ii. Susch: Branding und Uswärtig entferne und Ufbewahrig bis 2 Jahr wähle.", "proLicHint": "Für Premium-Funktione: längeri Ufbewahrig (3, 5, 10 Jahr), eigets Logo mit Farb und persönlichi Uswärtig."});
/* 2.64.0: E-Mail-Adresse ändern */
Object.assign(I18N.de,{"emlH": "E-Mail-Adresse ändern", "emlText": "Deine Anmelde-Adresse ändern. Wir senden einen Bestätigungs-Link an die neue Adresse; erst wenn du ihn öffnest, gilt sie. Passwort, Umfragen, 2FA und Organisation bleiben unverändert.", "emlNew": "Neue E-Mail-Adresse", "emlBtn": "Bestätigungs-Mail senden", "emlSent": "Bestätigungs-Mail an {mail} gesendet. Öffne den Link innerhalb von 24 Stunden. Bis dahin meldest du dich weiter mit der bisherigen Adresse an.", "emlDone": "Deine E-Mail-Adresse wurde geändert. Bitte melde dich mit der neuen Adresse an. Dein Passwort bleibt gleich.", "emlBad": "Dieser Bestätigungs-Link ist ungültig oder abgelaufen. Fordere in den Kontoeinstellungen einen neuen an.", "emlTaken": "Diese E-Mail-Adresse wird bereits verwendet.", "emlSame": "Das ist bereits deine aktuelle Adresse."});
Object.assign(I18N.ch,{"emlH": "E-Mail-Adrässe ändere", "emlText": "Dini Aamäldadrässe ändere. Mir schicked en Bestätigungs-Link a die neui Adrässe; erscht wänn du en ufmachsch, gilt si. Passwort, Umfrage, 2FA und Organisation blibed glich.", "emlNew": "Neui E-Mail-Adrässe", "emlBtn": "Bestätigungs-Mail schicke", "emlSent": "Bestätigungs-Mail a {mail} gschickt. Mach de Link innerhalb vo 24 Stunde uf. Bis dahin meldisch di wiiterhin mit de bisherige Adrässe aa.", "emlDone": "Dini E-Mail-Adrässe isch gänderet worde. Bitte meld di mit de neue Adrässe aa. Dis Passwort bliibt glich.", "emlBad": "De Bestätigungs-Link isch ungültig oder abgloffe. Forder i de Kontoiistellige en neue aa.", "emlTaken": "Die E-Mail-Adrässe wird scho bruucht.", "emlSame": "Das isch scho dini aktuelli Adrässe."});
Object.assign(I18N.de,{"ordCtxLogin": "Du bestellst Premium. Melde dich mit deinem Konto an: Danach geht es automatisch mit der Bestellung weiter und die Lizenz wird deinem Konto zugeordnet.", "ordCtxNew": "Du bestellst Premium. Erstelle dein Konto, mit oder ohne E-Mail-Adresse: Danach geht es automatisch mit der Bestellung weiter. Für die Zahlung (Quittung und Lizenzschlüssel per E-Mail) gibst du in der Bestellung ohnehin eine E-Mail-Adresse an; bei einem Konto mit E-Mail wird sie übernommen.", "ordBack": "Ohne Konto bestellen"});
Object.assign(I18N.ch,{"ordCtxLogin": "Du bestellsch Premium. Meld dich mit dim Konto aa: Nachher gaht es automatisch mit de Bestellig wiiter und d Lizänz wird dim Konto zuegordnet.", "ordCtxNew": "Du bestellsch Premium. Leg dis Konto aa, mit oder ohni E-Mail-Adrässe: Nachher gaht es automatisch mit de Bestellig wiiter. Für d Zahlig (Quittig und Lizänzschlüssel per E-Mail) gisch i de Bestellig sowieso e E-Mail-Adrässe aa; bi eme Konto mit E-Mail wird si übernoh.", "ordBack": "Ohni Konto bestelle"});
/* 2.112.0: Tagesbudget für neue Umfragen */
Object.assign(I18N.de,{"errQuotaFree": "Tageslimit erreicht: Von deiner Verbindung aus wurden heute schon Umfragen mit insgesamt 20 MB erstellt (hauptsächlich durch Bilder). Bitte versuche es morgen wieder, nutze kleinere Bilder oder aktiviere Premium (Lizenzschlüssel eingeben) für ein höheres Limit.", "errQuotaPro": "Tageslimit erreicht: Von deiner Verbindung aus wurden heute schon Umfragen mit insgesamt 500 MB erstellt. Bitte versuche es morgen wieder."});
Object.assign(I18N.ch,{"errQuotaFree": "Tageslimit erreicht: Vo diinere Verbindig us sind hüt scho Umfrage mit total 20 MB erstellt worde (vor allem dur Bilder). Bitte probier s morn nomal, bruuch chliinari Bilder oder aktivier Premium (Lizänzschlüssel iigäh) für es höcheres Limit.", "errQuotaPro": "Tageslimit erreicht: Vo diinere Verbindig us sind hüt scho Umfrage mit total 500 MB erstellt worde. Bitte probier s morn nomal."});
/* 2.111.0: Header-Bild */
Object.assign(I18N.de,{"hdrL": "Header-Bild (optional)", "hdrAdd": "Header-Bild hinzufügen", "hdrHint": "JPG, PNG oder WebP. Das Format wählst du frei – nach dem Hochladen schneidest du das Bild zu. Bis 300 KB, mit Premium bis 1 MB in höherer Auflösung.", "hdrMeta": "{w} × {h} px · {kb} KB", "hdrRecrop": "Zuschnitt ändern", "hdrReplace": "Bild ersetzen", "hdrRemove": "Entfernen", "hdrRemoved": "Header-Bild entfernt.", "hdrAltL": "Bildbeschreibung (optional)", "hdrAltHint": "Für Screenreader. Leer lassen, wenn das Bild nur zur Gestaltung dient.", "hdrNoSave": "Header-Bilder werden in Vorlagen und Entwürfen nicht gespeichert.", "hdrBigWarn": "Das Bild ist grösser als 300 KB – das ist eine Premium-Funktion.", "hdrShrink": "Auf 300 KB verkleinern", "hdrErrPro": "Ein Header-Bild über 300 KB braucht Premium. Bitte verkleinern oder die Lizenz aktivieren.", "hdrDlgH": "Bild zuschneiden", "hdrDlgHint": "Ziehe den Rahmen oder seine Griffe. Mit den Pfeiltasten verschiebst du ihn, mit Umschalt + Pfeiltasten änderst du die Grösse.", "hdrRatio": "Format", "hdrFree": "Frei", "hdrBanner": "Banner 4:1", "hdrOrig": "Original", "hdrCropAria": "Bildausschnitt", "hdrOut": "Ergebnis: {w} × {h} px", "hdrApply": "Übernehmen", "hdrCancel": "Abbrechen", "hdrBusy": "Wird verarbeitet …", "hdrErrType": "Dieses Bild kann nicht gelesen werden. Bitte JPG, PNG oder WebP wählen.", "hdrErrSize": "Die Datei ist zu gross (höchstens 25 MB).", "hdrErrBig": "Das Bild lässt sich nicht klein genug speichern. Bitte einen kleineren Ausschnitt wählen.", "hdrErrSmall": "Der Ausschnitt ist zu klein. Bitte einen grösseren Bereich wählen."});
Object.assign(I18N.ch,{"hdrL": "Header-Bild (optional)", "hdrAdd": "Header-Bild hinzuefüege", "hdrHint": "JPG, PNG oder WebP. S Format wählsch frei – nach em Ufelade schniidsch s Bild zue. Bis 300 KB, mit Premium bis 1 MB i höcherer Uflösig.", "hdrMeta": "{w} × {h} px · {kb} KB", "hdrRecrop": "Zueschnitt ändere", "hdrReplace": "Bild ersetze", "hdrRemove": "Entferne", "hdrRemoved": "Header-Bild entfernt.", "hdrAltL": "Bildbeschriibig (optional)", "hdrAltHint": "Für Screenreader. Leer lah, wenn s Bild nur zur Gstaltig da isch.", "hdrNoSave": "Header-Bilder werded i Vorlage und Entwürf nöd gspeicheret.", "hdrBigWarn": "S Bild isch grösser als 300 KB – das isch e Premium-Funktion.", "hdrShrink": "Uf 300 KB verchliinere", "hdrErrPro": "Es Header-Bild über 300 KB bruucht Premium. Bitte verchliinere oder d Lizänz aktiviere.", "hdrDlgH": "Bild zueschniide", "hdrDlgHint": "Zieh de Rahme oder sini Griff. Mit de Pfiiltaschte verschiebsch en, mit Umschalt + Pfiiltaschte änderisch d Gröössi.", "hdrRatio": "Format", "hdrFree": "Frei", "hdrBanner": "Banner 4:1", "hdrOrig": "Original", "hdrCropAria": "Bildusschnitt", "hdrOut": "Ergäbnis: {w} × {h} px", "hdrApply": "Übernäh", "hdrCancel": "Abbräche", "hdrBusy": "Wird verarbeitet …", "hdrErrType": "Das Bild chan nöd gläse werde. Bitte JPG, PNG oder WebP uswähle.", "hdrErrSize": "D Datei isch z gross (höchschtens 25 MB).", "hdrErrBig": "S Bild lat sich nöd chlii gnueg speichere. Bitte en chliinere Usschnitt wähle.", "hdrErrSmall": "De Usschnitt isch z chlii. Bitte en grössere Bereich wähle."});
/* 2.110.0: Fragetyp «E-Mail» und Verteiler-Abgleich */
Object.assign(I18N.de,{"t_email": "E-Mail-Adresse", "mlQHint": "Antworten werden als E-Mail-Adresse geprüft. In der Auswertung kannst du sie mit deinem Mailverteiler abgleichen (Premium).", "tabMail": "Verteiler-Abgleich", "mlH": "Mit Mailverteiler abgleichen", "mlIntro": "Lade deine Verteilerliste hoch oder füge die Adressen ein. Du siehst sofort, wer die Umfrage schon ausgefüllt hat und wem du eine Erinnerung senden kannst.", "mlPrivacyH": "Wird nicht gespeichert.", "mlPrivacy": "Die Liste wird nur in diesem Browser verarbeitet und weder an unseren Server gesendet noch gespeichert. Nach dem Schliessen oder Neuladen der Seite ist sie nicht mehr verfügbar – lade sie bei Bedarf erneut hoch.", "mlLocked": "Der Abgleich ist eine Premium-Funktion und braucht eine aktive Premium-Lizenz.", "mlQ": "E-Mail-Frage für den Abgleich", "mlTextL": "Adressen einfügen", "mlTextPh": "anna@beispiel.ch; ben@beispiel.ch", "mlTextHint": "Durch Semikolon getrennt. Komma, Zeilenumbrüche und Kopien aus dem Mailprogramm («Name <adresse>») funktionieren auch.", "mlRun": "Abgleichen", "mlFile": "Excel- oder CSV-Datei wählen", "mlFileHint": "Excel (.xlsx) oder CSV: Alle E-Mail-Adressen der Datei werden übernommen. Ältere Excel-Dateien (.xls) bitte zuerst als .xlsx oder CSV speichern.", "mlClear": "Liste entfernen", "mlCleared": "Liste entfernt.", "mlSrcFile": "Datei «{f}»", "mlSrcText": "Eingefügte Adressen", "mlRead": "{n} Adressen gelesen", "mlDup": "{n} doppelte entfernt", "mlBad": "{n} Einträge ohne gültige Adresse übersprungen", "mlEmpty": "Keine gültigen E-Mail-Adressen gefunden. Prüfe die Eingabe oder die Datei.", "mlNeedInput": "Bitte zuerst Adressen einfügen oder eine Datei wählen.", "mlErrXls": "Ältere Excel-Dateien (.xls) können nicht gelesen werden. Bitte in Excel als .xlsx oder CSV speichern und erneut wählen.", "mlErrFormat": "Diese Datei kann nicht gelesen werden. Bitte eine Excel-Datei (.xlsx) oder CSV wählen – oder die Adressen einfügen.", "mlErrBig": "Die Datei ist zu gross (höchstens 10 MB). Bitte nur die Spalte mit den Adressen als CSV speichern.", "mlErrBrowser": "Dieser Browser kann Excel-Dateien nicht entpacken. Bitte als CSV speichern oder die Adressen einfügen.", "mlTooMany": "Abgeglichen werden höchstens {n} Adressen; weitere wurden nicht berücksichtigt.", "mlReading": "Datei wird gelesen …", "mlResH": "Ergebnis", "mlSum": "{a} von {n} Adressen haben teilgenommen.", "mlStatOpen": "noch nicht erfasst", "mlStatDone": "bereits erfasst", "mlStatList": "auf der Liste", "mlOpenH": "Noch nicht erfasst ({n})", "mlDoneH": "Bereits erfasst ({n})", "mlExtraH": "In der Umfrage, aber nicht auf der Liste ({n})", "mlExtraHint": "Andere Adresse oder Tippfehler? Diese Antworten passen zu keiner Adresse der Liste.", "mlCopy": "Adressen kopieren", "mlCopyFail": "Kopieren nicht möglich. Bitte die Adressen in der Liste markieren und von Hand kopieren.", "mlMail": "Erinnerung im Mailprogramm öffnen", "mlMailHint": "Die Adressen stehen im BCC-Feld, damit sich die Empfängerinnen und Empfänger nicht gegenseitig sehen. Versendet wird aus deinem eigenen Mailprogramm.", "mlMailHintLong": "Viele Adressen: Das Mailprogramm öffnet sich ohne Empfänger, die Adressen werden dabei kopiert. Füge sie ins BCC-Feld ein.", "mlMailLong": "Adressen kopiert – bitte im Mailprogramm ins BCC-Feld einfügen.", "mlMailSubj": "Erinnerung: {t}", "mlMailBody": "Hallo\n\nBitte nimm an der Umfrage «{t}» teil:\n{l}\n\nVielen Dank!", "mlAllDone": "Alle Adressen der Liste haben teilgenommen.", "mlNoneDone": "Noch niemand von der Liste hat teilgenommen.", "mlMore": "Alle anzeigen ({n} weitere)"});
Object.assign(I18N.ch,{"t_email": "E-Mail-Adrässe", "mlQHint": "Antworte werded als E-Mail-Adrässe prüeft. I de Uswärtig chasch si mit dim Mailverteiler abgliiche (Premium).", "tabMail": "Verteiler-Abgliich", "mlH": "Mit Mailverteiler abgliiche", "mlIntro": "Lad dini Verteilerlischte ufe oder füeg d Adrässe ii. Du gsehsch sofort, wer d Umfrag scho usgfüllt het und wem du e Erinnerig chasch schicke.", "mlPrivacyH": "Wird nöd gspeicheret.", "mlPrivacy": "D Lischte wird nur i dem Browser verarbeitet und weder a eusen Server gschickt no gspeicheret. Nach em Schliesse oder Neulade vo de Siite isch si nüme verfüegbar – lad si bi Bedarf nomal ufe.", "mlLocked": "De Abgliich isch e Premium-Funktion und bruucht e aktivi Premium-Lizänz.", "mlQ": "E-Mail-Frag für de Abgliich", "mlTextL": "Adrässe iifüege", "mlTextPh": "anna@biispiel.ch; ben@biispiel.ch", "mlTextHint": "Mit Semikolon trännt. Komma, Ziileumbrüch und Kopie us em Mailprogramm («Name <adrässe>») gönd au.", "mlRun": "Abgliiche", "mlFile": "Excel- oder CSV-Datei uswähle", "mlFileHint": "Excel (.xlsx) oder CSV: Alli E-Mail-Adrässe us de Datei werded übernoh. Ältere Excel-Dateie (.xls) bitte zerscht als .xlsx oder CSV speichere.", "mlClear": "Lischte entferne", "mlCleared": "Lischte entfernt.", "mlSrcFile": "Datei «{f}»", "mlSrcText": "Iigfüegti Adrässe", "mlRead": "{n} Adrässe gläse", "mlDup": "{n} doppleti entfernt", "mlBad": "{n} Iiträg ohni gültigi Adrässe übersprunge", "mlEmpty": "Kei gültigi E-Mail-Adrässe gfunde. Prüef d Iigab oder d Datei.", "mlNeedInput": "Bitte zerscht Adrässe iifüege oder e Datei uswähle.", "mlErrXls": "Ältere Excel-Dateie (.xls) chönd nöd gläse werde. Bitte im Excel als .xlsx oder CSV speichere und nomal uswähle.", "mlErrFormat": "Die Datei chan nöd gläse werde. Bitte e Excel-Datei (.xlsx) oder CSV uswähle – oder d Adrässe iifüege.", "mlErrBig": "D Datei isch z gross (höchschtens 10 MB). Bitte nur d Spalte mit de Adrässe als CSV speichere.", "mlErrBrowser": "De Browser chan Excel-Dateie nöd entpacke. Bitte als CSV speichere oder d Adrässe iifüege.", "mlTooMany": "Abgliche werded höchschtens {n} Adrässe; wiiteri sind nöd berücksichtigt worde.", "mlReading": "Datei wird gläse …", "mlResH": "Ergäbnis", "mlSum": "{a} vo {n} Adrässe händ mitgmacht.", "mlStatOpen": "no nöd erfasst", "mlStatDone": "scho erfasst", "mlStatList": "uf de Lischte", "mlOpenH": "No nöd erfasst ({n})", "mlDoneH": "Scho erfasst ({n})", "mlExtraH": "I de Umfrag, aber nöd uf de Lischte ({n})", "mlExtraHint": "Anderi Adrässe oder Tippfehler? Die Antworte passed zu kei Adrässe vo de Lischte.", "mlCopy": "Adrässe kopiere", "mlCopyFail": "Kopiere nöd möglich. Bitte d Adrässe i de Lischte markiere und vo Hand kopiere.", "mlMail": "Erinnerig im Mailprogramm ufmache", "mlMailHint": "D Adrässe stönd im BCC-Fäld, damit sich d Empfängerinne und Empfänger nöd gägesiitig gsehnd. Verschickt wird us dim eigete Mailprogramm.", "mlMailHintLong": "Vill Adrässe: S Mailprogramm gaht ohni Empfänger uf, d Adrässe werded debii kopiert. Füeg si is BCC-Fäld ii.", "mlMailLong": "Adrässe kopiert – bitte im Mailprogramm is BCC-Fäld iifüege.", "mlMailSubj": "Erinnerig: {t}", "mlMailBody": "Hoi\n\nBitte mach bi de Umfrag «{t}» mit:\n{l}\n\nMerci vilmal!", "mlAllDone": "Alli Adrässe vo de Lischte händ mitgmacht.", "mlNoneDone": "No niemer vo de Lischte het mitgmacht.", "mlMore": "Alli aazeige ({n} wiiteri)"});
/* Nachfragen / abhängige Fragen (seit 2.90.0) */
Object.assign(I18N.de,{"depBtn": "↳ Nachfrage", "depBtnN": "↳ Nachfrage ({n})", "depBtnTip": "Zusätzliche Frage, die nur erscheint, wenn diese Option gewählt wird", "depCap": "Wenn «{o}» gewählt wird, erscheint:", "depMore": "+ Weitere Nachfrage zu «{o}»", "depHintOpt": "Mit «↳ Nachfrage» erscheint beim Ausfüllen ein zusätzliches Feld, sobald die Option gewählt ist.", "depDelOpt": "Zu dieser Option gehören {n} Nachfrage(n). Sie werden mit der Option entfernt. Fortfahren?", "depDelParent": "Zu dieser Frage gehören {n} Nachfrage(n). Sie werden mit der Frage entfernt. Fortfahren?", "depTypeLoss": "Dieser Fragetyp unterstützt keine Nachfragen. Die {n} vorhandene(n) Nachfrage(n) werden entfernt. Fortfahren?", "qRequiredDep": "Pflichtfrage (gilt nur, wenn sichtbar)", "errDep": "Frage {n}: Die Nachfrage gehört zu einer Option, die es nicht mehr gibt oder die keinen Text hat.", "depMeta": "Nur bei «{o}» (Frage {n})"});
Object.assign(I18N.de,{"depSwitch": "Abhängige Zusatzfragen verwenden", "depSwitchLock": "Solange Nachfragen vorhanden sind, bleibt der Schalter an. Entfernen Sie zuerst die Nachfragen.", "depAreaBtn": "+ Bereich", "depAreaTip": "Mehrere zusammengehörige Nachfragen unter einem Namen gruppieren", "depAreaName": "Name des Bereichs (nur im Editor, in der Auswertung und im Export sichtbar)", "depAreaDef": "Bereich", "depAreaMore": "+ Frage im Bereich", "depMetaA": "Nur bei «{o}» · Bereich «{g}» (Frage {n})"});
Object.assign(I18N.ch,{"depSwitch": "Abhängigi Zuesatzfrage bruuche", "depSwitchLock": "Solangs Nachfrage het, blibt dr Schalter aa. Entfernit zersch d Nachfrage.", "depAreaBtn": "+ Bereich", "depAreaTip": "Mehreri zämegghörigi Nachfrage under eim Name gruppiere", "depAreaName": "Name vom Bereich (nume im Editor, i dr Uuswertig und im Export sichtbar)", "depAreaDef": "Bereich", "depAreaMore": "+ Frag im Bereich", "depMetaA": "Nume bi «{o}» · Bereich «{g}» (Frag {n})"});
Object.assign(I18N.ch,{"depBtn": "↳ Nachfrag", "depBtnN": "↳ Nachfrag ({n})", "depBtnTip": "Zuesätzligi Frag, wo nur erschiint, wenn die Option gwählt wird", "depCap": "Wenn «{o}» gwählt wird, erschiint:", "depMore": "+ Wiiteri Nachfrag zu «{o}»", "depHintOpt": "Mit «↳ Nachfrag» erschiint bim Uusfülle es zuesätzlichs Fäld, sobald d Option gwählt isch.", "depDelOpt": "Zu dere Option ghöred {n} Nachfrag(e). Si wärded mit de Option entfernt. Wiiter?", "depDelParent": "Zu dere Frag ghöred {n} Nachfrag(e). Si wärded mit de Frag entfernt. Wiiter?", "depTypeLoss": "Dä Fragetyp unterstützt kei Nachfrage. Die {n} vorhandeni Nachfrag(e) wärded entfernt. Wiiter?", "qRequiredDep": "Pflichtfrag (gilt nume, wenn sichtbar)", "errDep": "Frag {n}: D Nachfrag ghört zunere Option, wo’s nüme git oder wo kei Text het.", "depMeta": "Nume bi «{o}» (Frag {n})"});
/* Abschnitte (Seiten) und Fortschrittsbalken (seit 2.120.0) */
Object.assign(I18N.de,{"secAdd": "+ Abschnitt (neue Seite)", "secN": "Abschnitt {n}", "secFirst": "Erste Seite", "secSub": "Neue Seite – Teilnehmende klicken vorher auf «Weiter».", "secTitle": "Titel des Abschnitts (optional)", "secDesc": "Beschreibung des Abschnitts (optional)", "secDel": "Abschnitt entfernen – die Fragen bleiben erhalten", "secEmpty": "Füge jetzt unten eine Frage hinzu. Sie erscheint auf dieser neuen Seite.", "fpNext": "Weiter", "fpPrev": "Zurück", "fpPage": "Seite {n} von {m}", "fpAria": "Fortschritt", "fpPct": "{n} %", "fpText": "{p} % beantwortet"});
Object.assign(I18N.ch,{"secAdd": "+ Abschnitt (neui Siite)", "secN": "Abschnitt {n}", "secFirst": "Erschti Siite", "secSub": "Neui Siite – Teilnehmende klicked vorher uf «Wiiter».", "secTitle": "Titel vom Abschnitt (optional)", "secDesc": "Beschriibig vom Abschnitt (optional)", "secDel": "Abschnitt entferne – d Frage blibed erhalte", "secEmpty": "Füeg jetzt une e Frag dezue. Si erschiint uf dere neue Siite.", "fpNext": "Wiiter", "fpPrev": "Zrugg", "fpPage": "Siite {n} vo {m}", "fpAria": "Fortschritt", "fpPct": "{n} %", "fpText": "{p} % beantwortet"});
// seit 2.151.0: Sortieren/Filtern im Ausdruck, Löschen aus der Liste, Aufräumen gelöschter Einträge (de/ch hier, alle Sprachen in media/i18n/survey.<Sprache>.json)
Object.assign(I18N.de,{"pvFlt": "Sortieren und filtern", "pvFrom": "Von", "pvTo": "Bis", "pvAllDays": "Alle Tage", "pvSubQ": "Teilgruppe nach Antwort", "pvSubAll": "Alle Antworten", "pvSubO": "Nur Personen mit der Antwort", "pvSubPick": "Antwort wählen …", "pvSubMeta": "Teilgruppe: {q} = {o}", "pvOptSort": "Antwortoptionen sortieren", "pvOptIn": "Wie erfasst", "pvOptCnt": "Nach Häufigkeit", "pvQs": "Fragen im Ausdruck", "pvFReset": "Sortierung und Filter zurücksetzen", "pvCountF": "Antworten: {n} von {m}", "delEntryS": "Umfrage löschen", "delEntryT": "Terminsuche löschen", "delEntryAriaS": "Umfrage «{t}» löschen", "delEntryAriaT": "Terminsuche «{t}» löschen", "delEntryAskS": "Umfrage «{t}» endgültig löschen? Alle Antworten werden gelöscht. Das lässt sich nicht rückgängig machen.", "delEntryAskT": "Terminsuche «{t}» endgültig löschen? Alle Antworten werden gelöscht. Das lässt sich nicht rückgängig machen.", "delEntryOk": "Endgültig löschen", "delEntrySkip": "Löschen nicht möglich. Der gespeicherte Admin-Link ist nicht mehr gültig. Du kannst den Eintrag mit «Aus Liste entfernen» entfernen.", "delEntryDoneS": "Umfrage gelöscht.", "delEntryDoneT": "Terminsuche gelöscht.", "goneRemoved": "Diese Umfrage wurde gelöscht oder ist abgelaufen. Sie steht nicht mehr in deiner Liste."});
Object.assign(I18N.ch,{"pvFlt": "Sortiere und filtere", "pvFrom": "Vo", "pvTo": "Bis", "pvAllDays": "Alli Täg", "pvSubQ": "Teilgruppe nach Antwort", "pvSubAll": "Alli Antworte", "pvSubO": "Nur Persone mit de Antwort", "pvSubPick": "Antwort wähle …", "pvSubMeta": "Teilgruppe: {q} = {o}", "pvOptSort": "Antwortoptione sortiere", "pvOptIn": "Wie erfasst", "pvOptCnt": "Nach Hüüfigkeit", "pvQs": "Frage im Uusdruck", "pvFReset": "Sortierig und Filter zruggsetze", "pvCountF": "Antworte: {n} vo {m}", "delEntryS": "Umfrag lösche", "delEntryT": "Terminsuechi lösche", "delEntryAriaS": "Umfrag «{t}» lösche", "delEntryAriaT": "Terminsuechi «{t}» lösche", "delEntryAskS": "Umfrag «{t}» definitiv lösche? Alli Antworte wärded glöscht. Das chasch nöd rückgängig mache.", "delEntryAskT": "Terminsuechi «{t}» definitiv lösche? Alli Antworte wärded glöscht. Das chasch nöd rückgängig mache.", "delEntryOk": "Definitiv lösche", "delEntrySkip": "Lösche nöd möglich. De gspeicheret Admin-Link isch nüme gültig. Du chasch de Iitrag mit «Us Lischte entferne» entferne.", "delEntryDoneS": "Umfrag glöscht.", "delEntryDoneT": "Terminsuechi glöscht.", "goneRemoved": "Die Umfrag isch glöscht oder abgloffe. Si staht nüme i dinere Lischte."});
/* Laufende Umfrage bearbeiten, gleicher Link (seit 2.131.0; de/ch eingebaut, fr/it/en aus i18n/survey.*.json) */
Object.assign(I18N.de,{"editForm": "Umfrage bearbeiten", "editH": "Umfrage bearbeiten", "editSave": "Änderungen speichern", "editCancel": "Abbrechen", "editSaving": "Wird gespeichert …", "editHintT": "Du bearbeitest «{t}».", "editHintLinks": "Teilnehmer- und Admin-Link bleiben gleich. Bisherige Antworten bleiben erhalten.", "editHintNewQ": "Neue Fragen sind bei bisherigen Antworten leer. Bei Fragen mit Antworten lässt sich der Fragetyp nur noch eingeschränkt ändern.", "editTypeLocked": "Fragetyp gesperrt: {n} Antwort(en) vorhanden.", "editTypeLimited": "{n} Antwort(en) vorhanden: nur Fragetypen mit gleichem Antwortformat wählbar.", "editRmConfirm": "Diese Fragen bzw. Optionen haben bereits Antworten und werden entfernt:\n{list}\n\nDie Antworten werden danach nicht mehr angezeigt, ausgewertet oder exportiert. Fortfahren?", "editLeave": "Deine Änderungen sind noch nicht gespeichert. Verwerfen und zurück zur Auswertung?", "editSaved": "Änderungen gespeichert. Die Links bleiben gleich.", "editFail": "Das hat nicht geklappt. Bitte lade die Seite neu und versuche es nochmals.", "optRemoved": "(entfernte Option)"});
Object.assign(I18N.ch,{"editForm": "Umfrag bearbeite", "editH": "Umfrag bearbeite", "editSave": "Änderige speichere", "editCancel": "Abbräche", "editSaving": "Wird gspeicheret …", "editHintT": "Du bearbeitisch «{t}».", "editHintLinks": "Teilnehmer- und Admin-Link bliibed glich. Bisherigi Antworte bliibed erhalte.", "editHintNewQ": "Neui Frage sind bi bisherige Antworte leer. Bi Frage mit Antworte chasch de Fragetyp nur no iigschränkt ändere.", "editTypeLocked": "Fragetyp gsperrt: {n} Antwort(e) da.", "editTypeLimited": "{n} Antwort(e) da: nur Fragetype mit glichem Antwortformat wählbar.", "editRmConfirm": "Die Frage bzw. Optione händ scho Antworte und werded entfernt:\n{list}\n\nD Antworte werded nachher nüme aazeigt, usgwärtet oder exportiert. Wiitermache?", "editLeave": "Dini Änderige sind no nöd gspeicheret. Verwerfe und zrugg zur Uswärtig?", "editSaved": "Änderige gspeicheret. D Links bliibed glich.", "editFail": "Das het nöd klappt. Bitte lad d Siite neu und probier nomal.", "optRemoved": "(entfernti Option)"});
/* Als neue Umfrage kopieren (seit 2.121.0) */
Object.assign(I18N.de,{"dupForm": "Als neue Umfrage kopieren", "dupNeedPro": "Kopieren ist eine Premium-Funktion (Pro, Team oder Organisation).", "dupHint": "Kopie von «{t}»: Du kannst alles anpassen. Antworten werden nicht übernommen. «Umfrage erstellen» ergibt eine neue Umfrage mit neuen Links.", "dupFail": "Die Kopie konnte nicht geöffnet werden. Bitte versuche es nochmals."});
Object.assign(I18N.ch,{"dupForm": "Als neui Umfrag kopiere", "dupNeedPro": "Kopiere isch e Premium-Funktion (Pro, Team oder Organisation).", "dupHint": "Kopie vo «{t}»: Du chasch alles aapasse. Antworte werded nöd übernoh. «Umfrag erstelle» git e neui Umfrag mit neue Links.", "dupFail": "D Kopie het nöd chöne göffnet werde. Bitte probier nomal."});
/* E-Mail-Adresse prüfen (seit 2.147.0) */
Object.assign(I18N.de,{"errMailFmt": "Bitte eine E-Mail-Adresse im Format name@domain.ch eingeben."});
Object.assign(I18N.ch,{"errMailFmt": "Bitte e E-Mail-Adrässe im Format name@domain.ch iigäh."});
/* Mehrsprachige Umfragen (seit 2.146.0; de/ch eingebaut, fr/it/en aus i18n/survey.*.json) */
Object.assign(I18N.de,{"lgTaken":"bereits gewählt","lgTitle": "Mehrsprachige Umfrage", "lgHint": "Erstelle deine Umfrage in mehreren Sprachen. Zu jedem Text erscheint ein Feld pro Sprache. Die Auswertung erfolgt in der Hauptsprache.", "lgCount": "Anzahl Sprachen", "lgCount1": "1 (nur eine Sprache)", "lgMain": "Hauptsprache", "lgLangN": "Sprache {n}", "lgPick": "Bitte wählen", "lgOther": "Andere Sprache …", "lgName": "Name der Sprache", "lgNamePh": "z. B. Español", "lgRecog": "Erkannt: {l}", "lgDup": "Diese Sprache ist bereits gewählt.", "errLgLang": "Bitte wähle für jede Sprache eine Sprache aus oder gib ihren Namen ein.", "lgFallback": "Bleibt eine Übersetzung leer, sehen Teilnehmende den Text der Hauptsprache.", "lgLinksH": "Teilnahme-Links je Sprache", "lgLinkAll": "Alle Sprachen (mit Sprachwahl)", "lgPickHint": "Bitte wähle die Sprache für diese Umfrage.", "lgSwitch": "Sprache", "xSheetAll": "Gesamt", "xLang": "Sprache"});
Object.assign(I18N.ch,{"lgTaken":"scho gwählt","lgTitle": "Mehrsprachigi Umfrag", "lgHint": "Erstell dini Umfrag i mehrere Sprache. Zu jedem Text gits es Feld pro Sprach. D Uswärtig lauft i de Hauptsprach.", "lgCount": "Aazahl Sprache", "lgCount1": "1 (nur ei Sprach)", "lgMain": "Hauptsprach", "lgLangN": "Sprach {n}", "lgPick": "Bitte wähle", "lgOther": "Anderi Sprach …", "lgName": "Name vo de Sprach", "lgNamePh": "z. B. Español", "lgRecog": "Erkannt: {l}", "lgDup": "Die Sprach isch scho gwählt.", "errLgLang": "Bitte wähl für jedi Sprach e Sprach us oder gib ihre Name ii.", "lgFallback": "Blibt e Übersetzig leer, gsehnd Teilnehmendi de Text vo de Hauptsprach.", "lgLinksH": "Teilnahme-Links pro Sprach", "lgLinkAll": "Alli Sprache (mit Sprachwahl)", "lgPickHint": "Bitte wähl d Sprach für die Umfrag.", "lgSwitch": "Sprach", "xSheetAll": "Gesamt", "xLang": "Sprach"});
/* Formatierte Beschreibungen (seit 2.122.0) */
Object.assign(I18N.de,{"rtBar": "Textformatierung", "rtBold": "Fett", "rtItalic": "Kursiv", "rtUnderline": "Unterstrichen", "rtColor": "Textfarbe", "rtColorNone": "Schwarz (Standard)", "rtColorNoneDark": "Weiss (Standard)", "rtRed": "Rot", "rtOrange": "Orange", "rtGreen": "Grün", "rtBlue": "Blau", "rtViolet": "Violett", "rtGray": "Grau", "rtCtrl": "Strg"});
Object.assign(I18N.ch,{"rtBar": "Textformatierig", "rtBold": "Fett", "rtItalic": "Kursiv", "rtUnderline": "Understriche", "rtColor": "Textfarb", "rtColorNone": "Schwarz (Standard)", "rtColorNoneDark": "Wiiss (Standard)", "rtRed": "Rot", "rtOrange": "Orange", "rtGreen": "Grüen", "rtBlue": "Blau", "rtViolet": "Violett", "rtGray": "Grau", "rtCtrl": "Strg"});
const LANG_HTML={de:'de',ch:'de-CH',fr:'fr-CH',it:'it-CH',en:'en'};
const NUM_LOCALE={de:'de-CH',ch:'de-CH',fr:'fr-CH',it:'it-CH',en:'en-GB'};
if(TSU.dict&&LANG_HTML[TSU.lang]&&!I18N[TSU.lang])I18N[TSU.lang]=TSU.dict;
let lang=(LANG_HTML[TSU.lang]&&I18N[TSU.lang])?TSU.lang:'de';
const pollBase=()=>TSU.domains&&TSU.domains[lang]?TSU.domains[lang]+'/':(TSU.rootUrl?TSU.rootUrl+(lang==='de'?'':lang+'/'):TSU.pollLinkBase); /* 2.59.2: Mehrdomain – Link auf der Domain der gewählten Sprache */
const t=(k,vars)=>{let s=(I18N[lang]&&I18N[lang][k])??I18N.de[k]??k;if(vars)for(const[a,b]of Object.entries(vars))s=s.split('{'+a+'}').join(String(b));return s;};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function applyLang(){
  document.documentElement.lang=LANG_HTML[lang]||'de';
  document.querySelectorAll('[data-i-aria]').forEach(el=>{el.setAttribute('aria-label',t(el.dataset.iAria))});
  if(window.tsuLangMark)window.tsuLangMark(lang);
  document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=t(el.dataset.i)});
  document.querySelectorAll('[data-i-title]').forEach(el=>{el.title=t(el.dataset.iTitle)});
  document.querySelectorAll('[data-i-ph]').forEach(el=>{el.placeholder=t(el.dataset.iPh)});
  if(window.TSU_RT)TSU_RT.relabel(); // seit 2.122.0: Werkzeugleiste der formatierten Beschreibungen
  if(state.view==='builder'){renderBuilder();tplRender();scRender();hdrRender();}
  if(state.view==='fill'){mlFollowUi();renderFill();}
  if(state.view==='lang')mlPickRender(); // seit 2.146.0
  if(state.view==='admin')renderAdmin();
  if(state.view==='account')renderAccount();
  renderAccBtn();
}
/* Sprachmenü: Umschalten ohne Neuladen, Adresse (Präfix und Seitenname) und Link-Basis passen sich an. */
const DICT_P={};
async function loadDict(l){
  if(I18N[l])return true;
  if(DICT_P[l])return DICT_P[l];
  return DICT_P[l]=loadDict1(l).then(ok=>{if(!ok)delete DICT_P[l];return ok;});
}
async function loadDict1(l){
  try{
    const r=await fetch(((TSU.i18n&&TSU.i18n.base)||'/media/com_terminsuche/i18n/')+'survey.'+l+'.json?v='+encodeURIComponent((TSU.i18n&&TSU.i18n.v)||''),{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)return false;
    const d=await r.json();if(!d||typeof d!=='object')return false;
    I18N[l]=d;return true;
  }catch(e){return false;}
}
function langUrl(l){
  const m=location.pathname.match(/^(\/(?:de|ch|fr|it|en))(\/.*)?$/);
  const base=TSU.rootUrl?new URL(TSU.rootUrl).pathname.replace(/\/$/,''):'';
  let path=m?(m[2]||'/'):location.pathname.slice(base.length)||'/';
  const hadPrefix=!!m;
  if(!m&&base&&location.pathname.indexOf(base)!==0)path=location.pathname;
  const first=path.split('/')[1]||'';
  let rest=path;
  for(const k of Object.keys(TSU.slugs||{})){
    const v=TSU.slugs[k];
    if(Object.values(v).includes(first)){rest='/'+(v[l==='ch'?'de':l]||v.de)+path.slice(first.length+1);break;}
  }
  const pre=(l==='de'&&!hadPrefix)?'':'/'+l;
  return base+pre+(rest==='/'&&pre===''?'/':rest)+location.search+location.hash;
}
async function setLang(l){
  if(!LANG_HTML[l]||l===lang)return;
  if(!(await loadDict(l)))return toast(t('errNet'));
  const url=langUrl(l);
  lang=l;
  if(!(TSU.domains&&TSU.domains[l])){try{history.replaceState(history.state,'',url);}catch(e){}} // 2.59.2: Mehrdomain – Adresse bleibt, Sprache wechselt nur in der Seite
  if(TSU.routesL&&TSU.routesL[l]){TSU.routes=TSU.routesL[l];PATH_CREATE=TSU.routes.survey;}
  applyLang();
}
/* 2.52.1: Wörterbücher schon beim Öffnen des Sprachmenüs laden, damit der erste Klick sofort wirkt (kein zweiter Klick nötig). */
function prefetchDicts(){Object.keys(LANG_HTML).forEach(k=>{if(k!==lang)loadDict(k);});}
['pointerover','focusin','touchstart'].forEach(ev=>document.addEventListener(ev,e=>{if(e.target.closest&&e.target.closest('#tsLang'))prefetchDicts();},{passive:true,once:false}));
if('requestIdleCallback' in window)requestIdleCallback(prefetchDicts,{timeout:4000});else setTimeout(prefetchDicts,2500);
/* 2.58.0: Mehrere Domains – jede Sprache hat ihre eigene Domain. Ein Sprachwechsel öffnet dieselbe Seite auf der Domain der Zielsprache;
   Abfrage (?p=…) und Fragment (#Schlüssel) wandern mit (das Fragment verlässt den Browser nicht). Ohne TSU.domains (Präfix-Modell) bleibt alles wie bisher. */
function domainUrl(l,dom){
  const m=location.pathname.match(/^\/(?:de|ch|fr|it|en)(\/.*)?$/);
  let path=m?(m[1]||'/'):location.pathname;
  const first=path.split('/')[1]||'';
  for(const k of Object.keys(TSU.slugs||{})){
    const v=TSU.slugs[k];
    if(Object.values(v).includes(first)){path='/'+(v[l==='ch'?'de':l]||v.de)+path.slice(first.length+1);break;}
  }
  return dom+path+location.search+location.hash;
}
document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('#tsLang a[data-lang]');
  if(!a)return;
  e.preventDefault();
  const dom=TSU.domains&&TSU.domains[a.dataset.lang];
  /* 2.59.2: Zur Domain der Zielsprache wechseln nur auf der unberührten Startseite. Sobald etwas erfasst oder eine Umfrage geöffnet ist,
     bleibt die Seite stehen (andere Domain = anderer Speicher, Eingaben gingen verloren); die Sprache wechselt dann nur in der Seite. */
  if(dom&&dom!==location.origin&&(!state.view&&!state.dirty)){location.href=domainUrl(a.dataset.lang,dom);return;} // 2.58.0
  if(window.tsuLangMark&&LANG_HTML[a.dataset.lang])window.tsuLangMark(a.dataset.lang);
  setLang(a.dataset.lang).then(()=>{if(window.tsuLangMark)window.tsuLangMark(lang);});
});

function toast(msg){if(!msg)return;const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove('show'),3200);}
const VIEWS=['viewStart','viewBuilder','viewLinks','viewFill','viewMessage','viewLoading','viewAdmin','viewAccount','viewLang']; // seit 2.146.0: viewLang = Sprachwahl mehrsprachiger Umfragen
function show(id){VIEWS.forEach(v=>$(v).hidden=v!==id);{const fp=$('fProg');if(fp)fp.hidden=id!=='viewFill'||!state.fp;} /* seit 2.120.0: Fortschrittsbalken nur beim Ausfüllen */if(id!=='viewFill')applyBranding(null);state.view={viewBuilder:'builder',viewFill:'fill',viewAdmin:'admin',viewAccount:'account',viewLinks:'links',viewLang:'lang'}[id]||'';window.scrollTo(0,0);}

/* ---------- Krypto ---------- */
const enc=new TextEncoder(),dec=new TextDecoder();
const b64u={
  enc:b=>{const u=b instanceof Uint8Array?b:new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');},
  dec:s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw new Error('key');const b=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(b+'='.repeat((4-b.length%4)%4)),c=>c.charCodeAt(0));}
};
const FORM_AAD=enc.encode('tsu1-form');
const respAad=id=>enc.encode('tsu1-resp:'+id);
const pubAad=id=>enc.encode('tsu1-pub:'+id); // Seit 2.16.0
async function importAes(raw){return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
async function aesEncrypt(key,obj,aad){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(JSON.stringify(obj))));const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return b64u.enc(out);}
async function aesDecrypt(key,blob,aad){const d=b64u.dec(blob);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:aad},key,d.slice(12))));}
async function genOwnerKeys(){
  const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const jwk=await crypto.subtle.exportKey('jwk',kp.privateKey);
  const pubRaw=new Uint8Array(await crypto.subtle.exportKey('raw',kp.publicKey));
  return {pub:b64u.enc(pubRaw),d:jwk.d};
}
async function importPub(pubB64){return crypto.subtle.importKey('raw',b64u.dec(pubB64),{name:'ECDH',namedCurve:'P-256'},false,[]);}
async function importPriv(pubB64,d){
  const raw=b64u.dec(pubB64);if(raw.length!==65||raw[0]!==4)throw new Error('key');
  return crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:b64u.enc(raw.slice(1,33)),y:b64u.enc(raw.slice(33,65)),d,ext:true},{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
}
async function hkdfAes(shared,salt,usage){
  const base=await crypto.subtle.importKey('raw',shared,'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:enc.encode('tsu1-response')},base,{name:'AES-GCM',length:256},false,[usage]);
}
async function sealResponse(pubB64,obj,aad){
  const pub=await importPub(pubB64);
  const eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const epk=new Uint8Array(await crypto.subtle.exportKey('raw',eph.publicKey));
  const shared=await crypto.subtle.deriveBits({name:'ECDH',public:pub},eph.privateKey,256);
  const key=await hkdfAes(shared,epk,'encrypt');
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(JSON.stringify(obj))));
  const out=new Uint8Array(65+12+ct.length);out.set(epk);out.set(iv,65);out.set(ct,77);return b64u.enc(out);
}
async function openResponse(priv,blob,aad){
  const d=b64u.dec(blob);if(d.length<77+16)throw new Error('short');
  const epk=d.slice(0,65);
  const pub=await crypto.subtle.importKey('raw',epk,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const shared=await crypto.subtle.deriveBits({name:'ECDH',public:pub},priv,256);
  const key=await hkdfAes(shared,epk,'decrypt');
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(65,77),additionalData:aad},key,d.slice(77))));
}

/* ---------- API ---------- */
/* Saubere Adressen: Die App liegt intern im Ordner /f/, sichtbar sind nur
   /neue-umfrage und /u/<ID>#<Schlüssel> (Weiterleitung per .htaccess im Hauptordner). */
const APP_DIR='/f/';
// INTEGRATION (Schritt 3): Daten liegen in der Joomla-Datenbank (Komponente com_terminsuche).
// BACKWARD COMPATIBILITY: gleicher API-Vertrag wie f/api.php; alte Umfragen und Konten werden beim ersten Zugriff übernommen.
const API=TSU.api;
let PATH_CREATE=TSU.routes.survey;
/* INTEGRATION: Bei interner Navigation bestimmt die Zieladresse die Ansicht.
   Der Modus wird im Verlauf mitgefuehrt, damit Zurueck/Vorwaerts wieder die
   richtige Ansicht zeigt; beim ersten Aufruf gilt der Modus des Menueeintrags. */
const MODE_INITIAL=TSU.mode;
function modeOf(url){const u=String(url||'');
  if(/[?&]mode=create(&|$|#)/.test(u))return 'create'; // Seit 2.10.0: explizite Adresse «direkt erstellen»
  if(TSU.routes.account&&u===TSU.routes.account)return 'account';
  if(/\/konto\/?$/.test(u))return 'account';
  if(PATH_CREATE&&u===PATH_CREATE)return 'create';
  if(/\/(neue-umfrage|erstellen)\/?$/.test(u))return 'create';
  return 'start';}
const formUrl=id=>(TSU.rootUrl?pollBase()+'u/':TSU.formLinkBase)+id;
class ApiError extends Error{constructor(code,status){super(code);this.code=code;this.status=status;}}
/* Seit 2.54.0 (2FA): Hat das Konto 2FA, hängt api() das Sitzungs-Token («mfaTok») an Konto-Aktionen an. */
const MFA={user:'',tok:''};
async function api(action,{method='POST',body=null,query=''}={}){
  if(window.TSU_DEMO&&TSU_DEMO.blocked(API+'&action='+action))throw new ApiError('demo',0); // seit 2.116.0: im Beispiel der Einführung geht nichts an den Server (Sperre zusätzlich in tour-demo.js)
  if(body&&MFA.tok&&body.user===MFA.user&&body.mfaTok===undefined)body.mfaTok=MFA.tok;
  let r;
  try{r=await fetch(API+'&action='+action+query,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});}
  catch(e){throw new ApiError('network',0);}
  let j={};try{j=await r.json();}catch(e){}
  if(!r.ok){const err=new ApiError(j.error||('http_'+r.status),r.status);err.data=j;throw err;}
  return j;
}
function errMsg(e){
  const c=e&&e.code||e&&e.message||'';
  if(c==='cancelled')return '';
  if(c==='demo')return t('demoBlocked'); // seit 2.116.0
  if((c==='mfa_required'||c==='mfa_org_required'||c==='mfa_expired'||c==='locked')&&window.TSU_MFA)return TSU_MFA.text(MFA_HOST,c==='mfa_required'?'errSession':c==='mfa_org_required'?'orgReq':c==='locked'?'errLocked':'errExpired');
  if(c==='org_admin'&&window.TSU_ORG)return TSU_ORG.text(ORG_HOST,'errAdminDel');
  if(c==='user_taken')return t(window.__emlCtx?'emlTaken':'errTaken');if(c==='same_email')return t('emlSame');if(c==='bad_email')return t('errMail');if(c==='mail_failed')return t('errMailFailed');
  if(c==='mail_wait')return t('errMailWait');if(c==='mail_unverified')return t('errMailUnverified');/* seit 2.144.0 */if(c==='mail_unavailable')return t('errMailOff');if(c==='bad_code')return t('errCodeFmt');if(c==='locked')return t('errLocked');if(c==='bad_user')return t('errUser');
  if(c==='not_found')return t('errNotFound');if(c==='forbidden')return t('errForbidden');if(c==='quota_create')return t(PRO.licensed?'errQuotaPro':'errQuotaFree');/* seit 2.112.0: Tagesbudget für neue Umfragen (Bilder) */if(c==='rate_limited'||c==='quota')return t('errRate');/* seit 2.100.0: Tagesbudget (quota) wie Rate-Limit melden */
  if(c==='body_too_large'||c==='bad_blob'||c==='http_413')return t('errTooLarge');if(c==='closed')return t('errClosed');if(c==='full')return t('errFull');
  if(c==='key'||e instanceof DOMException||e&&e.name==='OperationError')return t('errKey');
  return t('errNet');
}

/* ---------- Fragetypen ---------- */
const TYPES=['single','multi','dropdown','image','short','long','scale','rating','date','number'];
/* seit 2.110.0: Fragetyp «E-Mail». BACKWARD COMPATIBILITY: Gespeichert wird er als Kurzantwort mit dem additiven Zusatzfeld
   fmt:'email' ({type:'short',fmt:'email'}). Ältere Programmstände (noch geladene survey.js) zeigen ihn deshalb als gewöhnliche
   Kurzantwort an statt die Frage zu verwerfen; Antworten bleiben Text unter der Fragen-ID. Fehlt fmt (alle bisherigen Umfragen),
   ist es eine Kurzantwort wie bisher. Unbekannte/defekte fmt-Werte werden beim Laden entfernt. «email» gibt es nur in der
   Oberfläche (Editor-Auswahl, Bezeichnung), nie als gespeicherter type. */
const UI_TYPES=['single','multi','dropdown','image','short','email','long','scale','rating','date','number'];
const isEmailQ=q=>!!q&&q.type==='short'&&q.fmt==='email';
const uiType=q=>isEmailQ(q)?'email':q.type;
const CHOICE=['single','multi','dropdown'];
const LIMITS={maxQuestions:60,maxOptions:40,maxImages:20,imgSide:800,imgQuality:.78,formMax:4000000};
const uid=()=>b64u.enc(crypto.getRandomValues(new Uint8Array(6)));
/* ---------- Nachfragen / abhängige Fragen (seit 2.90.0) ----------
   BACKWARD COMPATIBILITY: Das additive Zusatzfeld «showIf» ({q:<Fragen-ID>,o:<Options-ID>}) an einer Frage bedeutet: nur sichtbar,
   wenn bei der früheren Auswahlfrage q die Option o gewählt ist. Fehlt das Feld (alle bisherigen Umfragen und Vorlagen), ist die
   Frage immer sichtbar. Nachfragen sind gewöhnliche Fragen (eigene ID, Antwort unter dieser ID, alle Fragetypen ausser Bild);
   nicht sichtbare Fragen haben keine Antwort. Eine Ebene: Nachfragen haben selbst keine Nachfragen. Defektes showIf wird ignoriert. */
const DEP_PARENT=['single','multi','dropdown'];
const depSel=(v,o)=>Array.isArray(v)?v.includes(o):v===o;
const depVisible=(q,a)=>!q||!q.showIf||!!(a&&depSel(a[q.showIf.q],q.showIf.o));
function depClean(qs){
  const idx=new Map();qs.forEach((q,i)=>{if(!idx.has(q.id))idx.set(q.id,i);});
  qs.forEach((q,i)=>{
    const x=q.showIf;if(x===undefined)return;
    const p=x&&typeof x==='object'&&typeof x.q==='string'&&typeof x.o==='string'&&idx.has(x.q)&&idx.get(x.q)<i?qs[idx.get(x.q)]:null;
    if(p&&DEP_PARENT.includes(p.type)&&!p.showIf&&Array.isArray(p.options)&&p.options.some(o=>o&&o.id===x.o))q.showIf={q:x.q,o:x.o};
    else delete q.showIf;
  });
  /* seit 2.91.0 – BACKWARD COMPATIBILITY: optionales Zusatzfeld «grp» (Bereichsname) an einer Nachfrage. Es gruppiert Nachfragen
     nur im Editor, in der Auswertung und im Export; beim Ausfüllen ändert es nichts. Fehlt es (alle Umfragen bis 2.90.x), ist die
     Nachfrage eine Einzelfrage. Ohne gültiges showIf oder bei leerem/ungültigem Wert wird es ignoriert. */
  qs.forEach(q=>{if(q.grp===undefined)return;const g=typeof q.grp==='string'?q.grp.trim().slice(0,80):'';if(q.showIf&&g)q.grp=g;else delete q.grp;});
}
const qLabels=qs=>{let n=0,k=0;return qs.map(q=>q.showIf?(n+'.'+(++k)):(k=0,String(++n)));};
function qHead(qs,q){
  if(!q.showIf)return q.title;
  const p=qs.find(x=>x.id===q.showIf.q),j=p?(p.options||[]).findIndex(x=>x.id===q.showIf.o):-1,o=j>=0?p.options[j]:null;
  return (o?(o.label||('#'+(j+1))):'?')+' › '+(q.grp?q.grp+' › ':'')+q.title; // seit 2.91.0: optional mit Bereichsname
}
const qBlock=(qs,i)=>{let e=i+1;while(e<qs.length&&qs[e].showIf&&qs[e].showIf.q===qs[i].id)e++;return [i,e];}; // [von, bis) samt Nachfragen
function depSibling(qs,i,dir){const s=qs[i].showIf;for(let j=i+dir;j>=0&&j<qs.length;j+=dir){const x=qs[j].showIf;if(!x||x.q!==s.q)return -1;if(x.o===s.o)return j;}return -1;}
/* seit 2.91.0: Nachfragen einer Option zu Läufen zusammenfassen – aufeinanderfolgende Nachfragen mit gleichem Bereichsnamen bilden einen Bereich */
function depRuns(kids){const runs=[];kids.forEach(e=>{const g=e.x.grp||'',l=runs[runs.length-1];if(g&&l&&l.g===g)l.items.push(e);else runs.push({g,items:[e]});});return runs;}
/* seit 2.91.0: Nachfragen eines Blocks nach Reihenfolge der Optionen ordnen (stabil), damit die Nummerierung 1.1, 1.2 … der Anzeige entspricht */
function depSort(qs,i){const [a,e]=qBlock(qs,i);if(e-a<3)return;const op=qs[a].options.map(o=>o.id),kids=qs.slice(a+1,e).map((x,k)=>({x,k,r:op.indexOf(x.showIf.o)}));kids.sort((u,v)=>u.r-v.r||u.k-v.k);qs.splice(a+1,e-a-1,...kids.map(z=>z.x));}
/* ---------- Abschnitte / Seiten (seit 2.120.0) ----------
   BACKWARD COMPATIBILITY: Das additive Zusatzfeld «sec» ({title, desc}) an einer Hauptfrage bedeutet: Mit dieser Frage beginnt ein neuer
   Abschnitt auf einer neuen Seite (Teilnehmende klicken vorher auf «Weiter»). An der ersten Frage trägt es nur Titel/Beschreibung des ersten
   Abschnitts. Fehlt das Feld (alle Umfragen bis 2.119.x), ist die Umfrage eine einzige Seite wie bisher. Ältere Programmstände ignorieren das
   Feld und zeigen alle Fragen auf einer Seite; Antworten (unter den Fragen-IDs), Auswertung und Export bleiben unverändert. Nachfragen (showIf)
   tragen nie «sec»: Sie stehen immer auf der Seite ihrer Auslöserfrage. Defektes «sec» wird beim Laden entfernt (LEGACY NORMALIZATION). */
const SEC_TMAX=150,SEC_DMAX=1000;
function secNorm(x){
  if(!x||typeof x!=='object'||Array.isArray(x))return null;
  const o={title:typeof x.title==='string'?x.title.slice(0,SEC_TMAX):'',desc:typeof x.desc==='string'?x.desc.slice(0,SEC_DMAX):''};
  const f=window.TSU_RT&&x.fmt!==undefined?TSU_RT.clean(x.fmt,o.desc):null;if(f)o.fmt=f; // seit 2.122.0 (additiv): Formatierung der Abschnittsbeschreibung
  {const tr=mlTrGen(x.tr,ML_SPEC_SEC);if(tr)o.tr=tr;} // seit 2.146.0 (additiv): Übersetzungen (Prüfung in mlNorm)
  return o;
}
function secClean(qs){qs.forEach(q=>{if(q.sec===undefined)return;const s=q.showIf?null:secNorm(q.sec);if(s)q.sec=s;else delete q.sec;});}
/* Seiten einer Umfrage: [{a,e,sec}] = Fragen-Indizes [a,e) samt Abschnittsangaben. Ohne «sec» genau eine Seite. */
function secPages(qs){
  const p=[];
  qs.forEach((q,i)=>{if(!p.length||(i>0&&q.sec&&!q.showIf))p.push({a:i,e:i+1,sec:q.sec||null});else p[p.length-1].e=i+1;});
  return p.length?p:[{a:0,e:0,sec:null}];
}
/* Editor: Ein Abschnittsanfang hängt an der Position (n-te Hauptfrage), nicht an der Frage. Beim Verschieben bleibt er stehen
   (eine Frage wandert über die Abschnittsgrenze in den Nachbarabschnitt). */
const secTops=qs=>qs.reduce((r,q,i)=>(q.showIf||r.push(i),r),[]);
function secSnap(qs){return secTops(qs).map(i=>qs[i].sec||null);}
function secApply(qs,snap){secTops(qs).forEach((i,k)=>{if(snap[k])qs[i].sec=snap[k];else delete qs[i].sec;});}
/* seit 2.147.0: Fragetyp «E-Mail-Adresse» erhält beim Hinzufügen direkt den Titel «E-Mail-Adresse» in der (Haupt-)Sprache der Umfrage,
   bei mehrsprachigen Umfragen auch in den Zusatzsprachen (Systemsprachen). Eigene Sprachen bleiben leer (Rückfall auf die Hauptsprache).
   BACKWARD COMPATIBILITY: betrifft nur neu hinzugefügte Fragen im Editor, kein neues Datenfeld. */
const ML_EMAIL_T={de:'E-Mail-Adresse',ch:'E-Mail-Adrässe',fr:'Adresse e-mail',it:'Indirizzo e-mail',rm:'Adressa dad e-mail',en:'Email address'};
function mlEmailTitle(q){
  const d=state&&state.draft,L=d&&Array.isArray(d.langs)&&d.langs.length>1?d.langs:null;
  q.title=L&&ML_EMAIL_T[L[0].c]?ML_EMAIL_T[L[0].c]:t('t_email');
  if(L)L.slice(1).forEach((l,j)=>{if(ML_EMAIL_T[l.c])mlTrSet(q,l.c,'title',ML_EMAIL_T[l.c]);});
  return q;
}
/* seit 2.147.0: strengere Prüfung NUR für Antworten auf den Fragetyp «E-Mail-Adresse»: name@domain.endung, Endung nur aus Buchstaben
   (mind. 2, auch Umlaute/IDN-Schrift wie .рф), keine leeren Teile und keine doppelten Punkte in der Domain. Konto-Adressen prüft weiterhin validEmail().
   BACKWARD COMPATIBILITY: gilt nur beim Ausfüllen. Bereits gespeicherte Antworten werden nicht neu geprüft. */
const validAnsEmail=u=>u.length<=254&&/^[^\s@,;<>"]+@[^\s@,;<>".]+(?:\.[^\s@,;<>".]+)*\.\p{L}{2,}$/u.test(u);
function newQuestion(type){
  if(type==='email')return mlEmailTitle({id:uid(),type:'short',fmt:'email',title:'',help:'',required:false}); // seit 2.110.0; seit 2.147.0 mit vorbelegtem Titel
  const q={id:uid(),type,title:'',help:'',required:false};
  if(CHOICE.includes(type))q.options=[{id:uid(),label:''},{id:uid(),label:''}];
  if(type==='image'){q.options=[];q.multi=false;}
  if(type==='scale'){q.min=1;q.max=5;q.minLabel='';q.maxLabel='';}
  if(type==='rating'){q.max=5;}
  if(type==='number'){q.nmin='';q.nmax='';q.decimals=false;q.unit='';}
  return q;
}

/* ===================== Mehrsprachige Umfragen (seit 2.146.0) =====================
   Eine Umfrage kann in 2 bis 6 Sprachen erstellt werden. Die erste Sprache ist die Hauptsprache.
   Datenmodell (alles additiv, im verschlüsselten Formularblock):
   - form.langs = [{c,n}] Sprachcode und Anzeigename. Erster Eintrag = Hauptsprache. Systemsprachen: de, ch, fr, it, en.
     Seit 2.146.0 auch Rumantsch (rm): Links über terminsuche.ch, Oberfläche Deutsch. Eigene Sprachen erhalten einen Code «x-<name>».
   - Die Texte der Hauptsprache stehen wie bisher in title, desc, questions[].title, options[].label usw.
   - Übersetzungen stehen in «tr»: form.tr[c] {title,desc,descFmt,thanks}, question.tr[c] {title,help,minLabel,maxLabel,unit,grp},
     question.sec.tr[c] {title,desc,fmt}, option.tr[c] = Beschriftung, scoring.tr[c] {title}, bands[].tr[c] {title,text}, cats[].tr[c] {label,text}.
   - Fragen- und Options-IDs sind in allen Sprachen gleich. Antworten verweisen nur auf IDs. Darum entsteht die Auswertung immer
     in der Hauptsprache. Eine Antwort speichert zusätzlich die gewählte Sprache (additives Feld «l» im verschlüsselten Antwortblock).
   - Sprache im Teilnahme-Link: zweiter Teil des Fragments (#<Schlüssel>.<Code>). Der Server sieht sie nie. Ohne Code wählen
     Teilnehmende die Sprache zuerst. Systemsprachen verlinken auf ihre Sprachdomain bzw. ihr Sprachpräfix.
   BACKWARD COMPATIBILITY: Fehlt «langs» (alle bisherigen Umfragen), ist die Umfrage einsprachig wie bisher. Ältere Programmstände
   ignorieren «langs»/«tr» und zeigen die Hauptsprache. Ein Fragment mit zwei Teilen öffnen sie wie bisher als Teilnahme-Link.
   LEGACY NORMALIZATION: mlNorm() entfernt defekte oder unbekannte Übersetzungen einzeln, nie die ganze Umfrage. */
const ML_MAX=6,ML_CODE_RE=/^[a-z][a-z0-9-]{1,15}$/,ML_KEY_RE=/^(?:_\d|[a-z][a-z0-9-]{1,15})$/;
const ML_SYS=['de','ch','fr','it','rm','en']; // wählbare Systemsprachen (seit 2.146.0 inkl. Rumantsch)
const ML_NATIVE={de:'Deutsch',ch:'Schwiizerdütsch',fr:'Français',it:'Italiano',rm:'Rumantsch',en:'English'};
const ML_CODE={de:'DE',ch:'CH-DE',fr:'FR',it:'IT',rm:'RM',en:'EN'};
/* Oberflächensprache und Domain je Umfragesprache. Rumantsch hat keine eigene Oberfläche und keine eigene Domain:
   Links laufen über terminsuche.ch, die Oberfläche erscheint auf Deutsch. */
const ML_UI_OF={de:'de',ch:'ch',fr:'fr',it:'it',en:'en',rm:'de'};
const ML_HTML={de:'de',ch:'de-CH',fr:'fr-CH',it:'it-CH',rm:'rm',en:'en'};
/* Erkennung frei eingegebener Sprachnamen und Kürzel (klein, ohne Akzente, ohne Satzzeichen) */
const ML_GUESS={de:['de','deu','ger','deutsch','german','allemand','tedesco','hochdeutsch','standarddeutsch'],
  ch:['ch','chde','dech','gsw','schweizerdeutsch','schwiizerdutsch','schwizerdutsch','schwyzerdutsch','swissgerman','suisseallemand','svizzerotedesco'],
  fr:['fr','fra','fre','franzosisch','franzoesisch','francais','french','francese'],
  it:['it','ita','italienisch','italiano','italian','italien'],
  rm:['rm','roh','rumantsch','rumauntsch','rumantschgrischun','romanisch','ratoromanisch','raetoromanisch','romansh','romanche','romancio'],
  en:['en','eng','englisch','english','anglais','inglese']};
function mlNormTxt(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z]/g,'');}
function mlGuess(s){const n=mlNormTxt(s);if(!n)return '';for(const c of ML_SYS)if(ML_GUESS[c].includes(n))return c;return '';}
function mlCustomCode(name,used){
  const b='x-'+(mlNormTxt(name).slice(0,10)||'lang');let c=b,k=2;
  while(used.includes(c))c=b+'-'+(k++);
  return c;
}
const mlName=l=>l?(l.n||ML_NATIVE[l.c]||l.c||''):'';
const mlSysName=c=>ML_NATIVE[c]+' ('+ML_CODE[c]+')';
/* Übersetzungen prüfen: nur gültige Sprachschlüssel, nur Texte (spec: Feld → Höchstlänge, null = Formatangabe ohne Längenprüfung) */
function mlTrGen(x,spec){
  if(!x||typeof x!=='object'||Array.isArray(x))return undefined;
  const out={};let n=0;
  Object.keys(x).forEach(k=>{
    if(n>=ML_MAX||!ML_KEY_RE.test(k))return;const v=x[k];if(!v||typeof v!=='object'||Array.isArray(v))return;
    const o={};Object.keys(spec).forEach(f=>{const m=spec[f];if(m===null){if(v[f]!==undefined&&v[f]!==null)o[f]=v[f];}else if(typeof v[f]==='string'&&v[f].trim())o[f]=v[f].slice(0,m);});
    if(Object.keys(o).length){out[k]=o;n++;}
  });
  return n?out:undefined;
}
function mlTrStr(x,max){
  if(!x||typeof x!=='object'||Array.isArray(x))return undefined;
  const out={};let n=0;Object.keys(x).forEach(k=>{if(n<ML_MAX&&ML_KEY_RE.test(k)&&typeof x[k]==='string'&&x[k].trim()){out[k]=x[k].slice(0,max);n++;}});
  return n?out:undefined;
}
const ML_SPEC_F={title:150,desc:3000,descFmt:null,thanks:1000};
const ML_SPEC_Q={title:300,help:500,minLabel:60,maxLabel:60,unit:20,grp:80};
const ML_SPEC_SEC={title:150,desc:1000,fmt:null};
const ML_SPEC_SC={title:80},ML_SPEC_BAND={title:80,text:600},ML_SPEC_CAT={label:60,text:600};
/* Formatangabe einer übersetzten Beschreibung nur behalten, wenn sie zum Text passt (wie descFmt/sec.fmt) */
function mlFmt(o,tk,fk){if(!o||o[fk]===undefined)return;const x=window.TSU_RT&&typeof o[tk]==='string'?TSU_RT.clean(o[fk],o[tk]):null;if(x)o[fk]=x;else delete o[fk];}
/* LEGACY NORMALIZATION: Sprachen und Übersetzungen eines geladenen Formulars prüfen. Ohne gültige Sprachliste (min. 2) = einsprachig. */
function mlNorm(f){
  const seen=new Set(),L=[];
  if(Array.isArray(f.langs))f.langs.forEach(x=>{
    if(L.length>=ML_MAX||!x||typeof x!=='object'||typeof x.c!=='string'||!ML_CODE_RE.test(x.c)||seen.has(x.c))return;
    seen.add(x.c);const n=typeof x.n==='string'&&x.n.trim()?x.n.trim().slice(0,40):(ML_NATIVE[x.c]||x.c);L.push({c:x.c,n});
  });
  const on=L.length>=2,keys=new Set(on?L.slice(1).map(x=>x.c):[]);
  const prune=(tr,spec,str)=>{const g=str?mlTrStr(tr,spec):mlTrGen(tr,spec);if(!g)return undefined;Object.keys(g).forEach(k=>{if(!keys.has(k))delete g[k];});return Object.keys(g).length?g:undefined;};
  const set=(o,tr)=>{if(tr)o.tr=tr;else delete o.tr;};
  if(on)f.langs=L;else delete f.langs;
  set(f,on?prune(f.tr,ML_SPEC_F):undefined);if(f.tr)Object.values(f.tr).forEach(o=>mlFmt(o,'desc','descFmt'));
  (f.questions||[]).forEach(q=>{
    set(q,on?prune(q.tr,ML_SPEC_Q):undefined);
    if(q.sec&&typeof q.sec==='object'){set(q.sec,on?prune(q.sec.tr,ML_SPEC_SEC):undefined);if(q.sec.tr)Object.values(q.sec.tr).forEach(o=>mlFmt(o,'desc','fmt'));}
    (Array.isArray(q.options)?q.options:[]).forEach(o=>set(o,on?prune(o.tr,200,true):undefined));
  });
  const sc=f.scoring;
  if(sc&&typeof sc==='object'){set(sc,on?prune(sc.tr,ML_SPEC_SC):undefined);(sc.bands||[]).forEach(b=>set(b,on?prune(b.tr,ML_SPEC_BAND):undefined));(sc.cats||[]).forEach(c=>set(c,on?prune(c.tr,ML_SPEC_CAT):undefined));}
}
/* Formular in der Sprache c (flache Kopie; leere Übersetzungen = Text der Hauptsprache). Hauptsprache oder unbekannte Sprache = Original. */
function mlLoc(f,c){
  if(!f||!Array.isArray(f.langs)||!c||c===f.langs[0].c||!f.langs.some(x=>x.c===c))return f;
  const pk=(tr,k)=>{const v=tr&&tr[c]&&tr[c][k];return typeof v==='string'&&v.trim()?v:null;};
  const g=Object.assign({},f);
  if(pk(f.tr,'title'))g.title=pk(f.tr,'title');
  if(pk(f.tr,'desc')){g.desc=f.tr[c].desc;if(f.tr[c].descFmt)g.descFmt=f.tr[c].descFmt;else delete g.descFmt;}
  if(pk(f.tr,'thanks'))g.thanks=pk(f.tr,'thanks');
  g.questions=f.questions.map(q=>{
    const n=Object.assign({},q);
    Object.keys(ML_SPEC_Q).forEach(k=>{const v=pk(q.tr,k);if(v!==null)n[k]=v;});
    if(q.sec){const s=Object.assign({},q.sec);if(pk(q.sec.tr,'title'))s.title=pk(q.sec.tr,'title');if(pk(q.sec.tr,'desc')){s.desc=q.sec.tr[c].desc;if(q.sec.tr[c].fmt)s.fmt=q.sec.tr[c].fmt;else delete s.fmt;}n.sec=s;}
    if(Array.isArray(q.options))n.options=q.options.map(o=>{const v=o.tr&&o.tr[c];return typeof v==='string'&&v.trim()?Object.assign({},o,{label:v}):o;});
    return n;
  });
  if(f.scoring){
    const s=Object.assign({},f.scoring);if(pk(s.tr,'title'))s.title=pk(s.tr,'title');
    s.bands=(s.bands||[]).map(b=>{const n=Object.assign({},b);['title','text'].forEach(k=>{const v=pk(b.tr,k);if(v!==null)n[k]=v;});return n;});
    s.cats=(s.cats||[]).map(x=>{const n=Object.assign({},x);['label','text'].forEach(k=>{const v=pk(x.tr,k);if(v!==null)n[k]=v;});return n;});
    g.scoring=s;
  }
  return g;
}
/* Link-Basis einer Sprache: Systemsprachen auf ihrer Domain (Mehrdomain) bzw. mit Sprachpräfix. Eigene Sprachen: Basis der Hauptsprache. */
function mlBase(c){
  c=ML_UI_OF[c];if(!c)return null; // Rumantsch → Domain/Präfix von Deutsch
  if(TSU.domains&&TSU.domains[c])return TSU.domains[c]+'/u/';
  if(TSU.rootUrl)return TSU.rootUrl+(c==='de'?'':c+'/')+'u/';
  return null;
}
function mlFormUrl(id,L,c){const b=mlBase(c)||mlBase(L[0].c);return b?b+id:formUrl(id);}
/* Alle Teilnahme-Links: [{c,n,url}], erster Eintrag (c='') = Link für alle Sprachen mit Sprachwahl */
function mlLinks(id,kB,L){
  if(!Array.isArray(L)||L.length<2)return [];
  return [{c:'',n:'',url:mlFormUrl(id,L,L[0].c)+'#'+kB}].concat(L.map(l=>({c:l.c,n:l.n,url:mlFormUrl(id,L,l.c)+'#'+kB+'.'+l.c})));
}
/* Darstellung der Links (Linkansicht nach dem Erstellen und Auswertung): je Sprache ein schreibgeschütztes Feld mit «Kopieren» */
function mlLinksHtml(links,pre){
  if(!links.length)return '';
  return '<div class="ml-links"><strong>'+esc(t('lgLinksH'))+'</strong>'+links.map((x,k)=>{const id=pre+k;
    return '<div class="ml-link"><label class="ml-tag'+(x.c?'':' ml-tag-all')+'" for="'+id+'">'+esc(x.c?x.n:t('lgLinkAll'))+'</label>'+
      '<div class="part-link-row"><input id="'+id+'" type="text" readonly value="'+esc(x.url)+'"><button class="btn btn-sm" type="button" data-mlcopy="'+id+'">'+esc(t('copy'))+'</button></div></div>';}).join('')+'</div>';
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-mlcopy]');if(!b)return;const inp=$(b.dataset.mlcopy);if(!inp)return;
  navigator.clipboard.writeText(inp.value).then(()=>toast(t('copied')),()=>{inp.select();toast(inp.value);});
});
document.addEventListener('focusin',e=>{if(e.target&&e.target.matches&&e.target.matches('.ml-link input'))e.target.select();});

/* ---------- Editor ---------- */
const mlOn=()=>!!(state.draft&&Array.isArray(state.draft.langs)&&state.draft.langs.length>1);
/* Schlüssel einer Zusatzsprache im Entwurf: Sprachcode oder «_<Platz>», solange noch keine Sprache gewählt ist */
const mlKey=(l,s)=>l.c||('_'+s);
const mlKeys=()=>state.draft.langs.slice(1).map((l,j)=>mlKey(l,j+1));
const mlLbl=s=>{const l=state.draft.langs[s];return mlName(l)||t('lgLangN',{n:s+1});};
let ML_ID=0;
/* Kennzeichnung über dem Feld der Hauptsprache (label für das Feld bzw. span, wenn das Feld schon in einem label steht) */
function mlTag(id){return mlOn()?'<label class="ml-tag ml-tag-main" for="'+id+'">'+esc(mlLbl(0))+'</label>':'';}
function mlTagS(){return mlOn()?'<span class="ml-tag ml-tag-main">'+esc(mlLbl(0))+'</span>':'';}
const mlTv=(obj,k,f)=>{const v=obj&&obj.tr&&obj.tr[k];return f?(v&&typeof v==='object'&&typeof v[f]==='string'?v[f]:''):(typeof v==='string'?v:'');};
/* Felder der Zusatzsprachen unter einem Feld. attrs = data-Attribute wie beim Hauptfeld, get(k) = gespeicherter Wert. */
function mlX(attrs,get,max,area,label){
  if(!mlOn())return '';
  return '<div class="ml-xs">'+mlKeys().map((k,j)=>{const id='mlx'+(++ML_ID),aria=label?' aria-label="'+esc(label+' ('+mlLbl(j+1)+')')+'"':'';
    return '<div class="ml-x"><label class="ml-tag" for="'+id+'">'+esc(mlLbl(j+1))+'</label>'+
      (area?'<textarea id="'+id+'" '+attrs+' data-tl="'+esc(k)+'" maxlength="'+max+'" rows="2"'+aria+'>'+esc(get(k))+'</textarea>':
        '<input type="text" id="'+id+'" '+attrs+' data-tl="'+esc(k)+'" maxlength="'+max+'" value="'+esc(get(k))+'"'+aria+'>')+'</div>';}).join('')+'</div>';
}
function mlTrSet(obj,k,f,v){
  if(!obj.tr||typeof obj.tr!=='object'||Array.isArray(obj.tr))obj.tr={};
  if(f===null){obj.tr[k]=v;return;}
  if(!obj.tr[k]||typeof obj.tr[k]!=='object')obj.tr[k]={};
  obj.tr[k][f]=v;
}
/* alle Übersetzungsbehälter des Entwurfs (für das Umbenennen eines Sprachschlüssels) */
function mlEach(fn){
  const d=state.draft;fn(d);if(d.secEnd)fn(d.secEnd);
  d.questions.forEach(q=>{fn(q);if(q.sec)fn(q.sec);(q.options||[]).forEach(fn);});
  if(d.sc){fn(d.sc);(d.sc.bands||[]).forEach(fn);(d.sc.cats||[]).forEach(fn);}
}
function mlRename(a,b){if(a===b)return;mlEach(o=>{if(o&&o.tr&&Object.prototype.hasOwnProperty.call(o.tr,a)){if(!o.tr[b])o.tr[b]=o.tr[a];delete o.tr[a];}});}
/* Entwurf aus Vorlage/Entwurf/Kopie: Sprachliste prüfen (Plätze ohne Sprache bleiben leer) */
function mlDraftLangs(x){
  if(!Array.isArray(x))return undefined;
  const L=x.slice(0,ML_MAX).filter(l=>l&&typeof l==='object').map(l=>{const c=typeof l.c==='string'&&ML_CODE_RE.test(l.c)?l.c:'';return {c,n:c&&!ML_SYS.includes(c)&&typeof l.n==='string'?l.n.slice(0,40):(c?ML_NATIVE[c]||'':'')};});
  return L.length>1?L:undefined;
}
/* Bereich «Mehrsprachige Umfrage» */
function mlRender(){
  const sel=$('mlCount'),box=$('mlRows');if(!sel||!box)return;
  const L=state.draft.langs,n=mlOn()?L.length:1;
  if(!sel.options.length||sel.dataset.l!==lang){sel.dataset.l=lang;let h='';for(let k=1;k<=ML_MAX;k++)h+='<option value="'+k+'">'+esc(k===1?t('lgCount1'):String(k))+'</option>';sel.innerHTML=h;}
  sel.value=String(n);
  if(n<2){box.innerHTML='';box.hidden=true;}else{
    box.hidden=false;
    box.innerHTML='<p class="hint ml-fallback">'+esc(t('lgFallback'))+'</p>'+L.map((l,s)=>{
      const sys=ML_SYS.includes(l.c),cust=!!l.c&&!sys||l.other===true,used=L.filter((x,k)=>k!==s).map(x=>x.c); // in anderen Plätzen gewählte Sprachen: nicht wählbar (disabled)
      return '<div class="ml-row" data-s="'+s+'"><span class="ml-num" aria-hidden="true">'+(s+1)+'</span>'+
        '<div class="field"><label for="mlSel'+s+'">'+esc(s===0?t('lgMain'):t('lgLangN',{n:s+1}))+'</label>'+
        '<select id="mlSel'+s+'" data-mls="'+s+'"><option value="">'+esc(t('lgPick'))+'</option>'+ML_SYS.map(c=>'<option value="'+c+'"'+(l.c===c?' selected':used.includes(c)?' disabled':'')+'>'+esc(mlSysName(c)+(l.c!==c&&used.includes(c)?' · '+t('lgTaken'):''))+'</option>').join('')+
        '<option value="*"'+(cust?' selected':'')+'>'+esc(t('lgOther'))+'</option></select></div>'+
        '<div class="field ml-name"'+(cust?'':' hidden')+'><label for="mlName'+s+'">'+esc(t('lgName'))+'</label><input type="text" id="mlName'+s+'" data-mln="'+s+'" maxlength="40" autocomplete="off" placeholder="'+esc(t('lgNamePh'))+'" value="'+esc(cust?l.n:'')+'"></div></div>';
    }).join('');
  }
  mlHead();
}
/* Kennzeichnungen und Zusatzfelder bei Titel, Beschreibung und Dankestext */
function mlHead(){
  const on=mlOn();
  [['mlTagTitle'],['mlTagDesc'],['mlTagThanks']].forEach(([id])=>{const x=$(id);if(x){x.hidden=!on;x.textContent=on?mlLbl(0):'';}});
  const d=state.draft;
  const put=(id,f,max,area)=>{const box=$(id);if(!box)return;box.innerHTML=on?mlX('data-ff="'+f+'"',k=>mlTv(d,k,f),max,area):'';box.hidden=!on;};
  put('mlXTitle','title',150,false);put('mlXDesc','desc',3000,true);put('mlXThanks','thanks',1000,true);
  if(on&&RT){const b=$('mlXDesc');if(b)b.querySelectorAll('textarea[data-ff=desc]').forEach(ta=>{RT.enhance(ta,{t});const k=ta.dataset.tl,o=d.tr&&d.tr[k];RT.set(ta,o&&typeof o.desc==='string'?o.desc:'',o&&o.descFmt||null);});}
}
function mlSetSlot(s,c,n){
  const L=state.draft.langs,l=L[s];if(!l)return false;
  if(c&&L.some((x,k)=>k!==s&&x.c===c)){toast(t('lgDup'));return false;}
  const old=s>0?mlKey(l,s):'';l.c=c;l.n=n;
  if(s>0)mlRename(old,mlKey(l,s));
  return true;
}
(function mlWire(){
  const p=$('mlPanel');if(!p)return;
  p.addEventListener('change',e=>{
    const el=e.target,d=state.draft;
    if(el.id==='mlCount'){
      const n=Math.min(ML_MAX,Math.max(1,+el.value||1));
      if(n<2){if(d.langs)d.langs=d.langs.slice(0,1);}
      else{if(!Array.isArray(d.langs)||!d.langs.length)d.langs=[{c:lang,n:ML_NATIVE[lang]||''}];while(d.langs.length<n)d.langs.push({c:'',n:''});d.langs=d.langs.slice(0,n);}
      if(d.langs&&d.langs.length<2&&!d.langs[0].c)delete d.langs;
      markDirty();renderBuilder();scRender();const x=$('mlCount');if(x)x.focus();return;
    }
    if(el.dataset.mls!==undefined){
      const s=+el.dataset.mls,l=d.langs&&d.langs[s];if(!l)return;
      if(el.value==='*'){l.other=true;if(ML_SYS.includes(l.c))mlSetSlot(s,'','');}
      else{delete l.other;if(!mlSetSlot(s,el.value,el.value?ML_NATIVE[el.value]:'')){mlRender();return;}}
      markDirty();renderBuilder();scRender();
      const f=el.value==='*'?$('mlName'+s):$('mlSel'+s);if(f)f.focus();return;
    }
    if(el.dataset.mln!==undefined){ // Freitext: bekannte Systemsprache erkennen, sonst eigene Sprache
      const s=+el.dataset.mln,l=d.langs&&d.langs[s];if(!l)return;const v=el.value.trim().slice(0,40),g=mlGuess(v);
      if(g){if(mlSetSlot(s,g,ML_NATIVE[g])){delete l.other;toast(t('lgRecog',{l:mlSysName(g)}));}}
      else if(v){const used=d.langs.filter((x,k)=>k!==s).map(x=>x.c);const c=l.c&&!ML_SYS.includes(l.c)&&mlNormTxt(l.n)===mlNormTxt(v)?l.c:mlCustomCode(v,used);mlSetSlot(s,c,v);l.other=true;}
      else{mlSetSlot(s,'','');l.other=true;}
      markDirty();renderBuilder();scRender();const sel=$(g?'mlSel'+s:'mlName'+s);if(sel)sel.focus();
    }
  });
  p.addEventListener('input',e=>{const el=e.target;if(el.dataset.mln!==undefined){const l=state.draft.langs&&state.draft.langs[+el.dataset.mln];if(l&&l.c&&!ML_SYS.includes(l.c))l.n=el.value.slice(0,40);markDirty();}});
  const vb=$('viewBuilder');
  if(vb)vb.addEventListener('input',e=>{const el=e.target;if(!el.dataset||!el.dataset.ff||!el.dataset.tl)return;
    mlTrSet(state.draft,el.dataset.tl,el.dataset.ff,el.value);
    if(el.dataset.ff==='desc'){const fm=RT?RT.get(el):null,o=state.draft.tr[el.dataset.tl];if(fm)o.descFmt=fm;else delete o.descFmt;}
    markDirty();});
})();
/* Übersetzungen im Fragen-Editor (Frage, Hinweis, Optionen, Skala, Einheit, Bereich, Abschnitt) */
function mlQInput(el){
  const k=el.dataset.tl,f=el.dataset.f;
  if(f==='sect'||f==='secd'){
    const kk=el.dataset.q,x=kk==='e'?null:state.draft.questions[+kk],s=kk==='e'?state.draft.secEnd:(x&&!x.showIf?(x.sec=x.sec||{title:'',desc:''}):null);if(!s)return;
    mlTrSet(s,k,f==='sect'?'title':'desc',el.value);
    if(f==='secd'){const fm=RT?RT.get(el):null;if(fm)s.tr[k].fmt=fm;else delete s.tr[k].fmt;}
    markDirty();return;
  }
  const q=state.draft.questions[+el.dataset.q];if(!q)return;
  if(['title','help','minLabel','maxLabel','unit'].includes(f))mlTrSet(q,k,f,el.value);
  else if(f==='grpname'){const ids=(el.dataset.ids||'').split(',');state.draft.questions.forEach(x=>{if(ids.includes(x.id))mlTrSet(x,k,'grp',el.value);});}
  else if(f==='opt'){const op=q.options[+el.dataset.o];if(!op)return;mlTrSet(op,k,null,el.value);}
  else return;
  markDirty();
}
/* Ausgabe beim Erstellen: Sprachliste (wirft verständliche Fehler) und Übersetzungen nur der gewählten Sprachen */
function mlOutLangs(){
  if(!mlOn())return null;
  const L=state.draft.langs;
  if(L.some(l=>!l.c||!ML_CODE_RE.test(l.c)||(!ML_SYS.includes(l.c)&&!String(l.n||'').trim())))throw new Error(t('errLgLang'));
  if(new Set(L.map(l=>l.c)).size!==L.length)throw new Error(t('lgDup'));
  return L.map(l=>({c:l.c,n:ML_SYS.includes(l.c)?ML_NATIVE[l.c]:String(l.n).trim().slice(0,40)}));
}
function mlOut(tr,L,spec){
  if(!L||!tr||typeof tr!=='object')return undefined;
  const out={};
  L.slice(1).forEach(l=>{const v=tr[l.c];if(!v||typeof v!=='object')return;const o={};
    Object.keys(spec).forEach(f=>{if(typeof v[f]==='string'&&v[f].trim())o[f]=v[f].trim().slice(0,spec[f]);});
    if(Object.keys(o).length)out[l.c]=o;});
  return Object.keys(out).length?out:undefined;
}
function mlOutStr(tr,L,max){
  if(!L||!tr||typeof tr!=='object')return undefined;
  const out={};L.slice(1).forEach(l=>{const v=tr[l.c];if(typeof v==='string'&&v.trim())out[l.c]=v.trim().slice(0,max);});
  return Object.keys(out).length?out:undefined;
}
/* Beschreibungen mit Formatierung (Umfrage, Abschnitt) */
function mlOutRt(tr,L,tk,fk,max,extra){
  if(!L||!tr||typeof tr!=='object')return undefined;
  const out={};
  L.slice(1).forEach(l=>{const v=tr[l.c];if(!v||typeof v!=='object')return;const o={};
    Object.keys(extra).forEach(f=>{if(typeof v[f]==='string'&&v[f].trim())o[f]=v[f].trim().slice(0,extra[f]);});
    if(typeof v[tk]==='string'&&v[tk].trim()){const p=rtPack(v[tk],v[fk]||null,max);if(p.text){o[tk]=p.text;if(p.fmt)o[fk]=p.fmt;}}
    if(Object.keys(o).length)out[l.c]=o;});
  return Object.keys(out).length?out:undefined;
}

/* ---------- Teilnahme: Sprachwahl und Sprachwechsel ---------- */
/* Sprache c übernehmen: Inhalte lokalisieren, Fragment ergänzen (kein hashchange), Oberfläche bei Systemsprachen umstellen */
async function mlEnter(c){
  const f=state.formAll;if(!f)return;
  state.flang=c;state.form=mlLoc(f,c);
  if(!state.preview){
    const k=(location.hash.slice(1).split('.')[0])||'';
    try{history.replaceState(history.state,'',location.pathname+location.search+'#'+k+'.'+c);}catch(e){}
    state.fragParts=[k,c];
  }
  show('viewFill');
  const ui=ML_UI_OF[c]; // Oberflächensprache dieser Umfragesprache (Rumantsch → Deutsch, eigene Sprachen → unverändert)
  if(!state.preview&&ui&&ui!==lang&&await loadDict(ui)){await setLang(ui);if(window.tsuLangMark)window.tsuLangMark(lang);return;} // setLang zeichnet die Teilnahme neu
  renderFill();
}
function mlPickShow(){
  const f=state.formAll;if(!f)return;
  show('viewLang');applyBranding(f);mlPickRender();
}
function mlPickRender(){
  const f=state.formAll,box=$('lpList');if(!f||!box)return;
  $('lpTitle').textContent=f.title;
  box.innerHTML=f.langs.map(l=>{const tt=mlLoc(f,l.c).title,hl=ML_HTML[l.c]||'';
    return '<button type="button" class="ml-pick-btn" data-mlpick="'+esc(l.c)+'"'+(hl?' lang="'+hl+'"':'')+'><span class="ml-pick-n">'+esc(l.n)+'</span>'+
      (ML_CODE[l.c]?'<span class="ml-pick-c" aria-hidden="true">'+ML_CODE[l.c]+'</span>':'')+(tt&&tt!==f.title||l.c===f.langs[0].c?'<span class="ml-pick-t">'+esc(tt)+'</span>':'')+'</button>';}).join('');
}
/* Sprachumschalter oberhalb der Fragen (Teilnahme und Vorschau) */
function mlSwitchRender(){
  const box=$('fLangSw');if(!box)return;
  const f=state.formAll,on=!!(f&&Array.isArray(f.langs)&&f.langs.length>1);box.hidden=!on;
  if(!on){box.innerHTML='';return;}
  box.innerHTML='<span class="ml-sw-l" id="fLangSwL">'+esc(t('lgSwitch'))+'</span><div class="ml-sw" role="group" aria-labelledby="fLangSwL">'+
    f.langs.map(l=>{const hl=ML_HTML[l.c]||'';return '<button type="button" class="ml-sw-b" data-mlsw="'+esc(l.c)+'" aria-pressed="'+(l.c===state.flang)+'"'+(hl?' lang="'+hl+'"':'')+'>'+esc(l.n)+'</button>';}).join('')+'</div>';
}
document.addEventListener('click',e=>{
  const p=e.target.closest&&e.target.closest('[data-mlpick]');if(p){mlEnter(p.dataset.mlpick);return;}
  const s=e.target.closest&&e.target.closest('[data-mlsw]');if(!s||s.dataset.mlsw===state.flang)return;
  fdSave();mlEnter(s.dataset.mlsw);
});
/* Sprachmenü der Seite während der Teilnahme: Gibt es die neue Oberflächensprache auch als Umfragesprache, folgt der Inhalt. */
function mlFollowUi(){
  const f=state.formAll;
  if(state.preview||!f||!Array.isArray(f.langs)||!state.flang||state.flang===lang||ML_UI_OF[state.flang]===lang||!f.langs.some(x=>x.c===lang))return; // Oberfläche passt schon zur Umfragesprache (z. B. Rumantsch → Deutsch)
  state.flang=lang;state.form=mlLoc(f,lang);
  const k=(location.hash.slice(1).split('.')[0])||'';
  try{history.replaceState(history.state,'',location.pathname+location.search+'#'+k+'.'+lang);}catch(e){}
  state.fragParts=[k,lang];
}

/* ---------- Auswertung ---------- */
/* Sprache einer Antwort (Antworten ohne Angabe = Hauptsprache, z. B. von älteren Programmständen) */
function mlRespCode(f,r){return r&&r.l&&f.langs.some(x=>x.c===r.l)?r.l:f.langs[0].c;}
function mlRespLang(f,r){const c=mlRespCode(f,r);return mlName(f.langs.find(x=>x.c===c));}
/* Excel: Blatt «Gesamt» mit allen Antworten in der Hauptsprache (plus Spalte «Sprache»), danach ein Blatt je Sprache
   mit den Antworten dieser Sprache, beschriftet in dieser Sprache. Auswertung (Zusammenfassung) bleibt in der Hauptsprache. */
function mlXlsxSheets(f,R,numCell){
  const used=new Set(),nm=n=>{let b=String(n||'').replace(/[\[\]\*\?\/\\:]/g,' ').trim().slice(0,28)||'Sprache',x=b,k=2;while(used.has(x.toLowerCase()))x=b.slice(0,26)+' '+(k++);used.add(x.toLowerCase());return x;};
  const all=[[t('xNr'),t('xDate'),t('xLang'),...f.questions.map(q=>qHead(f.questions,q))]];
  R.forEach((r,k)=>all.push([k+1,fmtDay(r.d),mlRespLang(f,r),...f.questions.map(q=>depVisible(q,r.a)?numCell(q,r.a[q.id]):'')]));
  const sheets=[{name:nm(t('xSheetAll')),rows:all,widths:[6,12,16,...f.questions.map(()=>28)]}];
  f.langs.forEach(l=>{
    const g=mlLoc(f,l.c),rows=[[t('xNr'),t('xDate'),...g.questions.map(q=>qHead(g.questions,q))]];
    R.forEach((r,k)=>{if(mlRespCode(f,r)===l.c)rows.push([k+1,fmtDay(r.d),...g.questions.map(q=>depVisible(q,r.a)?numCell(q,r.a[q.id]):'')]);});
    sheets.push({name:nm(l.n),rows,widths:[6,12,...g.questions.map(()=>28)]});
  });
  return sheets;
}

/* ---------- State ---------- */
const state={view:'',draft:{title:'',desc:'',thanks:'',questions:[],sc:scBlank()},dirty:false,preview:false,
  form:null,id:null,K:null,pubB64:null,priv:null,token:null,closed:false,expiresAt:0,responses:[],tab:'sum',features:{mail:false}};

/* ===================== Entwürfe (seit 2.99.0) =====================
   Eine Umfrage als Entwurf speichern, später weiterbearbeiten und mit «Erstellen» veröffentlichen (Logik und Liste: drafts.js).
   Mit Konto im verschlüsselten Tresor (optionales Feld «drafts»), sonst nur in diesem Browser. Ein Entwurf enthält Titel, Beschreibung, Dankestext,
   Fragen (inkl. Nachfragen und persönlicher Auswertung), Löschfrist und «Auswertung zeigen». Nicht enthalten: Bildfragen (zu gross, wie bei Vorlagen;
   der Hinweis erscheint beim Speichern) sowie Logo/Farbe (kommen wie bisher aus Konto/Organisation).
   BACKWARD COMPATIBILITY: kein Umfrage-Schema, keine API; fehlt das Tresorfeld (alle bestehenden Konten), ändert sich nichts. */
const drClean=x=>window.TSU_DRAFTS?TSU_DRAFTS.clean(x):(Array.isArray(x)?x:[]);
function drCaptureS(){
  const d=tplDraftCopy();
  d.v=1;d.expire=$('bExpire').value;d.showResults=!!($('bShowResults')&&$('bShowResults').checked);
  const qs=state.draft.questions,hasImg=qs.some(q=>q.type==='image');
  return {has:drHasInput(),title:d.title,d,note:hasImg?'drNoteImg':''};
}
function drHasInput(){const d=state.draft;return !!(d.title.trim()||d.desc.trim()||d.thanks.trim()||d.questions.some(q=>q.title.trim()||(q.options||[]).some(o=>(o.label||'').trim())));}
function drRestoreS(e){
  const d=e&&e.d&&typeof e.d==='object'?e.d:{};
  if(state.view!=='builder')startBuilder(); // vom Dashboard: Editor zuerst öffnen (leer), dann den Entwurf einsetzen
  tplLoad({n:'draft',d},true);
  if(!state.draft.questions.length){state.draft.questions.push(newQuestion('single'));renderBuilder();}
  const ex=$('bExpire');if(typeof d.expire==='string'&&[...ex.options].some(o=>o.value===d.expire))ex.value=d.expire;
  if($('bShowResults'))$('bShowResults').checked=!!d.showResults;
  state.dirty=false; // ein geöffneter, noch unveränderter Entwurf löst keine «Seite verlassen?»-Warnung aus
}
const DR_HOST={kind:'survey',lang:()=>lang,toast:m=>toast(m),user:()=>state.acc?state.acc.user:'',t:(k,v)=>t(k,v),
  vaultList:()=>state.acc?state.acc.drafts||[]:[],
  vaultSet:async fn=>{await accUpdate(null,cur=>({drafts:drClean(fn(drClean(cur.drafts)))}));return state.acc.drafts;},
  capture:drCaptureS,restore:drRestoreS,hasInput:drHasInput,afterSave:()=>{state.dirty=false;}};
/* Vom Dashboard geöffneter Entwurf: nur die ID wird (sessionStorage) übergeben; die Umfrage-Maske öffnet sich über «go», die Terminsuche per Seitenwechsel. */
function drDashEdit(e){
  TSU_DRAFTS.handoff(e.id);
  const k=e.kind==='termin'?'termin':'survey',u=TSU.routes[k],url=u+(u.includes('?')?'&':'?')+'mode=create';
  if(k==='survey')go(url);else location.href=url;
}

/* =====================================================================
   EDITOR
   ===================================================================== */
function startBuilder(){
  state.draft={title:'',desc:'',thanks:'',questions:[newQuestion('single')],sc:scBlank()};
  state.dirty=false;$('bTitle').value='';$('bDesc').value='';$('bThanks').value='';$('bExpire').value='180';$('bShowResults').checked=false;proReset();brandDefaultApply();
  TSU.mode='create';history.replaceState({tsuMode:'create'},'',PATH_CREATE);
  {const dh=$('dupHint');if(dh)dh.hidden=true;} // seit 2.121.0: Hinweis «Kopie von …» nur direkt nach dem Kopieren
  if(window.TSU_HDR)TSU_HDR.reset(); // seit 2.111.0: Original eines früheren Header-Bilds verwerfen
  show('viewBuilder');renderBuilder();tplRender();scRender();hdrRender();
  if(ORGT){ORGT.filed=false;orgApplyCtx();} // seit 2.66.0: Vorlage/Logo/Farbe des gewählten Ordners nach dem Zurücksetzen erneut anwenden
  if(window.TSU_DRAFTS&&$('drBox')){TSU_DRAFTS.forget('survey');TSU_DRAFTS.mount(DR_HOST,$('drBox'));TSU_DRAFTS.status(DR_HOST);TSU_DRAFTS.resume(DR_HOST);} // seit 2.99.0: Entwürfe anzeigen; Entwurf vom Dashboard öffnen
  surveyTourResume('create'); // seit 2.115.0: Einführung «Umfrage erstellen» (nur nach Klick in «Mein Konto»)
}

/* ===================== Eigene Vorlagen (seit 2.31.0) =====================
   Eine Vorlage ist ein Abbild des Entwurfs (Titel, Beschreibung, Dankestext, Fragen) und liegt NUR im Browser (localStorage
   «tsu_templates»), nie auf dem Server. Speichern = Premium-Funktion (Komfortprüfung im Browser); Laden und Löschen immer möglich.
   BACKWARD COMPATIBILITY: Das Format der erstellten Umfragen ändert sich nicht. Bildfragen werden nicht gespeichert (zu gross). */
const TPL_KEY='tsu_templates',TPL_MAX=20,TPL_BYTES=400000;
function tplRead(){try{const a=JSON.parse(localStorage.getItem(TPL_KEY)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.n==='string'&&x.d&&Array.isArray(x.d.questions)):[];}catch(e){return [];}}
function tplWrite(a){try{const s=JSON.stringify(a);if(s.length>TPL_BYTES)return false;localStorage.setItem(TPL_KEY,s);return true;}catch(e){return false;}}
function tplTeamList(){return PRO.teamOk&&PRO.team&&Array.isArray(PRO.team.tpl)?PRO.team.tpl.filter(x=>x&&x.d&&Array.isArray(x.d.questions)):[];} // seit 2.36.0: Vorlagen für Terminumfragen (d.kind='termin') ausblenden
/* STANDARDVORLAGEN (seit 2.47.0): Für Premium-Nutzende werden einmalig Beispielvorlagen (tpl-defaults.js) im Browser hinterlegt, damit
   Funktionen und eigenes Branding schnell getestet werden können. Sie sind gewöhnliche, löschbare Vorlagen (localStorage «tsu_templates»);
   Merker «tsu_tpl_seeded_s» verhindert das erneute Anlegen nach dem Löschen. Bestehende eigene Vorlagen bleiben unberührt (dann kein Seeding).
   BACKWARD COMPATIBILITY: kein Serverzugriff, kein neues Datenformat. */
function tplSeedDefaults(){
  try{
    if(!proUnlocked()||!window.TSU_TPL||localStorage.getItem('tsu_tpl_seeded_s'))return;
    if(tplRead().length===0){const d=window.TSU_TPL.list('survey',lang).slice(0,20);if(d.length&&!tplWrite(d))return;}
    localStorage.setItem('tsu_tpl_seeded_s','1');
  }catch(e){}
}
/* SEIT 2.62.0: Beispielvorlagen mit persönlicher Auswertung (Quiz, Punkte, Profil) werden einmalig zusätzlich angelegt, auch wenn die
   Standardvorlagen schon früher angelegt oder eigene Vorlagen vorhanden waren (Merker «tsu_tpl_seeded_sc»). Nur wenn Platz ist (Limit TPL_MAX). */
function tplSeedScoring(){
  try{
    if(!proUnlocked()||!window.TSU_TPL||!window.TSU_TPL.listScoring||localStorage.getItem('tsu_tpl_seeded_sc'))return;
    const have=tplRead(),add=window.TSU_TPL.listScoring(lang).filter(x=>!have.some(h=>h.n===x.n));
    if(add.length&&have.length+add.length>TPL_MAX)return;
    if(add.length&&!tplWrite(have.concat(add)))return;
    localStorage.setItem('tsu_tpl_seeded_sc','1');
  }catch(e){}
}
function tplRender(){
  tplSeedDefaults();tplSeedScoring();
  const sel=$('tplSel');if(!sel)return;const list=tplRead(),tl=tplTeamList(),keep=sel.value,ol=ORG_TPLS;
  sel.innerHTML='<option value="">'+esc(t('tplLoadPh'))+'</option>'+list.map((x,i)=>'<option value="l'+i+'">'+esc(x.n)+'</option>').join('')+tl.map((x,i)=>'<option value="t'+i+'">'+esc(t('tplTeamPrefix')+x.n)+'</option>').join('')+ol.map((x,i)=>'<option value="o'+i+'">'+esc(orgTplLabel(x))+'</option>').join('');
  sel.value=[...sel.options].some(o=>o.value===keep)?keep:'';
  $('tplNote').hidden=proUnlocked();
  const tb=$('tplSaveTeam');if(tb)tb.hidden=!PRO.teamOk;
}
function tplDraftCopy(){
  const d=state.draft,all=JSON.parse(JSON.stringify(d.questions));
  for(let i=all.length-1;i>=0;i--){const q=all[i];if(q.type==='image'&&q.sec&&!q.showIf){const nx=all.slice(i+1).find(x=>!x.showIf&&x.type!=='image');if(nx&&!nx.sec)nx.sec=q.sec;}} // seit 2.120.0: Abschnitt einer weggelassenen Bildfrage geht auf die nächste Frage über
  const qs=all.filter(q=>q.type!=='image');
  qs.forEach(q=>{delete q._dep;}); // seit 2.91.0: Editor-Zustand gehört nicht in die Vorlage
  const r={title:d.title,desc:d.desc,thanks:d.thanks,questions:qs};
  {const fm=RT?RT.get($('bDesc')):null;if(fm)r.descFmt=fm;} // seit 2.122.0
  if(mlOn()){r.langs=JSON.parse(JSON.stringify(d.langs));if(d.tr)r.tr=JSON.parse(JSON.stringify(d.tr));} // seit 2.146.0: Sprachen und Übersetzungen
  if(d.sc&&d.sc.on)r.sc=JSON.parse(JSON.stringify(d.sc)); // seit 2.62.0: Auswertungsregeln gehören zur Vorlage (Optionen/Fragen tragen ihre Punkte selbst)
  return r;
}
function tplSave(){
  if(!proUnlocked()){$('tplNote').hidden=false;return toast(t('tplNeedProToast'));}
  const name=$('tplName').value.trim().slice(0,60);if(!name){$('tplName').focus();return toast(t('tplNameReq'));}
  const d=tplDraftCopy();
  if(!d.questions.length)return toast(t('tplNoQ'));
  const list=tplRead().filter(x=>x.n!==name);if(list.length>=TPL_MAX)return toast(t('tplFull'));
  list.push({n:name,d});
  if(!tplWrite(list))return toast(t('tplFull'));
  $('tplName').value='';tplRender();toast(t('tplSaved'));
}
async function tplSaveTeam(){
  if(!PRO.teamOk||!window.TSU_TEAM)return;
  const name=$('tplName').value.trim().slice(0,60);if(!name){$('tplName').focus();return toast(t('tplNameReq'));}
  const d=tplDraftCopy();if(!d.questions.length)return toast(t('tplNoQ'));
  const r=await window.TSU_TEAM.addTemplate(name,d);
  if(!r.ok||r.unchanged){return toast(t('tplFull'));}
  PRO.team=r.vault;$('tplName').value='';tplRender();toast(t('tplTeamSaved'));
}
function tplLoad(arg,quiet){
  const forced=arg&&arg.n&&arg.d?arg:null; // seit 2.66.0: Vorlage des Ordners direkt anwenden (ohne Auswahl, ohne Rückfrage)
  if(!(forced&&forced.n==='copy')){const dh=$('dupHint');if(dh)dh.hidden=true;} // seit 2.121.0: andere Vorlage ersetzt die Kopie
  const v=forced?'':$('tplSel').value,x=forced||(v[0]==='t'?tplTeamList()[+v.slice(1)]:v[0]==='o'?ORG_TPLS[+v.slice(1)]:tplRead()[+v.slice(1)]);if(!x)return toast(t('tplPick'));
  if(state.dirty&&!forced&&!confirm(t('tplReplace')))return;
  const d=JSON.parse(JSON.stringify(x.d));
  // frische IDs, damit Vorlagen mehrfach verwendet werden können
  const qMap=new Map(),oMap=new Map();
  d.questions.forEach(q=>{const nq=uid();if(q.id)qMap.set(q.id,nq);q.id=nq;(q.options||[]).forEach(o=>{const no=uid();if(o.id)oMap.set(o.id,no);o.id=no;});});
  // seit 2.90.0: Nachfragen (showIf) auf die neuen IDs umhängen; ungültige Verweise fallen weg (Frage ist dann immer sichtbar)
  d.questions.forEach(q=>{if(q.showIf!==undefined){const x=q.showIf;if(x&&qMap.has(x.q)&&oMap.has(x.o))q.showIf={q:qMap.get(x.q),o:oMap.get(x.o)};else delete q.showIf;}});
  depClean(d.questions);
  secClean(d.questions); // seit 2.120.0: Abschnitte aus Vorlagen/Entwürfen prüfen
  const keepHdr=state.draft&&state.draft.header; // seit 2.111.0: Vorlagen/Entwürfe enthalten kein Header-Bild – ein bereits gewähltes bleibt
  state.draft={title:String(d.title||''),desc:String(d.desc||''),thanks:String(d.thanks||''),questions:d.questions,sc:scNormDraft(d.sc)};
  {const L=mlDraftLangs(d.langs);if(L){state.draft.langs=L;const x=mlTrGen(d.tr,ML_SPEC_F);if(x)state.draft.tr=x;}} // seit 2.146.0: Sprachen aus Vorlage/Entwurf/Kopie
  if(keepHdr)state.draft.header=keepHdr;
  $('bTitle').value=state.draft.title;$('bDesc').value=state.draft.desc;$('bThanks').value=state.draft.thanks;
  if(RT&&d.descFmt)RT.set($('bDesc'),state.draft.desc,d.descFmt); // seit 2.122.0: Formatierung aus Vorlage/Entwurf/Kopie
  state.dirty=true;if(state.draft.sc.on)scSeed();renderBuilder();scRender();proRender();hdrRender();if(state.draft.sc.on&&$('scBox'))$('scBox').open=true;if(!quiet)toast(t('tplLoaded')); // seit 2.99.0: beim Öffnen eines Entwurfs ohne Vorlagen-Hinweis
}
async function tplDelete(){
  const v=$('tplSel').value;if(!v)return toast(t('tplPick'));
  if(v[0]==='o')return toast(t('orgTplManaged')); // Organisations-/Teamvorlagen werden in der Team-Ablage verwaltet
  if(!confirm(t('tplDelConfirm')))return;
  if(v[0]==='t'){
    const x=tplTeamList()[+v.slice(1)];if(!x||!window.TSU_TEAM)return;
    const r=await window.TSU_TEAM.removeTemplate(x.n);if(r.ok&&r.vault)PRO.team=r.vault;tplRender();toast(t(r.ok?'tplDeleted':'teamErr'));return;
  }
  const list=tplRead(),i=+v.slice(1);if(!list[i])return toast(t('tplPick'));
  list.splice(i,1);tplWrite(list);tplRender();toast(t('tplDeleted'));
}
function renderAddMenu(){
  $('addMenu').innerHTML=UI_TYPES.map(ty=>'<button type="button" data-add="'+ty+'">+ '+esc(t('t_'+ty))+'</button>').join('')+
    '<button type="button" class="add-sec" data-addsec="1"'+(state.draft.secEnd||state.draft.questions.length>=LIMITS.maxQuestions?' disabled':'')+'>'+esc(t('secAdd'))+'</button>'; // seit 2.120.0
}
function renderBuilder(){
  mlRender(); // seit 2.146.0: Bereich «Mehrsprachige Umfrage» und Felder bei Titel/Beschreibung/Dankestext
  renderAddMenu();
  const qs=state.draft.questions,multi=qs.some((q,i)=>i>0&&q.sec&&!q.showIf)||(!!state.draft.secEnd&&qs.length>0);let pn=0;
  // seit 2.120.0: Abschnittskarte vor jeder Frage, mit der eine neue Seite beginnt (bei mehreren Seiten auch vor der ersten Frage)
  $('qList').innerHTML=qs.map((q,i)=>q.showIf?'':((i===0&&(multi||q.sec))||(i>0&&q.sec)?secEdit(q,i,++pn):'')+renderQEdit(q,i,qs.length)).join('')+ // Nachfragen stehen verschachtelt bei ihrer Option
    (state.draft.secEnd?secEdit(null,'e',pn?pn+1:(qs.length?2:1)):'');
  if(RT)$('qList').querySelectorAll('textarea[data-f=secd]').forEach(ta=>{const k=ta.dataset.q,x=k==='e'?state.draft.secEnd:(state.draft.questions[+k]||{}).sec;RT.enhance(ta,{t});
    if(ta.dataset.tl){const o=x&&x.tr&&x.tr[ta.dataset.tl];RT.set(ta,o&&typeof o.desc==='string'?o.desc:'',o&&o.fmt||null);return;} // seit 2.146.0: Übersetzung
    if(x)RT.set(ta,x.desc||'',x.fmt);}); // seit 2.122.0
  updateSize();
}
/* seit 2.120.0: Abschnittskarte im Editor. i = Index der ersten Frage des Abschnitts oder 'e' (neuer, noch leerer Abschnitt am Ende,
   state.draft.secEnd – reiner Editor-Zustand; die nächste hinzugefügte Frage übernimmt ihn). Der erste Abschnitt lässt sich nicht entfernen. */
function secEdit(q,i,n){
  const s=(q&&q.sec)||(i==='e'?state.draft.secEnd:null)||{title:'',desc:''},first=i===0;
  return '<div class="sec-edit'+(i==='e'?' sec-edit-new':'')+'" data-si="'+i+'"><div class="sec-top"><span class="sec-badge">'+esc(t('secN',{n}))+'</span><span class="sec-sub">'+esc(t(first?'secFirst':'secSub'))+'</span>'+
    (first?'':'<button type="button" class="icon-btn danger" data-act="secdel" data-q="'+i+'" title="'+esc(t('secDel'))+'" aria-label="'+esc(t('secDel'))+'">✕</button>')+'</div>'+
    '<div class="field"><label for="st'+i+'">'+esc(t('secTitle'))+'</label>'+mlTag('st'+i)+'<input type="text" id="st'+i+'" data-f="sect" data-q="'+i+'" maxlength="'+SEC_TMAX+'" value="'+esc(s.title)+'">'+
      mlX('data-f="sect" data-q="'+i+'"',k=>mlTv(s,k,'title'),SEC_TMAX,false)+'</div>'+ // seit 2.146.0: Übersetzungen
    '<div class="field"><label for="sd'+i+'">'+esc(t('secDesc'))+'</label>'+mlTag('sd'+i)+'<textarea id="sd'+i+'" data-f="secd" data-q="'+i+'" maxlength="'+SEC_DMAX+'" rows="2">'+esc(s.desc)+'</textarea>'+
      mlX('data-f="secd" data-q="'+i+'"',k=>mlTv(s,k,'desc'),SEC_DMAX,true)+'</div>'+
    (i==='e'?'<p class="hint sec-empty">'+esc(t('secEmpty'))+'</p>':'')+'</div>';
}
function renderQEdit(q,i,n){
  const all=state.draft.questions,isDep=!!q.showIf,lb=qLabels(all),lockT=editTypesFor(q); // seit 2.131.0: Fragetyp bei vorhandenen Antworten
  // Verschieben: Hauptfragen wandern samt Nachfragen; Nachfragen nur innerhalb ihrer Option (seit 2.90.0)
  const canUp=isDep?depSibling(all,i,-1)>=0:i>0,canDown=isDep?depSibling(all,i,1)>=0:qBlock(all,i)[1]<all.length;
  const tools='<div class="q-tools">'+
    '<button type="button" class="icon-btn" data-act="up" data-q="'+i+'" '+(canUp?'':'disabled')+' title="'+esc(t('moveUp'))+'" aria-label="'+esc(t('moveUp'))+'">↑</button>'+
    '<button type="button" class="icon-btn" data-act="down" data-q="'+i+'" '+(canDown?'':'disabled')+' title="'+esc(t('moveDown'))+'" aria-label="'+esc(t('moveDown'))+'">↓</button>'+
    (isDep?'':'<button type="button" class="icon-btn" data-act="dup" data-q="'+i+'" title="'+esc(t('duplicate'))+'" aria-label="'+esc(t('duplicate'))+'">⧉</button>')+
    '<button type="button" class="icon-btn danger" data-act="del" data-q="'+i+'" title="'+esc(t('remove'))+'" aria-label="'+esc(t('remove'))+'">✕</button></div>';
  let h='<div class="q-edit'+(isDep?' q-edit-dep':'')+'" data-qi="'+i+'"><div class="q-head"><span class="q-num">'+lb[i]+'</span>'+
    '<select data-f="type" data-q="'+i+'" aria-label="'+esc(t('qType'))+'" style="width:auto;min-height:46px;flex:1;max-width:260px"'+(lockT&&lockT.length<2?' disabled':'')+'>'+UI_TYPES.filter(ty=>(!isDep||ty!=='image')&&(!lockT||lockT.includes(ty))).map(ty=>'<option value="'+ty+'" '+(ty===uiType(q)?'selected':'')+'>'+esc(t('t_'+ty))+'</option>').join('')+'</select>'+tools+'</div>'+
    (lockT?'<p class="hint edit-lock-note"><span class="tsi tsi-lock" aria-hidden="true"></span><span>'+esc(t(lockT.length<2?'editTypeLocked':'editTypeLimited',{n:SEDIT.ans.get(q.id)}))+'</span></p>':'')+ // seit 2.131.0
    '<div class="field"><label for="qt'+i+'">'+esc(t('qTitle'))+'</label>'+mlTag('qt'+i)+'<input type="text" id="qt'+i+'" data-f="title" data-q="'+i+'" maxlength="300" value="'+esc(q.title)+'">'+
      mlX('data-f="title" data-q="'+i+'"',k=>mlTv(q,k,'title'),300,false)+'</div>'+ // seit 2.146.0: Übersetzungen
    '<div class="field"><label for="qh'+i+'">'+esc(t('qHelp'))+'</label>'+mlTag('qh'+i)+'<input type="text" id="qh'+i+'" data-f="help" data-q="'+i+'" maxlength="500" value="'+esc(q.help)+'">'+
      mlX('data-f="help" data-q="'+i+'"',k=>mlTv(q,k,'help'),500,false)+'</div>';
  if(CHOICE.includes(q.type)){
    const canDep=!isDep&&DEP_PARENT.includes(q.type),full=all.length>=LIMITS.maxQuestions;
    const hasKids=canDep&&all.some(x=>x.showIf&&x.showIf.q===q.id),depOn=canDep&&(!!q._dep||hasKids); // seit 2.91.0: Schalter «Abhängige Zusatzfragen verwenden» (reiner Editor-Zustand, wird nicht gespeichert)
    // seit 2.91.0: Schalter als Karte mit Titel und Erklärung (echtes Kontrollkästchen als Schalter gestaltet, ganze Fläche klickbar)
    if(canDep)h+='<label class="dep-switch"><span class="sw-t"><b>'+esc(t('depSwitch'))+'</b><span>'+esc(t(hasKids?'depSwitchLock':'depHintOpt'))+'</span></span><input type="checkbox" role="switch" data-f="depon" data-q="'+i+'" '+(depOn?'checked':'')+' '+(hasKids?'disabled':'')+'></label>';
    h+='<div class="field">'+q.options.map((o,j)=>{
      const kids=depOn?all.map((x,k)=>({x,k})).filter(e=>e.x.showIf&&e.x.showIf.q===q.id&&e.x.showIf.o===o.id):[];
      const ol=o.label||t('optN',{n:j+1});
      const oin='<input type="text" id="qo'+i+'_'+j+'" data-f="opt" data-q="'+i+'" data-o="'+j+'" maxlength="200" placeholder="'+esc(t('optN',{n:j+1}))+'" value="'+esc(o.label)+'" aria-label="'+esc(t('optN',{n:j+1}))+'">';
      return '<div class="opt-row">'+(mlOn()?'<div class="ml-stack">'+mlTag('qo'+i+'_'+j)+oin+mlX('data-f="opt" data-q="'+i+'" data-o="'+j+'"',k=>mlTv(o,k),200,false,t('optN',{n:j+1}))+'</div>':oin)+ // seit 2.146.0
        (depOn?'<button type="button" class="fu'+(kids.length?' has':'')+'" data-act="adddep" data-q="'+i+'" data-o="'+j+'" '+(full?'disabled':'')+' title="'+esc(t('depBtnTip'))+'">'+esc(kids.length?t('depBtnN',{n:kids.length}):t('depBtn'))+'</button>':'')+
        '<button type="button" class="icon-btn danger" data-act="delopt" data-q="'+i+'" data-o="'+j+'" aria-label="'+esc(t('removeOpt'))+'" title="'+esc(t('removeOpt'))+'">✕</button></div>'+
        (kids.length?'<div class="dep-edit"><div class="dep-cap" data-depcap="'+esc(o.id)+'">'+esc(t('depCap',{o:ol}))+'</div>'+depRuns(kids).map(r=>r.g?
            '<div class="dep-grp"><div class="field dep-grp-head"><label>'+esc(t('depAreaName'))+mlTagS()+'<input type="text" data-f="grpname" data-q="'+r.items[0].k+'" data-ids="'+esc(r.items.map(e=>e.x.id).join(','))+'" maxlength="80" value="'+esc(r.g)+'"></label>'+
              mlX('data-f="grpname" data-q="'+r.items[0].k+'" data-ids="'+esc(r.items.map(e=>e.x.id).join(','))+'"',k=>mlTv(r.items[0].x,k,'grp'),80,false,t('depAreaName'))+'</div>'+
            r.items.map(e=>renderQEdit(e.x,e.k,n)).join('')+
            '<button type="button" class="btn btn-sm btn-ghost" data-act="adddep" data-q="'+i+'" data-o="'+j+'" data-g="'+esc(r.g)+'" '+(full?'disabled':'')+' style="margin-bottom:10px">'+esc(t('depAreaMore'))+'</button></div>'
            :r.items.map(e=>renderQEdit(e.x,e.k,n)).join('')).join('')+
          '<div class="dep-more"><button type="button" class="btn btn-sm btn-ghost" data-act="adddep" data-q="'+i+'" data-o="'+j+'" '+(full?'disabled':'')+'>'+esc(t('depMore',{o:ol}))+'</button>'+
          '<button type="button" class="btn btn-sm btn-ghost" data-act="addarea" data-q="'+i+'" data-o="'+j+'" '+(full?'disabled':'')+' title="'+esc(t('depAreaTip'))+'">'+esc(t('depAreaBtn'))+'</button></div></div>':'');
    }).join('')+
      '<button type="button" class="btn btn-sm btn-ghost" data-act="addopt" data-q="'+i+'" '+(q.options.length>=LIMITS.maxOptions?'disabled':'')+'>'+esc(t('addOption'))+'</button>'+'</div>';
  }
  if(q.type==='image'){
    h+='<div class="field">'+q.options.map((o,j)=>'<div class="img-opt"><label class="thumb" style="'+(o.img?'background-image:url(\''+safeImg(o.img)+'\')':'')+'">'+(o.img?'':esc(t('imgPick')))+'<input type="file" accept="image/*" class="sr-only" data-f="img" data-q="'+i+'" data-o="'+j+'"></label>'+
      (mlOn()?'<div class="ml-stack">'+mlTag('qi'+i+'_'+j):'')+'<input type="text" id="qi'+i+'_'+j+'" data-f="opt" data-q="'+i+'" data-o="'+j+'" maxlength="120" placeholder="'+esc(t('imgLabel'))+'" value="'+esc(o.label)+'" aria-label="'+esc(t('imgLabel'))+'">'+
      (mlOn()?mlX('data-f="opt" data-q="'+i+'" data-o="'+j+'"',k=>mlTv(o,k),120,false,t('imgLabel'))+'</div>':'')+ // seit 2.146.0
      '<button type="button" class="icon-btn danger" data-act="delopt" data-q="'+i+'" data-o="'+j+'" aria-label="'+esc(t('removeOpt'))+'">✕</button></div>').join('')+
      '<label class="btn btn-sm btn-ghost" style="cursor:pointer">'+esc(t('addImage'))+'<input type="file" accept="image/*" multiple class="sr-only" data-f="imgnew" data-q="'+i+'"></label></div>'+
      '<div class="field"><label class="check"><input type="checkbox" data-f="multi" data-q="'+i+'" '+(q.multi?'checked':'')+(lockT?' disabled':'')+'>'+esc(t('allowMulti'))+'</label></div>'; // seit 2.131.0: Mehrfachauswahl ändert das Antwortformat
  }
  if(q.type==='scale'){
    const opts=(a,b,sel)=>{let s='';for(let v=a;v<=b;v++)s+='<option '+(v===sel?'selected':'')+'>'+v+'</option>';return s;};
    h+='<div class="grid2"><div class="field"><label>'+esc(t('scaleFrom'))+'<select data-f="min" data-q="'+i+'">'+opts(0,1,q.min)+'</select></label></div>'+
      '<div class="field"><label>'+esc(t('scaleTo'))+'<select data-f="max" data-q="'+i+'">'+opts(2,10,q.max)+'</select></label></div>'+
      '<div class="field"><label>'+esc(t('scaleMinLabel'))+mlTagS()+'<input type="text" data-f="minLabel" data-q="'+i+'" maxlength="60" value="'+esc(q.minLabel)+'"></label>'+mlX('data-f="minLabel" data-q="'+i+'"',k=>mlTv(q,k,'minLabel'),60,false,t('scaleMinLabel'))+'</div>'+
      '<div class="field"><label>'+esc(t('scaleMaxLabel'))+mlTagS()+'<input type="text" data-f="maxLabel" data-q="'+i+'" maxlength="60" value="'+esc(q.maxLabel)+'"></label>'+mlX('data-f="maxLabel" data-q="'+i+'"',k=>mlTv(q,k,'maxLabel'),60,false,t('scaleMaxLabel'))+'</div></div>';
  }
  if(q.type==='rating'){
    let s='';for(let v=3;v<=10;v++)s+='<option '+(v===q.max?'selected':'')+'>'+v+'</option>';
    h+='<div class="field" style="max-width:220px"><label>'+esc(t('ratingMax'))+'<select data-f="max" data-q="'+i+'">'+s+'</select></label></div>';
  }
  if(q.type==='number'){
    h+='<div class="grid2"><div class="field"><label>'+esc(t('numMin'))+'<input type="text" inputmode="decimal" data-f="nmin" data-q="'+i+'" maxlength="20" value="'+esc(q.nmin)+'"></label></div>'+
      '<div class="field"><label>'+esc(t('numMax'))+'<input type="text" inputmode="decimal" data-f="nmax" data-q="'+i+'" maxlength="20" value="'+esc(q.nmax)+'"></label></div>'+
      '<div class="field"><label>'+esc(t('numUnit'))+mlTagS()+'<input type="text" data-f="unit" data-q="'+i+'" maxlength="20" value="'+esc(q.unit)+'"></label>'+mlX('data-f="unit" data-q="'+i+'"',k=>mlTv(q,k,'unit'),20,false,t('numUnit'))+'</div>'+
      '<div class="field" style="align-self:end"><label class="check"><input type="checkbox" data-f="decimals" data-q="'+i+'" '+(q.decimals?'checked':'')+'>'+esc(t('numDecimals'))+'</label></div></div>';
  }
  if(isEmailQ(q))h+='<p class="hint q-mail-hint">'+esc(t('mlQHint'))+'</p>'; // seit 2.110.0
  h+=scQEdit(q,i); // seit 2.62.0: Auswertung dieser Frage (nur wenn die persönliche Auswertung aktiv ist)
  h+='<label class="check"><input type="checkbox" data-f="required" data-q="'+i+'" '+(q.required?'checked':'')+'>'+esc(t(isDep?'qRequiredDep':'qRequired'))+'</label></div>';
  return h;
}
function markDirty(){state.dirty=true;updateSize();}
function updateSize(){
  const kb=Math.round(JSON.stringify(state.draft).length*1.37/1024);
  $('sizeInfo').textContent=state.draft.questions.some(q=>q.type==='image')?t('sizeInfo',{kb,max:Math.round(LIMITS.formMax/1024)}):'';
}
function convertType(q,type){
  const n=newQuestion(type);n.id=q.id;const et=type==='email'&&!String(q.title||'').trim()?n.title:null;n.title=q.title;n.help=q.help;n.required=q.required;
  if(q.showIf)n.showIf=q.showIf; // seit 2.90.0: Nachfrage bleibt an ihrer Option hängen
  if(q.grp)n.grp=q.grp;if(q._dep)n._dep=true;
  if(q.tr)n.tr=q.tr; // seit 2.146.0: Übersetzungen bleiben beim Typwechsel erhalten
  if(et!==null){n.title=et;mlEmailTitle(n);} // seit 2.147.0: leerer Titel → «E-Mail-Adresse» (bestehende Übersetzungen werden nur für Systemsprachen gesetzt)
  if(q.sec)n.sec=q.sec; // seit 2.120.0: Abschnittsanfang bleibt beim Typwechsel erhalten // seit 2.91.0: Bereichsname und Schalterzustand bleiben erhalten
  if(CHOICE.includes(type)&&(CHOICE.includes(q.type)))n.options=q.options;
  if(CHOICE.includes(type)&&q.type==='image'&&q.options.length)n.options=q.options.map(o=>o.tr?{id:o.id,label:o.label,tr:o.tr}:{id:o.id,label:o.label});
  return n;
}
$('addMenu').addEventListener('click',e=>{
  if(e.target.closest('[data-addsec]')){ // seit 2.120.0: neuer Abschnitt (neue Seite) am Ende
    if(state.draft.secEnd||state.draft.questions.length>=LIMITS.maxQuestions)return;
    state.draft.secEnd={title:'',desc:''};markDirty();renderBuilder();const x=$('ste');if(x)x.focus();return;}
  const ty=e.target.dataset.add;if(!ty)return;
  if(state.draft.questions.length>=LIMITS.maxQuestions)return;
  const nq=newQuestion(ty);if(state.draft.secEnd){nq.sec=state.draft.secEnd;delete state.draft.secEnd;} // seit 2.120.0: Frage füllt den neuen Abschnitt
  state.draft.questions.push(nq);markDirty();renderBuilder();
  const last=$('qList').lastElementChild;last&&last.querySelector('input[data-f=title]').focus();
});
$('qList').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const qs=state.draft.questions,i=+b.dataset.q,o=+b.dataset.o;let depNew='',secFocus=-1;
  const secPos=b.dataset.act==='up'||b.dataset.act==='down'?secSnap(qs):null; // seit 2.120.0: Abschnittsanfänge bleiben an ihrer Position
  switch(b.dataset.act){
    case 'secdel': // seit 2.120.0: Abschnitt entfernen = seine Fragen gehören zum vorherigen Abschnitt
      if(b.dataset.q==='e')delete state.draft.secEnd;else if(qs[i]&&i>0){delete qs[i].sec;secFocus=i;}
      break;
    case 'up':
      if(qs[i].showIf){const j=depSibling(qs,i,-1);if(j<0)return;[qs[j],qs[i]]=[qs[i],qs[j]];}
      else{if(i<=0)return;let j=i-1;while(j>0&&qs[j].showIf)j--;const [a,e]=qBlock(qs,i);qs.splice(j,0,...qs.splice(a,e-a));} // Hauptfrage samt Nachfragen
      break;
    case 'down':
      if(qs[i].showIf){const j=depSibling(qs,i,1);if(j<0)return;[qs[j],qs[i]]=[qs[i],qs[j]];}
      else{const [a,e]=qBlock(qs,i);if(e>=qs.length)return;const [c,d]=qBlock(qs,e);qs.splice(a+(d-c),0,...qs.splice(a,e-a));}
      break;
    case 'dup':{
      const [a,e]=qBlock(qs,i);if(qs.length+(e-a)>LIMITS.maxQuestions)return;
      const blk=JSON.parse(JSON.stringify(qs.slice(a,e))),om=new Map();
      blk.forEach(c=>{c.id=uid();(c.options||[]).forEach(x=>{const nid=uid();om.set(x.id,nid);x.id=nid;});});
      blk.forEach((c,k)=>{if(k>0&&c.showIf)c.showIf={q:blk[0].id,o:om.get(c.showIf.o)};}); // Nachfragen der Kopie hängen an der Kopie
      delete blk[0].sec;qs.splice(e,0,...blk);break;} // seit 2.120.0: die Kopie beginnt keinen neuen Abschnitt
    case 'del':
      if(qs[i].showIf)qs.splice(i,1);
      else{const [a,e]=qBlock(qs,i);if(e-a>1&&!confirm(t('depDelParent',{n:e-a-1})))return;const sc=qs[a].sec;qs.splice(a,e-a);
        if(sc){const nx=qs[a];if(nx&&!nx.sec)nx.sec=sc;else if(!nx&&a>0&&!state.draft.secEnd)state.draft.secEnd=sc;}} // seit 2.120.0: Abschnittsanfang geht auf die nächste Frage über
      break;
    case 'addopt':qs[i].options.push({id:uid(),label:''});break;
    case 'delopt':{
      const q=qs[i],oid=q.options[o]?q.options[o].id:'',kids=oid?qs.filter(x=>x.showIf&&x.showIf.q===q.id&&x.showIf.o===oid).length:0;
      if(kids&&!confirm(t('depDelOpt',{n:kids})))return;
      q.options.splice(o,1);if(kids)state.draft.questions=qs.filter(x=>!(x.showIf&&x.showIf.q===q.id&&x.showIf.o===oid));
      break;}
    case 'adddep':{
      const q=qs[i],op=q.options[o];if(!op||qs.length>=LIMITS.maxQuestions)return;
      const g=b.dataset.g||'',nq=newQuestion('long');nq.showIf={q:q.id,o:op.id};
      let at=qBlock(qs,i)[1];
      if(g){nq.grp=g;for(let k=qs.length-1;k>i;k--){const x=qs[k];if(x.showIf&&x.showIf.q===q.id&&x.showIf.o===op.id&&x.grp===g){at=k+1;break;}}} // neue Frage ans Ende des Bereichs
      qs.splice(at,0,nq);depSort(qs,i);depNew=nq.id;break;}
    case 'addarea':{ // seit 2.91.0: neuer Bereich = Nachfrage mit eigenem Bereichsnamen
      const q=qs[i],op=q.options[o];if(!op||qs.length>=LIMITS.maxQuestions)return;
      const used=new Set(qs.filter(x=>x.showIf&&x.showIf.q===q.id&&x.showIf.o===op.id&&x.grp).map(x=>x.grp));
      let k=1;while(used.has(t('depAreaDef')+' '+k))k++;
      const nq=newQuestion('long');nq.showIf={q:q.id,o:op.id};nq.grp=t('depAreaDef')+' '+k;qs.splice(qBlock(qs,i)[1],0,nq);depSort(qs,i);depNew=nq.id;break;}
    default:return;
  }
  if(secPos)secApply(qs,secPos);
  markDirty();renderBuilder();
  if(secFocus>=0){const el=$('qt'+secFocus);if(el)el.focus();}
  if(depNew){const k=state.draft.questions.findIndex(x=>x.id===depNew),el=k>=0&&$('qList').querySelector('.q-edit[data-qi="'+k+'"] input[data-f=title]');if(el)el.focus();}
});
$('qList').addEventListener('input',e=>{
  const el=e.target,f=el.dataset.f;if(!f)return;
  if(el.dataset.tl){mlQInput(el);return;} // seit 2.146.0: Übersetzung (Hauptsprache bleibt unverändert)
  if(f==='sect'||f==='secd'){ // seit 2.120.0: Titel/Beschreibung eines Abschnitts
    const k=el.dataset.q,x=k==='e'?null:state.draft.questions[+k],s=k==='e'?state.draft.secEnd:(x&&!x.showIf?(x.sec=x.sec||{title:'',desc:''}):null);
    if(s){s[f==='sect'?'title':'desc']=el.value;if(f==='secd'){const fm=RT?RT.get(el):null;if(fm)s.fmt=fm;else delete s.fmt;}markDirty();}return;} // seit 2.122.0: Formatierung mitführen
  const q=state.draft.questions[+el.dataset.q];if(!q)return;
  if(['title','help','minLabel','maxLabel','nmin','nmax','unit'].includes(f))q[f]=el.value;
  else if(f==='grpname'){const ids=(el.dataset.ids||'').split(',');state.draft.questions.forEach(x=>{if(ids.includes(x.id))x.grp=el.value;});const gb=el.closest('.dep-grp')&&el.closest('.dep-grp').querySelector('[data-act=adddep][data-g]');if(gb)gb.dataset.g=el.value;} // seit 2.91.0: Bereichsname gilt für alle Fragen des Bereichs
  else if(f==='opt'){const op=q.options[+el.dataset.o];op.label=el.value;
    const cap=op.id&&$('qList').querySelector('[data-depcap="'+op.id+'"]');if(cap)cap.textContent=t('depCap',{o:op.label||t('optN',{n:+el.dataset.o+1})});}
  else return;
  markDirty();
});
$('qList').addEventListener('change',async e=>{
  const el=e.target,f=el.dataset.f;if(!f)return;const i=+el.dataset.q,q=state.draft.questions[i];if(!q)return;
  if(f==='type'){
    if(!q.showIf&&!DEP_PARENT.includes(el.value)){ // seit 2.90.0: Fragetyp ohne Nachfragen → vorhandene Nachfragen entfernen (nach Rückfrage)
      const kids=state.draft.questions.filter(x=>x.showIf&&x.showIf.q===q.id).length;
      if(kids){if(!confirm(t('depTypeLoss',{n:kids}))){renderBuilder();return;}state.draft.questions=state.draft.questions.filter(x=>!(x.showIf&&x.showIf.q===q.id));}
    }
    state.draft.questions[state.draft.questions.indexOf(q)]=convertType(q,el.value);markDirty();renderBuilder();return;}
  if(f==='depon'){q._dep=el.checked;renderBuilder();return;} // seit 2.91.0: Schalter zeigt/verbirgt die ↳-Buttons; keine Datenänderung
  if(f==='required'||f==='multi'||f==='decimals'){q[f]=el.checked;markDirty();return;}
  if(f==='min'||f==='max'){q[f]=parseInt(el.value,10);markDirty();return;}
  if(f==='img'||f==='imgnew'){
    const files=[...el.files];if(!files.length)return;
    try{
      for(const file of files){
        if(f==='imgnew'&&q.options.length>=LIMITS.maxImages)break;
        const img=await resizeImage(file);
        if(f==='img')q.options[+el.dataset.o].img=img;
        else q.options.push({id:uid(),label:'',img});
      }
    }catch(err){toast(t('errImage'));}
    markDirty();renderBuilder();
  }
});
/* ===================== Formatierte Beschreibungen (seit 2.122.0, richtext.js) =====================
   Beschreibung der Umfrage («descFmt»), Abschnittsbeschreibungen («sec.fmt») und «Beschreibung bearbeiten» in der Auswertung.
   BACKWARD COMPATIBILITY: Der Text bleibt Klartext (desc/sec.desc); das Format ist ein additives Zusatzfeld mit Prüfsumme des Texts.
   Fehlt es oder passt es nicht (alte Umfragen, Änderung durch ältere Programmstände), erscheint der Text unformatiert wie bisher.
   Ohne richtext.js (z. B. veraltetes Skript im Cache) bleiben die gewöhnlichen Textfelder in Betrieb. */
const RT=window.TSU_RT||null;
const rtShow=(el,txt,fmt)=>{if(!el)return;if(RT)RT.render(el,txt,fmt);else el.textContent=txt;};
const rtPack=(txt,fmt,max)=>RT?RT.pack(txt,fmt,max):{text:String(txt||'').trim().slice(0,max||1e9),fmt:null};
const rtFocus=ta=>{if(ta&&ta._rt)ta._rt.ed.focus();else if(ta)ta.focus();};
if(RT){RT.enhance($('bDesc'),{t});if($('descEditText'))RT.enhance($('descEditText'),{t});}
['bTitle','bDesc','bThanks'].forEach(id=>$(id).addEventListener('input',()=>{state.draft[{bTitle:'title',bDesc:'desc',bThanks:'thanks'}[id]]=$(id).value;markDirty();}));

/* Bilder im Browser verkleinern (JPEG, max. 800 px) – Original verlässt das Gerät nie */
function resizeImage(file){
  return new Promise((resolve,reject)=>{
    if(!file.type.startsWith('image/'))return reject(new Error('type'));
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      const s=Math.min(1,LIMITS.imgSide/Math.max(img.naturalWidth,img.naturalHeight));
      const w=Math.max(1,Math.round(img.naturalWidth*s)),h=Math.max(1,Math.round(img.naturalHeight*s));
      const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
      ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg',LIMITS.imgQuality));
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('img'));};
    img.src=url;
  });
}

/* Seit 2.111.0: Header-Bild (Logik und Zuschneide-Dialog: hdrimg.js). BACKWARD COMPATIBILITY: additives Feld «header»
   ({img:data:-URL, w, h, alt?}) im verschlüsselten Umfrage-Block; fehlt es (alle bisherigen Umfragen), gibt es kein Bild. Ältere
   Programmstände ignorieren das Feld. Ohne Premium höchstens 300 KB, mit Premium 1 MB (Entscheid des Nutzers). Vorlagen und Entwürfe
   enthalten – wie bei Bildfragen – kein Header-Bild. */
const HDR_HOST={t,esc,get:()=>state.draft?state.draft.header||null:null,
  set:(h,quiet)=>{if(!state.draft)return;if(h)state.draft.header=h;else delete state.draft.header;markDirty();},
  unlocked:()=>proUnlocked(),toast:m=>toast(m)};
function hdrRender(){if(window.TSU_HDR&&$('hdrBox'))TSU_HDR.render(HDR_HOST,$('hdrBox'));}
function hdrNeedsPro(){const h=state.draft&&state.draft.header;return !!(h&&window.TSU_HDR&&TSU_HDR.bytes(h.img)>TSU_HDR.FREE.bytes&&!proUnlocked());}
function hdrFill(f){
  const box=$('fHeader'),img=$('fHeaderImg');if(!box||!img)return;
  const h=f&&f.header;
  if(!h){box.hidden=true;img.removeAttribute('src');return;}
  img.width=h.w;img.height=h.h;img.alt=h.alt||'';if(img.getAttribute('src')!==h.img)img.src=h.img;box.hidden=false;
}

/* Validierung + Bereinigung vor dem Speichern */
function cleanForm(force){
  const d=state.draft;
  const title=d.title.trim();if(!title)throw new Error(t('errTitle'));
  const qs=d.questions;if(!qs.length)throw new Error(t('errNoQuestions'));
  const out=[],lb=qLabels(qs),ML=mlOutLangs(); // seit 2.146.0: Sprachliste (null = einsprachig)
  qs.forEach((q,i)=>{
    const n=lb[i],c={id:q.id,type:q.type,title:q.title.trim(),help:q.help.trim(),required:!!q.required};
    if(!c.title)throw new Error(t('errQTitle',{n}));
    if(isEmailQ(q))c.fmt='email'; // seit 2.110.0 (additiv): Fragetyp «E-Mail»
    const otr=(o,r,max)=>{const x=mlOutStr(o.tr,ML,max);if(x)r.tr=x;return r;}; // seit 2.146.0: Übersetzungen der Optionen
    if(CHOICE.includes(q.type)){c.options=q.options.map(o=>otr(o,{id:o.id,label:o.label.trim()},200)).filter(o=>o.label);if(c.options.length<2)throw new Error(t('errQOptions',{n}));}
    if(q.type==='image'){c.options=q.options.filter(o=>o.img).map(o=>otr(o,{id:o.id,label:o.label.trim(),img:o.img},120));if(c.options.length<2)throw new Error(t('errQImages',{n}));c.multi=!!q.multi;}
    if(q.type==='scale'){c.min=q.min===0?0:1;c.max=Math.min(10,Math.max(2,q.max|0));if(c.max<=c.min)throw new Error(t('errScale',{n}));c.minLabel=q.minLabel.trim();c.maxLabel=q.maxLabel.trim();}
    if(q.type==='rating')c.max=Math.min(10,Math.max(3,q.max|0));
    if(q.type==='number'){
      const p=v=>{v=String(v).trim().replace(',','.');return v===''?null:(isFinite(+v)?+v:NaN);};
      c.nmin=p(q.nmin);c.nmax=p(q.nmax);c.decimals=!!q.decimals;c.unit=q.unit.trim();
      if(Number.isNaN(c.nmin)||Number.isNaN(c.nmax)||(c.nmin!==null&&c.nmax!==null&&c.nmin>c.nmax))throw new Error(t('errScale',{n}));
    }
    if(q.showIf){ // seit 2.90.0 (additiv): Nachfrage nur mit gültiger, früherer Auswahlfrage und beschrifteter Option
      const pi=qs.findIndex(x=>x.id===q.showIf.q),pc=pi>=0&&pi<i?out[pi]:null;
      if(!pc||!DEP_PARENT.includes(pc.type)||qs[pi].showIf||!pc.options.some(o=>o.id===q.showIf.o))throw new Error(t('errDep',{n}));
      c.showIf={q:q.showIf.q,o:q.showIf.o};
      const g=typeof q.grp==='string'?q.grp.trim().slice(0,80):'';if(g)c.grp=g; // seit 2.91.0 (additiv): Bereichsname
    }
    if(ML){const sp={title:300,help:500};if(q.type==='scale'){sp.minLabel=60;sp.maxLabel=60;}if(q.type==='number')sp.unit=20;if(c.grp)sp.grp=80;const x=mlOut(q.tr,ML,sp);if(x)c.tr=x;} // seit 2.146.0
    if(!q.showIf&&q.sec){const s=secNorm(q.sec)||{title:'',desc:''},st=s.title.trim(),dp=rtPack(s.desc,s.fmt,SEC_DMAX);if(i>0||st||dp.text){c.sec={title:st,desc:dp.text};if(dp.fmt)c.sec.fmt=dp.fmt;const x=mlOutRt(s.tr,ML,'desc','fmt',SEC_DMAX,{title:SEC_TMAX});if(x)c.sec.tr=x;}} // seit 2.122.0: mit Formatierung // seit 2.120.0 (additiv): Abschnitt / neue Seite
    out.push(c);
  });
  const dp=rtPack(d.desc,RT?RT.get($('bDesc')):null); // seit 2.122.0: Formatierung der Beschreibung (additiv «descFmt»)
  const res={v:1,title,desc:dp.text,thanks:d.thanks.trim(),questions:out};if(dp.fmt)res.descFmt=dp.fmt;
  if(ML){res.langs=ML;const x=mlOutRt(d.tr,ML,'desc','descFmt',3000,{title:150,thanks:1000});if(x)res.tr=x;} // seit 2.146.0 (additiv): mehrsprachige Umfrage
  // Seit 2.16.0 (additiv): Teilnehmer-Auswertung nur, wenn ausdrücklich gewählt. Fehlt das Feld (alte Umfragen) = aus.
  if($('bShowResults')&&$('bShowResults').checked)res.showResults=true;
  {const h=d.header&&window.TSU_HDR?TSU_HDR.valid(d.header):null;if(h)res.header=h;} // seit 2.111.0 (additiv): Header-Bild
  Object.assign(res,proPayload()); // Seit 2.25.0 (Pro): optionales Branding
  const scg=scPayload(out,force);if(scg)res.scoring=scg; // Seit 2.62.0 (Premium): optionale persönliche Auswertung
  return res;
}

$('tplSave').addEventListener('click',tplSave);if($('tplSaveTeam'))$('tplSaveTeam').addEventListener('click',tplSaveTeam);$('tplLoad').addEventListener('click',tplLoad);if($('orgTplSaveBtn'))$('orgTplSaveBtn').addEventListener('click',orgTplSave);$('tplDel').addEventListener('click',tplDelete);
if($('btnDraft'))$('btnDraft').addEventListener('click',()=>{if(window.TSU_DRAFTS)TSU_DRAFTS.onSave(DR_HOST,$('btnDraft'));}); // seit 2.99.0
$('btnPreview').addEventListener('click',()=>{
  try{state.form=cleanForm(true);Object.assign(state.form,proPayload(true));}catch(e){return toast(e.message);}
  state.preview=true;state.closed=false;
  state.formAll=state.form.langs?state.form:null;state.flang=state.formAll?state.formAll.langs[0].c:''; // seit 2.146.0: Vorschau mit Sprachumschalter
  show('viewFill');renderFill();
});
$('btnBackEditor').addEventListener('click',()=>{state.preview=false;state.formAll=null;state.flang='';show('viewBuilder');renderBuilder();});


/* Team-Bereich (seit 2.33.0): Links nach dem Erstellen im gemeinsamen, verschlüsselten Team-Tresor ablegen (team.js). */
function teamOffer(title,kind){
  const box=$('teamOffer');if(!box)return;
  const on=!!(window.TSU_TEAM&&window.TSU_TEAM.current());box.hidden=!on;if(!on)return;
  const b=$('btnTeamSave');b.disabled=false;b.textContent=t('teamSave');
  b.onclick=async()=>{
    b.disabled=true;
    const r=await window.TSU_TEAM.addItem({k:kind,t:title,s:$('shareLink').textContent,a:$('adminLink').textContent});
    if(r.ok){b.textContent=t('teamSaved');toast(t('teamSaved'));}else{b.disabled=false;toast(t(r.error==='license_inactive'?'teamLic':'teamErr'));}
  };
}
$('btnCreate').addEventListener('click',async()=>{
  if(SEDIT)return editSaveS(); // seit 2.131.0: laufende Umfrage bearbeiten (gleicher Link)
  if(hdrNeedsPro()){hdrRender();const hb=$('hdrBox');if(hb)hb.scrollIntoView({behavior:'smooth',block:'center'});return toast(t('hdrErrPro'));} // seit 2.111.0
  if(proBlocked())return proShowBlocked(); // Premium-Funktion ohne aktive Lizenz: nicht erstellen
  let form;try{form=cleanForm();}catch(e){return toast(e.message);}
  const btn=$('btnCreate');btn.disabled=true;btn.textContent=t('creating');
  try{
    const K=crypto.getRandomValues(new Uint8Array(32));
    const keys=await genOwnerKeys();
    form.pub=keys.pub;
    const blob=await aesEncrypt(await importAes(K),form,FORM_AAD);
    if(blob.length>LIMITS.formMax)throw new ApiError('body_too_large',413);
    const j=await api('create',{body:{blob,expiresDays:+$('bExpire').value,...proRetBody()}});
    const share=formUrl(j.id)+'#'+b64u.enc(K);
    const admin=formUrl(j.id)+'#'+b64u.enc(K)+'.'+keys.d+'.'+j.adminToken;
    state.dirty=false;
    const mll=mlLinks(j.id,b64u.enc(K),form.langs); // seit 2.146.0: Link für alle Sprachen (mit Sprachwahl) und je Sprache ein Link
    $('shareLink').textContent=mll.length?mll[0].url:share;$('adminLink').textContent=admin;
    $('openForm').href=mll.length?mll[0].url:share;$('goAdmin').href=admin;
    {const b=$('shareLinksMl');if(b){b.innerHTML=mlLinksHtml(mll,'slml');b.hidden=!mll.length;}}
    state.linkTitle=form.title;state.linkMl=mll;
    show('viewLinks');teamOffer(form.title,'survey');
    const accEntry={id:j.id,title:form.title,k:b64u.enc(K),d:keys.d,tok:j.adminToken,created:Date.now(),exp:+j.expiresAt||0};
    await orgFileEntry(accEntry); // seit 2.66.0: automatische Ablage im Team/Ordner, falls aus der Team-Ablage gestartet
    Promise.resolve(linksAccount(accEntry)).catch(()=>{}).then(()=>{if(window.TSU_DRAFTS)TSU_DRAFTS.afterPublish(DR_HOST);}); // seit 2.99.0: bearbeiteter Entwurf wird nach dem Erstellen gelöscht (nach dem Konto-Speichern)
  }catch(e){if(e&&e.status===402){proShowBlocked();}else toast(errMsg(e));}
  finally{btn.disabled=false;btn.textContent=t('create');}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-copy]');if(!b)return;
  navigator.clipboard.writeText($(b.dataset.copy).textContent).then(()=>toast(t('copied')),()=>toast($(b.dataset.copy).textContent));
});
$('btnSaveLinks').addEventListener('click',()=>{
  let txt=t('linksFile',{title:state.linkTitle||'',share:$('shareLink').textContent,admin:$('adminLink').textContent});
  if(state.linkMl&&state.linkMl.length)txt+='\n'+t('lgLinksH')+':\n'+state.linkMl.slice(1).map(x=>x.n+': '+x.url).join('\n')+'\n'; // seit 2.146.0
  download(new Blob([txt],{type:'text/plain;charset=utf-8'}),safeName(state.linkTitle||t('defaultFileName'))+'_Links.txt');
});
window.addEventListener('beforeunload',e=>{if(state.view==='builder'&&state.dirty){e.preventDefault();e.returnValue=t('leaveWarn');}});

/* =====================================================================
   TEILNAHME
   ===================================================================== */
function renderFill(){
  const f=state.form;if(!f)return;
  $('previewBar').hidden=!state.preview;
  applyBranding(f);mlSwitchRender(); // seit 2.146.0: Sprachumschalter bei mehrsprachigen Umfragen
  $('fTitle').textContent=f.title;rtShow($('fDesc'),f.desc||'',f.descFmt);$('fDesc').hidden=!f.desc; // seit 2.122.0: formatiert
  hdrFill(f); // seit 2.111.0
  const deps=depIndex(f.questions),pg=secPages(f.questions);
  const h0=history.state,fdTgt=!state.preview&&h0&&h0.tsuFillId===state.id&&Number.isInteger(h0.tsuFillPg)?h0.tsuFillPg:0; // seit 2.128.2: Seite dieses Verlaufseintrags (Neuladen, Rückkehr, Sprachwechsel)
  state.fp={pages:pg,cur:0,seen:new Set()}; // seit 2.120.0: Seiten und Fortschritt
  $('fQuestions').innerHTML=pg.map((p,k)=>'<div class="f-page" data-pg="'+k+'"'+(k?' hidden':'')+'>'+fpHead(p,k,pg.length)+
    f.questions.slice(p.a,p.e).map((q,j)=>q.showIf?'':renderQFill(q,p.a+j,deps)).join('')+'</div>').join(''); // Nachfragen stehen bei ihrer Option (seit 2.90.0)
  syncDeps();
  $('fillErr').hidden=true;
  $('btnSubmit').textContent=t('submit');
  wireStars();
  fpNav();fpRender();
  if(!state.preview){fpHist('replace');fdRestore(fdTgt);} // seit 2.128.2: Zwischenstand (Antworten und Seite) wiederherstellen
}

/* ===================== Abschnitte, Seiten und Fortschrittsbalken (seit 2.120.0) =====================
   Seiten entstehen aus «sec» (siehe secPages). Alle Seiten stehen im DOM, nur die aktuelle ist sichtbar; Antworten bleiben beim Blättern erhalten.
   «Weiter» prüft nur die Fragen der aktuellen Seite, «Absenden» alle (bei Fehlern springt die Ansicht auf die Seite mit der ersten markierten Frage).
   Verlauf: Jede Seite ist ein Eintrag (gleiche Adresse inkl. Fragment, nur history.state), damit die Zurück-Taste des Browsers/Handys eine Seite
   zurückgeht statt die Umfrage samt Antworten zu verlassen. In der Vorschau keine Verlaufseinträge.
   Fortschritt = erledigte / sichtbare Fragen (Nachfragen nur, wenn sichtbar): beantwortete Fragen überall, alle Fragen früherer Seiten
   (bei «Weiter» geprüft) und freiwillige Fragen der aktuellen Seite, an denen man vorbeigescrollt ist. Pflichtfragen zählen erst mit Antwort.
   BROWSER-KOMPATIBILITAET: Balken nur per transform animiert (Chromium, Firefox, Safari); «Bewegung reduzieren» = ohne Animation. */
function fpHead(p,k,n){
  const s=p.sec,ti=s&&s.title?s.title:'',de=s&&s.desc?s.desc:'',step=n>1?t('fpPage',{n:k+1,m:n}):'';
  if(!ti&&!de&&!step)return '';
  // «Seite x von y» steht sichtbar im Fortschrittsbalken; hier nur für Screenreader (Fokusziel ohne Abschnittstitel)
  return '<div class="f-sec">'+(step&&!ti?'<p class="f-step sr-only" tabindex="-1">'+esc(step)+'</p>':'')+
    (ti?'<h3 class="f-sec-t" tabindex="-1">'+(step?'<span class="sr-only">'+esc(step)+': </span>':'')+esc(ti)+'</h3>':'')+
    (de?'<p class="f-sec-d">'+(window.TSU_RT?TSU_RT.html(de,s.fmt):esc(de))+'</p>':'')+'</div>'; // seit 2.122.0: formatiert (maskiert, feste Klassen)
}
function fpNav(){
  const s=state.fp,last=!s||s.cur>=s.pages.length-1,pv=$('btnPrev'),nx=$('btnNext');
  if(pv)pv.hidden=!s||s.cur===0;if(nx)nx.hidden=last;$('btnSubmit').hidden=!last&&!!nx;
}
const fpReduced=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const fpTopOff=()=>{const h=document.querySelector('header');return h?h.getBoundingClientRect().height:0;};
function fpHist(m){
  try{const st=Object.assign({},history.state||{},{tsuFillId:state.id,tsuFillPg:state.fp?state.fp.cur:0});
    if(m==='push')history.pushState(st,'',location.href);else history.replaceState(st,'',location.href);}catch(e){/* Verlauf ist nur Komfort */}
}
function fpGo(k,how){
  const s=state.fp;if(!s)return;k=Math.max(0,Math.min(s.pages.length-1,k|0));
  const fwd=k>s.cur,box=$('fQuestions');
  if(k!==s.cur){
    s.cur=k;
    box.querySelectorAll('.f-page').forEach(el=>{const on=+el.dataset.pg===k;el.hidden=!on;el.classList.remove('f-in','f-in-back');if(on&&!fpReduced()){void el.offsetWidth;el.classList.add(fwd?'f-in':'f-in-back');}});
  }
  $('fDesc').hidden=!state.form.desc||k>0; // Beschreibung der Umfrage nur auf der ersten Seite
  $('fillErr').hidden=true;
  fpNav();fpRender();
  if(!state.preview&&(how==='push'||how==='replace'))fpHist(how);
  const pg=box.querySelector('.f-page[data-pg="'+k+'"]');if(!pg)return;
  const top=k===0?0:Math.max(0,pg.getBoundingClientRect().top+window.scrollY-fpTopOff()-12);
  try{window.scrollTo({top,behavior:fpReduced()?'auto':'smooth'});}catch(e){window.scrollTo(0,top);}
  const fo=pg.querySelector('.f-sec-t,.f-step[tabindex]');if(fo)try{fo.focus({preventScroll:true});}catch(e){} // Fokus auf den Abschnittskopf (kein Eingabefeld: keine Handy-Tastatur)
}
function fpInvalid(){
  $('fillErr').textContent=t('errForm');$('fillErr').hidden=false;
  const s=state.fp,inv=$('fQuestions').querySelector('.q-fill.invalid,.q-sub.invalid');if(!inv)return;
  const pe=inv.closest('.f-page'),pk=pe?+pe.dataset.pg:0;
  if(s&&pk!==s.cur)fpGo(pk,'replace');
  $('fillErr').hidden=false; // fpGo blendet den Hinweis aus
  inv.scrollIntoView({behavior:fpReduced()?'auto':'smooth',block:'center'});
  const x=inv.querySelector('input,select,textarea');if(x)try{x.focus({preventScroll:true});}catch(e){}
}
function fpNext(){
  const s=state.fp;if(!s)return;const p=s.pages[s.cur];
  if(!collectAnswers(i=>i>=p.a&&i<p.e))return fpInvalid(); // nur die Fragen dieser Seite prüfen
  fpGo(s.cur+1,'push');
}
function fpPrev(){
  const s=state.fp;if(!s||!s.cur)return;const h=history.state;
  if(!state.preview&&h&&h.tsuFillId===state.id&&h.tsuFillPg===s.cur){history.back();return;} // gleicher Weg wie die Zurück-Taste (popstate → fpPop)
  fpGo(s.cur-1,'replace');
}
function fpPop(st){
  if(state.view!=='fill'||state.preview||!state.fp||!st||st.tsuFillId!==state.id||!Number.isInteger(st.tsuFillPg))return false;
  fpGoChecked(st.tsuFillPg,'');return true; // seit 2.128.2: Browser-Vor prüft wie «Weiter» (auch alte Verlaufseinträge nach Neuladen)
}
/* seit 2.128.2: Vorwärts (Browser-Vor, Wiederherstellen) nur über Seiten, deren Fragen gültig sind – wie «Weiter». Scheitert eine Seite,
   bleibt die Ansicht dort, die markierte Frage wird gezeigt und der aktuelle Verlaufseintrag auf diese Seite umgeschrieben (Verlauf = Anzeige).
   Rückwärts wird nie geprüft. */
function fpGoChecked(k,how){
  const s=state.fp;if(!s)return;k=Math.max(0,Math.min(s.pages.length-1,k|0));
  for(let j=s.cur;j<k;j++){const p=s.pages[j];if(!collectAnswers(i=>i>=p.a&&i<p.e)){fpGo(j,'replace');fpInvalid();return;}}
  fpGo(k,how);
}
/* ===================== Zwischenstand beim Ausfüllen (seit 2.128.2) =====================
   Problem bis 2.128.1: Wurde die Umfrage-Seite neu geladen (Umfrage verlassen und mit Browser-Zurück/-Vor zurückkehren, F5, vom Handy
   verworfener Tab, Sprachwechsel), waren alle Antworten weg, während die Verlaufseinträge der Abschnitte bestehen blieben (leere Abschnitte,
   Weiterblättern ohne Prüfung). Chrome nutzt den Back-Forward-Cache hier nicht (API antwortet bewusst mit Cache-Control: no-store).
   Lösung: Die Eingaben werden laufend im Speicher gehalten und verschlüsselt im sessionStorage DIESES Tabs abgelegt – AES-256-GCM mit dem
   Umfrageschlüssel aus dem URL-Fragment (eigene AAD), der Schlüssel selbst wird nie gespeichert. Nach erfolgreichem Absenden, bei
   geschlossener Umfrage und nach 48 Stunden wird der Zwischenstand gelöscht; mit dem Tab verschwindet er ohnehin.
   Nur Teilnehmer-Ansicht (keine Vorschau). Server, API und Datenformat der Antworten bleiben unverändert.
   BACKWARD COMPATIBILITY: Fehlt der Zwischenstand oder ist er unlesbar/zu alt, verhält sich die Seite wie bisher (leeres Formular, Seite 1).
   BROWSER-KOMPATIBILITAET: nur sessionStorage + Web Crypto (Chromium, Firefox, Safari); ohne sessionStorage (z. B. gesperrt) bleibt
   die Sicherung im Speicher und deckt den Sprachwechsel weiterhin ab. */
const FD_PREFIX='tsuFill:',FD_TTL=48*3600e3,FD_MAX=400000,fdAad=id=>enc.encode('tsu1-filldraft:'+id);
const FD={id:'',vals:null,timer:0,seq:0,busy:false};
function fdCollect(){
  const form=$('fillForm'),v={};if(!form)return v;
  form.querySelectorAll('input[name^="q_"],textarea[name^="q_"],select[name^="q_"]').forEach(x=>{
    if(x.type==='radio'||x.type==='checkbox'){if(x.checked)(v[x.name]=v[x.name]||[]).push(x.value);}
    else if(x.value!=='')v[x.name]=x.value;
  });
  return v;
}
function fdApply(v){
  const form=$('fillForm');if(!form||!v||typeof v!=='object')return 0;let n=0;
  FD.busy=true; // während des Einsetzens keine Teil-Sicherung (die ausgelösten change-Ereignisse aktualisieren Sterne/Nachfragen/Balken)
  try{form.querySelectorAll('input[name^="q_"],textarea[name^="q_"],select[name^="q_"]').forEach(x=>{
    if(!Object.prototype.hasOwnProperty.call(v,x.name))return;const w=v[x.name];
    if(x.type==='radio'||x.type==='checkbox'){const on=Array.isArray(w)&&w.includes(x.value);if(x.checked!==on){x.checked=on;n++;if(on)x.dispatchEvent(new Event('change',{bubbles:true}));}}
    else if(typeof w==='string'){x.value=w;n++;}
  });}finally{FD.busy=false;}
  syncDeps();
  return n;
}
function fdKey(){return FD_PREFIX+state.id;}
async function fdPersist(){
  const id=state.id,K=state.fillK,v=FD.vals,my=++FD.seq;if(!id||!K||!v)return;
  try{
    if(!Object.keys(v).length){sessionStorage.removeItem(FD_PREFIX+id);return;}
    const blob=await aesEncrypt(await importAes(K),{v:1,t:Date.now(),vals:v},fdAad(id));
    if(my!==FD.seq||FD.id!==id)return; // neuere Sicherung unterwegs oder Umfrage gewechselt
    if(blob.length<=FD_MAX)sessionStorage.setItem(FD_PREFIX+id,blob);
  }catch(e){/* Speicher voll/gesperrt: Sicherung bleibt nur im Speicher */}
}
function fdSave(){
  if(FD.busy||state.view!=='fill'||state.preview||!state.id||!state.fillK)return;
  FD.id=state.id;FD.vals=fdCollect(); // sofort im Speicher (Sprachwechsel), verschlüsselt kurz danach
  clearTimeout(FD.timer);FD.timer=setTimeout(fdPersist,150);
}
function fdFlush(){if(FD.timer){clearTimeout(FD.timer);FD.timer=0;fdPersist();}}
function fdClear(){clearTimeout(FD.timer);FD.timer=0;FD.seq++;const id=state.id;if(FD.id===id)FD.vals=null;try{if(id)sessionStorage.removeItem(FD_PREFIX+id);}catch(e){}}
async function fdRead(){
  if(FD.id===state.id&&FD.vals)return FD.vals; // gleiche Seite (z. B. Sprachwechsel): Stand im Speicher
  let blob=null;try{blob=sessionStorage.getItem(fdKey());}catch(e){}
  if(!blob||!state.fillK)return null;
  try{
    const d=await aesDecrypt(await importAes(state.fillK),blob,fdAad(state.id));
    if(!d||d.v!==1||typeof d.t!=='number'||Date.now()-d.t>FD_TTL||!d.vals||typeof d.vals!=='object'||Array.isArray(d.vals))throw 0;
    return d.vals;
  }catch(e){try{sessionStorage.removeItem(fdKey());}catch(x){}return null;} // unlesbar, fremd oder zu alt: verwerfen
}
async function fdRestore(tgt){
  const id=state.id,fp=state.fp;
  const v=await fdRead();
  if(state.view!=='fill'||state.preview||state.id!==id||state.fp!==fp)return; // inzwischen neu gerendert oder Ansicht gewechselt
  if(!v){fpRender();return;} // kein Zwischenstand: Seite 1 wie bisher (renderFill hat den Eintrag bereits auf Seite 1 gesetzt; Browser-Vor prüft)
  FD.id=id;FD.vals=v;fdApply(v);
  if(tgt>0)fpGoChecked(tgt,'replace');else fpRender(); // Seite des Verlaufseintrags, aber nie an einer ungültigen Seite vorbei
}
$('fillForm').addEventListener('input',fdSave);$('fillForm').addEventListener('change',fdSave);
window.addEventListener('pagehide',fdFlush);
function fpCalc(){
  const s=state.fp,f=state.form,form=$('fillForm'),a={};let tot=0,done=0,k=0;
  f.questions.forEach((q,i)=>{
    while(k<s.pages.length-1&&i>=s.pages[k].e)k++;
    if(!depVisible(q,a))return;
    const v=fillVal(form,q,i),empty=Array.isArray(v)?!v.length:v==='';
    if(!empty)a[q.id]=v;
    tot++;
    if(!empty||k<s.cur||(k===s.cur&&!q.required&&s.seen.has(i)))done++;
  });
  return tot?done/tot:0;
}
function fpRender(){
  const s=state.fp,bar=$('fProg');if(!bar)return;
  if(!s||state.view!=='fill'){bar.hidden=true;return;}
  bar.hidden=false;
  const p=Math.round(fpCalc()*100),n=s.pages.length,step=n>1?t('fpPage',{n:s.cur+1,m:n}):'';
  const st=$('fProgStep');st.textContent=step;st.hidden=!step;
  $('fProgFill').style.transform='translateX('+(p-100)+'%)';
  $('fProgPct').textContent=t('fpPct',{n:p});
  const tr=$('fProgBar');tr.setAttribute('aria-valuenow',String(p));tr.setAttribute('aria-valuetext',(step?step+', ':'')+t('fpText',{p}));
  bar.classList.toggle('is-done',p>=100);
}
let fpRaf=0;
function fpTick(){
  if(fpRaf||state.view!=='fill'||!state.fp)return;
  fpRaf=requestAnimationFrame(()=>{fpRaf=0;if(state.view!=='fill'||!state.fp)return;fpSeen();fpRender();});
}
function fpSeen(){ // freiwillige Fragen, an denen man vorbeigescrollt ist (Unterkante oberhalb der Kopfzeile)
  const s=state.fp,pg=$('fQuestions').querySelector('.f-page:not([hidden])');if(!pg)return;
  const top=fpTopOff()+8;
  pg.querySelectorAll('[data-qi]').forEach(el=>{if(el.offsetParent===null)return;if(el.getBoundingClientRect().bottom<top)s.seen.add(+el.dataset.qi);});
}
window.addEventListener('scroll',fpTick,{passive:true});
$('fillForm').addEventListener('input',fpTick);$('fillForm').addEventListener('change',fpTick);
if($('btnNext'))$('btnNext').addEventListener('click',fpNext);
if($('btnPrev'))$('btnPrev').addEventListener('click',fpPrev);
function reqMark(q){return q.required?'<span class="req" aria-hidden="true">*</span>':'';}
/* Nachfragen (seit 2.90.0): Index «Fragen-ID|Options-ID» → Positionen der Nachfragen; Blöcke werden direkt unter der Option ausgegeben und
   von syncDeps() je nach Auswahl ein-/ausgeblendet. */
function depIndex(qs){const m=Object.create(null);qs.forEach((q,i)=>{if(q.showIf){const k=q.showIf.q+'|'+q.showIf.o;(m[k]=m[k]||[]).push(i);}});return m;}
function depBlock(q,i,o,deps){
  const l=deps&&deps[q.id+'|'+o.id];if(!l)return '';
  return '<div class="q-dep" data-dp="'+i+'" data-do="'+esc(o.id)+'" hidden>'+l.map(k=>renderQFill(state.form.questions[k],k,null,true)).join('')+'</div>';
}
function syncDeps(){
  const form=$('fillForm');if(!form)return;
  form.querySelectorAll('.q-dep').forEach(box=>{
    const nm='q_'+box.dataset.dp,oid=box.dataset.do;let on=false;
    form.querySelectorAll('input[name="'+nm+'"]').forEach(x=>{if(x.checked&&x.value===oid)on=true;});
    form.querySelectorAll('select[name="'+nm+'"]').forEach(x=>{if(x.value===oid)on=true;});
    box.hidden=!on;
    if(!on)box.querySelectorAll('.q-sub.invalid').forEach(x=>{x.classList.remove('invalid');const e=x.querySelector(':scope > .q-err');if(e)e.hidden=true;});
  });
}
$('fillForm').addEventListener('change',syncDeps);
function renderQFill(q,i,deps,sub){
  const name='q_'+i,hid='h_'+i,help=q.help?'<p class="q-help" id="'+hid+'">'+esc(q.help)+'</p>':'';
  const aria=(q.help?' aria-describedby="'+hid+'"':'')+(q.required?' aria-required="true"':'');
  const cls=sub?'q-sub':'q-fill';
  const wrapFs=inner=>'<div class="'+cls+'" data-qi="'+i+'"><fieldset'+aria+'><legend class="q-title">'+esc(q.title)+reqMark(q)+'</legend>'+help+inner+'</fieldset><p class="q-err" hidden></p></div>';
  const wrapLb=(inner,id)=>'<div class="'+cls+'" data-qi="'+i+'"><label class="q-title" for="'+id+'" style="display:block">'+esc(q.title)+reqMark(q)+'</label>'+help+inner+'<p class="q-err" hidden></p></div>';
  switch(q.type){
    case 'single':case 'multi':{
      const ty=q.type==='single'?'radio':'checkbox';
      return wrapFs(q.options.map(o=>'<label class="choice"><input type="'+ty+'" name="'+name+'" value="'+esc(o.id)+'"><span>'+esc(o.label)+'</span></label>'+depBlock(q,i,o,deps)).join(''));
    }
    case 'dropdown':
      return wrapLb('<select id="'+name+'" name="'+name+'"'+aria+'><option value="">'+esc(t('choose'))+'</option>'+q.options.map(o=>'<option value="'+esc(o.id)+'">'+esc(o.label)+'</option>').join('')+'</select>'+q.options.map(o=>depBlock(q,i,o,deps)).join(''),name);
    case 'image':{
      const ty=q.multi?'checkbox':'radio';
      return wrapFs('<div class="img-grid">'+q.options.map((o,j)=>'<label class="img-choice"><input type="'+ty+'" name="'+name+'" value="'+esc(o.id)+'" aria-label="'+esc(o.label||('#'+(j+1)))+'"><img src="'+safeImg(o.img)+'" alt="'+esc(o.label)+'">'+(o.label?'<span>'+esc(o.label)+'</span>':'')+'</label>').join('')+'</div>');
    }
    case 'short':
      if(isEmailQ(q))return wrapLb('<input type="email" id="'+name+'" name="'+name+'" maxlength="254" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false"'+aria+'>',name); // seit 2.110.0
      return wrapLb('<input type="text" id="'+name+'" name="'+name+'" maxlength="300"'+aria+'>',name);
    case 'long':return wrapLb('<textarea id="'+name+'" name="'+name+'" maxlength="5000" rows="4"'+aria+'></textarea>',name);
    case 'scale':{
      let s='';for(let v=q.min;v<=q.max;v++)s+='<label><input type="radio" name="'+name+'" value="'+v+'"><span>'+v+'</span></label>';
      return wrapFs('<div class="scale">'+s+'</div>'+((q.minLabel||q.maxLabel)?'<div class="scale-labels"><span>'+esc(q.minLabel)+'</span><span>'+esc(q.maxLabel)+'</span></div>':''));
    }
    case 'rating':{
      let s='';for(let v=1;v<=q.max;v++)s+='<label title="'+esc(t('starsOf',{n:v,m:q.max}))+'"><input type="radio" name="'+name+'" value="'+v+'" aria-label="'+esc(t('starsOf',{n:v,m:q.max}))+'"><span aria-hidden="true">★</span></label>';
      return wrapFs('<div class="stars" data-stars="'+i+'">'+s+'</div>');
    }
    case 'date':return wrapLb('<input type="date" id="'+name+'" name="'+name+'" style="max-width:260px"'+aria+'>',name);
    case 'number':return wrapLb('<div class="num-wrap"><input type="text" inputmode="'+(q.decimals?'decimal':'numeric')+'" id="'+name+'" name="'+name+'" maxlength="30"'+aria+'>'+(q.unit?'<span>'+esc(q.unit)+'</span>':'')+'</div>',name);
  }
  return '';
}
function safeImg(src){return typeof src==='string'&&/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(src)?src:'';}
function wireStars(){
  document.querySelectorAll('[data-stars]').forEach(box=>{
    const paint=v=>box.querySelectorAll('span').forEach((s,k)=>s.classList.toggle('on',k<v));
    const cur=()=>{const c=box.querySelector('input:checked');return c?+c.value:0;};
    box.addEventListener('change',()=>paint(cur()));
    box.querySelectorAll('label').forEach((l,k)=>{l.addEventListener('mouseenter',()=>paint(k+1));});
    box.addEventListener('mouseleave',()=>paint(cur()));
  });
}
function parseNum(v,q){
  v=String(v).trim().replace(/[’'\s]/g,'').replace(',','.');
  if(v==='')return {empty:true};
  if(!/^[-+]?\d+(\.\d+)?$/.test(v))return {err:'errNumber'};
  const n=Number(v);
  if(!q.decimals&&!Number.isInteger(n))return {err:'errInt'};
  if(q.nmin!==null&&q.nmin!==undefined&&n<q.nmin)return {err:'errMin',n:q.nmin};
  if(q.nmax!==null&&q.nmax!==undefined&&n>q.nmax)return {err:'errMax',n:q.nmax};
  return {val:v};
}
/* seit 2.120.0: Rohwert einer Frage aus dem Formular (gleiche Logik wie bisher in collectAnswers, auch für den Fortschritt) */
function fillVal(form,q,i){
  const name='q_'+i;
  if(q.type==='multi'||(q.type==='image'&&q.multi))return [...form.querySelectorAll('input[name="'+name+'"]:checked')].map(x=>x.value);
  if(['single','scale','rating','image'].includes(q.type)){const c=form.querySelector('input[name="'+name+'"]:checked');return c?c.value:'';}
  return (form.elements[name]?form.elements[name].value:'').trim();
}
function collectAnswers(only){ // seit 2.120.0: only(i) = nur diese Fragen prüfen (eine Seite); ohne Angabe alle wie bisher
  const f=state.form,form=$('fillForm'),a={};let ok=true;
  f.questions.forEach((q,i)=>{
    if(only&&!only(i))return; // Nachfragen stehen auf der Seite ihrer Auslöserfrage – depVisible bleibt korrekt
    const box=form.querySelector('[data-qi="'+i+'"]'),errEl=box.querySelector(':scope > .q-err');let err='',errVars;
    // seit 2.90.0: nicht sichtbare Nachfragen werden weder geprüft noch gespeichert (auch nicht als Pflichtfrage)
    if(!depVisible(q,a)){box.classList.remove('invalid');errEl.hidden=true;return;}
    let val=fillVal(form,q,i);
    const empty=Array.isArray(val)?!val.length:val==='';
    if(!empty){
      if(q.type==='number'){const r=parseNum(val,q);if(r.err){err=r.err;errVars={n:r.n};}else val=r.val;}
      if(q.type==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(val))err='errDate';
      if(isEmailQ(q)&&!validAnsEmail(val))err='errMailFmt'; // seit 2.110.0; seit 2.147.0 strenger: name@domain.endung (Endung nur Buchstaben)
      if(q.type==='scale'||q.type==='rating')val=+val;
    }
    if(empty&&q.required)err='errRequired';
    box.classList.toggle('invalid',!!err);errEl.hidden=!err;errEl.textContent=err?t(err,errVars):'';
    if(err)ok=false;else if(!empty)a[q.id]=val;
  });
  return ok?a:null;
}
$('fillForm').addEventListener('submit',async e=>{
  e.preventDefault();
  if(state.fp&&state.fp.cur<state.fp.pages.length-1){fpNext();return;} // seit 2.120.0: Enter auf einer früheren Seite = «Weiter»
  const a=collectAnswers();
  if(!a){fpInvalid();return;} // seit 2.120.0: springt bei Bedarf auf die Seite der ersten markierten Frage
  $('fillErr').hidden=true;
  if(state.preview){
    if(state.form.scoring){showMessage('check',t('scPrevH'),t('scPrevP'),[{label:t('scBack'),fn:()=>{show('viewFill');}}]);scShowResult(a);}
    else toast(t('previewBanner'));
    return;
  }
  const btn=$('btnSubmit');btn.disabled=true;btn.textContent=t('sending');
  try{
    const pl={v:1,a};if(state.formAll&&state.formAll.langs&&state.flang)pl.l=state.flang; // seit 2.146.0 (additiv): gewählte Sprache
    const blob=await sealResponse(state.form.pub,pl,respAad(state.id));
    const body={id:state.id,blob};
    // Seit 2.16.0: anonyme Auswertungs-Kopie (nur auswertbare Antworten, keine Freitexte/Namen), mit dem Formularschlüssel verschlüsselt
    if(state.form.showResults===true&&state.fillK){const pa={};state.form.questions.forEach(q=>{if(chartable(q)&&a[q.id]!==undefined)pa[q.id]=a[q.id];});body.pub=await aesEncrypt(await importAes(state.fillK),{v:1,a:pa},pubAad(state.id));}
    await api('respond',{body});
    fdClear(); // seit 2.128.2: Zwischenstand nach erfolgreichem Absenden löschen
    showMessage('check',t('thanksH'),state.form.thanks||t('thanksDefault'),[{label:t('another'),fn:()=>{show('viewFill');renderFill();}}]);
    scShowResult(a); // seit 2.62.0: persönliche Auswertung (nur im Browser berechnet)
    if(body.pub)showPublicResults();
  }catch(err){
    if(err.code==='closed'){state.closed=true;fdClear();showMessage('lock',t('closedH'),t('closedP'));}
    else toast(errMsg(err));
  }finally{btn.disabled=false;btn.textContent=t('submit');}
});
function showMessage(icon,title,text,actions=[]){
  const ex=$('msgExtra');if(ex){ex.hidden=true;ex.innerHTML='';}
  $('msgIcon').innerHTML='<span class="tsi tsi-'+icon+'" aria-hidden="true"></span>';$('msgTitle').textContent=title;$('msgText').textContent=text||'';
  const box=$('msgActions');box.innerHTML='';
  actions.forEach(a=>{const b=document.createElement('button');b.className='btn btn-ghost';b.textContent=a.label;b.onclick=a.fn;box.appendChild(b);});
  show('viewMessage');
}

/* =====================================================================
   AUSWERTUNG
   ===================================================================== */
function answerText(q,v){
  if(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length))return '';
  const lab=id=>{const o=(q.options||[]).find(o=>o.id===id);return o?(o.label||('#'+((q.options.indexOf(o))+1))):t('optRemoved');}; // seit 2.131.0: Option nach dem Bearbeiten entfernt (früher «?»)
  if(Array.isArray(v))return v.map(lab).join('; ');
  if(CHOICE.includes(q.type)||q.type==='image')return lab(v);
  if(q.type==='date'){const m=String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'.'+m[2]+'.'+m[1]:String(v);}
  if(q.type==='number')return String(v)+(q.unit?' '+q.unit:'');
  return String(v);
}
const fmtDay=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'.'+m[2]+'.'+m[1]:'';};
const fmtNum=n=>Number.isFinite(n)?(Math.round(n*100)/100).toLocaleString(NUM_LOCALE[lang]||'de-CH'):'–';

function renderAdmin(){
  logoSzRender();
  const f=state.form;if(!f)return;
  const mll=mlLinks(state.id,b64u.enc(state.K),f.langs); // seit 2.146.0: mehrsprachig = Link mit Sprachwahl und je Sprache ein Link
  $('aTitle').textContent=f.title;$('partLink').value=mll.length?mll[0].url:formUrl(state.id)+'#'+b64u.enc(state.K);
  {const b=$('partLinksMl');if(b){b.innerHTML=mlLinksHtml(mll,'pmml');b.hidden=!mll.length;}}rtShow($('aDesc'),f.desc||'',f.descFmt);$('aDesc').hidden=!f.desc;
  $('aShowRes').textContent=t('showResAdmin');$('aShowRes').hidden=f.showResults!==true;
  $('aStatus').textContent=state.closed?t('statusClosed'):t('statusOpen');$('aStatus').classList.toggle('closed',state.closed);
  const d=new Date(state.expiresAt*1000);$('aExpires').textContent=t('expires',{date:String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()});
  $('aCount').textContent=state.responses.length;$('aCountLbl').textContent=t('responsesLbl');
  $('btnCloseTxt').textContent=state.closed?t('reopen'):t('closeForm');$('btnCloseIc').className='tsi '+(state.closed?'tsi-unlock':'tsi-lock'); // seit 2.131.1: mit Symbol
  $('btnSaveAcc').hidden=!!state.demo||!!(state.acc&&state.acc.forms.some(e=>e.id===state.id)); // seit 2.116.0: im Beispiel nicht anbieten
  orgAdminBox();
  dupRender();editRender(); // seit 2.121.0; seit 2.131.0 Bearbeiten
  {const w=$('badRespWarn'),nb=(state.badIds||[]).length;if(w){w.hidden=!nb;if(nb)$('badRespTxt').textContent=t('badRespInfo',{n:nb});}} // seit 2.100.0
  // seit 2.110.0: Reiter «Verteiler-Abgleich» nur bei Umfragen mit Frage vom Typ «E-Mail» (und geladenem maillist.js)
  const mlOn=mlAvail();if(!mlOn&&state.tab==='mail')state.tab='sum';
  {const tm=$('tabMail');if(tm){tm.hidden=!mlOn;tm.setAttribute('aria-selected',String(state.tab==='mail'));}}
  $('tabSum').setAttribute('aria-selected',String(state.tab==='sum'));$('tabResp').setAttribute('aria-selected',String(state.tab==='resp'));
  $('aSummary').hidden=state.tab!=='sum';$('aResponses').hidden=state.tab!=='resp';
  {const am=$('aMail');if(am){am.hidden=state.tab!=='mail';if(state.tab==='mail')TSU_MAILLIST.render(ML_HOST,am);}} // auch ohne Antworten sinnvoll: dann ist noch niemand erfasst
  const R=state.responses;
  if(!R.length){$('aSummary').innerHTML=$('aResponses').innerHTML='<p class="hint" style="margin:22px 0">'+esc(t('noResponses'))+'</p>';return;}
  $('aSummary').innerHTML=f.questions.map((q,i)=>renderSummary(q,i,R)).join('');startCharts($('aSummary'));
  $('aResponses').innerHTML=R.map((r,k)=>'<div class="resp"><div class="resp-head"><strong>'+esc(t('responseN',{n:k+1}))+' <span class="hint" style="font-weight:400">· '+esc(t('received',{date:fmtDay(r.d)}))+(f.langs?' · '+esc(mlRespLang(f,r)):'')+'</span></strong>'+
    '<button class="btn btn-sm btn-danger" data-delresp="'+esc(r.rid)+'">'+esc(t('del'))+'</button></div><dl>'+
    f.questions.filter(q=>depVisible(q,r.a)).map(q=>'<dt>'+esc(qHead(f.questions,q))+'</dt><dd>'+(esc(answerText(q,r.a[q.id]))||'–')+'</dd>').join('')+'</dl></div>').join('');
}
/* ===================== Als neue Umfrage kopieren (seit 2.121.0, Premium: Pro, Team oder Organisation) =====================
   In der Auswertung (Admin-Link) öffnet «Als neue Umfrage kopieren» den Editor mit denselben Inhalten wie die bestehende Umfrage – wie eine Vorlage,
   aber vollständig: Titel, Beschreibung, Dankestext, Fragen mit Abschnitten, Nachfragen und Bereichen, Bildfragen, Header-Bild, persönliche Auswertung,
   Logo/Farbe und «Auswertung für Teilnehmende». Alles bleibt bearbeitbar; erst «Umfrage erstellen» legt eine NEUE Umfrage an (neuer Schlüssel, neue
   Links, frische Fragen-/Options-IDs). Nicht übernommen: Antworten, Admin-Link/Schlüssel, Status (geschlossen) und Löschfrist (Standard im Editor).
   SICHERHEIT/DATENSCHUTZ: Die Kopie entsteht nur im Browser aus der bereits entschlüsselten Umfrage, ohne Serveraufruf und ohne Zwischenspeicher.
   BACKWARD COMPATIBILITY: kein neues Datenformat, keine API-Änderung; ältere Umfragen werden über validForm() normalisiert übernommen.
   Die Premium-Prüfung ist (wie bei Vorlagen) eine Komfortprüfung im Browser. */
function dupRender(){
  const b=$('btnDupForm');if(!b)return;
  b.hidden=!!state.demo||!state.form; // nicht im Beispiel der Einführung
  const bd=b.querySelector('.pro-badge');if(bd)bd.hidden=proUnlocked();
  const n=$('dupNote');if(n&&proUnlocked())n.hidden=true;
}
/* Persönliche Auswertung: gespeichertes Format (cleanScoring) zurück ins Editor-Format (Entwurf + Werte an Fragen/Optionen, wie scQSet sie setzt) */
function scDraftFromForm(sc,qs){
  if(!sc)return scBlank();
  qs.forEach(q=>{
    const c=sc.q&&sc.q[q.id];
    if(!c){if(sc.mode==='points'&&SC_SCORABLE.includes(q.type)&&!scChoice(q))q.pm=0;return;} // Frage zählte bisher nicht: in der Kopie mit 0 Punkten (sonst Standard 10)
    q.w=c.w;q.pm=c.pm;if(c.rev)q.rev=true;if(c.cat)q.cat=c.cat;if(c.tg!==null&&c.tg!==undefined)q.tg=c.tg;if(c.tol)q.tol=c.tol;
    (q.options||[]).forEach(o=>{if(c.p&&c.p[o.id]!==undefined)o.p=c.p[o.id];if(Array.isArray(c.ok)&&c.ok.includes(o.id))o.ok=true;if(c.c&&c.c[o.id])o.c=c.c[o.id];});
  });
  const ct=(o,x)=>{if(x&&x.tr)o.tr=JSON.parse(JSON.stringify(x.tr));return o;}; // seit 2.146.0: Übersetzungen
  return ct({on:true,mode:sc.mode,title:sc.title||'',breakdown:!!sc.breakdown,reveal:!!sc.reveal,
    bands:(sc.bands||[]).map(b=>ct({min:String(b.min),title:b.title||'',text:b.text||''},b)),cats:(sc.cats||[]).map(c=>ct({id:c.id,label:c.label||'',text:c.text||''},c))},sc);
}
/* Umfrage (normalisiert) → Editor-Entwurf. Editor-Felder brauchen Texte statt null (Zahl: Min/Max), fehlende Beschriftungen werden leer. */
function dupDraft(f){
  const str=v=>typeof v==='string'?v:'';
  const qs=JSON.parse(JSON.stringify(f.questions)).map(q=>{
    q.title=str(q.title);q.help=str(q.help);q.required=!!q.required;
    if(q.type==='scale'){q.minLabel=str(q.minLabel);q.maxLabel=str(q.maxLabel);}
    if(q.type==='number'){const n=v=>v===null||v===undefined?'':String(v);q.nmin=n(q.nmin);q.nmax=n(q.nmax);q.unit=str(q.unit);q.decimals=!!q.decimals;}
    if(Array.isArray(q.options))q.options=q.options.map(o=>Object.assign({},o,{label:str(o.label)}));
    if(q.type==='image')q.multi=!!q.multi;
    return q;
  });
  const sc=scDraftFromForm(f.scoring,qs);
  const r={title:str(f.title),desc:str(f.desc),thanks:str(f.thanks),questions:qs,sc,descFmt:f.descFmt||null}; // seit 2.122.0: mit Formatierung
  if(Array.isArray(f.langs)&&f.langs.length>1){r.langs=f.langs.map(l=>({c:l.c,n:l.n}));if(f.tr)r.tr=JSON.parse(JSON.stringify(f.tr));} // seit 2.146.0
  return r;
}
function dupForm(){
  if(!state.form||state.demo)return;
  if(!proUnlocked()){const n=$('dupNote');if(n)n.hidden=false;return toast(t('dupNeedPro'));}
  try{
    const f=state.form,d=dupDraft(f);
    go(PATH_CREATE); // Editor wie «Neue Umfrage» (eigener Verlaufseintrag: Zurück führt zur Auswertung)
    if(state.view!=='builder')return;
    tplLoad({n:'copy',d},true); // gleiche Übernahme wie Vorlagen: frische IDs, Nachfragen/Abschnitte umgehängt und geprüft
    if(f.header&&window.TSU_HDR){const h=TSU_HDR.valid(f.header);if(h){state.draft.header=h;hdrRender();}}
    if($('bShowResults'))$('bShowResults').checked=f.showResults===true;
    const b=f.branding;
    if(b){PRO.color=b.color||'';PRO.colorSet=!!b.color;PRO.logo=b.logo||'';PRO.logoSize=b.size||0;PRO.fromAcc=false;if($('proColor')&&b.color)$('proColor').value=b.color;proRender();}
    const dh=$('dupHint');if(dh){dh.textContent=t('dupHint',{t:f.title});dh.hidden=false;}
    state.dirty=true;
  }catch(e){toast(t('dupFail'));}
}
if($('btnDupForm'))$('btnDupForm').addEventListener('click',dupForm);
/* ===================== Laufende Umfrage bearbeiten – gleicher Link (seit 2.131.0) =====================
   In der Auswertung (Admin-Link) öffnet «Umfrage bearbeiten» den Editor mit der bestehenden Umfrage – mit den BISHERIGEN Fragen- und Options-IDs
   (Antworten sind unter diesen IDs gespeichert). «Änderungen speichern» verschlüsselt den Formular-Block mit dem bisherigen Schlüssel neu und ersetzt ihn
   per «update» (Admin-Token). Teilnehmer- und Admin-Link, Eigentümer-Schlüssel (pub) und alle Antworten bleiben unverändert.
   Entscheide des Inhabers (25.11.2026): für alle mit Admin-Link (Premium-Teile bleiben Premium); neue Fragen sind bei bisherigen Antworten leer;
   Entfernen von Fragen/Optionen mit Antworten nach Rückfrage (Antworten bleiben verschlüsselt gespeichert, werden aber nicht mehr ausgewertet);
   der Fragetyp einer Frage mit Antworten lässt sich nur noch innerhalb verträglicher Typen wechseln (gleiches Antwortformat).
   BACKWARD COMPATIBILITY: kein neues Datenformat; unbekannte Felder des Rohblocks bleiben erhalten (nur die Editor-Felder werden ersetzt).
   Unveränderte Premium-Inhalte (Logo/Farbe, Auswertung, grosses Header-Bild) bleiben auch ohne aktive Lizenz erhalten; neue brauchen eine Lizenz. */
let SEDIT=null;
const SEDIT_KEYS=['v','title','desc','descFmt','thanks','questions','showResults','header','branding','scoring','langs','tr']; // seit 2.146.0: langs, tr
/* verträgliche Fragetypen (gleiches gespeichertes Antwortformat: Options-ID als Text, Text, Liste von IDs …) */
const EDIT_TYPE_GROUPS=[['single','dropdown'],['short','email','long']];
function editTypesFor(q){const u=uiType(q);if(!SEDIT||!SEDIT.ans.get(q.id))return null;const g=EDIT_TYPE_GROUPS.find(x=>x.includes(u));return g?g.slice():[u];}
function editRender(){const b=$('btnEditForm');if(b)b.hidden=!!state.demo||!state.form||!state.token;}
function editUsage(f,resp){
  const ans=new Map(),opt=new Map(),inc=(m,k)=>m.set(k,(m.get(k)||0)+1);
  resp.forEach(r=>f.questions.forEach(q=>{const v=r.a&&r.a[q.id];if(v===undefined||v===''||(Array.isArray(v)&&!v.length))return;inc(ans,q.id);(Array.isArray(v)?v:[v]).forEach(x=>{if(typeof x==='string')inc(opt,q.id+'\u0001'+x);});}));
  return {ans,opt};
}
function editSnapS(){try{return JSON.stringify([state.draft,$('bTitle').value,$('bDesc').value,$('bThanks').value,$('bShowResults').checked,PRO.color,PRO.colorSet,PRO.logo,PRO.logoSize,RT?RT.get($('bDesc')):null]);}catch(e){return '';}}
function editDirtyS(){return !!SEDIT&&editSnapS()!==SEDIT.snap;}
function editFormOpen(){
  if(!state.form||!state.token||!state.rawForm||state.demo||SEDIT)return;
  const f=state.form,d=dupDraft(f),u=editUsage(f,state.responses||[]);
  SEDIT={id:state.id,title:f.title,n:(state.responses||[]).length,ans:u.ans,opt:u.opt,brand:cleanBranding(f.branding),sc:!!f.scoring,hdr:f.header?JSON.stringify(f.header):'',
    qs:f.questions.map(q=>({id:q.id,title:q.title,opts:(q.options||[]).map(o=>({id:o.id,label:o.label}))}))};
  try{
    if(window.TSU_HDR)TSU_HDR.reset();
    // Wie «Als neue Umfrage kopieren», aber OHNE frische IDs (sonst wären die bisherigen Antworten nicht mehr zuzuordnen)
    depClean(d.questions);secClean(d.questions);
    state.draft={title:d.title,desc:d.desc,thanks:d.thanks,questions:d.questions,sc:scNormDraft(d.sc)};
    {const L=mlDraftLangs(d.langs);if(L){state.draft.langs=L;if(d.tr)state.draft.tr=d.tr;}} // seit 2.146.0
    if(f.header&&window.TSU_HDR){const h=TSU_HDR.valid(f.header);if(h)state.draft.header=h;}
    $('bTitle').value=d.title;$('bDesc').value=d.desc;$('bThanks').value=d.thanks;if(RT)RT.set($('bDesc'),d.desc,d.descFmt||null);
    if($('bShowResults'))$('bShowResults').checked=f.showResults===true;
    const b=SEDIT.brand;PRO.color=b&&b.color||'';PRO.colorSet=!!(b&&b.color);PRO.logo=b&&b.logo||'';PRO.logoSize=b&&b.size||0;PRO.fromAcc=false;if($('proColor')&&b&&b.color)$('proColor').value=b.color;
    show('viewBuilder');editUiS(true);
    if(state.draft.sc.on)scSeed();renderBuilder();scRender();proRender();hdrRender();if(state.draft.sc.on&&$('scBox'))$('scBox').open=true;
    if(b&&$('proBox'))$('proBox').open=true;
  }catch(e){SEDIT=null;editUiS(false);toast(t('editFail'));return;}
  state.dirty=false;SEDIT.snap=editSnapS();
  try{history.pushState(Object.assign({},history.state||{},{tsuEdit:1}),'',location.href);SEDIT.hist=true;}catch(e){} // Zurück-Taste: zurück zur Auswertung
  {const x=$('bTitle');if(x)try{x.focus({preventScroll:true});}catch(e){x.focus();}}
}
function editUiS(on){
  const vb=$('viewBuilder');if(vb)vb.classList.toggle('is-edit',on);
  const h=vb&&vb.querySelector('h2[data-i="builderH"],h2[data-i="editH"]');if(h){h.dataset.i=on?'editH':'builderH';h.textContent=t(h.dataset.i);}
  const c=$('btnCreate');if(c){c.dataset.i=on?'editSave':'create';c.textContent=t(c.dataset.i);}
  ['drBox','drHint','dupHint','orgPick','orgCtx'].forEach(id=>{const el=$(id);if(el&&on)el.hidden=true;});
  [['tplPanel'],['btnDraft']].forEach(([id])=>{const el=$(id);if(el)el.hidden=on;});
  {const ex=$('bExpire'),fd=ex&&ex.closest('.field');if(fd)fd.hidden=on;}
  {const x=$('btnEditCancel');if(x)x.hidden=!on;}
  const eh=$('editHint');
  if(eh){eh.textContent='';eh.hidden=!on;
    if(on&&SEDIT){const line=(k,b)=>{const s=document.createElement(b?'strong':'span');s.textContent=k;if(eh.childNodes.length)eh.appendChild(document.createElement('br'));eh.appendChild(s);};
      line(t('editHintT',{t:SEDIT.title}),true);line(t('editHintLinks'));if(SEDIT.n)line(t('editHintNewQ'));}}
}
function editLeaveS(){
  const E=SEDIT;SEDIT=null;editUiS(false);state.dirty=false;
  if(E&&E.hist&&history.state&&history.state.tsuEdit){history.back();return;} // popstate → route() lädt die Auswertung neu
  loadAdmin();
}
function editCancelS(){if(editDirtyS()&&!confirm(t('editLeave')))return;editLeaveS();}
window.addEventListener('popstate',e=>{
  if(!SEDIT)return;
  if(SEDIT.saving||(editDirtyS()&&!confirm(t('editLeave')))){e.stopImmediatePropagation();try{history.pushState(Object.assign({},history.state||{},{tsuEdit:1}),'',location.href);}catch(x){}return;}
  SEDIT=null;editUiS(false);state.dirty=false; // route() (nächster Listener) lädt die Auswertung
});
async function editSaveS(){
  const E=SEDIT;if(!E)return;
  const unlocked=proUnlocked();
  const brNew=cleanBranding({color:PRO.colorSet?PRO.color:'',logo:PRO.logo,size:PRO.logoSize});
  const brChanged=JSON.stringify(brNew||null)!==JSON.stringify(E.brand||null);
  const hdrSame=JSON.stringify(state.draft.header||null)===(E.hdr||'null');
  if(hdrNeedsPro()&&!hdrSame){hdrRender();const hb=$('hdrBox');if(hb)hb.scrollIntoView({behavior:'smooth',block:'center'});return toast(t('hdrErrPro'));}
  if(proGateOn()&&!unlocked&&((brChanged&&brNew)||(scUsed()&&!E.sc)))return proShowBlocked();
  let form;try{form=cleanForm(true);}catch(e){return toast(e.message);} // force: Prüfung der Premium-Inhalte oben (unverändertes bleibt erhalten)
  const btn=$('btnCreate');btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent=t('editSaving');E.saving=true;
  try{
    const j=await api('get',{method:'GET',query:'&id='+encodeURIComponent(E.id)});
    const raw=await aesDecrypt(await importAes(state.K),j.blob,FORM_AAD);
    if(!raw||typeof raw!=='object'||typeof raw.pub!=='string')throw new ApiError('data',500);
    const nr={...raw};SEDIT_KEYS.forEach(k=>{delete nr[k];});Object.assign(nr,form);nr.pub=raw.pub;
    if(!unlocked){if(raw.branding&&!brChanged)nr.branding=raw.branding;if(raw.scoring)nr.scoring=raw.scoring;else delete nr.scoring;}
    if(!form.branding&&brNew&&unlocked)nr.branding=brNew;
    // Rückfrage: entfernte Fragen/Optionen mit Antworten
    const rm=[],keep=new Map(form.questions.map(q=>[q.id,q]));
    E.qs.forEach(q=>{const n=E.ans.get(q.id)||0;if(!n)return;const nq=keep.get(q.id);
      if(!nq){rm.push('• '+(q.title||'?')+' ('+n+')');return;}
      q.opts.forEach(o=>{const m=E.opt.get(q.id+'\u0001'+o.id)||0;if(m&&!(nq.options||[]).some(x=>x.id===o.id))rm.push('• '+(q.title||'?')+': '+(o.label||'?')+' ('+m+')');});});
    if(rm.length&&!confirm(t('editRmConfirm',{list:rm.join('\n')})))return;
    validForm(JSON.parse(JSON.stringify(nr))); // Selbstprüfung: der neue Block muss lesbar sein
    const blob=await aesEncrypt(await importAes(state.K),nr,FORM_AAD);
    if(blob.length>LIMITS.formMax)throw new ApiError('body_too_large',413);
    await api('update',{body:{id:E.id,token:state.token,blob}});
    if(form.title!==E.title&&state.acc)accUpdate(fs=>fs.map(x=>x.id===E.id&&x.kind!=='termin'?Object.assign({},x,{title:form.title}):x)).catch(()=>{}); // Titel im Dashboard nachführen
    E.saving=false;toast(t('editSaved'));editLeaveS();
  }catch(e){toast(errMsg(e));}
  finally{E.saving=false;btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=t(btn.dataset.i||'create');}
}
if($('btnEditForm'))$('btnEditForm').addEventListener('click',editFormOpen);
if($('btnEditCancel'))$('btnEditCancel').addEventListener('click',editCancelS);

function bars(rows,total){
  return rows.map(r=>{const pct=total?Math.round(r.count/total*100):0;
    return '<div class="bar-row"><div class="lbl">'+(r.img?'<img src="'+safeImg(r.img)+'" alt="">':'')+'<span>'+esc(r.label)+'</span></div><div class="bar"><i style="width:'+pct+'%"></i></div><div class="val">'+r.count+' · '+pct+'%</div></div>';}).join('');
}
function summaryData(q,R){
  R=R.filter(r=>depVisible(q,r.a)); // seit 2.90.0: Nachfragen zählen nur bei Antworten, bei denen sie sichtbar waren
  const vals=R.map(r=>r.a[q.id]).filter(v=>v!==undefined&&v!==''&&!(Array.isArray(v)&&!v.length));
  const res={answered:vals.length,total:R.length,rows:null,stats:null,texts:null};
  if(CHOICE.includes(q.type)||q.type==='image'){
    res.rows=q.options.map((o,j)=>({label:o.label||('#'+(j+1)),img:o.img,count:vals.filter(v=>Array.isArray(v)?v.includes(o.id):v===o.id).length}));
  }else if(q.type==='scale'||q.type==='rating'){
    const lo=q.type==='scale'?q.min:1,nums=vals.map(Number).filter(Number.isFinite);
    res.rows=[];for(let v=lo;v<=q.max;v++)res.rows.push({label:q.type==='rating'?'★'.repeat(v):String(v),count:nums.filter(n=>n===v).length});
    res.stats={avg:nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:NaN};
  }else if(q.type==='number'){
    const nums=vals.map(Number).filter(Number.isFinite).sort((a,b)=>a-b);
    const med=nums.length?(nums.length%2?nums[(nums.length-1)/2]:(nums[nums.length/2-1]+nums[nums.length/2])/2):NaN;
    res.stats={avg:nums.length?nums.reduce((a,b)=>a+b,0)/nums.length:NaN,median:med,min:nums[0],max:nums[nums.length-1]};res.nums=nums;
  }else if(q.type==='date'){
    const m=new Map();vals.forEach(v=>m.set(v,(m.get(v)||0)+1));
    res.rows=[...m.entries()].sort((a,b)=>a[0]<b[0]?-1:1).map(([k,c])=>({label:fmtDay(k)||k,count:c}));
  }else res.texts=vals.map(String);
  return res;
}

/* =====================================================================
   GRAFISCHE AUSWERTUNG (seit 2.16.0) – reines SVG/CSS, keine Bibliothek, animiert
   Wird für den Ersteller (Admin) und – wenn aktiviert – für Teilnehmende nach dem Ausfüllen verwendet.
   ===================================================================== */
const CH_COLORS=['#6C4DFF','#22B8CF','#F59F00','#FF6B8B','#20C997','#9775FA','#FF922B','#4DABF7','#94D82D','#E64980'];
const chartable=q=>!!q&&q.type!=='short'&&q.type!=='long';
const pctOf=(c,tot)=>tot?Math.round(c/tot*100):0;
function chDonut(rows,total,cn){
  let off=0,seg='',leg='';const used=rows.filter(r=>r.count>0).length;
  rows.forEach((r,j)=>{
    const col=CH_COLORS[j%CH_COLORS.length],frac=total?r.count/total:0;
    if(r.count>0){const len=Math.max(frac*100-(used>1?1.4:0),.2);
      seg+='<circle class="dn-seg" cx="60" cy="60" r="42" pathLength="100" stroke="'+col+'" style="--len:'+len.toFixed(2)+';--off:'+(-off*100).toFixed(2)+';--d:'+(j*.12).toFixed(2)+'s"/>';off+=frac;}
    leg+='<li style="--d:'+(.3+j*.08).toFixed(2)+'s"><i style="background:'+col+'"></i><span>'+esc(r.label)+'</span><b>'+(cn?r.count+' · ':'')+pctOf(r.count,total)+'%</b></li>';
  });
  return '<div class="dn"><div class="dn-fig"><svg viewBox="0 0 120 120" role="img" aria-hidden="true"><circle class="dn-bg" cx="60" cy="60" r="42"/><g transform="rotate(-90 60 60)">'+seg+'</g></svg><div class="dn-mid"><b data-count="'+total+'">'+total+'</b></div></div><ul class="dn-leg">'+leg+'</ul></div>';
}
function chBars(rows,total,cn){
  const max=Math.max(1,...rows.map(r=>r.count));
  return '<div class="hb">'+rows.map((r,j)=>'<div class="hb-row" style="--d:'+(j*.07).toFixed(2)+'s"><div class="hb-lbl">'+(r.img?'<img src="'+safeImg(r.img)+'" alt="">':'')+'<span>'+esc(r.label)+'</span></div><div class="hb-track"><i style="--w:'+(total?r.count/total*100:0).toFixed(1)+'%;--c:'+CH_COLORS[j%CH_COLORS.length]+'"></i></div><b class="hb-val">'+(cn?r.count+' · '+pctOf(r.count,total)+'%':'<span data-count="'+pctOf(r.count,total)+'">'+pctOf(r.count,total)+'</span>%')+'</b></div>').join('')+'</div>';
}
function chCols(rows){
  const max=Math.max(1,...rows.map(r=>r.count)),best=Math.max(...rows.map(r=>r.count)),uniqueTop=rows.filter(r=>r.count===best).length===1;
  return '<div class="cl" style="--n:'+rows.length+'">'+rows.map((r,j)=>'<div class="cl-col'+(uniqueTop&&best>0?(r.count===best?' top':''):'')+'" style="--h:'+(r.count/max*100).toFixed(1)+'%;--d:'+(j*.07).toFixed(2)+'s" title="'+esc(r.title||r.label)+'"><b data-count="'+r.count+'">'+r.count+'</b><div class="cl-bar"><i></i></div><span>'+esc(r.label)+'</span></div>').join('')+'</div>';
}
function numBins(nums){
  if(!nums.length)return [];
  const distinct=[...new Set(nums)].sort((a,b)=>a-b);
  if(distinct.length<=8)return distinct.map(v=>({label:fmtNum(v),count:nums.filter(n=>n===v).length}));
  const lo=distinct[0],hi=distinct[distinct.length-1],k=8,w=(hi-lo)/k||1,bins=[];
  for(let i=0;i<k;i++)bins.push({from:lo+i*w,to:lo+(i+1)*w,count:0});
  nums.forEach(n=>{bins[Math.min(k-1,Math.floor((n-lo)/w))].count++;});
  return bins.map(b=>({label:fmtNum(b.from),title:fmtNum(b.from)+' – '+fmtNum(b.to),count:b.count}));
}
function chartHtml(q,s,cn){
  if(!s||!s.answered)return '';
  if(q.type==='single'||q.type==='dropdown')return chDonut(s.rows,s.answered,cn);
  if(q.type==='multi'||q.type==='image'||q.type==='date')return chBars(s.rows,s.answered,cn);
  if(q.type==='scale'||q.type==='rating')return chCols(s.rows);
  if(q.type==='number')return chCols(numBins(s.nums||[]));
  return '';
}
/* Startet die Animationen, sobald ein Diagramm sichtbar wird (Zählen der Zahlen inklusive). Bei «Bewegung reduzieren» sofort Endzustand. */
function startCharts(root){
  const els=[...root.querySelectorAll('.ch:not(.in)')];if(!els.length)return;
  const run=el=>{el.classList.add('in');if(REDUCED_MOTION)return;
    el.querySelectorAll('[data-count]').forEach(n=>{const to=+n.dataset.count||0,t0=performance.now(),dur=900;
      const f=now=>{const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);n.textContent=String(Math.round(to*e));if(k<1)requestAnimationFrame(f);};n.textContent='0';requestAnimationFrame(f);});};
  if(!('IntersectionObserver' in window)){els.forEach(run);return;}
  const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){run(en.target);io.unobserve(en.target);}}),{threshold:.25});
  els.forEach(el=>io.observe(el));
}
const REDUCED_MOTION=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
async function showPublicResults(){
  const ex=$('msgExtra');if(!ex||!state.fillK)return;
  try{
    const j=await api('pubresults',{method:'GET',query:'&id='+encodeURIComponent(state.id)});
    const key=await importAes(state.fillK),aad=pubAad(state.id),R=[];
    for(const blob of (j.p||[])){try{const p=await aesDecrypt(key,blob,aad);if(p&&typeof p.a==='object'&&p.a)R.push({a:p.a});}catch(e){}}
    const html=state.form.questions.filter(chartable).map(q=>{const s=summaryData(q,R);const c=chartHtml(q,s);return c?'<div class="sum-card"><h3>'+esc(q.title)+'</h3><div class="ch">'+c+'</div></div>':'';}).join('');
    if(!html)return;
    ex.insertAdjacentHTML('beforeend',html);ex.hidden=false;startCharts(ex); // anhängen: die persönliche Auswertung (2.62.0) steht davor
  }catch(e){/* Die Auswertung ist optional – Fehler stören die Danke-Seite nicht. */}
}

function renderSummary(q,i,R){
  const s=summaryData(q,R),qs=state.form.questions,lb=qLabels(qs);
  let dm='';if(q.showIf){const p=qs.find(x=>x.id===q.showIf.q),j=p?p.options.findIndex(x=>x.id===q.showIf.o):-1;dm=' · '+t(q.grp?'depMetaA':'depMeta',{o:j>=0?(p.options[j].label||('#'+(j+1))):'?',n:p?lb[qs.indexOf(p)]:'?',g:q.grp||''});}
  let h='<div class="sum-card'+(q.showIf?' sum-dep':'')+'"><h3>'+lb[i]+'. '+esc(q.title)+'</h3><p class="meta">'+esc(t('t_'+uiType(q)))+' · '+esc(t('answered',{n:s.answered,m:s.total}))+esc(dm)+'</p>';
  if(s.stats){
    const u=q.unit?' '+esc(q.unit):'';
    h+='<div class="stats"><div><b>'+(q.type==='rating'?esc(t('starsAvg',{v:fmtNum(s.stats.avg),m:q.max})):fmtNum(s.stats.avg)+u)+'</b>'+esc(t('avg'))+'</div>';
    if(q.type==='number')h+='<div><b>'+fmtNum(s.stats.median)+u+'</b>'+esc(t('median'))+'</div><div><b>'+fmtNum(s.stats.min)+u+'</b>'+esc(t('min'))+'</div><div><b>'+fmtNum(s.stats.max)+u+'</b>'+esc(t('max'))+'</div>';
    h+='</div>';
  }
  if(chartable(q))h+='<div class="ch">'+chartHtml(q,s,true)+'</div>';
  if(s.texts)h+='<div class="text-list">'+s.texts.map(x=>'<div>'+esc(x)+'</div>').join('')+'</div>';
  return h+'</div>';
}
$('tabSum').addEventListener('click',()=>{state.tab='sum';renderAdmin();});
$('tabResp').addEventListener('click',()=>{state.tab='resp';renderAdmin();});
if($('tabMail'))$('tabMail').addEventListener('click',()=>{state.tab='mail';renderAdmin();}); // seit 2.110.0
/* Seit 2.111.0 (REGEL_Reiterwechsel_gleiten): Auswertungs-Reiter (Übersicht · Einzelne Antworten · Verteiler-Abgleich) – Unterstreichung gleitet
   wie im Team-Bereich (TSU_TABS.watch). BACKWARD COMPATIBILITY: ohne TSU_TABS unverändert. */
try{if(window.TSU_TABS&&TSU_TABS.watch)TSU_TABS.watch($('tabSum').parentNode,'adm');}catch(e){/* reine Darstellung */}
/* seit 2.110.0 (Premium): Verteiler-Abgleich (Logik und Darstellung: maillist.js). Die Verteilerliste bleibt im Arbeitsspeicher
   des Browsers – sie wird weder an den Server gesendet noch gespeichert. */
const ML_HOST={t,esc,formId:()=>state.id,form:()=>state.form,responses:()=>state.responses,visible:(q,a)=>depVisible(q,a),
  qTitle:q=>qHead(state.form.questions,q),unlocked:()=>proUnlocked(),shareUrl:()=>formUrl(state.id)+'#'+b64u.enc(state.K),toast:m=>toast(m),
  get premiumUrl(){const am=$('aMail');return am&&am.dataset.premium&&am.dataset.premium!=='#'?am.dataset.premium:'';}};
function mlAvail(){return !!(window.TSU_MAILLIST&&state.form&&state.form.questions.some(isEmailQ));}
$('btnRefresh').addEventListener('click',()=>loadAdmin(true));
$('partLinkCopy').addEventListener('click',()=>{const v=$('partLink').value;navigator.clipboard.writeText(v).then(()=>toast(t('copied')),()=>{$('partLink').select();toast(v);});});
$('partLink').addEventListener('focus',e=>e.target.select());
$('btnCopyShare').addEventListener('click',()=>{const link=$('partLink').value||formUrl(state.id)+'#'+b64u.enc(state.K); /* seit 2.146.0: gleicher Link wie angezeigt */navigator.clipboard.writeText(link).then(()=>toast(t('copied')),()=>toast(link));});
$('btnClose').addEventListener('click',async()=>{
  try{const j=await api('close',{body:{id:state.id,token:state.token,closed:!state.closed}});state.closed=!!j.closed;renderAdmin();}catch(e){toast(errMsg(e));}
});
$('btnDelete').addEventListener('click',async()=>{
  if(!await TSU_CONFIRM(t('confirmDelete')))return; // seit 2.132.6: Dialog im Design statt confirm()
  try{
    await api('delete',{body:{id:state.id,token:state.token}});
    await accForgetLocal(state.id); // seit 2.151.0: auch aus den Team-Ordnern (vorher nur aus der eigenen Liste)
    toast(t('deleted'));go(state.acc?TSU.routes.account:PATH_CREATE);
  }catch(e){toast(errMsg(e));}
});
$('btnNew').addEventListener('click',startBuilder);
// Seit 2.100.0: nicht entschlüsselbare Antworten löschen (Auswahl durch diesen Client; lesbare Antworten bleiben unberührt)
if($('btnBadResp'))$('btnBadResp').addEventListener('click',async()=>{
  const ids=(state.badIds||[]).slice();if(!ids.length||!await TSU_CONFIRM(t('badRespAsk',{n:ids.length})))return;
  const btn=$('btnBadResp');btn.disabled=true;let n=0;
  try{for(let i=0;i<ids.length;i+=500){const j=await api('delete_responses',{body:{id:state.id,token:state.token,rids:ids.slice(i,i+500)}});n+=+(j&&j.deleted)||0;}
    state.badIds=[];renderAdmin();toast(t('badRespDone',{n}));}
  catch(err){toast(errMsg(err));}finally{btn.disabled=false;}
});
$('aResponses').addEventListener('click',async e=>{
  const b=e.target.closest('[data-delresp]');if(!b)return;
  if(!await TSU_CONFIRM(t('confirmDeleteResp')))return;
  try{await api('delete_response',{body:{id:state.id,token:state.token,rid:b.dataset.delresp}});state.responses=state.responses.filter(r=>r.rid!==b.dataset.delresp);renderAdmin();toast(t('respDeleted'));}catch(err){toast(errMsg(err));}
});

/* ---------- Excel (.xlsx, ohne externe Bibliothek) ---------- */
const CRC_T=(()=>{const tb=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;tb[n]=c>>>0;}return tb;})();
function crc32(u){let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC_T[(c^u[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zipStore(files){
  const parts=[],central=[];let offset=0;
  const d=new Date(),dosTime=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dosDate=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  for(const f of files){
    const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,dosTime,true);lh.setUint16(12,dosDate,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);lh.setUint16(28,0,true);
    parts.push(new Uint8Array(lh.buffer),name,data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,dosTime,true);ch.setUint16(14,dosDate,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);ch.setUint16(30,0,true);ch.setUint16(32,0,true);
    ch.setUint16(34,0,true);ch.setUint16(36,0,true);ch.setUint32(38,0,true);ch.setUint32(42,offset,true);
    central.push(new Uint8Array(ch.buffer),name);
    offset+=30+name.length+data.length;
  }
  const csize=central.reduce((s,p)=>s+p.length,0),end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,csize,true);end.setUint32(16,offset,true);
  return new Blob([...parts,...central,new Uint8Array(end.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const xmlEsc=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g,'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function colName(n){let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}
function sheetXml(rows,widths){
  const body=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((v,c)=>{
    const ref=colName(c)+(r+1),st=r===0?' s="1"':'';
    if(typeof v==='number'&&Number.isFinite(v))return '<c r="'+ref+'"'+st+'><v>'+v+'</v></c>';
    if(v===null||v===undefined||v==='')return '';
    return '<c r="'+ref+'" t="inlineStr"'+st+'><is><t xml:space="preserve">'+xmlEsc(String(v).slice(0,32000))+'</t></is></c>';
  }).join('')+'</row>').join('');
  const cols=widths&&widths.length?'<cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols>':'';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+cols+'<sheetData>'+body+'</sheetData></worksheet>';
}
function buildXlsx(sheets){
  const safe=n=>n.replace(/[\[\]\*\?\/\\:]/g,' ').slice(0,31)||'Tabelle';
  const files=[
    {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'},
    {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xmlEsc(safe(s.name))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'},
    {name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
    {name:'xl/styles.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDE9FF"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'}
  ];
  sheets.forEach((s,i)=>files.push({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:sheetXml(s.rows,s.widths)}));
  return zipStore(files);
}
function exportExcel(){
  const f=state.form,R=state.responses;
  const numCell=(q,v)=>{if(v===undefined||v==='')return '';if(q.type==='number'||q.type==='scale'||q.type==='rating'){const n=Number(v);return Number.isFinite(n)?n:String(v);}return answerText(q,v);};
  const resp=[[t('xNr'),t('xDate'),...f.questions.map(q=>qHead(f.questions,q))]];
  R.forEach((r,k)=>resp.push([k+1,fmtDay(r.d),...f.questions.map(q=>depVisible(q,r.a)?numCell(q,r.a[q.id]):'')]));
  const sum=[[t('xQuestion'),t('xAnswer'),t('xCount'),t('xPercent')]];
  f.questions.forEach(q=>{
    const s=summaryData(q,R);
    const qt=qHead(f.questions,q); // seit 2.90.0: Nachfragen mit «Option › Frage» beschriftet
    if(s.rows)s.rows.forEach(r=>sum.push([qt,r.label,r.count,s.answered?Math.round(r.count/s.answered*1000)/10+' %':'']));
    if(s.stats){
      sum.push([qt,t('avg'),Number.isFinite(s.stats.avg)?Math.round(s.stats.avg*100)/100:'','']);
      if(q.type==='number')['median','min','max'].forEach(k=>sum.push([qt,t(k),Number.isFinite(s.stats[k])?s.stats[k]:'','']));
    }
    if(s.texts)s.texts.forEach(x=>sum.push([qt,x,'','']));
  });
  let sheets=[{name:t('xSheetResp'),rows:resp,widths:[6,12,...f.questions.map(()=>28)]},{name:t('xSheetSum'),rows:sum,widths:[40,40,10,10]}];
  if(f.langs)sheets=mlXlsxSheets(f,R,numCell).concat([sheets[1]]); // seit 2.146.0: Blatt «Gesamt» (Hauptsprache, mit Sprache) und ein Blatt je Sprache
  const blob=buildXlsx(sheets);
  download(blob,safeName(f.title)+'_Auswertung.xlsx');toast(t('exported'));
}
$('btnExport').addEventListener('click',exportExcel);
/* ---------- Tabellen-Ausdruck (Browser-Druckdialog «Als PDF speichern», ohne Bibliothek) – seit 2.123.0 nur noch für die persönliche Auswertung; «PDF / Drucken» der Auswertung siehe Druckvorschau unten ---------- */
function printSheet(title,sub,rows,branding){
  let host=document.getElementById('printSheet');if(host)host.remove();
  host=document.createElement('div');host.id='printSheet';
  const e=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  /* Seit 2.66.9: Premium-Branding im Ausdruck. Logo oben rechts, darunter Titel und Tabelle; Akzentfarbe für Titel und Tabellenkopf.
     BACKWARD COMPATIBILITY: ohne Branding (kein Logo, keine Farbe) bleibt der Ausdruck unverändert. */
  const b=cleanBranding(branding);let logoImg=null;
  if(b){
    if(b.color){host.classList.add('ps-branded');host.style.setProperty('--ps-accent',b.color);host.style.setProperty('--ps-on',brandOnAccent(b.color));host.style.setProperty('--ps-title',brandOnAccent(b.color)==='#FFFFFF'?b.color:'#1A1A1A');}
    if(b.logo){const row=document.createElement('div');row.className='ps-logo-row';const img=document.createElement('img');img.className='ps-logo';img.alt='';host.style.setProperty('--ps-logo-h',Math.round((b.size||40)*1.5)+'px');img.src=b.logo;row.appendChild(img);host.appendChild(row);logoImg=img;}
  }
  host.insertAdjacentHTML('beforeend','<h1>'+e(title)+'</h1><p class="ps-sub">'+e(sub)+'</p><table>'+rows.map((r,i)=>'<tr>'+r.map(c=>(i===0?'<th>':'<td>')+e(c)+(i===0?'</th>':'</td>')).join('')+'</tr>').join('')+'</table><p class="ps-foot">terminsuche.ch</p>');
  document.body.appendChild(host);document.body.classList.add('print-sheet');
  const done=()=>{document.body.classList.remove('print-sheet');host.remove();window.removeEventListener('afterprint',done);};
  window.addEventListener('afterprint',done);
  const go=()=>window.print();
  if(logoImg&&logoImg.decode)logoImg.decode().then(go,go);else go(); // Logo zuerst fertig laden, sonst fehlt es im Ausdruck
}

/* ---------- QR-Code (seit 2.123.0 für die Druckvorschau der Auswertung; identisch mit termin.js): Byte-Modus, Fehlerkorrektur M, Version 1–10, keine Bibliothek ---------- */
function qrEncode(text){
  const data=Array.from(new TextEncoder().encode(String(text)));
  const ECC=[-1,10,16,26,18,24,16,18,22,22,26],BLK=[-1,1,1,1,2,2,4,4,4,5,5];
  const rawMods=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36;}return r;};
  let ver=0,dcw=0;
  for(let v=1;v<=10;v++){dcw=Math.floor(rawMods(v)/8)-ECC[v]*BLK[v];if(4+(v<10?8:16)+data.length*8<=dcw*8){ver=v;break;}}
  if(!ver)return null;
  const bits=[],put=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>>i)&1);};
  put(4,4);put(data.length,ver<10?8:16);data.forEach(b=>put(b,8));
  const cap=dcw*8;put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);
  for(let pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);
  const cw=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];cw.push(b);}
  const gmul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x;}return z;};
  const divisor=d=>{const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<r.length;j++){r[j]=gmul(r[j],root);if(j+1<r.length)r[j]^=r[j+1];}root=gmul(root,2);}return r;};
  const remainder=(dat,div)=>{const r=div.map(()=>0);for(const b of dat){const f=b^r.shift();r.push(0);div.forEach((c,i)=>{r[i]^=gmul(c,f);});}return r;};
  const nb=BLK[ver],el=ECC[ver],raw=Math.floor(rawMods(ver)/8),ns=nb-raw%nb,sl=Math.floor(raw/nb),dv=divisor(el),blocks=[];
  for(let i=0,k=0;i<nb;i++){const dat=cw.slice(k,k+sl-el+(i<ns?0:1));k+=dat.length;const ecc=remainder(dat,dv);if(i<ns)dat.push(0);blocks.push(dat.concat(ecc));}
  const all=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)all.push(b[i]);});
  const size=ver*4+17,mod=Array.from({length:size},()=>new Array(size).fill(false)),fn=Array.from({length:size},()=>new Array(size).fill(false));
  const setF=(x,y,d)=>{mod[y][x]=d;fn[y][x]=true;},gb=(x,i)=>((x>>>i)&1)!==0;
  for(let i=0;i<size;i++){setF(6,i,i%2===0);setF(i,6,i%2===0);}
  const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),x=cx+dx,y=cy+dy;if(x>=0&&x<size&&y>=0&&y<size)setF(x,y,d!==2&&d!==4);}};
  finder(3,3);finder(size-4,3);finder(3,size-4);
  const ap=[];if(ver>1){const n=Math.floor(ver/7)+2,step=Math.ceil((ver*4+4)/(n*2-2))*2;ap.push(6);for(let pos=size-7;ap.length<n;pos-=step)ap.splice(1,0,pos);}
  for(let i=0;i<ap.length;i++)for(let j=0;j<ap.length;j++){if((i===0&&j===0)||(i===0&&j===ap.length-1)||(i===ap.length-1&&j===0))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)setF(ap[i]+dx,ap[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
  const fmt=mask=>{let r=mask;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((mask<<10)|r)^0x5412;
    for(let i=0;i<=5;i++)setF(8,i,gb(b,i));setF(8,7,gb(b,6));setF(8,8,gb(b,7));setF(7,8,gb(b,8));for(let i=9;i<15;i++)setF(14-i,8,gb(b,i));
    for(let i=0;i<8;i++)setF(size-1-i,8,gb(b,i));for(let i=8;i<15;i++)setF(8,size-15+i,gb(b,i));setF(8,size-8,true);};
  fmt(0);
  if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const c=gb(b,i),a=size-11+i%3,d=Math.floor(i/3);setF(a,d,c);setF(d,a,c);}}
  let n=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j,y=((right+1)&2)===0?size-1-vert:vert;if(!fn[y][x]&&n<all.length*8){mod[y][x]=gb(all[n>>>3],7-(n&7));n++;}}}
  const mf=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!fn[y][x]&&mf[m](x,y))mod[y][x]=!mod[y][x];};
  const penalty=()=>{let p=0,dark=0;const lines=[];
    for(let a=0;a<size;a++){let row='',col='';for(let b=0;b<size;b++){row+=mod[a][b]?'1':'0';col+=mod[b][a]?'1':'0';if(mod[a][b])dark++;}lines.push(row,col);}
    lines.forEach(s=>{let run=1;for(let i=1;i<s.length;i++){if(s[i]===s[i-1]){run++;if(run===5)p+=3;else if(run>5)p++;}else run=1;}
      let k=-1;while((k=s.indexOf('1011101',k+1))>=0){if(s.substr(Math.max(0,k-4),4)==='0000'||s.substr(k+7,4)==='0000')p+=40;}});
    for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=mod[y][x];if(c===mod[y][x+1]&&c===mod[y+1][x]&&c===mod[y+1][x+1])p+=3;}
    p+=(Math.ceil(Math.abs(dark*20-size*size*10)/(size*size))-1)*10;return p;};
  let best=0,bp=Infinity;for(let m=0;m<8;m++){apply(m);fmt(m);const p=penalty();if(p<bp){bp=p;best=m;}apply(m);}
  apply(best);fmt(best);
  return {size,dark:(x,y)=>mod[y][x]};
}
function qrSvg(text){
  const q=qrEncode(text);if(!q)return null;
  const NS='http://www.w3.org/2000/svg',B=2,n=q.size,s=document.createElementNS(NS,'svg');
  s.setAttribute('viewBox','0 0 '+(n+2*B)+' '+(n+2*B));s.setAttribute('shape-rendering','crispEdges');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  const bg=document.createElementNS(NS,'rect');bg.setAttribute('width',n+2*B);bg.setAttribute('height',n+2*B);bg.setAttribute('fill','#fff');s.appendChild(bg);
  let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.dark(x,y))d+='M'+(x+B)+' '+(y+B)+'h1v1h-1z';
  const pa=document.createElementNS(NS,'path');pa.setAttribute('d',d);pa.setAttribute('fill','#000');s.appendChild(pa);return s;
}


/* ===================== PDF / Drucken: Druckvorschau der Auswertung (seit 2.123.0) =====================
   Bisher druckte «PDF / Drucken» die Tabelle der Einzelantworten (wie Excel). Neu öffnet die Schaltfläche eine Druckvorschau im Layout der
   Terminsuche-Druckvorschau (Dialog #pvDlg, Blatt .ps2): Kopf mit Logo bzw. Wortmarke, Titel, Kennzahlen und Beschreibung, danach jede Frage wie in
   der Übersicht – Diagramm (Ring, Balken, Säulen), Kennzahlen (Durchschnitt, Median …) und Freitext-Antworten. Funktionsumfang wie bei der Terminsuche:
   Hoch-/Querformat, Freitext-Antworten ein/aus, QR-Code mit Teilnahmelink, «Seite x von y», «Alles auf 1 Seite», Skalierung 30–200 %, iOS-Sonderweg.
   Die Diagramme werden für den Druck statisch als SVG/HTML mit festen Werten erzeugt (keine Animation, keine Abhängigkeit von .ch.in); jede Zahl steht
   zusätzlich als Text daneben – die Aussage hängt nie an der Farbe allein (auch im Schwarzweiss-Druck lesbar).
   SICHERHEIT/DATENSCHUTZ: Alles entsteht im Browser aus den bereits entschlüsselten Antworten; kein Serveraufruf. Der QR-Code enthält nur den
   Teilnahmelink (Schlüssel im Fragment), nie den Admin-Token, und wird bei geschlossenen Umfragen nicht angeboten.
   BACKWARD COMPATIBILITY: keine Daten-/API-Änderung; dieselbe Zählung wie die Übersicht (summaryData, depVisible). Die bisherige Tabellen-Druckfunktion
   printSheet() bleibt für den Ausdruck der persönlichen Auswertung unverändert bestehen.
   BROWSER-KOMPATIBILITAET: Querformat über benannte Seiten (@page ps2land) – Browser ohne «page»-Eigenschaft drucken hochformatig, das Blatt passt sich an.
   Das Blatt bleibt in jedem Farbmodus hell (feste Farben, keine Variablen, die im Dunkelmodus wechseln). */
const PV={land:null,texts:true,qr:true,one:false,scale:100,_obs:null,_opener:null,
  hideQ:new Set(),from:'',to:'',optSort:'in',subQ:'',subO:''}; // seit 2.151.0: Fragen, Zeitraum, Sortierung, Teilgruppe (nur im Speicher)
/* ---------- Seit 2.151.0: Sortieren und Filtern im Ausdruck ----------
   Fragen ein-/ausblenden, Zeitraum (Eingangstag der Antwort, Feld d), Antwortoptionen nach Häufigkeit sortieren (Farbe bleibt bei der Option),
   Teilgruppe «nur Personen mit Antwort Y bei Frage X». Alle Zahlen im Blatt beziehen sich auf die gefilterten Antworten.
   DATENSCHUTZ: rein im Browser aus den bereits entschlüsselten Antworten; nichts wird gespeichert oder gesendet.
   BACKWARD COMPATIBILITY: Standardwerte ergeben genau das bisherige Blatt; Antworten ohne Eingangstag fallen nur bei gesetztem Zeitraum weg. */
const pvSubQs=()=>(state.form?state.form.questions:[]).filter(q=>(CHOICE.includes(q.type)||q.type==='image')&&Array.isArray(q.options)&&q.options.length);
function pvFiltR(R){
  const a=PV.from,b=PV.to,lo=a&&b&&a>b?b:a,hi=a&&b&&a>b?a:b,sq=PV.subQ?pvSubQs().find(q=>q.id===PV.subQ):null;
  return R.filter(r=>{
    const d=String(r.d||'');
    if(lo&&!(d>=lo))return false;
    if(hi&&!(d&&d<=hi))return false;
    if(sq&&PV.subO){const v=r.a&&r.a[sq.id];if(!(Array.isArray(v)?v.includes(PV.subO):v===PV.subO))return false;}
    return true;
  });
}
function pvActive(){return PV.hideQ.size>0||!!PV.from||!!PV.to||PV.optSort!=='in'||!!(PV.subQ&&PV.subO);}
function pvFltRender(){
  const f=state.form,fs=$('pvFltFs');if(!f||!fs)return;
  const R=state.responses||[];fs.hidden=!R.length;if(!R.length)return;
  const lb=qLabels(f.questions),cut=x=>{x=String(x||'');return x.length>70?x.slice(0,69)+'…':x;};
  const days=[...new Set(R.map(r=>String(r.d||'')).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)))].sort();
  const dOpt=sel=>'<option value="">'+esc(t('pvAllDays'))+'</option>'+days.map(d=>'<option value="'+d+'"'+(d===sel?' selected':'')+'>'+esc(fmtDay(d)||d)+'</option>').join('');
  if(!days.includes(PV.from))PV.from='';if(!days.includes(PV.to))PV.to='';
  $('pvFrom').innerHTML=dOpt(PV.from);$('pvTo').innerHTML=dOpt(PV.to);$('pvPerRow').hidden=days.length<2;
  const sqs=pvSubQs();
  $('pvSubQ').innerHTML='<option value="">'+esc(t('pvSubAll'))+'</option>'+sqs.map(q=>'<option value="'+esc(q.id)+'">'+esc(cut(lb[f.questions.indexOf(q)]+'. '+q.title))+'</option>').join('');
  if(!sqs.some(q=>q.id===PV.subQ)){PV.subQ='';PV.subO='';}$('pvSubQ').value=PV.subQ;$('pvSubRow').hidden=!sqs.length;
  const sq=sqs.find(q=>q.id===PV.subQ);
  if(sq){$('pvSubO').innerHTML='<option value="">'+esc(t('pvSubPick'))+'</option>'+sq.options.map((o,j)=>'<option value="'+esc(o.id)+'">'+esc(cut(o.label||('#'+(j+1))))+'</option>').join('');if(!sq.options.some(o=>o.id===PV.subO))PV.subO='';$('pvSubO').value=PV.subO;}
  $('pvSubORow').hidden=!sq;
  $('pvOptSort').value=PV.optSort;
  [...PV.hideQ].forEach(id=>{if(!f.questions.some(q=>q.id===id))PV.hideQ.delete(id);});
  const box=$('pvQs');box.innerHTML=f.questions.map((q,i)=>'<label class="pv-chk pv-col"><input type="checkbox" data-pvq="'+esc(q.id)+'"'+(PV.hideQ.has(q.id)?'':' checked')+'><span>'+esc(cut(lb[i]+'. '+q.title))+'</span></label>').join('');
  const left=f.questions.length-PV.hideQ.size;box.querySelectorAll('input').forEach(x=>{x.disabled=x.checked&&left<=1;}); // mindestens eine Frage bleibt
  $('pvQsRow').hidden=f.questions.length<2;
  $('pvFReset').hidden=!pvActive();
}
const PV_ONE_MIN=0.3,PV_ONE_WARN=0.7;
function pvIsIOS(){
  /* BROWSER-KOMPATIBILITAET: iPhone/iPad (alle iOS-Browser nutzen WebKit; iPadOS meldet sich als «Macintosh» mit Touch). */
  const ua=navigator.userAgent||'';return /iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&(navigator.maxTouchPoints||0)>1);
}
function pvFormUrl(){ // Teilnahmelink wie partLink – nur der Umfrage-Schlüssel, niemals der Admin-Token
  try{if(!state.id||!state.K||state.K.length!==32)return '';return formUrl(state.id)+'#'+b64u.enc(state.K);}catch(e){return '';}
}
const pvEl=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined&&txt!==null)e.textContent=txt;return e;};
const PV_NS='http://www.w3.org/2000/svg';
function pvSvg(tag,attrs){const e=document.createElementNS(PV_NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e;}
/* --- statische Diagramme für den Druck (gleiche Darstellung wie die Übersicht: Ring für Einfachauswahl, Balken für Mehrfachauswahl/Bilder/Datum, Säulen für Skala/Sterne/Zahl) --- */
function pvDonut(rows,total){
  const box=pvEl('div','ps3-dn'),fig=pvEl('div','ps3-dn-fig'),svg=pvSvg('svg',{viewBox:'0 0 120 120','aria-hidden':'true',focusable:'false'});
  svg.appendChild(pvSvg('circle',{cx:60,cy:60,r:42,fill:'none',stroke:'#EFEDFB','stroke-width':16}));
  const g=pvSvg('g',{transform:'rotate(-90 60 60)'}),used=rows.filter(r=>r.count>0).length;let off=0;
  rows.forEach((r,j)=>{if(r.count>0&&total){const frac=r.count/total,len=Math.max(frac*100-(used>1?1.4:0),.2);
    g.appendChild(pvSvg('circle',{cx:60,cy:60,r:42,fill:'none',stroke:CH_COLORS[(r.ci??j)%CH_COLORS.length],'stroke-width':16,pathLength:100,'stroke-dasharray':len.toFixed(2)+' 100','stroke-dashoffset':(-off*100).toFixed(2)}));off+=frac;}});
  svg.appendChild(g);
  const tx=pvSvg('text',{x:60,y:60,'text-anchor':'middle','dominant-baseline':'central','font-size':24,'font-weight':700,fill:'#4A33D1'});tx.textContent=String(total);svg.appendChild(tx); // seit 2.139.2: Design-System (nur Atkinson 400/700, Akzent dunkel #4A33D1)
  fig.appendChild(svg);box.appendChild(fig);
  const ul=pvEl('ul','ps3-leg');
  rows.forEach((r,j)=>{const li=pvEl('li'),sw=pvEl('i');sw.style.background=CH_COLORS[(r.ci??j)%CH_COLORS.length];li.appendChild(sw);li.appendChild(pvEl('span',null,r.label));li.appendChild(pvEl('b',null,r.count+' · '+pctOf(r.count,total)+' %'));ul.appendChild(li);});
  box.appendChild(ul);return box;
}
function pvBars(rows,total){
  const box=pvEl('div','ps3-hb');
  rows.forEach((r,j)=>{
    const row=pvEl('div','ps3-hb-row'),lbl=pvEl('div','ps3-hb-lbl'),src=r.img?safeImg(r.img):'';
    if(src){const im=document.createElement('img');im.alt='';im.src=src;lbl.appendChild(im);}
    lbl.appendChild(pvEl('span',null,r.label));row.appendChild(lbl);
    const tr=pvEl('div','ps3-hb-track'),fill=pvEl('i');fill.style.width=(total?r.count/total*100:0).toFixed(1)+'%';fill.style.background=CH_COLORS[(r.ci??j)%CH_COLORS.length];tr.appendChild(fill);row.appendChild(tr);
    row.appendChild(pvEl('b','ps3-hb-val',r.count+' · '+pctOf(r.count,total)+' %'));box.appendChild(row);
  });
  return box;
}
function pvCols(rows){
  const max=Math.max(1,...rows.map(r=>r.count)),best=Math.max(0,...rows.map(r=>r.count)),uniq=rows.filter(r=>r.count===best).length===1;
  const box=pvEl('div','ps3-cl');box.style.setProperty('--n',String(Math.max(1,rows.length)));
  rows.forEach(r=>{
    const col=pvEl('div','ps3-cl-col'+(uniq&&best>0&&r.count===best?' top':''));
    col.appendChild(pvEl('b',null,String(r.count)));
    const bar=pvEl('div','ps3-cl-bar'),i=pvEl('i');i.style.height=r.count?Math.max(r.count/max*100,3).toFixed(1)+'%':'0';bar.appendChild(i);col.appendChild(bar);
    col.appendChild(pvEl('span',null,r.title||r.label));box.appendChild(col);
  });
  return box;
}
function pvChart(q,s){
  if(!s||!s.answered)return null;
  if(q.type==='single'||q.type==='dropdown')return pvDonut(s.rows,s.answered);
  if(q.type==='multi'||q.type==='image'||q.type==='date')return pvBars(s.rows,s.answered);
  if(q.type==='scale'||q.type==='rating')return pvCols(s.rows);
  if(q.type==='number')return pvCols(numBins(s.nums||[]));
  return null;
}
/* Eine Frage als Karte: oberer Teil (Titel, Angaben, Kennzahlen, Diagramm) bleibt immer zusammen; Freitext-Antworten sind einzelne Zeilen und dürfen
   auf die nächste Seite umbrechen (dort mit «Fortsetzung» beschriftet). */
function pvCard(q,i,R,lb){
  const s=summaryData(q,R),qs=state.form.questions;
  // Seit 2.151.0: Antwortoptionen nach Häufigkeit (nur Auswahl-, Bild- und Datumsfragen; Skalen bleiben in ihrer Reihenfolge). ci = ursprüngliche Farbe.
  if(PV.optSort==='cnt'&&s.rows&&(CHOICE.includes(q.type)||q.type==='image'||q.type==='date'))s.rows=s.rows.map((r,j)=>Object.assign({},r,{ci:j})).sort((a,b)=>b.count-a.count||a.ci-b.ci);
  const card=pvEl('div','ps3-q'+(q.showIf?' ps3-dep':'')),top=pvEl('div','ps3-qtop');
  let dm='';if(q.showIf){const p=qs.find(x=>x.id===q.showIf.q),j=p?p.options.findIndex(x=>x.id===q.showIf.o):-1;dm=' · '+t(q.grp?'depMetaA':'depMeta',{o:j>=0?(p.options[j].label||('#'+(j+1))):'?',n:p?lb[qs.indexOf(p)]:'?',g:q.grp||''});}
  const title=lb[i]+'. '+q.title;
  top.appendChild(pvEl('h2','ps3-qt',title));
  top.appendChild(pvEl('p','ps3-qm',t('t_'+uiType(q))+' · '+t('answered',{n:s.answered,m:s.total})+dm));
  if(s.stats){
    const st=pvEl('div','ps3-stats'),u=q.unit?' '+q.unit:'',tile=(v,l)=>{const d=pvEl('div');d.appendChild(pvEl('b',null,v));d.appendChild(pvEl('span',null,l));st.appendChild(d);};
    tile(q.type==='rating'?t('starsAvg',{v:fmtNum(s.stats.avg),m:q.max}):fmtNum(s.stats.avg)+u,t('avg'));
    if(q.type==='number'){tile(fmtNum(s.stats.median)+u,t('median'));tile(fmtNum(s.stats.min)+u,t('min'));tile(fmtNum(s.stats.max)+u,t('max'));}
    top.appendChild(st);
  }
  const ch=chartable(q)?pvChart(q,s):null;if(ch){const w=pvEl('div','ps3-ch');w.appendChild(ch);top.appendChild(w);}
  card.appendChild(top);
  const items=[];
  if(s.texts&&s.texts.length){
    if(PV.texts){const tl=pvEl('div','ps3-tl');s.texts.forEach(x=>{const it=pvEl('div','ps3-tx',x);tl.appendChild(it);items.push(it);});card.appendChild(tl);}
    else top.appendChild(pvEl('p','ps3-note',t('pvTxtHidden',{n:s.texts.length})));
  }
  card._top=top;card._items=items;card._title=title;card._dep=!!q.showIf;
  return card;
}
function pvPageLabel(i,n){return t('pvPageOf',{i,n});}
function pvTitleBar(titleEl,i,n,compact,titleTxt){
  const bar=pvEl('div','ps2-titlebar'+(compact?' ps2-titlebar-c':''));
  bar.appendChild(titleEl||pvEl('h1','ps2-title',titleTxt||''));bar.appendChild(pvEl('span','ps2-pg',pvPageLabel(i,n)));return bar;
}
/* Mehrseitiges Blatt: wie bei der Terminsuche nach Messung in echte Seiten zerlegt (Seitenzahl im Titelbereich, ab Seite 2 kompakter Titel, Fusszeile mit
   QR-Code auf der letzten Seite). Fragenkarten werden nie mitten im Diagramm getrennt; lange Freitext-Listen laufen auf der nächsten Seite weiter.
   sc = manuelle Skalierung (0.3–2): Inhalt jeder Seite in skaliertem Rahmen, Fusszeile in Originalgrösse. Bei jedem Fehler bleibt das einseitige Blatt. */
function pvPaginate(root,land,sc){
  sc=sc>0&&sc!==1?sc:1;
  try{
    /* Querformat: zwei Spalten pro Seite (Zeitungssatz: erst links, dann rechts), damit die Breite genutzt wird; Hochformat: eine Spalte. */
    const mm=96/25.4,ios=pvIsIOS(),W=land?273:186,Hb=(land?180:266)*mm*(ios?0.86:1)/sc,NC=land?2:1,GAP=6;
    const body=root.querySelector('.ps3-body'),foot=root.querySelector('.ps2-foot');if(!body||!foot)return root;
    const oldCls=root.className,host=document.createElement('div');
    host.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden;width:'+(W/sc)+'mm';
    root.className=oldCls.replace(/\bps2-(prev|print)\b/,'')+' ps2-measure';host.appendChild(root);document.body.appendChild(host);
    const done=()=>{body.style.width='';root.className=oldCls;if(root.parentNode===host)host.removeChild(root);host.remove();};
    {const rr=root.getBoundingClientRect(),br=body.getBoundingClientRect();
      if(NC===1&&sc===1&&br.bottom-rr.top+foot.getBoundingClientRect().height<=Hb){done();return root;}} // passt auf eine Seite → unverändert
    if(NC>1)body.style.width='calc(('+(W/sc)+'mm - '+GAP+'mm) / 2)'; // gemessen in Spaltenbreite (Rohmass, wie später im Raster)
    const rr=root.getBoundingClientRect(),br=body.getBoundingClientRect(),hdrH=br.top-rr.top,footH=foot.getBoundingClientRect().height/sc;
    const cards=[...body.children].filter(c=>c.classList.contains('ps3-q'));
    const mb=cards.length?parseFloat(getComputedStyle(cards[0]).marginBottom)||0:0;
    // Masse je Karte (relativ zur Kartenoberkante)
    const M=cards.map(c=>{const r=c.getBoundingClientRect(),ct=r.top,tr=c._top.getBoundingClientRect(),last=c.lastElementChild.getBoundingClientRect();
      return {headEnd:tr.bottom-ct,padB:r.bottom-last.bottom,itT:c._items.map(e=>e.getBoundingClientRect().top-ct),itB:c._items.map(e=>e.getBoundingClientRect().bottom-ct)};});
    // Fortsetzungskopf: Abstand Kartenoberkante → erste Zeile
    let contTop=40;
    if(cards.some(c=>c._items.length)){const pc=pvEl('div','ps3-q'),qc=pvEl('p','ps3-qc','X · '+t('pvCont')),tl=pvEl('div','ps3-tl'),it=pvEl('div','ps3-tx','X');tl.appendChild(it);pc.appendChild(qc);pc.appendChild(tl);body.appendChild(pc);contTop=it.getBoundingClientRect().top-pc.getBoundingClientRect().top;body.removeChild(pc);}
    // kompakter Titel ab Seite 2
    const f=state.form,probe=pvEl('div','ps2-chead');probe.appendChild(pvTitleBar(null,99,99,true,f&&f.title));const rl=pvEl('div','ps2-rule');probe.appendChild(rl);root.insertBefore(probe,body);
    const chH=probe.getBoundingClientRect().height+parseFloat(getComputedStyle(rl).marginBottom||0);root.removeChild(probe);
    // Verteilen auf Seiten und Spalten
    const segH=(m,sg)=>sg.b<sg.a?m.headEnd+m.padB:(sg.head?m.itB[sg.b]:contTop+m.itB[sg.b]-m.itT[sg.a])+m.padB;
    const mkPage=top=>({top,cols:Array.from({length:NC},()=>[])});
    const colH=(P,ci)=>P.cols[ci].length?P.top+P.cols[ci].reduce((a,sg)=>a+segH(M[sg.qi],sg)+mb,0)-mb:P.top;
    const pages=[mkPage(hdrH)];let ci=0,cur=hdrH;
    const pg=()=>pages[pages.length-1],col=()=>pg().cols[ci];
    const next=()=>{if(ci<NC-1){ci++;}else{pages.push(mkPage(chH));ci=0;}cur=pg().top;};
    const put=(m,sg)=>{col().push(sg);cur+=segH(m,sg)+mb;};
    cards.forEach((c,qi)=>{
      const m=M[qi],n=c._items.length;
      if(!n){const sg={qi,head:true,a:0,b:-1};if(cur+segH(m,sg)>Hb&&col().length)next();put(m,sg);return;}
      let sg={qi,head:true,a:0,b:0};
      if(cur+segH(m,sg)>Hb&&col().length)next();
      for(let k=1;k<n;k++){
        const tryS={qi,head:sg.head,a:sg.a,b:k};
        if(cur+segH(m,tryS)>Hb){put(m,sg);next();sg={qi,head:false,a:k,b:k};}else sg=tryS;
      }
      put(m,sg);
    });
    // Fusszeile (QR-Code) muss auf die letzte Seite passen – sonst wandert der letzte Abschnitt mit auf eine neue Seite
    {const L=pg(),hMax=Math.max(...L.cols.map((_,k)=>colH(L,k)));
      if(hMax+footH>Hb){const lc=L.cols.map(x=>x.length).reduce((a,x,k)=>x?k:a,0),cnt=L.cols.reduce((a,x)=>a+x.length,0),P=mkPage(chH);
        if(cnt>1)P.cols[0].push(L.cols[lc].pop());pages.push(P);}}
    const n=pages.length,head=[...root.children].filter(e=>e!==body&&e!==foot);
    body.style.width='';root.textContent='';
    const segEl=sg=>{
      const c=cards[sg.qi],all=sg.head&&(c._items.length===0||(sg.a===0&&sg.b===c._items.length-1));
      if(all)return c;
      const k=pvEl('div','ps3-q'+(c._dep?' ps3-dep':'')+(sg.head?' ps3-cut-b':' ps3-cut-t'));
      if(sg.head)k.appendChild(c._top);else k.appendChild(pvEl('p','ps3-qc',c._title+' · '+t('pvCont')));
      if(sg.b>=sg.a){const tl=pvEl('div','ps3-tl');for(let x=sg.a;x<=sg.b;x++)tl.appendChild(c._items[x]);k.appendChild(tl);}
      return k;
    };
    pages.forEach((P,pi)=>{
      const page=pvEl('div','ps2-page');let tgt=page;
      if(sc!==1){const box=pvEl('div','ps2-fit1-box');tgt=pvEl('div','ps2-fit1-in');tgt.style.width='calc(100% / '+sc+')';tgt.style.transform='scale('+sc+')';box.appendChild(tgt);page.appendChild(box);
        box.style.height=Math.ceil(Math.max(...P.cols.map((_,k)=>colH(P,k)))*sc)+'px';}
      if(pi===0)head.forEach(e=>tgt.appendChild(e.classList.contains('ps2-title')&&n>1?pvTitleBar(e,1,n,false):e));
      else{const chd=pvEl('div','ps2-chead');chd.appendChild(pvTitleBar(null,pi+1,n,true,f&&f.title));chd.appendChild(pvEl('div','ps2-rule'));tgt.appendChild(chd);}
      if(P.cols.some(x=>x.length)){
        const b=pvEl('div','ps3-body'+(NC>1?' ps3-cols':''));
        if(NC>1)P.cols.forEach(segs=>{const cd=pvEl('div','ps3-col');segs.forEach(sg=>cd.appendChild(segEl(sg)));b.appendChild(cd);});
        else P.cols[0].forEach(sg=>b.appendChild(segEl(sg)));
        tgt.appendChild(b);
      }
      if(pi===n-1)page.appendChild(foot);
      root.appendChild(page);
    });
    host.remove();root.className=oldCls+' ps2-multi';root._pages=n;
    return root;
  }catch(e){return root;}
}
/* «Alles auf 1 Seite»: Kopf und Fragen werden (nach dichterer Darstellung) per Intervallhalbierung so gross wie möglich verkleinert; die Fusszeile mit QR-Code
   bleibt in Originalgrösse (scanbar). Unter PV_ONE_MIN bleibt das Blatt mehrseitig (root._oneFail). */
function pvFitOne(root,land){
  try{
    const mm=96/25.4,ios=pvIsIOS(),W=land?273:186,Hb=(land?180:266)*mm*(ios?0.86:1)*0.98;
    const foot=root.querySelector('.ps2-foot');if(!foot)return root;
    const oldCls=root.className,host=document.createElement('div');
    host.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden;width:'+W+'mm';
    root.className=oldCls.replace(/\bps2-(prev|print)\b/,'')+' ps2-measure';host.appendChild(root);document.body.appendChild(host);
    const done=()=>{root.className=oldCls;if(root.parentNode===host)host.removeChild(root);host.remove();};
    const bd=root.querySelector('.ps3-body');if(land&&bd)bd.classList.add('ps3-mc'); // Querformat: zwei Spalten
    const head=[...root.children].filter(e=>e!==foot),box=pvEl('div','ps2-fit1-box'),inn=pvEl('div','ps2-fit1-in');
    head.forEach(e=>inn.appendChild(e));box.appendChild(inn);root.insertBefore(box,foot);
    const avail=Hb-foot.getBoundingClientRect().height;
    const hAt=s=>{inn.style.transform='none';inn.style.width=s>=1?'100%':'calc(100% / '+s+')';return inn.getBoundingClientRect().height;};
    const unwrap=()=>{head.forEach(e=>root.insertBefore(e,box));root.removeChild(box);};
    const finish=(s,h)=>{inn.style.width=s>=1?'100%':'calc(100% / '+s+')';inn.style.transform=s<1?'scale('+s+')':'none';box.style.height=Math.ceil(h*s)+'px';root._fitScale=s;done();root.className=oldCls+' ps2-dense ps2-fit1';return root;};
    if(hAt(1)<=avail){unwrap();root._fitScale=1;done();return root;}
    root.classList.add('ps2-dense');
    if(hAt(1)<=avail)return finish(1,hAt(1));
    if(hAt(PV_ONE_MIN)*PV_ONE_MIN>avail){root.classList.remove('ps2-dense');if(bd)bd.classList.remove('ps3-mc');unwrap();done();root._oneFail=true;return pvPaginate(root,land,1);}
    let lo=PV_ONE_MIN,hi=1;for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(hAt(mid)*mid<=avail)lo=mid;else hi=mid;}
    const s=Math.floor(lo*1000)/1000;return finish(s,hAt(s));
  }catch(e){return root;}
}
function pvBuild(mode,forceLand){
  const f=state.form,R0=state.responses||[],R=pvFiltR(R0),land=forceLand!==undefined?forceLand:PV.land===null?false:PV.land;
  /* «Alles auf 1 Seite» ohne gewähltes Format: das Format mit dem grösseren Massstab (= lesbarere Schrift) wird gewählt. */
  if(PV.one&&PV.land===null&&forceLand===undefined){
    const a=pvBuild(mode,false);if(a._fitScale===1)return a;
    const b=pvBuild(mode,true),sc=r=>r._fitScale!==undefined?r._fitScale:(r._oneFail?0:1);
    return sc(b)>sc(a)?b:a;
  }
  const root=pvEl('div','ps2 ps3 '+(land?'ps2-land':'ps2-port')+(mode==='print'?' ps2-print':' ps2-prev'));
  const b=cleanBranding(f.branding);let logoImg=null;
  if(b){
    if(b.color){root.classList.add('ps2-branded');root.style.setProperty('--ps-accent',b.color);root.style.setProperty('--ps-on',brandOnAccent(b.color));root.style.setProperty('--ps-title',brandOnAccent(b.color)==='#FFFFFF'?b.color:'#1A1A1A');}
    if(b.logo){const row=pvEl('div','ps2-logo-row'),img=document.createElement('img');img.className='ps2-logo';img.alt='';root.style.setProperty('--ps-logo-h',Math.round((b.size||40)*1.2)+'px');img.src=b.logo;row.appendChild(img);root.appendChild(row);logoImg=img;}
  }
  if(!logoImg){const row=pvEl('div','ps2-logo-row'),wm=pvEl('span','ps2-wm','termin');wm.appendChild(pvEl('em',null,'suche'));wm.appendChild(pvEl('small',null,'.ch'));row.appendChild(wm);root.appendChild(row);}
  root._logo=logoImg;
  root.appendChild(pvEl('h1','ps2-title',f.title||''));
  const meta=pvEl('p','ps2-meta'),item=x=>{if(x)meta.appendChild(pvEl('span',null,x));};
  item(R.length!==R0.length?t('pvCountF',{n:R.length,m:R0.length}):t('pvCount',{n:R.length})); // seit 2.151.0: gefiltert «n von m»
  if(PV.subQ&&PV.subO){const q=pvSubQs().find(x=>x.id===PV.subQ),o=q&&q.options.find(x=>x.id===PV.subO);if(q&&o)item(t('pvSubMeta',{q:q.title,o:o.label||'?'}));}
  {const ds=R.map(r=>String(r.d||'')).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort();if(ds.length){const a=fmtDay(ds[0]),z=fmtDay(ds[ds.length-1]);item(a===z?t('pvOn',{d:a}):t('pvPeriod',{a,b:z}));}}
  {const n=new Date(),z=x=>String(x).padStart(2,'0');item(t('pvAsOf',{d:z(n.getDate())+'.'+z(n.getMonth()+1)+'.'+n.getFullYear()}));}
  root.appendChild(meta);
  if(f.desc){
    /* Beschreibung mit Formatierung (seit 2.122.0); sehr lange Texte werden gekürzt, damit der Kopf auf der ersten Seite Platz hat */
    const d=pvEl('p','ps2-desc ps3-desc'),MAXD=1200,txt=String(f.desc);
    if(window.TSU_RT&&TSU_RT.pack&&TSU_RT.render){const pk=TSU_RT.pack(txt,f.descFmt,MAXD);TSU_RT.render(d,pk.text,pk.fmt);if(txt.trim().length>MAXD)d.appendChild(document.createTextNode('…'));}
    else d.textContent=txt.length>MAXD?txt.slice(0,MAXD-1)+'…':txt;
    root.appendChild(d);
  }
  root.appendChild(pvEl('div','ps2-rule'));
  const body=pvEl('div','ps3-body'),lb=qLabels(f.questions);
  if(!R.length)body.appendChild(pvEl('p','ps3-empty',t('noResponses')));
  else f.questions.forEach((q,i)=>{if(!PV.hideQ.has(q.id))body.appendChild(pvCard(q,i,R,lb));}); // seit 2.151.0: ausgeblendete Fragen fehlen im Blatt
  root.appendChild(body);
  const foot=pvEl('div','ps2-foot'),left=pvEl('div','ps2-foot-l');
  left.appendChild(pvEl('p','ps2-status',state.closed?t('pvClosed'):t('pvOpen')));
  left.appendChild(pvEl('p','ps2-brand',t('footer').replace(/^terminsuche(?![.\w])/,'terminsuche.ch')));
  foot.appendChild(left);
  const url=state.closed?'':pvFormUrl(),qr=url?qrSvg(url):null;root._qrOk=!!qr;
  if(PV.qr&&qr){const box=pvEl('div','ps2-qr');qr.setAttribute('class','ps2-qr-svg');box.appendChild(qr);box.appendChild(pvEl('span','ps2-qr-cap',t('pvScan')));foot.appendChild(box);}
  root.appendChild(foot);
  if(PV.one)return pvFitOne(root,land);
  return pvPaginate(root,land,PV.scale/100);
}
/* ---------- Dialog ---------- */
function pvFit(){
  const st=$('pvStage'),fit=$('pvFit'),paper=$('pvPaper');if(!st||!fit||!paper||!paper.firstChild)return;
  const sheet=paper.firstChild,land=sheet.classList.contains('ps2-land'),mmPx=96/25.4,pageH=(land?210:297)*mmPx;
  const w=sheet.offsetWidth||1,sh=sheet.offsetHeight||1,cs=getComputedStyle(st),padX=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0),padY=(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0);
  const pages=paper.querySelectorAll('.ps2-page').length||Math.max(1,Math.ceil((sh-2)/pageH));
  const phone=!!(window.matchMedia&&matchMedia('(max-width:760px)').matches),rot=phone&&land&&pages===1&&innerHeight>innerWidth;
  st.classList.toggle('pv-rot',rot);
  const availW=Math.max(120,st.clientWidth-padX),maxH=phone?(rot?Math.min(innerHeight*0.64,640):Math.min(innerHeight*0.56,520)):st.clientHeight,availH=Math.max(120,maxH-padY);
  let s;
  if(rot){s=Math.min(1,availW/sh,availH/w);paper.style.transform='translateX('+(sh*s)+'px) rotate(90deg) scale('+s+')';fit.style.width=Math.round(sh*s)+'px';fit.style.height=Math.round(w*s)+'px';}
  else{s=Math.min(1,availW/w,availH/pageH);paper.style.transform='scale('+s+')';fit.style.width=Math.round(w*s)+'px';fit.style.height=Math.round(sh*s)+'px';}
  st.style.minHeight=phone?Math.ceil(parseFloat(fit.style.height)+padY)+'px':'';
  const pg=$('pvPages');
  if(pg){
    if(PV.one&&sheet._fitScale!==undefined&&sheet._fitScale<1){pg.textContent=t('pvOneInfo',{p:Math.round(sheet._fitScale*100)})+(sheet._fitScale<PV_ONE_WARN?' '+t('pvOneSmall'):'');}
    else if(PV.one&&sheet._oneFail)pg.textContent=t('pvOneFail')+' '+t('pvPages',{n:pages});
    else pg.textContent=pages>1?t('pvPages',{n:pages}):'';
  }
}
function pvRender(){
  const f=state.form,paper=$('pvPaper');if(!f||!paper)return;
  paper.textContent='';const sheet=pvBuild('preview');paper.appendChild(sheet);
  pvFltRender(); // seit 2.151.0
  const R=state.responses||[];
  $('pvTextsRow').hidden=!R.length||!f.questions.some(q=>!chartable(q)&&R.some(r=>depVisible(q,r.a)&&r.a[q.id]!==undefined&&r.a[q.id]!==''));
  const qrOk=!!sheet._qrOk;$('pvQrRow').hidden=!qrOk;
  const land=sheet.classList.contains('ps2-land');$('pvOrientL').checked=land;$('pvOrientP').checked=!land;
  $('pvTexts').checked=PV.texts;$('pvQr').checked=PV.qr;$('pvOne').checked=PV.one;
  {const sf=$('pvScale');sf.disabled=PV.one;
    if(PV.one)sf.value=String(Math.round((sheet._fitScale!==undefined?sheet._fitScale:1)*100));else if(document.activeElement!==sf)sf.value=String(PV.scale);}
  const hint=$('pvHint');hint.textContent=qrOk&&PV.qr?t('pvQrHint'):'';hint.hidden=!(qrOk&&PV.qr);
  pvFit();
}
function pvOpen(){
  const d=$('pvDlg');if(!state.form||!d)return;
  pvInit();
  PV.land=null;PV.texts=true;PV.qr=true;PV.one=false;PV.scale=100;PV._opener=document.activeElement;
  PV.hideQ=new Set();PV.from='';PV.to='';PV.optSort='in';PV.subQ='';PV.subO=''; // seit 2.151.0
  pvRender();
  if(typeof d.showModal==='function'){if(!d.open)d.showModal();}else d.setAttribute('open','');
  pvFit();
  if(typeof ResizeObserver==='function'&&!PV._obs){PV._obs=new ResizeObserver(()=>pvFit());PV._obs.observe($('pvStage'));}
  const b=$('pvPrint');if(b)b.focus();
}
function pvClose(){const d=$('pvDlg');if(d){if(d.close)d.close();else d.removeAttribute('open');}const o=PV._opener;PV._opener=null;if(o&&o.focus&&document.contains(o))o.focus();}
function pvPrint(){
  if(!state.form)return;
  const sheet=pvBuild('print');let host=document.getElementById('printSheet2');if(host)host.remove();
  host=document.createElement('div');host.id='printSheet2';host.className=sheet.classList.contains('ps2-land')?'ps2-land':'ps2-port';
  const ios=pvIsIOS();
  /* iOS: Die Druckvorschau entsteht asynchron aus der dann sichtbaren Seite und «afterprint» feuert sofort – das Blatt bleibt darum als Vollbild-Ebene
     mit Schliessen/Drucken-Leiste stehen, bis die Person sie schliesst (wie bei der Terminsuche). Andere Browser: Aufräumen nach dem Drucken. */
  const clean=()=>{document.body.classList.remove('print-sheet2','ps2-ios-on');host.remove();window.removeEventListener('afterprint',clean);};
  if(ios){
    const bar=pvEl('div','ps2-ios-bar'),bc=pvEl('button','btn',t('pvClose')),bp=pvEl('button','btn btn-accent',t('pvPrint'));
    bc.type='button';bp.type='button';bc.addEventListener('click',clean);bp.addEventListener('click',()=>window.print());bar.appendChild(bc);bar.appendChild(bp);host.appendChild(bar);
  }
  host.appendChild(sheet);
  const d=$('pvDlg');if(d&&d.open){if(d.close)d.close();else d.removeAttribute('open');}
  document.body.appendChild(host);document.body.classList.add('print-sheet2');
  if(ios){document.body.classList.add('ps2-ios-on');host.scrollTop=0;}else window.addEventListener('afterprint',clean);
  const imgs=[...sheet.querySelectorAll('img')].map(im=>im.decode?im.decode().catch(()=>{}):Promise.resolve());
  const go=()=>{if(ios)requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()));else window.print();};
  Promise.all(imgs).then(go,go); // Logo und Bildoptionen zuerst fertig laden, sonst fehlen sie im Ausdruck
}
function pvInit(){
  const d=$('pvDlg');if(!d||d._pvInit)return;d._pvInit=true;
  $('pvOrientL').addEventListener('change',()=>{PV.land=true;pvRender();});
  $('pvOrientP').addEventListener('change',()=>{PV.land=false;pvRender();});
  $('pvTexts').addEventListener('change',e=>{PV.texts=e.target.checked;pvRender();});
  $('pvQr').addEventListener('change',e=>{PV.qr=e.target.checked;pvRender();});
  $('pvOne').addEventListener('change',e=>{PV.one=e.target.checked;pvRender();});
  // Seit 2.151.0: Sortieren und Filtern
  $('pvFrom').addEventListener('change',e=>{PV.from=e.target.value;pvRender();});
  $('pvTo').addEventListener('change',e=>{PV.to=e.target.value;pvRender();});
  $('pvSubQ').addEventListener('change',e=>{PV.subQ=e.target.value;PV.subO='';pvRender();if(PV.subQ&&$('pvSubO'))$('pvSubO').focus();});
  $('pvSubO').addEventListener('change',e=>{PV.subO=e.target.value;pvRender();});
  $('pvOptSort').addEventListener('change',e=>{PV.optSort=e.target.value;pvRender();});
  $('pvQs').addEventListener('change',e=>{const x=e.target.closest('[data-pvq]');if(!x)return;const id=x.dataset.pvq;if(x.checked)PV.hideQ.delete(id);else PV.hideQ.add(id);pvRender();const n=[...$('pvQs').querySelectorAll('[data-pvq]')].find(y=>y.dataset.pvq===id);if(n)n.focus();});
  $('pvFReset').addEventListener('click',()=>{PV.hideQ=new Set();PV.from='';PV.to='';PV.optSort='in';PV.subQ='';PV.subO='';pvRender();$('pvFrom').focus();});
  const sf=$('pvScale');
  sf.addEventListener('input',()=>{const v=parseFloat(sf.value);if(isFinite(v)&&v>=30&&v<=200){PV.scale=Math.round(v);pvRender();}});
  sf.addEventListener('change',()=>{let v=parseFloat(sf.value);v=isFinite(v)?Math.min(200,Math.max(30,Math.round(v))):100;PV.scale=v;sf.value=String(v);pvRender();});
  $('pvPrint').addEventListener('click',pvPrint);$('pvCloseBtn').addEventListener('click',pvClose);
  d.addEventListener('click',e=>{if(e.target===d)pvClose();}); // Klick auf den Hintergrund schliesst
  d.addEventListener('cancel',e=>{e.preventDefault();pvClose();}); // Esc: Fokus zurück auf die Schaltfläche
  window.addEventListener('resize',()=>{if(d.open)pvFit();});
}
function exportPdf(){pvOpen();} // seit 2.123.0: Druckvorschau statt Tabellen-Ausdruck
$('btnExportPdf').addEventListener('click',exportPdf);

const safeName=s=>String(s||'Umfrage').replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,70)||'Umfrage';
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);}


/* =====================================================================
   FREIWILLIGES KONTO (Zero-Knowledge-Tresor)
   - Passwort → PBKDF2-SHA-256 (600 000 Runden) → 64 Byte:
       [0..31]  "auth" (nur zum Anmelden, Server speichert password_hash davon)
       [32..63] Schlüssel, der den Tresor-Schlüssel VK entschlüsselt
   - Wiederherstellungscode (20 Zufallsbytes, Base32) → HKDF → gleiche Aufteilung
   - Tresor = AES-256-GCM(VK, {forms:[…]}) → enthält die Admin-Links
   Der Server kennt weder Passwort noch VK noch Tresor-Inhalt.
   Angemeldet bleibt man nur im Arbeitsspeicher (kein Cookie, kein Storage).
   ===================================================================== */
const ACC_ITER=600000,VAULT_AAD=enc.encode('tsu1-vault'),WRAP_AAD=enc.encode('tsu1-wrap');
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(u){let bits=0,val=0,out='';for(const b of u){val=(val<<8)|b;bits+=8;while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5;}}if(bits>0)out+=B32[(val<<(5-bits))&31];return out;}
function b32dec(s){s=String(s).toUpperCase().replace(/[^A-Z2-7]/g,'');if(s.length!==32)throw new Error('codefmt');let bits=0,val=0;const out=[];for(const ch of s){val=(val<<5)|B32.indexOf(ch);bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8;}}return new Uint8Array(out);}
const fmtCode=c=>c.match(/.{1,4}/g).join('-');
async function pwBits(pw,saltB64){
  const base=await crypto.subtle.importKey('raw',enc.encode(pw.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64u.dec(saltB64),iterations:ACC_ITER},base,512));
}
async function recBits(code,user){
  const base=await crypto.subtle.importKey('raw',b32dec(code),'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:enc.encode('tsu1-rec:'+user),info:enc.encode('tsu1-recovery')},base,512));
}
async function splitBits(bits){return {auth:b64u.enc(bits.slice(0,32)),kek:await importAes(bits.slice(32,64))};}
async function wrapKey(kek,raw){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:WRAP_AAD},kek,raw));const o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);return b64u.enc(o);}
async function unwrapKey(kek,blob){const d=b64u.dec(blob);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:WRAP_AAD},kek,d.slice(12)));}
const normUser=u=>String(u||'').trim().toLowerCase();
const validUser=u=>/^[a-z0-9._-]{3,40}$/.test(u);
const validEmail=u=>u.length<=254&&/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(u);
const validLogin=u=>validUser(u)||validEmail(u);
/* BACKWARD COMPATIBILITY (Tresor-Schema): Einträge ohne «kind» sind Umfragen (Admin-Link mit
   drei Teilen K.D.TOKEN). Seit 2.2.0 gibt es zusätzlich kind:'termin' (Terminsuche, Admin-Link
   mit zwei Teilen KEY.TOKEN, d bleibt leer). Ältere Tresore werden unverändert gelesen. */
function cleanForms(list){return (Array.isArray(list)?list:[]).filter(e=>e&&typeof e.id==='string'&&/^[A-Za-z0-9_-]{16,32}$/.test(e.id)&&typeof e.k==='string'&&typeof e.tok==='string'&&(e.kind==='termin'||typeof e.d==='string')).map(e=>{const o={id:e.id,title:String(e.title||''),k:e.k,d:typeof e.d==='string'?e.d:'',tok:e.tok,created:+e.created||0,exp:+e.exp||0};if(e.kind==='termin')o.kind='termin';if(e.added)o.added=1;return o;});}
/* Seit 2.46.0: optionale Tresorfelder «ecdh» (Schlüsselpaar des Kontos für Organisations-Teams) und «org» (Organisation + Organisationsschlüssel des Admins) */
function cleanEcdh(x){return x&&typeof x==='object'&&typeof x.pub==='string'&&/^[A-Za-z0-9_-]{80,120}$/.test(x.pub)&&typeof x.priv==='string'&&/^[A-Za-z0-9_-]{100,260}$/.test(x.priv)?{pub:x.pub,priv:x.priv}:null;}
/* Seit 2.89.3 (BACKWARD COMPATIBILITY): optionale persönliche Team-Reihenfolge {orgId:[teamId,…]} im Konto-Tresor; fehlt sie, bleibt alles wie bisher. */
function cleanTord(x){if(!x||typeof x!=='object'||Array.isArray(x))return null;const o={};let n=0;for(const k of Object.keys(x)){if(n>=20)break;if(!/^[A-Za-z0-9_-]{16}$/.test(k)||!Array.isArray(x[k]))continue;const a=x[k].filter(i=>typeof i==='string'&&/^[A-Za-z0-9_-]{4,32}$/.test(i)).slice(0,100);if(a.length){o[k]=a;n++;}}return n?o:null;}
/* Seit 2.114.0 (BACKWARD COMPATIBILITY): optionales Tresorfeld «tour» = zuletzt abgeschlossene/übersprungene Version der Dashboard-Einführung (Ganzzahl 1–99). Fehlt es, gilt 0 (noch nie gesehen). */
function cleanTour(x){return Number.isInteger(x)&&x>0&&x<100?x:0;}
/* Seit 2.133.0 (BACKWARD COMPATIBILITY): optionales Tresorfeld «pkq» = Einladung «Passkey einrichten» wurde gezeigt (1). Fehlt es, gilt 0 (noch nie gezeigt). */
function cleanPkq(x){return x===1?1:0;}
function cleanOrgRef(x){return x&&typeof x==='object'&&typeof x.id==='string'&&/^[A-Za-z0-9_-]{16}$/.test(x.id)&&typeof x.ok==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x.ok)?{id:x.id,ok:x.ok}:null;}
async function openVault(vkRaw,blob){const vk=await importAes(vkRaw);const v=await aesDecrypt(vk,blob,VAULT_AAD);return {vk,vkRaw,forms:cleanForms(v&&v.forms),brand:cleanBranding(v&&v.brand),lic:v&&typeof v.lic==='string'&&/^[A-Za-z0-9 -]{0,40}$/.test(v.lic)?v.lic:'',adm:cleanAdm(v&&v.adm),ecdh:cleanEcdh(v&&v.ecdh),org:cleanOrgRef(v&&v.org),tord:cleanTord(v&&v.tord),drafts:drClean(v&&v.drafts),tour:cleanTour(v&&v.tour),pkq:cleanPkq(v&&v.pkq)};}
/* Seit 2.128.0 (BACKWARD COMPATIBILITY): optionales Tresorfeld «adm» = Verwaltungscode der Lizenz (wie «lic» nur im verschlüsselten Tresor). Fehlt es, gilt ''. */
function cleanAdm(x){return typeof x==='string'&&/^[A-Za-z0-9 -]{0,40}$/.test(x)?x:'';}
/* Seit 2.44.0: zusätzliche, optionale Tresor-Felder «brand» (Standard-Branding) und «lic» (Lizenzschlüssel) */
async function sealVault(vk,forms,pr){const o={v:1,forms};if(pr&&pr.brand)o.brand=pr.brand;if(pr&&pr.lic)o.lic=pr.lic;if(pr&&cleanAdm(pr.adm))o.adm=cleanAdm(pr.adm);if(pr&&pr.ecdh)o.ecdh=pr.ecdh;if(pr&&pr.org)o.org=pr.org;if(pr&&pr.tord)o.tord=pr.tord;if(pr&&pr.drafts&&pr.drafts.length)o.drafts=pr.drafts;if(pr&&cleanTour(pr.tour))o.tour=cleanTour(pr.tour);if(pr&&cleanPkq(pr.pkq))o.pkq=cleanPkq(pr.pkq);return aesEncrypt(vk,o,VAULT_AAD);}
const adminUrl=e=>e.kind==='termin'?pollBase()+'?p='+e.id+'#'+e.k+'.'+e.tok:formUrl(e.id)+'#'+e.k+'.'+e.d+'.'+e.tok;

/* Zweiter Anmelde-Schritt, falls der Server 2FA verlangt (Dialog aus mfa.js). Antwort mit «mfa:true» → endgültige Antwort inkl. Token. */
const MFA_HOST={accountUrl:()=>location.origin+TSU.routes.account,lang:()=>lang,post:(a,b)=>api(a,{body:b}),user:()=>state.acc?state.acc.user:'',auth:()=>state.acc?state.acc.auth:'',tok:()=>MFA.tok,
  setTok:t=>{MFA.tok=t;if(state.acc)MFA.user=state.acc.user;sessSave();},toast:m=>toast(m),
  changed:()=>{if(window.TSU_ORG&&state.acc){state.orgMounted='';mountOrg();}}}; // Pflicht-2FA der Organisation: Ansicht neu laden
async function mfaStep(j,creds,kind){
  if(!j||!j.mfa)return j;
  if(!window.TSU_MFA)throw new ApiError('network',0);
  const r=await TSU_MFA.challenge(MFA_HOST,j,creds,kind);
  MFA.user=creds.user;MFA.tok=r.mfaTok||'';
  return r;
}
/* ===================== Passkey-Anmeldung ohne Passwort (seit 2.133.0; Skript: passkey.js) =====================
   Anmelden mit Passkey ergibt denselben Zustand wie eine Passwort-Anmeldung (Benutzername, Anmelde-Nachweis, Tresor-Schlüssel, Sitzungs-Token).
   Ohne passkey.js (Cache) fehlen nur der Knopf, der Bereich in «Mein Konto» und die Einladung; alles andere bleibt unverändert. */
const PK_HOST={lang:()=>lang,user:()=>state.acc?state.acc.user:'',auth:()=>state.acc?state.acc.auth:'',vkRaw:()=>state.acc?state.acc.vkRaw:null,
  tok:()=>state.acc&&MFA.user===state.acc.user?MFA.tok:'',setTok:t=>{MFA.tok=t;if(state.acc)MFA.user=state.acc.user;sessSave();},
  post:(a,b)=>api(a,{body:b}),toast:m=>toast(m),
  markSeen:()=>{const a=state.acc;if(!a||a.pkq)return;a.pkq=1;accUpdate(null,()=>({pkq:1})).catch(()=>{});}, // Vermerk verschlüsselt im Tresor (kontoweit, kein Cookie)
  mfaReload:()=>{state.mfaMounted='';mountMfa();}};
function pkSyncLater(j){if(j&&j.pk)setTimeout(()=>{if(window.TSU_PK&&state.acc)TSU_PK.sync(PK_HOST,j).catch(()=>{});},0);}
/** Feld «pkAuth» für Passwortwechsel und Zurücksetzen: Der Server übernimmt es nur, wenn das Konto Passkeys hat (sonst ignoriert). */
async function pkAuthField(vkRaw,user,auth){if(!window.TSU_PK||!vkRaw)return {};try{return {pkAuth:await TSU_PK.authBlob(vkRaw,user,auth)};}catch(e){return {};}}
async function pkLogin(b){
  if(b.disabled)return;b.disabled=true;b.setAttribute('aria-busy','true');
  try{
    const r=await TSU_PK.login(PK_HOST),j=r.j,v=await openVault(r.vkRaw,j.vault);
    MFA.user=r.user;MFA.tok=j.mfaTok||'';
    state.acc={user:r.user,auth:r.auth,vk:v.vk,vkRaw:r.vkRaw,rev:j.rev,forms:v.forms,brand:v.brand,lic:v.lic,adm:v.adm,ecdh:v.ecdh,org:v.org,tord:v.tord,drafts:v.drafts,tour:v.tour,pkq:v.pkq,pkN:+j.pk||0,type:(j.type==='mail'||j.type==='comfort')?'mail':'zk',comfort:j.type==='comfort',verified:!!j.verified};
    $('lPw').value='';await afterLogin();
  }catch(e){
    const c=e&&(e.code||e.name);
    toast(['pk_noprf','pk_stale','pk_unsupported','pk_org_denied','forbidden','NotAllowedError','AbortError','InvalidStateError','SecurityError'].includes(c)?TSU_PK.errText(PK_HOST,e):errMsg(e));
  }finally{b.disabled=false;b.removeAttribute('aria-busy');}
}
function pkInit(){if(window.TSU_PK&&!state.pkBtn&&$('formLogin'))state.pkBtn=TSU_PK.loginButton(PK_HOST,$('formLogin'),pkLogin)||true;}
document.addEventListener('tsu-pk-ready',()=>{pkInit();if(state.view==='account')renderAccount();});
function mountPk(){
  if(!window.TSU_PK||!state.acc||!$('pkRoot'))return;
  if(state.pkMounted===state.acc.user)return;
  state.pkMounted=state.acc.user;TSU_PK.mount(PK_HOST,$('pkRoot'));
}
/** Einmalige Einladung «Passkey einrichten»: nach dem Erstellen eines Kontos (erster Besuch im Dashboard) und für bestehende Konten ohne Passkey
    beim nächsten Login. Nicht während der Einführung (danach über deren Ende), nicht bei Einladungen, #mfa/#org/#join oder offenem Dialog. */
function pkAsk(delay){
  const a=state.acc;if(!a||state.pkAsked||a.pkq||a.pkN||!window.TSU_PK||!TSU_PK.supported())return;
  setTimeout(()=>{
    if(state.acc!==a||state.pkAsked||a.pkq||state.view!=='account'||$('accIn').hidden||state.demoDash)return;
    if((window.TSU_TOUR&&TSU_TOUR.active())||document.querySelector('dialog[open]'))return;
    if((window.TSU_ORG&&TSU_ORG.inviteNote(ORG_HOST))||/^#(mfa|org=|join=)/.test(location.hash))return;
    state.pkAsked=true;
    TSU_PK.offer(PK_HOST).then(ok=>{if(ok&&state.acc===a){a.pkN=(a.pkN||0)+1;state.pkMounted='';mountPk();}});
  },delay||1100);
}
async function accLogin(user,pw){
  const {salt}=await api('acc_salt',{body:{user}});
  const {auth,kek}=await splitBits(await pwBits(pw,salt));
  const j=await mfaStep(await api('acc_login',{body:{user,auth}}),{user,auth},'pw');
  const vkRaw=await unwrapKey(kek,j.wrapped);const v=await openVault(vkRaw,j.vault);
  pkSyncLater(j); // seit 2.133.0: Block «a» der Passkeys prüfen/erneuern (nach dem Setzen von state.acc)
  state.acc={user,auth,vk:v.vk,vkRaw,rev:j.rev,forms:v.forms,brand:v.brand,lic:v.lic,adm:v.adm,ecdh:v.ecdh,org:v.org,tord:v.tord,drafts:v.drafts,tour:v.tour,pkq:v.pkq,pkN:+j.pk||0,type:(j.type==='mail'||j.type==='comfort')?'mail':'zk',comfort:j.type==='comfort',verified:!!j.verified};
}
async function accRegister(user,pw,type,comfort,mailProof){
  const salt=b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
  const {auth,kek}=await splitBits(await pwBits(pw,salt));
  const vkRaw=crypto.getRandomValues(new Uint8Array(32));
  const code=b32enc(crypto.getRandomValues(new Uint8Array(20)));
  const rec=await splitBits(await recBits(code,user));
  const vk=await importAes(vkRaw);
  const body={user,salt,auth,authRec:rec.auth,wrappedPw:await wrapKey(kek,vkRaw),wrappedRec:await wrapKey(rec.kek,vkRaw),vault:await sealVault(vk,[])};
  /* KONTO MIT E-MAIL («Schlüssel-Mail»): Der Wiederherstellungscode geht einmal zum
     Versand an den Server, wird dort aber nicht gespeichert (nur der Prüfwert authRec
     als password_hash und der damit verschlüsselte Tresor-Schlüssel – wie ohne E-Mail). */
  if(type==='mail'){body.type='mail';body.code=code;body.lang=lang;if(comfort)body.comfort=true;if(mailProof)body.mailProof=mailProof;} // Seit 2.13.0: Komfort-Konto (Reset-Link per E-Mail). Seit 2.144.0: Nachweis der bestätigten Adresse
  const j=await api('acc_register',{body});
  state.acc={user,auth,vk,vkRaw,rev:j.rev,forms:[],brand:null,lic:'',ecdh:null,org:null,tord:null,drafts:[],pkq:0,pkN:0,type:type==='mail'?'mail':'zk',comfort:!!(type==='mail'&&comfort),verified:!!j.verified};
  return code;
}
async function accRecover(user,code,newPw){
  const rec=await splitBits(await recBits(code,user));
  const j=await mfaStep(await api('acc_recover',{body:{user,authRec:rec.auth}}),{user,authRec:rec.auth},'rec');
  const vkRaw=await unwrapKey(rec.kek,j.wrapped);
  const newSalt=b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
  const nw=await splitBits(await pwBits(newPw,newSalt));
  await api('acc_reset',{body:Object.assign({user,authRec:rec.auth,newSalt,newAuth:nw.auth,newWrappedPw:await wrapKey(nw.kek,vkRaw)},await pkAuthField(vkRaw,user,nw.auth))});
  const v=await openVault(vkRaw,j.vault);
  state.acc={user,auth:nw.auth,vk:v.vk,vkRaw,rev:j.rev,forms:v.forms,brand:v.brand,lic:v.lic,adm:v.adm,ecdh:v.ecdh,org:v.org,tord:v.tord,drafts:v.drafts,tour:v.tour,pkq:v.pkq,pkN:+j.pk||0,type:validEmail(user)?'mail':'zk',comfort:j.type==='comfort',verified:validEmail(user)};
}
/* Tresor ändern; bei gleichzeitiger Änderung (z. B. zweiter Tab) wird mit dem Serverstand zusammengeführt. */
async function accUpdate(fn,pf){
  const a=state.acc;if(!a)throw new Error('noacc');
  for(let attempt=0;attempt<3;attempt++){
    const forms=cleanForms(fn?fn(a.forms.slice()):a.forms.slice());
    const cur={brand:a.brand||null,lic:a.lic||'',adm:a.adm||'',ecdh:a.ecdh||null,org:a.org||null,tord:a.tord||null,drafts:a.drafts||[],tour:a.tour||0,pkq:a.pkq||0};const pr=pf?Object.assign({},cur,pf(cur)):cur;
    try{
      const j=await api('acc_save',{body:{user:a.user,auth:a.auth,vault:await sealVault(a.vk,forms,pr),rev:a.rev}});
      a.rev=j.rev;a.forms=forms;a.brand=pr.brand||null;a.lic=pr.lic||'';a.adm=cleanAdm(pr.adm);a.ecdh=cleanEcdh(pr.ecdh);a.org=cleanOrgRef(pr.org);a.tord=cleanTord(pr.tord);a.drafts=drClean(pr.drafts);a.tour=cleanTour(pr.tour);a.pkq=cleanPkq(pr.pkq);return;
    }catch(e){
      if(e.code!=='conflict'||!e.data)throw e;
      const v=await aesDecrypt(a.vk,e.data.vault,VAULT_AAD);a.forms=cleanForms(v&&v.forms);a.brand=cleanBranding(v&&v.brand);a.lic=v&&typeof v.lic==='string'?v.lic:'';a.adm=cleanAdm(v&&v.adm);a.ecdh=cleanEcdh(v&&v.ecdh);a.org=cleanOrgRef(v&&v.org);a.tord=cleanTord(v&&v.tord);a.drafts=drClean(v&&v.drafts);a.tour=cleanTour(v&&v.tour);a.pkq=cleanPkq(v&&v.pkq);a.rev=e.data.rev;
    }
  }
  throw new ApiError('conflict',409);
}
/* Seit 2.43.0 – Anmeldung pro Browser-Tab: Benutzername, Anmelde-Nachweis und Tresor-Schlüssel stehen bis zum Schliessen des Tabs
   (max. 8 Stunden) im sessionStorage, damit ein Seitenwechsel (z. B. zur Terminsuche) nicht abmeldet. Nie das Passwort, nie ein Cookie.
   Gleiches Format wie termin.js («tsu_acc_sess»). Abmelden, Konto löschen und Ablauf entfernen den Eintrag. */
const ACC_SESS='tsu_acc_sess',ACC_SESS_MAX=8*3600*1000;
function sessSave(){const a=state.acc;if(!a||!a.vkRaw)return;try{sessionStorage.setItem(ACC_SESS,JSON.stringify({u:a.user,a:a.auth,v:b64u.enc(a.vkRaw),t:Date.now(),m:MFA.user===a.user?MFA.tok:''}));}catch(e){}}
function sessClear(){MFA.user='';MFA.tok='';try{sessionStorage.removeItem(ACC_SESS);}catch(e){}}
async function sessRestore(){
  let s=null;try{s=JSON.parse(sessionStorage.getItem(ACC_SESS)||'null');}catch(e){}
  if(!s||typeof s.u!=='string'||typeof s.a!=='string'||typeof s.v!=='string'||Date.now()-(+s.t||0)>=ACC_SESS_MAX){if(s)sessClear();return false;}
  try{
    const vkRaw=b64u.dec(s.v);if(vkRaw.length!==32)throw new Error('key');
    MFA.user=s.u;MFA.tok=typeof s.m==='string'?s.m:'';
    const j=await api('acc_login',{body:{user:s.u,auth:s.a}});
    if(j.mfa){sessClear();return false;} // Token abgelaufen/fehlt: neu anmelden
    const v=await openVault(vkRaw,j.vault);
    pkSyncLater(j);
    state.acc={user:s.u,auth:s.a,vk:v.vk,vkRaw,rev:j.rev,forms:v.forms,brand:v.brand,lic:v.lic,adm:v.adm,ecdh:v.ecdh,org:v.org,tord:v.tord,drafts:v.drafts,tour:v.tour,pkq:v.pkq,pkN:+j.pk||0,type:(j.type==='mail'||j.type==='comfort')?'mail':'zk',comfort:j.type==='comfort',verified:!!j.verified};
    return true;
  }catch(e){if(e&&(e.code==='forbidden'||e.code==='not_found'||e.name==='OperationError'||e.message==='key'))sessClear();return false;}
}
async function accAddEntry(entry){
  await accUpdate(fs=>{const rest=fs.filter(e=>e.id!==entry.id);return [entry,...rest];});
}
/* Seit 2.139.3 (SICHERHEIT): Per Admin-Link (Feld «Hinzufügen», #add=, nach der Anmeldung) übernommene Einträge ersetzen einen bereits gespeicherten
   Eintrag derselben Umfrage nie stillschweigend: gleicher Link → nichts ändern; anderer Link → Rückfrage im Design (Standard: behalten).
   Liefert 'added' | 'same' | 'kept'. BACKWARD COMPATIBILITY: Einträge beim Erstellen (accAddEntry) unverändert. */
async function accAddLinked(entry){
  const ex=((state.acc&&state.acc.forms)||[]).find(e=>e&&e.id===entry.id);
  if(ex){
    if(String(ex.tok||'')===String(entry.tok||'')&&String(ex.k||'')===String(entry.k||'')&&String(ex.d||'')===String(entry.d||''))return 'same';
    if(!await TSU_CONFIRM(t('addReplaceQ',{title:ex.title||entry.title||''}),{ok:t('addReplaceOk'),danger:false}))return 'kept';
  }
  await accAddEntry(entry);return 'added';
}

/* --- Oberfläche --- */
function renderAccBtn(){if(state.acc)sessSave();if(window.TSU_DRAFTS&&state.view==='builder'){TSU_DRAFTS.paint(DR_HOST);if(!state.dirty)TSU_DRAFTS.resume(DR_HOST);} // seit 2.99.0: Entwürfe aus dem Konto nach Anmeldung/Wiederherstellung
  const b=$('accBtn');b.innerHTML=state.acc?'<span class="tsi tsi-user" aria-hidden="true"></span> '+esc(state.acc.user):esc(t('accBtn'));b.title=state.acc?t('myAccount'):t('accBtn');if(window.TSU_HDR_MENU_SYNC)TSU_HDR_MENU_SYNC();}
function setAccTab(tab){
  state.accTab=tab;
  [['login','accTabLogin','formLogin'],['reg','accTabReg','formReg'],['rec','accTabRec','formRec'],['rec','accTabRec','formResetMail'],['rec','accTabRec','formDelMail']].forEach(([k,b,f])=>{$(b).setAttribute('aria-selected',String(k===tab));$(f).hidden=k!==tab;});
  if(!(state.features&&state.features.mail))$('formDelMail').hidden=true; // seit 2.140.0
}
/* ===================== Organisation (seit 2.46.0) – Anbindung an org.js ===================== */
/* Seit 2.145.0: Slider «Sicherheitsstufe» nur noch als Option am Formularende (Hinweis darüber). de/ch hier, alle Sprachen auch in media/i18n/survey.<Sprache>.json */
Object.assign(I18N.de, {"nerdTitle": "Für Privacy-Nerds: Sicherheitsstufe ändern", "comfortHintOn": "Passwort-Reset per E-Mail: Dein Schlüssel liegt dafür verschlüsselt bei uns. Mehr Schutz findest du unten bei «Für Privacy-Nerds».", "comfortHintMax": "Maximaler Schutz: Wir speichern deinen Schlüssel nicht. Ein Passwort-Reset per E-Mail-Link ist dann nicht möglich."});
Object.assign(I18N.ch, {"nerdTitle": "Für Privacy-Nerds: Sicherheitsstuefe ändere", "comfortHintOn": "Passwort-Reset per E-Mail: Din Schlüssel liit dafür verschlüsslet bi eus. Meh Schutz findsch unde bi «Für Privacy-Nerds».", "comfortHintMax": "Maximale Schutz: Mir speicheret din Schlüssel nöd. En Passwort-Reset per E-Mail-Link isch denn nöd möglich."});
const ORG_HOST={lang:()=>lang,mailOk:()=>!!(state.features&&state.features.mail),user:()=>state.acc?state.acc.user:'',auth:()=>state.acc?state.acc.auth:'',post:(a,b)=>api(a,{body:b}),
  getPrefs:async()=>state.acc?{ecdh:state.acc.ecdh||null,org:state.acc.org||null,tord:state.acc.tord||null,lic:state.acc.lic||'',adm:state.acc.adm||''}:{}, // seit 2.128.0: adm (Verwaltungscode, nur lesen)
  setPrefs:fn=>accUpdate(null,p=>{const r=fn(p)||{};return {ecdh:r.ecdh||null,org:r.org||null,tord:r.tord||null};}),
  toast:m=>toast(m),adminUrl:e=>adminUrl(e),entryFromLink:async text=>{const l=parseAdminLink(text);return l?entryFromLink(l):null;},
  accountUrl:()=>location.origin+TSU.routes.account,orgChanged:()=>orgSwitched(),
  startCreate:k=>{const u=TSU.routes[k==='termin'?'termin':'survey'];location.href=u+(u.includes('?')?'&':'?')+'mode=create';}};

/* ===================== Organisation: Vorlagen, Logo und Farbe aus Organisation/Team/Ordner (seit 2.66.0) =====================
   Die Vorgaben stammen aus den Tresoren der Organisation (org.js, im Browser entschlüsselt): Vorlagen der Organisation und des Teams erscheinen in der
   Vorlagenliste; wird die Erstellung aus einem Ordner der Team-Ablage gestartet, gelten dessen Vorlage, Logo und Farbe, und die fertige Umfrage wird
   automatisch dort abgelegt. Ein Organisations-Konto mit aktiver Lizenz schaltet Branding und Vorlagen frei (wie die Team-Verbindung).
   BACKWARD COMPATIBILITY: ohne Organisation/Konto bleibt alles unverändert; es werden keine Daten an den Server gesendet, die nicht schon bisher gesendet wurden. */
let ORGT=null,ORG_TPLS=[];
function orgTplLabel(x){return x.src==='org'?t('orgTplO')+x.n:t('orgTplT')+(x.multi?x.team+': ':'')+x.n;}
function orgTargetsRender(){
  const row=$('orgTplRow'),sel=$('orgTplTarget');if(!row||!sel)return;
  const tg=(ORGT&&ORGT.targets)||[];row.hidden=!tg.length;
  const keep=sel.value;sel.innerHTML=tg.map(x=>x.k==='org'?'<option value="o">'+esc(t('orgTplTargetO'))+'</option>':'<option value="t:'+esc(x.id)+'">'+esc(t('orgTplTargetT').replace('{t}',x.name))+'</option>').join('');
  if([...sel.options].some(o=>o.value===keep))sel.value=keep;
}
function orgApplyCtx(){
  const o=ORGT;if(!o)return;
  const note=$('orgCtx');
  const useBrand=b=>{PRO.color=b.color||'';PRO.colorSet=!!b.color;PRO.logo=b.logo||'';PRO.logoSize=b.size||0;PRO.fromAcc=false;PRO.fromOrg=true;if($('proColor')&&b.color)$('proColor').value=b.color;proRender();};
  if(o.ctx){
    useBrand(o.ctx.brand);
    if(o.ctx.tpl)tplLoad(o.ctx.tpl);
    if(note){note.textContent=t(o.ctx.folderId?'orgCtx':'orgCtx0').replace('{t}',o.ctx.teamName).replace('{f}',o.ctx.folderName);note.hidden=false;}
  }else{
    if(note)note.hidden=true;
    if(o.defBrand&&!PRO.colorSet&&!PRO.logo)useBrand(o.defBrand); // einziges Team: dessen Vorgaben als Standard (ein persönlicher Standard aus dem Konto hat Vorrang)
  }
}
/* Seit 2.68.0: Organisation gewechselt (Umschalter / Beitritt / Austritt): Premium, Branding und Vorlagen der vorigen Organisation verwerfen und die neue laden. */
function orgSwitched(){
  if(PRO.fromOrg){PRO.color='';PRO.colorSet=false;PRO.logo='';PRO.logoSize=0;PRO.fromOrg=false;if($('proColor'))$('proColor').value='#5b43e8';}
  ORGT=null;PRO.orgOk=false;ORG_TPLS=[];
  const n=$('orgCtx');if(n)n.hidden=true;
  proRender();tplRender();orgTargetsRender();
  orgToolInit();
}
async function orgToolInit(){
  if(!(state.acc&&state.acc.user))return;
  if(!window.TSU_ORG){document.addEventListener('tsu-org-ready',()=>orgToolInit(),{once:true});return;}
  let r=null;try{r=await TSU_ORG.toolInit(ORG_HOST,'survey');}catch(e){}
  if(!r)return;
  const prev=ORGT;ORGT=r;if(prev&&prev.filed)ORGT.filed=true;
  PRO.orgOk=!!r.orgOk;ORG_TPLS=r.templates||[];
  if($('orgPick'))TSU_ORG.picker(ORG_HOST,$('orgPick')); // seit 2.68.0: Organisation wählbar (nur bei mehreren)
  orgTargetsRender();proRender();tplRender();
  if(!prev||r.ctx)orgApplyCtx();
}
async function orgFileEntry(entry){
  const c=ORGT&&ORGT.ctx;if(!c||!entry)return;
  try{await TSU_ORG.fileEntry(ORG_HOST,c,entry);ORGT.filed=true;ORGT.ctx=null;toast(t('orgFiled').replace('{t}',c.teamName));}
  catch(e){toast(t('orgFiledFail'));}
}
async function orgTplSave(){
  if(!window.TSU_ORG||!ORGT)return;
  const name=$('tplName').value.trim().slice(0,60);if(!name){$('tplName').focus();return toast(t('tplNameReq'));}
  const d=tplDraftCopy();if(!d.questions.length)return toast(t('tplNoQ'));
  const v=$('orgTplTarget').value,target=v==='o'?{k:'org'}:{k:'team',id:v.slice(2)};
  try{await TSU_ORG.saveTemplate(ORG_HOST,target,name,d);$('tplName').value='';toast(t('orgTplSaved'));await orgToolInit();}
  catch(e){toast(t('orgTplErr'));}
}
function mountOrg(){
  if(!window.TSU_ORG||!$('orgRoot')||!state.acc)return;
  if(state.orgMounted===state.acc.user)return;
  state.orgMounted=state.acc.user;TSU_ORG.mount(ORG_HOST,$('orgRoot'));
}
function mountMfa(){
  if(!window.TSU_MFA||!$('mfaRoot')||!state.acc)return;
  if(state.mfaMounted===state.acc.user)return;
  state.mfaMounted=state.acc.user;TSU_MFA.mount(MFA_HOST,$('mfaRoot'));
}
/* Seit 2.89.6: Ablage in Team/Ordner auch in der Admin-Ansicht bestehender Umfragen (Ablegen/Verschieben).
   BACKWARD COMPATIBILITY: nur Anzeige; ohne Organisationskonto bleibt der Bereich verborgen, Daten/API unverändert. */
function orgAdminBox(){
  if(state.demo){const h=$('orgSaveA');if(h){h.hidden=true;h.textContent='';}state.orgAdminUser='';return;} // seit 2.116.0: im Beispiel der Einführung keine echte Team-Ablage (alle sehen dasselbe)
  const host=$('orgSaveA');if(!host||!window.TSU_ORG||!state.acc||!state.fragParts||!state.form)return;
  if(state.orgAdminUser===state.acc.user+'|'+state.id)return;state.orgAdminUser=state.acc.user+'|'+state.id;
  const box=TSU_ORG.saveBox(ORG_HOST,host,()=>{const [k,d,tok]=state.fragParts;return tok?{id:state.id,title:state.form.title,k,d,tok,created:Date.now(),exp:state.expiresAt}:null;});
  box.refresh();
}
function orgSaveRefresh(){
  if(!window.TSU_ORG||!state.acc||!$('orgSaveS')||(ORGT&&ORGT.filed))return;
  if(!state.orgSaveBox)state.orgSaveBox=TSU_ORG.saveBox(ORG_HOST,$('orgSaveS'),()=>state.lastEntry);
  state.orgSaveBox.refresh();
}
document.addEventListener('tsu-org-ready',()=>{if(state.view==='account')renderAccount();});
document.addEventListener('tsu-mfa-ready',()=>{if(state.view==='account')renderAccount();});
function renderAccount(){
  renderAccBtn();
  const a=state.acc;
  {const io=$('orgInvOut');if(io){const on=!a&&window.TSU_ORG&&TSU_ORG.inviteNote(ORG_HOST);io.hidden=!on;if(on){/* seit 2.83.1: auffällige Einladungskarte mit zwei Schritten */const c=TSU_ORG.inviteCard(ORG_HOST);io.textContent='';const h=document.createElement('strong');h.className='inv-h';h.textContent=c.h;const pp=document.createElement('p');pp.textContent=c.p;const ol=document.createElement('ol');c.steps.forEach(st=>{const li=document.createElement('li');const b=document.createElement('b');b.textContent=st[0];li.append(b,document.createTextNode(st[1]));ol.append(li)});io.append(h,pp,ol)}
    /* Seit 2.67.4 – Einladungslink (Team/Organisation): Eingeladene haben meist noch kein Konto → direkt «Konto erstellen». Nur einmal pro Einladung, danach bleibt die Wahl des Nutzers (Anmelden) bestehen. */
    if(on&&!state.invTabDone&&!state.recCode&&!state.keyLink){state.invTabDone=true;state.accTab='reg';}}}
  if(!a){state.orgMounted='';state.mfaMounted='';state.pkMounted='';state.pkAsked=false;state.accDash='';state.accVis='';state.invDashDone=false;state.tourAuto=false;if(window.TSU_TOUR&&TSU_TOUR.active())TSU_TOUR.stop();}
  const kl=state.keyLink&&!a;
  $('keyPanel').hidden=!kl;
  $('accRecShow').hidden=!state.recCode;
  // Seit 2.140.0: Löschlink aus der E-Mail (Bestätigung) bzw. Abschlussmeldung. Eine bestehende Sitzung bleibt unberührt, bis die Löschung bestätigt ist.
  const dl=!!(state.delLink||state.delDone);
  $('delPanel').hidden=!state.delLink;$('delDone').hidden=!state.delDone;
  $('accOut').hidden=!!a||!!state.recCode||kl||dl;
  $('accIn').hidden=!a||!!state.recCode||dl;
  if(dl){
    if(state.delLink){$('delText').textContent=t('delText',{user:state.delLink.user});}
    return;
  }
  if(kl){$('keyText').textContent=t('keyVerified',{user:state.keyLink.user});$('kUserHidden').value=state.keyLink.user;return;}
  if(state.recCode){$('recCode').textContent=fmtCode(state.recCode);return;}
  if(!a){
    {const oc=ordCtx(),on=$('accOrderNote');if(on){on.hidden=!oc;if(oc)$('accOrderText').textContent=t(oc.m==='new'?'ordCtxNew':'ordCtxLogin');}
      if(oc&&!state.ordTabDone&&!state.recCode&&!state.keyLink){state.ordTabDone=true;state.accTab=oc.m==='new'?'reg':'login';}} // 2.81.0
    setAccTab(state.accTab||'login');updateRegType();
    if(!state.features.comfort)$('formResetMail').hidden=true;
    if(!state.features.mail)$('formDelMail').hidden=true; // seit 2.140.0: ohne E-Mail-Versand kein Löschlink
    $('accPendingNote').hidden=!state.pending;
    if(state.pending)$('accPendingNote').textContent=t('accPending',{title:state.pending.title});
    return;
  }
  mountOrg();mountMfa();mountPk(); // seit 2.133.0: Passkeys
  $('accName').textContent=a.user;$('pwUserHidden').value=a.user;
  $('accTypeInfo').textContent=t(a.type==='mail'?(a.comfort?'typeInfoComfort':'typeInfoMail'):'typeInfoZk');
  renderModeBox();renderEmailBox();
  $('accVerifyWarn').hidden=!(a.type==='mail'&&!a.verified);
  $('keyMailBox').hidden=!(a.type==='mail'&&state.features.mail);
  renderAccList(); // seit 2.113.0: eigene Funktion (wird bei geänderten Team-Daten allein neu gezeichnet)
  if(window.TSU_DRAFTS&&$('accDrafts'))TSU_DRAFTS.mountDash(DR_HOST,$('accDrafts'),drDashEdit); // seit 2.99.0: Entwürfe oberhalb der Liste
  /* Seit 2.89.1: Einladung in eine Organisation vorhanden → einmalig der Tab «Organisation» (dort liegt der Beitritt). */
  if(!state.invDashDone&&window.TSU_ORG&&TSU_ORG.inviteNote(ORG_HOST)){state.invDashDone=true;state.accDash='org';}
  if(state.demoDash&&$('accDrafts'))$('accDrafts').hidden=true; // seit 2.116.0: während der Dashboard-Einführung nur Beispielinhalte
  applyDash();
  if($('tourBox')){$('tourBox').hidden=!window.TSU_TOUR; // seit 2.114.0: ohne tour.js (Cache) kein toter Knopf
    const dm=!!(window.TSU_DEMO&&TSU_DEMO.available()); // seit 2.116.0: «Terminsuche/Umfrage» laufen nur mit Beispielinhalten (ohne tour-demo.js/Vorlagen ausgeblendet)
    ['btnTourTermin','btnTourSurvey'].forEach(id=>{const b=$(id),r=b&&b.closest('.tour-row');if(r)r.hidden=!dm;});}
  /* Seit 2.116.0: Rückkehr aus der Einführung «Terminsuche» (anderer Seitenaufruf) → Reiter «Einstellungen», Fokus auf den Knopf der Einführung */
  if(window.TSU_TOUR&&TSU_TOUR.handoff){const hb=TSU_TOUR.handoff.take('back');if(hb){state.tourAuto=true;setDash('set',false);
    setTimeout(()=>{const b=$(hb.p==='survey'?'btnTourSurvey':'btnTourTermin');if(b&&state.view==='account'){try{b.scrollIntoView({block:'center'});}catch(e){}b.focus();}},400);}}
  tourAuto(); // seit 2.114.0
  pkAsk(); // seit 2.133.0: einmalige Einladung «Passkey einrichten»
}
/* ===================== Einführung im Dashboard (seit 2.114.0) =====================
   Spotlight-Tour in 4 Schritten (Ablauf: tour.js). Automatisch nur einmal bei einem leeren Konto (keine gespeicherten Umfragen/Terminsuchen)
   und nur, wenn das Konto die Einführung noch nicht abgeschlossen/übersprungen hat. Der Vermerk liegt verschlüsselt im Konto-Tresor (Feld «tour»,
   additiv, kein Cookie) und gilt damit auf allen Geräten. Jederzeit wiederholbar in «Mein Konto» › «Einführung starten».
   BACKWARD COMPATIBILITY: Konten ohne «tour» gelten als «noch nie gesehen»; bestehende Konten mit Einträgen sehen sie nicht automatisch.
   Ältere Programmstände lassen das Feld weg (survey.js ≤ 2.113) oder behalten es (termin.js, premium.js); im schlimmsten Fall erscheint die Einführung
   bei einem weiterhin leeren Konto ein zweites Mal. Nicht automatisch bei Einladungen, #mfa/#org/#join oder offenem Dialog. */
const TOUR_V=1;
function tourAuto(){
  const a=state.acc;if(!a||state.tourAuto||!window.TSU_TOUR)return;
  state.tourAuto=true; // höchstens einmal pro Seitenaufruf prüfen
  if(cleanTour(a.tour)>=TOUR_V||a.forms.length)return;
  if(state.view!=='account'||(window.TSU_ORG&&TSU_ORG.inviteNote(ORG_HOST))||/^#(mfa|org=|join=)/.test(location.hash))return;
  setTimeout(()=>{if(state.acc===a&&state.view==='account'&&!$('accIn').hidden&&!TSU_TOUR.active()&&!document.querySelector('dialog[open]')&&!a.forms.length)tourStart(false);},700);
}
function tourMark(){
  const a=state.acc;if(!a||cleanTour(a.tour)>=TOUR_V)return;
  a.tour=TOUR_V;accUpdate(null,()=>({tour:TOUR_V})).catch(()=>{}); // Speichern misslungen (offline): gilt für diese Sitzung trotzdem als gesehen
}
function tourStart(fromSettings){
  if(!window.TSU_TOUR||!state.acc)return;
  const demo=!!(window.TSU_DEMO&&TSU_DEMO.available()); // seit 2.116.0: Beispielkarten statt der eigenen Einträge (alle sehen dasselbe)
  const go=()=>{
    if(demo){state.demoDash=true;TSU_DEMO.on('dash');renderAccList();if($('accDrafts'))$('accDrafts').hidden=true;}
    const org=demo||!!(state.acc&&(state.acc.org||accVisIndex()));
    const forms=()=>{if(state.accDash!=='forms')setDash('forms',false);};
    const steps=[
      {el:()=>[...document.querySelectorAll('.dash-new .btn')],title:t('tour1h'),text:t('tour1p'),before:forms},
      {el:()=>{const h=document.querySelector('#dashForms h3[data-i="myForms"]'),f=$('accVisFilter'),c=$('accList').firstElementChild;return [h,f&&!f.hidden?f:null,c].filter(Boolean);},title:t('tour2h'),text:t(org?'tour2pOrg':'tour2p'),before:forms},
      {el:()=>$('dashTabOrg'),title:t('tour3h'),text:t(demo?'tour3pAll':org?'tour3pOrg':'tour3p')},
      {el:()=>$('dashTabSet'),title:t('tour4h'),text:t('tour4p')}
    ];
    const ok=TSU_TOUR.start({steps,labels:{step:t('tourStep'),next:t('tourNext'),back:t('tourBack'),skip:t('tourSkip'),done:t('tourDone'),close:t('tourClose')},badge:demo?t('demoBadge'):'',
      onEnd:r=>{dashDemoEnd();if(r!=='stop')tourMark();pkAsk(450);}, // seit 2.133.0: Einladung erst nach der Einführung
      returnFocus:()=>{if(fromSettings&&state.acc){setDash('set',false);return $('btnTourStart');}return null;}});
    if(!ok)dashDemoEnd();
  };
  // Erst in den Reiter «Umfragen» wechseln und das Einblenden der Erstellen-Knöpfe abwarten (TSU_TABS.reveal, 320 ms)
  if(state.accDash!=='forms'||$('dashForms').hidden){setDash('forms',false);setTimeout(go,380);}else go();
}
if($('btnTourStart'))$('btnTourStart').addEventListener('click',()=>tourStart(true));
/** Seit 2.116.0: Beispielkarten der Dashboard-Einführung (tour-demo.js). Gleiches Markup wie renderAccList, aber ohne Links, ohne Schlüssel und
    ohne «Aus Liste entfernen»; jede Karte trägt das Abzeichen «Beispiel». Die echte Liste kehrt mit dashDemoEnd() zurück. */
function renderDemoAccList(){
  const L=TSU_DEMO.cards(lang),nMe=L.filter(e=>e.vis==='me').length;
  const fb=$('accVisFilter');
  if(fb){fb.hidden=!L.length;fb.setAttribute('aria-label',t('visFilter'));
    fb.innerHTML=[['all','',L.length,'visAll'],['me',VIS_ICO.me,nMe,'visMe'],['team',VIS_ICO.team,L.length-nMe,'visTeam']]
      .map(([k,ic,n,l])=>'<button type="button" class="vis-chip" aria-pressed="'+(k==='all')+'">'+ic+esc(t(l))+' <b>'+n+'</b></button>').join('');}
  $('accList').innerHTML=L.map((e,ix)=>{
    const termin=e.kind==='termin',nid='accVisD'+ix;
    const meta='<p class="hint">'+esc(t('createdOn',{date:fmtDate(e.created/1000)}))+' · '+esc(t('expiresOn',{date:fmtDate(e.exp)}))+'</p>';
    const badge=e.vis==='me'?accVisBtn('acc-vis-me','',VIS_ICO.me,t('visMe'),nid):accVisBtn('acc-vis-team',accVisStyle(''),VIS_ICO.team,t('visTeamN',{n:e.team}),nid);
    const note='<p class="acc-vis-note" id="'+nid+'" hidden>'+esc(e.vis==='me'?t('visMeInfo'):t('visTeamInfo',{n:'«'+e.team+'»'}))+'</p>';
    return '<div class="acc-item acc-link acc-demo"><div class="acc-main"><h3><span class="pill" style="margin-right:8px">'+esc(t(termin?'kindTermin':'kindSurvey'))+'</span>'+esc(e.title)+'<span class="pill acc-demo-pill">'+esc(t('demoBadge'))+'</span></h3><div class="acc-meta">'+badge+meta+note+'</div></div><div class="row">'+
      '<a class="btn btn-sm btn-accent acc-open" aria-disabled="true">'+esc(t(termin?'openTermin':'openResults'))+'</a><button type="button" class="btn btn-sm btn-ghost acc-rm" disabled>'+esc(t('removeFromList'))+'</button></div></div>';
  }).join('');
}
function dashDemoEnd(){
  if(!state.demoDash)return;
  state.demoDash=false;if(window.TSU_DEMO)TSU_DEMO.off();
  if(state.acc&&state.view==='account')renderAccount(); // echte Liste, Entwürfe und Filter wieder anzeigen
}
/* ===================== Einführungen «Terminsuche/Umfrage erstellen und auswerten» (seit 2.115.0; seit 2.116.0 mit Beispielinhalten) =====================
   Je zwei Teile: Teil 1 am echten Editor, gefüllt mit der Beispiel-Umfrage (Standardvorlage «Kundenfeedback» + Frage «E-Mail-Adresse»), Teil 2 an der
   Auswertung dieser Beispiel-Umfrage mit erfundenen Antworten (tour-demo.js). So sehen alle dieselbe Einführung mit allen Schritten (auch «Verteiler-Abgleich»),
   unabhängig vom Inhalt des Kontos. Nur freiwillig über «Mein Konto» › «Einführungen / Hilfe» (kein Automatismus, kein Vermerk im Tresor).
   SICHERHEIT: Das Beispiel lebt nur im Arbeitsspeicher und nur solange die Einführung läuft. Während des Beispiels ist die Seite gesperrt (inert), api() und
   tour-demo.js weisen schreibende Serveraufrufe ab; am Ende werden die Beispieldaten verworfen und «Mein Konto» › «Einstellungen» geöffnet.
   Die Terminsuche ist eine eigene Seite: Übergabe über TSU_TOUR.handoff (sessionStorage dieses Tabs, nur Art/Teil – keine Schlüssel, keine Links).
   BACKWARD COMPATIBILITY: Editor, Auswertung, Daten, API und Links unverändert; ohne tour.js/tour-demo.js keine Knöpfe (siehe renderAccount).
   Seit 2.116.0 läuft keine Einführung mehr an einer eigenen Umfrage (vorher Teil 2 an der neuesten eigenen Umfrage). */
function tourLabels(doneKey){return {step:t('tourStep'),next:t('tourNext'),back:t('tourBack'),skip:t('tourSkip'),done:t(doneKey||'tourDone'),close:t('tourClose')};}
function tourField(id){const n=$(id);return n?(n.closest('.field')||n):null;}
function surveyTourCreate(){
  if(!window.TSU_TOUR||!window.TSU_DEMO||state.view!=='builder')return;
  const D=TSU_DEMO.survey(lang);if(!D)return;
  state.demo='survey';TSU_DEMO.on('survey');
  tplLoad({n:'demo',d:D.draft},true);state.dirty=false;$('bExpire').value='180';
  TSU_DEMO.band($('viewBuilder'),t('demoBand'));
  const steps=[
    {el:()=>[tourField('bTitle'),tourField('bDesc')].filter(Boolean),title:t('sc1h'),text:t('sc1p')},
    {el:()=>{const m=$('addMenu');return m?(m.closest('.panel')||m):null;},title:t('sc2h'),text:t('sc2p')},
    {el:()=>tourField('bExpire'),title:t('sc3h'),text:t('sc3p')},
    {el:()=>document.querySelector('#viewBuilder .sticky-actions'),title:t('sc4h'),text:t('sc4p')}
  ];
  const ok=TSU_TOUR.start({steps,labels:tourLabels('tourEvalGo'),badge:t('demoBadge'),
    onEnd:r=>{if(r==='done'&&state.demo==='survey')surveyDemoAdmin(D);else surveyDemoExit(r);},returnFocus:surveyDemoFocus});
  if(!ok)surveyDemoExit('');
}
/** Teil 2: Auswertung der Beispiel-Umfrage (ohne Server, ohne Schlüssel; die Adresse bleibt die des Editors). */
function surveyDemoAdmin(D){
  state.dirty=false;
  state.id='Beispiel-Umfrage-Demo';state.K=new Uint8Array(32);state.token='';state.rawForm=null;state.priv=null;state.badIds=[];
  state.form=validForm(JSON.parse(JSON.stringify(D.form)));state.responses=D.responses;state.closed=false;
  state.expiresAt=Math.floor(Date.now()/1000)+180*86400;state.tab='sum';
  show('viewAdmin');renderAdmin();TSU_DEMO.band($('viewAdmin'),t('demoBand'));
  setTimeout(()=>{if(state.demo==='survey'&&state.view==='admin')surveyTourEval();else surveyDemoExit('');},350);
}
function surveyTourEval(){
  if(!window.TSU_TOUR||state.view!=='admin'||state.demo!=='survey')return;
  const mlOn=!!($('tabMail')&&!$('tabMail').hidden);
  const steps=[
    {el:()=>{const c=$('aCount');return c?(c.closest('.center')||c):null;},title:t('se1h'),text:t('se1p')},
    {el:()=>document.querySelector('#viewAdmin .part-link'),title:t('se2h'),text:t('se2p')},
    {el:()=>{const b=$('tabSum');return b?(b.closest('.tabs')||b):null;},title:t('se3h'),text:t('se3p')+(mlOn?'':' '+t('se3pMl'))},
    {el:()=>$('tabMail'),optional:true,title:t('se7h'),text:t('se7p')}, // seit 2.115.2: Verteiler-Abgleich (die Beispiel-Umfrage hat eine Frage «E-Mail-Adresse»)
    {el:()=>{const b=$('btnExport');return b?(b.closest('.row')||b):null;},title:t('se4h'),text:t('se4p')},
    {el:()=>document.querySelector('#viewAdmin .admin-actions'),title:t('se5h'),text:t('se5p')}
  ];
  const ok=TSU_TOUR.start({steps,labels:tourLabels('tourDone'),badge:t('demoBadge'),onEnd:r=>surveyDemoExit(r),returnFocus:surveyDemoFocus});
  if(!ok)surveyDemoExit('');
}
/** Ende des Beispiels: Beispieldaten verwerfen, Sperre lösen; ausser bei «stop» (von aussen beendet, z. B. Zurück-Taste) zurück zu «Mein Konto» › «Einstellungen». */
function surveyDemoExit(r){
  if(!state.demo)return;
  state.demo='';if(window.TSU_DEMO)TSU_DEMO.off();
  state.form=null;state.rawForm=null;state.responses=[];state.id=null;state.K=null;state.token=null;state.priv=null;state.badIds=[];state.closed=false;state.tab='sum';
  state.draft={title:'',desc:'',thanks:'',questions:[newQuestion('single')],sc:scBlank()};state.dirty=false;
  if(r==='stop')return;
  if(state.acc){go(TSU.routes.account);setDash('set',false);}else startBuilder();
}
function surveyDemoFocus(){return state.view==='account'&&!state.demo?$('btnTourSurvey'):null;}
/** Fortsetzung nach einem Seiten-/Ansichtswechsel (Editor fertig gezeichnet). */
function surveyTourResume(p){
  if(!window.TSU_TOUR||!TSU_TOUR.handoff)return;
  const h=TSU_TOUR.handoff.take('survey',p);if(!h)return;
  setTimeout(()=>{if(p==='create')surveyTourCreate();},450);
}
if($('btnTourSurvey'))$('btnTourSurvey').addEventListener('click',()=>{
  if(!window.TSU_TOUR||!window.TSU_DEMO)return;
  TSU_TOUR.handoff.set({t:'survey',p:'create'});
  const a=document.querySelector('.dash-new a[data-nav]');go(a?a.getAttribute('href'):PATH_CREATE);
});
if($('btnTourTermin'))$('btnTourTermin').addEventListener('click',()=>{
  if(!window.TSU_TOUR||!window.TSU_DEMO)return;
  TSU_TOUR.handoff.set({t:'termin',p:'create'}); // seit 2.116.0: ohne ID – die Terminsuche-Seite zeigt eine Beispiel-Terminsuche
  const a=document.querySelector('.dash-new a:not([data-nav])');location.href=a?a.getAttribute('href'):TSU.routes.termin;
});
/* ===================== Sichtbarkeit in «Letzte Umfragen und Terminsuchen» (seit 2.113.0) =====================
   Zeigt je Eintrag, ob er nur im eigenen Konto liegt («Nur ich») oder in einer Team-Ablage (Team-Name, eingefärbt in der Team- bzw.
   Organisationsfarbe). Quelle: TSU_ORG.visIndex (im Browser entschlüsselte Team-Tresore); kein Serveraufruf, kein neues Datenfeld.
   Konten ohne Organisation sehen nichts Neues. «Nur ich» heisst: in keiner Team-Ablage dieses Kontos – wer den Link hat, hat weiterhin Zugriff (Text visMeInfo).
   BACKWARD COMPATIBILITY: Liste, Reihenfolge, Links und «Aus Liste entfernen» unverändert; ohne neues org.js (Cache) keine Abzeichen. Filterwahl nur im Speicher. */
const VIS_ICO={me:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
  team:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3.4"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0"/><circle cx="17" cy="9" r="2.7"/><path d="M16.2 14.2A5 5 0 0 1 21.6 19"/></svg>'};
function accVisIndex(){try{const x=window.TSU_ORG&&TSU_ORG.visIndex?TSU_ORG.visIndex(ORG_HOST):null;return x&&x.org?x:null;}catch(e){return null;}}
function accVisBtn(cls,style,ico,label,nid){return '<button type="button" class="acc-vis '+cls+'"'+(style?' style="'+style+'"':'')+' aria-expanded="false" aria-controls="'+nid+'" data-accvis="'+nid+'">'+ico+'<span>'+esc(label)+'</span></button>';}
/* Teamfarbe lesbar machen: Fläche = Farbe stark aufgehellt (hell) bzw. abgedunkelt (dunkel, schwarze Karten); Schrift = dieselbe Farbe, so lange
   Richtung Schwarz bzw. Weiss gemischt, bis der Kontrast zur Fläche >= 4.8:1 ist (WCAG AA 4.5:1 mit Reserve). Ohne Farbe: Türkis (Akzent 3). */
const VIS_DEF='#25c2a0';
function visRgb(h){h=/^#[0-9a-f]{6}$/i.test(h||'')?h:VIS_DEF;return [1,3,5].map(i=>parseInt(h.substr(i,2),16));}
function visMix(c,o,w){return c.map((v,i)=>Math.round(v*w+o[i]*(1-w)));}
function visLum(c){const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*f[0]+.7152*f[1]+.0722*f[2];}
function visCon(a,b){const x=visLum(a),y=visLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function visInk(c,bg,to){for(let w=1;w>0;w-=.05){const k=visMix(c,to,w);if(visCon(k,bg)>=4.8)return k;}return to;}
function visCss(c){return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');}
function accVisStyle(hex){
  const c=visRgb(hex),W=[255,255,255],K=[0,0,0];
  const lb=visMix(c,W,.14),db=visMix(c,K,.28);
  // Rand muss sich von der Karte (hell weiss, dunkel schwarz) abheben – sonst (z. B. Teamfarbe Weiss bzw. Schwarz) Richtung Gegenfarbe mischen
  let lbd=visMix(c,W,.45),dbd=visMix(c,K,.62);
  if(visCon(lbd,W)<1.5)lbd=visMix(c,K,.72);
  if(visCon(dbd,K)<1.5)dbd=visMix(c,W,.7);
  return '--vt-bg:'+visCss(lb)+';--vt-bd:'+visCss(lbd)+';--vt-ink:'+visCss(visInk(c,lb,K))+';--vtd-bg:'+visCss(db)+';--vtd-bd:'+visCss(dbd)+';--vtd-ink:'+visCss(visInk(c,db,W));
}
function renderAccList(){
  const a=state.acc;if(!a)return;
  if(state.demoDash&&window.TSU_DEMO){renderDemoAccList();return;} // seit 2.116.0: Dashboard-Einführung mit Beispielkarten
  const now=Date.now()/1000;
  const all=a.forms.slice().sort((x,y)=>y.created-x.created);
  /* Seit 2.113.0: Sichtbarkeit je Eintrag. vis = null → nichts anzeigen (kein Konto mit Organisation, Team-Daten noch nicht geladen oder nicht abrufbar).
     Ohne vollständige Team-Daten (vis.complete=false) wird kein Eintrag als «Nur ich» bezeichnet – lieber kein Abzeichen als ein falsches. */
  const vis=accVisIndex();
  const tag=e=>{if(!vis)return null;const h=vis.find(e);return h.length?{teams:h}:(vis.complete?{me:true}:null);};
  const rows=all.map(e=>({e,v:tag(e)}));
  const nMe=rows.filter(r=>r.v&&r.v.me).length,nTeam=rows.filter(r=>r.v&&r.v.teams).length;
  let f=state.accVis||'all';if(!vis||(f==='me'&&!vis.complete))f='all';
  const fb=$('accVisFilter');
  if(fb){fb.hidden=!vis||!all.length;fb.setAttribute('aria-label',t('visFilter'));
    if(!fb.hidden)fb.innerHTML=[['all','',all.length,'visAll'],...(vis.complete?[['me',VIS_ICO.me,nMe,'visMe']]:[]),['team',VIS_ICO.team,nTeam,'visTeam']]
      .map(([k,ic,n,l])=>'<button type="button" class="vis-chip" data-accvisf="'+k+'" aria-pressed="'+(k===f)+'">'+ic+esc(t(l))+' <b>'+n+'</b></button>').join('');}
  const list=rows.filter(r=>f==='all'||(f==='me'?r.v&&r.v.me:r.v&&r.v.teams));
  $('accList').innerHTML=!all.length?'<p class="hint">'+esc(t('noForms'))+'</p>':!list.length?'<p class="hint">'+esc(t('visNone'))+'</p>':list.map(({e,v},ix)=>{
    const exp=e.exp&&e.exp<now,termin=e.kind==='termin';
    const url=adminUrl(e).replace(location.origin,'');
    // Terminsuche ist eine andere Ansicht → normaler Seitenwechsel (kein data-nav)
    /* Seit 2.104.3: ganze Karte anklickbar («Stretched Link»): Der Link «Verwalten» spannt per ::after über die Karte; «Aus Liste entfernen» liegt darüber.
       Ein einziger Link je Karte (Tastatur/Screenreader unverändert), keine verschachtelten Bedienelemente. Abgelaufene Einträge bleiben ohne Link. Ohne Ablaufdatum kein «·» mehr am Zeilenende. */
    const open=termin?'<a class="btn btn-sm btn-accent acc-open" href="'+esc(url)+'">'+esc(t('openTermin'))+'</a>'
                     :'<a class="btn btn-sm btn-accent acc-open" data-nav href="'+esc(url)+'">'+esc(t('openResults'))+'</a>';
    const meta='<p class="hint">'+esc(t(e.added?'addedOn':'createdOn',{date:fmtDate(e.created/1000)}))+
      ((exp||e.exp)?' · '+esc(exp?t('expired'):t('expiresOn',{date:fmtDate(e.exp)})):'')+'</p>';
    /* Seit 2.113.0: Abzeichen vor dem Datum; Klick/Tippen/Enter blendet die Erklärung in der Karte ein (kein Hover-Tooltip). Ohne Sichtbarkeit unverändert wie bisher. */
    const nid='accVisN'+ix;
    const badges=!v?'':v.me?accVisBtn('acc-vis-me','',VIS_ICO.me,t('visMe'),nid)
      :v.teams.slice(0,2).map(tm=>accVisBtn('acc-vis-team',accVisStyle(tm.color),VIS_ICO.team,t('visTeamN',{n:tm.name}),nid)).join('')+(v.teams.length>2?accVisBtn('acc-vis-team',accVisStyle(v.teams[2].color),'','+'+(v.teams.length-2),nid):'');
    const note=!v?'':'<p class="acc-vis-note" id="'+nid+'" hidden>'+esc(v.me?t('visMeInfo'):t(v.teams.length>1?'visTeamInfoN':'visTeamInfo',{n:v.teams.map(x=>'«'+x.name+'»').join(', ')}))+'</p>';
    return '<div class="acc-item'+(exp?' expired':' acc-link')+'"><div'+(v?' class="acc-main"':'')+'><h3><span class="pill" style="margin-right:8px">'+esc(t(termin?'kindTermin':'kindSurvey'))+'</span>'+esc(e.title||'–')+'</h3>'+(v?'<div class="acc-meta">'+badges+meta+note+'</div>':meta)+'</div><div class="row">'+
      (exp?'':open)+
      '<button class="btn btn-sm btn-ghost acc-rm" data-accremove="'+esc(e.id)+'">'+esc(t('removeFromList'))+'</button>'+
      /* Seit 2.151.0: Umfrage bzw. Terminsuche direkt löschen (quadratischer Knopf mit Papierkorb, Rückfrage im Design-Dialog) */
      '<button type="button" class="btn btn-sm btn-ghost acc-del" data-accdel="'+esc(e.id)+'" aria-label="'+esc(t(termin?'delEntryAriaT':'delEntryAriaS',{t:e.title||'–'}))+'" title="'+esc(t(termin?'delEntryT':'delEntryS'))+'"><span class="tsi tsi-trash" aria-hidden="true"></span></button></div></div>';
  }).join('');
}
/* ===================== Dashboard-Tabs (seit 2.89.1) =====================
   Umfragen · Organisation · Einstellungen. Alle Bereiche und IDs bleiben bestehen (orgRoot, mfaRoot, accList, formAddLink …); nur die Anordnung ist neu.
   BACKWARD COMPATIBILITY: kein Datenmodell, keine API; die Wahl lebt nur im Speicher (state.accDash), die Adresse bleibt unverändert. */
/* Seit 2.89.6: Konten mit Ordnerablage (Pro/Team/Organisation) zeigen «Organisation» vor «Umfragen»; alle anderen behalten die bisherige Reihenfolge.
   Nur Anzeige-Reihenfolge (DOM + Tastatur); Inhalte, Daten und Standard-Tab (Umfragen) bleiben unverändert. BACKWARD COMPATIBILITY: Gratis-Konten unverändert. */
const DASH=[['forms','dashTabForms','dashForms'],['org','dashTabOrg','dashOrg'],['set','dashTabSet','dashSet']];
function dashOrgFirst(){return !!(state.acc&&(state.acc.org||PRO.licensed||PRO.teamOk||PRO.orgOk));}
function dashSort(){
  const want=dashOrgFirst()?['org','forms','set']:['forms','org','set'];
  if(DASH.every((d,i)=>d[0]===want[i]))return;
  DASH.sort((a,b)=>want.indexOf(a[0])-want.indexOf(b[0]));
  const tabs=$(DASH[0][1]).parentNode;DASH.forEach(d=>tabs.appendChild($(d[1]))); // Panels sind einzeln ein-/ausgeblendet: ihre DOM-Reihenfolge ist egal
}
function applyDash(){
  const flyPre=dashFlyBefore(); // seit 2.132.4: Lagen der Erstellen-Knöpfe vor dem Reiterwechsel merken
  dashSort();
  /* Seit 2.89.10: Konten mit Ordnerablage (Organisation/Pro/Team) starten im Reiter «Organisation» (Team-Ablage), alle anderen bei «Umfragen». Eine bewusste Wahl (state.accDash) bleibt erhalten. */
  const cur=DASH.some(d=>d[0]===state.accDash)?state.accDash:(dashOrgFirst()?'org':'forms');
  DASH.forEach(([k,b,p])=>{const on=k===cur;const be=$(b);be.setAttribute('aria-selected',String(on));be.tabIndex=on?0:-1;$(p).hidden=!on;});
  /* Seit 2.89.4: In der Team-Ablage (Organisation) sind die globalen Buttons «Neue Terminsuche/Umfrage» ausgeblendet; das Team bietet die Erstellen-Funktion selbst an. */
  if(cur==='set'){licLoad(false);billLoad(false);} // seit 2.89.12/2.89.13
  /* Seit 2.108.0: Ein-/Ausblenden gleitet von oben (TSU_TABS.reveal, 320 ms wie die Reiter); ohne diese Funktion wie bisher sofort. */
  const dn=document.querySelector('.dash-new');if(dn){const hide=cur==='org'&&!!document.querySelector('#dashOrg [data-orgwork="1"]');if(window.TSU_TABS&&TSU_TABS.reveal)TSU_TABS.reveal(dn,!hide);else dn.hidden=hide;dashFlyAfter(dn,flyPre,hide);}
}
/* Seit 2.132.4: «Bogen» der Erstellen-Knöpfe auch beim Wechsel der Hauptreiter (Organisation / Umfragen / Mein Konto).
   Wie in der Team-Ablage (org.js, seit 2.109.0): Wechsel in die Ablage → «+ Neue Terminsuche» und «+ Neue Umfrage» schweben im Bogen herunter und
   vereinen sich zu «+ Neu»; zurück → «+ Neu» steigt auf und teilt sich in die zwei Knöpfe. Nur direkt nach Klick/Pfeiltaste auf einen Hauptreiter
   (state.dashFly), nie beim Neuzeichnen. Stellvertreter ohne Klickziel (common.js TSU_TABS.fly), echte Knöpfe ohne transform (Firefox).
   Ohne TSU_TABS.fly, bei «Bewegung reduzieren» oder schwachen Geräten bleibt es beim Einblenden von oben. Reine Darstellung. */
function dashFlyVis(n){return !!(n&&n.offsetParent!==null&&n.getBoundingClientRect().width>0);}
function dashFlyInfo(n){const cs=getComputedStyle(n);return {rect:n.getBoundingClientRect(),text:(n.textContent||'').trim(),fs:cs.fontSize,rad:parseFloat(cs.borderTopLeftRadius)||10};}
function dashFlyBefore(){
  try{
    if(!window.TSU_TABS||!TSU_TABS.fly||!state.dashFly||Date.now()-state.dashFly>400)return null;
    const dn=document.querySelector('.dash-new');if(!dn)return null;
    const tops=[...dn.querySelectorAll('.btn')],neu=document.querySelector('#dashOrg .org-newbtn');
    return {tops:!dn.hidden&&tops.length&&tops.every(dashFlyVis)?tops.map(dashFlyInfo):null,neu:dashFlyVis(neu)?dashFlyInfo(neu):null};
  }catch(e){return null;}
}
function dashFlyAfter(dn,pre,hide){
  state.dashFly=0;if(!pre)return;
  try{
    const T=TSU_TABS,tops=[...dn.querySelectorAll('.btn')];
    if(hide&&pre.tops){
      const neu=document.querySelector('#dashOrg .org-newbtn');if(!dashFlyVis(neu))return;
      const d=dashFlyInfo(neu),sh=dn._rv?(dn._rvShift||0):0,to={left:d.rect.left,top:d.rect.top-sh,width:d.rect.width,height:d.rect.height};
      if(T.fly(pre.tops.map(s=>({from:s.rect,to,a:s.text,b:d.text,fs:s.fs,ts:d.fs,fr:s.rad,tr:d.rad})))){T.flyHide(neu,T.FLY_MS);tops.forEach(x=>T.flyHide(x,T.FLY_MS,false));}
    }else if(!hide&&pre.neu&&!pre.tops&&tops.length){
      const rects=dn._rv&&dn._rvRects&&dn._rvRects.length===tops.length?dn._rvRects:(!dn.hidden?tops.map(x=>x.getBoundingClientRect()):null);if(!rects)return;
      if(T.fly(tops.map((x,i)=>{const d=dashFlyInfo(x);return {from:pre.neu.rect,to:rects[i],a:pre.neu.text,b:d.text,fs:pre.neu.fs,ts:d.fs,fr:pre.neu.rad,tr:d.rad};})))tops.forEach(x=>T.flyHide(x,T.FLY_MS));
    }
  }catch(e){/* Darstellung, ohne Wirkung auf Daten */}
}
/* =====================================================================
   MEIN KONTO – ABRECHNUNG UND BELEGE (seit 2.89.12)
   Zeigt die Bestellungen der eigenen Lizenz (Rechnung + Quittung als PDF). Der Lizenzschluessel liegt im verschluesselten Konto-Tresor (state.acc.lic)
   und geht nur im POST-Body an den Server (nie in der Adresse). Server: LicenseApi «billing»/«doc».
   BACKWARD COMPATIBILITY: Konten ohne Lizenzschluessel im Tresor sehen den Bereich nicht; kein neues Tresorfeld, keine Aenderung bestehender Daten.
   ===================================================================== */
const BILL={key:'',busy:false,list:null};
function billApi(){return TSU&&TSU.pro&&TSU.pro.api;}
function billFmtDate(ts){if(!ts)return '';try{return new Date(ts*1000).toLocaleDateString(({de:'de-CH',ch:'de-CH',fr:'fr-CH',it:'it-CH',en:'en-GB'})[lang]||'de-CH',{day:'2-digit',month:'2-digit',year:'numeric'});}catch(e){return '';}}
function billFmtAmt(a){return 'CHF '+(Math.round(a)/100).toFixed(2);}
/* Seit 2.89.19: Dateiname der Belege nach dem Schema Belegtyp_Kontoname_Nr (z. B. Rechnung_verein-ehrendingen.ch_2026-0012.pdf); Sonderzeichen im Kontonamen werden zu «-». */
function billFileName(kind,n){
  const typ=kind==='receipt'?(/^L-/.test(n)?'Lizenzbeleg':'Quittung'):'Rechnung';
  const acc=String(state.acc&&state.acc.user||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[-.]+|[-.]+$/g,'').slice(0,60)||'Konto';
  return typ+'_'+acc+'_'+n+'.pdf';
}
function billDownload(n,kind,btn){
  const api=billApi(),key=accLicNow();if(!api||!key)return;
  const st=$('billMsg');btn.disabled=true;st.hidden=true;
  fetch(api+'&action=doc',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key,adminCode:accAdmNow(),n,kind})}) // seit 2.128.0: Verwaltungscode
    .then(r=>{if(!r.ok)throw 0;return r.blob();})
    .then(b=>{
      const u=URL.createObjectURL(new Blob([b],{type:'application/pdf'})),a=document.createElement('a');
      a.href=u;a.download=billFileName(kind,n);a.rel='noopener';document.body.appendChild(a);a.click();
      setTimeout(()=>{URL.revokeObjectURL(u);a.remove();},4000);
    })
    .catch(()=>{st.textContent=t('billDlErr');st.hidden=false;})
    .then(()=>{btn.disabled=false;});
}
function billRender(list){
  const box=$('billList');box.textContent='';
  if(!list.length){const p=document.createElement('p');p.className='hint';p.textContent=t('billNone');box.appendChild(p);return;}
  list.forEach(o=>{
    const row=document.createElement('div');row.className='bill-row';
    const info=document.createElement('div');info.className='bill-info';
    const h=document.createElement('strong');h.textContent=o.number;
    const ty=({new:'billNew',renewal:'billRenewal',seats:'billSeats',manual:'billManual'})[o.type]||'billNew';
    const sm=document.createElement('span');sm.className='bill-meta';
    sm.textContent=t(ty)+' · '+billFmtAmt(o.amount)+' · '+billFmtDate(o.created)+(o.from&&o.to?' · '+t('billFor')+' '+billFmtDate(o.from)+' – '+(o.unlimited?t('licUnl'):billFmtDate(o.to)):'');
    const stt=document.createElement('span');stt.className='bill-state'+(o.status==='paid'||o.status==='free'?' is-paid':'');
    stt.textContent=t(o.status==='free'?'billFree':(o.status==='paid'?'billPaid':(o.status==='review'?'billReview':'billOpen')));
    info.appendChild(h);info.appendChild(stt);info.appendChild(sm);
    const act=document.createElement('div');act.className='bill-act';
    [['invoice','billInv',o.invoice!==false],['receipt',o.type==='manual'?'billLicDoc':'billRec',!!o.receipt]].forEach(([k,lbl,on])=>{
      if(!on)return;const b=document.createElement('button');b.type='button';b.className='btn btn-sm';b.textContent=t(lbl);
      b.setAttribute('aria-label',t(lbl)+' '+o.number+' (PDF)');b.addEventListener('click',()=>billDownload(o.number,k,b));act.appendChild(b);
    });
    row.appendChild(info);row.appendChild(act);box.appendChild(row);
  });
}
function billLoad(force){
  const sec=$('billBox');if(!sec)return;
  const key=state.acc?accLicNow():'',api=billApi();
  sec.hidden=!(key&&api);if(!key||!api){BILL.key='';BILL.list=null;return;}
  if(BILL.busy)return;
  /* Seit 2.128.0: Belege nur mit Verwaltungscode (Rechnungen enthalten Name und Adresse). Ohne Code im Tresor: Hinweis statt Abfrage. */
  const adm=accAdmNow(),ck=key+'|'+adm;
  if(!adm){BILL.key='';BILL.list=null;$('billMsg').hidden=true;$('billList').textContent='';const p=document.createElement('p');p.className='hint';p.textContent=t('billNeedAdm');$('billList').appendChild(p);return;}
  if(!force&&BILL.key===ck&&BILL.list){billRender(BILL.list);return;} // Sprachwechsel/erneutes Öffnen: ohne neue Abfrage
  BILL.busy=true;BILL.key=ck;BILL.list=null;$('billMsg').hidden=true;$('billList').innerHTML='';
  const ld=document.createElement('p');ld.className='hint';ld.textContent=t('billLoad');$('billList').appendChild(ld);
  fetch(api+'&action=billing',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key,adminCode:adm})})
    .then(r=>r.json().catch(()=>({})).then(d=>{if(!r.ok)throw (d&&d.error)||0;return d;}))
    .then(j=>{if(!j||!Array.isArray(j.orders))throw 0;BILL.list=j.orders;billRender(j.orders);})
    .catch(e=>{BILL.key='';$('billList').textContent='';$('billMsg').textContent=t(/^admin_/.test(String(e))?'admStoredBad':'billErr');$('billMsg').hidden=false;})
    .then(()=>{BILL.busy=false;});
}
/* Seit 2.89.13: Mein Konto – Lizenz (Schluessel im Tresor anzeigen/kopieren, Lizenzstand; Schluessel eines bestehenden Kontos nachtraeglich im Tresor speichern).
   Der Schluessel verlaesst den Browser nur im POST-Body an «check». BACKWARD COMPATIBILITY: nutzt das bestehende Tresorfeld «lic» (accSetPrefs wie proAccLicSave); keine API-Aenderung. */
const LICB={key:'',busy:false};
function licPlanName(p){return p==='org'?t('dashTabOrg'):(p==='team'?'Team':'Pro');}
function licRenderInfo(j){
  const d=$('licInfo');d.textContent='';
  const stK={active:'licStActive',grace:'licStGrace',expired:'licStExpired',pending:'licStPending',blocked:'licStBlocked'}[j.state]||'licStActive';
  const rows=[[t('licPlan'),licPlanName(j.plan)+(j.seats>1?' · '+j.seats+' '+t('licSeats'):'')],[t('licUntil'),j.unlimited?t('licUnl'):billFmtDate(j.validUntil)],['',t(stK)]];
  rows.forEach(([a,b],i)=>{if(i===2){const s=document.createElement('span');s.className='bill-state'+(j.state==='active'?' is-paid':'');s.textContent=b;d.appendChild(s);return;}
    const p=document.createElement('p');p.className='lic-line';const st=document.createElement('strong');st.textContent=a+': ';p.appendChild(st);p.appendChild(document.createTextNode(b));d.appendChild(p);});
}
function licLoad(force){
  const sec=$('licBox');if(!sec)return;
  const api=billApi();sec.hidden=!(state.acc&&api);if(!state.acc||!api){LICB.key='';termHide();admRender(null);wdrSync();return;}
  const key=accLicNow();
  $('licHave').hidden=!key;$('licNone').hidden=!!key;
  if(!key){LICB.key='';termHide();admRender(null);wdrSync();$('licMsg').hidden=true;const inp=$('licIn');if(inp&&!inp.value&&PRO.key)inp.value=PRO.key;return;}
  const kf=$('licKeyField');kf.value=key;
  if(!LICB.busy&&!force&&LICB.key===key&&TERM.j&&TERM.key===key){termRender(TERM.j);admRender();wdrSync();} // seit 2.118.0: Sprachwechsel/erneutes Öffnen ohne neue Abfrage
  if(LICB.busy||(!force&&LICB.key===key))return;
  LICB.busy=true;LICB.key=key;$('licMsg').hidden=true;
  fetch(api+'&action=check',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key})})
    .then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>{if(!j||!j.plan)throw 0;licRenderInfo(j);TERM.key=key;termRender(j);admRender(j);wdrSync(true);})
    .catch(()=>{LICB.key='';termHide();admRender(null);wdrSync();$('licInfo').textContent='';$('licMsg').textContent=t('licNet');$('licMsg').hidden=false;})
    .then(()=>{LICB.busy=false;});
}
{
  const sh=$('licShow'),cp=$('licCopy'),sv=$('licSave');
  if(sh)sh.addEventListener('click',()=>{const f=$('licKeyField'),on=f.type==='password';f.type=on?'text':'password';sh.textContent=t(on?'licHide':'licShow');sh.setAttribute('aria-pressed',String(on));});
  if(cp)cp.addEventListener('click',()=>{const v=$('licKeyField').value;navigator.clipboard.writeText(v).then(()=>toast(t('copied')),()=>{const f=$('licKeyField');f.type='text';f.select();});});
  if(sv)sv.addEventListener('click',async()=>{
    const key=($('licIn').value||'').trim().toUpperCase(),m=$('licMsg');if(!key||!state.acc)return;
    m.hidden=true;sv.disabled=true;
    try{
      const r=await fetch(billApi()+'&action=check',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key})});
      if(r.status===404){m.textContent=t('licBad');m.hidden=false;return;}
      if(!r.ok)throw 0;
      await accSetPrefs(p=>({brand:p.brand,lic:key}));
      $('licIn').value='';m.textContent=t('licSaved');m.hidden=false;LICB.key='';BILL.key='';BILL.list=null;
      licLoad(true);billLoad(true);
    }catch(e){m.textContent=t('licSaveErr');m.hidden=false;}
    finally{sv.disabled=false;}
  });
}
/* =====================================================================
   MEIN KONTO – VERWALTUNGSCODE (seit 2.128.0)
   SICHERHEIT: Der Lizenzschlüssel darf im Team geteilt werden; Kündigung, Rhythmus, «Jetzt bezahlen» und Belege verlangt der Server zusätzlich mit dem
   Verwaltungscode (LicenseApi). Der Code liegt wie der Schlüssel nur im verschlüsselten Konto-Tresor (Feld «adm») und geht nur im POST-Body an den Server.
   Vor dem Speichern prüft der Server ihn («check» mit adminCode → adminOk, nur ja/nein). «Code verloren?» lässt einen neuen Code an die Rechnungsadresse
   senden (Aktion «admin_send»; der Code erscheint nie in der Antwort). Bestätigung im Bereich, kein Browser-Dialog.
   BACKWARD COMPATIBILITY: Ohne «adminSet» in der Antwort (älterer Server, Datenbank-Update fehlt) bleibt der Bereich verborgen.
   BROWSER-KOMPATIBILITAET: echte Eingabefelder und Schaltflächen, keine Overlays (Chromium, Firefox, Safari).
   ===================================================================== */
/* 2.128.1 (ui-ux-pro-max): Fehler direkt am Feld (role=alert, aria-invalid/aria-describedby), Erfolg/Info separat (role=status, farblich unterschieden),
   Ladeanzeige im Knopf («Wird geprüft …»), Enter speichert, Fokus nach dem Speichern auf die Bestätigung. */
const ADM={j:null,mode:'',ask:false,msg:'',kind:'',err:'',busy:'',draft:''};
function accAdmNow(){return state.acc?cleanAdm(state.acc.adm):'';}
function admNorm(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function admFmt(v){return (admNorm(v).match(/.{1,4}/g)||[]).join('-');}
function admEl(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function admBtn(lbl,cls,fn,id){const busy=ADM.busy&&ADM.busy===id;const b=admEl('button','btn btn-sm'+(cls?' '+cls:''),busy?t(id==='admSave'?'admChecking':'admSending'):lbl);b.type='button';if(id)b.id=id;b.disabled=!!ADM.busy;if(busy)b.setAttribute('aria-busy','true');b.addEventListener('click',()=>fn(b));return b;}
/* Meldung im Statusbereich: kind 'ok' (grün) | 'err' (rot) | '' (neutral) */
function admSay(msg,kind){ADM.msg=msg||'';ADM.kind=msg?(kind||''):'';const m=$('admMsg');if(m){m.textContent=ADM.msg;m.hidden=!ADM.msg;m.className='hint adm-msg'+(ADM.kind?' is-'+ADM.kind:'');}}
/* Fehler direkt unter dem Eingabefeld */
function admErr(msg){ADM.err=msg||'';const e=$('admErr'),i=$('admIn');if(e){e.textContent=ADM.err;e.hidden=!ADM.err;}if(i){if(ADM.err)i.setAttribute('aria-invalid','true');else i.removeAttribute('aria-invalid');}}
function admRender(j){
  const box=$('admBox');if(!box)return;
  if(j!==undefined){if(j===null||ADM.j!==j){ADM.mode='';ADM.ask=false;}ADM.j=j;if(j===null){ADM.msg='';ADM.kind='';ADM.err='';ADM.draft='';}}
  j=ADM.j;box.textContent='';
  if(!j||typeof j.adminSet!=='boolean'){box.hidden=true;return;}
  box.hidden=false;
  const stored=accAdmNow();
  box.appendChild(admEl('p','hint',t('admIntro')));
  if(!j.adminSet){
    box.appendChild(admEl('p','hint',t(j.canMail?'admMissing':'admNoMail')));
    if(j.canMail)box.appendChild(admBtn(t('admSend'),'',admSend,'admSendBtn'));
  }else if(stored&&ADM.mode!=='edit'){
    const f=admEl('div','field');const lb=admEl('label','',t('admL'));lb.htmlFor='admField';f.appendChild(lb);
    const row=admEl('div','lic-keyrow');const inp=admEl('input');inp.type='password';inp.id='admField';inp.readOnly=true;inp.autocomplete='off';inp.spellcheck=false;inp.value=admFmt(stored);row.appendChild(inp);
    const sh=admBtn(t('licShow'),'',b=>{const on=inp.type==='password';inp.type=on?'text':'password';b.textContent=t(on?'licHide':'licShow');b.setAttribute('aria-pressed',String(on));},'admShow');sh.setAttribute('aria-pressed','false');row.appendChild(sh);
    row.appendChild(admBtn(t('copy'),'',()=>{navigator.clipboard.writeText(inp.value).then(()=>toast(t('copied')),()=>{inp.type='text';inp.select();});},'admCopy'));
    f.appendChild(row);box.appendChild(f);
    box.appendChild(admBtn(t('admChange'),'btn-ghost',()=>{ADM.mode='edit';ADM.ask=false;ADM.draft='';ADM.err='';admSay('');admRender();const x=$('admIn');if(x)x.focus();},'admChange'));
  }else{
    box.appendChild(admEl('p','hint',t('admNone')));
    const f=admEl('div','field');const lb=admEl('label','',t('admL'));lb.htmlFor='admIn';f.appendChild(lb);
    const row=admEl('div','lic-keyrow');const inp=admEl('input');inp.type='text';inp.id='admIn';inp.maxLength=40;inp.autocomplete='off';inp.spellcheck=false;inp.setAttribute('autocapitalize','characters');inp.setAttribute('enterkeyhint','done');inp.setAttribute('aria-describedby','admErr');inp.placeholder='XXXX-XXXX-XXXX-XXXX-XXXX';inp.value=ADM.draft;
    if(ADM.err)inp.setAttribute('aria-invalid','true');
    inp.addEventListener('input',()=>{ADM.draft=inp.value;if(ADM.err)admErr('');});
    inp.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();admSave();}});
    row.appendChild(inp);
    row.appendChild(admBtn(t('admSave'),'',admSave,'admSave'));
    if(stored)row.appendChild(admBtn(t('admAskNo'),'btn-ghost',()=>{ADM.mode='';ADM.draft='';ADM.err='';admSay('');admRender();},'admCancel'));
    f.appendChild(row);
    const er=admEl('p','adm-err',ADM.err);er.id='admErr';er.setAttribute('role','alert');er.hidden=!ADM.err;f.appendChild(er);
    box.appendChild(f);
  }
  if(j.adminSet&&j.canMail){
    if(!ADM.ask)box.appendChild(admBtn(t('admLost'),'btn-ghost',()=>{ADM.ask=true;admSay('');admRender();const y=$('admAskYes');if(y)y.focus();},'admLost'));
    else{
      const c=admEl('div','term-confirm');c.setAttribute('role','group');c.appendChild(admEl('p','',t('admAsk')));
      const a=admEl('div','term-acts');a.appendChild(admBtn(t('admAskYes'),'',admSend,'admAskYes'));a.appendChild(admBtn(t('admAskNo'),'btn-ghost',()=>{ADM.ask=false;admRender();const l=$('admLost');if(l)l.focus();},'admAskNo'));
      c.appendChild(a);box.appendChild(c);
    }
  }
  const m=admEl('p','hint adm-msg'+(ADM.kind?' is-'+ADM.kind:''));m.id='admMsg';m.tabIndex=-1;m.setAttribute('role','status');m.setAttribute('aria-live','polite');m.textContent=ADM.msg;m.hidden=!ADM.msg;box.appendChild(m);
  box.setAttribute('aria-busy',ADM.busy?'true':'false');
}
async function admSave(){
  const inp=$('admIn');if(!inp||ADM.busy||!state.acc)return;
  const code=admNorm(inp.value),key=accLicNow();ADM.draft=inp.value;admSay('');
  if(!/^[A-Z2-9]{20}$/.test(code)){admErr(t('admBad'));inp.focus();return;}
  if(code===admNorm(key)){admErr(t('admIsKey'));inp.focus();return;}
  ADM.busy='admSave';ADM.err='';admRender();
  const back=msg=>{ADM.busy='';ADM.err=msg;admRender();const x=$('admIn');if(x)x.focus();};
  try{
    const r=await fetch(billApi()+'&action=check',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key,adminCode:code})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw 0;
    if(j.adminOk!==true){ADM.draft=admFmt(code);back(t('admBad'));return;}
    await accSetPrefs(()=>({adm:admFmt(code)}));
    ADM.busy='';ADM.mode='';ADM.ask=false;ADM.draft='';ADM.err='';ADM.msg=t('admSaved');ADM.kind='ok';ADM.j=j;
    licRenderInfo(j);TERM.key=key;termRender(j);admRender();wdrSync(true);BILL.key='';BILL.list=null;billLoad(true);
    const m=$('admMsg');if(m)m.focus();
  }catch(e){back(t('admSaveErr'));}
}
async function admSend(){
  if(ADM.busy||!state.acc)return;
  ADM.busy=$('admAskYes')?'admAskYes':'admSendBtn';admSay('');admRender();
  let msg='admSendErr';
  try{
    const r=await fetch(billApi()+'&action=admin_send',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key:accLicNow()})});
    const d=await r.json().catch(()=>({}));
    if(r.ok&&d.ok){
      msg='admSent';
      if(ADM.j)ADM.j.adminSet=true;
      if(accAdmNow()){try{await accSetPrefs(()=>({adm:''}));}catch(e){/* der alte Code ist auf dem Server ohnehin ungültig */}}
      ADM.mode='edit';ADM.ask=false;ADM.draft='';ADM.err='';
      if(TERM.j)termRender(TERM.j);wdrSync();BILL.key='';BILL.list=null;billLoad(true);
    }else if(r.status===429)msg='admRate';
    else if(d&&d.error==='no_email')msg='admNoMail';
  }catch(e){/* Netzwerkfehler: Meldung admSendErr */}
  ADM.busy='';ADM.msg=t(msg);ADM.kind=msg==='admSent'?'ok':'err';admRender();
  const x=msg==='admSent'?$('admIn'):($('admAskYes')||$('admSendBtn')||$('admLost'));if(x)x.focus();
}
/* =====================================================================
   MEIN KONTO – LAUFZEIT UND VERLÄNGERUNG (seit 2.118.0)
   Zwischen «Lizenz» und «Abrechnung und Belege». Zeigt Rhythmus, nächste Verlängerung bzw. Ablauf, einen vorgemerkten Wechsel und eine offene
   Verlängerungsrechnung. Aktionen: Rhythmus jährlich/monatlich ab der nächsten Verlängerung (LicenseApi «period»; keine Gutschrift, bezahlte
   Laufzeit bleibt) sowie Kündigen/Kündigung zurücknehmen zum Laufzeitende (bestehende Aktion «autorenew»). Beide Aktionen mit Bestätigung im Bereich
   (kein Browser-Dialog). Der Lizenzschlüssel geht nur im POST-Body an den Server.
   BACKWARD COMPATIBILITY: Daten kommen aus der bestehenden Abfrage «check» (neue Felder additiv). Fehlen sie (älterer Server), bleibt der Bereich
   verborgen. Manuell ausgestellte Lizenzen zeigen nur einen Hinweis. Kein neues Tresorfeld.
   BROWSER-KOMPATIBILITAET: echte Radio-Knöpfe und Schaltflächen, keine Overlays, keine Animation (Chromium, Firefox, Safari).
   ===================================================================== */
const TERM={key:'',j:null,busy:false};
function termHide(){TERM.j=null;const b=$('termBox');if(b)b.hidden=true;}
function termCycleWord(p){return t(p==='month'?'termMonthL':'termYearL');}
function termPrice(j,p){const a=j.amounts&&j.amounts[p];return typeof a==='number'?t(p==='month'?'termPerMonth':'termPerYear',{a:billFmtAmt(a)}):'';}
function termLine(box,a,b){const p=document.createElement('p');p.className='lic-line';const st=document.createElement('strong');st.textContent=a+': ';p.appendChild(st);p.appendChild(document.createTextNode(b));box.appendChild(p);}
function termNote(text,btnLbl,onBtn,primary){
  const d=document.createElement('div');d.className='term-note';const p=document.createElement('p');p.textContent=text;d.appendChild(p);
  if(btnLbl){const b=document.createElement('button');b.type='button';b.className='btn btn-sm'+(primary?'':' btn-ghost');b.textContent=btnLbl;b.addEventListener('click',()=>onBtn(b));d.appendChild(b);}
  $('termNotes').appendChild(d);
}
function termMsg(txt,near){const m=$('termMsg');m.textContent=txt||'';m.hidden=!txt; /* Meldung beim auslösenden Bereich (Rhythmus bzw. Kündigung) */
  const at=near&&$(near);if(txt&&at&&!at.hidden&&at.nextElementSibling!==m)at.after(m);}
function termCloseAsks(){
  $('termSwitchAsk').hidden=true;$('termCancelAsk').hidden=true;$('termCancel').setAttribute('aria-expanded','false');
}
function termRender(j){
  const box=$('termBox');if(!box)return;
  if(!j||typeof j.renewable!=='boolean'){termHide();return;} // älterer Server ohne die Felder von 2.118.0
  TERM.j=j;box.hidden=false;termCloseAsks();
  const sum=$('termSum'),notes=$('termNotes'),info=$('termInfo');sum.textContent='';notes.textContent='';info.hidden=true;
  const until=j.unlimited?t('licUnl'):billFmtDate(j.validUntil);
  if(!j.renewable){
    $('termCycleBox').hidden=true;$('termCancelBox').hidden=true;
    const k=j.manual?(j.unlimited?'termManual':'termManualUntil'):({expired:'termExpired',blocked:'termBlocked',pending:'termPendingPay'})[j.state]||'termUnavail';
    info.textContent=t(k,{d:until});info.hidden=false;return;
  }
  /* Zusammenfassung */
  termLine(sum,t('termCycle'),(j.period==='month'?t('termMonth'):t('termYear'))+(termPrice(j,j.period)?' · '+termPrice(j,j.period):''));
  termLine(sum,j.autoRenew?t('termNext'):t('termEnds'),until);
  /* Seit 2.119.0: Zahlungsart (automatisch über Payrexx bzw. Zahlungslink); ältere Server ohne Feld «autoPay»: keine Zeile */
  if(typeof j.autoPay==='boolean'&&(j.autoPay||j.online))termLine(sum,t('termPay'),t(j.autoPay?'termPayAuto':'termPayLink'));
  const st=document.createElement('span');st.className='bill-state'+(j.autoRenew?' is-paid':' is-warn');st.textContent=t(j.autoRenew?'termAuto':'termCancelled');sum.appendChild(st);
  /* Hinweise: Kulanzfrist, vorgemerkter Wechsel, offene Verlängerungsrechnung */
  if(j.state==='grace')termNote(t('termGrace',{d:until}));
  if(j.autoRenew&&j.nextPeriod&&j.nextPeriod!==j.period)termNote(t('termPending',{d:until,cycle:termCycleWord(j.nextPeriod),price:termPrice(j,j.nextPeriod)}),t('termUndoSwitch'),b=>termSetPeriod(j.period,b,true));
  const or=j.openRenewal;
  if(or&&or.number){
    /* Seit 2.119.0: automatische Belastung – angekündigt, läuft gerade, fehlgeschlagen (mit «Jetzt bezahlen»); ohne Zahlungsmittel: Rechnung + «Jetzt bezahlen» */
    const v={n:or.number,a:billFmtAmt(or.amount),d:billFmtDate(or.due)},pay=j.online&&accAdmNow()?t('termPayNow'):''; // seit 2.128.0: «Jetzt bezahlen» nur mit Verwaltungscode
    if(or.charging)termNote(t('termCharging',v));
    else if(j.autoPay&&or.tries>0)termNote(or.chargeAt?t('termChargeFail',Object.assign({},v,{d:billFmtDate(or.chargeAt)})):t('termChargeFinal',v),pay,termPayNow,true);
    else if(j.autoPay&&or.chargeAt)termNote(t('termChargeOn',Object.assign({},v,{d:billFmtDate(or.chargeAt)})));
    else termNote(t('termOpenInv',v),pay,termPayNow,true);
  }
  /* Seit 2.128.0: Rhythmuswechsel und Kündigung nur mit Verwaltungscode im Tresor (der Server prüft ihn ohnehin) */
  if(!accAdmNow()){termNote(t('termNeedAdm'));$('termCycleBox').hidden=true;$('termCancelBox').hidden=true;return;}
  /* Rhythmus (nur solange das Abo läuft) */
  const cb=$('termCycleBox');cb.hidden=!j.autoRenew;
  if(j.autoRenew){
    const cur=j.nextPeriod||j.period,y=$('termYear'),m=$('termMonth');
    y.checked=cur==='year';m.checked=cur==='month';
    $('termYearSub').textContent=termPrice(j,'year')+(typeof (j.amounts&&j.amounts.month)==='number'?' · '+t('termYearSave'):'');
    $('termMonthSub').textContent=termPrice(j,'month')?termPrice(j,'month')+' · '+t('termMonthFlex'):t('termMonthNa');
    const mOff=!j.monthOk&&cur!=='month';m.disabled=mOff;$('termMonthLbl').classList.toggle('off',mOff);
    const mo=$('termMonthOff');mo.hidden=!mOff;mo.textContent=mOff?t(j.club?'termMonthOffClub':'termMonthOffPay'):'';
    if(mOff)m.setAttribute('aria-describedby','termMonthOff');else m.removeAttribute('aria-describedby');
  }
  /* Kündigung */
  $('termCancelBox').hidden=false;
  $('termCancelH').textContent=t(j.autoRenew?'termCancelH':'termCancelledH');
  $('termCancelText').textContent=t(j.autoRenew?'termCancelText':'termCancelledText',{d:until});
  $('termCancel').hidden=!j.autoRenew;$('termResume').hidden=!!j.autoRenew;
}
function termPost(action,body){
  const api=billApi(),key=accLicNow();if(!api||!key)return Promise.reject(0);
  return fetch(api+'&action='+action,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(Object.assign({key,adminCode:accAdmNow()},body))}) // seit 2.128.0: Verwaltungscode
    .then(r=>r.json().catch(()=>({})).then(d=>{if(!r.ok)throw d&&d.error||'net';return d;}));
}
function termBusy(btn,on){
  if(on){btn.dataset.lbl=btn.textContent;btn.textContent=t('termSaving');}else if(btn.dataset.lbl){btn.textContent=btn.dataset.lbl;delete btn.dataset.lbl;}
  btn.disabled=on;btn.setAttribute('aria-busy',String(on));TERM.busy=on;
}
function termAfter(j,msg,focusId,near){
  licRenderInfo(j);termRender(j);termMsg(msg,near);
  BILL.key='';BILL.list=null;billLoad(true); // Kündigung/Wechsel ändern offene Verlängerungsrechnungen
  const f=focusId&&$(focusId);if(f&&!f.hidden&&!f.disabled)f.focus();else{const h=$('termH');h.tabIndex=-1;h.focus();}
}
function termErrText(e){if(/^admin_/.test(String(e)))return t('termErrAdm'); // seit 2.128.0
  return t(e==='month_unavailable'?'termErrMonth':(e==='payment_pending'?'termPayPending':(e==='unavailable'||e==='not_renewable'?'termUnavailNow':'termErr')));}
function termSetPeriod(p,btn,undo){
  if(TERM.busy||!TERM.j)return;termMsg('');termBusy(btn,true);
  const prev=TERM.j;
  termPost('period',{period:p}).then(j=>{termBusy(btn,false);
    const d=j.unlimited?t('licUnl'):billFmtDate(j.validUntil);
    termAfter(j,undo||(j.nextPeriod===j.period)?t('termSwitchUndone'):t('termSwitched',{d,cycle:termCycleWord(j.nextPeriod)}),undo?(j.period==='month'?'termMonth':'termYear'):null,'termCycleBox'); // 2.118.1: Fokus auf die gewählte Karte
  },e=>{termBusy(btn,false);termRender(prev);termMsg(termErrText(e),'termCycleBox');});
}
/* Seit 2.119.0: Zahlungslink für die offene Verlängerungsrechnung holen und zu Payrexx wechseln (dort wird das Zahlungsmittel gespeichert) */
function termPayNow(btn){
  if(TERM.busy)return;termMsg('');termBusy(btn,true);
  termPost('renew_pay',{}).then(j=>{if(!j||!j.payUrl||!/^https?:\/\//.test(j.payUrl))throw 'pay';location.href=j.payUrl;},
    e=>{termBusy(btn,false);termMsg(t(e==='nothing_open'?'termUnavailNow':'termPayErr'));});
}
function termSetAuto(on,btn){
  if(TERM.busy||!TERM.j)return;termMsg('');termBusy(btn,true);
  termPost('autorenew',{on}).then(j=>{termBusy(btn,false);
    const d=j.unlimited?t('licUnl'):billFmtDate(j.validUntil);
    termAfter(j,t(on?'termResumeDone':'termCancelDone',{d}),on?'termCancel':'termResume','termCancelBox');
  },e=>{termBusy(btn,false);termMsg(termErrText(e),'termCancelBox');});
}
{
  const y=$('termYear'),m=$('termMonth');
  const pick=()=>{
    const j=TERM.j;if(!j)return;const sel=m.checked?'month':'year',cur=j.nextPeriod||j.period;
    termMsg('');
    if(sel===cur){$('termSwitchAsk').hidden=true;return;}
    const d=j.unlimited?t('licUnl'):billFmtDate(j.validUntil);
    let txt=sel===j.period?t('termConfirmBack',{cycle:termCycleWord(sel)}):t('termConfirmSwitch',{d,cycle:termCycleWord(sel),price:termPrice(j,sel)});
    if(j.openRenewal&&j.openRenewal.number)txt+=' '+t('termConfirmInv',{n:j.openRenewal.number});
    $('termSwitchText').textContent=txt;$('termSwitchAsk').hidden=false;
  };
  if(y&&m){y.addEventListener('change',pick);m.addEventListener('change',pick);
    $('termSwitchGo').addEventListener('click',e=>termSetPeriod(m.checked?'month':'year',e.currentTarget,false));
    $('termSwitchNo').addEventListener('click',()=>{const j=TERM.j;if(!j)return;const cur=j.nextPeriod||j.period;y.checked=cur==='year';m.checked=cur==='month';$('termSwitchAsk').hidden=true;(cur==='month'?m:y).focus();});
    $('termCancel').addEventListener('click',()=>{
      const j=TERM.j;if(!j)return;const ask=$('termCancelAsk'),open=ask.hidden;termMsg('');
      if(open){const d=j.unlimited?t('licUnl'):billFmtDate(j.validUntil);let txt=t('termCancelAskText',{d});
        if(j.openRenewal&&j.openRenewal.number)txt+=' '+t('termCancelAskInv',{n:j.openRenewal.number});$('termCancelAskText').textContent=txt;}
      ask.hidden=!open;$('termCancel').setAttribute('aria-expanded',String(open));if(open)$('termCancelNo').focus();
    });
    $('termCancelNo').addEventListener('click',()=>{$('termCancelAsk').hidden=true;$('termCancel').setAttribute('aria-expanded','false');$('termCancel').focus();});
    $('termCancelYes').addEventListener('click',e=>termSetAuto(false,e.currentTarget));
    $('termResume').addEventListener('click',e=>termSetAuto(true,e.currentTarget));
    $('termBox').addEventListener('keydown',e=>{if(e.key!=='Escape')return;
      if(!$('termCancelAsk').hidden){e.preventDefault();$('termCancelNo').click();}else if(!$('termSwitchAsk').hidden){e.preventDefault();$('termSwitchNo').click();}});
  }
}
/* =====================================================================
   MEIN KONTO – 14-TÄGIGES WIDERRUFSRECHT (seit 2.136.0; Skript: withdraw.js, Bereich «wdrBox» vor «Konto löschen»)
   Vertragliches Widerrufsrecht gemäss AGB (nur Erstkauf, 14 Tage nach Zahlung, einmal je E-Mail/Zahlungsmittel, nur Privatkunden). Der Server entscheidet
   alles (LicenseApi «withdraw_info» / «withdraw»); der Bereich erscheint nur, wenn er «berechtigt» meldet. Schlüssel und Verwaltungscode nur im POST-Body.
   BACKWARD COMPATIBILITY: älterer Server ohne die Aktionen → Bereich bleibt verborgen. Kein neues Tresorfeld.
   ===================================================================== */
const WDR={c:null};
function wdrSync(force){
  const b=$('wdrBox');if(!b)return;
  const api=billApi();
  if(!window.TSU_WITHDRAW||!state.acc||!api||!accLicNow()||!accAdmNow()){b.hidden=true;b.textContent='';return;}
  if(!WDR.c)WDR.c=TSU_WITHDRAW.mount({box:b,lang:()=>lang,canAdmin:()=>!!accAdmNow(),btnClass:'btn btn-danger btn-sm',noteClass:'hint',
    post:(a,body)=>fetch(billApi()+'&action='+a,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify(Object.assign({key:accLicNow(),adminCode:accAdmNow()},body))})
      .then(r=>r.json().catch(()=>({})).then(d=>({status:r.status,data:d||{}}))),
    onDone:()=>{LICB.key='';BILL.key='';BILL.list=null;licLoad(true);billLoad(true);}}); // Lizenzstand und Belege neu laden
  WDR.c.refresh(!!force);
}
document.addEventListener('tsu-org-view',()=>{if(state.acc)applyDash();});
function setDash(tab,focus){state.accDash=tab;applyDash();
  if(tab==='org'){try{window.dispatchEvent(new Event('focus'));}catch(e){}} /* der Organisations-Abgleich (org.js) pausiert, solange sein Tab verborgen ist; «focus» stösst ihn beim Öffnen sofort an */
if(focus){const d=DASH.find(x=>x[0]===tab);if(d)$(d[1]).focus();}}
DASH.forEach(([k,b])=>{
  $(b).addEventListener('click',()=>{state.dashFly=Date.now();setDash(k,false);});
  $(b).addEventListener('keydown',e=>{ // Pfeiltasten wechseln den Tab (Tastaturzugang)
    const i=DASH.findIndex(x=>x[0]===k);let n=-1;
    if(e.key==='ArrowRight')n=(i+1)%DASH.length;else if(e.key==='ArrowLeft')n=(i+DASH.length-1)%DASH.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=DASH.length-1;
    if(n<0)return;e.preventDefault();state.dashFly=Date.now();setDash(DASH[n][0],true);
  });
});
function fmtDate(sec){const d=new Date(sec*1000);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear();}
$('accTabLogin').addEventListener('click',()=>setAccTab('login'));
$('accTabReg').addEventListener('click',()=>setAccTab('reg'));
$('accTabRec').addEventListener('click',()=>setAccTab('rec'));
/* Seit 2.111.0 (REGEL_Reiterwechsel_gleiten): Die Unterstreichung der Anmelde-Reiter gleitet zum gewählten Reiter wie im Team-Bereich
   (common.js, TSU_TABS.watch: 320 ms, transform; springt bei «Bewegung reduzieren»/schwachen Geräten). BACKWARD COMPATIBILITY: ohne TSU_TABS
   (älterer common.js im Cache) bleibt die Unterstreichung wie bisher am Reiter selbst. */
try{if(window.TSU_TABS&&TSU_TABS.watch)TSU_TABS.watch($('accTabLogin').parentNode,'acc');}catch(e){/* reine Darstellung */}
async function busy(form,fn){
  const btn=form.querySelector('button[type=submit]'),label=btn.textContent;btn.disabled=true;btn.textContent=t('accWorking');
  try{await fn();}finally{btn.disabled=false;btn.textContent=label;}
}
/* Seit 2.81.0 – Premium-Bestellung mit Konto: Die Seite «Preise» merkt sich Wahl und Rückkehradresse in sessionStorage «tsu_order_ret» (nur diese Browser-Sitzung,
   höchstens 30 Minuten). Nach Anmeldung, Registrierung (mit oder ohne E-Mail) oder Wiederherstellung führt afterLogin() automatisch zur Bestellung zurück; die
   Tab-Sitzung «tsu_acc_sess» wird dort gelesen. Ohne diesen Eintrag bleibt alles wie bisher. Nur Adressen derselben Website (Pfad mit «/») sind erlaubt. */
const ORD_RET='tsu_order_ret';
function ordCtx(){
  try{const o=JSON.parse(sessionStorage.getItem(ORD_RET)||'null');
    if(o&&typeof o.r==='string'&&/^\/(?!\/)/.test(o.r)&&(o.m==='new'||o.m==='login')&&Date.now()-(+o.t||0)<30*60*1000)return o;}catch(e){}
  return null;
}
function ordDrop(all){try{sessionStorage.removeItem(ORD_RET);if(all)sessionStorage.removeItem('tsuOrdAcc');}catch(e){}}
function ordUrl(o){return o.r.split('#')[0]+'#bestellen';}
async function afterLogin(){
  state.accTab='login';proAccAfter();
  if(state.pending){try{await accAddEntry(state.pending);toast(t('savedAcc'));}catch(e){toast(errMsg(e));}state.pending=null;}
  if(state.pendingLink){const l=parseAdminLink(state.pendingLink);state.pendingLink=null;if(l){try{const r=await accAddLinked(await entryFromLink(l));$('addLink').value='';toast(t(r==='kept'?'addKept':'addedAcc'));}catch(e){toast(errMsg(e));}}} // seit 2.139.3: geprüft und ohne stilles Überschreiben
  {const oc=ordCtx();if(oc){sessSave();ordDrop(false);try{sessionStorage.setItem('tsuOrdAcc',oc.m);}catch(e){}location.assign(ordUrl(oc));return;}} // 2.81.0: zurück zur Premium-Bestellung
  if(state.returnTo){const r=state.returnTo;state.returnTo=null;history.replaceState(null,'',r);return route();}
  renderAccount();
}
pkInit(); // seit 2.133.0: «Mit Passkey anmelden» über dem Formular (nur mit Passkey-fähigem Browser)
$('formLogin').addEventListener('submit',e=>{e.preventDefault();busy($('formLogin'),async()=>{
  const user=normUser($('lUser').value),pw=$('lPw').value;
  if(!validLogin(user))return toast(t(user.includes('@')?'errMail':'errUser'));
  try{await accLogin(user,pw);$('lPw').value='';await afterLogin();}
  catch(err){toast(err.code==='forbidden'||err.name==='OperationError'?t('errLogin'):errMsg(err));}
});});
/* Seit 2.13.0 – Komfort-Konto: Schieberegler «Maximale Sicherheit ↔ Komfort» (Standard: Sicherheit). */
function comfortOn(){return !!(state.features.comfort&&!$('comfortBox').hidden&&$('comfortSlider').value==='1');}
/* Seit 2.15.1: Anzeige (Titel, Symbol, Farben, Text) und Animation hängen an «on» (true = Super-sicher/Komfort). Beim Ziehen wechselt die
   Anzeige schon bei 50 %; die Animation läuft bei jedem Wechsel neu – «cs-up» (zu Ultra-sicher: Schild wächst) bzw. «cs-down» (zu Super-sicher: Schild schrumpft). */
function applyComfortVisual(on){
  const box=$('comfortBox');const mode=on?'comfort':'max';
  $('comfortDesc').textContent=t(on?'comfortDescComfort':'comfortDescMax');
  $('comfortState').textContent=t(on?'sliderComfort':'sliderMax');$('comfortStateSub').textContent=t(on?'sliderComfortSub':'sliderMaxSub');$('comfortStateNote').textContent=on?t('sliderComfortNote'):'';
  if(box.dataset.mode!==undefined&&box.dataset.mode!==mode){
    box.classList.remove('cs-burst','cs-up','cs-down');void box.offsetWidth;box.classList.add('cs-burst',on?'cs-down':'cs-up');
    clearTimeout(box._csT);box._csT=setTimeout(()=>box.classList.remove('cs-burst','cs-up','cs-down'),1300);}
  box.dataset.mode=mode;box.classList.toggle('is-comfort',on);
}
function updateComfortText(){const sl=$('comfortSlider');const on=sl.value==='1';
  applyComfortVisual(on);
  $('comfortHint').textContent=t(on?'comfortHintOn':'comfortHintMax');
  sl.setAttribute('aria-valuetext',t(on?'sliderComfort':'sliderMax')+' – '+t(on?'sliderComfortSub':'sliderMaxSub')+(on?', '+t('sliderComfortNote'):''));
  const box=$('comfortBox');if(!box.classList.contains('cs-drag'))box.style.setProperty('--cs-p',on?'0':'1');}
$('comfortSlider').addEventListener('input',updateComfortText);
/* Seit 2.15.0: Schieberegler per Maus, Finger und Stift ziehbar (Pointer Events). Der Griff folgt dem Zeiger frei entlang der Linie;
   beim Loslassen wechselt der Zustand, wenn er um mehr als 20 % der Linienlänge in eine Richtung bewegt wurde, sonst springt er zurück.
   Position p: 0 = links («Super-sicher», Wert 1), 1 = rechts («Ultra-sicher», Wert 0). Das native Feld bleibt für Tastatur/Screenreader. */
(function(){
  const wrap=document.querySelector('.cs-track-wrap'),box=$('comfortBox'),sl=$('comfortSlider');if(!wrap)return;
  const SNAP=0.2;let d=null;
  const stateP=()=>sl.value==='1'?0:1;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const setP=p=>box.style.setProperty('--cs-p',String(p));
  wrap.addEventListener('pointerdown',e=>{
    if(e.button!==undefined&&e.button!==0)return;
    const r=wrap.getBoundingClientRect();if(!r.width)return;
    const onThumb=!!e.target.closest('.cs-thumb');
    const start=stateP();
    d={id:e.pointerId,x0:e.clientX,r,start,p0:onThumb?start:clamp((e.clientX-r.left)/r.width),moved:false,p:start};
    d.p=d.p0;box.classList.add('cs-drag');setP(d.p);if(!onThumb)applyComfortVisual(d.p<0.5);
    try{wrap.setPointerCapture(e.pointerId);}catch(_){}
    e.preventDefault();
  });
  wrap.addEventListener('pointermove',e=>{
    if(!d||e.pointerId!==d.id)return;
    if(Math.abs(e.clientX-d.x0)>3)d.moved=true;
    // Griff auf dem Griff: relative Bewegung; Klick auf die Linie: Griff springt unter den Zeiger
    d.p=clamp(d.p0+(e.clientX-d.x0)/d.r.width);setP(d.p);
    applyComfortVisual(d.p<0.5);   // Anzeige + Animation wechseln, sobald die Mitte (50 %) überschritten wird
  });
  function end(e,cancel){
    if(!d||e.pointerId!==d.id)return;
    const st=d;d=null;try{wrap.releasePointerCapture(e.pointerId);}catch(_){}
    box.classList.remove('cs-drag');
    let target=st.start;                       // Standard: zurück zum Ausgangszustand
    if(!cancel){const dp=st.p-st.start;if(Math.abs(dp)>SNAP)target=dp>0?1:0;}
    const wantValue=target===1?'0':'1';
    if(sl.value!==wantValue){sl.value=wantValue;sl.dispatchEvent(new Event('input',{bubbles:true}));}
    else{setP(stateP());updateComfortText();}   // zurückfedern; Anzeige wieder zum gespeicherten Zustand
  }
  wrap.addEventListener('pointerup',e=>end(e,false));
  wrap.addEventListener('pointercancel',e=>end(e,true));
  wrap.addEventListener('lostpointercapture',e=>{if(d&&e.pointerId===d.id)end(e,true);});
})();

/* Seit 2.152.1: Hinweis unter «Neues Passwort» (Kontoeinstellungen) je Kontoart: Komfort-Konto = E-Mail-Link, «Ultra-sicher» mit E-Mail = Schlüssel-Mail, ohne E-Mail = Wiederherstellungscode (Text wie bisher). */
function renderPwHint(){const a=state.acc,h=$('pwHint');if(h&&a)h.textContent=t(a.type==='mail'?(a.comfort?'accPwHintC':'accPwHintM'):'accPwHint');}
function renderModeBox(){
  renderPwHint();
  const a=state.acc,show=!!(a&&a.type==='mail'&&state.features.mail&&(state.features.comfort||a.comfort));
  $('modeBox').hidden=!show;if(!show)return;
  $('modeText').textContent=t(a.comfort?'modeComfortText':'modeMaxText');
  $('btnMode').textContent=t(a.comfort?'modeToMax':'modeToComfort');
  modeConfirmClose(false);
}
/* Seit 2.150.0: Der Wechsel auf «Ultra-sicher» (Zero-Knowledge, Hinterlegung wird gelöscht) braucht eine ausdrückliche Bestätigung:
   Folgen anzeigen, Häkchen setzen, erst dann ist der Knopf aktiv (gleiches Muster wie beim Löschlink). Ersetzt dafür die Browser-Rückfrage confirm().
   BACKWARD COMPATIBILITY: API-Aufruf (acc_key_mail mit comfort:false) und der Wechsel auf Komfort (weiter mit confirm()) sind unverändert. */
function modeConfirmOpen(){
  const p=$('modeConfirm');if(!p)return false;
  $('modeMaxOk').checked=false;$('btnModeGo').disabled=true;
  p.hidden=false;$('btnMode').hidden=true;
  try{$('modeConfirmH').focus();}catch(e){}
  return true;
}
function modeConfirmClose(refocus){
  const p=$('modeConfirm');if(!p||p.hidden)return;
  p.hidden=true;$('btnMode').hidden=false;$('modeMaxOk').checked=false;$('btnModeGo').disabled=true;
  if(refocus)try{$('btnMode').focus();}catch(e){}
}
async function doSwitchMode(to){
  const a=state.acc;if(!a||a.type!=='mail')return;
  try{
    const code=b32enc(crypto.getRandomValues(new Uint8Array(20)));
    const rec=await splitBits(await recBits(code,a.user));
    await api('acc_key_mail',{body:{user:a.user,auth:a.auth,code,lang,comfort:to,authRec:rec.auth,wrappedRec:await wrapKey(rec.kek,a.vkRaw)}});
    a.comfort=to;renderAccount();toast(t('modeChanged'));
  }catch(err){toast(err.code==='comfort_unavailable'?t('errComfort'):errMsg(err));}
}
async function switchMode(){
  const a=state.acc;if(!a||a.type!=='mail')return;
  const to=!a.comfort;
  if(!to){if(modeConfirmOpen())return;if(!confirm(t('confirmToMax')))return;} /* ohne neues Element (alte Vorlage im Cache): Rückfrage wie bisher */
  else if(!confirm(t('confirmToComfort')))return;
  await doSwitchMode(to);
}
$('btnMode').addEventListener('click',switchMode);
if($('modeConfirm')){
  $('modeMaxOk').addEventListener('change',()=>{$('btnModeGo').disabled=!$('modeMaxOk').checked;});
  $('btnModeCancel').addEventListener('click',()=>modeConfirmClose(true));
  $('btnModeGo').addEventListener('click',async()=>{
    if(!$('modeMaxOk').checked)return;
    const b=$('btnModeGo');b.disabled=true;
    await doSwitchMode(false);
    if(state.acc&&state.acc.comfort){b.disabled=false;} /* Fehler: Bestätigung bleibt offen */
  });
}
/* ---------- Konto per E-Mail-Bestätigung löschen (seit 2.140.0) ----------
   Schritt 1 (Tab «Passwort vergessen»): Löschlink an die Adresse senden. Die Antwort ist immer gleich.
   Schritt 2 (Link #del.<Adresse>.<Token>): Folgen anzeigen, Häkchen verlangen, dann acc_del_confirm.
   BACKWARD COMPATIBILITY: nur neue Elemente und Aktionen. Meldet ein älterer Server unknown_action, erscheint die übliche Fehlermeldung. */
/* Wartezeit von 60 s nach der Registrierung und zwischen zwei Mails (Server: FormApi::MAIL_GAP). Der Server antwortet bewusst immer gleich, damit nichts über
   bestehende Konten verraten wird. Die klare Meldung kommt darum aus dem Browser: Er merkt sich (nur in dieser Tab-Sitzung), wann er selbst eine Mail
   ausgelöst hat. Eine andere Person kann daraus nichts über fremde Adressen lernen. */
const MAIL_GAP_MS=60000;
function mailStamp(user){try{sessionStorage.setItem('tsu_mail_at',JSON.stringify({u:user,t:Date.now()}));}catch(e){}}
function mailWait(user){try{const o=JSON.parse(sessionStorage.getItem('tsu_mail_at')||'null');if(o&&o.u===user){const left=Math.ceil((o.t+MAIL_GAP_MS-Date.now())/1000);return left>0?Math.min(left,60):0;}}catch(e){}return 0;}
$('formDelMail').addEventListener('submit',e=>{e.preventDefault();busy($('formDelMail'),async()=>{
  const user=normUser($('dmUser').value);
  if(!validEmail(user))return toast(t('errMail'));
  const w=mailWait(user);if(w>0)return toast(t('delWait',{s:w}));
  try{await api('acc_del_mail',{body:{user,lang}});mailStamp(user);toast(t('delMailSent'));}catch(err){toast(errMsg(err));}
});});
$('delOk').addEventListener('change',()=>{$('btnDelGo').disabled=!$('delOk').checked;});
$('btnDelCancel').addEventListener('click',()=>{state.delLink=null;$('delOk').checked=false;$('btnDelGo').disabled=true;renderAccount();});
$('formDel').addEventListener('submit',async e=>{
  e.preventDefault();
  const d=state.delLink;if(!d||!$('delOk').checked)return;
  const btn=$('btnDelGo'),label=btn.textContent;btn.disabled=true;btn.textContent=t('delWorking');
  try{
    await api('acc_del_confirm',{body:{user:d.user,code:d.code}});
    if(state.acc&&state.acc.user===d.user){sessClear();state.acc=null;}
    state.delLink=null;state.delDone=d.user;$('delOk').checked=false;
    renderAccount();const h=$('delDoneH');if(h)h.focus();
  }catch(err){
    toast(err.code==='forbidden'?t('delBad'):err.code==='org_admin'?t('delOrgAdmin'):errMsg(err));
    btn.disabled=!$('delOk').checked;
  }finally{btn.textContent=label;}
});
$('btnDelReg').addEventListener('click',()=>{
  const u=state.delDone;state.delDone=false;state.accTab='reg';renderAccount();
  if(typeof u==='string'&&u){state.regTypeTouched=false;updateRegType();$('rUser').value=u;}
});
$('formResetMail').addEventListener('submit',e=>{e.preventDefault();busy($('formResetMail'),async()=>{
  const user=normUser($('rmUser').value);
  if(!validEmail(user))return toast(t('errMail'));
  try{await api('acc_reset_mail',{body:{user,lang}});toast(t('forgotMailSent'));}catch(err){toast(errMsg(err));}
});});
function regType(){const c=document.querySelector('input[name=accType]:checked');return c?c.value:'zk';}
function updateRegType(){
  const off=!state.features.mail;
  $('typeMail').disabled=off;$('typeMailLbl').classList.toggle('off',off);$('mailOff').hidden=!off;
  // Standard: mit E-Mail, sobald verfügbar – ausser die Person hat selbst gewählt.
  if(!state.regTypeTouched||(off&&$('typeMail').checked))$(off?'typeZk':'typeMail').checked=true;
  const m=regType()==='mail';
  $('rUserLbl').textContent=t(m?'accMail':'accUser');$('rUserHint').textContent=t(m?'accMailHint':'accUserHint');
  $('rPwHint').textContent=t(m?'accPwHintShort':'accPwHint');
  $('comfortBox').hidden=!(m&&state.features.comfort);
  /* Seit 2.145.0: Schieberegler als Option am Formularende («Für Privacy-Nerds»), Hinweis zur Standardstufe über dem Button.
     BACKWARD COMPATIBILITY: Die Auswahl wirkt unverändert über comfortOn() (Box nicht verborgen und Wert 1); nur die Lage im Formular ändert sich. */
  const nerdOn=!$('comfortBox').hidden;$('comfortNerd').hidden=!nerdOn;$('comfortHint').hidden=!nerdOn;
  updateComfortText();
  $('rUser').type=m?'email':'text';$('rUser').autocomplete=m?'email':'username';
}
document.querySelectorAll('input[name=accType]').forEach(r=>r.addEventListener('change',()=>{state.regTypeTouched=true;updateRegType();}));
async function loadFeatures(){
  if(state.featuresLoaded)return;
  try{state.features=await api('acc_features',{method:'GET'});state.featuresLoaded=true;}catch(e){}
  if(state.features&&state.features.mail)state.orgMounted=''; // Seit 2.61.0: Organisations-Ansicht neu aufbauen (E-Mail-Einladung verfügbar)
  if(state.view==='account')renderAccount();
}
$('formReg').addEventListener('submit',e=>{e.preventDefault();busy($('formReg'),async()=>{
  const user=normUser($('rUser').value),pw=$('rPw').value,withMail=regType()==='mail';
  if(withMail&&!validEmail(user))return toast(t('errMail'));
  if(!withMail&&!validUser(user))return toast(t('errUser'));
  if([...pw].length<10)return toast(t('errPwShort'));
  if(pw!==$('rPw2').value)return toast(t('errPwMatch'));
  if(withMail){
    /* Seit 2.144.0: Adresse zuerst mit Code oder Link bestätigen (Server erzeugt beides). Abbrechen = Adresse korrigieren, nichts wird angelegt.
       BACKWARD COMPATIBILITY: Meldet der Server kein «mv» (Option aus, älterer Server), geht es wie bisher ohne Bestätigung weiter. */
    const ask=async()=>{if(!window.TSU_MAILVERIFY)return '';const p=await TSU_MAILVERIFY(user,{post:(a,b)=>api(a,{body:b}),lang,editable:true});if(p===null){const f=$('rUser');if(f)f.focus();}return p;};
    let proof='';
    if(state.features&&state.features.mv){proof=await ask();if(proof===null)return;}
    try{
      try{await accRegister(user,pw,'mail',comfortOn(),proof);}
      catch(err){if(err.code!=='mail_unverified'||proof)throw err;proof=await ask();if(!proof)return;await accRegister(user,pw,'mail',comfortOn(),proof);}
      mailStamp(user);$('rPw').value=$('rPw2').value='';toast(t(proof?'regDone':'verifySent'));await afterLogin();
    }
    catch(err){toast(err.code==='user_taken'?t('errMailTaken'):errMsg(err));}
    return;
  }
  try{state.recCode=await accRegister(user,pw,'zk');$('rPw').value=$('rPw2').value='';$('recOk').checked=false;$('btnRecContinue').disabled=true;renderAccount();}
  catch(err){toast(errMsg(err));}
});});
$('formRec').addEventListener('submit',e=>{e.preventDefault();busy($('formRec'),async()=>{
  const user=normUser($('cUser').value),pw=$('cPw').value;
  if(!validLogin(user))return toast(t(user.includes('@')?'errMail':'errUser'));
  try{b32dec($('cCode').value);}catch(err){return toast(t('errCodeFmt'));}
  if([...pw].length<10)return toast(t('errPwShort'));
  if(pw!==$('cPw2').value)return toast(t('errPwMatch'));
  try{await accRecover(user,$('cCode').value,pw);$('cCode').value=$('cPw').value=$('cPw2').value='';toast(t('pwChanged'));await afterLogin();}
  catch(err){toast(err.code==='forbidden'||err.name==='OperationError'?t('errRecCode'):errMsg(err));}
});});
/* Schlüssel-Link aus der E-Mail: /konto#key.<E-Mail b64u>.<Code>
   Der Code bleibt im Browser (Fragment geht nie an den Server) und wird sofort aus der
   Adresse entfernt. Die Adresse gilt als bestätigt, sobald der Code nachgewiesen ist. */
async function handleAccHash(){
  // Seit 2.89.1: #mfa (z. B. aus dem Pflicht-2FA-Hinweis der Organisation) öffnet den Tab «Einstellungen» und springt zur Zwei-Faktor-Verwaltung.
  if(location.hash==='#mfa'){
    if(state.acc){state.accDash='set';applyDash();const go=()=>{const m=$('mfa');if(m)m.scrollIntoView({block:'start'});};requestAnimationFrame(go);document.addEventListener('tsu-mfa-ready',()=>setTimeout(go,50),{once:true});}
    return;
  }
  // Seit 2.140.0: #delmail (aus dem 2FA-Dialog «Gerät verloren») öffnet «Passwort vergessen» mit dem Formular zum Löschen per E-Mail
  if(location.hash==='#delmail'){
    history.replaceState(null,'',location.pathname+location.search);
    if(!state.acc){state.delLink=null;state.delDone=false;state.accTab='rec';renderAccount();const f=$('dmUser');if(f&&!$('formDelMail').hidden){$('formDelMail').scrollIntoView({block:'center'});f.focus();}}
    return;
  }
  // Seit 2.6.0: /umfragen?mode=account#registrieren öffnet direkt «Konto erstellen» (Startseite)
  if(/^#(registrieren|register)$/.test(location.hash)){
    history.replaceState(null,'',location.pathname+location.search);
    if(!state.acc){state.accTab='reg';renderAccount();}
    return;
  }
  // Seit 2.2.0: #add=<Admin-Link> von der Terminsuche (oder Umfrage) → Link ins Feld übernehmen;
  // angemeldet sofort speichern, sonst nach der Anmeldung. Der Link bleibt im Browser.
  const am=location.hash.match(/^#add=(.+)$/);
  if(am){
    history.replaceState(null,'',location.pathname+location.search);
    let link='';try{link=decodeURIComponent(am[1]);}catch(e){}
    if(!parseAdminLink(link))return toast(t('errLinkFormat'));
    $('addLink').value=link;
    if(state.acc){$('formAddLink').requestSubmit();}else{state.pendingLink=link;toast(t('addLinkAfterLogin'));}
    return;
  }
  // Seit 2.64.0: Bestätigung der neuen E-Mail-Adresse: #chg.<Konto-Schlüssel>.<Adresse b64u>.<Code>
  const cm=location.hash.match(/^#chg\.([a-f0-9]{64})\.([A-Za-z0-9_-]+)\.([A-Za-z2-7]{32})(?:\.([A-Za-z2-7]{32}))?$/); // seit 2.144.0: optional Server-Token (5. Teil)
  if(cm){
    history.replaceState(null,'',location.pathname);
    let nu='';try{nu=normUser(dec.decode(b64u.dec(cm[2])));}catch(e){}
    if(!validLogin(nu))return toast(t('emlBad'));
    try{
      await api('acc_email_confirm',{body:Object.assign({key:cm[1],newUser:nu,code:cm[3].toUpperCase()},cm[4]?{nonce:cm[4].toUpperCase()}:{})});
      sessClear();state.acc=null;state.emlPending='';state.keyLink=null;state.accTab='login';renderAccount();$('lUser').value=nu;toast(t('emlDone'));
    }catch(err){toast(err.code==='forbidden'?t('emlBad'):(window.__emlCtx=true,errMsg(err)));window.__emlCtx=false;}
    return;
  }
  // Seit 2.144.0: Bestätigungslink aus der E-Mail: #mv.<id>.<Token>. Bestätigt die Anforderung beim Server. Der wartende Tab (Dialog) merkt das von selbst.
  const vm=location.hash.match(/^#mv\.([a-f0-9]{40})\.([A-Za-z2-7]{32})$/);
  if(vm){
    history.replaceState(null,'',location.pathname+location.search);
    let ok=false;try{ok=!!(await api('mv_link',{body:{id:vm[1],tok:vm[2].toUpperCase()}})).ok;}catch(e){ok=false;}
    if(window.TSU_MAILVERIFY)TSU_MAILVERIFY.landing(ok,lang);else toast(ok?t('verifyOk'):t('errBadKey'));
    return;
  }
  // Seit 2.140.0: Löschlink aus der E-Mail: #del.<Adresse b64u>.<Token>. Das Fragment geht nie an den Server und wird sofort aus der Adresszeile entfernt.
  const dm=location.hash.match(/^#del\.([A-Za-z0-9_-]+)\.([A-Za-z2-7]{32})$/);
  if(dm){
    history.replaceState(null,'',location.pathname);
    let du='';try{du=normUser(dec.decode(b64u.dec(dm[1])));}catch(e){}
    if(!validEmail(du))return toast(t('delBad'));
    state.keyLink=null;state.delDone=false;state.delLink={user:du,code:dm[2].toUpperCase()};
    renderAccount();
    const h=$('delH');if(h)h.focus();
    return;
  }
  const m=location.hash.match(/^#key\.([A-Za-z0-9_-]+)\.([A-Za-z2-7]{32})$/);
  if(!m)return;
  history.replaceState(null,'',location.pathname);
  let user='';try{user=normUser(dec.decode(b64u.dec(m[1])));}catch(e){}
  if(!validLogin(user))return toast(t('errBadKey'));
  try{
    const rec=await splitBits(await recBits(m[2],user));
    await api('acc_verify',{body:{user,authRec:rec.auth}});
    if(state.acc&&state.acc.user===user){state.acc.verified=true;toast(t('verifyOk'));}
    else{sessClear();state.acc=null;state.keyLink={user,code:m[2]};}
  }catch(err){toast(err.code==='forbidden'?t('errBadKey'):errMsg(err));}
  renderAccount();
}
$('formKeyPw').addEventListener('submit',e=>{e.preventDefault();busy($('formKeyPw'),async()=>{
  const pw=$('kPw').value,k=state.keyLink;if(!k)return;
  if([...pw].length<10)return toast(t('errPwShort'));
  if(pw!==$('kPw2').value)return toast(t('errPwMatch'));
  try{await accRecover(k.user,k.code,pw);state.keyLink=null;$('kPw').value=$('kPw2').value='';toast(t('pwChanged'));await afterLogin();}
  catch(err){toast(err.code==='forbidden'||err.name==='OperationError'?t('errBadKey'):errMsg(err));}
});});
$('btnKeyLogin').addEventListener('click',()=>{const u=state.keyLink&&state.keyLink.user;state.keyLink=null;state.accTab='login';renderAccount();if(u)$('lUser').value=u;});

/* ---------- E-Mail-Adresse ändern (seit 2.64.0) ----------
   Schritt 1 (angemeldet): neue Adresse + NEUER Wiederherstellungs-Code (an die neue Adresse gemailt, an die neue Adresse gebunden).
   Schritt 2 (Link #chg.<Konto>.<Adresse>.<Code>): Server tauscht die Adresse. Passwort/Tresor/2FA/Organisation bleiben unverändert.
   BACKWARD COMPATIBILITY: Konten ohne Änderung verhalten sich exakt wie bisher. */
function renderEmailBox(){
  const a=state.acc,show=!!(a&&a.type==='mail'&&state.features.mail);
  $('emlBox').hidden=!show;if(!show)return;
  $('emlNote').hidden=!state.emlPending;if(state.emlPending)$('emlNote').textContent=t('emlSent',{mail:state.emlPending});
}
$('formEml').addEventListener('submit',e=>{e.preventDefault();busy($('formEml'),async()=>{
  const a=state.acc;if(!a||a.type!=='mail')return;
  const nu=normUser($('emlNew').value);
  if(!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(nu))return toast(t('errMail'));
  if(nu===a.user)return toast(t('emlSame'));
  window.__emlCtx=true;
  try{
    const code=b32enc(crypto.getRandomValues(new Uint8Array(20)));
    const rec=await splitBits(await recBits(code,nu));
    await api('acc_email_change',{body:{user:a.user,auth:a.auth,newUser:nu,code,lang,authRec:rec.auth,wrappedRec:await wrapKey(rec.kek,a.vkRaw)}});
    state.emlPending=nu;$('emlNew').value='';renderEmailBox();toast(t('emlSent',{mail:nu}));
  }catch(err){toast(errMsg(err));}
  finally{window.__emlCtx=false;}
});});
/* Neue Schlüssel-Mail (angemeldet): neuer Code ersetzt den alten. */
async function sendKeyMail(){
  const a=state.acc;if(!a||a.type!=='mail')return;
  try{
    const code=b32enc(crypto.getRandomValues(new Uint8Array(20)));
    const rec=await splitBits(await recBits(code,a.user));
    await api('acc_key_mail',{body:{user:a.user,auth:a.auth,code,lang,authRec:rec.auth,wrappedRec:await wrapKey(rec.kek,a.vkRaw)}});
    toast(t('resent'));
  }catch(err){toast(errMsg(err));}
}
$('btnResend').addEventListener('click',sendKeyMail);
$('btnKeyMail').addEventListener('click',sendKeyMail);
$('recOk').addEventListener('change',()=>{$('btnRecContinue').disabled=!$('recOk').checked;});
$('btnRecCopy').addEventListener('click',()=>{navigator.clipboard.writeText(fmtCode(state.recCode)).then(()=>toast(t('copied')),()=>{});});
$('btnRecDl').addEventListener('click',()=>download(new Blob([t('recFile',{user:state.acc.user,code:fmtCode(state.recCode),host:location.host})],{type:'text/plain;charset=utf-8'}),'terminsuche-wiederherstellungscode.txt'));
$('btnRecContinue').addEventListener('click',async()=>{state.recCode=null;$('recCode').textContent='';await afterLogin();});
$('accOrderBack').addEventListener('click',()=>{const oc=ordCtx();ordDrop(true);if(oc)location.assign(ordUrl(oc));else renderAccount();}); // 2.81.0: ohne Konto bestellen
/* Seit 2.89.1: «Abmelden» im Kopf-Menü (common.js) von jeder Ansicht aus: gleicher Ablauf wie die Schaltfläche in der Konto-Ansicht */
document.addEventListener('tsu-logout',()=>{if(!state.acc)return;sessClear();state.acc=null;state.keyLink=null;state.pending=null;state.accTab='login';state.accDash='';renderAccBtn();if(state.view==='account')renderAccount();});
/* Seit 2.89.14: Button «Abmelden» im Dashboard entfernt (Abmelden im Kopfzeilen-Menü). Der Listener bleibt für ältere Seitenvorlagen mit dem Button erhalten. */
{const lo=$('btnLogout');if(lo)lo.addEventListener('click',()=>{sessClear();state.acc=null;state.keyLink=null;state.pending=null;state.accTab='login';renderAccount();});}
$('formPw').addEventListener('submit',e=>{e.preventDefault();busy($('formPw'),async()=>{
  const pw=$('pNew').value;
  if([...pw].length<10)return toast(t('errPwShort'));
  if(pw!==$('pNew2').value)return toast(t('errPwMatch'));
  try{
    const a=state.acc,newSalt=b64u.enc(crypto.getRandomValues(new Uint8Array(16)));
    const nw=await splitBits(await pwBits(pw,newSalt));
    await api('acc_password',{body:Object.assign({user:a.user,auth:a.auth,newSalt,newAuth:nw.auth,newWrappedPw:await wrapKey(nw.kek,a.vkRaw)},await pkAuthField(a.vkRaw,a.user,nw.auth))});
    a.auth=nw.auth;sessSave();$('pNew').value=$('pNew2').value='';toast(t('pwChanged'));
  }catch(err){toast(errMsg(err));}
});});
$('btnDeleteAcc').addEventListener('click',async()=>{
  if(!await TSU_CONFIRM(t('confirmDeleteAcc')))return;
  try{await api('acc_delete',{body:{user:state.acc.user,auth:state.acc.auth}});sessClear();state.acc=null;state.accTab='login';toast(t('accDeleted'));renderAccount();}catch(e){toast(errMsg(e));}
});
/* Seit 2.61.0 – «Mein Konto und alle Daten löschen». ZERO-KNOWLEDGE: Der Server kennt die Umfragen eines Kontos nicht (die Admin-Links
   liegen verschlüsselt im Tresor). Deshalb löscht der BROWSER jede gespeicherte Umfrage/Terminsuche mit ihrem Admin-Token und danach das Konto.
   Reihenfolge: (1) Passwort prüfen, (2) Organisations-Admin ausschliessen, (3) Umfragen löschen, (4) Tresor leeren, (5) Konto löschen.
   Schlägt (3) für einzelne Einträge fehl, wird das Konto NICHT gelöscht, damit nichts verwaist; erledigte Einträge verschwinden aus dem Tresor. */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* Ergebnis: 'ok' (gelöscht oder schon weg), 'skip' (Link ungültig, Server verweigert), 'fail' (Netzwerk/Serverfehler) */
async function deleteEntryOnServer(en){
  for(let attempt=0;attempt<12;attempt++){
    let status=0,code='';
    try{
      if(en.kind==='termin'){
        const r=await fetch(TSU.apiTermin+'&action=delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:en.id,token:en.tok}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
        status=r.status;
      }else{
        await api('delete',{body:{id:en.id,token:en.tok}});status=200;
      }
    }catch(err){status=(err&&err.status)||0;code=(err&&err.code)||'';}
    if(status>=200&&status<300)return 'ok';
    if(status===404||code==='not_found')return 'ok';
    if(status===403||code==='forbidden')return 'skip';
    if(status===429||code==='rate_limited'){await sleep(10000);continue;}
    return 'fail';
  }
  return 'fail';
}
function delAllBusy(on){
  state.delBusy=on;
  ['delPw','delAllOk','btnDelAllGo','btnDelAllCancel'].forEach(id=>{$(id).disabled=on;});
  if(!on)$('btnDelAllGo').disabled=!$('delAllOk').checked;
}
function delAllClose(){
  $('formDelAll').hidden=true;$('btnDelAll').setAttribute('aria-expanded','false');
  $('delPw').value='';$('delAllOk').checked=false;$('btnDelAllGo').disabled=true;$('delAllProg').hidden=true;$('delAllProg').textContent='';
}
$('btnDelAll').addEventListener('click',()=>{
  const a=state.acc;if(!a||state.delBusy)return;
  const n=a.forms.length;
  $('delAllText').textContent=t(n?'delAllText':'delAllNone',{n});
  $('delUserHidden').value=a.user;
  $('formDelAll').hidden=false;$('btnDelAll').setAttribute('aria-expanded','true');
  $('delPw').focus();
});
$('btnDelAllCancel').addEventListener('click',()=>{if(!state.delBusy)delAllClose();});
$('delAllOk').addEventListener('change',()=>{$('btnDelAllGo').disabled=!$('delAllOk').checked||!!state.delBusy;});
$('formDelAll').addEventListener('submit',async e=>{
  e.preventDefault();
  const a=state.acc;if(!a||state.delBusy)return;
  if(!$('delAllOk').checked)return toast(t('delAllNeedOk'));
  const pw=$('delPw').value;if(!pw)return toast(t('delAllNeedPw'));
  delAllBusy(true);
  try{
    // (1) Passwort prüfen – vor jeder Löschung
    const {salt}=await api('acc_salt',{body:{user:a.user}});
    const {auth}=await splitBits(await pwBits(pw,salt));
    if(auth!==a.auth){toast(t('errDelPw'));return;}
    // (2) Admin einer Organisation kann das Konto nicht löschen (zuerst die Organisation löschen) – vor dem Löschen der Umfragen prüfen
    const orgAdminBlock=()=>{toast(window.TSU_ORG?TSU_ORG.text(ORG_HOST,'errAdminDel'):t('errNet'));};
    if(a.org){orgAdminBlock();return;}
    try{const s=await api('org_state',{body:{user:a.user,auth}});if(s&&((s.org&&s.org.role==='admin')||(s.orgs||[]).some(o=>o.role==='admin'))){orgAdminBlock();return;}}
    catch(err){if(err&&(err.code==='mfa_required'||err.code==='locked'||err.code==='forbidden'))throw err;} // Organisation nicht verfügbar o. ä.: kein Hindernis
    // (3) Umfragen und Terminsuchen löschen
    const list=a.forms.slice(),gone=new Set();let skipped=0,failed=0;
    for(let i=0;i<list.length;i++){
      $('delAllProg').hidden=false;$('delAllProg').textContent=t('delAllProg',{i:i+1,n:list.length});
      const r=await deleteEntryOnServer(list[i]);
      if(r==='ok')gone.add(list[i].id);else if(r==='skip'){gone.add(list[i].id);skipped++;}else failed++;
    }
    if(failed){
      try{await accUpdate(fs=>fs.filter(x=>!gone.has(x.id)));}catch(err){/* Tresor bleibt unverändert; ein erneuter Versuch findet nur noch Fehlendes */}
      renderAccount();toast(t('delAllPartial',{k:failed}));return;
    }
    // (4) Tresor leeren, damit bei einem Fehler im nächsten Schritt keine toten Einträge zurückbleiben, dann (5) Konto löschen
    if(list.length)await accUpdate(()=>[]);
    await api('acc_delete',{body:{user:a.user,auth}});
    sessClear();state.acc=null;state.accTab='login';state.keyLink=null;state.pending=null;
    delAllClose();toast(t(skipped?'delAllDoneSkip':'delAllDone',{k:skipped}));renderAccount();
  }catch(err){toast(errMsg(err));}
  finally{delAllBusy(false);}
});
/* ===================== Löschen direkt aus «Letzte Umfragen und Terminsuchen» (seit 2.151.0) =====================
   Der Browser löscht die Umfrage bzw. Terminsuche mit dem Admin-Token aus dem Tresor (gleicher Weg wie «Mein Konto und alle Daten löschen»,
   deleteEntryOnServer) und entfernt danach den Eintrag aus der Liste dieses Kontos und aus allen lesbaren Team-Ordnern (TSU_ORG.forget).
   «Schon weg» (404) gilt als gelöscht. Verweigert der Server (403, Admin-Link ungültig), bleibt alles unverändert und es erscheint ein Hinweis.
   ZERO-KNOWLEDGE: Listen anderer Konten kann dieser Browser nicht entschlüsseln. Diese räumen sich beim nächsten Öffnen selbst auf (accForgetGone). */
async function accForgetLocal(id){
  if(state.acc&&state.acc.forms.some(x=>x&&x.id===id)){try{await accUpdate(fs=>fs.filter(x=>x.id!==id));}catch(e){/* Liste bleibt; beim nächsten Öffnen erneut */}}
  try{if(window.TSU_ORG&&TSU_ORG.forget)await TSU_ORG.forget(ORG_HOST,id);}catch(e){/* Team-Ordner: best effort */}
}
async function accDeleteEntry(id,btn){
  const a=state.acc;if(!a||state.delBusy)return;
  const en=a.forms.find(x=>x&&x.id===id);if(!en)return;
  const termin=en.kind==='termin';
  if(!await TSU_CONFIRM(t(termin?'delEntryAskT':'delEntryAskS',{t:en.title||'–'}),{ok:t('delEntryOk'),danger:true}))return;
  if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true');}
  try{
    const r=en.tok?await deleteEntryOnServer(en):'skip';
    if(r==='fail'){toast(t('errNet'));return;}
    if(r==='skip'){toast(t('delEntrySkip'));return;}
    await accForgetLocal(id);
    renderAccount();toast(t(termin?'delEntryDoneT':'delEntryDoneS'));
    {const f=document.querySelector('#accList .acc-open,#accVisFilter button,.dash-new .btn');if(f)try{f.focus({preventScroll:true});}catch(x){}} // Fokus nicht ins Leere fallen lassen
  }finally{if(btn&&document.contains(btn)){btn.disabled=false;btn.removeAttribute('aria-busy');}}
}
/* Seit 2.151.0: Meldet der Server beim Öffnen «nicht gefunden» (gelöscht oder abgelaufen), verschwindet der Eintrag automatisch aus der Liste
   dieses Kontos und aus den Team-Ordnern. Nur bei echtem 404 «not_found», nie bei Netzwerk- oder Serverfehlern. */
async function accForgetGone(id){
  if(!id||!state.acc)return false;
  const had=state.acc.forms.some(x=>x&&x.id===id);
  await accForgetLocal(id);
  return had;
}
$('accList').addEventListener('click',async e=>{
  /* Seit 2.113.0: Sichtbarkeits-Abzeichen blendet die Erklärung ein/aus (alle Abzeichen einer Karte steuern dieselbe Erklärung). */
  const vb=e.target.closest('[data-accvis]');
  if(vb){e.preventDefault();const n=$(vb.dataset.accvis);if(!n)return;n.hidden=!n.hidden;vb.closest('.acc-item').querySelectorAll('[data-accvis]').forEach(x=>x.setAttribute('aria-expanded',String(!n.hidden)));return;}
  const db=e.target.closest('[data-accdel]');if(db){e.preventDefault();await accDeleteEntry(db.dataset.accdel,db);return;} // seit 2.151.0
  const b=e.target.closest('[data-accremove]');if(!b)return;
  if(!await TSU_CONFIRM(t('confirmRemove'),{ok:t('removeFromList'),danger:false}))return;
  try{await accUpdate(fs=>fs.filter(x=>x.id!==b.dataset.accremove));renderAccount();}catch(err){toast(errMsg(err));}
});
/* Seit 2.113.0: Filter «Alle · Nur ich · Team» (nur im Speicher) und Neuzeichnen, sobald die Team-Daten geladen/geändert sind (Ereignis aus org.js).
   Der Fokus bleibt auf dem gleichen Bedienelement (Filter-Knopf), damit Tastatur- und Screenreader-Nutzende nicht an den Seitenanfang springen. */
if($('accVisFilter'))$('accVisFilter').addEventListener('click',e=>{
  const c=e.target.closest('[data-accvisf]');if(!c)return;
  state.accVis=c.dataset.accvisf;renderAccList();
  const n=$('accVisFilter').querySelector('[data-accvisf="'+state.accVis+'"]');if(n)n.focus();
});
document.addEventListener('tsu-org-data',()=>{
  if(!state.acc||!$('accIn')||$('accIn').hidden)return;
  const ae=document.activeElement,fk=ae&&ae.dataset&&ae.dataset.accvisf,inList=ae&&$('accList').contains(ae);
  if(inList)return; // nicht mitten in der Bedienung einer Karte umbauen; beim nächsten Zeichnen kommen die Abzeichen
  renderAccList();
  if(fk){const n=$('accVisFilter').querySelector('[data-accvisf="'+fk+'"]');if(n)n.focus();}
});
/* Bestehende Umfrage oder Terminsuche per Admin-Link ins Konto übernehmen.
   Der Link wird im Browser geprüft (Schlüssel entschlüsselt den Titel) und nur im Tresor gespeichert. */
function parseAdminLink(raw){
  let u;try{u=new URL(String(raw).trim(),location.origin);}catch(e){return null;}
  const frag=(u.hash||'').slice(1).split('.');
  const q=new URLSearchParams(u.search);
  const pm=u.pathname.match(/\/u\/([A-Za-z0-9_-]{16,32})\/?$/);
  const sid=pm?pm[1]:q.get('s'),pid=q.get('p');
  const ok=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{16,32}$/.test(x);
  if(ok(sid)&&frag.length===3&&frag.every(Boolean))return {kind:'survey',id:sid,k:frag[0],d:frag[1],tok:frag[2]};
  if(ok(pid)&&frag.length===2&&frag.every(Boolean))return {kind:'termin',id:pid,k:frag[0],tok:frag[1]};
  return null;
}
async function entryFromLink(l){
  const K=b64u.dec(l.k);if(K.length!==32)throw new Error('key');
  const key=await importAes(K);
  if(l.kind==='survey'){
    const j=await api('results',{body:{id:l.id,token:l.tok}});
    const f=validForm(await aesDecrypt(key,j.blob,FORM_AAD));
    return {id:l.id,title:f.title,k:l.k,d:l.d,tok:l.tok,created:(+j.createdAt||0)*1000||Date.now(),exp:+j.expiresAt||0,added:1};
  }
  // Terminsuche: Blob ohne AAD (Format von termin.js); Titel ggf. unter «name» (Legacy)
  let r;try{r=await fetch(TSU.apiTermin+'&action=get&id='+encodeURIComponent(l.id),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});}catch(e){throw new ApiError('network',0);}
  if(!r.ok)throw new ApiError(r.status===404?'not_found':'http_'+r.status,r.status);
  const j=await r.json();
  const d=b64u.dec(j.blob);
  const p=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12))));
  const title=typeof p.title==='string'?p.title:(typeof p.name==='string'?p.name:'');
  /* Seit 2.139.3 (SICHERHEIT): Admin-Token der Terminsuche serverseitig prüfen (Aktion «check», ohne Nebenwirkung) – wie bei Umfragen über «results».
     Ein präparierter Link mit gefälschtem Token wird so nicht mehr ins Konto übernommen.
     BACKWARD COMPATIBILITY: Antwortet ein älterer Server mit «unknown_action», gilt das bisherige Verhalten (keine Prüfung). */
  let cr;try{cr=await fetch(TSU.apiTermin+'&action=check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:l.id,token:l.tok}),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});}catch(e){throw new ApiError('network',0);}
  if(!cr.ok){let ec='';try{ec=(await cr.json()).error||'';}catch(e){}if(!(cr.status===404&&ec==='unknown_action'))throw new ApiError(ec||(cr.status===403?'forbidden':'http_'+cr.status),cr.status);}
  return {kind:'termin',id:l.id,title,k:l.k,d:'',tok:l.tok,created:Date.now(),exp:+j.expiresAt||0,added:1};
}
$('formAddLink').addEventListener('submit',e=>{e.preventDefault();busy($('formAddLink'),async()=>{
  const l=parseAdminLink($('addLink').value);
  if(!l)return toast(t('errLinkFormat'));
  try{const entry=await entryFromLink(l);const r=await accAddLinked(entry);$('addLink').value='';toast(t(r==='kept'?'addKept':'addedAcc'));renderAccount();} // seit 2.139.3: ohne stilles Überschreiben
  catch(err){toast(errMsg(err));}
});});
/* Nach dem Erstellen: automatisch speichern (angemeldet) oder Angebot zeigen */
async function linksAccount(entry){
  state.lastEntry=entry;
  $('linksAccSaved').hidden=true;$('linksAccOffer').hidden=true;
  if(state.acc){
    try{await accAddEntry(entry);$('linksAccSaved').textContent=t('savedInAcc',{user:state.acc.user});$('linksAccSaved').hidden=false;orgSaveRefresh();}
    catch(e){$('linksAccOffer').hidden=false;toast(errMsg(e));}
  }else $('linksAccOffer').hidden=false;
}
$('btnLinksSaveAcc').addEventListener('click',async()=>{
  const entry=state.lastEntry;if(!entry)return;
  if(state.acc){try{await accAddEntry(entry);$('linksAccOffer').hidden=true;$('linksAccSaved').textContent=t('savedInAcc',{user:state.acc.user});$('linksAccSaved').hidden=false;orgSaveRefresh();}catch(e){toast(errMsg(e));}return;}
  state.pending=entry;state.returnTo=null;go(TSU.routes.account);
});
$('btnSaveAcc').addEventListener('click',async()=>{
  const [k,d,tok]=state.fragParts;
  const entry={id:state.id,title:state.form.title,k,d,tok,created:Date.now(),exp:state.expiresAt};
  if(state.acc){try{await accAddEntry(entry);toast(t('savedAcc'));renderAdmin();}catch(e){toast(errMsg(e));}return;}
  state.pending=entry;state.returnTo=location.pathname+location.hash;go(TSU.routes.account);
});

/* ===================== Persönliche Auswertung / Score (seit 2.62.0, Premium) =====================
   Optionales Zusatzfeld «scoring» im verschlüsselten Formularinhalt. Die Berechnung läuft ausschliesslich im Browser der
   Teilnehmenden; Antworten, API und Datenbank bleiben unverändert (der Server sieht weder Regeln noch Ergebnis).
   Modi: «points» (Punkte je Antwort + Gewichtung), «quiz» (richtig/falsch), «profile» (Kategorien). Stufen (bands) gelten
   für points und quiz, Kategorien (cats) für profile.
   BACKWARD COMPATIBILITY: Fehlt «scoring» (alle bisherigen Umfragen), ändert sich nichts. Ältere Programmstände ignorieren
   das unbekannte Feld. Die Fragen selbst (Felder, Optionen) werden nicht verändert; die Regeln verweisen nur per ID auf sie.
   LEGACY NORMALIZATION: cleanScoring() verwirft defekte Teile einzeln und nie die ganze Umfrage. */
/* SCORING-ENGINE-BEGIN */
const SC_MODES=['points','quiz','profile'];
const SC_SCORABLE=['single','multi','dropdown','image','scale','rating','number'];
const SC_MAXBANDS=8,SC_MAXCATS=8;
const scNum=(v,d,lo,hi)=>{if(v===null||v===undefined||v==='')return d;const n=Number(String(v).replace(',','.'));return isFinite(n)?Math.min(hi,Math.max(lo,n)):d;};
const scHas=(o,k)=>!!o&&typeof o==='object'&&Object.prototype.hasOwnProperty.call(o,k);
const scFmt=n=>{n=Math.round(n*10)/10;return String(n);};
const scMulti=q=>q.type==='multi'||(q.type==='image'&&!!q.multi);
const scChoice=q=>q.type==='single'||q.type==='dropdown'||q.type==='image'||q.type==='multi';
/* Wertebereich einer Skalen-/Sterne-/Zahlfrage; null, wenn nicht bestimmbar (z. B. Zahl ohne Minimum/Maximum) */
function scRange(q){
  let lo,hi;
  if(q.type==='scale'){lo=q.min;hi=q.max;}else if(q.type==='rating'){lo=1;hi=q.max;}else if(q.type==='number'){lo=q.nmin;hi=q.nmax;}else return null;
  return (typeof lo==='number'&&typeof hi==='number'&&isFinite(lo)&&isFinite(hi)&&hi>lo)?[lo,hi]:null;
}
function scFrac(q,v,c){
  const r=scRange(q);if(!r||v===undefined||v===null||v==='')return null;
  const x=Number(v);if(!isFinite(x))return null;
  const f=Math.min(1,Math.max(0,(x-r[0])/(r[1]-r[0])));
  return c.rev?1-f:f;
}
/* Prüft und bereinigt die Regeln gegen die tatsächlichen Fragen. Gibt null zurück, wenn nichts Brauchbares vorliegt. */
function cleanScoring(raw,qs){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Array.isArray(qs))return null;
  const mode=SC_MODES.includes(raw.mode)?raw.mode:'';if(!mode)return null;
  const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const out={v:1,mode,title:str(raw.title,80),breakdown:raw.breakdown!==false,reveal:raw.reveal===true,bands:[],cats:[],q:Object.create(null)};
  const wtr=(o,x,spec)=>{const g=mlTrGen(x&&x.tr,spec);if(g)o.tr=g;return o;}; // seit 2.146.0 (additiv): Übersetzungen (Prüfung in mlNorm)
  wtr(out,raw,ML_SPEC_SC);
  if(Array.isArray(raw.bands))out.bands=raw.bands.filter(b=>b&&typeof b==='object').slice(0,SC_MAXBANDS)
    .map(b=>wtr({min:Math.round(scNum(b.min,0,0,100)),title:str(b.title,80),text:str(b.text,600)},b,ML_SPEC_BAND)).filter(b=>b.title||b.text).sort((a,b)=>a.min-b.min);
  if(Array.isArray(raw.cats))out.cats=raw.cats.filter(c=>c&&typeof c==='object'&&typeof c.id==='string'&&/^[A-Za-z0-9_-]{1,32}$/.test(c.id)).slice(0,SC_MAXCATS)
    .map(c=>wtr({id:c.id,label:str(c.label,60),text:str(c.text,600)},c,ML_SPEC_CAT)).filter(c=>c.label);
  const cid=new Set(out.cats.map(c=>c.id));
  if(raw.q&&typeof raw.q==='object')qs.forEach(q=>{
    if(!q||!SC_SCORABLE.includes(q.type)||!scHas(raw.q,q.id))return;
    const c=raw.q[q.id];if(!c||typeof c!=='object')return;
    const o={w:scNum(c.w,1,0,10),pm:scNum(c.pm,10,0,1000),rev:c.rev===true,p:Object.create(null),ok:[],c:Object.create(null),cat:'',tg:null,tol:0};
    const oid=new Set((Array.isArray(q.options)?q.options:[]).map(x=>x&&x.id));
    if(c.p&&typeof c.p==='object')Object.keys(c.p).forEach(k=>{if(oid.has(k))o.p[k]=scNum(c.p[k],0,-1000,1000);});
    if(Array.isArray(c.ok))o.ok=c.ok.filter(k=>oid.has(k));
    if(c.c&&typeof c.c==='object')Object.keys(c.c).forEach(k=>{if(oid.has(k)&&typeof c.c[k]==='string'&&cid.has(c.c[k]))o.c[k]=c.c[k];});
    if(typeof c.cat==='string'&&cid.has(c.cat))o.cat=c.cat;
    if(c.tg!==null&&c.tg!==undefined&&c.tg!==''&&isFinite(Number(c.tg)))o.tg=Number(c.tg);
    o.tol=scNum(c.tol,0,0,1e9);
    out.q[q.id]=o;
  });
  if(mode==='profile'&&out.cats.length<2)return null;
  return out;
}
/* Wertet EINE Frage aus. Gibt {got,max,right,cat,catMax} zurück; max=0 bedeutet «nicht bewertet». */
function scEvalQ(q,c,mode,v){
  const w=c.w,answered=!(v===undefined||v===null||v===''||(Array.isArray(v)&&!v.length));
  const r={got:0,max:0,right:null,cat:Object.create(null),catMax:Object.create(null)};
  const opts=Array.isArray(q.options)?q.options:[];
  const sel=Array.isArray(v)?v:(answered?[String(v)]:[]);
  if(mode==='points'){
    if(scMulti(q)){opts.forEach(o=>{const p=c.p[o.id]||0;if(p>0)r.max+=p;if(sel.includes(o.id))r.got+=p;});}
    else if(scChoice(q)){r.max=Math.max(0,...opts.map(o=>c.p[o.id]||0));r.got=answered?(c.p[sel[0]]||0):0;}
    else if(scRange(q)){r.max=c.pm;const f=scFrac(q,v,c);r.got=f===null?0:c.pm*f;}
    r.got*=w;r.max*=w;
  }else if(mode==='quiz'){
    if(scChoice(q)){
      if(c.ok.length){r.max=w;r.right=scMulti(q)?(sel.length===c.ok.length&&c.ok.every(k=>sel.includes(k))):(answered&&c.ok.includes(sel[0]));}
    }else if(c.tg!==null){
      r.max=w;const x=Number(v);r.right=answered&&isFinite(x)&&Math.abs(x-c.tg)<=c.tol+1e-9;
    }
    if(r.max)r.got=r.right?w:0;
  }else if(mode==='profile'){
    if(scChoice(q)){
      const mapped=opts.filter(o=>scHas(c.c,o.id));
      if(scMulti(q)){mapped.forEach(o=>{r.catMax[c.c[o.id]]=(r.catMax[c.c[o.id]]||0)+w;if(sel.includes(o.id))r.cat[c.c[o.id]]=(r.cat[c.c[o.id]]||0)+w;});}
      else{new Set(mapped.map(o=>c.c[o.id])).forEach(k=>{r.catMax[k]=w;});if(answered&&scHas(c.c,sel[0]))r.cat[c.c[sel[0]]]=w;}
    }else if(c.cat&&scRange(q)){
      r.catMax[c.cat]=w;const f=scFrac(q,v,c);if(f!==null)r.cat[c.cat]=w*f;
    }
  }
  return r;
}
/* Gesamtauswertung. form: entschlüsseltes (bereinigtes) Formular mit form.scoring; a: Antworten {frageId: Wert}. */
function scCompute(form,a){
  const sc=form&&form.scoring;if(!sc)return null;
  const res={mode:sc.mode,got:0,max:0,pct:0,rows:[],band:null,cats:[],top:[]};
  const cat=Object.create(null),catMax=Object.create(null);
  form.questions.forEach(q=>{
    if(!scHas(sc.q,q.id))return;
    if(!depVisible(q,a))return; // seit 2.90.0: nicht sichtbare Nachfragen zählen weder zu Punkten noch zum Maximum
    const c=sc.q[q.id],v=a?a[q.id]:undefined,e=scEvalQ(q,c,sc.mode,v);
    if(sc.mode==='profile'){
      Object.keys(e.cat).forEach(k=>{cat[k]=(cat[k]||0)+e.cat[k];});
      Object.keys(e.catMax).forEach(k=>{catMax[k]=(catMax[k]||0)+e.catMax[k];});
      return;
    }
    if(!(e.max>0))return;
    res.got+=e.got;res.max+=e.max;
    const row={id:q.id,title:q.title,got:e.got,max:e.max,right:e.right,correct:''};
    if(sc.mode==='quiz'){
      const opts=Array.isArray(q.options)?q.options:[];
      row.correct=scChoice(q)?c.ok.map(k=>{const o=opts.find(x=>x&&x.id===k);return o?String(o.label||''):'';}).filter(Boolean).join(', '):
        (c.tg===null?'':(c.tol>0?scFmt(c.tg)+' ±'+scFmt(c.tol):scFmt(c.tg)));
    }
    res.rows.push(row);
  });
  if(sc.mode==='profile'){
    res.cats=sc.cats.map(k=>({id:k.id,label:k.label,text:k.text,got:cat[k.id]||0,max:catMax[k.id]||0}))
      .map(k=>({...k,pct:k.max>0?Math.min(100,Math.max(0,Math.round(k.got/k.max*100))):0}));
    const best=Math.max(0,...res.cats.map(k=>k.got));
    res.top=best>0?res.cats.filter(k=>Math.abs(k.got-best)<1e-9):[];
    res.max=res.cats.reduce((s,k)=>s+k.max,0);
    return res;
  }
  res.pct=res.max>0?Math.min(100,Math.max(0,Math.round(res.got/res.max*100))):0;
  for(const b of sc.bands){if(res.pct>=b.min)res.band=b;}
  return res;
}
/* SCORING-ENGINE-END */

/* ---------- Auswertung: Ergebnisansicht für Teilnehmende ---------- */
function scResultHtml(form,res){
  const sc=form.scoring;
  let h='<div class="sum-card sc-res ch" id="scResult"><h3>'+esc(sc.title||t('scTitleDef'))+'</h3>';
  if(res.mode==='profile'){
    if(res.top.length){
      h+='<p class="sc-kicker">'+esc(t('scYouAre'))+'</p><p class="sc-big">'+esc(res.top.map(k=>k.label).join(' · '))+'</p>';
      res.top.forEach(k=>{if(k.text)h+='<p class="sc-text">'+esc(k.text)+'</p>';});
    }else h+='<p class="sc-text">'+esc(t('scNoProfile'))+'</p>';
    h+='<div class="hb sc-cats">'+res.cats.map((k,j)=>'<div class="hb-row'+(res.top.includes(k)?' sc-top':'')+'" style="--d:'+(j*.07).toFixed(2)+'s"><div class="hb-lbl"><span>'+esc(k.label)+'</span></div><div class="hb-track"><i style="--w:'+k.pct+'%;--c:'+CH_COLORS[j%CH_COLORS.length]+'"></i></div><b class="hb-val"><span data-count="'+k.pct+'">'+k.pct+'</span>%</b></div>').join('')+'</div>';
  }else{
    const pts=res.mode==='quiz'?t('scRightN',{got:res.rows.filter(r=>r.right).length,max:res.rows.length}):t('scPoints',{got:scFmt(res.got),max:scFmt(res.max)});
    h+='<div class="sc-main"><div class="sc-ring" role="img" aria-label="'+esc(res.pct+'%')+'"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="sc-ring-bg" cx="60" cy="60" r="50"/><g transform="rotate(-90 60 60)"><circle class="sc-ring-fg'+(res.pct>0?' on':'')+'" cx="60" cy="60" r="50" pathLength="100" style="--p:'+res.pct+'"/></g></svg>'+
      '<div class="dn-mid"><span class="sc-num"><b data-count="'+res.pct+'">'+res.pct+'</b>%</span></div></div>'+
      '<div class="sc-side"><p class="sc-pts">'+esc(pts)+'</p>'+(res.band?'<p class="sc-band">'+esc(res.band.title)+'</p>'+(res.band.text?'<p class="sc-text">'+esc(res.band.text)+'</p>':''):'')+'</div></div>';
    if(sc.breakdown&&res.rows.length){
      h+='<details class="sc-brk"><summary>'+esc(t('scBrk'))+'</summary><ol>'+res.rows.map(r=>{
        const q=res.mode==='quiz';
        return '<li class="'+(q?(r.right?'ok':'bad'):'')+'">'+(q?'<span class="sc-mark" aria-hidden="true">'+(r.right?'✓':'✗')+'</span><span class="sr-only">'+esc(t(r.right?'scRight':'scWrong'))+': </span>':'<span class="sc-mark" aria-hidden="true">•</span>')+
          '<span class="sc-qt">'+esc(r.title)+(q&&sc.reveal&&!r.right&&r.correct?'<small>'+esc(t('scCorrectIs',{a:r.correct}))+'</small>':'')+'</span><b>'+(q?'':esc(scFmt(r.got)+' / '+scFmt(r.max)))+'</b></li>';
      }).join('')+'</ol></details>';
    }
  }
  h+='<div class="sc-actions"><button type="button" class="btn btn-sm btn-ghost" data-sc-print>'+esc(t('scPrint'))+'</button></div></div>';
  return h;
}
/* Zeigt das persönliche Ergebnis auf der Danke-Seite (bzw. in der Vorschau). Gibt true zurück, wenn etwas angezeigt wurde. */
function scShowResult(a){
  const f=state.form,ex=$('msgExtra');if(!f||!f.scoring||!ex)return false;
  let res=null;try{res=scCompute(f,a);}catch(e){return false;} // Nie die Danke-Seite stören
  if(!res||(res.mode!=='profile'&&!(res.max>0)))return false;
  ex.innerHTML=scResultHtml(f,res);ex.hidden=false;
  const pb=ex.querySelector('[data-sc-print]');if(pb)pb.addEventListener('click',()=>scPrint(f,res));
  startCharts(ex);return true;
}
function scPrint(f,res){
  const sc=f.scoring;let rows,head;
  if(res.mode==='profile'){
    rows=[[t('scColCat'),t('scColPts'),t('scColShare')]].concat(res.cats.map(k=>[k.label,scFmt(k.got)+' / '+scFmt(k.max),k.pct+'%']));
    head=res.top.length?res.top.map(k=>k.label).join(' · '):t('scNoProfile');
  }else if(res.mode==='quiz'){
    rows=[[t('scColQ'),t('scColRes'),sc.reveal?t('scColCorrect'):'']].concat(res.rows.map(r=>[r.title,t(r.right?'scRight':'scWrong'),sc.reveal?r.correct:'']));
    head=res.pct+'% · '+t('scRightN',{got:res.rows.filter(r=>r.right).length,max:res.rows.length})+(res.band?' · '+res.band.title:'');
  }else{
    rows=[[t('scColQ'),t('scColPts'),t('scColMax')]].concat(res.rows.map(r=>[r.title,scFmt(r.got),scFmt(r.max)])).concat([[t('scTotal'),scFmt(res.got),scFmt(res.max)]]);
    head=res.pct+'% · '+t('scPoints',{got:scFmt(res.got),max:scFmt(res.max)})+(res.band?' · '+res.band.title:'');
  }
  printSheet((f.title||'')+' – '+(sc.title||t('scTitleDef')),head+' · '+new Date().toLocaleDateString('de-CH'),rows,f.branding);
}

/* ---------- Auswertung: Editor (Menü «Persönliche Auswertung») ---------- */
function scBlank(){return {on:false,mode:'points',title:'',breakdown:false,reveal:false,bands:[],cats:[]};}
/* Vorlagen/alte Entwürfe: Entwurfsformat der Auswertung prüfen und auf sichere Standardwerte bringen */
function scNormDraft(x){
  const b=scBlank();if(!x||typeof x!=='object')return b;
  const s=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  b.on=x.on===true;b.mode=SC_MODES.includes(x.mode)?x.mode:'points';b.title=s(x.title,80);b.breakdown=x.breakdown===true;b.reveal=x.reveal===true;
  const wt=(o,y,spec)=>{const g=mlTrGen(y&&y.tr,spec);if(g)o.tr=g;return o;}; // seit 2.146.0: Übersetzungen
  wt(b,x,ML_SPEC_SC);
  if(Array.isArray(x.bands))b.bands=x.bands.slice(0,SC_MAXBANDS).filter(o=>o&&typeof o==='object').map(o=>wt({min:String(o.min??''),title:s(o.title,80),text:s(o.text,600)},o,ML_SPEC_BAND));
  if(Array.isArray(x.cats))b.cats=x.cats.slice(0,SC_MAXCATS).filter(o=>o&&typeof o==='object'&&typeof o.id==='string'&&/^[A-Za-z0-9_-]{1,32}$/.test(o.id)).map(o=>wt({id:o.id,label:s(o.label,60),text:s(o.text,600)},o,ML_SPEC_CAT));
  return b;
}
const scUsed=()=>!!(state.draft&&state.draft.sc&&state.draft.sc.on);
function scSeed(){
  const sc=state.draft.sc;
  if(sc.mode==='profile'){while(sc.cats.length<2)sc.cats.push({id:uid(),label:'',text:''});}
  else if(!sc.bands.length)sc.bands=[{min:'0',title:t('scBandD0'),text:''},{min:'50',title:t('scBandD1'),text:''},{min:'80',title:t('scBandD2'),text:''}];
}
function scRender(){
  const box=$('scBody');if(!box)return;
  const sc=state.draft.sc;
  let h='<label class="check"><input type="checkbox" id="scOn" '+(sc.on?'checked':'')+'>'+esc(t('scOn'))+'</label>';
  if(!sc.on)h+='<p class="hint">'+esc(t('scTplTip'))+'</p>';
  if(sc.on){
    h+='<fieldset class="sc-modes"><legend>'+esc(t('scModeH'))+'</legend>'+SC_MODES.map(m=>'<label class="sc-mode"><input type="radio" name="scMode" value="'+m+'" '+(sc.mode===m?'checked':'')+'><span><b>'+esc(t('scM_'+m))+'</b><small>'+esc(t('scMD_'+m))+'</small></span></label>').join('')+'</fieldset>'+
      '<div class="field"><label for="scTitleIn">'+esc(t('scResTitle'))+'</label>'+mlTag('scTitleIn')+'<input type="text" id="scTitleIn" maxlength="80" data-scg="title" value="'+esc(sc.title)+'" placeholder="'+esc(t('scTitleDef'))+'">'+
        mlX('data-scg="title"',k=>mlTv(sc,k,'title'),80,false,t('scResTitle'))+'</div>'; // seit 2.146.0
    if(sc.mode!=='profile')h+='<label class="check"><input type="checkbox" data-scg="breakdown" '+(sc.breakdown?'checked':'')+'>'+esc(t('scBreakdown'))+'</label>';
    if(sc.mode==='quiz')h+='<label class="check"><input type="checkbox" data-scg="reveal" '+(sc.reveal?'checked':'')+'>'+esc(t('scReveal'))+'</label>';
    if(sc.mode==='profile'){
      h+='<div class="sc-sec"><strong>'+esc(t('scCatsH'))+'</strong><p class="hint">'+esc(t('scCatsHint'))+'</p>'+sc.cats.map((c,j)=>'<div class="sc-cat-row"><label>'+esc(t('scCatName'))+'<input type="text" maxlength="60" data-scg="cname" data-j="'+j+'" value="'+esc(c.label)+'"></label>'+
        '<label>'+esc(t('scCatText'))+'<input type="text" maxlength="600" data-scg="ctext" data-j="'+j+'" value="'+esc(c.text)+'"></label>'+
        '<button type="button" class="icon-btn danger" data-sc-act="delcat" data-j="'+j+'" '+(sc.cats.length<=2?'disabled':'')+' title="'+esc(t('scDelCat'))+'" aria-label="'+esc(t('scDelCat'))+'">✕</button></div>'+
        (mlOn()?'<div class="ml-sc">'+mlX('data-scg="cname" data-j="'+j+'"',k=>mlTv(c,k,'label'),60,false,t('scCatName'))+mlX('data-scg="ctext" data-j="'+j+'"',k=>mlTv(c,k,'text'),600,false,t('scCatText'))+'</div>':'')).join('')+ // seit 2.146.0
        '<button type="button" class="btn btn-sm btn-ghost" data-sc-act="addcat" '+(sc.cats.length>=SC_MAXCATS?'disabled':'')+'>'+esc(t('scAddCat'))+'</button></div>';
    }else{
      h+='<div class="sc-sec"><strong>'+esc(t('scBandsH'))+'</strong><p class="hint">'+esc(t('scBandsHint'))+'</p>'+sc.bands.map((b,j)=>'<div class="sc-band-row"><label>'+esc(t('scBandFrom'))+'<input type="text" inputmode="numeric" maxlength="3" data-scg="bmin" data-j="'+j+'" value="'+esc(b.min)+'"></label>'+
        '<label>'+esc(t('scBandTitle'))+'<input type="text" maxlength="80" data-scg="btitle" data-j="'+j+'" value="'+esc(b.title)+'"></label>'+
        '<label>'+esc(t('scBandText'))+'<input type="text" maxlength="600" data-scg="btext" data-j="'+j+'" value="'+esc(b.text)+'"></label>'+
        '<button type="button" class="icon-btn danger" data-sc-act="delband" data-j="'+j+'" title="'+esc(t('scDelBand'))+'" aria-label="'+esc(t('scDelBand'))+'">✕</button></div>'+
        (mlOn()?'<div class="ml-sc">'+mlX('data-scg="btitle" data-j="'+j+'"',k=>mlTv(b,k,'title'),80,false,t('scBandTitle'))+mlX('data-scg="btext" data-j="'+j+'"',k=>mlTv(b,k,'text'),600,false,t('scBandText'))+'</div>':'')).join('')+ // seit 2.146.0
        '<button type="button" class="btn btn-sm btn-ghost" data-sc-act="addband" '+(sc.bands.length>=SC_MAXBANDS?'disabled':'')+'>'+esc(t('scAddBand'))+'</button></div>';
    }
    h+='<p class="hint">'+esc(t('scQHint'))+'</p><p class="hint">'+esc(t('scNoteRules'))+'</p>';
  }
  box.innerHTML=h;
  const n=$('scNote');if(n)n.hidden=!(proGateOn()&&!proUnlocked()&&sc.on);
}
function scQEdit(q,i){
  const sc=state.draft.sc;if(!sc.on)return '';
  if(!SC_SCORABLE.includes(q.type))return '<p class="hint sc-na">'+esc(t('scNotScorable'))+'</p>';
  const m=sc.mode,A='data-q="'+i+'"';
  const catSel=(val,attrs)=>'<select '+attrs+'><option value="">'+esc(t('scCatPick'))+'</option>'+sc.cats.filter(c=>c.label.trim()).map(c=>'<option value="'+esc(c.id)+'"'+(val===c.id?' selected':'')+'>'+esc(c.label)+'</option>').join('')+'</select>';
  let h='<div class="sc-q"><div class="sc-q-h"><strong>'+esc(t('scQH'))+'</strong><label class="sc-w">'+esc(t(m==='quiz'?'scWQuiz':'scW'))+'<input type="text" inputmode="decimal" maxlength="5" data-sc="w" '+A+' value="'+esc(q.w===undefined?'1':q.w)+'"></label></div>';
  if(scChoice(q)){
    const multi=scMulti(q)||q.type==='multi';
    if(m==='quiz')h+='<p class="hint">'+esc(t(multi?'scQuizMulti':'scQuizSingle'))+'</p>';
    h+=q.options.map((o,j)=>{
      const lbl=esc(o.label||(q.type==='image'?'#'+(j+1):t('optN',{n:j+1})));
      const ctl=m==='points'?'<input type="text" inputmode="decimal" maxlength="6" data-sc="p" '+A+' data-o="'+j+'" value="'+esc(o.p===undefined?'':o.p)+'" placeholder="0" aria-label="'+esc(t('scPtsOf',{o:o.label||('#'+(j+1))}))+'">':
        m==='quiz'?'<label class="check"><input type="checkbox" data-sc="ok" '+A+' data-o="'+j+'" '+(o.ok?'checked':'')+'>'+esc(t('scOk'))+'</label>':
        catSel(o.c||'','data-sc="oc" '+A+' data-o="'+j+'" aria-label="'+esc(t('scCatOf',{o:o.label||('#'+(j+1))}))+'"');
      return '<div class="sc-opt"><span class="sc-lbl">'+lbl+'</span>'+ctl+'</div>';
    }).join('');
  }else{
    const r=scDraftRange(q);
    if(!r)h+='<p class="hint">'+esc(t('scNeedRange'))+'</p>';
    else if(m==='points')h+='<div class="grid2"><div class="field"><label>'+esc(t('scPm'))+'<input type="text" inputmode="decimal" maxlength="6" data-sc="pm" '+A+' value="'+esc(q.pm===undefined?'10':q.pm)+'"></label></div><div class="field" style="align-self:end"><label class="check"><input type="checkbox" data-sc="rev" '+A+' '+(q.rev?'checked':'')+'>'+esc(t('scRev'))+'</label></div></div>';
    else if(m==='quiz'){
      if(q.type==='number')h+='<div class="grid2"><div class="field"><label>'+esc(t('scTg'))+'<input type="text" inputmode="decimal" maxlength="20" data-sc="tg" '+A+' value="'+esc(q.tg===undefined?'':q.tg)+'"></label></div><div class="field"><label>'+esc(t('scTol'))+'<input type="text" inputmode="decimal" maxlength="20" data-sc="tol" '+A+' value="'+esc(q.tol===undefined?'':q.tol)+'"></label></div></div>';
      else{let s='<option value="">'+esc(t('scNone'))+'</option>';for(let v=r[0];v<=r[1];v++)s+='<option value="'+v+'"'+(String(q.tg)===String(v)?' selected':'')+'>'+v+'</option>';
        h+='<div class="field" style="max-width:240px"><label>'+esc(t('scTg'))+'<select data-sc="tg" '+A+'>'+s+'</select></label></div>';}
    }else h+='<div class="grid2"><div class="field"><label>'+esc(t('scCatOfQ'))+catSel(q.cat||'','data-sc="qc" '+A)+'</label></div><div class="field" style="align-self:end"><label class="check"><input type="checkbox" data-sc="rev" '+A+' '+(q.rev?'checked':'')+'>'+esc(t('scRev'))+'</label></div></div>';
  }
  return h+'</div>';
}
function scDraftRange(q){
  const p=v=>{v=String(v===undefined||v===null?'':v).trim().replace(',','.');return v===''?null:(isFinite(+v)?+v:null);};
  return scRange(q.type==='number'?{type:'number',nmin:p(q.nmin),nmax:p(q.nmax)}:q);
}
function scQSet(el){
  const k=el.dataset.sc,q=state.draft.questions[+el.dataset.q];if(!q||!k)return;
  const o=el.dataset.o!==undefined&&q.options?q.options[+el.dataset.o]:null,v=el.type==='checkbox'?el.checked:el.value;
  switch(k){
    case 'w':q.w=v;break;case 'pm':q.pm=v;break;case 'rev':q.rev=v;break;case 'tg':q.tg=v;break;case 'tol':q.tol=v;break;case 'qc':q.cat=v;break;
    case 'p':if(o)o.p=v;break;case 'ok':if(o)o.ok=v;break;case 'oc':if(o)o.c=v;break;
    default:return;
  }
  markDirty();
}
/* Baut die Regeln aus dem Entwurf; wirft verständliche Fehler. Gibt null zurück, wenn die Auswertung aus ist. */
function scPayload(out,force){
  const sc=state.draft.sc;if(!sc||!sc.on)return null;
  if(!force&&!proUnlocked())return null;
  const raw={v:1,mode:sc.mode,title:sc.title.trim(),breakdown:!!sc.breakdown,reveal:!!sc.reveal,bands:[],cats:[],q:{}};
  const ML=mlOutLangs(),wo=(o,x,spec)=>{const g=mlOut(x.tr,ML,spec);if(g)o.tr=g;return o;}; // seit 2.146.0: Übersetzungen
  wo(raw,sc,ML_SPEC_SC);
  if(sc.mode==='profile'){
    raw.cats=sc.cats.map(c=>wo({id:c.id,label:c.label.trim(),text:c.text.trim()},c,ML_SPEC_CAT)).filter(c=>c.label);
    if(raw.cats.length<2)throw new Error(t('errScCats'));
  }else{
    sc.bands.forEach(b=>{
      const title=b.title.trim(),text=b.text.trim();if(!title&&!text)return;
      if(!title)throw new Error(t('errScBand'));
      raw.bands.push(wo({min:Math.round(scNum(b.min,0,0,100)),title,text},b,ML_SPEC_BAND));
    });
  }
  const cid=new Set(raw.cats.map(c=>c.id));
  state.draft.questions.forEach((q,i)=>{
    if(!SC_SCORABLE.includes(q.type)||!out[i])return;
    const oids=new Set((out[i].options||[]).map(o=>o.id)),c={w:scNum(q.w,1,0,10)};
    const opts=(q.options||[]).filter(o=>oids.has(o.id));
    if(scChoice(q)){
      if(sc.mode==='points'){c.p={};opts.forEach(o=>{const p=scNum(o.p,0,-1000,1000);if(p)c.p[o.id]=p;});}
      else if(sc.mode==='quiz')c.ok=opts.filter(o=>o.ok).map(o=>o.id);
      else{c.c={};opts.forEach(o=>{if(o.c&&cid.has(o.c))c.c[o.id]=o.c;});}
    }else{
      if(sc.mode==='points'){c.pm=scNum(q.pm,10,0,1000);c.rev=!!q.rev;}
      else if(sc.mode==='quiz'){const s=String(q.tg===undefined?'':q.tg).trim().replace(',','.');if(s!==''&&isFinite(+s))c.tg=+s;c.tol=scNum(q.tol,0,0,1e9);}
      else{c.cat=q.cat&&cid.has(q.cat)?q.cat:'';c.rev=!!q.rev;}
    }
    raw.q[out[i].id]=c;
  });
  const clean=cleanScoring(raw,out);
  // Sinnvolle Regeln? Mindestens eine Frage muss etwas zur Auswertung beitragen.
  const effective=clean&&out.some(q=>{
    const c=clean.q[q.id];if(!c)return false;const e=scEvalQ(q,c,clean.mode,undefined);
    return clean.mode==='profile'?Object.keys(e.catMax).length>0:e.max>0;});
  if(!effective)throw new Error(t(sc.mode==='points'?'errScNone':sc.mode==='quiz'?'errScQuiz':'errScProfile'));
  return clean;
}
(function scWire(){
  const box=$('scBody');if(!box)return;
  const reseed=()=>{scSeed();scRender();renderBuilder();proRender();};
  box.addEventListener('change',e=>{
    const el=e.target,sc=state.draft.sc;
    if(el.id==='scOn'){sc.on=el.checked;if(sc.on)scSeed();markDirty();scRender();renderBuilder();proRender();return;}
    if(el.name==='scMode'){sc.mode=el.value;markDirty();reseed();return;}
    const g=el.dataset.scg;if(!g)return;
    if(g==='breakdown'||g==='reveal'){sc[g]=el.checked;markDirty();}
    else if(g==='cname'&&!el.dataset.tl)renderBuilder(); // Kategorienamen erscheinen in den Auswahllisten der Fragen
  });
  box.addEventListener('input',e=>{
    const el=e.target,g=el.dataset.scg,sc=state.draft.sc,j=+el.dataset.j;if(!g)return;
    if(el.dataset.tl){ // seit 2.146.0: Übersetzungen der Auswertungstexte
      const k=el.dataset.tl,m={title:[sc,'title'],btitle:[sc.bands[j],'title'],btext:[sc.bands[j],'text'],cname:[sc.cats[j],'label'],ctext:[sc.cats[j],'text']}[g];
      if(m&&m[0]){mlTrSet(m[0],k,m[1],el.value);markDirty();}return;}
    if(g==='title')sc.title=el.value;
    else if(g==='bmin'&&sc.bands[j])sc.bands[j].min=el.value;
    else if(g==='btitle'&&sc.bands[j])sc.bands[j].title=el.value;
    else if(g==='btext'&&sc.bands[j])sc.bands[j].text=el.value;
    else if(g==='cname'&&sc.cats[j])sc.cats[j].label=el.value;
    else if(g==='ctext'&&sc.cats[j])sc.cats[j].text=el.value;
    else return;
    markDirty();
  });
  box.addEventListener('click',e=>{
    const b=e.target.closest('[data-sc-act]');if(!b)return;
    const sc=state.draft.sc,j=+b.dataset.j;
    switch(b.dataset.scAct){
      case 'addband':if(sc.bands.length<SC_MAXBANDS)sc.bands.push({min:'',title:'',text:''});break;
      case 'delband':sc.bands.splice(j,1);break;
      case 'addcat':if(sc.cats.length<SC_MAXCATS)sc.cats.push({id:uid(),label:'',text:''});break;
      case 'delcat':if(sc.cats.length>2)sc.cats.splice(j,1);break;
      default:return;
    }
    markDirty();scRender();renderBuilder();
  });
  const ql=$('qList');
  ql.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.sc)scQSet(e.target);});
  ql.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.sc)scQSet(e.target);});
})();

/* =====================================================================
   ROUTING
   ===================================================================== */
/* ===================== Premium: Logo und Farbe (seit 2.25.0) =====================
   Das Erscheinungsbild steht im verschlüsselten Formular-Inhalt (Feld «branding», additiv).
   BACKWARD COMPATIBILITY: Einträge ohne «branding» verhalten sich unverändert.
   Gespeichert wird nur ein Hex-Farbwert und ein Rasterbild als data:-URL (kein SVG, keine Skripte).
   Seit 2.27.0: Ausprobieren (inkl. Live-Vorschau) ist für alle möglich; ERSTELLEN mit Branding nur mit aktiver Lizenz
   (Option «Pro-Funktionen nur mit Lizenz»). Die Prüfung ist eine Komfortfunktion im Browser, kein Kopierschutz. */
const BRAND_LOGO_RE=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/;
const BRAND_LOGO_MAX=24000;
/* Seit 2.66.3: optionale Logo-Grösse «size» (Höhe in px, 24–69); fehlt sie, gilt die Standardgrösse. BACKWARD COMPATIBILITY: ältere Umfragen/Tresore ohne «size» unverändert, ältere Programmstände ignorieren das Feld. */
function cleanBranding(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const color=typeof raw.color==='string'&&/^#[0-9a-fA-F]{6}$/.test(raw.color)?raw.color.toLowerCase():'';
  const logo=typeof raw.logo==='string'&&raw.logo.length<=BRAND_LOGO_MAX&&BRAND_LOGO_RE.test(raw.logo)?raw.logo:'';
  const size=Number.isInteger(raw.size)&&raw.size>=24&&raw.size<=69?raw.size:0;
  return (color||logo)?(logo&&size?{color,logo,size}:{color,logo}):null;
}
function brandOnAccent(hex){const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return (0.299*r+0.587*g+0.114*b)>150?'#1A1A1A':'#FFFFFF';}
function brandVars(el,color){
  ['--accent','--accent-2','--on-accent'].forEach(v=>el.style.removeProperty(v));
  if(!color)return;
  el.style.setProperty('--accent',color);el.style.setProperty('--accent-2',color);el.style.setProperty('--on-accent',brandOnAccent(color));
}
let HDR_LOGO_ORIG=null;
/* Seit 2.66.2: Das eigene Logo ersetzt das terminsuche-Logo in der Kopfzeile der Umfrage, die Akzentfarbe gilt für die ganze Seite (Menüpunkte, Schaltflächen). BACKWARD COMPATIBILITY: gleiche Daten (branding {color, logo}), nur andere Darstellung. */
function brandHeader(logo,size){
  const a=document.querySelector('header .logo');if(!a)return;
  if(logo){
    if(HDR_LOGO_ORIG===null)HDR_LOGO_ORIG=a.innerHTML;
    a.textContent='';const img=document.createElement('img');img.className='logo-img';img.alt='';img.src=logo;a.appendChild(img);a.setAttribute('aria-label','terminsuche');document.documentElement.style.setProperty('--logo-h',(size||40)+'px');
  }else if(HDR_LOGO_ORIG!==null){document.documentElement.style.removeProperty('--logo-h');a.innerHTML=HDR_LOGO_ORIG;HDR_LOGO_ORIG=null;a.removeAttribute('aria-label');}
}
function applyBranding(p){
  const de=document.documentElement,root=$('viewFill');
  if(root){root.classList.remove('branded');root.querySelectorAll('.poll-logo').forEach(el=>el.remove());brandVars(root,'');}
  de.classList.remove('tsu-branded');brandVars(de,'');brandHeader('');
  const b=p&&p.branding;if(!b)return;
  if(b.color){if(root)root.classList.add('branded');de.classList.add('tsu-branded');brandVars(de,b.color);}
  if(b.logo)brandHeader(b.logo,b.size);
}
const PRO={teamOk:false,orgOk:false,team:null,licensed:false,key:'',color:'',colorSet:false,logo:'',logoSize:0}; // orgOk (seit 2.66.0): Organisation mit aktiver Lizenz
function proGateOn(){return !!(TSU.pro&&TSU.pro.gate);}
function proUnlocked(){return !proGateOn()||PRO.licensed||PRO.teamOk||PRO.orgOk;}
function proRetUsed(){const s=$('bExpire');return !!s&&[1095,1825,3650].includes(+s.value);} // Premium: Aufbewahrung über 2 Jahre
function proUsed(){return !!(PRO.logo||(PRO.colorSet&&PRO.color));}
/* force = true: für die Vorschau im Editor (zeigt Branding auch ohne Lizenz) */
function proPayload(force){
  if(!force&&!proUnlocked())return {};
  const b=cleanBranding({color:PRO.colorSet?PRO.color:'',logo:PRO.logo,size:PRO.logoSize});
  return b?{branding:b}:{};
}
/* Erstellen mit Branding ohne aktive Lizenz: nicht erstellen, Ersteller klar informieren */
function proBlocked(){return proGateOn()&&!PRO.licensed&&((!PRO.teamOk&&!PRO.orgOk&&(proUsed()||scUsed()))||proRetUsed());} // Team-Verbindung schaltet Branding/Vorlagen frei, Aufbewahrung braucht den Lizenzschlüssel
/* Seit 2.112.0 (BACKWARD COMPATIBILITY, additiv): Der Lizenzschlüssel geht bei JEDEM Erstellen mit, wenn die Lizenz im Browser als aktiv geprüft wurde (nicht mehr nur bei langer Aufbewahrung). Der Server nutzt ihn für das Tagesbudget (Premium 500 MB statt 20 MB) und prüft ihn selbst; ein ungültiger Schlüssel ist kein Fehler. */
function proRetBody(){return PRO.licensed&&PRO.key?{licenseKey:PRO.key}:{};}
function proShowBlocked(){
  const w=$('proBlocked');if(!w)return;
  w.hidden=false;{const l=$('proLic');if(l)l.open=true;} // Lizenzbereich ist eingeklappt: bei Hinweis öffnen
  w.scrollIntoView({behavior:'smooth',block:'center'});
  toast(t('proBlockedToast'));
}
function proMsg(id,key){const el=$(id);if(el)el.textContent=key?t(key):'';}
function proPreview(){
  const pv=$('proPrevPage');if(!pv)return;
  brandVars(pv,PRO.colorSet?PRO.color:'');
  const img=$('proPrevLogo');img.hidden=!PRO.logo;$('proPrevBrand').hidden=!!PRO.logo;
  if(PRO.logo){img.src=PRO.logo;img.style.height=(PRO.logoSize||40)+'px';}
  const v=id=>{const e=$(id);return e?e.value.trim():'';}; // seit 2.66.3: Vorschau mit den tatsächlichen Eingaben (sonst Platzhalter)
  const q=state.draft&&state.draft.questions&&state.draft.questions[0];
  $('proPrevTitle').textContent=v('bTitle')||t('proPrevTitle');
  $('proPrevMeta').textContent=((q&&String(q.text||'').trim())||t('proPrevQPh'));
  $('proPrevDesc').textContent=v('bDesc')||t('proPrevDescPh');
}
function proRender(){
  const gate=proGateOn();
  $('proLic').hidden=!gate;
  const note=$('proNote');
  note.hidden=!gate;
  if(gate){note.className='pro-note '+(PRO.licensed||PRO.teamOk||PRO.orgOk?'ok':'warn');note.textContent=t(PRO.licensed||PRO.teamOk||PRO.orgOk?'proActive':'proTrial');}
  if(!proBlocked())$('proBlocked').hidden=true;
  { // seit 2.66.1: mit aktiver Premium-Lizenz alle Premium-Markierungen dezent grün («Premium aktiv»)
    const on=gate&&!!(PRO.licensed||PRO.teamOk||PRO.orgOk);document.body.classList.toggle('pro-active',on);
    document.querySelectorAll('.pro-badge[data-i="proBadge"],.pro-badge[data-i="proBadgeOn"]').forEach(b=>{const k=on?'proBadgeOn':'proBadge';b.setAttribute('data-i',k);b.textContent=t(k);});
  }
  const rn=$('proRetNote');if(rn)rn.hidden=!(gate&&!PRO.licensed&&proRetUsed());
  const sn=$('scNote');if(sn)sn.hidden=!(gate&&!proUnlocked()&&scUsed());
  const prev=$('proLogoPrev');prev.hidden=!PRO.logo;if(PRO.logo)prev.src=PRO.logo;
  $('proLogoRemove').hidden=!PRO.logo;
  {const sr=$('proSizeRow');if(sr){sr.hidden=!PRO.logo;$('proSize').value=PRO.logoSize||40;$('proSizeOut').textContent=(PRO.logoSize||40)+' px';}}
  proAccRender();proPreview();
  if(state.view==='admin'&&state.tab==='mail'&&mlAvail()&&$('aMail'))TSU_MAILLIST.render(ML_HOST,$('aMail')); // seit 2.110.0
  if(state.view==='admin')dupRender(); // seit 2.121.0: Premium-Abzeichen am Knopf «Als neue Umfrage kopieren»
  if(state.view==='builder'&&state.draft&&state.draft.header)hdrRender(); // seit 2.111.0: Hinweis «über 300 KB» je nach Lizenz
}
async function proCheck(key){
  const api=TSU.pro&&TSU.pro.api;if(!api)return false;
  try{
    const r=await fetch(api+'&action=check',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({key})});
    if(r.status===404){proMsg('proKeyMsg','proKeyBad');return false;}
    if(!r.ok)throw 0;
    const j=await r.json();
    if(j&&(j.state==='active'||j.state==='grace')){return true;}
    proMsg('proKeyMsg','proKeyBad');return false;
  }catch(e){proMsg('proKeyMsg','proKeyNet');return null;}
}
async function proApplyKey(key,silent){
  const ok=await proCheck(key);
  if(ok===true){PRO.licensed=true;PRO.key=key;try{localStorage.setItem('tsu_license',key);}catch(e){}proAccLicSave(key);brandDefaultApply();proMsg('proKeyMsg','proKeyOk');}
  else if(ok===false){PRO.licensed=false;if(silent){try{localStorage.removeItem('tsu_license');}catch(e){}proMsg('proKeyMsg','');}}
  proRender();
  if(typeof tplRender==='function')tplRender();
}
/* Logo verkleinern: höchstens 240×96 Pixel, als WebP/PNG; zu grosse Ergebnisse werden abgelehnt. */
function proLoadLogo(file){
  return new Promise((resolve,reject)=>{
    if(!file||file.size>4*1024*1024)return reject(new Error('size'));
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      try{
        let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;if(!w||!h)throw 0;
        for(const maxW of [240,180,120]){
          const s=Math.min(1,maxW/w,(maxW*0.4)/h),cw=Math.max(1,Math.round(w*s)),ch=Math.max(1,Math.round(h*s));
          const c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(img,0,0,cw,ch);
          for(const [type,q] of [['image/webp',0.85],['image/webp',0.6],['image/png',undefined]]){
            const u=c.toDataURL(type,q);
            if(u.length<=BRAND_LOGO_MAX&&BRAND_LOGO_RE.test(u)){URL.revokeObjectURL(url);return resolve(u);}
          }
        }
        throw 0;
      }catch(e){URL.revokeObjectURL(url);reject(new Error('big'));}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('img'));};
    img.src=url;
  });
}
function proReset(){PRO.color='';PRO.colorSet=false;PRO.logo='';PRO.logoSize=0;PRO.fromAcc=false;PRO.accNote='';if($('proBox')){$('proColor').value='#5b43e8';proMsg('proMsg','');proRender();}}

/* Team-Bereich (seit 2.34.0): Ist der Browser mit einem Team verbunden und dessen Lizenz aktiv, sind Branding, Vorlagen
   und Zusatzfragen freigeschaltet; das Team-Branding lässt sich mit einem Klick übernehmen. Längere Aufbewahrung
   braucht weiterhin den Lizenzschlüssel (Prüfung auf dem Server). */
async function teamProInit(){
  if(!window.TSU_TEAM||!window.TSU_TEAM.current())return;
  const l=await window.TSU_TEAM.load();if(!l.ok)return;
  PRO.team=l.vault;PRO.teamOk=!!(l.license&&(l.license.state==='active'||l.license.state==='grace'));
  const b=$('proTeamBrand');
  if(b){b.hidden=!(PRO.teamOk&&l.vault.brand);b.onclick=()=>{const br=l.vault.brand;if(!br)return;PRO.color=br.color||'';PRO.colorSet=!!br.color;PRO.logo=br.logo||'';PRO.logoSize=br.size||0;if($('proColor')&&br.color)$('proColor').value=br.color;proMsg('proMsg','proTeamBrandOk');proRender();};}
  try{proRender();}catch(e){}
  if(typeof tplRender==='function'){try{tplRender();}catch(e){}}
}
function teamProBoot(){if(window.TSU_TEAM)teamProInit();else window.addEventListener('load',()=>teamProInit());} // team.js wird nach diesem Skript geladen
if(document.readyState==='loading'||document.readyState==='interactive')document.addEventListener('DOMContentLoaded',teamProBoot);else teamProBoot();
/* Adapter (survey.js): Konto-Zustand aus state.acc */
function accUserNow(){return state.acc?state.acc.user:'';}
function accBrandNow(){return state.acc?cleanBranding(state.acc.brand):null;}
function accLicNow(){return state.acc&&typeof state.acc.lic==='string'?state.acc.lic:'';}
function accSetPrefs(fn){return accUpdate(null,fn);}

/* =====================================================================
   STANDARD-BRANDING IM KONTO (seit 2.44.0, Premium)
   Farbe und Logo werden nur einmal gewählt: Sie stehen als «brand» im verschlüsselten Konto-Tresor (zusammen mit dem
   Lizenzschlüssel «lic»), werden bei neuen Umfragen automatisch vorgewählt und bei Änderungen sofort im Konto gespeichert.
   BACKWARD COMPATIBILITY: Tresore ohne «brand»/«lic» funktionieren unverändert; der Server sieht nur den verschlüsselten Tresor.
   ===================================================================== */
let PRO_ACC_TIMER=0;
function proAccOn(){return !!accUserNow();}
function proAccRender(){
  const box=$('proAcc');if(!box)return;
  const on=proAccOn(),ok=proUnlocked();
  $('proAccSaveWrap').hidden=!(on&&ok);
  $('proAccLogin').hidden=on;
  const key=PRO.accNote||(on?(ok?(PRO.fromAcc?'proAccApplied':'proAccSaveHint'):'proAccNeedPro'):'proAccOut');
  $('proAccMsg').textContent=t(key);
}
/* Standard aus dem Konto vorwählen, solange in dieser Umfrage noch nichts gewählt wurde */
function brandDefaultApply(){
  const b=accBrandNow();if(!proAccOn()||!b||PRO.fromAcc||PRO.colorSet||PRO.logo||!proUnlocked())return;
  PRO.color=b.color||'';PRO.colorSet=!!b.color;PRO.logo=b.logo||'';PRO.logoSize=b.size||0;PRO.fromAcc=true;
  if($('proColor')&&b.color)$('proColor').value=b.color;
  proRender();
}
function proAccSync(){
  if(!proAccOn()||!proUnlocked()||!$('proAccSave')||!$('proAccSave').checked)return;
  PRO.fromAcc=false;clearTimeout(PRO_ACC_TIMER);
  PRO_ACC_TIMER=setTimeout(async()=>{
    const b=cleanBranding({color:PRO.colorSet?PRO.color:'',logo:PRO.logo,size:PRO.logoSize});
    try{await accSetPrefs(p=>({brand:b||null,lic:p.lic}));PRO.accNote='proAccSaved';}catch(e){PRO.accNote='proAccFail';}
    proAccRender();
  },700);
}
/* Lizenzschlüssel im Konto merken bzw. nach der Anmeldung daraus wiederherstellen */
function proAccLicSave(key){if(proAccOn()&&accLicNow()!==key)accSetPrefs(p=>({brand:p.brand,lic:key})).catch(()=>{});}
function proAccAfter(){
  const l=accLicNow();
  if(l&&!PRO.licensed&&proGateOn()){if($('proKey'))$('proKey').value=l;proApplyKey(l,true);}
  brandDefaultApply();proAccRender();
  orgToolInit(); // seit 2.66.0
}
function proInit(){
  if(!$('proBox'))return;
  let k='';try{k=localStorage.getItem('tsu_license')||'';}catch(e){}
  if(k){$('proKey').value=k;if(proGateOn())proApplyKey(k,true);}
  try{if(window.matchMedia('(min-width:900px)').matches)$('proBox').open=true;}catch(e){}
  $('proColor').addEventListener('input',e=>{PRO.color=e.target.value;PRO.colorSet=true;proRender();proAccSync();});
  $('proColorReset').addEventListener('click',()=>{PRO.colorSet=false;PRO.color='';$('proColor').value='#5b43e8';proRender();proAccSync();});
  $('proLogo').addEventListener('change',async e=>{
    const f=e.target.files&&e.target.files[0];if(!f)return;
    try{PRO.logo=await proLoadLogo(f);proMsg('proMsg','proLogoOk');}catch(err){PRO.logo='';proMsg('proMsg','proLogoErr');}
    e.target.value='';proRender();proAccSync();
  });
  $('proLogoRemove').addEventListener('click',()=>{PRO.logo='';PRO.logoSize=0;proMsg('proMsg','');proRender();proAccSync();});
  $('proSize').addEventListener('input',e=>{PRO.logoSize=+e.target.value;proRender();proAccSync();}); // seit 2.66.3
  document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#bTitle,#bDesc,#qList'))proPreview();});
  $('proKeyCheck').addEventListener('click',()=>{const v=$('proKey').value.trim();if(v)proApplyKey(v,false);});
  $('proDiscard').addEventListener('click',()=>{proReset();});
  if($('proAccLogin'))$('proAccLogin').addEventListener('click',()=>{state.returnTo=location.pathname+location.search+location.hash;go(TSU.routes.account);});
  const ex=$('bExpire');if(ex)ex.addEventListener('change',proRender);
  const ti=$('bTitle');if(ti)ti.addEventListener('input',proPreview);
  proRender();
}

function validForm(f){
  if(!f||typeof f!=='object'||typeof f.title!=='string'||!Array.isArray(f.questions)||typeof f.pub!=='string')throw new Error('data');
  f.questions=f.questions.filter(q=>q&&typeof q==='object'&&TYPES.includes(q.type)&&typeof q.id==='string'&&typeof q.title==='string');
  f.questions.forEach(q=>{q.help=typeof q.help==='string'?q.help:'';if(q.options&&!Array.isArray(q.options))q.options=[];
    // Seit 2.59.19 – HARDENING / LEGACY NORMALIZATION: Einzelne defekte Optionen (null, Zahl, Text statt Objekt) werden ignoriert, statt die ganze Umfrage zum Absturz zu bringen.
    // Gültige Optionen (Objekte) bleiben unverändert; fehlende Optionslisten bei Auswahlfragen werden zu einer leeren Liste.
    if(Array.isArray(q.options))q.options=q.options.filter(o=>o&&typeof o==='object'&&!Array.isArray(o));
    else if(CHOICE.includes(q.type)||q.type==='image')q.options=[];
    if(q.type==='scale'){q.min=q.min===0?0:1;q.max=Math.min(10,Math.max(2,q.max|0));}
    if(q.type==='rating')q.max=Math.min(10,Math.max(3,q.max|0));
    if(q.fmt!==undefined&&!isEmailQ(q))delete q.fmt;}); // seit 2.110.0 – LEGACY NORMALIZATION: fmt nur 'email' an Kurzantworten
  depClean(f.questions);
  secClean(f.questions); // seit 2.120.0 – LEGACY NORMALIZATION: Abschnitte (fehlt bei allen bisherigen Umfragen = eine Seite)
  // seit 2.111.0 – LEGACY NORMALIZATION: Header-Bild nur gültig übernehmen (data:-URL WebP/JPEG/PNG, Grösse, Masse); sonst entfernen
  if(f.header!==undefined){const h=window.TSU_HDR?TSU_HDR.valid(f.header):null;if(h)f.header=h;else delete f.header;} // Seit 2.90.0 – LEGACY NORMALIZATION: fehlendes/defektes showIf = Frage immer sichtbar
  if(f.descFmt!==undefined){const x=RT&&typeof f.desc==='string'?RT.clean(f.descFmt,f.desc):null;if(x)f.descFmt=x;else delete f.descFmt;} // seit 2.122.0 – LEGACY NORMALIZATION: Format nur, wenn es zum Text passt
  f.branding=cleanBranding(f.branding); // Seit 2.25.0 (Pro), additiv
  f.scoring=cleanScoring(f.scoring,f.questions); // Seit 2.62.0 (Premium), additiv; fehlt bei allen bisherigen Umfragen = keine Auswertung
  mlNorm(f); // seit 2.146.0 – LEGACY NORMALIZATION: Sprachen/Übersetzungen (fehlen bei allen bisherigen Umfragen = einsprachig)
  return f;
}
async function loadFill(){
  show('viewLoading');
  try{
    const K=b64u.dec(state.fragParts[0]);if(K.length!==32)throw new Error('key');state.fillK=K;
    const j=await api('get',{method:'GET',query:'&id='+encodeURIComponent(state.id)});
    state.form=validForm(await aesDecrypt(await importAes(K),j.blob,FORM_AAD));
    state.closed=!!j.closed;state.preview=false;state.formAll=null;state.flang='';
    /* Seit 2.132.6 (Zero-Knowledge): kein entschlüsselter Umfragetitel im Seitentitel – er landete sonst im Browserverlauf und in synchronisierten Tabs. */
    document.title=t('kindSurvey')+' – terminsuche';
    if(state.closed){fdClear();return showMessage('lock',t('closedH'),t('closedP'));} // seit 2.128.2: Zwischenstand verwerfen
    if(state.form.langs){ // seit 2.146.0: mehrsprachig – Sprache aus dem Link oder zuerst wählen
      state.formAll=state.form;const want=state.fragParts[1];
      if(want&&state.formAll.langs.some(x=>x.c===want))return mlEnter(want);
      return mlPickShow();
    }
    show('viewFill');renderFill();
  }catch(e){showMessage('warn',errMsg(e),'',[]);}
}
// Seit 2.131.1 entfernt: «Beschreibung bearbeiten» (Seit 2.8.0). Die Beschreibung wird im Editor («Umfrage bearbeiten», SEDIT, seit 2.131.0) geändert.
// BACKWARD COMPATIBILITY: Datenmodell unverändert (desc/descFmt im verschlüsselten Formularblock), nur der separate Schnellzugang entfällt.
/* Seit 2.66.4: Logo-Grösse einer bereits veröffentlichten Umfrage nachträglich ändern (nur Admin-Link).
   BACKWARD COMPATIBILITY: nur das Feld «branding.size» im entschlüsselten Rohblock wird angepasst; alle übrigen Felder bleiben unverändert. */
function logoSzRender(){
  const bx=$('logoSzBox');if(!bx)return;
  const b=cleanBranding(state.rawForm&&state.rawForm.branding),show=!!(state.token&&b&&b.logo);bx.hidden=!show;if(!show)return;
  const v=b.size||40;$('lsSize').value=v;$('lsOut').textContent=v+' px';$('lsPrev').src=b.logo;$('lsPrev').style.height=v+'px';
}
if($('lsSize')){
  $('lsSize').addEventListener('input',e=>{const v=+e.target.value;$('lsOut').textContent=v+' px';$('lsPrev').style.height=v+'px';});
  $('lsSize').addEventListener('change',async e=>{
    const v=+e.target.value;
    try{
      if(!state.rawForm||!state.token)throw new Error('x');
      const cur=cleanBranding(state.rawForm.branding);if(!cur||!cur.logo)throw new Error('x');
      const raw={...state.rawForm,branding:cleanBranding({color:cur.color,logo:cur.logo,size:v===40?0:v})};
      const blob=await aesEncrypt(await importAes(state.K),raw,FORM_AAD);
      if(blob.length>LIMITS.formMax)throw new ApiError('body_too_large',413);
      await api('update',{body:{id:state.id,token:state.token,blob}});
      state.rawForm=raw;if(state.form)state.form.branding=raw.branding;toast(t('lsSaved'));
    }catch(err){logoSzRender();toast(errMsg(err));}
  });
}
async function loadAdmin(quiet){
  if(!quiet)show('viewLoading');
  try{
    const [kB,d,token]=state.fragParts;
    state.K=b64u.dec(kB);if(state.K.length!==32)throw new Error('key');
    state.token=token;
    const j=await api('results',{body:{id:state.id,token}});
    const rawForm=await aesDecrypt(await importAes(state.K),j.blob,FORM_AAD);
    state.rawForm=structuredClone(rawForm); // Seit 2.8.0: unveränderter Rohblock für das Ändern der Beschreibung
    state.form=validForm(rawForm);state.formAll=null;state.flang='';
    state.priv=await importPriv(state.form.pub,d);
    state.closed=!!j.closed;state.expiresAt=+j.expiresAt;
    const aad=respAad(state.id),list=[],badIds=[];let bad=0;
    for(const r of j.responses||[]){
      try{const p=await openResponse(state.priv,r.blob,aad);if(p&&typeof p.a==='object'&&p.a){const it={rid:r.id,d:r.d,a:p.a};if(typeof p.l==='string'&&ML_CODE_RE.test(p.l))it.l=p.l;list.push(it);}else{bad++;badIds.push(r.id);}}catch(e){bad++;badIds.push(r.id);} // seit 2.146.0: Sprache der Antwort (optional)
    }
    state.responses=list;state.badIds=badIds; // seit 2.100.0: IDs unlesbarer Antworten für die Bereinigung
    document.title=t('adminH')+' – terminsuche'; // seit 2.132.6: ohne entschlüsselten Titel (s. o.)
    show('viewAdmin');renderAdmin();
    if(bad&&!$('badRespWarn'))toast(t('undecryptable',{n:bad})); // seit 2.100.0: sonst dauerhafter Hinweis mit Bereinigung (renderAdmin)
  }catch(e){
    if(e&&e.code==='not_found'&&state.acc&&!state.demo){const id=state.id;accForgetGone(id).then(had=>{if(had)toast(t('goneRemoved'));}).catch(()=>{});} // seit 2.151.0
    if(quiet)toast(errMsg(e));else showMessage('warn',errMsg(e),'',[]);}
}
function route(){
  if(state.demo&&window.TSU_TOUR&&TSU_TOUR.active())TSU_TOUR.stop(); // seit 2.116.0: Zurück-Taste o. Ä. mitten im Beispiel → Einführung beenden, Beispieldaten verwerfen
  if(!window.crypto||!crypto.subtle){showMessage('warn',t('errCrypto'));return;}
  const qp=new URLSearchParams(location.search);
  // /u/<ID> (saubere Adresse); ?s=<ID> bleibt als Rückfall für direkte Aufrufe von /f/
  const pm=location.pathname.match(/\/u\/([A-Za-z0-9_-]{16,32})\/?$/);
  const s=pm?pm[1]:qp.get('s');
  if(s){
    state.id=s;state.fragParts=location.hash.slice(1).split('.');
    if(!/^[A-Za-z0-9_-]{16,32}$/.test(s)||!state.fragParts[0])return showMessage('warn',t('errKey'));
    if(state.fragParts.length>=3)return loadAdmin();
    return loadFill();
  }
  // BACKWARD COMPATIBILITY: /erstellen (frühere Adresse) öffnet weiterhin den Editor.
  if(qp.has('neu')||TSU.mode==='create')return startBuilder();
  if(TSU.mode==='account'){show('viewAccount');renderAccount();loadFeatures();return handleAccHash();}
  show('viewStart');
}
$('btnStart').addEventListener('click',startBuilder);
window.addEventListener('hashchange',route);
window.addEventListener('popstate',e=>{if(fpPop(e.state))return; /* seit 2.120.0: Zurück-Taste beim Ausfüllen = vorherige Seite */ TSU.mode=(e.state&&e.state.tsuMode)||MODE_INITIAL;route();});
/* Interne Navigation ohne Neuladen – so bleibt ein angemeldetes Konto im Speicher. */
const TSU_TITLE0=document.title; // seit 2.132.6: ursprünglicher Seitentitel, beim Wechsel innerhalb der App wiederhergestellt
function go(url){if(state.view==='builder'&&state.dirty&&!confirm(t('leaveWarn')))return;state.dirty=false;document.title=TSU_TITLE0;TSU.mode=modeOf(url);history.pushState({tsuMode:TSU.mode},'',url);route();}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[data-nav]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;
  e.preventDefault();go(a.getAttribute('href'));
});
/* Beta-Hinweis: Mailadresse erst beim Klick zusammensetzen (wie terminsuche.ch) */
(function(){const l=document.getElementById('betaMail');if(!l||l.getAttribute('href')!=='#')return; /* Seit 2.88.2: echter Link zum Kontaktformular; BACKWARD COMPATIBILITY: Platzhalter href="#" nutzt weiter den Mail-Weg */
  l.addEventListener('click',e=>{e.preventDefault();location.href='mailto:'+['k','o','n','t','a','k','t'].join('')+'@'+['t','e','r','m','i','n','s','u','c','h','e'].join('')+'.'+['c','h'].join('');});})();
proInit();
/* Seit 2.43.0: Anmeldung dieses Tabs wiederherstellen (vor dem ersten Rendern, damit #add= und die Kontoseite den Stand kennen) */
/* PERFORMANCE (seit 2.73.0): «Neue Umfrage» mit angemeldetem Konto zeigt den Editor sofort. Bisher wartete die Seite zuerst auf «acc_login» (Netzlaufzeit) und das Öffnen des Tresors.
   Der Editor braucht das Konto nur für Marke/Lizenz/Organisation; das erledigt proAccAfter() nach der Wiederherstellung wie bisher (brandDefaultApply überschreibt nichts, was schon gesetzt wurde).
   Alle anderen Ansichten (Konto, Ausfüllen, Admin, #add=) warten unverändert auf die Wiederherstellung. BACKWARD COMPATIBILITY: ohne Sitzung unverändert. */
(async()=>{
  let has=false;try{has=!!sessionStorage.getItem(ACC_SESS);}catch(e){}
  const qp0=new URLSearchParams(location.search);
  const early=has&&(TSU.mode==='create'||qp0.has('neu'))&&!qp0.get('s')&&!/\/u\/[A-Za-z0-9_-]{16,32}\/?$/.test(location.pathname);
  if(early){applyLang();route();try{const s0=JSON.parse(sessionStorage.getItem(ACC_SESS)||'null');if(s0&&typeof s0.u==='string'){const ab=$('accBtn');if(ab)ab.innerHTML='<span class="tsi tsi-user" aria-hidden="true"></span> '+esc(s0.u);}}catch(e){/* Beschriftung bleibt «Anmelden» */}} // Kopfzeile sofort mit dem Kontonamen (Markup wie renderAccBtn)
  if(has&&await sessRestore()){if(early)renderAccBtn();proAccAfter();}
  else if(early)renderAccBtn(); // Wiederherstellung fehlgeschlagen: Kopfzeile wie ohne Konto
  if(!early){applyLang();route();}
})();
