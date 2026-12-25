/**
 * terminsuche – Terminsuche (Frontend der Joomla-Komponente com_terminsuche).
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
    api: '/index.php?option=com_terminsuche&task=api.termin&format=raw',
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

/* ===================== i18n: Deutsch + Schweizerdeutsch ===================== */

const I18N = {

de:{betaNotice:'Diese Seite befindet sich im Beta-Test. Feedbacks und Verbesserungsvorschläge können gemeldet werden über das',betaMailLabel:'Kontaktformular',badge:'Verschlüsselt · Ohne Konto · Kostenlos',h1:'Finde deinen Termin. Privat.',

 lede:'Erstelle eine Terminsuche, teile den Link – fertig. Zero-Knowledge verschlüsselt – der Server kann deine Daten nicht lesen. Keine Registrierung, keine Cookies, kein Tracking.',

 ctaCreate:'Terminsuche erstellen',s1:'Termine oder Optionen vorschlagen',s2:'Link teilen',s3:'Abstimmen & Favoriten sehen',

 privacyNote:'Der Schlüssel steckt im Link hinter dem #-Zeichen und wird nie an den Server übertragen. Der Server in der Schweiz speichert nur unlesbare, verschlüsselte Daten.',
 featuresTitle:'Alles für eine einfache Terminsuche',featuresIntro:'Von der ersten Idee bis zur übersichtlichen Auswertung – ohne Konto und ohne komplizierte Einrichtung.',featurePollTitle:'Termine & freie Optionen',featurePollText:'Schlage Termine mit Datum und Uhrzeit vor oder erstelle Freitext-Abstimmungen für Orte, Ideen, Essen und mehr.',featureAdminTitle:'Mit Admin-Link verwalten',featureAdminText:'Behalte die Kontrolle: Filtere Antworten, beende oder lösche die Terminsuche sicher über deinen persönlichen Admin-Link.',featureExcelTitle:'Gefiltert nach Excel exportieren',featureExcelText:'Exportiere genau die aktuell gefilterte Auswertung als Excel-Datei – direkt im Browser und ohne Weitergabe an Dritte.',serverNote:'Zero-Knowledge verschlüsselt – der Server kann deine Daten nicht lesen.',

 createH:'Neue Terminsuche',fTitle:'Titel *',fDesc:'Beschreibung (optional)',fType:'Art der Terminsuche',typeDate:'Terminvorschläge',typeDateHint:'Für Daten und optionale Uhrzeiten',typeText:'Freitext-Abstimmung',typeTextHint:'Für Orte, Ideen, Essen oder andere Optionen',typeList:'Eintragungsliste',typeListHint:'Gemeinsame Listen und Teilnahmeabfragen',listFormat:'Format der Eintragungsliste',lfDateText:'Datum und Text',lfTextDate:'Text und Datum',lfTextOnly:'Nur Text',lfRsvp:'Teilnahme Ja/Nein',listDateTextHint:'Mehrere Texteinträge pro Datum oder Uhrzeit.',listTextDateHint:'Mehrere Daten oder Uhrzeiten pro Texteintrag.',listTextOnlyHint:'Freie Texteingaben in gemeinsam definierten Feldern.',listRsvpHint:'Teilnahme für eine festgelegte Veranstaltung abfragen.',primaryDates:'Daten / Uhrzeiten',primaryTexts:'Texteinträge',secondaryTexts:'Textfelder (optional)',secondaryDates:'Datumsfelder (optional)',eventDate:'Veranstaltungsbeginn – Datum',eventLocation:'Ort (optional)',eventStart:'Beginnzeit (optional)',eventEndDate:'Veranstaltungsende – Datum',eventEnd:'Endzeit (optional)',includeRemarks:'Feld «Bemerkungen» hinzufügen',includeRemarksHint:'Teilnehmende können optional eine zusätzliche Bemerkung eintragen.',entryNote:'Bemerkungen',entryAttendance:'Teilnahme',open:'Noch offen',chooseAnswer:'Bitte wählen',requiredDecision:'Verbindliche Antwort verlangen',requiredDecisionHint:'Teilnehmende müssen bei Termin- und Freitext-Abstimmungen jede Option beantworten. Bei Teilnahmeabfragen ist «Noch offen» dann nicht verfügbar.',entryValue:'Eintrag',errList:'Bitte die benötigten Felder der Eintragungsliste ergänzen.',errSwissDate:'Bitte Datum im Format TT.MM.JJJJ eingeben.',pollTypeList:'Eintragungsliste',fDates:'Termin-Vorschläge *',

 fAdd:'+ Hinzufügen',fTimeHint:'Uhrzeit ist optional. Gleiches Datum mit mehreren Uhrzeiten ist möglich.',fOptions:'Antwortmöglichkeiten *',fAddOption:'+ Option hinzufügen',fOptionsHint:'Füge mindestens eine Option hinzu.',textAnswerMode:'Antwortart der Teilnehmenden',textAnswerChoice:'Ja / Nein',textAnswerChoiceHint:'Klassische Abstimmung pro Option.',textAnswerFree:'Freitext',textAnswerFreeHint:'Teilnehmende schreiben pro Option eine eigene Antwort. Einzelne Optionen können auf Zahlen beschränkt werden.',optionNumbersOnly:'Nur Zahlen',responsePlaceholder:'Antwort eingeben …',numberPlaceholder:'Zahl eingeben …',errTextAnswer:'Bitte mindestens eine Antwort eingeben.',errNumberAnswer:'Bitte nur gültige Zahlen oder Dezimalzahlen eingeben.',

 fExpire:'Automatische Löschung',e7:'nach 1 Woche',e30:'nach 1 Monat',e90:'nach 3 Monaten',e180:'nach 6 Monaten',

 e365:'nach 1 Jahr',e548:'nach 1,5 Jahren (Standard)',e730:'nach 2 Jahren',

 fExpireHint:'Danach werden alle Daten unwiderruflich vom Server in der Schweiz gelöscht.',fSubmit:'Terminsuche erstellen',

 linksH:'Deine Terminsuche ist bereit',shareL:'Link zum Teilen (an alle Teilnehmenden senden):',

 adminL:'Admin-Link (nur für dich – zum Beenden/Löschen):',copyBtn:'Kopieren',

 linksHint:'Wichtig: Links jetzt sichern. Ohne den Link (inkl. #-Teil) sind die Daten nicht wiederherstellbar. Die verschlüsselten Daten liegen auf einem Server in der Schweiz.',

 transposeBtn:'Zeilen und Spalten tauschen',openPoll:'Zur Terminsuche →',accLink:'Anmelden',descEdit:'Beschreibung bearbeiten',descSave:'Beschreibung speichern',descCancel:'Abbrechen',descSaved:'Beschreibung gespeichert.',descEmptyHint:'Leer lassen, um die Beschreibung zu entfernen.',partLinkTitle:'Teilnehmer-Link zum Teilen',partLinkHint:'Diesen Link an alle senden, die abstimmen oder antworten sollen. Er enthält keinen Admin-Zugriff.',partLinkCopy:'Link kopieren',adminHint:'Dieser Admin-Link ist vertraulich. Wer ihn hat, kann Einträge bearbeiten und löschen sowie die Terminsuche beenden oder löschen.',saveToAcc:'Im Konto speichern',saveToAccHint:'Optional: Mit einem Konto behältst du alle Admin-Links an einem Ort – Zero-Knowledge, der Server sieht die Links nie.',vName:'Dein Name *',vNameInlineHint:'Name eingeben und Optionen antippen',vSubmit:'Abstimmen',aClose:'Terminsuche beenden',aDelete:'Terminsuche löschen',filterName:'Teilnehmende filtern',filterNamePh:'Name suchen …',filterOption:'Option',filterVote:'Antwort',filterAllOptions:'Alle Optionen',filterAllVotes:'Alle Antworten',filterYes:'Ja',filterMaybe:'Vielleicht',filterNo:'Nein',exportExcel:'Excel-Export',filterCount:'Angezeigt',exported:'Excel-Export erstellt.',editPerson:'Bearbeiten',deletePerson:'Löschen',savePerson:'Speichern',cancelEdit:'Abbrechen',confirmDeletePerson:'Diese Person und ihre Eintragung wirklich löschen?',personUpdated:'Eintragung aktualisiert.',personDeleted:'Eintragung gelöscht.',actions:'Aktionen',

 metaExp:'Diese Terminsuche wird automatisch am {date} gelöscht.',closed:'Diese Terminsuche ist beendet.',

 yes:'Ja',maybe:'Vielleicht',no:'Nein',tally:'Teilnehmende',maybeTally:'Vielleicht',excelParticipants:'Teilnehmende',copied:'Kopiert!',

 errTitle:'Bitte Titel angeben.',errDates:'Bitte mindestens einen Termin hinzufügen.',errOptions:'Bitte mindestens eine Option hinzufügen.',errName:'Bitte Namen angeben.',

 errVote:'Bitte für mindestens einen Termin abstimmen.',errRequiredDecision:'Bitte beantworte jede Option verbindlich mit Ja oder Nein.',errChooseAttendance:'Bitte wähle Ja oder Nein.',errNet:'Serverfehler – bitte erneut versuchen.',errFull:'Die maximale Anzahl Antworten ist erreicht. Bitte wende dich an die Person, die die Terminsuche erstellt hat.',

 errKey:'Link unvollständig: Der Schlüssel (#-Teil) fehlt oder ist falsch.',voted:'Danke, deine Antwort wurde gespeichert.',

 confirmDel:'Terminsuche endgültig löschen?',deleted:'Terminsuche gelöscht.',notFound:'Terminsuche nicht gefunden oder bereits gelöscht.',

 pollTypeDate:'Terminvorschläge',pollTypeText:'Freitext-Abstimmung',footer:'terminsuche · Zero-Knowledge verschlüsselt · Server in der Schweiz · Keine Cookies',footerFeatures:'Funktionen',footerGuide:'Anleitung',footerPricing:'Preise',footerImprint:'Impressum',footerTerms:'AGB',footerFaq:'FAQ',footerFeedback:'Feedback',footerPrivacy:'Datenschutz'},

ch:{betaNotice:'Die Site isch im Beta-Test. Feedback und Verbesserigsvorschläg chönd gmäldet werde übers',betaMailLabel:'Kontaktformular',badge:'Verschlüsslet · Ohni Konto · Gratis',h1:'Find din Termin. Privat.',

 lede:'Mach e Terminsuechi, teil de Link – fertig. Zero-Knowledge verschlüsslet – de Server cha dini Date nöd läse. Kei Regischtrierig, kei Cookies, kei Tracking.',

 ctaCreate:'Terminsuechi erstelle',s1:'Termin oder Optione vorschlah',s2:'Link teile',s3:'Abstimme & Favoritä gseh',

 privacyNote:'De Schlüssel isch im Link hinderem #-Zeiche und gaht nie zum Server. De Server i de Schwiiz speicheret nur unläsbari, verschlüssleti Date.',
 featuresTitle:'Alles für e eifachi Terminsuechi',featuresIntro:'Vo de erschte Idee bis zur übersichtliche Uuswärtig – ohni Konto und ohni komplizierti Iirichtig.',featurePollTitle:'Termin & freii Optione',featurePollText:'Schlag Termin mit Datum und Ziit vor oder erstell Freitext-Abstimmige für Ort, Idee, Ässe und meh.',featureAdminTitle:'Mit em Admin-Link verwalte',featureAdminText:'Bhalt d Kontrolle: Filter Antworte, beänd oder lösch d Terminsuechi sicher über din persönliche Admin-Link.',featureExcelTitle:'Gfilteret nach Excel exportiere',featureExcelText:'Exportier genau die aktuell gfiltereti Uuswärtig als Excel-Datei – direkt im Browser und ohni Witergab a Dritt.',serverNote:'Zero-Knowledge verschlüsslet – de Server cha dini Date nöd läse.',

 createH:'Neui Terminsuechi',fTitle:'Titel *',fDesc:'Beschriibig (optional)',fType:'Art vo de Terminsuechi',typeDate:'Terminvorschläg',typeDateHint:'Für Date und optionali Ziite',typeText:'Freitext-Abstimmig',typeTextHint:'Für Ort, Idee, Ässe oder anderi Optione',typeList:'Iitragigslischte',typeListHint:'Gmeinsami Lischte und Teilnahmabfrage',listFormat:'Format vo de Iitragigslischte',lfDateText:'Datum und Text',lfTextDate:'Text und Datum',lfTextOnly:'Nur Text',lfRsvp:'Teilnahm Ja/Nei',listDateTextHint:'Mehreri Textiiträg pro Datum oder Ziit.',listTextDateHint:'Mehreri Date oder Ziite pro Textiitrag.',listTextOnlyHint:'Freii Texteingabe i gmeinsam definierte Fälder.',listRsvpHint:'Teilnahm für e feschtgleiti Veranstaltig abfrage.',primaryDates:'Date / Ziite',primaryTexts:'Textiiträg',secondaryTexts:'Textfälder (optional)',secondaryDates:'Datumsfälder (optional)',eventDate:'Veranstaltigsafang – Datum',eventLocation:'Ort (optional)',eventStart:'Afangsziit (optional)',eventEndDate:'Veranstaltigsändi – Datum',eventEnd:'Ändziit (optional)',includeRemarks:'Fäld «Bemerkige» dezuetue',includeRemarksHint:'Teilnähmendi chönd optional e zusätzlechi Bemerkig iiträge.',entryNote:'Bemerkige',entryAttendance:'Teilnahm',open:'No offe',chooseAnswer:'Bitte wähle',requiredDecision:'Verbindlichi Antwort verlange',requiredDecisionHint:'Teilnähmendi müend bi Termin- und Freitext-Abstimmige jedi Option beantworte. Bi Teilnahmabfrage isch «No offe» denn nöd verfügbar.',entryValue:'Iitrag',errList:'Bitte ergänz die benötigte Fälder vo de Iitragigslischte.',errSwissDate:'Bitte s Datum im Format TT.MM.JJJJ iigäh.',pollTypeList:'Iitragigslischte',fDates:'Termin-Vorschläg *',

 fAdd:'+ Dezuetue',fTimeHint:'Ziit isch optional. S gliiche Datum mit mehrere Ziite gaht au.',fOptions:'Antwortmöglichkeite *',fAddOption:'+ Option dezuetue',fOptionsHint:'Tue mindeschtens ein Option dezue.',textAnswerMode:'Antwortart vo de Teilnähmende',textAnswerChoice:'Ja / Nei',textAnswerChoiceHint:'Klassischi Abstimmig pro Option.',textAnswerFree:'Freitext',textAnswerFreeHint:'Teilnähmendi schriibed pro Option e eigeti Antwort. Einzelni Optione chönd uf Zahle beschränkt werde.',optionNumbersOnly:'Nur Zahle',responsePlaceholder:'Antwort iigäh …',numberPlaceholder:'Zahl iigäh …',errTextAnswer:'Bitte mindeschtens ein Antwort iigäh.',errNumberAnswer:'Bitte nur gültigi Zahle oder Dezimalzahle iigäh.',

 fExpire:'Automatischs Lösche',e7:'nach 1 Wuche',e30:'nach 1 Monet',e90:'nach 3 Mönet',e180:'nach 6 Mönet',

 e365:'nach 1 Jahr',e548:'nach 1,5 Jahr (Standard)',e730:'nach 2 Jahr',

 fExpireHint:'Denn werded alli Date unwiderrueflich vom Server i de Schwiiz glöscht.',fSubmit:'Terminsuechi erstelle',

 linksH:'Dini Terminsuechi isch parat',shareL:'Link zum Teile (a alli Teilnähmer schicke):',

 adminL:'Admin-Link (nur für dich – zum Beände/Lösche):',copyBtn:'Kopiere',

 linksHint:'Wichtig: Links jetzt sichere. Ohni de Link (inkl. #-Teil) sind d Date nöd wiederherstellbar. D verschlüsslete Date ligged uf eme Server i de Schwiiz.',

 transposeBtn:'Zeile und Spalte tuusche',openPoll:'Zur Terminsuechi →',accLink:'Aamälde',descEdit:'Beschriibig bearbeite',descSave:'Beschriibig speichere',descCancel:'Abbräche',descSaved:'Beschriibig gspeicheret.',descEmptyHint:'Leer loh, zum d Beschriibig entferne.',partLinkTitle:'Teilnehmer-Link zum Teile',partLinkHint:'Dä Link a alli schicke, wo abstimme oder antworte söled. Er het kein Admin-Zuegriff.',partLinkCopy:'Link kopiere',adminHint:'De Admin-Link isch vertraulich. Wär en het, cha Iiträg bearbeite und lösche und d Terminsuechi beände oder lösche.',saveToAcc:'Im Konto speichere',saveToAccHint:'Optional: Mit eme Konto hesch alli Admin-Links an eim Ort – Zero-Knowledge, de Server gseht d Links nie.',vName:'Din Name *',vNameInlineHint:'Name iigäh und Optione antippe',vSubmit:'Abstimme',aClose:'Terminsuechi beände',aDelete:'Terminsuechi lösche',filterName:'Teilnähmer filtere',filterNamePh:'Name sueche …',filterOption:'Option',filterVote:'Antwort',filterAllOptions:'Alli Optione',filterAllVotes:'Alli Antworte',filterYes:'Ja',filterMaybe:'Villicht',filterNo:'Nei',exportExcel:'Excel-Export',filterCount:'Azeigt',exported:'Excel-Export erstellt.',editPerson:'Bearbeite',deletePerson:'Lösche',savePerson:'Speichere',cancelEdit:'Abbräche',confirmDeletePerson:'Die Person und iri Iitragig würkli lösche?',personUpdated:'Iitragig aktualisiert.',personDeleted:'Iitragig glöscht.',actions:'Aktione',

 metaExp:'Die Terminsuechi wird automatisch am {date} glöscht.',closed:'Die Terminsuechi isch beändet.',

 yes:'Ja',maybe:'Villicht',no:'Nei',tally:'Teilnähmendi',maybeTally:'Villicht',excelParticipants:'Teilnähmendi',copied:'Kopiert!',

 errTitle:'Bitte en Titel aagäh.',errDates:'Bitte mindeschtens ein Termin dezuetue.',errOptions:'Bitte mindeschtens ein Option dezuetue.',errName:'Bitte en Name aagäh.',

 errVote:'Bitte für mindeschtens ein Termin abstimme.',errRequiredDecision:'Bitte beantworte jedi Option verbindlich mit Ja oder Nei.',errChooseAttendance:'Bitte wähl Ja oder Nei.',errNet:'Serverfähler – bitte nomal probiere.',errFull:'Di maximal Aazahl Antworte isch erreicht. Bitte wänd di a d Person, wo d Terminsuechi erstellt hät.',

 errKey:'Link unvollständig: De Schlüssel (#-Teil) fählt oder isch falsch.',voted:'Merci, dini Antwort isch gspeicheret.',

 confirmDel:'Terminsuechi definitiv lösche?',deleted:'Terminsuechi glöscht.',notFound:'Terminsuechi nöd gfunde oder scho glöscht.',

 pollTypeDate:'Terminvorschläg',pollTypeText:'Freitext-Abstimmig',footer:'terminsuche · Zero-Knowledge verschlüsslet · Server i de Schwiiz · Kei Cookies',footerFeatures:'Funktione',footerGuide:'Aaleitig',footerPricing:'Priise',footerImprint:'Impressum',footerTerms:'AGB',footerFaq:'FAQ',footerFeedback:'Feedback',footerPrivacy:'Datenschutz'}

};
/* seit 2.99.0: Entwürfe */
// Seit 2.115.0: Einführung «Terminsuche erstellen und auswerten» (tour.js)
Object.assign(I18N.de,{"tourStep": "Schritt {n} von {m}", "tourNext": "Weiter", "tourBack": "Zurück", "tourSkip": "Überspringen", "tourDone": "Fertig", "tourClose": "Einführung schliessen", "tourEvalGo": "Zur Auswertung", "tourNoEvalT": "Die Auswertung zeigen wir dir, sobald du eine Terminsuche erstellt hast: «Mein Konto» › «Einführungen / Hilfe».", "tourEvalNone": "Die Auswertung konnte nicht geöffnet werden. Öffne deine Terminsuche im Dashboard.", "tc1h": "Titel und Beschreibung", "tc1p": "Worum geht es? Ein klarer Titel hilft allen, die Anfrage sofort zu erkennen.", "tc2h": "Art der Terminsuche", "tc2p": "«Terminvorschläge» für Daten und Uhrzeiten, «Freitext-Abstimmung» für andere Optionen, «Eintragungsliste» z. B. für Helfer oder Anmeldungen.", "tc3h": "Termine vorschlagen", "tc3p": "Wähle ein Datum, auf Wunsch mit Uhrzeiten, und füge es mit «+ Hinzufügen» hinzu. Ort und Dauer sind freiwillig.", "tc4h": "Automatische Löschung", "tc4p": "Lege fest, wann die Terminsuche samt allen Antworten automatisch gelöscht wird.", "tc5h": "Erstellen", "tc5p": "«Terminsuche erstellen» speichert verschlüsselt und gibt dir den Teilnehmer-Link und den vertraulichen Admin-Link.", "te1h": "Teilnehmer-Link teilen", "te1p": "Schicke diesen Link an alle, die abstimmen sollen: kopieren, per WhatsApp oder E-Mail. Den Admin-Link (die Adresse dieser Seite) behältst du für dich.", "te2h": "Alle Antworten", "te2p": "Die Tabelle zeigt, wer wie geantwortet hat. Die Summenzeile zählt die Zusagen; die beste Option ist hervorgehoben.", "te3h": "Termin festlegen", "te3p": "Wähle den endgültigen Termin. Alle sehen ihn danach oben in der Terminsuche und können ihn in den Kalender übernehmen.", "te4h": "Filtern und exportieren", "te4p": "Filtere nach Name, Option oder Antwort und lade die Übersicht als Excel oder PDF herunter.", "te5h": "Beenden oder löschen", "te5p": "Beende die Terminsuche, wenn alle abgestimmt haben. «Terminsuche löschen» entfernt sie samt allen Antworten endgültig."});
Object.assign(I18N.ch,{"tourStep": "Schritt {n} vo {m}", "tourNext": "Wiiter", "tourBack": "Zrugg", "tourSkip": "Überspringe", "tourDone": "Fertig", "tourClose": "Iiführig schliesse", "tourEvalGo": "Zur Uswärtig", "tourNoEvalT": "D Uswärtig zeiged mir dir, sobald du e Terminsuechi erstellt häsch: «Mis Konto» › «Iiführige / Hilf».", "tourEvalNone": "D Uswärtig hät nöd chöne göffnet werde. Öffne dini Terminsuechi im Dashboard.", "tc1h": "Titel und Beschriibig", "tc1p": "Um was gaht's? En klare Titel hilft allne, d Aafrag grad z erkenne.", "tc2h": "Art vo de Terminsuechi", "tc2p": "«Terminvorschläg» für Date und Ziite, «Freitext-Abstimmig» für anderi Optione, «Iitragigslischte» z. B. für Helfer oder Aamäldige.", "tc3h": "Termin vorschlah", "tc3p": "Wähl es Datum, wänn du wotsch mit Ziite, und füeg's mit «+ Dezuetue» dezue. Ort und Duur sind freiwillig.", "tc4h": "Automatischs Lösche", "tc4p": "Leg fescht, wänn d Terminsuechi mit allne Antworte automatisch glöscht wird.", "tc5h": "Erstelle", "tc5p": "«Terminsuechi erstelle» spicheret verschlüsslet und git dir de Teilnehmer-Link und de vertroulich Admin-Link.", "te1h": "Teilnehmer-Link teile", "te1p": "Schick de Link a alli, wo sölled abstimme: kopiere, per WhatsApp oder E-Mail. De Admin-Link (d Adrässe vo dere Siite) bhaltsch für dich.", "te2h": "Alli Antworte", "te2p": "D Tabälle zeigt, wer wie gantwortet hät. D Summezeile zellt d Zuesage; di bescht Option isch hervorghobe.", "te3h": "Termin festlege", "te3p": "Wähl de definitiv Termin. Alli gsehnd en dänn obe i de Terminsuechi und chönd en in Kaländer übernäh.", "te4h": "Filtere und exportiere", "te4p": "Filter nach Name, Option oder Antwort und lad d Übersicht als Excel oder PDF abe.", "te5h": "Beände oder lösche", "te5p": "Beänd d Terminsuechi, wänn alli abgstimmt händ. «Terminsuechi lösche» entfernt si mit allne Antworte för immer."});
// Seit 2.116.0: Einführung mit Beispielinhalten (tour-demo.js)
Object.assign(I18N.de,{"demoBadge": "Beispiel", "demoBand": "Beispiel mit erfundenen Daten. Nichts wird gespeichert oder gesendet.", "demoBlocked": "Das ist ein Beispiel: In der Einführung wird nichts gespeichert oder gesendet."});
Object.assign(I18N.ch,{"demoBadge": "Biispiel", "demoBand": "Biispiel mit erfundne Date. Nüüt wird gspeicheret oder gschickt.", "demoBlocked": "Das isch es Biispiel: I de Iiführig wird nüüt gspeicheret oder gschickt."});
Object.assign(I18N.de, {"drSave": "Als Entwurf speichern", "drSaving": "Speichert …", "drSavedAcc": "Entwurf im Konto gespeichert. Er steht auf allen Geräten bereit.", "drSavedLocal": "Entwurf in diesem Browser gespeichert. Mit einem Konto steht er auf allen Geräten bereit.", "drNoteImg": "Bildfragen sind nicht enthalten.", "drNeedContent": "Für einen Entwurf zuerst einen Titel oder Inhalt eingeben.", "drFull": "Es sind höchstens 20 Entwürfe möglich. Bitte zuerst einen alten Entwurf löschen.", "drBig": "Dieser Entwurf ist zu gross zum Speichern. Bitte den Inhalt kürzen.", "drFail": "Der Entwurf konnte nicht gespeichert werden. Bitte erneut versuchen.", "drH": "Entwürfe ({n})", "drEdit": "Weiterbearbeiten", "drDel": "Löschen", "drDelAsk": "Entwurf «{t}» löschen? Das kann nicht rückgängig gemacht werden.", "drDeleted": "Entwurf gelöscht.", "drUntitled": "Ohne Titel", "drSrcAcc": "Im Konto", "drSrcLocal": "Nur dieser Browser", "drKindT": "Terminsuche", "drKindS": "Umfrage", "drLoaded": "Entwurf geöffnet.", "drReplace": "Die aktuellen Eingaben werden durch den Entwurf ersetzt. Fortfahren?", "drEditing": "Bearbeitet wird der Entwurf «{t}» (im Konto gespeichert). Nach dem Erstellen wird er automatisch gelöscht.", "drDashH": "Entwürfe ({n})", "drHintT": "Weiterbearbeiten und danach wie gewohnt erstellen. Erst dann entstehen die Links.", "drHintS": "Weiterbearbeiten und danach wie gewohnt erstellen. Erst dann entstehen die Links.", "drEditingLocal": "Bearbeitet wird der Entwurf «{t}» (nur in diesem Browser gespeichert). Nach dem Erstellen wird er automatisch gelöscht."});
Object.assign(I18N.ch, {"drSave": "Als Entwurf spichere", "drSaving": "Spichered …", "drSavedAcc": "Entwurf im Konto gspeicheret. Er staht uf allne Gärät parat.", "drSavedLocal": "Entwurf i dem Browser gspeicheret. Mit emene Konto staht er uf allne Gärät parat.", "drNoteImg": "Bildfrage sind nöd drbii.", "drNeedContent": "Für en Entwurf zersch en Titel oder Inhalt iigäh.", "drFull": "Es sind maximal 20 Entwürf möglich. Bitte zersch en alte Entwurf lösche.", "drBig": "De Entwurf isch z gross zum Spichere. Bitte de Inhalt chürze.", "drFail": "De Entwurf het nöd chönne gspeicheret wärde. Bitte nomal probiere.", "drH": "Entwürf ({n})", "drEdit": "Wiiterbearbeite", "drDel": "Lösche", "drDelAsk": "Entwurf «{t}» lösche? Das cha nöd rückgängig gmacht wärde.", "drDeleted": "Entwurf glöscht.", "drUntitled": "Ohni Titel", "drSrcAcc": "Im Konto", "drSrcLocal": "Nume dä Browser", "drKindT": "Terminsuechi", "drKindS": "Umfrag", "drLoaded": "Entwurf göffnet.", "drReplace": "D aktuelle Iigabe wärded dur de Entwurf ersetzt. Wiiter?", "drEditing": "Bearbeitet wird de Entwurf «{t}» (im Konto gspeicheret). Nach em Erstelle wird er automatisch glöscht.", "drDashH": "Entwürf ({n})", "drHintT": "Wiiterbearbeite und denn wie gwohnt erstelle. Erscht denn entstönd d Links.", "drHintS": "Wiiterbearbeite und denn wie gwohnt erstelle. Erscht denn entstönd d Links.", "drEditingLocal": "Bearbeitet wird de Entwurf «{t}» (nume i dem Browser gspeicheret). Nach em Erstelle wird er automatisch glöscht."});
// JOOMLA-TEXTE (BACKWARD COMPATIBILITY): Texte aus Joomla ersetzen nur vorhandene, gleichartige Einträge;
// fehlt etwas, bleibt der eingebaute Text. Ausgabe erfolgt weiterhin nur als Text (kein HTML).
{const src=(TSU.texts)||(window.TSU_BOOT&&window.TSU_BOOT.texts)||null;if(src)for(const l of ['de','ch']){const x=src[l]||{};for(const k of Object.keys(x))if(typeof x[k]==='string'&&typeof I18N[l][k]==='string')I18N[l][k]=x[k];}}

// SPRACHEN (seit 2.23.0): Deutsch, Schweizerdeutsch (eingebaut), Französisch, Italienisch, Englisch (Wörterbuch aus
// media/com_terminsuche/i18n/termin.<sprache>.json – von der Seite mitgeliefert oder beim Umschalten nachgeladen).
// BACKWARD COMPATIBILITY: Neue Schlüssel stehen additiv in allen Wörterbüchern; fehlt einer, gilt Deutsch.
Object.assign(I18N.de, {"lsTitle": "Logo-Grösse anpassen", "lsSaved": "Logo-Grösse gespeichert.", "fLocation": "Standort (optional)", "fLocationPh": "z. B. Restaurant Sonne, Bern", "fDuration": "Dauer (optional)", "durNone": "Keine Angabe", "dur15": "15 Min.", "dur30": "30 Min.", "dur1": "1 Std.", "dur2": "2 Std.", "dur3": "3 Std.", "dur4": "4 Std.", "durOther": "Andere …", "durOtherAria": "Dauer im Format hh:mm", "fDurHint": "Standort und Dauer gelten für die ganze Terminsuche. Bei Beginn 14:00 und 1 Std. erscheint «14:00–15:00».", "errDuration": "Bitte die Dauer im Format hh:mm eingeben (z. B. 01:30).", "locLabel": "Standort", "durLabel": "Dauer"});
Object.assign(I18N.de, {"charsLeft": "{n} / {max} Zeichen frei", "ariaDatePick": "Datum im Kalender auswählen", "ariaTimePick": "Uhrzeit auswählen", "errTimeFmt": "Bitte Uhrzeit im Format hh:mm eingeben.", "weekdays": "So,Mo,Di,Mi,Do,Fr,Sa", "datePh": "TT.MM.JJJJ", "timePh": "hh:mm", "datePhTime": "TT.MM.JJJJ, optional hh:mm", "ariaTime": "Optionale Uhrzeit", "ariaStart": "Optionale Beginnzeit", "ariaEnd": "Optionale Endzeit", "ariaPartLink": "Teilnehmer-Link", "langMenu": "Sprache", "defaultFileName": "Terminsuche"});
Object.assign(I18N.de, {"proAccSave": "Als Standard in meinem Konto speichern (gilt für alle neuen Terminsuchen und Umfragen)", "proAccOut": "Mit einem Konto legst du Farbe und Logo nur einmal fest: Sie werden als Standard im Konto gespeichert und für jede neue Terminsuche und Umfrage automatisch verwendet.", "proAccLogin": "Anmelden", "proAccSaveHint": "Änderungen werden sofort als Standard in deinem Konto gespeichert.", "proAccSaved": "Als Standard im Konto gespeichert.", "proAccApplied": "Dein Standard aus dem Konto ist aktiv. Änderungen daran werden im Konto gespeichert.", "proAccFail": "Speichern im Konto fehlgeschlagen.", "proAccNeedPro": "Der Standard im Konto ist Teil von Premium. Lizenzschlüssel oben eingeben."});
Object.assign(I18N.de, {"accDlgH": "Anmelden", "accUserL": "Benutzername oder E-Mail", "accPwL": "Passwort", "accDoLogin": "Anmelden", "accCancel": "Abbrechen", "accDlgNote": "Deine Eingaben bleiben erhalten. Nach der Anmeldung geht es hier weiter.", "accNoAcc": "Noch kein Konto? Konto erstellen (öffnet in neuem Tab)", "accErrLogin": "Anmeldedaten falsch.", "accErrNet": "Anmeldung nicht möglich. Bitte später erneut versuchen.", "accSavedIn": "Im Konto «{user}» gespeichert.", "accSaveFail": "Speichern im Konto fehlgeschlagen.", "accAs": "Angemeldet als {user}"});
Object.assign(I18N.ch, {"lsTitle": "Logo-Grössi aapasse", "lsSaved": "Logo-Grössi gspeicheret.", "fLocation": "Standort (optional)", "fLocationPh": "z. B. Restaurant Sonne, Bern", "fDuration": "Dauer (optional)", "durNone": "Kei Aagab", "dur15": "15 Min.", "dur30": "30 Min.", "dur1": "1 Std.", "dur2": "2 Std.", "dur3": "3 Std.", "dur4": "4 Std.", "durOther": "Anderi …", "durOtherAria": "Dauer im Format hh:mm", "fDurHint": "Standort und Dauer gälte für die ganzi Terminsuechi. Bi Afang 14:00 und 1 Std. staat «14:00–15:00».", "errDuration": "Bitte d Dauer im Format hh:mm iigäh (z. B. 01:30).", "locLabel": "Standort", "durLabel": "Dauer"});
Object.assign(I18N.ch, {"charsLeft": "{n} / {max} Zeiche frei", "ariaDatePick": "Datum im Kalender uswähle", "ariaTimePick": "Ziit uswähle", "errTimeFmt": "Bitte d Ziit im Format hh:mm iigäh.", "weekdays": "So,Mo,Di,Mi,Do,Fr,Sa", "datePh": "TT.MM.JJJJ", "timePh": "hh:mm", "datePhTime": "TT.MM.JJJJ, optional hh:mm", "ariaTime": "Optionali Ziit", "ariaStart": "Optionali Aafangsziit", "ariaEnd": "Optionali Endziit", "ariaPartLink": "Teilnehmer-Link", "langMenu": "Sprach", "defaultFileName": "Terminsuechi"});
Object.assign(I18N.ch, {"proAccSave": "Als Standard i mim Konto speichere (gilt für alli neue Terminsuechine und Umfrage)", "proAccOut": "Mit eme Konto leisch Farb und Logo nu eimal fescht: Si werded als Standard im Konto gspeicheret und bi jeder neue Terminsuechi und Umfrag automatisch bruucht.", "proAccLogin": "Aamälde", "proAccSaveHint": "Änderige werded sofort als Standard i dim Konto gspeicheret.", "proAccSaved": "Als Standard im Konto gspeicheret.", "proAccApplied": "Din Standard us em Konto isch aktiv. Änderige dra werded im Konto gspeicheret.", "proAccFail": "Speichere im Konto het nöd klappet.", "proAccNeedPro": "De Standard im Konto isch Teil vo Premium. Lizenzschlüssel obe iigäh."});
Object.assign(I18N.ch, {"accDlgH": "Aamälde", "accUserL": "Benutzername oder E-Mail", "accPwL": "Passwort", "accDoLogin": "Aamälde", "accCancel": "Abbräche", "accDlgNote": "Dini Iigabe bliibed erhalte. Nach em Aamälde gaht's da wiiter.", "accNoAcc": "No kei Konto? Konto erstelle (öffnet i neue Tab)", "accErrLogin": "Aamäldedate falsch.", "accErrNet": "Aamälde nöd möglich. Bitte später nomal probiere.", "accSavedIn": "Im Konto «{user}» gspeicheret.", "accSaveFail": "Speichere im Konto het nöd klappet.", "accAs": "Aagmäldet als {user}"});
Object.assign(I18N.de, {"proTitle": "Pro: Eigenes Logo und Farbe", "proHint": "Optional. Logo und Farbe werden verschlüsselt in der Umfrage gespeichert; Teilnehmende sehen sie auf der Umfrageseite. Der Server sieht sie nicht.", "proColor": "Akzentfarbe", "proColorReset": "Standardfarbe", "proLogo": "Logo (PNG, JPG, WebP oder SVG)", "proLogoRemove": "Logo entfernen", "proLogoErr": "Das Bild konnte nicht verwendet werden. Bitte ein kleineres oder einfacheres Bild wählen.", "proLogoOk": "Logo übernommen.", "proKey": "Lizenzschlüssel", "proKeyCheck": "Prüfen", "proKeyOk": "Lizenz aktiv – Pro-Funktionen freigeschaltet.", "proKeyBad": "Dieser Schlüssel ist unbekannt oder nicht aktiv.", "proKeyNet": "Der Schlüssel konnte gerade nicht geprüft werden.", "proLocked": "Dafür ist eine aktive Premium-Lizenz nötig.", "proKeyStored": "Der Schlüssel wird nur in diesem Browser gespeichert.", "proPremiumLink": "Premium ansehen"});
Object.assign(I18N.ch, {"proTitle": "Pro: Eigets Logo und Farb", "proHint": "Optional. Logo und Farb wärdet verschlüsslet i de Umfrag gspeicheret; d Teilnähmende gsehnd si uf de Umfragsiite. De Server gseht si nöd.", "proColor": "Akzentfarb", "proColorReset": "Standardfarb", "proLogo": "Logo (PNG, JPG, WebP oder SVG)", "proLogoRemove": "Logo entferne", "proLogoErr": "S Bild het nöd chönne bruucht wärde. Bitte es chlineres oder eifacheres Bild wähle.", "proLogoOk": "Logo übernoo.", "proKey": "Lizänzschlüssel", "proKeyCheck": "Prüefe", "proKeyOk": "Lizänz aktiv – Pro-Funktione freigschaltet.", "proKeyBad": "De Schlüssel isch nöd bekannt oder nöd aktiv.", "proKeyNet": "De Schlüssel het grad nöd chönne prüeft wärde.", "proLocked": "Defür bruucht es e aktivi Premium-Lizänz.", "proKeyStored": "De Schlüssel wird nume i dem Browser gspeicheret.", "proPremiumLink": "Premium aaluege"});
Object.assign(I18N.de, {"proTitle": "Eigenes Logo und Farbe", "proBadge": "Premium-Funktion", "proHint": "Gib deiner Terminsuche ein eigenes Gesicht: Logo und Farbe sehen alle Teilnehmenden. Beides wird verschlüsselt gespeichert, der Server sieht es nicht.", "proTrial": "Premium-Funktion: Du kannst Logo und Farbe hier frei ausprobieren und siehst rechts sofort das Ergebnis. Erstellen kannst du die Umfrage mit Logo oder Farbe aber nur mit einem aktiven Premium-Abo. Ohne Abo: Branding entfernen und normal erstellen.", "proActive": "✓ Premium-Abo aktiv – du kannst die Terminsuche mit Logo und Farbe erstellen.", "proBlocked": "Erstellen nicht möglich: Logo und Farbe sind eine Premium-Funktion und brauchen ein aktives Abo. Gib oben deinen Lizenzschlüssel ein, oder entferne das Branding, um die Umfrage normal zu erstellen.", "proBlockedToast": "Logo/Farbe brauchen ein Premium-Abo – Schlüssel eingeben oder Branding entfernen.", "proDiscard": "Branding entfernen", "proPreview": "Live-Vorschau", "proPrevTitle": "Titel deiner Terminsuche", "proPrevPill": "Terminvorschläge", "proPrevBtn": "Abstimmen"});
Object.assign(I18N.ch, {"proTitle": "Eigets Logo und Farb", "proBadge": "Premium-Funktion", "proHint": "Gib dinere Terminsuechi es eigets Gsicht: Logo und Farb gsehnd alli Teilnähmende. Beides wird verschlüsslet gspeicheret, de Server gseht es nöd.", "proTrial": "Premium-Funktion: Du chasch Logo und Farb do frei uusprobiere und gsehsch rächts sofort s Ergäbnis. Erstelle chasch d Umfrag mit Logo oder Farb aber nume mit emene aktive Premium-Abo. Ohni Abo: Branding entferne und normal erstelle.", "proActive": "✓ Premium-Abo aktiv – du chasch d Terminsuechi mit Logo und Farb erstelle.", "proBlocked": "Erstelle nöd möglich: Logo und Farb sind e Premium-Funktion und bruuched es aktivs Abo. Gib obe din Lizänzschlüssel ii, oder entfern s Branding, zum d Umfrag normal erstelle.", "proBlockedToast": "Logo/Farb bruuched es Premium-Abo – Schlüssel iigäh oder Branding entferne.", "proDiscard": "Branding entferne", "proPreview": "Live-Vorschau", "proPrevTitle": "Titel vo dinere Terminsuechi", "proPrevPill": "Terminvorschläg", "proPrevBtn": "Abstimme"});
Object.assign(I18N.de, {"e1095": "nach 3 Jahren · Premium", "e1825": "nach 5 Jahren · Premium", "e3650": "nach 10 Jahren · Premium", "proRetNote": "Premium-Funktion: Aufbewahrung über 2 Jahre ist nur mit aktivem Premium-Abo möglich. Lizenzschlüssel im Bereich «Premium-Lizenz» unten eingeben – oder eine kürzere Aufbewahrung wählen.", "proLicTitle": "Premium-Lizenz", "proLicHint": "Für Premium-Funktionen: längere Aufbewahrung (3, 5, 10 Jahre) und eigenes Logo mit Farbe.", "proTrial": "Premium-Funktionen kannst du ausprobieren, erstellen kannst du sie aber nur mit einem aktiven Premium-Abo. Hast du eines? Gib unten den Lizenzschlüssel ein. Sonst: Branding entfernen und Aufbewahrung bis 2 Jahre wählen.", "proBlocked": "Erstellen nicht möglich: Aufbewahrung über 2 Jahre sowie Logo und Farbe sind Premium-Funktionen und brauchen ein aktives Abo. Gib hier deinen Lizenzschlüssel ein, oder wähle eine kürzere Aufbewahrung bzw. entferne das Branding.", "proBlockedToast": "Premium-Funktion – Lizenzschlüssel eingeben oder Einstellung zurücknehmen."});
Object.assign(I18N.ch, {"e1095": "nach 3 Jahr · Premium", "e1825": "nach 5 Jahr · Premium", "e3650": "nach 10 Jahr · Premium", "proRetNote": "Premium-Funktion: Ufbewahrig über 2 Jahr isch nume mit aktivem Premium-Abo möglich. Lizänzschlüssel im Bereich «Premium-Lizänz» une iigäh – oder e churzeri Ufbewahrig wähle.", "proLicTitle": "Premium-Lizänz", "proLicHint": "Für Premium-Funktione: längeri Ufbewahrig (3, 5, 10 Jahr) und eigets Logo mit Farb.", "proTrial": "Premium-Funktione chasch uusprobiere, erstelle chasch si aber nume mit emene aktive Premium-Abo. Hesch eis? Gib une de Lizänzschlüssel ii. Susch: Branding entferne und Ufbewahrig bis 2 Jahr wähle.", "proBlocked": "Erstelle nöd möglich: Ufbewahrig über 2 Jahr sowie Logo und Farb sind Premium-Funktione und bruuched es aktivs Abo. Gib do din Lizänzschlüssel ii, oder wähl e churzeri Ufbewahrig bzw. entfern s Branding.", "proBlockedToast": "Premium-Funktion – Lizänzschlüssel iigäh oder Iistellig zruggnäh."});
Object.assign(I18N.de, {"exportPdf": "PDF / Drucken"});
Object.assign(I18N.ch, {"exportPdf": "PDF / Drucke"});
Object.assign(I18N.de, {"finTitle": "Termin festlegen", "finHint": "Wähle den endgültigen Termin. Alle Teilnehmenden sehen ihn oben in der Terminsuche und können ihn als Kalenderdatei (.ics) herunterladen.", "finSet": "Termin festlegen", "finClear": "Termin zurücknehmen", "finPick": "Termin wählen …", "finBanner": "Termin festgelegt:", "finIcs": "Zum Kalender hinzufügen (.ics)", "finSaved": "Termin festgelegt.", "finCleared": "Termin zurückgenommen.", "finNeedPro": "Premium-Funktion: Zum Festlegen braucht es ein aktives Premium-Abo (Lizenzschlüssel einmal im Formular «Neue Terminsuche» eingeben).", "finNeedProToast": "Dafür braucht es ein aktives Premium-Abo."});
/* Seit 2.67.0: Datum wählen und Umfrage beenden */
Object.assign(I18N.de, {"closeDlgTitle": "Datum wählen und Terminsuche beenden", "closeDlgHint": "Vorgeschlagen ist der Termin mit den meisten Zusagen. Du kannst einen anderen wählen. Danach ist die Terminsuche beendet und alle sehen den gewählten Termin. Das lässt sich nicht rückgängig machen.", "closeOptYes": "{n} Ja", "closeSuggested": "Vorschlag", "closeDlgOk": "Termin festlegen und beenden", "closeNoDate": "Ohne Termin beenden", "closeDlgCancel": "Abbrechen", "closeIcsOn": "Teilnehmende können den Termin danach als Kalenderdatei (.ics) herunterladen.", "closeIcsOff": "Die Kalenderdatei (.ics) für Teilnehmende ist eine Premium-Funktion.", "finInfoClosed": "Dieser Termin ist festgelegt, die Terminsuche ist beendet.", "finInfoOpen": "Dieser Termin ist festgelegt.", "finInfoNoDate": "Diese Terminsuche ist beendet."});
Object.assign(I18N.ch, {"finTitle": "Termin festlegge", "finHint": "Wähl de definitiv Termin. Alli Teilnähmende gsehnd ihn obe i de Terminsuechi und chönd ihn als Kalenderdatei (.ics) abelade.", "finSet": "Termin festlegge", "finClear": "Termin zrugnäh", "finPick": "Termin wähle …", "finBanner": "Termin festgleit:", "finIcs": "Zum Kalender zuefüege (.ics)", "finSaved": "Termin festgleit.", "finCleared": "Termin zruggnoh.", "finNeedPro": "Premium-Funktion: Zum Festlegge bruucht es es aktivs Premium-Abo (Lizenzschlüssel eimol im Formular «Neui Terminsuechi» ifüege).", "finNeedProToast": "Defür bruucht es es aktivs Premium-Abo."});
/* Seit 2.67.0: Datum wählen und Umfrage beenden */
Object.assign(I18N.ch, {"closeDlgTitle": "Datum wähle und Terminsuechi beände", "closeDlgHint": "Vorgschlage isch de Termin mit de meischte Zuesage. Du chasch en andere wähle. Danach isch d Terminsuechi beändet und alli gsehnd de gwählt Termin. Das cha nöd rückgängig gmacht wärde.", "closeOptYes": "{n} Ja", "closeSuggested": "Vorschlag", "closeDlgOk": "Termin festlegge und beände", "closeNoDate": "Ohni Termin beände", "closeDlgCancel": "Abbräche", "closeIcsOn": "Teilnähmendi chönd de Termin danach als Kalenderdatei (.ics) abelade.", "closeIcsOff": "D Kalenderdatei (.ics) für Teilnähmendi isch e Premium-Funktion.", "finInfoClosed": "De Termin isch feschtgleit, d Terminsuechi isch beändet.", "finInfoOpen": "De Termin isch feschtgleit.", "finInfoNoDate": "D Terminsuechi isch beändet."});
Object.assign(I18N.de, {"extTitle": "Zusatzfragen", "extHint": "Bis zu 5 eigene Fragen an Teilnehmende (z. B. Telefon, Allergien, Anzahl Personen). Leer lassen = keine Zusatzfrage.", "extPh": "Frage, z. B. Telefonnummer", "extReq": "Pflicht", "extPrivacy": "Hinweis: Die Angaben werden verschlüsselt gespeichert und nur im Admin-Bereich als Tabelle angezeigt. Technisch kann sie aber jede Person mit dem Teilnehmerlink entschlüsseln – frage keine heiklen Daten ab.", "extFillTitle": "Zusatzangaben", "extAdminTitle": "Zusatzangaben der Teilnehmenden", "extNone": "Noch keine Einträge.", "extRequired": "Bitte die Pflichtfelder bei den Zusatzangaben ausfüllen.", "proBlocked": "Erstellen nicht möglich: Du hast Premium-Funktionen gewählt (längere Aufbewahrung, Logo und Farbe oder Zusatzfragen). Du brauchst ein aktives Abo. Gib hier deinen Lizenzschlüssel ein oder nimm diese Einstellungen zurück.", "proBlockedToast": "Premium-Funktion – Lizenzschlüssel eingeben oder Einstellung zurücknehmen."});
Object.assign(I18N.ch, {"extTitle": "Zusatzfrage", "extHint": "Bis zu 5 eigeni Frage a d Teilnähmende (z. B. Telefon, Allergie, Aazahl Persone). Leer loh = kei Zusatzfrag.", "extPh": "Frag, z. B. Telefonnummere", "extReq": "Pflicht", "extPrivacy": "Hiiwiis: D Aagabe wärded verschlüsslet gspeicheret und nume im Admin-Bereich als Tabälle aazeigt. Technisch cha si aber jedi Person mit em Teilnehmerlink entschlüssle – frag kei heikli Date ab.", "extFillTitle": "Zusatzaagabe", "extAdminTitle": "Zusatzaagabe vo de Teilnähmende", "extNone": "No kei Iiträg.", "extRequired": "Bitte d Pflichtfälder bi de Zusatzaagabe uusfülle.", "proBlocked": "Erstelle nöd möglich: Du hesch Premium-Funktione gwählt (lengeri Ufbewahrig, Logo und Farb oder Zusatzfrage). Du bruuchsch es aktivs Abo. Gib da din Lizänzschlüssel ii oder nimm die Iistellige zrugg.", "proBlockedToast": "Premium-Funktion – Lizänzschlüssel iigäh oder Iistellig zrugg nä."});
Object.assign(I18N.de, {"teamOffer": "Arbeitest du im Team? Speichere die Links im gemeinsamen Team-Bereich.", "teamSave": "Im Team-Bereich speichern", "teamSaved": "Im Team-Bereich gespeichert.", "teamErr": "Team-Bereich nicht erreichbar oder Zugriff fehlt.", "teamLic": "Die Team-Lizenz ist nicht aktiv."});
Object.assign(I18N.ch, {"teamOffer": "Schaffsch im Team? Spicher d Links im gmeinsame Team-Bereich.", "teamSave": "Im Team-Bereich spichere", "teamSaved": "Im Team-Bereich gspeicheret.", "teamErr": "Team-Bereich nöd erreichbar oder Zuegriff fehlt.", "teamLic": "D Team-Lizänz isch nöd aktiv."});
Object.assign(I18N.de, {"proTeamBrand": "Team-Branding übernehmen", "proTeamBrandOk": "Team-Branding übernommen.", "tplSaveTeam": "Als Team-Vorlage speichern", "tplTeamSaved": "Team-Vorlage gespeichert.", "tplTeamPrefix": "Team: "});
Object.assign(I18N.de, {"homePremBadge": "Premium", "homePremTitle": "Mehr herausholen mit Premium", "homePremLead": "Optional und klar gekennzeichnet: Die kostenlose Version bleibt, wie sie ist. Premium ergänzt sie um diese Funktionen – Verschlüsselung und Datenschutz bleiben in jedem Fall gleich.", "homePremI1": "Eigenes Logo und eigene Farbe", "homePremI2": "Termin festlegen mit Kalenderdatei", "homePremI3": "Vorlagen und Zusatzfragen", "homePremI4": "Dateianhang und längere Aufbewahrung", "homePremI5": "Team-Bereich für gemeinsames Arbeiten", "homePremAcc": "Ein Premium-Konto ist ein Lizenzschlüssel – ohne Registrierung und ohne Passwort. Du kannst es jederzeit auf der Premium-Seite erstellen.", "homePremBtn": "Premium-Konto erstellen", "homePremCmp": "Alle Funktionen im Vergleich"});
Object.assign(I18N.de, {"tplTitle": "Vorlagen", "tplHint": "Speichere diese Einstellungen (Titel, Beschreibung, Auswahlpunkte, Zusatzfragen) als Vorlage. Konkrete Termine werden nicht gespeichert. Vorlagen bleiben nur in diesem Browser (nicht auf dem Server).", "tplLoadPh": "Vorlage laden …", "tplLoad": "Laden", "tplDel": "Löschen", "tplName": "Name der Vorlage", "tplSave": "Als Vorlage speichern", "tplSaved": "Vorlage gespeichert.", "tplLoaded": "Vorlage geladen.", "tplDeleted": "Vorlage gelöscht.", "tplNeedPro": "Premium-Funktion: Zum Speichern von Vorlagen braucht es ein aktives Premium-Abo (Lizenzschlüssel unten im Formular eingeben). Laden und Löschen geht immer.", "tplNeedProToast": "Dafür braucht es ein aktives Premium-Abo.", "tplNameReq": "Bitte einen Namen für die Vorlage eingeben.", "tplNoQ": "Nichts zum Speichern: bitte zuerst Titel, Beschreibung oder Punkte eingeben.", "tplFull": "Vorlagen-Speicher voll: bitte eine Vorlage löschen.", "tplPick": "Bitte eine Vorlage wählen.", "tplReplace": "Der aktuelle Entwurf wird ersetzt. Fortfahren?", "tplDelConfirm": "Diese Vorlage löschen?", "tplSaveTeam": "Als Team-Vorlage speichern", "tplTeamSaved": "Team-Vorlage gespeichert.", "tplTeamPrefix": "Team: "});
Object.assign(I18N.de, {"attTitle": "Dateianhang", "attHint": "Optional: eine Datei (z. B. Einladung oder Plan) bis 2 MB anhängen. Sie wird im Browser verschlüsselt; der Server sieht nur Chiffretext. Nur mit aktivem Premium-Lizenzschlüssel.", "attPrivacy": "Wer den Teilnehmerlink hat, kann die Datei herunterladen und entschlüsseln.", "attRemove": "Datei entfernen", "attTooBig": "Die Datei ist zu gross (höchstens 2 MB).", "attNeedKey": "Für Dateianhänge ist ein aktiver Premium-Lizenzschlüssel nötig (oben im Premium-Bereich eingeben und prüfen).", "attFailed": "Die Terminsuche wurde erstellt, aber der Anhang konnte nicht gespeichert werden.", "attLabel": "Anhang", "attDownload": "Herunterladen", "attDownloadErr": "Der Anhang konnte nicht geladen werden.", "attRemoveAdmin": "Anhang entfernen", "attRemoved": "Anhang entfernt.", "attChosen": "Ausgewählt:"});
Object.assign(I18N.ch, {"proTeamBrand": "Team-Branding übernäh", "proTeamBrandOk": "Team-Branding übernoh.", "tplSaveTeam": "Als Team-Vorlag spichere", "tplTeamSaved": "Team-Vorlag gspeicheret.", "tplTeamPrefix": "Team: "});
/* Seit 2.66.0: Organisation – Vorlagen, Logo und Farbe aus Organisation/Team/Ordner */
Object.assign(I18N.de, {"orgTplO": "Organisation: ", "orgTplT": "Team: ", "orgCtx": "Du erstellst für Team «{t}», Ordner «{f}»: Vorlage, Logo und Farbe kommen von diesem Ordner. Die fertige Terminsuche wird automatisch dort abgelegt.", "orgCtx0": "Du erstellst für Team «{t}»: Logo und Farbe kommen vom Team. Die fertige Terminsuche wird automatisch dort abgelegt.", "orgFiled": "Automatisch im Team «{t}» abgelegt.", "orgFiledFail": "Die Terminsuche wurde erstellt, konnte aber nicht automatisch im Team abgelegt werden. Nutze «Im Team speichern».", "orgTplSaveLbl": "Als Vorlage für Organisation oder Team speichern", "orgTplTargetO": "Alle Teams (Organisation)", "orgTplTargetT": "Nur Team «{t}»", "orgTplSaveBtn": "Als Vorlage speichern", "orgTplSaved": "Vorlage gespeichert.", "orgTplErr": "Die Vorlage konnte nicht gespeichert werden (Speicher voll oder keine Berechtigung).", "orgTplManaged": "Vorlagen der Organisation werden im Konto unter Organisation › Einstellungen verwaltet, Vorlagen eines Teams unter Organisation › Teams."});
Object.assign(I18N.ch, {"orgTplO": "Organisation: ", "orgTplT": "Team: ", "orgCtx": "Du erstellsch für Team «{t}», Ordner «{f}»: Vorlag, Logo und Farb chömed vo dem Ordner. D fertigi Terminsuechi wird automatisch det abgleit.", "orgCtx0": "Du erstellsch für Team «{t}»: Logo und Farb chömed vom Team. D fertigi Terminsuechi wird automatisch det abgleit.", "orgFiled": "Automatisch im Team «{t}» abgleit.", "orgFiledFail": "D Terminsuechi isch erstellt worde, het aber nöd automatisch im Team chöne abgleit werde. Nimm «Im Team spichere».", "orgTplSaveLbl": "Als Vorlag für Organisation oder Team spichere", "orgTplTargetO": "Alli Teams (Organisation)", "orgTplTargetT": "Nume Team «{t}»", "orgTplSaveBtn": "Als Vorlag spichere", "orgTplSaved": "Vorlag gspeicheret.", "orgTplErr": "D Vorlag het nöd chöne gspeicheret werde (Spicher voll oder kei Berechtigung).", "orgTplManaged": "Vorlage vo de Organisation wärded im Konto under Organisation › Iistellige verwaltet, Vorlage vomene Team under Organisation › Teams."});
Object.assign(I18N.de, {"proBadgeOn": "Premium aktiv"});
Object.assign(I18N.ch, {"proBadgeOn": "Premium aktiv"});
Object.assign(I18N.de, {"proLogoSize": "Logo-Grösse", "proPrevMenu": "Anmelden", "proPrevLoc": "Ort", "proPrevLocPh": "Musterort", "proPrevDescPh": "Hier erscheint deine Beschreibung.", "proPrevQPh": "Deine erste Frage"});
Object.assign(I18N.ch, {"proLogoSize": "Logo-Grössi", "proPrevMenu": "Aamälde", "proPrevLoc": "Ort", "proPrevLocPh": "Musterort", "proPrevDescPh": "Da erschiint dini Bschriibig.", "proPrevQPh": "Dini erscht Frag"});
Object.assign(I18N.ch, {"homePremBadge": "Premium", "homePremTitle": "Meh useholä mit Premium", "homePremLead": "Optional und klar gchennzeichnet: D kostelosi Version blibt, wie si isch. Premium ergänzt sie um die Funktione – Verschlüsselig und Datenschutz blibed i jedem Fall gliich.", "homePremI1": "Eigets Logo und eigeni Farb", "homePremI2": "Termin festlegge mit Kalenderdatei", "homePremI3": "Vorlage und Zuesatzfrage", "homePremI4": "Dateianhang und lengeri Ufbewahrig", "homePremI5": "Team-Bereich für gmeinsams Schaffe", "homePremAcc": "Es Premium-Konto isch en Lizänzschlüssel – ohni Registrierig und ohni Passwort. Du chasch es jederziit uf de Premium-Syte erstelle.", "homePremBtn": "Premium-Konto erstelle", "homePremCmp": "Alli Funktione im Vergliich"});
Object.assign(I18N.ch, {"tplTitle": "Vorlage", "tplHint": "Spicher die Iistellige (Titel, Bschrib, Uswahlpunkt, Zusatzfrage) als Vorlag. Konkreti Termin wärded nöd gspeicheret. Vorlage bliibed nume i dem Browser (nöd uf em Server).", "tplLoadPh": "Vorlag lade …", "tplLoad": "Lade", "tplDel": "Lösche", "tplName": "Name vo de Vorlag", "tplSave": "Als Vorlag spichere", "tplSaved": "Vorlag gspeicheret.", "tplLoaded": "Vorlag glade.", "tplDeleted": "Vorlag glöscht.", "tplNeedPro": "Premium-Funktion: Zum Vorlage spichere bruucht es es aktivs Premium-Abo (Lizenzschlüssel unde im Formular ifüege). Lade und Lösche gaht immer.", "tplNeedProToast": "Defür bruucht es es aktivs Premium-Abo.", "tplNameReq": "Bitte en Name für d Vorlag igä.", "tplNoQ": "Nüt zum Spichere: bitte zerscht Titel, Bschrib oder Punkt igä.", "tplFull": "Vorlage-Spicher voll: bitte e Vorlag lösche.", "tplPick": "Bitte e Vorlag wähle.", "tplReplace": "De aktuell Entwurf wird ersetzt. Wiiter?", "tplDelConfirm": "Die Vorlag lösche?", "tplSaveTeam": "Als Team-Vorlag spichere", "tplTeamSaved": "Team-Vorlag gspeicheret.", "tplTeamPrefix": "Team: "});
Object.assign(I18N.ch, {"attTitle": "Dateianhang", "attHint": "Optional: e Datei (z. B. Iladig oder Plan) bis 2 MB aahänge. Si wird im Browser verschlüsslet; de Server gseht nur Chiffretext. Nume mit aktivem Premium-Lizänzschlüssel.", "attPrivacy": "Wer de Teilnehmerlink het, cha d Datei abelade und entschlüssle.", "attRemove": "Datei entferne", "attTooBig": "D Datei isch z gross (höchstens 2 MB).", "attNeedKey": "Für Dateiaahäng bruucht es en aktive Premium-Lizänzschlüssel (obe im Premium-Bereich ifüege und prüefe).", "attFailed": "D Terminsuechi isch erstellt worde, aber de Aahang het nöd chönne gspeicheret wärde.", "attLabel": "Aahang", "attDownload": "Abelade", "attDownloadErr": "De Aahang het nöd chönne glade wärde.", "attRemoveAdmin": "Aahang entferne", "attRemoved": "Aahang entfernt.", "attChosen": "Uusgwählt:"});
const LANG_HTML={de:'de',ch:'de-CH',fr:'fr-CH',it:'it-CH',en:'en'};
if(TSU.dict&&LANG_HTML[TSU.lang]&&!I18N[TSU.lang])I18N[TSU.lang]=TSU.dict;
let lang = (LANG_HTML[TSU.lang]&&I18N[TSU.lang])?TSU.lang:'de';

const t = k => (I18N[lang]&&I18N[lang][k]) ?? I18N.de[k] ?? k;
const pollBase=()=>TSU.domains&&TSU.domains[lang]?TSU.domains[lang]+'/':(TSU.rootUrl?TSU.rootUrl+(lang==='de'?'':lang+'/'):TSU.pollLinkBase); /* 2.59.2: Mehrdomain – Link auf der Domain der gewählten Sprache */
const weekdays=()=>String(t('weekdays')).split(',');


const charCounterUpdates=[];
function setupCharCounter(inputId,counterId){
  const input=$(inputId),counter=$(counterId);
  if(!input||!counter)return;
  const max=Number(input.getAttribute('maxlength'))||0;
  const update=()=>{
    const used=[...input.value].length;
    const left=Math.max(0,max-used);
    counter.textContent=t('charsLeft').replace('{n}',left).replace('{max}',max);
    counter.classList.toggle('is-near',max>0&&left<=Math.max(20,Math.round(max*.1)));
  };
  input.addEventListener('input',update);
  charCounterUpdates.push(update);
  update();
}

function protectBetaMail(){
  const link=document.getElementById('betaMail');
  if(!link)return;
  const user=['k','o','n','t','a','k','t'].join('');
  const host=['t','e','r','m','i','n','s','u','c','h','e'].join('');
  const zone=['c','h'].join('');
  /* Seit 2.88.2: Der Hinweis verweist auf das Kontaktformular (echter Link), nicht mehr auf eine Mailadresse. BACKWARD COMPATIBILITY: nur ein Platzhalter-Link (href="#") nutzt noch den alten Mail-Weg. */
  if(link.getAttribute('href')!=='#')return;
  link.addEventListener('click',e=>{
    e.preventDefault();
    location.href='mailto:'+user+'@'+host+'.'+zone;
  });
}

function applyLang(){

  document.documentElement.lang=LANG_HTML[lang]||'de';
  document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=t(el.dataset.i)});
  document.querySelectorAll('[data-i-placeholder]').forEach(el=>{el.placeholder=t(el.dataset.iPlaceholder)});
  document.querySelectorAll('[data-i-aria]').forEach(el=>{el.setAttribute('aria-label',t(el.dataset.iAria))});
  document.querySelectorAll('input[data-date-picker-ready="1"]').forEach(el=>{el.placeholder=t('datePh')});
  document.querySelectorAll('.native-date-proxy,.date-picker-btn.is-btn').forEach(el=>{el.setAttribute('aria-label',t('ariaDatePick'))});
  if(window.tsuLangMark)window.tsuLangMark(lang);
  if(typeof accRenderBtn==='function'&&typeof ACC!=='undefined')accRenderBtn();

  try{mlFollowUi();mlRender();if(state.view==='viewLang')mlPickRender();}catch(e){} // seit 2.148.0: mehrsprachige Terminsuche
  if(state.poll){if(typeof TPREV!=='undefined'&&TPREV.on&&state.poll===TPREV.poll)tprevRender();else renderPoll();} // seit 2.129.0: Live-Vorschau in der neuen Sprache
  if(typeof mailMenuGreet==='function')mailMenuGreet(); // seit 2.129.0
  if($('listFormatHint'))setListFormat(state.listFormat);
  if($('optionList'))renderTextOptions();
  if($('dateList'))renderChips(); // 2.59.3: Datums-Chips (Wochentag) in der neuen Sprache
  charCounterUpdates.forEach(f=>f());
  if(window.TSU_RT)TSU_RT.relabel(); // seit 2.122.0
  docTitle();loadErrShow(state.loadErr||null); // seit 2.132.9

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
    const r=await fetch(((TSU.i18n&&TSU.i18n.base)||'/media/com_terminsuche/i18n/')+'termin.'+l+'.json?v='+encodeURIComponent((TSU.i18n&&TSU.i18n.v)||''),{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)return false;
    const d=await r.json();if(!d||typeof d!=='object')return false;
    I18N[l]=d;return true;
  }catch(e){return false;}
}
function langUrl(l){
  // Aktuelle Adresse in die Zielsprache übertragen; Parameter (?p=…) und Fragment (#Schlüssel) bleiben erhalten.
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
  if(TSU.routesL&&TSU.routesL[l])TSU.routes=TSU.routesL[l];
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
  if(dom&&dom!==location.origin&&(!$('viewHome').hidden)){location.href=domainUrl(a.dataset.lang,dom);return;} // 2.58.0
  if(window.tsuLangMark&&LANG_HTML[a.dataset.lang])window.tsuLangMark(a.dataset.lang);
  setLang(a.dataset.lang).then(()=>{if(window.tsuLangMark)window.tsuLangMark(lang);});
});



/* ===================== Krypto (AES-256-GCM, Schlüssel im URL-Fragment) ===================== */

const b64u = {

  enc:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),

  dec:s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw new Error('key');const b=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(b+'='.repeat((4-b.length%4)%4)),c=>c.charCodeAt(0))}

};

async function importKey(raw){return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}

async function encrypt(key,obj){

  const iv=crypto.getRandomValues(new Uint8Array(12));

  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj)));

  const out=new Uint8Array(12+ct.byteLength);out.set(iv);out.set(new Uint8Array(ct),12);return b64u.enc(out);

}

async function decrypt(key,blob){

  const d=b64u.dec(blob);

  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},key,d.slice(12));

  return JSON.parse(new TextDecoder().decode(pt));

}



/* ===================== App ===================== */

// INTEGRATION: API liegt in /t/ (die Seite wird unter /neuer-termin und /?p=… ausgeliefert).
// INTEGRATION (Schritt 2): Daten liegen in der Joomla-Datenbank (Komponente com_terminsuche).
// BACKWARD COMPATIBILITY: gleicher API-Vertrag wie t/api.php; alte Umfragen werden beim ersten Aufruf übernommen.
const TS_API=TSU.api;

/* Seit 2.17.0: Ansicht drehen (Termine als Zeilen, Teilnehmende als Spalten) – reine Anzeige pro Betrachter, gemerkt nur für diesen Tab (sessionStorage), keine Cookies. */
let TRANSPOSED=false;try{TRANSPOSED=sessionStorage.getItem('tsu_transpose')==='1';}catch(e){}
const state={dates:[],textOptions:[],textOptionNumbers:[],textAnswerMode:'choice',pollType:'date',listFormat:'dateText',listPrimary:[],listSecondary:[],poll:null,votes:[],key:null,id:null,admin:null,myChoices:{},filters:{name:'',option:'all',vote:'all'},editVoteId:null,editDraft:null,voteName:''};

const $=id=>document.getElementById(id);

/* Seit 2.132.9 (Zero-Knowledge wie bei den Umfragen seit 2.132.6): Seitentitel je Ansicht ohne entschlüsselten Titel – er landete sonst im Browserverlauf und in synchronisierten Tabs. */
const TSU_TITLE0=document.title;
function docTitle(){const v=state.view;document.title=v==='viewPoll'?t(state.admin?'titleAdmin':'titlePoll')+' – terminsuche':v==='viewLinks'?t('linksH')+' – terminsuche':TSU_TITLE0;}
function show(id){if(id!=='viewCreate'&&typeof tprevStop==='function')tprevStop(); /* seit 2.129.0: Live-Vorschau verlassen (Teilnehmeransicht zurück an ihren Platz) */['viewHome','viewCreate','viewLinks','viewPoll','viewLang'].forEach(v=>{const el=$(v);if(el)el.hidden=(v!==id);}); /* seit 2.148.0: viewLang = Sprachwahl */if(id!=='viewPoll')applyBranding(null);/* seit 2.19.0: Umfrageansicht nutzt die volle Bildschirmbreite */var w=document.querySelector('.wrap');if(w){w.classList.toggle('poll-view',id==='viewPoll');if(id!=='viewPoll')w.style.removeProperty('--pv-w');else if(typeof queueFit==='function')queueFit();w.classList.toggle('create-view',id==='viewCreate');}document.documentElement.classList.toggle('tsu-create',id==='viewCreate'); /* seit 2.129.1: mitlaufende Live-Vorschau per position:sticky (termin.css) */if(id==='viewCreate'&&typeof tprevStart==='function')tprevStart();if(id!=='viewHome')loadErrShow(null);state.view=id;docTitle();window.scrollTo(0,0);} /* state.view seit 2.132.9: die Live-Vorschau zeigt #viewPoll auch in der Erstellansicht, deshalb nicht über «hidden» bestimmen */

function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),3000);}

function getVoteName(){const input=$('vName');return (input?input.value:state.voteName||'').trim();}
// seit 2.74.0: Namensfeld in der Tabelle ist ein mehrzeiliges, automatisch mitwachsendes Feld (rows=1),
// damit der Name auf dem Handy vollständig sichtbar bleibt. Zeilenumbrüche werden verhindert
// (Enter = fertig, Einfügen = Leerzeichen); Wert, maxlength und Stimmenformat bleiben unverändert (BACKWARD COMPATIBILITY).
function nameAutosize(el){
  if(!el||el.tagName!=='TEXTAREA')return;
  el.style.height='auto';
  if(!el.offsetParent||el.scrollHeight<8)return;
  el.style.height=(el.scrollHeight+(el.offsetHeight-el.clientHeight))+'px';
}
function syncVoteName(){const input=$('vName');if(input){input.value=state.voteName||input.value||'';input.addEventListener('input',()=>{if(input.tagName==='TEXTAREA'&&/[\r\n]/.test(input.value))input.value=input.value.replace(/[\r\n]+/g,' ');state.voteName=input.value;nameAutosize(input);});input.addEventListener('keydown',e=>{if(input.tagName==='TEXTAREA'&&e.key==='Enter'){e.preventDefault();input.blur();}});nameAutosize(input);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>nameAutosize($('vName')));setTimeout(()=>nameAutosize($('vName')),150);}}
window.addEventListener('resize',()=>nameAutosize($('vName')));
function swissToIso(value){return parseSwissDate(value)||'';}
function isoToSwiss(value){const m=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'.'+m[2]+'.'+m[1]:'';}
/* BROWSER-KOMPATIBILITAET (seit 2.67.3): Chromium, Safari und Firefox. Firefox öffnet beim Klick auf ein unsichtbares <input type=date|time> keinen Picker
   (es fokussiert nur ein Segment) – daher dort showPicker() bzw. eine eigene Viertelstunden-Liste. Chromium/Safari behalten ihr natives Verhalten. */
const IS_FIREFOX=/firefox|fxios/i.test(navigator.userAgent||'');
/* BROWSER-KOMPATIBILITAET (seit 2.67.7): Safari/WebKit (macOS, iPadOS und ALLE Browser unter iOS, auch Chrome/Firefox dort) hat – wie Firefox – keine zuverlässige
   native Uhrzeit-Auswahl hinter einem unsichtbaren <input type=time>: Der Klick fokussiert nur ein Segment bzw. öffnet auf iOS ein Rad, das die Eingabe nicht
   übernimmt. Alle ausser Blink (Chrome, Edge, Opera, Chromium auf Desktop/Android) bekommen deshalb die eigene Viertelstunden-Liste mit echter Schaltfläche. */
const UA_=navigator.userAgent||'';
const IS_BLINK=!!(navigator.userAgentData&&navigator.userAgentData.brands&&navigator.userAgentData.brands.some(b=>/chromium/i.test(b.brand)))||(/Chrome\/|Chromium\/|Edg\//.test(UA_)&&!/CriOS|FxiOS|EdgiOS|OPiOS|iPhone|iPad|iPod/.test(UA_));
const CUSTOM_TIME=!IS_BLINK;
function openTimeList(wrap,timeInput,native){
  const old=wrap.querySelector('.tsu-timelist');if(old){old.remove();return;}
  const box=document.createElement('div');box.className='tsu-timelist';box.setAttribute('role','listbox');box.setAttribute('aria-label',timeInput.getAttribute('aria-label')||'');
  const cur=normTime(timeInput.value)||'';let hit=null;
  for(let m=0;m<1440;m+=15){const v=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    const b=document.createElement('button');b.type='button';b.className='tsu-timeopt';b.textContent=v;b.setAttribute('role','option');
    if(v===cur){b.setAttribute('aria-selected','true');hit=b;}
    b.addEventListener('click',()=>{timeInput.value=v;if(native)native.value=v;timeInput.removeAttribute('aria-invalid');timeInput.dispatchEvent(new Event('input',{bubbles:true}));timeInput.dispatchEvent(new Event('change',{bubbles:true}));close();});
    box.appendChild(b);}
  function close(){box.remove();document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',esc,true);}
  function away(e){if(!box.contains(e.target)&&!e.target.closest('.native-time-proxy,.time-picker-btn'))close();}
  function esc(e){if(e.key==='Escape')close();}
  wrap.appendChild(box);
  const target=hit||box.children[Math.min(95,(new Date().getHours()+1)%24*4)];
  if(target)box.scrollTop=target.offsetTop-box.clientHeight/2+target.offsetHeight/2;
  document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',esc,true);
}
/* BROWSER-KOMPATIBILITAET (seit 2.85.3): eigener Monatskalender für Firefox (Wochenbeginn Montag, Monats-/Wochentagsnamen über Intl in der gewählten Sprache).
   Übernimmt das Datum im Schweizer Format ins Textfeld und löst input/change aus wie das native Feld. Escape/Aussenklick schliesst. */
const CAL_NAV={de:['Vorheriger Monat','Nächster Monat'],ch:['Vorige Monet','Nächste Monet'],fr:['Mois précédent','Mois suivant'],it:['Mese precedente','Mese successivo'],en:['Previous month','Next month']};
function openCalendar(wrap,textInput){
  const old=wrap.querySelector('.tsu-cal');if(old){old.remove();return;}
  const loc=LANG_HTML[lang]||'de',nav=CAL_NAV[lang]||CAL_NAV.de,p2=n=>String(n).padStart(2,'0');
  const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const iso0=swissToIso(textInput.value),selIso=iso0||'';
  const base=iso0?new Date(+iso0.slice(0,4),+iso0.slice(5,7)-1,+iso0.slice(8,10)):today;
  let view=new Date(base.getFullYear(),base.getMonth(),1);
  const box=document.createElement('div');box.className='tsu-cal';box.setAttribute('role','dialog');box.setAttribute('aria-label',textInput.getAttribute('aria-label')||t('ariaDatePick'));
  function close(){box.remove();document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',esc,true);}
  function away(e){if(!box.contains(e.target)&&!e.target.closest('.date-picker-btn'))close();}
  function esc(e){if(e.key==='Escape'){close();const b=wrap.querySelector('.date-picker-btn');if(b)b.focus();}}
  function render(){
    box.textContent='';
    const head=document.createElement('div');head.className='tsu-cal-head';
    const mk=(txt,label,step)=>{const b=document.createElement('button');b.type='button';b.className='tsu-cal-nav';b.textContent=txt;b.setAttribute('aria-label',label);b.addEventListener('click',()=>{view=new Date(view.getFullYear(),view.getMonth()+step,1);render();});return b;};
    const title=document.createElement('div');title.className='tsu-cal-title';title.setAttribute('aria-live','polite');
    try{title.textContent=new Intl.DateTimeFormat(loc,{month:'long',year:'numeric'}).format(view);}catch(_){title.textContent=p2(view.getMonth()+1)+'.'+view.getFullYear();}
    head.append(mk('‹',nav[0],-1),title,mk('›',nav[1],1));box.appendChild(head);
    const grid=document.createElement('div');grid.className='tsu-cal-grid';
    for(let i=0;i<7;i++){const w=document.createElement('div');w.className='tsu-cal-wd';let n='';try{n=new Intl.DateTimeFormat(loc,{weekday:'short'}).format(new Date(2024,0,1+i));}catch(_){n=['Mo','Di','Mi','Do','Fr','Sa','So'][i];}w.textContent=n.replace(/\.$/,'').slice(0,2);grid.appendChild(w);}
    const first=(view.getDay()+6)%7,days=new Date(view.getFullYear(),view.getMonth()+1,0).getDate();
    for(let i=0;i<first;i++)grid.appendChild(document.createElement('span'));
    for(let d=1;d<=days;d++){
      const iso=view.getFullYear()+'-'+p2(view.getMonth()+1)+'-'+p2(d);
      const b=document.createElement('button');b.type='button';b.className='tsu-cal-day';b.textContent=d;
      if(iso===selIso)b.setAttribute('aria-selected','true');
      if(view.getFullYear()===today.getFullYear()&&view.getMonth()===today.getMonth()&&d===today.getDate())b.classList.add('is-today');
      b.addEventListener('click',()=>{textInput.value=isoToSwiss(iso);textInput.removeAttribute('aria-invalid');textInput.dispatchEvent(new Event('input',{bubbles:true}));textInput.dispatchEvent(new Event('change',{bubbles:true}));close();});
      grid.appendChild(b);}
    box.appendChild(grid);
  }
  render();wrap.appendChild(box);
  document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',esc,true);
  const f=box.querySelector('[aria-selected="true"]')||box.querySelector('.is-today')||box.querySelector('.tsu-cal-day');if(f)f.focus({preventScroll:true});
}
function attachDatePicker(textInput){
  if(!textInput)return;
  if(textInput.dataset.datePickerReady==='1')return;
  textInput.dataset.datePickerReady='1';textInput.inputMode='numeric';textInput.placeholder=t('datePh');
  const parent=textInput.parentElement,wrap=document.createElement('div');wrap.className='date-input-combo';
  parent.insertBefore(wrap,textInput);wrap.appendChild(textInput);
  const trigger=document.createElement('div');trigger.className='date-picker-trigger';
  const btn=document.createElement('span');btn.className='date-picker-btn';btn.innerHTML='<span class="tsi tsi-calendar" aria-hidden="true"></span>';btn.setAttribute('aria-hidden','true');
  const native=document.createElement('input');native.type='date';native.className='native-date-proxy';native.setAttribute('aria-label',t('ariaDatePick'));
  /* BROWSER-KOMPATIBILITAET (seit 2.85.3): Firefox öffnete über das unsichtbare Datumsfeld (showPicker) je nach Version keinen Kalender. Dort ersetzt eine echte Schaltfläche
     mit eigenem Kalender (openCalendar) das Overlay – unabhängig vom Firefox-Stand. Das ungebundene native-Feld dient nur noch als Wertspeicher. Chromium/Safari: unverändert. */
  if(IS_FIREFOX){
    const fb=document.createElement('button');fb.type='button';fb.className='date-picker-btn is-btn';fb.setAttribute('aria-label',t('ariaDatePick'));fb.setAttribute('aria-haspopup','dialog');
    fb.innerHTML='<span class="tsi tsi-calendar" aria-hidden="true"></span>';
    fb.addEventListener('click',()=>openCalendar(wrap,textInput));
    trigger.appendChild(fb);
  }else trigger.append(btn,native);
  wrap.appendChild(trigger);
  const syncNative=()=>{const iso=swissToIso(textInput.value);native.value=iso||'';};
  native.addEventListener('pointerdown',syncNative);
  native.addEventListener('focus',syncNative);
  native.addEventListener('change',()=>{if(!native.value)return;textInput.value=isoToSwiss(native.value);textInput.dispatchEvent(new Event('input',{bubbles:true}));textInput.dispatchEvent(new Event('change',{bubbles:true}));});
  textInput.addEventListener('input',()=>{textInput.removeAttribute('aria-invalid');syncNative();});
  textInput.addEventListener('blur',()=>{const iso=swissToIso(textInput.value);if(iso){textInput.value=isoToSwiss(iso);native.value=iso;textInput.removeAttribute('aria-invalid');}else{if(textInput.value.trim()!=='')textInput.setAttribute('aria-invalid','true');else textInput.removeAttribute('aria-invalid');const x=expandShortYear(textInput.value);if(x!==textInput.value)textInput.value=x;}});
  /* Seit 2.42.1: Die unsichtbaren Kalender-/Zeit-Hilfsfelder sind nicht per Tab erreichbar; Tab springt vom Datum direkt zur Uhrzeit (Mausklick auf das Symbol funktioniert weiter) */
  native.tabIndex=-1;
}

function attachTimePicker(timeInput){
  if(!timeInput||timeInput.dataset.timePickerReady==='1')return;
  timeInput.dataset.timePickerReady='1';
  const label=timeInput.getAttribute('aria-label')||t('ariaTimePick');
  const initial=timeInput.value||'';
  timeInput.type='text';
  timeInput.classList.add('time-display-input');
  timeInput.inputMode='numeric';
  timeInput.readOnly=false;
  timeInput.maxLength=5;
  // Seit 2.132.2: Platzhalter je Sprache (DE/CH/EN «hh:mm», FR/IT «HH:MM»), wird beim Sprachwechsel über data-i-placeholder nachgeführt
  {const ph=t('timePh');timeInput.placeholder=(ph&&ph!=='timePh')?ph:'HH:MM';timeInput.setAttribute('data-i-placeholder','timePh');}
  timeInput.setAttribute('aria-label',label);
  timeInput.value=initial;
  const parent=timeInput.parentElement,wrap=document.createElement('div');wrap.className='time-input-combo';
  parent.insertBefore(wrap,timeInput);wrap.appendChild(timeInput);
  const btn=document.createElement(CUSTOM_TIME?'button':'span');btn.className='time-picker-btn';
  if(CUSTOM_TIME){btn.type='button';btn.classList.add('is-btn');btn.setAttribute('aria-label',label);btn.setAttribute('aria-haspopup','listbox');}else btn.setAttribute('aria-hidden','true');
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>';
  const native=CUSTOM_TIME?null:document.createElement('input'); // Seit 2.67.7: Safari/Firefox ohne verstecktes Zeitfeld (eigene Liste)
  if(native){native.type='time';native.className='native-time-proxy';native.setAttribute('aria-label',label);
  native.tabIndex=-1; // Seit 2.42.1: nicht per Tab erreichbar (Tastatureingabe im Textfeld)
  native.value=initial;native.step='900';} // Seit 2.11.0: Auswahl in Viertelstunden (00/15/30/45); Eingabe per Tastatur bleibt minutengenau
  const normalizeManualTime=()=>{
    const raw=timeInput.value.trim();
    // Seit 2.11.0: Ohne Eingabe startet die Auswahl (Scrollen/Uhr-Button) bei einer GANZEN Stunde (nächste volle Stunde), nicht bei der aktuellen Minute.
    if(!raw){const d=new Date();if(native)native.value=String((d.getHours()+1)%24).padStart(2,'0')+':00';return true;}
    // Seit 2.12.0: Auch «1030», «930» oder «9» (Zahlentastatur ohne Doppelpunkt) werden zu HH:MM.
    // Seit 2.45.0: zentrale tolerante Auswertung (normTime): «7» → 07:00, «750» → 07:50, «7:5» → 07:05, «7.30» → 07:30.
    // Ungültige Eingaben (z. B. 2575) werden NICHT still verändert, sondern rot markiert.
    const nt=normTime(raw);
    if(nt===null){timeInput.setAttribute('aria-invalid','true');return false;}
    timeInput.removeAttribute('aria-invalid');
    timeInput.value=nt;
    if(native)native.value=nt;
    return true;
  };
  const syncNative=()=>{normalizeManualTime();};
  if(native){
  native.addEventListener('pointerdown',syncNative);
  native.addEventListener('focus',syncNative);
  native.addEventListener('change',()=>{timeInput.value=native.value||'';timeInput.dispatchEvent(new Event('input',{bubbles:true}));timeInput.dispatchEvent(new Event('change',{bubbles:true}));});
  }else{ /* BROWSER-KOMPATIBILITAET: Safari/WebKit und Firefox – eigene Liste statt nativem Zeit-Picker */
    btn.addEventListener('click',e=>{e.preventDefault();syncNative();openTimeList(wrap,timeInput,null);});
  }
  timeInput.addEventListener('input',()=>{
    timeInput.removeAttribute('aria-invalid');
    let v=timeInput.value.replace(/[^0-9:]/g,'');
    // Seit 2.12.0: Doppelpunkt automatisch setzen, wenn nur Ziffern getippt werden (z. B. 1030 → 10:30)
    if(!v.includes(':')){const hl=(v[0]>'2')?1:2;if(v.length>hl)v=v.slice(0,hl)+':'+v.slice(hl);}
    timeInput.value=v.slice(0,5);
  });
  timeInput.addEventListener('blur',()=>{normalizeManualTime();});
  wrap.append(btn);if(native)wrap.append(native);
}
function refreshTimePickers(){['fTime','eventStart','eventEnd'].forEach(id=>attachTimePicker($(id)));durInit();}
function validOptionalTime(value){return normTime(value)!==null;}
/* Seit 2.45.0 – tolerante Uhrzeit-Eingabe. Ergebnis: 'HH:MM', '' (leer) oder null (ungültig).
   Erlaubt: 7, 14, 750, 1430, 0750, 7:5, 7:50, 7.30 */
function normTime(raw){
  const s=String(raw==null?'':raw).trim();if(s==='')return '';
  const m=s.match(/^(\d{1,2})[:.](\d{1,2})$/)||s.match(/^(\d{1,2})()$/)||s.match(/^(\d{1,2})(\d{2})$/);
  if(!m)return null;
  const h=Number(m[1]),min=Number(m[2]||0);if(h>23||min>59)return null;
  return String(h).padStart(2,'0')+':'+String(min).padStart(2,'0');
}
/* Seit 2.45.0 – Dauer der Terminsuche (ganze Umfrage). BACKWARD COMPATIBILITY: fehlendes Feld «duration» = keine Dauer, Anzeige wie bisher. */
const DUR_PRESETS=[15,30,60,120,180,240];
function durFromHm(v){const n=normTime(v);if(!n)return 0;const [h,m]=n.split(':').map(Number);const x=h*60+m;return x>0?x:0;}
function durText(min){min=+min||0;if(min<=0)return '';if(min<60)return min+' min';const h=Math.floor(min/60),m=min%60;return h+' h'+(m?' '+m+' min':'');}
function fmtRange(time,dur){
  const m=String(time||'').match(/^(\d{2}):(\d{2})$/);if(!m||!(dur>0))return String(time||'');
  const tot=(+m[1])*60+(+m[2])+dur,days=Math.floor(tot/1440),r=tot%1440;
  return m[1]+':'+m[2]+'–'+String(Math.floor(r/60)).padStart(2,'0')+':'+String(r%60).padStart(2,'0')+(days>0?' (+'+days+')':'');
}
function curDur(){const p=state.poll;return p&&p.type==='date'?(p.duration|0):0;}
/* Dauer aus dem Erstellformular: 0 = keine/ungültig, null = «Andere» mit ungültiger Eingabe */
function formDur(){const sel=$('fDur');if(!sel||!sel.value)return 0;if(sel.value==='other'){const v=$('fDurOther').value.trim();if(v==='')return null;const d=durFromHm(v);return d>0?d:null;}return +sel.value||0;}
function setDurUi(min){
  const sel=$('fDur');if(!sel)return;min=+min||0;
  if(!min){sel.value='';}else if(DUR_PRESETS.includes(min)){sel.value=String(min);}else{sel.value='other';$('fDurOther').value=String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');}
  durUiSync();
}
function durUiSync(){const sel=$('fDur');if(!sel)return;$('fDurOtherWrap').hidden=sel.value!=='other';$('fDurOther').removeAttribute('aria-invalid');renderChips();}
function durInit(){
  const sel=$('fDur'),o=$('fDurOther');if(!sel||sel.dataset.ready==='1')return;sel.dataset.ready='1';
  sel.addEventListener('change',()=>{durUiSync();if(sel.value==='other')o.focus();});
  o.addEventListener('input',()=>{let v=o.value.replace(/[^0-9:.]/g,'').replace('.',':');if(!v.includes(':')){const hl=(v[0]>'2')?1:2;if(v.length>hl)v=v.slice(0,hl)+':'+v.slice(hl);}o.value=v.slice(0,5);renderChips();});
  o.addEventListener('blur',()=>{const d=durFromHm(o.value);if(d>0){o.value=String(Math.floor(d/60)).padStart(2,'0')+':'+String(d%60).padStart(2,'0');o.removeAttribute('aria-invalid');}else if(o.value.trim()!=='')o.setAttribute('aria-invalid','true');renderChips();});
}
function detachDatePicker(textInput){
  if(!textInput||textInput.dataset.datePickerReady!=='1')return;
  const wrap=textInput.parentElement;
  if(!wrap||!wrap.classList.contains('date-input-combo'))return;
  const parent=wrap.parentElement;parent.insertBefore(textInput,wrap);wrap.remove();delete textInput.dataset.datePickerReady;
}
function refreshDatePickers(){
  ['fDate','eventDate','eventEndDate'].forEach(id=>attachDatePicker($(id)));
  const primary=$('listPrimaryInput'),secondary=$('listSecondaryInput');
  if(state.listFormat==='dateText'){attachDatePicker(primary);detachDatePicker(secondary);}
  else if(state.listFormat==='textDate'){detachDatePicker(primary);attachDatePicker(secondary);}
  else{detachDatePicker(primary);detachDatePicker(secondary);}
}

/* --- Erstellen --- */
function setTextAnswerMode(mode){
  state.textAnswerMode=['choice','text'].includes(mode)?mode:'choice';
  const choiceRadio=$('textAnswerChoice'),freeRadio=$('textAnswerFree');
  if(choiceRadio)choiceRadio.checked=state.textAnswerMode==='choice';
  if(freeRadio)freeRadio.checked=state.textAnswerMode==='text';
  if($('optionList'))renderTextOptions();
  extVisibility();
}
function normalizeDecimal(value){return String(value??'').trim().replace(',', '.');}
function isValidDecimal(value){return /^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(String(value??'').trim());}
function setPollType(type){
  state.pollType=['date','text','list'].includes(type)?type:'date';
  setTimeout(extVisibility,0);
  $('dateFields').hidden=state.pollType!=='date';
  $('textFields').hidden=state.pollType!=='text';
  $('listFields').hidden=state.pollType!=='list';
  if(state.pollType==='list')setListFormat(state.listFormat);
  setTextAnswerMode(state.textAnswerMode);
}
function setListFormat(format){
  state.listFormat=['dateText','textDate','textOnly','rsvp'].includes(format)?format:'dateText';
  const hints={dateText:'listDateTextHint',textDate:'listTextDateHint',textOnly:'listTextOnlyHint',rsvp:'listRsvpHint'};
  $('listFormatHint').textContent=t(hints[state.listFormat]);
  const rsvp=state.listFormat==='rsvp';$('listPrimaryBox').hidden=rsvp;$('listSecondaryBox').hidden=rsvp||state.listFormat==='textOnly';$('rsvpFields').hidden=!rsvp;
  $('listPrimaryLabel').textContent=t(state.listFormat==='dateText'?'primaryDates':'primaryTexts');
  $('listSecondaryLabel').textContent=t(state.listFormat==='dateText'?'secondaryTexts':'secondaryDates');
  $('listPrimaryInput').type='text';
  $('listSecondaryInput').type='text';
  $('listPrimaryInput').placeholder=state.listFormat==='dateText'?t('datePhTime'):'';
  $('listSecondaryInput').placeholder=state.listFormat==='textDate'?t('datePhTime'):'';
  $('listPrimaryInput').inputMode=state.listFormat==='dateText'?'numeric':'text';
  $('listSecondaryInput').inputMode=state.listFormat==='textDate'?'numeric':'text';
  renderListItems();
  refreshDatePickers();
  extVisibility(); // seit 2.86.2: «Vielleicht»-Kästchen folgt dem Listenformat (nur «Teilnahme»)
}
function addListItem(which){
  const input=$(which==='primary'?'listPrimaryInput':'listSecondaryInput');let value=input.value.trim().replace(/\s+/g,' ');if(!value)return;
  const isDateField=(state.listFormat==='dateText'&&which==='primary')||(state.listFormat==='textDate'&&which==='secondary');
  if(isDateField){const parsed=parseSwissDateTime(value);if(!parsed)return toast(t('errSwissDate'));value=parsed;}
  const arr=which==='primary'?state.listPrimary:state.listSecondary;if(!arr.some(v=>v.toLocaleLowerCase()===value.toLocaleLowerCase()))arr.push(value);input.value='';renderListItems();
}
function renderListItems(){
  [['primary',state.listPrimary],['secondary',state.listSecondary]].forEach(([which,arr])=>{const box=$(which==='primary'?'listPrimaryItems':'listSecondaryItems');box.innerHTML='';box.style='display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';arr.forEach((v,i)=>{const c=document.createElement('span');c.className='date-chip';c.append(document.createTextNode(formatStoredDateTime(v)+' '));const x=document.createElement('button');x.type='button';x.textContent='✕';x.onclick=()=>{arr.splice(i,1);renderListItems()};c.appendChild(x);box.appendChild(c)});chipSort(box,arr,renderListItems)}); // seit 2.151.0: Reihenfolge ändern
  mlItems(); // seit 2.148.0: Übersetzungen der Listeneinträge
}

function addTextOption(){
  const input=$('fOption');const value=input.value.trim().replace(/\s+/g,' ');
  if(!value)return;
  if(!state.textOptions.some(o=>o.toLocaleLowerCase()===value.toLocaleLowerCase())){state.textOptions.push(value);state.textOptionNumbers.push(false);renderTextOptions();}
  input.value='';input.focus();
}

function renderTextOptions(){
  $('optionList').innerHTML='';
  while(state.textOptionNumbers.length<state.textOptions.length)state.textOptionNumbers.push(false);
  if(state.textOptionNumbers.length>state.textOptions.length)state.textOptionNumbers.length=state.textOptions.length;
  state.textOptions.forEach((o,i)=>{
    const c=document.createElement('span');c.className='date-chip option-chip-config';c.append(document.createTextNode(o+' '));
    if(state.textAnswerMode==='text'){
      const numberLabel=document.createElement('label');
      const numberToggle=document.createElement('input');numberToggle.type='checkbox';numberToggle.checked=!!state.textOptionNumbers[i];numberToggle.setAttribute('aria-label',t('optionNumbersOnly')+': '+o);
      numberToggle.onchange=()=>{state.textOptionNumbers[i]=numberToggle.checked;};
      numberLabel.append(numberToggle,document.createTextNode(t('optionNumbersOnly')));c.appendChild(numberLabel);
    }
    const x=document.createElement('button');x.type='button';x.textContent='✕';x.setAttribute('aria-label',o);x.onclick=()=>{state.textOptions.splice(i,1);state.textOptionNumbers.splice(i,1);renderTextOptions();};
    c.appendChild(x);$('optionList').appendChild(c);
  });
  chipSort($('optionList'),state.textOptions,renderTextOptions,[state.textOptionNumbers]); // seit 2.151.0: Reihenfolge ändern («Nur Zahlen» wandert mit)
  mlItems(); // seit 2.148.0: Übersetzungen der Antwortmöglichkeiten
}

/* ===================== Reihenfolge der Termine, Optionen und Listeneinträge ändern (seit 2.151.0) =====================
   Im Formular (Erstellen und Bearbeiten) trägt jeder Eintrag einen Griff. Drei gleichwertige Wege:
   1) Ziehen mit Maus, Stift oder Finger (Pointer Events, Griff mit touch-action:none). Die Chips rücken während des Ziehens live nach.
   2) Tastatur: Griff fokussieren, Pfeiltasten verschieben um eine Stelle, Pos1/Ende an den Anfang bzw. ans Ende.
   3) Ohne Ziehen (WCAG 2.5.7): Griff antippen = Eintrag aufnehmen, dann den Ziel-Eintrag antippen. Esc oder erneutes Antippen bricht ab.
   DATENMODELL / BACKWARD COMPATIBILITY: Es ändert sich nur die Reihenfolge der Arrays im Formular. Beim Speichern einer bestehenden Terminsuche
   bildet editMerge() die neue Anzeige-Reihenfolge auf optOrder bzw. listConfig.pOrder/sOrder ab (seit 2.131.0). Die gespeicherten Optionen und
   alle Stimmen bleiben an ihrer Position, nichts wird umgeschrieben. Neue Terminsuchen speichern die Reihenfolge direkt.
   BROWSER-KOMPATIBILITAET: keine HTML5-Drag-and-Drop-API (auf iOS/Firefox Android unzuverlässig), kein transform am Klickziel, nur DOM-Verschieben. */
const CS={pick:null,live:null};
const CS_GRIP='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></g></svg>';
function csSay(msg){
  if(!CS.live){CS.live=document.createElement('div');CS.live.className='sr-only';CS.live.setAttribute('role','status');CS.live.setAttribute('aria-live','polite');document.body.appendChild(CS.live);}
  CS.live.textContent='';setTimeout(()=>{if(CS.live)CS.live.textContent=msg;},30);
}
function csMove(arr,par,from,to){
  if(from===to||from<0||to<0||from>=arr.length||to>=arr.length)return false;
  const [x]=arr.splice(from,1);arr.splice(to,0,x);
  (par||[]).forEach(a=>{if(Array.isArray(a)&&a.length>from){const [y]=a.splice(from,1);while(a.length<to)a.push(false);a.splice(to,0,y);}});
  return true;
}
/** box: Behälter der Chips (.date-chip), arr: zugehöriges Array (Anzeige-Reihenfolge), redraw: zeichnet die Chips neu, par: parallele Arrays (z. B. «Nur Zahlen») */
function chipSort(box,arr,redraw,par){
  if(!box)return;
  const chips=[...box.children].filter(c=>c.classList&&c.classList.contains('date-chip')),n=arr.length,on=n>1&&chips.length===n;
  box.classList.toggle('chip-sort',on);
  let hint=box.nextElementSibling&&box.nextElementSibling.classList.contains('cs-hint')?box.nextElementSibling:null;
  if(!on){if(hint)hint.remove();if(CS.pick&&CS.pick.box===box.id)CS.pick=null;box.classList.remove('cs-picking');return;}
  if(!hint){hint=document.createElement('p');hint.className='hint cs-hint';box.after(hint);}
  hint.dataset.i='csHint';hint.textContent=t('csHint');
  if(!box.id)box.id='cs'+Math.random().toString(36).slice(2,8);
  const pick=CS.pick&&CS.pick.box===box.id&&CS.pick.i<n?CS.pick.i:-1;if(pick<0&&CS.pick&&CS.pick.box===box.id)CS.pick=null;
  box.classList.toggle('cs-picking',pick>=0);
  const done=(from,to,focus)=>{
    const lbl=chips[from]?chips[from].dataset.lbl:'';
    if(!csMove(arr,par,from,to))return;
    CS.pick=null;redraw();
    const nb=$(box.id),g=nb&&nb.querySelector('.date-chip[data-ci="'+to+'"] .chip-grip');if(focus&&g)try{g.focus({preventScroll:true});}catch(e){g.focus();}
    csSay(t('csMoved').replace('{t}',lbl).replace('{i}',String(to+1)).replace('{n}',String(n)));
  };
  chips.forEach((c,i)=>{
    const lbl=(c.firstChild&&c.firstChild.nodeType===3?c.firstChild.textContent:c.textContent).trim();
    c.dataset.ci=String(i);c.dataset.lbl=lbl;c.classList.toggle('is-picked',i===pick);
    const g=document.createElement('button');g.type='button';g.className='chip-grip';g.innerHTML=CS_GRIP;
    g.setAttribute('aria-label',t('csGrip').replace('{t}',lbl).replace('{i}',String(i+1)).replace('{n}',String(n)));
    g.title=t('csGripT');g.setAttribute('aria-pressed',String(i===pick));
    c.insertBefore(g,c.firstChild);
    // Tastatur
    g.addEventListener('keydown',e=>{
      const k=e.key;let to=-1;
      if(k==='ArrowLeft'||k==='ArrowUp')to=i-1;else if(k==='ArrowRight'||k==='ArrowDown')to=i+1;else if(k==='Home')to=0;else if(k==='End')to=n-1;
      else if(k==='Escape'&&CS.pick){e.preventDefault();CS.pick=null;redraw();csSay(t('csCancel'));return;}
      else return;
      e.preventDefault();if(to>=0&&to<n&&to!==i)done(i,to,true);
    });
    // Antippen = aufnehmen bzw. ablegen abbrechen (auch Enter/Leertaste)
    g.addEventListener('click',e=>{
      e.preventDefault();e.stopPropagation();
      if(g._dragged){g._dragged=false;return;}
      if(CS.pick&&CS.pick.box===box.id&&CS.pick.i===i){CS.pick=null;redraw();csSay(t('csCancel'));}
      else{CS.pick={box:box.id,i};redraw();const ng=$(box.id)&&$(box.id).querySelector('.date-chip[data-ci="'+i+'"] .chip-grip');if(ng)try{ng.focus({preventScroll:true});}catch(x){ng.focus();}csSay(t('csPicked').replace('{t}',lbl));}
    });
    // Ziel antippen (nur im Aufnahme-Modus, nicht auf den Knöpfen im Chip)
    c.addEventListener('click',e=>{
      if(!(CS.pick&&CS.pick.box===box.id)||e.target.closest('button,input,label'))return;
      e.preventDefault();done(CS.pick.i,i,true);
    });
    // Ziehen
    g.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      const sx=e.clientX,sy=e.clientY;let moved=false;
      try{g.setPointerCapture(e.pointerId);}catch(x){}
      const others=()=>[...box.children].filter(x=>x!==c&&x.classList.contains('date-chip'));
      const mv=ev=>{
        if(ev.pointerId!==e.pointerId)return;
        if(!moved){if(Math.abs(ev.clientX-sx)+Math.abs(ev.clientY-sy)<6)return;moved=true;c.classList.add('is-drag');document.body.classList.add('cs-dragging');}
        ev.preventDefault();
        let best=null,bd=Infinity;
        others().forEach(o=>{const r=o.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dy=ev.clientY<r.top?r.top-ev.clientY:ev.clientY>r.bottom?ev.clientY-r.bottom:0,d=dy*4+Math.abs(ev.clientX-cx);if(d<bd){bd=d;best={o,cx,cy};}});
        if(!best)return;
        const after=ev.clientX>best.cx;
        if(after){if(best.o.nextElementSibling!==c)box.insertBefore(c,best.o.nextElementSibling);}else if(best.o.previousElementSibling!==c)box.insertBefore(c,best.o);
      };
      const end=ev=>{
        if(ev.pointerId!==e.pointerId)return;
        window.removeEventListener('pointermove',mv,{passive:false});window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
        try{g.releasePointerCapture(ev.pointerId);}catch(x){}
        document.body.classList.remove('cs-dragging');c.classList.remove('is-drag');
        if(!moved)return;
        g._dragged=true;setTimeout(()=>{g._dragged=false;},400);
        if(ev.type==='pointercancel'){redraw();return;}
        const to=[...box.children].filter(x=>x.classList.contains('date-chip')).indexOf(c);
        if(to>=0&&to!==i)done(i,to,true);else redraw();
      };
      // Am Fenster lauschen: Das Verschieben im DOM hebt die Zeigererfassung des Griffs auf (Chromium, Firefox)
      window.addEventListener('pointermove',mv,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
    });
  });
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&CS.pick&&!e.defaultPrevented){const b=$(CS.pick.box);CS.pick=null;if(b){if(b.id==='dateList')renderChips();else if(b.id==='optionList')renderTextOptions();else renderListItems();}}});

function addDate(){

  const d=parseSwissDate($('fDate').value);if(!d)return toast(t('errSwissDate'));
  const time=normTime($('fTime').value);if(time===null){$('fTime').setAttribute('aria-invalid','true');return toast(t('errTimeFmt'));}

  const item=d+(time?' '+time:'');

  // Seit 2.151.0: Wurde die Reihenfolge von Hand geändert, kommt ein neuer Termin ans Ende (sonst wie bisher chronologisch sortiert).
  if(!state.dates.includes(item)){const sorted=state.dates.every((x,i,a)=>!i||a[i-1]<=x);state.dates.push(item);if(sorted)state.dates.sort();renderChips();}

  $('fTime').value='';

}

function renderChips(){

  const cd=formDur()||0;

  $('dateList').innerHTML='';

  state.dates.forEach((d,i)=>{

    const c=document.createElement('span');c.className='date-chip';c.textContent=fmtDate(d,cd)+' ';

    const x=document.createElement('button');x.textContent='✕';x.onclick=()=>{state.dates.splice(i,1);renderChips();};

    c.appendChild(x);$('dateList').appendChild(c);

  });

  chipSort($('dateList'),state.dates,renderChips); // seit 2.151.0: Reihenfolge ändern

}

/* Seit 2.42.1: Kurzdatum dd.mm.yy wird als 20yy gelesen (dd.mm.yyyy bleibt unverändert) */
function expandShortYear(value){return String(value||'').replace(/^(\s*\d{1,2}\.\d{1,2}\.)(\d{2})(?!\d)/,(a,b,y)=>b+'20'+y);}
/* Seit 2.45.0: Tag/Monat auch ohne führende Null (7.7.), Kurzjahr (7.7.26) und ohne Jahr (7.7. / 7.7):
   ohne Jahr = laufendes Jahr, liegt das Datum bereits in der Vergangenheit → nächstes Jahr. */
function parseSwissDate(value){
  const m=expandShortYear(String(value||'').trim()).match(/^(\d{1,2})\.(\d{1,2})(?:\.(\d{4})?)?$/);if(!m)return null;
  const day=+m[1],month=+m[2];let year=+m[3];
  if(!m[3]){const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());year=now.getFullYear();if(new Date(year,month-1,day)<today)year++;}
  const dt=new Date(year,month-1,day);
  if(dt.getFullYear()!==year||dt.getMonth()!==month-1||dt.getDate()!==day)return null;
  return year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
}
function parseSwissDateTime(value){
  const m=expandShortYear(String(value||'').trim()).match(/^(\d{1,2}\.\d{1,2}(?:\.(?:\d{4})?)?)(?:[ ,]+(\S+))?$/);if(!m)return null;
  const date=parseSwissDate(m[1]);if(!date)return null;
  if(m[2]===undefined)return date;
  const tm=normTime(m[2]);if(!tm)return null;
  return date+' '+tm;
}
function formatStoredDateTime(value){
  const original=String(value||'').trim();
  const normalized=original.replace(/^(\d{4}-\d{2}-\d{2})T(?=\d{2}:\d{2})/,'$1 ');
  const m=normalized.match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/);
  if(!m)return original;
  return m[3]+'.'+m[2]+'.'+m[1]+(m[4]?' · '+m[4]+':'+m[5]:'');
}
function fmtDate(s,dur){
  const raw=String(s||'').replace('T',' '),[d,time]=raw.split(' '),parts=d.split('-');
  if(parts.length!==3)return formatStoredDateTime(s);
  const dt=new Date(+parts[0],+parts[1]-1,+parts[2]);
  const wd=weekdays()[dt.getDay()];
  const dd=dur===undefined?curDur():(dur|0);
  let out=wd+' '+formatStoredDateTime(raw)+(time?'':'');
  if(time&&dd>0)out=out.replace(' · '+time,' · '+fmtRange(time,dd));
  return out;
}


/* ===================== Premium: Logo und Farbe (seit 2.25.0) =====================
   Das Erscheinungsbild steht im verschlüsselten Umfrage-Inhalt (Feld «branding», additiv).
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
  const de=document.documentElement,root=$('viewPoll');
  /* Seit 2.129.0: In der Live-Vorschau gilt das Erscheinungsbild nur für die Vorschau (Fläche #tPrevPage und deren Kopfzeile), nie für die ganze Seite. */
  if(p&&typeof TPREV!=='undefined'&&TPREV.on&&p===TPREV.poll){
    const pg=$('tPrevPage'),b=p.branding;
    if(root){root.classList.remove('branded');root.querySelectorAll('.poll-logo').forEach(el=>el.remove());brandVars(root,'');}
    if(pg)brandVars(pg,b&&b.color?b.color:'');if(root&&b&&b.color)root.classList.add('branded');
    tprevHeader(b);return;
  }
  if(root){root.classList.remove('branded');root.querySelectorAll('.poll-logo').forEach(el=>el.remove());brandVars(root,'');}
  de.classList.remove('tsu-branded');brandVars(de,'');brandHeader('');
  const b=p&&p.branding;if(!b)return;
  if(b.color){if(root)root.classList.add('branded');de.classList.add('tsu-branded');brandVars(de,b.color);}
  if(b.logo)brandHeader(b.logo,b.size);
}
const PRO={teamOk:false,orgOk:false,team:null,licensed:false,key:'',color:'',colorSet:false,logo:'',logoSize:0}; // orgOk (seit 2.66.0): Organisation mit aktiver Lizenz
function proGateOn(){return !!(TSU.pro&&TSU.pro.gate);}
function proUnlocked(){return !proGateOn()||PRO.licensed||PRO.teamOk||PRO.orgOk;}
function proRetUsed(){const s=$('fExpire');return !!s&&[1095,1825,3650].includes(+s.value);} // Premium: Aufbewahrung über 2 Jahre
function proUsed(){return !!(PRO.logo||(PRO.colorSet&&PRO.color));}
/* force = true: für die Vorschau im Editor (zeigt Branding auch ohne Lizenz) */
function proPayload(force){
  if(!force&&!proUnlocked())return {};
  const b=cleanBranding({color:PRO.colorSet?PRO.color:'',logo:PRO.logo,size:PRO.logoSize});
  return b?{branding:b}:{};
}
/* Erstellen mit Branding ohne aktive Lizenz: nicht erstellen, Ersteller klar informieren */
function proBlocked(){return proGateOn()&&!PRO.licensed&&((!PRO.teamOk&&!PRO.orgOk&&(proUsed()||extUsed()))||proRetUsed());} // Team-Verbindung schaltet Branding/Zusatzfragen frei, Aufbewahrung braucht den Lizenzschlüssel
function proRetBody(){return PRO.key?{licenseKey:PRO.key}:{};} // seit 2.53.0: Schlüssel immer mitsenden (Aufbewahrung >2 Jahre und höheres Antwortlimit); der Server speichert ihn nicht
function proShowBlocked(){
  const w=$('proBlocked');if(!w)return;
  w.hidden=false;{const l=$('proLic');if(l)l.open=true;} // Lizenzbereich ist eingeklappt: bei Hinweis öffnen
  w.scrollIntoView({behavior:'smooth',block:'center'});
  toast(t('proBlockedToast'));
}
function proMsg(id,key){const el=$(id);if(el)el.textContent=key?t(key):'';}
/* Seit 2.129.0: Logo und Farbe erscheinen in der Live-Vorschau des Formulars (echte Teilnehmeransicht). Die frühere Mini-Vorschau im Bereich «Eigenes Logo und Farbe» entfällt;
   alle bisherigen Aufrufe von proPreview() aktualisieren jetzt die Live-Vorschau. */
function proPreview(){if(typeof tprevQueue==='function')tprevQueue();}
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
  attGate();nameBoxRender();dupRender(); // seit 2.121.0
  const prev=$('proLogoPrev');prev.hidden=!PRO.logo;if(PRO.logo)prev.src=PRO.logo;
  $('proLogoRemove').hidden=!PRO.logo;
  {const sr=$('proSizeRow');if(sr){sr.hidden=!PRO.logo;$('proSize').value=PRO.logoSize||40;$('proSizeOut').textContent=(PRO.logoSize||40)+' px';}}
  proAccRender();proPreview();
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
  if(typeof tplRender==='function'){try{tplRender();}catch(e){}}
  if(typeof state!=='undefined'&&state.poll)renderFinal();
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

/* ===================== Vorlagen für Terminumfragen (seit 2.36.0, Premium) =====================
   Gespeichert werden Titel, Beschreibung, Art, Auswahl-/Listenpunkte (ohne konkrete Termine), Einstellungen und Zusatzfragen –
   lokal im Browser (Schlüssel «tsu_templates_t») oder im Team-Bereich (verschlüsselt, Eintrag mit d.kind='termin').
   BACKWARD COMPATIBILITY: Die Vorlagen der Freitext-Abstimmungen (Schlüssel «tsu_templates», d.questions) bleiben unberührt. */
const TPLT_KEY='tsu_templates_t',TPLT_MAX=20,TPLT_BYTES=100000;
function tpltRead(){try{const a=JSON.parse(localStorage.getItem(TPLT_KEY)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.n==='string'&&x.d&&x.d.kind==='termin'):[];}catch(e){return [];}}
function tpltWrite(a){try{const s=JSON.stringify(a);if(s.length>TPLT_BYTES)return false;localStorage.setItem(TPLT_KEY,s);return true;}catch(e){return false;}}
function tpltTeamList(){return PRO.teamOk&&PRO.team&&Array.isArray(PRO.team.tpl)?PRO.team.tpl.filter(x=>x&&x.d&&x.d.kind==='termin'):[];}
/* STANDARDVORLAGEN (seit 2.47.0): Für Premium-Nutzende werden einmalig Beispielvorlagen (tpl-defaults.js) im Browser hinterlegt, damit
   Funktionen und eigenes Branding schnell getestet werden können. Sie sind gewöhnliche, löschbare Vorlagen (localStorage «tsu_templates_t»);
   Merker «tsu_tpl_seeded_t» verhindert das erneute Anlegen nach dem Löschen. Bestehende eigene Vorlagen bleiben unberührt (dann kein Seeding).
   BACKWARD COMPATIBILITY: kein Serverzugriff, kein neues Datenformat. */
function tplSeedDefaults(){
  try{
    if(!proUnlocked()||!window.TSU_TPL||localStorage.getItem('tsu_tpl_seeded_t'))return;
    if(tpltRead().length===0){const d=window.TSU_TPL.list('termin',lang).slice(0,20);if(d.length&&!tpltWrite(d))return;}
    localStorage.setItem('tsu_tpl_seeded_t','1');
  }catch(e){}
}
function tplRender(){
  tplSeedDefaults();
  const sel=$('tplSel');if(!sel)return;const list=tpltRead(),tl=tpltTeamList(),keep=sel.value,ol=ORG_TPLS;
  sel.innerHTML='<option value="">'+esc(t('tplLoadPh'))+'</option>'+list.map((x,i)=>'<option value="l'+i+'">'+esc(x.n)+'</option>').join('')+tl.map((x,i)=>'<option value="t'+i+'">'+esc(t('tplTeamPrefix')+x.n)+'</option>').join('')+ol.map((x,i)=>'<option value="o'+i+'">'+esc(orgTplLabel(x))+'</option>').join('');
  if([...sel.options].some(o=>o.value===keep))sel.value=keep;
  if($('tplNote'))$('tplNote').hidden=proUnlocked();
  const tb=$('tplSaveTeam');if(tb)tb.hidden=!PRO.teamOk;
}
function tpltIsDateField(side){return (state.listFormat==='dateText'&&side==='primary')||(state.listFormat==='textDate'&&side==='secondary');}
function tpltDraft(){
  const d={kind:'termin',title:$('fTitle').value.trim().slice(0,120),...rtDesc($('fDesc'),1500),type:state.pollType, // seit 2.122.0: mit Formatierung
   requiredDecision:reqChosen(),allowMaybe:maybeChosen(),slotOnce:slotChosen(),slotOne:slotOneChosen(),oneChoice:oneChosen(),slotMax:slotChosen()?(slotCapForm()||1):1,hideNames:hideNamesChosen()}; // seit 2.151.0: oneChoice // seit 2.125.0: Platzvergabe, verborgene Namen; seit 2.126.0: slotMax
  if(state.pollType==='text'){d.textOptions=[...state.textOptions];d.textAnswerMode=state.textAnswerMode;d.textOptionNumbers=state.textOptions.map((_,i)=>!!state.textOptionNumbers[i]);}
  if(state.pollType==='list'){
    d.listFormat=state.listFormat;
    d.listPrimary=tpltIsDateField('primary')?[]:[...state.listPrimary];
    d.listSecondary=tpltIsDateField('secondary')?[]:[...state.listSecondary];
    d.includeNote=$('listIncludeNote').checked;
    d.eventStart=$('eventStart').value.trim();d.eventEnd=$('eventEnd').value.trim();d.eventLocation=$('eventLocation').value.trim().slice(0,160);
  }
  if(state.pollType==='date'){const ld=locDurPayload(formDur()||0);if(ld.location)d.location=ld.location;if(ld.duration)d.duration=ld.duration;}
  d.extra=[];document.querySelectorAll('#extRows [data-ext]').forEach(el=>{const label=el.value.trim().slice(0,60);if(label)d.extra.push({label,required:!!document.querySelector('[data-extreq="'+el.dataset.ext+'"]').checked});});
  d.nameLabel=$('nameLabel')?$('nameLabel').value.trim().slice(0,40):'';
  mlToDraft(d); // seit 2.148.0 (additiv): Sprachen und Übersetzungen
  return d;
}
function tpltHasContent(d){return !!(d.title||d.desc||(d.textOptions&&d.textOptions.length)||(d.listPrimary&&d.listPrimary.length)||(d.listSecondary&&d.listSecondary.length)||d.eventLocation||d.location||d.duration||d.extra.length||d.nameLabel);}
function tplSave(){
  if(!proUnlocked()){$('tplNote').hidden=false;return toast(t('tplNeedProToast'));}
  const name=$('tplName').value.trim().slice(0,60);if(!name){$('tplName').focus();return toast(t('tplNameReq'));}
  const d=tpltDraft();if(!tpltHasContent(d))return toast(t('tplNoQ'));
  const list=tpltRead().filter(x=>x.n!==name);if(list.length>=TPLT_MAX)return toast(t('tplFull'));
  list.push({n:name,d});if(!tpltWrite(list))return toast(t('tplFull'));
  $('tplName').value='';tplRender();toast(t('tplSaved'));
}
async function tplSaveTeam(){
  if(!PRO.teamOk||!window.TSU_TEAM)return;
  const name=$('tplName').value.trim().slice(0,60);if(!name){$('tplName').focus();return toast(t('tplNameReq'));}
  const d=tpltDraft();if(!tpltHasContent(d))return toast(t('tplNoQ'));
  const r=await window.TSU_TEAM.addTemplate(name,d);
  if(!r.ok||r.unchanged)return toast(t('tplFull'));
  PRO.team=r.vault;$('tplName').value='';tplRender();toast(t('tplTeamSaved'));
}
function tplLoad(arg,quiet){
  const forced=arg&&arg.n&&arg.d?arg:null; // seit 2.66.0: Vorlage des Ordners direkt anwenden (ohne Auswahl, ohne Rückfrage)
  const v=forced?'':$('tplSel').value,x=forced||(v?(v[0]==='t'?tpltTeamList()[+v.slice(1)]:v[0]==='o'?ORG_TPLS[+v.slice(1)]:tpltRead()[+v.slice(1)]):null);if(!x)return toast(t('tplPick'));
  const d=x.d,s=a=>Array.isArray(a)?a.filter(z=>typeof z==='string').map(z=>z.slice(0,300)):[];
  if(($('fTitle').value.trim()||$('fDesc').value.trim()||state.textOptions.length||state.listPrimary.length||state.listSecondary.length)&&!forced&&!confirm(t('tplReplace')))return;
  $('fTitle').value=String(d.title||'').slice(0,120);$('fDesc').value=String(d.desc||'').slice(0,1500);
  if(RT&&d.descFmt)RT.set($('fDesc'),String(d.desc||'').slice(0,1500),d.descFmt); // seit 2.122.0
  {const m=$('fAllowMaybe');if(m){m.disabled=false;delete m.dataset.prev;} // seit 2.125.0: Sperre durch die Platzvergabe aufheben, slotUi() setzt sie nach setPollType neu
   if($('fSlotOnce'))$('fSlotOnce').checked=d.slotOnce===true;if($('fSlotOne'))$('fSlotOne').checked=d.slotOne!==false; // BACKWARD COMPATIBILITY: fehlt = aus bzw. Standard
   if($('fOneChoice'))$('fOneChoice').checked=typeof d.oneChoice==='boolean'?d.oneChoice:(d.slotOnce===true&&d.slotOne!==false); // seit 2.151.0; BACKWARD COMPATIBILITY: ältere Vorlagen/Entwürfe mit Platzvergabe behalten «Pro Person nur eine Option»
   setSlotCapUi(d.slotMax); // seit 2.126.0 (BACKWARD COMPATIBILITY: ältere Vorlagen/Entwürfe ohne slotMax = 1)
   if($('fHideNames')){$('fHideNames').checked=d.hideNames===true;hideNamesUi();}}
  if($('fAllowMaybe'))$('fAllowMaybe').checked=typeof d.allowMaybe==='boolean'?d.allowMaybe:!d.requiredDecision; // BACKWARD COMPATIBILITY: ältere Vorlagen ohne Feld wie bisher
  state.textOptions=s(d.textOptions);state.textOptionNumbers=state.textOptions.map((_,i)=>!!(d.textOptionNumbers&&d.textOptionNumbers[i]));
  state.textAnswerMode=d.textAnswerMode==='text'?'text':'choice';
  state.listFormat=['dateText','textDate','textOnly','rsvp'].includes(d.listFormat)?d.listFormat:'dateText';
  state.listPrimary=s(d.listPrimary);state.listSecondary=s(d.listSecondary);
  const type=['date','text','list'].includes(d.type)?d.type:'date';
  const radio=$(type==='date'?'typeDate':type==='text'?'typeText':'typeList');if(radio)radio.checked=true;
  const lf={dateText:'lfDateText',textDate:'lfTextDate',textOnly:'lfTextOnly',rsvp:'lfRsvp'}[state.listFormat];if($(lf))$(lf).checked=true;
  $('listIncludeNote').checked=!!d.includeNote;
  $('eventStart').value=String(d.eventStart||'');$('eventEnd').value=String(d.eventEnd||'');$('eventLocation').value=String(d.eventLocation||'').slice(0,160);
  document.querySelectorAll('#extRows [data-ext]').forEach(el=>{const e=(d.extra||[])[+el.dataset.ext];el.value=e&&typeof e.label==='string'?e.label.slice(0,60):'';const c=document.querySelector('[data-extreq="'+el.dataset.ext+'"]');if(c)c.checked=!!(e&&e.required);});
  if($('nameLabel'))$('nameLabel').value=typeof d.nameLabel==='string'?d.nameLabel.slice(0,40):'';
  if($('fLocation'))$('fLocation').value=type==='date'&&typeof d.location==='string'?d.location.slice(0,160):'';setDurUi(type==='date'&&Number.isInteger(d.duration)&&d.duration>0&&d.duration<1440?d.duration:0);
  mlFromDraft(d); // seit 2.148.0: Sprachen und Übersetzungen (ältere Vorlagen/Entwürfe ohne «langs» = einsprachig)
  setPollType(type);renderTextOptions();renderListItems();
  if(!quiet)toast(t('tplLoaded')); // seit 2.99.0: beim Öffnen eines Entwurfs ohne Vorlagen-Hinweis
}
async function tplDelete(){
  const v=$('tplSel').value;if(!v)return toast(t('tplPick'));
  if(v[0]==='o')return toast(t('orgTplManaged')); // Organisations-/Teamvorlagen werden in der Team-Ablage verwaltet
  if(!confirm(t('tplDelConfirm')))return;
  if(v[0]==='t'){
    const x=tpltTeamList()[+v.slice(1)];if(!x||!window.TSU_TEAM)return;
    const r=await window.TSU_TEAM.removeTemplate(x.n);if(r.ok&&r.vault)PRO.team=r.vault;tplRender();toast(t(r.ok?'tplDeleted':'teamErr'));return;
  }
  const list=tpltRead(),i=+v.slice(1);if(!list[i])return toast(t('tplPick'));
  list.splice(i,1);tpltWrite(list);tplRender();toast(t('tplDeleted'));
}
function tplBoot(){if(!$('tplSave'))return;$('tplSave').addEventListener('click',tplSave);if($('tplSaveTeam'))$('tplSaveTeam').addEventListener('click',tplSaveTeam);$('tplLoad').addEventListener('click',tplLoad);if($('orgTplSaveBtn'))$('orgTplSaveBtn').addEventListener('click',orgTplSave);$('tplDel').addEventListener('click',tplDelete);tplRender();}
setTimeout(tplBoot,0); // erst nach vollständiger Initialisierung des Skripts (esc/t sind weiter unten definiert)

/* ===================== Dateianhang (seit 2.37.0, Premium) =====================
   Poll: optionales Feld «attachment» {name,size,type} (verschlüsselt im Umfrage-Block). Die Datei selbst liegt als im Browser
   verschlüsselter Block (AES-256-GCM, Umfrage-Schlüssel, frische IV) getrennt auf dem Server (Aktionen attach/attachment/detach).
   Server: nur mit Admin-Token und aktivem Lizenzschlüssel; gelöscht mit der Umfrage. Download immer als application/octet-stream.
   BACKWARD COMPATIBILITY: Umfragen ohne dieses Feld verhalten sich unverändert. */
/* 2.69.0: Bezeichnung des Namensfelds */
Object.assign(I18N.de,{"nameTitle": "Bezeichnung des Namensfelds", "nameHint": "Statt «Dein Name» steht im Feld für Teilnehmende Ihre Bezeichnung, z. B. «Name Kind» für Elternlisten. Leer lassen = «Dein Name».", "namePh": "z. B. Name Kind"});
Object.assign(I18N.ch,{"nameTitle": "Bezeichnig vom Namefäld", "nameHint": "Statt «Dein Name» staht im Fäld für Teilnehmendi dini Bezeichnig, z. B. «Name Kind» für Elternlischte. Leer loh = «Dein Name».", "namePh": "z. B. Name Kind"});
/* 2.70.0: eigene Antwort ändern (seit 2.152.0: 1 Stunde statt 60 Sekunden, mit Hinweisfenster) */
Object.assign(I18N.de,{"undoInfo": "Du kannst deine Antwort noch {z} ändern, solange diese Seite offen bleibt. Danach kann das nur noch der Organisator.", "undoBtn": "Antwort ändern", "undoEditing": "Du änderst jetzt deine Antwort. Passe deine Auswahl an und tippe danach auf «Änderung speichern». Noch {z}.", "undoCancel": "Abbrechen", "undoExpired": "Die Änderungszeit ist abgelaufen. Deine Antwort bleibt wie eingetragen. Wende dich für Änderungen an den Organisator.", "undoSaved": "Antwort geändert.", "undoSave": "Änderung speichern", "undoInfoAdmin": "Eingetragen. Du kannst deine Antwort noch {z} hier ändern, solange diese Seite offen bleibt.", "undoGone": "Deine Antwort lässt sich nicht mehr ändern. Die Terminsuche wurde beendet oder deine Antwort gelöscht. Wende dich an den Organisator.", "undoHour": "1 Stunde", "undoMin": "{n} Minuten", "undoSec": "{n} Sekunden", "ownH": "Deine Antwort ist eingetragen", "ownChangeH": "Möchtest du etwas ändern?", "ownChangeT": "Tippe auf «Antwort ändern», hier oder in der Tabelle bei deinem Namen.", "ownTime": "Das geht bis {t} Uhr (höchstens {d}), solange diese Seite offen bleibt. Diesen Hinweis darfst du schliessen.", "ownAfterH": "Danach hilft nur noch der Organisator", "ownAfterT": "Ist die Zeit um oder schliesst du diese Seite, kannst du selbst nichts mehr ändern. Das gilt auch beim Neuladen. Wende dich dann an den Organisator der Terminsuche. Nur er kann deine Antwort noch ändern.", "ownOk": "Alles richtig", "undoEditingX": "Du änderst jetzt deine Antwort. Passe die Zusatzangaben und deine Auswahl an und tippe danach auf «Änderung speichern». Noch {z}."});
Object.assign(I18N.ch,{"undoInfo": "Du chasch dini Antwort no {z} ändere, so lang die Siite offe bliibt. Nachher cha das nume no de Organisator.", "undoBtn": "Antwort ändere", "undoEditing": "Du änderisch jetzt dini Antwort. Pass dini Uswahl aa und tipp nachher uf «Änderig speichere». No {z}.", "undoCancel": "Abbräche", "undoExpired": "D Änderigsziit isch abgloffe. Dini Antwort bliibt wie iitreit. Mäld dich für Änderige bim Organisator.", "undoSaved": "Antwort gänderet.", "undoSave": "Änderig speichere", "undoInfoAdmin": "Iitreit. Du chasch dini Antwort no {z} da ändere, so lang die Siite offe bliibt.", "undoGone": "Dini Antwort laht sich nümme ändere. D Terminsuechi isch beändet worde oder dini Antwort isch glöscht. Mäld dich bim Organisator.", "undoHour": "1 Stund", "undoMin": "{n} Minute", "undoSec": "{n} Sekunde", "ownH": "Dini Antwort isch iitreit", "ownChangeH": "Möchtisch öppis ändere?", "ownChangeT": "Tipp uf «Antwort ändere», da oder i de Tabälle bi dim Name.", "ownTime": "Das gaht bis am {t} (höchschtens {d}), so lang die Siite offe bliibt. De Hiiwiis da dörfsch zuemache.", "ownAfterH": "Nachher hilft nume no de Organisator", "ownAfterT": "Isch d Ziit ume oder machsch die Siite zue, chasch sälber nüüt meh ändere. Das gilt au bim Neulade. Mäld dich dänn bim Organisator vo de Terminsuechi. Nume er cha dini Antwort no ändere.", "ownOk": "Alles richtig", "undoEditingX": "Du änderisch jetzt dini Antwort. Pass d Zuesatzaagabe und dini Uswahl aa und tipp nachher uf «Änderig speichere». No {z}."});
Object.assign(I18N.de,{"attNotVerified":"Dateianhang nicht möglich: Die Premium-Lizenz konnte nicht geprüft werden. Bitte den Lizenzschlüssel im Premium-Bereich eingeben und prüfen oder mit dem Organisations-Konto anmelden."});Object.assign(I18N.ch,{"attNotVerified":"Dateiaahang nöd möglich: D Premium-Lizänz het nöd chönne prüeft wärde. Bitte de Lizänzschlüssel im Premium-Bereich iigäh und prüefe oder mit em Organisations-Konto aamälde."});
/* seit 2.86.0: «Vielleicht» als eigene Option (vorher an «Verbindliche Antwort» gekoppelt) */
/* seit 2.92.0: Druckvorschau für Teilnehmende */
Object.assign(I18N.de, {"pvPageOf": "Seite {i} von {n}"});
Object.assign(I18N.de, {"pvOne": "Alles auf 1 Seite", "pvOneInfo": "Alles auf 1 Seite, verkleinert auf ca. {p} %.", "pvOneSmall": "Die Schrift wird sehr klein: Blenden Sie Namen oder Zusatzfragen aus oder drucken Sie mehrseitig.", "pvOneFail": "Zu viele Zeilen für eine lesbare Seite: Der Ausdruck bleibt mehrseitig."});
Object.assign(I18N.de, {"pvScale": "Skalierung", "pvScaleHint": "Wert zwischen 30 und 200 %."});
Object.assign(I18N.de, {"closedNote": "Sie kann nur noch angesehen werden. Antworten und Änderungen sind nicht mehr möglich."}); // seit 2.98.0
Object.assign(I18N.ch, {"pvPageOf": "Siite {i} vo {n}"});
Object.assign(I18N.ch, {"pvOne": "Alles uf 1 Siite", "pvOneInfo": "Alles uf 1 Siite, verchlinneret uf öppe {p} %.", "pvOneSmall": "D Schrift wird sehr chlii: Bländed Näme oder Zuesatzfrage us oder drucked mehrsiitig.", "pvOneFail": "Zviel Zeile für e läsbari Siite: De Uusdruck bliibt mehrsiitig."});
Object.assign(I18N.ch, {"pvScale": "Skalierig", "pvScaleHint": "Wert zwüsche 30 und 200 %."});
Object.assign(I18N.ch, {"closedNote": "Si cha nume no aagluegt wärde. Antworte und Änderige sind nüme möglich."}); // seit 2.98.0
/* seit 2.132.9: Admin-Hinweis bei beendeter Terminsuche, Seitentitel je Ansicht, fester Hinweis bei ungültigem Link, Zustand der Abstimmfelder für Screenreader (de/ch eingebaut; fr/it/en aus i18n/termin.*.json) */
Object.assign(I18N.de, {"closedNoteAdmin": "Teilnehmende können nicht mehr antworten. Als Admin kannst du Einträge noch bearbeiten oder löschen.", "titlePoll": "Terminsuche", "titleAdmin": "Terminsuche verwalten", "loadErrHint": "Prüfe, ob der Link vollständig ist (inklusive Teil nach dem #). Gelöschte oder abgelaufene Terminsuchen lassen sich nicht wiederherstellen.", "cellAria": "Deine Antwort: {v}. Zum Ändern auswählen.", "loadErrNetHint": "Prüfe deine Internetverbindung und lade die Seite neu.", "confirmClose": "Terminsuche beenden? Danach kann niemand mehr antworten. Das lässt sich nicht rückgängig machen."});
Object.assign(I18N.ch, {"closedNoteAdmin": "Teilnähmendi chönd nüme antworte. Als Admin chasch du Iiträg no bearbeite oder lösche.", "titlePoll": "Terminsuechi", "titleAdmin": "Terminsuechi verwalte", "loadErrHint": "Prüef, öb de Link vollständig isch (inklusiv Teil nach em #). Glöschti oder abgloffeni Terminsuechine chönd nöd wiederhergstellt wärde.", "cellAria": "Dini Antwort: {v}. Zum Ändere uswähle.", "loadErrNetHint": "Prüef dini Internetverbindig und lad d Siite neu.", "confirmClose": "Terminsuechi beände? Danach cha niemer meh antworte. Das cha nöd rückgängig gmacht wärde."});
Object.assign(I18N.de, {"compactBtn": "Kompakte Ansicht"});
Object.assign(I18N.ch, {"compactBtn": "Kompakti Aasicht"});
Object.assign(I18N.de, {"pvBtn": "Druckvorschau", "pvTitle": "Druckvorschau", "pvFormat": "Format", "pvLand": "Querformat", "pvPort": "Hochformat", "pvShow": "Anzeigen", "pvNames": "Namen anzeigen", "pvExtras": "Zusatzfragen anzeigen", "pvQr": "QR-Code anzeigen", "pvQrHint": "Der QR-Code enthält den Teilnehmerlink: Wer ihn scannt, kann alle Antworten lesen und mitabstimmen.", "pvQrNamesHint": "Auch ohne Namen im Ausdruck sind die Namen über den Link sichtbar.", "pvPrint": "Drucken / Als PDF speichern", "pvClose": "Schliessen", "pvNr": "Nr.", "pvCount": "{n} Teilnehmende", "pvAsOf": "Stand", "pvNoVotes": "Noch keine Antworten.", "pvBestLegend": "Meiste Zusagen", "pvClosed": "Terminsuche beendet", "pvOpen": "Terminsuche läuft noch · Zwischenstand, Antworten können sich ändern", "pvScan": "Scannen und abstimmen", "pvPages": "Der Ausdruck umfasst voraussichtlich {n} Seiten.", "pvPreviewAria": "Vorschau des Ausdrucks", "pvName": "Name"});
Object.assign(I18N.ch, {"pvBtn": "Druckvorschau", "pvTitle": "Druckvorschau", "pvFormat": "Format", "pvLand": "Querformat", "pvPort": "Hochformat", "pvShow": "Aazeige", "pvNames": "Näme aazeige", "pvExtras": "Zuesatzfrage aazeige", "pvQr": "QR-Code aazeige", "pvQrHint": "De QR-Code enthaltet de Teilnehmerlink: Wer ihn scannt, cha alli Antworte läse und mitabstimme.", "pvQrNamesHint": "Au ohni Näme im Uusdruck sind d Näme über de Link sichtbar.", "pvPrint": "Drucke / Als PDF speichere", "pvClose": "Schliesse", "pvNr": "Nr.", "pvCount": "{n} Teilnähmendi", "pvAsOf": "Stand", "pvNoVotes": "No kei Antworte.", "pvBestLegend": "Meischti Zuesage", "pvClosed": "Terminsuechi beändet", "pvOpen": "Terminsuechi lauft no · Zwüschestand, Antworte chönd sich ändere", "pvScan": "Scanne und abstimme", "pvPages": "De Uusdruck umfasst voraussichtlich {n} Siite.", "pvPreviewAria": "Vorschau vom Uusdruck", "pvName": "Name"});
Object.assign(I18N.de, {"allowMaybe": "«Vielleicht» als Antwort ermöglichen", "allowMaybeHint": "Neben Ja und Nein steht Teilnehmenden zusätzlich die orange Antwort «Vielleicht» zur Verfügung. Ohne Häkchen gibt es nur Ja und Nein.", "errRequiredDecisionM": "Bitte beantworte jede Option verbindlich mit Ja, Vielleicht oder Nein."});
Object.assign(I18N.ch, {"allowMaybe": "«Villicht» als Antwort ermögliche", "allowMaybeHint": "Näbed Ja und Nei staat de Teilnähmende zuesätzlich di orange Antwort «Villicht» zur Verfüegig. Wänn nöd aagchrüzlet, gits nur Ja und Nei.", "errRequiredDecisionM": "Bitte beantworte jedi Option verbindlich mit Ja, Villicht oder Nei."});
Object.assign(I18N.de,{"shareMsgT": "Bitte nimm an der Terminsuche «{t}» teil:", "shareMail": "E-Mail", "shareMore": "Teilen", "shareMsg": "Bitte nimm an der Terminsuche teil:", "shareSubject": "Einladung zur Terminsuche", "shareNoApp": "WhatsApp wurde nicht geöffnet. Der Link ist kopiert."}); // seit 2.87.0
Object.assign(I18N.ch,{"shareMsgT": "Bitte nimm a de Terminsuechi «{t}» teil:", "shareMail": "E-Mail", "shareMore": "Teile", "shareMsg": "Bitte nimm a de Terminsuechi teil:", "shareSubject": "Iladig zur Terminsuechi", "shareNoApp": "WhatsApp isch nöd ufgange. De Link isch kopiert."}); // seit 2.87.0
/* Formatierte Beschreibungen (seit 2.122.0) */
Object.assign(I18N.de,{"rtBar": "Textformatierung", "rtBold": "Fett", "rtItalic": "Kursiv", "rtUnderline": "Unterstrichen", "rtColor": "Textfarbe", "rtColorNone": "Schwarz (Standard)", "rtColorNoneDark": "Weiss (Standard)", "rtRed": "Rot", "rtOrange": "Orange", "rtGreen": "Grün", "rtBlue": "Blau", "rtViolet": "Violett", "rtGray": "Grau", "rtCtrl": "Strg"});
Object.assign(I18N.ch,{"rtBar": "Textformatierig", "rtBold": "Fett", "rtItalic": "Kursiv", "rtUnderline": "Understriche", "rtColor": "Textfarb", "rtColorNone": "Schwarz (Standard)", "rtColorNoneDark": "Wiiss (Standard)", "rtRed": "Rot", "rtOrange": "Orange", "rtGreen": "Grüen", "rtBlue": "Blau", "rtViolet": "Violett", "rtGray": "Grau", "rtCtrl": "Strg"});
/* Laufende Umfrage bearbeiten, gleicher Link (seit 2.131.0; de/ch eingebaut, fr/it/en aus i18n/termin.*.json) */
Object.assign(I18N.de,{"editLocked": "Gesperrt, weil bereits Antworten vorliegen.", "editLeave": "Deine Änderungen sind noch nicht gespeichert. Verwerfen und zurück zur Terminsuche?", "editSaving": "Wird gespeichert …", "noAnswerNote": "= keine Antwort (Termin bzw. Option wurde nach dieser Antwort hinzugefügt)"});
Object.assign(I18N.de,{"editPoll": "Terminsuche bearbeiten", "editH": "Terminsuche bearbeiten", "editSave": "Änderungen speichern", "editCancel": "Abbrechen", "editHintT": "Du bearbeitest «{t}».", "editHintLinks": "Teilnehmer- und Admin-Link bleiben gleich. Bisherige Antworten bleiben erhalten.", "editHintLate": "Neu hinzugefügte Termine, Optionen oder Einträge sind bei bisherigen Antworten leer. Wer schon geantwortet hat, kann sie nicht selbst nachtragen: Bearbeite die Zeile im Admin-Link, oder die Person trägt sich neu ein.", "editHintAtt": "Der Dateianhang bleibt erhalten. Wählst du unten eine neue Datei, ersetzt sie ihn.", "editMaybeUsed": "«Vielleicht» lässt sich nicht ausschalten, weil bereits jemand «Vielleicht» gewählt hat.", "editLockedNow": "Inzwischen sind Antworten eingegangen. Art der Terminsuche, Antwortart, Listenformat, «Namen nicht sichtbar» und «Maximale Eintragungen» sind jetzt gesperrt – bitte prüfe deine Änderungen und speichere erneut.", "editOptMax": "Zu viele Termine bzw. Optionen (entfernte zählen mit). Bitte lege eine neue Terminsuche an.", "editSecKeep": "Mindestens ein Eintrag muss bleiben, weil bisherige Eintragungen darauf verweisen.", "editRmConfirm": "Diese Optionen haben bereits Antworten und werden entfernt:\n{list}\n\nDie Antworten werden danach nicht mehr angezeigt, gezählt oder exportiert. Fortfahren?", "editTooLarge": "Die Terminsuche ist zu gross (zu viel Text oder ein zu grosses Logo).", "editSaved": "Änderungen gespeichert. Die Links bleiben gleich.", "editFail": "Das hat nicht geklappt. Bitte lade die Seite neu und versuche es nochmals.", "noAnswer": "Keine Antwort"});
Object.assign(I18N.ch,{"editLocked": "Gsperrt, will scho Antworte da sind.", "editLeave": "Dini Änderige sind no nöd gspeicheret. Verwerfe und zrugg zur Terminsuechi?", "editSaving": "Wird gspeicheret …", "noAnswerNote": "= kei Antwort (Termin bzw. Option isch nach dere Antwort dezuecho)"});
Object.assign(I18N.ch,{"editPoll": "Terminsuechi bearbeite", "editH": "Terminsuechi bearbeite", "editSave": "Änderige speichere", "editCancel": "Abbräche", "editHintT": "Du bearbeitisch «{t}».", "editHintLinks": "Teilnehmer- und Admin-Link bliibed glich. Bisherigi Antworte bliibed erhalte.", "editHintLate": "Neu dezuegfüegti Termin, Optione oder Iiträg sind bi bisherige Antworte leer. Wer scho gantwortet het, cha si nöd sälber nachträge: Bearbeit d Ziile im Admin-Link, oder d Person treit sich neu ii.", "editHintAtt": "De Dateiaahang bliibt erhalte. Wählsch unde e neui Datei, ersetzt si en.", "editMaybeUsed": "«Villicht» chasch nöd usschalte, will scho öpper «Villicht» gwählt het.", "editLockedNow": "Inzwüsche sind Antworte iigange. Art vo de Terminsuechi, Antwortart, Lischteformat, «Näme nöd sichtbar» und «Maximali Iiträg» sind jetzt gsperrt – bitte prüef dini Änderige und speicher nomal.", "editOptMax": "Z vill Termin bzw. Optione (entfernti zelled mit). Bitte leg e neui Terminsuechi aa.", "editSecKeep": "Mindestens en Iitrag mues bliibe, will bisherigi Iiträg druf verwiised.", "editRmConfirm": "Die Optione händ scho Antworte und werded entfernt:\n{list}\n\nD Antworte werded nachher nüme aazeigt, zellt oder exportiert. Wiitermache?", "editTooLarge": "D Terminsuechi isch z gross (z vill Text oder es z grosses Logo).", "editSaved": "Änderige gspeicheret. D Links bliibed glich.", "editFail": "Das het nöd klappt. Bitte lad d Siite neu und probier nomal.", "noAnswer": "Kei Antwort"});
/* Als neue Umfrage kopieren (seit 2.121.0) */
Object.assign(I18N.de,{"dupPoll": "Als neue Terminsuche kopieren", "dupNeedPro": "Kopieren ist eine Premium-Funktion (Pro, Team oder Organisation).", "dupHint": "Kopie von «{t}»: Du kannst alles anpassen. Stimmen werden nicht übernommen. «{b}» ergibt eine neue Terminsuche mit neuen Links.", "dupPast": "{n} Termin(e) liegen in der Vergangenheit – bitte anpassen.", "dupAtt": "Der Dateianhang wird nicht kopiert. Lade ihn bei Bedarf neu hoch.", "dupFail": "Die Kopie konnte nicht geöffnet werden. Bitte versuche es nochmals."});
Object.assign(I18N.ch,{"dupPoll": "Als neui Terminsuechi kopiere", "dupNeedPro": "Kopiere isch e Premium-Funktion (Pro, Team oder Organisation).", "dupHint": "Kopie vo «{t}»: Du chasch alles aapasse. Stimme werded nöd übernoh. «{b}» git e neui Terminsuechi mit neue Links.", "dupPast": "{n} Termin(e) ligged i de Vergangeheit – bitte aapasse.", "dupAtt": "De Dateiaahang wird nöd kopiert. Lad en bi Bedarf neu ufe.", "dupFail": "D Kopie het nöd chöne göffnet werde. Bitte probier nomal."});
/* Platzvergabe und verborgene Namen (seit 2.125.0) */
Object.assign(I18N.de,{"slotOnce": "Option darf nur 1x gewählt werden", "slotOnceHint": "Sobald sich jemand für eine Option eingetragen hat, ist sie für alle anderen gesperrt – z. B. um Zeitfenster an verschiedene Personen zu vergeben.", "slotOne": "Pro Person nur eine Option", "slotOneHint": "Jede Person kann sich für genau eine freie Option eintragen.", "maybeOffSlot": "«Vielleicht» ist nicht verfügbar, solange «Option darf nur 1x gewählt werden» aktiv ist.", "hideNames": "Namen sind für Teilnehmende nicht sichtbar", "hideNamesHint": "Nur du siehst mit dem Admin-Link, wer wie geantwortet hat. Teilnehmende sehen die Antworten ohne Namen. Namen und Zusatzangaben werden so verschlüsselt, dass sie nur mit dem Admin-Link lesbar sind.", "extPrivacySealed": "Hinweis: Die Angaben werden verschlüsselt gespeichert und sind nur mit dem Admin-Link lesbar, weil die Namen für Teilnehmende nicht sichtbar sind.", "slotTaken": "Vergeben", "slotNoteH": "Jede Option nur einmal wählbar", "slotNoteT": "Noch frei: {n} von {m}. Vergebene Optionen sind mit einem Schloss markiert.", "slotNoteOne": "Pro Person ist eine Option möglich.", "slotNoneFree": "Alle Optionen sind vergeben.", "slotNeedOne": "Bitte wähle eine freie Option mit Ja.", "slotOnlyOne": "Pro Person ist nur eine Option möglich.", "slotTakenErr": "Diese Option hat inzwischen jemand anderes gewählt. Bitte wähle eine andere freie Option.", "namesNoteH": "Namen nicht sichtbar", "namesNoteT": "Die Namen der Teilnehmenden sieht nur die Person, die die Terminsuche erstellt hat.", "namesNoteTA": "Teilnehmende sehen die Antworten ohne Namen. Die Namen sind nur mit deinem Admin-Link lesbar.", "anonName": "Person {n}"});
Object.assign(I18N.ch,{"slotOnce": "Option darf nur 1x gwählt wärde", "slotOnceHint": "Sobald sich öpper für e Option iitreit het, isch si für alli andere gsperrt – z. B. zum Ziitfänster a verschiedeni Persone vergäh.", "slotOne": "Pro Person nur ei Option", "slotOneHint": "Jedi Person cha sich für genau ei freii Option iiträge.", "maybeOffSlot": "«Villicht» isch nöd verfüegbar, solang «Option darf nur 1x gwählt wärde» aktiv isch.", "hideNames": "Näme sind für Teilnehmende nöd sichtbar", "hideNamesHint": "Nur du gsehsch mit em Admin-Link, wer wie gantwortet het. Teilnehmende gsehnd d Antworte ohni Näme. Näme und Zuesatzaagabe wärded so verschlüsslet, dass si nur mit em Admin-Link läsbar sind.", "extPrivacySealed": "Hiwiis: D Aagabe wärded verschlüsslet gspeicheret und sind nur mit em Admin-Link läsbar, will d Näme für Teilnehmende nöd sichtbar sind.", "slotTaken": "Vergäh", "slotNoteH": "Jedi Option nur eimal wählbar", "slotNoteT": "No frei: {n} vo {m}. Vergäbni Optione sind mit eme Schloss markiert.", "slotNoteOne": "Pro Person isch ei Option möglich.", "slotNoneFree": "Alli Optione sind vergäh.", "slotNeedOne": "Bitte wähl e freii Option mit Ja.", "slotOnlyOne": "Pro Person isch nur ei Option möglich.", "slotTakenErr": "Die Option het undertesse öpper anders gwählt. Bitte wähl en anderi freii Option.", "namesNoteH": "Näme nöd sichtbar", "namesNoteT": "D Näme vo de Teilnehmende gseht nur die Person, wo d Terminsuechi erstellt het.", "namesNoteTA": "Teilnehmende gsehnd d Antworte ohni Näme. D Näme sind nur mit dim Admin-Link läsbar.", "anonName": "Person {n}"});
// seit 2.126.0: «Maximale Eintragungen pro Termin/Option» (de/ch eingebaut; fr/it/en aus i18n/termin.*.json)
Object.assign(I18N.de,{"slotCapD": "Maximale Eintragungen pro Termin", "slotCapO": "Maximale Eintragungen pro Option", "slotCapHintD": "Ist die gewählte Anzahl erreicht, ist der Termin für alle anderen gesperrt – z. B. um Zeitfenster oder Plätze zu vergeben.", "slotCapHintO": "Ist die gewählte Anzahl erreicht, ist die Option für alle anderen gesperrt – z. B. um Plätze oder Aufgaben zu vergeben.", "slotCapSel": "Anzahl", "slotCapOther": "Andere Anzahl …", "slotCapNum": "Anzahl (1–999)", "slotCapNumHint": "Ganze Zahl von 1 bis 999.", "slotCapErr": "Bitte eine ganze Zahl von 1 bis 999 eingeben.", "maybeOffCap": "«Vielleicht» ist nicht verfügbar, solange die maximale Anzahl Eintragungen aktiv ist.", "slotNoteHD": "Höchstens {k} Eintragungen pro Termin", "slotNoteHO": "Höchstens {k} Eintragungen pro Option", "slotNoteTN": "Noch {n} von {m} Plätzen frei. Ausgebuchte Optionen sind mit einem Schloss markiert.", "slotFull": "Ausgebucht", "slotTallyT": "{n} von {k} Plätzen belegt"});
Object.assign(I18N.ch,{"slotCapD": "Maximali Iiträg pro Termin", "slotCapO": "Maximali Iiträg pro Option", "slotCapHintD": "Isch die gwählti Aazahl erreicht, isch de Termin für alli andere gsperrt – z. B. zum Ziitfänster oder Plätz vergäh.", "slotCapHintO": "Isch die gwählti Aazahl erreicht, isch d Option für alli andere gsperrt – z. B. zum Plätz oder Ufgabe vergäh.", "slotCapSel": "Aazahl", "slotCapOther": "Anderi Aazahl …", "slotCapNum": "Aazahl (1–999)", "slotCapNumHint": "Ganzi Zahl vo 1 bis 999.", "slotCapErr": "Bitte e ganzi Zahl vo 1 bis 999 iigäh.", "maybeOffCap": "«Villicht» isch nöd verfüegbar, solang die maximal Aazahl Iiträg aktiv isch.", "slotNoteHD": "Höchschtens {k} Iiträg pro Termin", "slotNoteHO": "Höchschtens {k} Iiträg pro Option", "slotNoteTN": "No {n} vo {m} Plätz frei. Usbuechti Optione sind mit eme Schloss markiert.", "slotFull": "Usbuecht", "slotTallyT": "{n} vo {k} Plätz beleit"});
// seit 2.151.0: «Pro Person nur eine Option», Reihenfolge per Ziehen, Sortieren/Filtern im Ausdruck, Aufräumen gelöschter Einträge (de/ch eingebaut; fr/it/en aus i18n/termin.*.json)
Object.assign(I18N.de,{"oneChoice": "Pro Person nur eine Option", "oneChoiceHint": "Jede Person kann nur bei einem Termin oder einer Option «Ja» wählen. Eine neue Wahl ersetzt die bisherige.", "oneNoteH": "Nur eine Option wählbar", "oneNoteT": "Pro Person ist eine Option möglich. Wählst du eine andere, ersetzt sie die bisherige.", "csHint": "Reihenfolge ändern: Griff ziehen. Oder Griff antippen und danach das Ziel antippen. Mit der Tastatur gehen die Pfeiltasten.", "csGrip": "{t} verschieben, Position {i} von {n}", "csGripT": "Ziehen zum Verschieben", "csMoved": "{t} ist jetzt an Position {i} von {n}.", "csPicked": "{t} aufgenommen. Tippe auf das Ziel oder nutze die Pfeiltasten.", "csCancel": "Verschieben abgebrochen.", "pvFlt": "Sortieren und filtern", "pvSortP": "Teilnehmende sortieren", "pvSortIn": "Reihenfolge der Eingänge", "pvSortAz": "Name A bis Z", "pvSortZa": "Name Z bis A", "pvColSort": "Spalten sortieren", "pvColIn": "Wie erfasst", "pvColYes": "Meiste Zusagen zuerst", "pvCols": "Spalten im Ausdruck", "pvFReset": "Sortierung und Filter zurücksetzen", "pvCountF": "{n} von {m} Teilnehmenden", "goneRemoved": "Diese Terminsuche wurde gelöscht oder ist abgelaufen. Sie steht nicht mehr in deiner Liste."});
Object.assign(I18N.ch,{"oneChoice": "Pro Person nur ei Option", "oneChoiceHint": "Jedi Person cha nur bi eim Termin oder einere Option «Ja» wähle. E neui Wahl ersetzt di bisherig.", "oneNoteH": "Nur ei Option wählbar", "oneNoteT": "Pro Person isch ei Option möglich. Wählsch en anderi, ersetzt si di bisherig.", "csHint": "Reihefolg ändere: Griff zieh. Oder Griff aatippe und dänn s Ziel aatippe. Mit de Tastatur gönd d Pfiiltaschte.", "csGrip": "{t} verschiebe, Position {i} vo {n}", "csGripT": "Zieh zum Verschiebe", "csMoved": "{t} isch jetzt a Position {i} vo {n}.", "csPicked": "{t} ufgnoh. Tipp uf s Ziel oder bruuch d Pfiiltaschte.", "csCancel": "Verschiebe abbroche.", "pvFlt": "Sortiere und filtere", "pvSortP": "Teilnähmendi sortiere", "pvSortIn": "Reihefolg vo de Iigäng", "pvSortAz": "Name A bis Z", "pvSortZa": "Name Z bis A", "pvColSort": "Spalte sortiere", "pvColIn": "Wie erfasst", "pvColYes": "Meischti Zuesage zersch", "pvCols": "Spalte im Uusdruck", "pvFReset": "Sortierig und Filter zruggsetze", "pvCountF": "{n} vo {m} Teilnähmende", "goneRemoved": "Die Terminsuechi isch glöscht oder abgloffe. Si staht nüme i dinere Lischte."});
/* ===================== Als neue Umfrage kopieren (seit 2.121.0, Premium: Pro, Team oder Organisation) =====================
   Adminansicht: «Als neue Umfrage kopieren» öffnet «Neue Abstimmung» mit denselben Inhalten (wie eine Vorlage, aber vollständig): Titel, Beschreibung,
   Art, Termine bzw. Optionen (inkl. «Nur Zahlen»), Liste mit Format/Einträgen/Anlass, Ort, Dauer, «Vielleicht», Zusatzfragen, Namensfeld, Logo/Farbe.
   Alles bleibt bearbeitbar; erst «Umfrage erstellen» legt eine NEUE Umfrage an (neuer Schlüssel, neue Links). Nicht übernommen: Stimmen, Admin-Link/
   Schlüssel, Status, festgelegter Termin, Löschfrist (Standard) und der Dateianhang (verschlüsselte Datei auf dem Server – neu hochladen).
   Vergangene Termine werden übernommen und im Editor gemeldet (Entscheid des Inhabers 23.11.2026).
   Übergabe an die Seite «Neue Abstimmung»: einmalig über sessionStorage «tsu_dup_t» (nur dieser Tab, höchstens 10 Minuten, beim Lesen sofort gelöscht;
   enthält die Inhalte, nie Schlüssel, Token oder Links). Die Seite wird neu geladen, damit die Zurück-Taste sauber zur Adminansicht führt.
   BACKWARD COMPATIBILITY: kein neues Datenformat, keine API-Änderung; ältere Umfragen werden über normalizePollData() normalisiert übernommen.
   Die Premium-Prüfung ist (wie bei Vorlagen) eine Komfortprüfung im Browser. */
/* ===================== Formatierte Beschreibung (seit 2.122.0, richtext.js) =====================
   Beschreibung beim Erstellen und bei «Beschreibung bearbeiten». BACKWARD COMPATIBILITY: «desc» bleibt Klartext, «descFmt» ist additiv (mit Prüfsumme des
   Texts); fehlt es oder passt es nicht, erscheint der Text unformatiert. Ohne richtext.js bleiben die gewöhnlichen Textfelder in Betrieb. */
const RT=window.TSU_RT||null;
const rtPack=(txt,fmt,max)=>RT?RT.pack(txt,fmt,max):{text:String(txt||'').trim().slice(0,max||1e9),fmt:null};
function rtDesc(ta,max){const dp=rtPack(ta.value,RT?RT.get(ta):null,max);return dp.fmt?{desc:dp.text,descFmt:dp.fmt}:{desc:dp.text};}
if(RT){RT.enhance($('fDesc'),{t});if($('descEditText'))RT.enhance($('descEditText'),{t});}
const DUP_KEY='tsu_dup_t',DUP_MAX_AGE=10*60*1000;
function dupRender(){
  const b=$('dupBtn');if(!b)return;
  b.hidden=!state.admin||!state.poll||!!(window.TSU_DEMO&&TSU_DEMO.active()); // nicht im Beispiel der Einführung
  const bd=b.querySelector('.pro-badge');if(bd)bd.hidden=proUnlocked();
  const n=$('dupNote');if(n&&proUnlocked())n.hidden=true;
}
function dupDraft(p){
  const strs=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];
  const d={kind:'termin',title:p.title,desc:p.desc||'',descFmt:p.descFmt||null,type:p.type, // seit 2.122.0: mit Formatierung
   requiredDecision:!!p.requiredDecision,allowMaybe:!!p.allowMaybe,slotOnce:!!p.slotOnce,slotOne:p.slotOne!==false,oneChoice:!!p._one,slotMax:p.slotMax||1,hideNames:!!p.hideNames, // seit 2.125.0 (neues Schlüsselpaar beim Erstellen); seit 2.126.0 slotMax
    dates:p.type==='date'?strs(p.options):[],textOptions:p.type==='text'?strs(p.options):[],textAnswerMode:p.textAnswerMode==='text'?'text':'choice',
    textOptionNumbers:p.type==='text'?(p.textOptionNumbers||[]).map(x=>!!x):[],location:p.location||'',duration:p.duration||0,
    extra:extraFieldsOf(p).map(x=>({label:x.label,required:!!x.required})),nameLabel:p.nameLabel||'',brand:p.branding||null,att:!!p.attachment};
  if(p.type==='list'&&p.listConfig){
    const c=p.listConfig,e=c.event||{};
    Object.assign(d,{listFormat:c.format,listPrimary:strs(c.primary),listSecondary:strs(c.secondary),includeNote:!!c.includeNote,
      eventStart:e.start||'',eventEnd:e.end||'',eventLocation:e.location||'',eventDate:isoToSwiss(e.date),eventEndDate:e.endDate&&e.endDate!==e.date?isoToSwiss(e.endDate):''});
  }
  mlDraftOf(p,d); // seit 2.148.0: Sprachen und Übersetzungen in Anzeige-Reihenfolge
  return d;
}
function dupPoll(){
  if(!state.poll||!state.admin)return;
  if(!proUnlocked()){const n=$('dupNote');if(n)n.hidden=false;return toast(t('dupNeedPro'));}
  try{sessionStorage.setItem(DUP_KEY,JSON.stringify({ts:Date.now(),d:dupDraft(state.poll)}));}catch(e){return toast(t('dupFail'));}
  const u=TSU.routes&&TSU.routes.termin?TSU.routes.termin:location.pathname;
  location.href=u+(u.includes('?')?'&':'?')+'mode=create';
}
/* Auf «Neue Abstimmung»: Kopie einsetzen (gleiche, defensive Übernahme wie Entwürfe/Vorlagen) */
function dupResume(){
  let x=null;try{x=JSON.parse(sessionStorage.getItem(DUP_KEY)||'null');sessionStorage.removeItem(DUP_KEY);}catch(e){}
  if(!x||!x.d||typeof x.d!=='object'||!(Date.now()-Number(x.ts)<DUP_MAX_AGE))return false;
  const d=x.d;
  try{
    drRestore({d}); // Maske füllen (Titel, Art, Optionen, Liste, Ort, Dauer, Zusatzfragen …), Termine, Anlass-Datum; zeigt «Neue Abstimmung»
    const b=cleanBranding(d.brand);
    if(b){PRO.color=b.color||'';PRO.colorSet=!!b.color;PRO.logo=b.logo||'';PRO.logoSize=b.size||0;PRO.fromAcc=false;if($('proColor')&&b.color)$('proColor').value=b.color;proRender();}
    const now=new Date(),pad=n=>String(n).padStart(2,'0'),today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
    const past=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}/.test(v)&&v.slice(0,10)<today;
    let n=state.dates.filter(past).length;
    if(state.pollType==='list'){
      if(state.listFormat==='dateText')n+=state.listPrimary.filter(past).length;
      if(state.listFormat==='textDate')n+=state.listSecondary.filter(past).length;
      if(state.listFormat==='rsvp'&&past(parseSwissDate($('eventDate').value)||''))n++;
    }
    const h=$('dupHint');
    if(h){
      h.textContent=t('dupHint').split('{t}').join(String(d.title||'')).split('{b}').join(t('fSubmit'));
      const line=k=>{h.appendChild(document.createElement('br'));h.appendChild(document.createTextNode(k));};
      if(n)line(t('dupPast').split('{n}').join(String(n)));
      if(d.att)line(t('dupAtt'));
      h.hidden=false;
    }
    return true;
  }catch(e){toast(t('dupFail'));return false;}
}
/* ===================== Laufende Umfrage bearbeiten – gleicher Link (seit 2.131.0) =====================
   Admin-Link: «Umfrage bearbeiten» öffnet die Maske «Neue Abstimmung» mit allen Inhalten der Umfrage. «Änderungen speichern» verschlüsselt den Umfrage-Block
   mit dem BISHERIGEN Schlüssel neu und ersetzt ihn per update_poll (Admin-Token). Teilnehmer- und Admin-Link bleiben gleich; Stimmen bleiben unberührt.
   Entscheide des Inhabers (25.11.2026): für alle mit Admin-Link (Premium-Teile bleiben Premium); Entfernen von Optionen mit Antworten nach Rückfrage
   (Antworten bleiben verschlüsselt gespeichert, werden aber nicht mehr angezeigt); sobald Antworten vorliegen, ist das Datenformat gesperrt
   (Art, Antwortart, Listenformat, Namen verbergen, Platzvergabe); «Vielleicht» lässt sich dann nur ausschalten, wenn niemand «Vielleicht» gewählt hat.
   Wer schon abgestimmt hat, kann neue Termine nicht selbst nachtragen (Ändern nur 60 s) – Hinweis im Editor.
   DATENMODELL (BACKWARD COMPATIBILITY): Optionen/Listeneinträge werden nur hinten angehängt (append-only), nie verschoben oder physisch entfernt;
   Anzeige-Reihenfolge in optOrder bzw. listConfig.pOrder/sOrder, Basis für «keine Antwort» in optBase (siehe normalizePollData). Unbekannte Felder des
   Rohblocks (z. B. final, attachment, nameKey, schemaVersion) bleiben unverändert erhalten. Ein Formatwechsel (nur ohne Antworten) schreibt die Optionen neu.
   SICHERHEIT: kein neuer Endpunkt, kein neues Geheimnis; Schlüssel und Token bleiben im Speicher dieses Tabs. Premium wird wie beim Erstellen im Browser
   geprüft (Komfortprüfung); unverändertes Branding bzw. unveränderte Zusatzfragen einer Premium-Umfrage bleiben auch ohne Lizenz erhalten. */
let EDIT=null;
const EDIT_LOCK_IDS=['fHideNames','fSlotOnce','fSlotCap','fSlotCapNum','fSlotOne','fOneChoice']; // seit 2.151.0: fOneChoice
function editRender(){
  const b=$('editPollBtn');if(!b)return;
  b.hidden=!state.admin||!state.poll||!!(window.TSU_DEMO&&TSU_DEMO.active()); // nicht im Beispiel der Einführung
}
/* gespeicherte (nicht umsortierte) Optionen eines Rohblocks – gleiche Altform-Erkennung wie normalizePollData */
function editRawOpts(raw){return Array.isArray(raw.options)?raw.options:Array.isArray(raw.dates)?raw.dates:Array.isArray(raw.textOptions)?raw.textOptions:[];}
/* Anzeige-Liste (Editor) auf gespeicherte Liste abbilden: gleiche Werte behalten ihre Position (Gross-/Kleinschreibung darf sich ändern),
   neue Werte werden angehängt. active = [{v, si}] in Anzeige-Reihenfolge. */
function editMerge(storage,active,next){
  const st=storage.slice(),used=new Set(),ord=[];
  next.forEach(v=>{
    let m=active.find(a=>!used.has(a.si)&&a.v===v);
    if(!m)m=active.find(a=>!used.has(a.si)&&String(a.v).toLocaleLowerCase()===String(v).toLocaleLowerCase());
    if(m){used.add(m.si);st[m.si]=v;ord.push(m.si);}else{st.push(v);ord.push(st.length-1);}
  });
  return {st,ord,removed:active.filter(a=>!used.has(a.si)),ident:ord.length===st.length&&ord.every((x,i)=>x===i)};
}
function editActive(storage,ord){return (ord||storage.map((_,i)=>i)).map(si=>({v:storage[si],si}));}
/* Anzahl Antworten je angezeigter Option (Wert → Anzahl); Grundlage für die Rückfrage beim Entfernen */
function editCounts(p,votes){
  const opt=new Map(),pri=new Map(),sec=new Map(),add=(m,k,n)=>{if(n)m.set(k,(m.get(k)||0)+n);};
  if(p.type==='list'){
    const c=p.listConfig,pi=i=>c._pi?c._pi[i]:i,sj=j=>c._si?c._si[j]:j;
    c.primary.forEach((x,i)=>add(pri,x,votes.filter(v=>v.entries&&Object.keys(v.entries).some(k=>(k==='p'+pi(i)||k.startsWith('p'+pi(i)+'s'))&&String(v.entries[k]).trim())).length));
    c.secondary.forEach((x,j)=>add(sec,x,votes.filter(v=>v.entries&&Object.keys(v.entries).some(k=>/^p\d+s\d+$/.test(k)&&k.endsWith('s'+sj(j))&&String(v.entries[k]).trim())).length));
  }else p.options.forEach((x,i)=>add(opt,x,votes.filter(v=>Array.isArray(v.answers)?String(v.answers[i]||'').trim():Array.isArray(v.choices)&&v.choices[i]!==null&&v.choices[i]!==undefined).length));
  return {opt,pri,sec};
}
function editPoll(){
  if(!state.poll||!state.admin||!state.key||EDIT)return;
  if(window.TSU_DEMO&&TSU_DEMO.active())return;
  const p=state.poll,votes=state.votes||[];
  const d=dupDraft(p);
  const isSecFmt=p.type==='list'&&(p.listConfig.format==='dateText'||p.listConfig.format==='textDate');
  EDIT={id:state.id,key:state.key,keyB64:state.keyB64,admin:state.admin,title:p.title,hasVotes:votes.length>0,
    type:p.type,mode:p.textAnswerMode,fmt:p.type==='list'?p.listConfig.format:'',maybe:!!p.allowMaybe,
    maybeUsed:votes.some(v=>Array.isArray(v.choices)&&v.choices.includes(2)),
    extIds:extraFieldsOf(p).map(x=>x.id),ext:extraFieldsOf(p).map(x=>({label:x.label,required:!!x.required})),brand:p.branding||null,
    counts:editCounts(p,votes),secVirtual:'',att:!!p.attachment};
  // Liste ohne Spalten-Einträge (eine allgemeine Spalte «Eintrag»): Mit Antworten erscheint sie als eigener Eintrag, damit neue Spalten
  // die bisherigen Eingaben nicht übernehmen (gespeicherte Position 0). Bleibt sie die einzige, ändert sich nichts.
  if(isSecFmt&&!p.listConfig.secondary.length&&EDIT.hasVotes){EDIT.secVirtual=t('entryValue');d.listSecondary=[EDIT.secVirtual];
    EDIT.virtN=votes.filter(v=>v.entries&&Object.keys(v.entries).some(k=>/^p\d+s0$/.test(k)&&String(v.entries[k]).trim())).length;}
  try{
    drRestore({d}); // Maske füllen wie bei «Als neue Umfrage kopieren»; zeigt die Maske (Live-Vorschau sichert die geladene Umfrage)
    const b=cleanBranding(d.brand);
    PRO.color=b&&b.color||'';PRO.colorSet=!!(b&&b.color);PRO.logo=b&&b.logo||'';PRO.logoSize=b&&b.size||0;PRO.fromAcc=false;if($('proColor')&&b&&b.color)$('proColor').value=b.color;proRender();
  }catch(e){EDIT=null;toast(t('editFail'));return;}
  // Seit 2.148.0: Premium-Bereiche bleiben auch beim Bearbeiten eingeklappt (Auftrag des Inhabers 03.12.2026). Bisher klappten Bereiche mit Inhalt auf.
  editUi(true);
  EDIT.snap=editSnap();
  try{history.pushState(Object.assign({},history.state||{},{tsuEdit:1}),'',location.href);EDIT.hist=true;}catch(e){} // Zurück-Taste führt zur Umfrage zurück (nicht von der Seite weg)
  {const f=$('fTitle');if(f)try{f.focus({preventScroll:true});}catch(e){f.focus();}}
}
/* Stand der Maske für «ungespeicherte Änderungen» (Rückfrage beim Abbrechen bzw. bei der Zurück-Taste) */
function editSnap(){try{const c=drCapture();return JSON.stringify([c.d,PRO.color,PRO.colorSet,PRO.logo,PRO.logoSize,!!state.att])+'|'+[...document.querySelectorAll('#extRows input,#fSlotOnce,#fOneChoice,#fHideNames,#fAllowMaybe,#nameLabel')].map(e=>e.type==='checkbox'?e.checked:e.value).join('\u0001');}catch(e){return '';}}
function editDirty(){return !!EDIT&&editSnap()!==EDIT.snap;}
window.addEventListener('popstate',()=>{
  if(!EDIT)return;
  if(EDIT.saving){try{history.pushState(Object.assign({},history.state||{},{tsuEdit:1}),'',location.href);}catch(e){}return;}
  if(editDirty()&&!confirm(t('editLeave'))){try{history.pushState(Object.assign({},history.state||{},{tsuEdit:1}),'',location.href);}catch(e){}return;}
  EDIT.hist=false;editExit();
});
function editUi(on){
  const vc=$('viewCreate');if(vc)vc.classList.toggle('is-edit',on);
  const h=vc&&vc.querySelector('h2[data-i]');if(h){h.dataset.i=on?'editH':'createH';h.textContent=t(h.dataset.i);}
  const sb=vc&&vc.querySelector('.dr-btns [data-act="createPoll"]');if(sb){sb.dataset.i=on?'editSave':'fSubmit';sb.textContent=t(sb.dataset.i);}
  ['drBox','drHint','dupHint','tplPanel','orgPick','orgCtx','btnDraft','expireField'].forEach(id=>{const el=$(id);if(el&&on)el.hidden=true;});
  if(!on){const bd=$('btnDraft');if(bd)bd.hidden=false;const ef=$('expireField');if(ef)ef.hidden=false;const tp=$('tplPanel');if(tp)tp.hidden=false;}
  {const c=$('editCancelBtn');if(c)c.hidden=!on;}
  const lock=on&&EDIT&&EDIT.hasVotes;
  document.querySelectorAll('#viewCreate input[name="pollType"],#viewCreate input[name="textAnswerMode"],#viewCreate input[name="listFormat"]').forEach(r=>{r.disabled=!!lock;});
  EDIT_LOCK_IDS.forEach(id=>{const el=$(id);if(el)el.disabled=!!lock;});
  // Gesperrte Felder nicht nur abschwächen, sondern direkt beim Feld begründen (Schloss + Text)
  [['.type-switch','editLockNoteT'],['.answer-mode-grid','editLockNoteA'],['.list-format-grid','editLockNoteL'],['#slotField .decision-option','editLockNoteS'],['#hideNamesField .decision-option','editLockNoteS'],['#oneField .decision-option','editLockNoteS']].forEach(([sel,id],k)=>{
    const host=document.querySelector('#viewCreate '+sel);if(!host)return;let n=host.parentNode.querySelector(':scope > .edit-lock-note[data-k="'+k+'"]');
    if(!lock){if(n)n.remove();return;}
    if(!n){n=document.createElement('p');n.className='hint edit-lock-note';n.dataset.k=String(k);n.innerHTML='<span class="tsi tsi-lock" aria-hidden="true"></span><span data-i="editLocked"></span>';host.after(n);}
    n.querySelector('[data-i]').textContent=t('editLocked');
  });
  editHint();
}
function editHint(){
  const h=$('editHint');if(!h)return;
  if(!EDIT){h.hidden=true;h.textContent='';return;}
  h.textContent='';
  const line=(k,strong)=>{const s=document.createElement(strong?'strong':'span');s.textContent=k;if(h.childNodes.length)h.appendChild(document.createElement('br'));h.appendChild(s);};
  line(t('editHintT').split('{t}').join(EDIT.title),true);
  line(t('editHintLinks'));
  if(EDIT.hasVotes)line(t('editHintLate')); // gesperrte Felder werden direkt beim Feld begründet (editLocked), nicht hier wiederholt
  if(EDIT.att)line(t('editHintAtt'));
  h.hidden=false;
}
function editCancel(){if(editDirty()&&!confirm(t('editLeave')))return;editExit();}
function editExit(reload){
  const E=EDIT;EDIT=null;editUi(false);
  if(E&&E.hist){try{if(history.state&&history.state.tsuEdit)history.back();}catch(e){}} // eigenen Verlaufseintrag wieder entfernen (popstate ohne EDIT = ohne Wirkung)
  state.att=null;{const f=$('attFile');if(f)f.value='';}attRenderPick();
  show('viewPoll'); // beendet die Live-Vorschau und setzt die geladene Umfrage unverändert zurück
  if(reload&&E)return loadPoll(E.id,E.admin,E.keyB64);
  renderPoll();equalizeMatrix();
}
/* «Vielleicht» ausschalten, obwohl schon jemand «Vielleicht» gewählt hat: nicht möglich (die Antworten wären sonst nicht mehr bearbeitbar) */
document.addEventListener('change',e=>{
  if(!EDIT||!e.target||e.target.id!=='fAllowMaybe')return;
  if(EDIT.hasVotes&&EDIT.maybeUsed&&!e.target.checked){e.target.checked=true;toast(t('editMaybeUsed'));if(typeof tprevQueue==='function')tprevQueue();}
},true);
/* Zusatzfragen mit stabilen IDs (Stimmen speichern Zusatzangaben unter der ID): bestehende Zeile behält ihre ID, neue Zeilen erhalten eine neue, nie benutzte */
function editExtFields(){
  const b=$('extBox');if(!b||b.hidden)return null; // null = Bereich nicht verfügbar → gespeicherte Zusatzfragen unverändert lassen
  const out=[];
  document.querySelectorAll('#extRows [data-ext]').forEach(el=>{
    const label=el.value.trim().slice(0,60);if(!label)return;const r=+el.dataset.ext;
    let id=EDIT.extIds[r];if(!id){const a=crypto.getRandomValues(new Uint8Array(6));id='e'+Array.from(a,x=>(x%36).toString(36)).join('');}
    out.push({id,label,required:!!document.querySelector('[data-extreq="'+r+'"]').checked});
  });
  return out;
}
async function editSave(){
  const E=EDIT;if(!E)return;
  const title=$('fTitle').value.trim();if(!title)return toast(t('errTitle'));
  try{mlOutLangs();}catch(e){return toast(e.message);} // seit 2.148.0: Sprachen vollständig gewählt
  const type=state.pollType;
  const options=type==='text'?[...state.textOptions]:type==='date'?[...state.dates]:[];
  if(type==='date'&&!options.length)return toast(t('errDates'));
  if(type==='text'&&options.length<1)return toast(t('errOptions'));
  const cdur=formDur();if(type==='date'&&cdur===null){$('fDurOther').setAttribute('aria-invalid','true');return toast(t('errDuration'));}
  if(!slotCapCheck())return;
  let ev=null;
  if(type==='list'){
    const eventDate=parseSwissDate($('eventDate').value),eventEndDate=parseSwissDate($('eventEndDate').value);
    if(!validOptionalTime($('eventStart').value.trim())||!validOptionalTime($('eventEnd').value.trim()))return toast(t('errTimeFmt'));
    if(state.listFormat==='rsvp'&&($('eventDate').value&&!eventDate||$('eventEndDate').value&&!eventEndDate))return toast(t('errSwissDate'));
    ev={date:eventDate||'',start:$('eventStart').value.trim(),endDate:eventEndDate||eventDate||'',end:$('eventEnd').value.trim(),location:$('eventLocation').value.trim(),timezone:'Europe/Zurich'};
    if((state.listFormat==='rsvp'&&(!ev.date||!ev.endDate))||(state.listFormat!=='rsvp'&&!state.listPrimary.length))return toast(t('errList'));
  }
  // Premium: nur NEUE bzw. geänderte Premium-Inhalte brauchen eine Lizenz (bestehende bleiben erhalten)
  const unlocked=proUnlocked();
  const brNew=cleanBranding({color:PRO.colorSet?PRO.color:'',logo:PRO.logo,size:PRO.logoSize});
  const brChanged=JSON.stringify(brNew||null)!==JSON.stringify(cleanBranding(E.brand)||null);
  const extNew=editExtFields();
  const extChanged=extNew!==null&&JSON.stringify(extNew.map(x=>({label:x.label,required:x.required})))!==JSON.stringify(E.ext);
  if(!unlocked&&((brChanged&&brNew)||(extChanged&&extNew.length)))return proShowBlocked();
  if(state.att&&!(await attProof()))return toast(t('attNotVerified'));
  const btn=document.querySelector('#viewCreate .dr-btns [data-act="createPoll"]');
  if(btn){btn.disabled=true;btn.setAttribute('aria-busy','true');btn.textContent=t('editSaving');}E.saving=true;
  try{
    const g=await fetch(TS_API+'&action=get&id='+encodeURIComponent(E.id));if(!g.ok)throw 0;
    const j=await g.json(),raw=await decrypt(E.key,j.blob),cur=normalizePollData(raw);
    const hasVotes=Array.isArray(j.votes)&&j.votes.length>0;
    const fmtNow=type==='list'?state.listFormat:'';
    const formatChanged=type!==cur.type||(type==='text'&&state.textAnswerMode!==E.mode)||(type==='list'&&fmtNow!==(cur.listConfig&&cur.listConfig.format));
    const nameChanged=hideNamesChosen()!==!!cur.hideNames;
    const slotNow=JSON.stringify(slotPayload()),slotWas=JSON.stringify({...(cur._one?{oneChoice:true}:{}),...(cur.slotOnce?{slotOnce:true,slotOne:!!cur.slotOne,...(cur.slotMax>1?{slotMax:cur.slotMax}:{})}:{})}); // seit 2.151.0 mit oneChoice
    if(hasVotes&&!E.hasVotes&&(formatChanged||nameChanged||slotNow!==slotWas)){ // inzwischen sind Antworten eingegangen
      E.hasVotes=true;editUi(true);return toast(t('editLockedNow'));
    }
    const nr={...raw};
    const rm=[];
    const mlS={opts:null,pri:null,sec:null}; // seit 2.148.0: gespeicherte Listen für die Übersetzungen (Position wie die Stimmen)
    nr.title=title;
    delete nr.descFmt;Object.assign(nr,rtDesc($('fDesc'),0));
    if(formatChanged&&!hasVotes){
      nr.type=type;nr.options=options;delete nr.optOrder;delete nr.optBase;delete nr.dates;delete nr.textOptions;
      mlS.opts={st:options,act:null};
    }else if(type!=='list'){
      const st=editRawOpts(raw),m=editMerge(st,editActive(st,cur._ord),options);
      if(m.st.length>100)return toast(t('editOptMax'));
      m.removed.forEach(a=>{const n=E.counts.opt.get(a.v)||0;if(n)rm.push([type==='text'?a.v:fmtDate(a.v),n]);});
      nr.options=m.st;mlS.opts={st:m.st,act:new Set(m.ord)};
      if(m.ident)delete nr.optOrder;else nr.optOrder=m.ord;
      if(m.st.length>st.length&&!Number.isInteger(raw.optBase))nr.optBase=st.length;
      if(type==='text'&&state.textAnswerMode==='text'){
        const old=Array.isArray(raw.textOptionNumbers)?raw.textOptionNumbers:[],nums=m.st.map((_,si)=>raw.textAnswerMode==='number'?true:!!old[si]);
        m.ord.forEach((si,di)=>{nums[si]=!!state.textOptionNumbers[di];});nr.textOptionNumbers=nums;
      }
    }
    if(type==='text'){nr.textAnswerMode=state.textAnswerMode;if(state.textAnswerMode!=='text')nr.textOptionNumbers=[];else if(formatChanged)nr.textOptionNumbers=options.map((_,i)=>!!state.textOptionNumbers[i]);}
    else if(formatChanged){nr.textAnswerMode='choice';nr.textOptionNumbers=[];}
    delete nr.location;delete nr.duration;if(type==='date')Object.assign(nr,locDurPayload(cdur));
    if(type==='list'){
      const c0=raw.listConfig&&typeof raw.listConfig==='object'&&!Array.isArray(raw.listConfig)?raw.listConfig:{},cc=cur.listConfig||{};
      const nc={...c0,format:state.listFormat,includeNote:$('listIncludeNote').checked,event:ev};
      if(formatChanged&&!hasVotes){nc.primary=[...state.listPrimary];nc.secondary=[...state.listSecondary];delete nc.pOrder;delete nc.sOrder;mlS.pri={st:nc.primary,act:null};mlS.sec={st:nc.secondary,act:null};}
      else{
        const sp=Array.isArray(c0.primary)?c0.primary:[],mp=editMerge(sp,editActive(sp,cc._pi),state.listPrimary);
        if(mp.st.length>200)return toast(t('editOptMax'));
        mp.removed.forEach(a=>{const n=E.counts.pri.get(a.v)||0;if(n)rm.push([formatStoredDateTime(a.v),n]);});
        nc.primary=mp.st;if(mp.ident)delete nc.pOrder;else nc.pOrder=mp.ord;mlS.pri={st:mp.st,act:new Set(mp.ord)};
        let ss=Array.isArray(c0.secondary)?c0.secondary:[];
        if(state.listFormat==='dateText'||state.listFormat==='textDate'){
          if(ss.length&&!state.listSecondary.length)return toast(t('editSecKeep'));
          const virt=!ss.length&&E.secVirtual;
          if(virt&&state.listSecondary.length===1&&state.listSecondary[0]===E.secVirtual){nc.secondary=[];delete nc.sOrder;mlS.sec={st:[],act:null};}
          else{
            if(virt)ss=[E.secVirtual];
            const ms=editMerge(ss,virt?[{v:E.secVirtual,si:0}]:editActive(ss,cc._si),state.listSecondary);
            if(ms.st.length>200)return toast(t('editOptMax'));
            ms.removed.forEach(a=>{const n=virt?E.virtN:(E.counts.sec.get(a.v)||0);if(n)rm.push([formatStoredDateTime(a.v),n]);});
            nc.secondary=ms.st;if(ms.ident)delete nc.sOrder;else nc.sOrder=ms.ord;mlS.sec={st:ms.st,act:new Set(ms.ord)};
          }
        }else{nc.secondary=ss;mlS.sec={st:ss,act:new Set()};} // textOnly/rsvp: gespeicherte Spalten unverändert lassen
      }
      nr.listConfig=nc;nr.options=Array.isArray(raw.options)&&!formatChanged?raw.options:[];
    }else if(formatChanged&&!hasVotes)nr.listConfig=null;
    // «Vielleicht»: unverändert = gespeicherte Felder unverändert (auch Altbestand ohne allowMaybe)
    if(maybeChosen()!==!!cur.allowMaybe||formatChanged){nr.allowMaybe=maybeChosen();nr.requiredDecision=reqChosen();}
    if(!hasVotes){
      delete nr.slotOnce;delete nr.slotOne;delete nr.slotMax;delete nr.oneChoice;Object.assign(nr,slotPayload()); // seit 2.151.0: oneChoice
      if(hideNamesChosen()&&!(raw.hideNames===true&&raw.nameKey)){
        const ns=await nsGenerate();nr.hideNames=true;nr.nameKey={pub:ns.pub,priv:await nsWrap(ns.pk8,E.admin,E.id)};ns.pk8.fill(0);
      }else if(!hideNamesChosen()){delete nr.hideNames;delete nr.nameKey;}
    }
    if(extNew!==null&&(unlocked||!extChanged||!extNew.length)){if(extNew.length)nr.extraFields=extNew;else delete nr.extraFields;}
    {const nb=$('nameBox'),ni=$('nameLabel');if(nb&&!nb.hidden&&ni){const v=ni.value.trim().slice(0,NAME_LBL_MAX);if(v)nr.nameLabel=v;else delete nr.nameLabel;}}
    if(unlocked||!brNew){if(brNew)nr.branding=brNew;else delete nr.branding;}
    {delete nr.langs;delete nr.tr;const xa=extNew!==null&&(unlocked||!extChanged||!extNew.length); // seit 2.148.0: Sprachen und Übersetzungen neu (nicht mehr aktive Optionen behalten ihre bisherige Übersetzung)
     Object.assign(nr,mlPayload({type,fmt:state.listFormat,...mlS,xf:Array.isArray(nr.extraFields)?nr.extraFields:[],xr:xa?mlExtRows().map(x=>String(x.r)):null,nameOn:!!nr.nameLabel,old:raw.tr},true));}
    if(rm.length&&!confirm(t('editRmConfirm').split('{list}').join(rm.map(([l,n])=>'• '+l+' ('+n+')').join('\n'))))return;
    // Neuer Dateianhang: zuerst hochladen (ersetzt einen vorhandenen), danach Metadaten im Umfrage-Block setzen
    if(state.att){let up=false;try{up=await attUpload(E.key,E.id,E.admin);}catch(e){}if(up)Object.assign(nr,attPayload());else toast(t('attFailed'));}
    try{normalizePollData(JSON.parse(JSON.stringify(nr)));}catch(e){toast(t('editFail'));return;} // Selbstprüfung: der neue Block muss lesbar sein
    const blob=await encrypt(E.key,nr);
    const r=await fetch(TS_API+'&action=update_poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:E.id,token:E.admin,blob})});
    if(!r.ok){let ec='';try{ec=(await r.json()).error||'';}catch(e){}toast(t(ec==='too_large'||r.status===413?'editTooLarge':'errNet'));return;}
    if(title!==E.title&&ACC.user)accMutate(v=>{(v.forms||[]).forEach(f=>{if(f&&f.id===E.id&&f.kind==='termin')f.title=title;});}).catch(()=>{}); // Titel im Dashboard nachführen
    E.saving=false;await editExit(true);toast(t('editSaved'));
  }catch(e){toast(t('errNet'));}
  finally{E.saving=false;if(btn){btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=t(btn.dataset.i||'fSubmit');}}
}
/* BUGFIX 2.67.9: Dateianhang für Konten mit Organisations-Lizenz. Bisher verlangte der Browser einen persönlichen Lizenzschlüssel (PRO.key), obwohl «Premium aktiv»
   über die Organisation angezeigt wurde. Jetzt: Konto mit aktiver Organisations-Lizenz holt beim Server einen kurzlebigen Nachweis («org_pro», 15 Minuten) und sendet ihn
   als «proToken» mit; der Server prüft ihn (HMAC). Ohne geprüfte Lizenz ist die Dateiauswahl gesperrt. */
const ATT_MAX_BYTES=2000000;
async function attProof(){ // true = Anhang erlaubt; setzt state.attTok (leer bei Schlüssel bzw. offener Funktion)
  state.attTok='';
  if(!proGateOn())return true;
  if(PRO.licensed&&PRO.key)return true;
  if(PRO.orgOk&&ACC.user){
  // Seit 2.68.0: Nachweis der gewählten Organisation (orgSel)
    try{const j=await accApi('org_pro',{user:ACC.user,auth:ACC.auth,orgSel:(window.TSU_ORG&&TSU_ORG.selected())||''});if(j&&typeof j.pro==='string'&&j.pro){state.attTok=j.pro;return true;}}catch(e){}
  }
  return false;
}
function attGate(){ // Dateiauswahl nur bei möglicher Prüfung der Lizenz
  const f=$('attFile');if(!f)return;
  const ok=!proGateOn()||!!(PRO.licensed&&PRO.key)||!!PRO.orgOk;
  f.disabled=!ok;
  if(!ok&&state.att){state.att=null;f.value='';attRenderPick();}
  const m=$('attChosen');if(m&&!state.att){m.textContent=ok?'':t('attNotVerified');} // gesperrt: Grund anzeigen
}
state.att=null;
function attSafeName(n){return String(n||'file').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,'_').replace(/^\.+/,'').slice(0,120)||'file';}
function attFmt(n){return n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';}
function attPayload(){return state.att?{attachment:{name:state.att.name,size:state.att.size,type:state.att.type}}:{};}
async function attPick(file){
  if(!file){state.att=null;attRenderPick();return;}
  if(file.size>ATT_MAX_BYTES){$('attFile').value='';state.att=null;attRenderPick();return toast(t('attTooBig'));}
  if(!(await attProof())){$('attFile').value='';state.att=null;attRenderPick();return toast(t('attNotVerified'));} // 2.67.9: ohne geprüfte Lizenz kein Anhang
  state.att={name:attSafeName(file.name),size:file.size,type:String(file.type||'').slice(0,100),bytes:new Uint8Array(await file.arrayBuffer())};
  attRenderPick();
}
function attRenderPick(){const m=$('attChosen');if(!m)return;m.textContent=state.att?t('attChosen')+' '+state.att.name+' ('+attFmt(state.att.size)+')':'';if($('attRemove'))$('attRemove').hidden=!state.att;}
async function attUpload(key,id,token){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,state.att.bytes));
  const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);
  let s='';for(let i=0;i<out.length;i+=0x8000)s+=String.fromCharCode.apply(null,out.subarray(i,i+0x8000));
  const blob=btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const r=await fetch(TS_API+'&action=attach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,token,blob,licenseKey:PRO.key||'',proToken:state.attTok||''})});
  return r.ok;
}
/* Meta-Eintrag aus dem Umfrage-Block entfernen (Anhang gelöscht oder Upload fehlgeschlagen) */
async function attStripMeta(key,id,token){
  const g=await fetch(TS_API+'&action=get&id='+encodeURIComponent(id));if(!g.ok)throw 0;
  const raw=await decrypt(key,(await g.json()).blob);delete raw.attachment;
  const blob=await encrypt(key,raw);
  const r=await fetch(TS_API+'&action=update_poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,token,blob})});if(!r.ok)throw 0;
}
function renderAttachment(){
  const box=$('attView');if(!box)return;const a=state.poll&&state.poll.attachment;
  box.hidden=!a;if(!a)return;
  box.innerHTML='<strong><span class="tsi tsi-clip" aria-hidden="true"></span> '+esc(t('attLabel'))+':</strong> <span class="att-name">'+esc(a.name)+'</span> <span class="att-size">('+esc(attFmt(a.size))+')</span> <button class="btn btn-sm" type="button" id="attDl">'+esc(t('attDownload'))+'</button>'+(state.admin?' <button class="btn btn-sm btn-ghost" type="button" id="attDel">'+esc(t('attRemoveAdmin'))+'</button>':'');
  $('attDl').onclick=attDownload;if($('attDel'))$('attDel').onclick=attDelete;
}
async function attDownload(){
  const a=state.poll&&state.poll.attachment;if(!a)return;
  try{
    const r=await fetch(TS_API+'&action=attachment&id='+encodeURIComponent(state.id));if(!r.ok)throw 0;
    const d=b64u.dec((await r.json()).blob);
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},state.key,d.slice(12));
    const url=URL.createObjectURL(new Blob([pt],{type:'application/octet-stream'}));
    const l=document.createElement('a');l.href=url;l.download=attSafeName(a.name);document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
  }catch(e){toast(t('attDownloadErr'));}
}
async function attDelete(){
  if(!state.admin||!await TSU_CONFIRM(t('attRemoveAdmin')+'?'))return; // seit 2.132.6
  try{
    const r=await fetch(TS_API+'&action=detach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin})});if(!r.ok)throw 0;
    await attStripMeta(state.key,state.id,state.admin);delete state.poll.attachment;renderAttachment();toast(t('attRemoved'));
  }catch(e){toast(t('errNet'));}
}
function attBoot(){const f=$('attFile');if(!f)return;f.addEventListener('change',()=>attPick(f.files&&f.files[0]));if($('attRemove'))$('attRemove').addEventListener('click',()=>{f.value='';state.att=null;attRenderPick();});attRenderPick();}
setTimeout(attBoot,0);
/* Adapter (termin.js): Konto-Zustand aus ACC */
function accUserNow(){return ACC.user;}
function accBrandNow(){return cleanBranding(ACC.brand);}
function accLicNow(){return typeof ACC.lic==='string'?ACC.lic:'';}
function accSetPrefs(fn){return accSavePrefs(fn);}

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
  /* Seit 2.148.0: Premium-Bereiche bleiben eingeklappt (nur die Titel sind sichtbar), auch auf breiten Bildschirmen (Auftrag des Inhabers 03.12.2026). */
  $('proColor').addEventListener('input',e=>{PRO.color=e.target.value;PRO.colorSet=true;proRender();proAccSync();});
  document.querySelectorAll('#extRows input').forEach(el=>el.addEventListener(el.type==='checkbox'?'change':'input',proRender));
  $('proColorReset').addEventListener('click',()=>{PRO.colorSet=false;PRO.color='';$('proColor').value='#5b43e8';proRender();proAccSync();});
  $('proLogo').addEventListener('change',async e=>{
    const f=e.target.files&&e.target.files[0];if(!f)return;
    try{PRO.logo=await proLoadLogo(f);proMsg('proMsg','proLogoOk');}catch(err){PRO.logo='';proMsg('proMsg','proLogoErr');}
    e.target.value='';proRender();proAccSync();
  });
  $('proLogoRemove').addEventListener('click',()=>{PRO.logo='';PRO.logoSize=0;proMsg('proMsg','');proRender();proAccSync();});
  $('proSize').addEventListener('input',e=>{PRO.logoSize=+e.target.value;proRender();proAccSync();}); // seit 2.66.3
  document.addEventListener('input',e=>{if(e.target&&e.target.closest&&e.target.closest('#fTitle,#fDesc,#fLocation,#eventLocation'))proPreview();});
  $('proKeyCheck').addEventListener('click',()=>{const v=$('proKey').value.trim();if(v)proApplyKey(v,false);});
  $('proDiscard').addEventListener('click',()=>{proReset();});
  if($('proAccLogin'))$('proAccLogin').addEventListener('click',()=>{accOpenDialog(false);});
  const ex=$('fExpire');if(ex)ex.addEventListener('change',proRender);
  const ti=$('fTitle');if(ti)ti.addEventListener('input',proPreview);
  proRender();
}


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
/* Seit 2.45.0: Standort/Dauer gelten für die ganze Terminsuche; additive Felder «location» (Text) und «duration» (Minuten), verschlüsselt wie alles andere. */
function locDurPayload(dur){const o={},loc=($('fLocation')?$('fLocation').value:'').trim().slice(0,160);if(loc)o.location=loc;if(dur>0)o.duration=dur;return o;}
async function createPoll(){
  if(EDIT)return editSave(); // seit 2.131.0: Bearbeiten einer laufenden Umfrage (gleicher Link)
  if(proBlocked())return proShowBlocked();
  if(state.att&&!(await attProof()))return toast(t('attNotVerified')); // Anhang braucht eine geprüfte Lizenz (Schlüssel oder Organisations-Lizenz; der Server prüft ebenfalls); frischer Nachweis kurz vor dem Hochladen

  if(!$('fTitle').value.trim())return toast(t('errTitle'));

  const options=state.pollType==='text'?state.textOptions:state.pollType==='date'?state.dates:[];
  if(state.pollType==='date'&&!options.length)return toast(t('errDates'));
  if(state.pollType==='text'&&options.length<1)return toast(t('errOptions'));
  const cdur=formDur();if(state.pollType==='date'&&cdur===null){$('fDurOther').setAttribute('aria-invalid','true');return toast(t('errDuration'));}
  if(!slotCapCheck())return; // seit 2.126.0: «Andere Anzahl …» ohne gültige Zahl
  let listConfig=null;if(state.pollType==='list'){const eventDate=parseSwissDate($('eventDate').value),eventEndDate=parseSwissDate($('eventEndDate').value);if(!validOptionalTime($('eventStart').value.trim())||!validOptionalTime($('eventEnd').value.trim()))return toast(t('errTimeFmt'));listConfig={format:state.listFormat,primary:[...state.listPrimary],secondary:[...state.listSecondary],includeNote:$('listIncludeNote').checked,event:{date:eventDate||'',start:$('eventStart').value.trim(),endDate:eventEndDate||eventDate||'',end:$('eventEnd').value.trim(),location:$('eventLocation').value.trim(),timezone:'Europe/Zurich'}};if(state.listFormat==='rsvp'&&($('eventDate').value&&!eventDate||$('eventEndDate').value&&!eventEndDate))return toast(t('errSwissDate'));if((state.listFormat==='rsvp'&&(!listConfig.event.date||!listConfig.event.endDate))||(state.listFormat!=='rsvp'&&!listConfig.primary.length))return toast(t('errList'));}

  let mlp;try{mlp=mlPayload(mlSpecForm(options,listConfig),true);}catch(e){return toast(e.message);} // seit 2.148.0: Sprachen und Übersetzungen (leer bei einsprachigen Terminsuchen)

  try{

    const raw=crypto.getRandomValues(new Uint8Array(32));

    const key=await importKey(raw);

    const ns=hideNamesChosen()?await nsGenerate():null; // seit 2.125.0: Schlüsselpaar für verborgene Namen
    const payloadObj={schemaVersion:3,title:$('fTitle').value.trim(),...rtDesc($('fDesc'),0),type:state.pollType,options,listConfig,...(state.pollType==='date'?locDurPayload(cdur):{}),requiredDecision:reqChosen(),allowMaybe:maybeChosen(),...slotPayload(),...(ns?{hideNames:true,nameKey:{pub:ns.pub}}:{}),...proPayload(),...extPayload(),...nameLblPayload(),textAnswerMode:state.pollType==='text'?state.textAnswerMode:'choice',textOptionNumbers:state.pollType==='text'&&state.textAnswerMode==='text'?state.textOptions.map((_,i)=>!!state.textOptionNumbers[i]):[],...attPayload(),...mlp};const blob=await encrypt(key,payloadObj);

    const r=await fetch(TS_API+'&action=create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({blob,expiresDays:+$('fExpire').value,...proRetBody()})});

    if(r.status===402){proShowBlocked();return;}
    if(!r.ok)throw 0;const j=await r.json();
    /* Seit 2.125.0: Den privaten Schlüssel für verborgene Namen kann der Browser erst jetzt verpacken (er braucht den vom Server erzeugten Admin-Token).
       Gelingt das nicht, wird die eben erstellte Umfrage wieder gelöscht – sonst könnte niemand die Namen lesen. Die Links sind dann noch nirgends angezeigt. */
    if(ns){
      payloadObj.nameKey.priv=await nsWrap(ns.pk8,j.adminToken,j.id);ns.pk8.fill(0);
      let up=false;for(let k=0;k<3&&!up;k++){try{const ru=await fetch(TS_API+'&action=update_poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:j.id,token:j.adminToken,blob:await encrypt(key,payloadObj)})});up=ru.ok;}catch(e){}}
      if(!up){try{await fetch(TS_API+'&action=delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:j.id,token:j.adminToken})});}catch(e){}throw 0;}
    }

    // BACKWARD COMPATIBILITY: Linkformat bleibt exakt https://<domain>/?p=<ID>#<Schlüssel>[.<Token>],
    // auch wenn die Umfrage unter /neuer-termin erstellt wird.
    const base=pollBase();

    const share=base+'?p='+j.id+'#'+b64u.enc(raw);

    const admin=base+'?p='+j.id+'#'+b64u.enc(raw)+'.'+j.adminToken;

    $('shareLink').textContent=share;$('adminLink').textContent=admin;
    {const b=$('mlLinksL');if(b){const L=payloadObj.langs;b.innerHTML=L?mlLinksHtml(mlLinks(j.id,b64u.enc(raw),L),'mlll'):'';b.hidden=!L;}} // seit 2.148.0: Teilnahme-Links je Sprachedocument.querySelectorAll('.share-more').forEach(b=>{b.hidden=!navigator.share;}); // BROWSER-KOMPATIBILITAET: Systemmenue nur wo vorhanden (z. B. nicht Firefox Desktop)

    if(state.att){let up=false;try{up=await attUpload(key,j.id,j.adminToken);}catch(e){}if(!up){try{await attStripMeta(key,j.id,j.adminToken);}catch(e){}toast(t('attFailed'));}}
    $('goPoll').href=admin;show('viewLinks');teamOffer($('fTitle').value.trim(),'termin');
    ACC_LAST={kind:'termin',id:j.id,title:$('fTitle').value.trim(),k:b64u.enc(raw),d:'',tok:j.adminToken,created:Date.now(),exp:+j.expiresAt||0};$('accSaved').hidden=true;$('accOffer').hidden=false;await orgFileEntry(ACC_LAST);Promise.resolve(ACC.user?accSaveLast():null).then(()=>{if(window.TSU_DRAFTS)TSU_DRAFTS.afterPublish(DR_HOST);}); // seit 2.99.0: bearbeiteter Entwurf wird nach dem Erstellen gelöscht (erst nach dem Konto-Speichern, damit sich die Tresor-Änderungen nicht überschneiden)

  }catch(e){toast(t('errNet'));}

}

function copy(id){navigator.clipboard.writeText($(id).textContent).then(()=>toast(t('copied')));}
/* seit 2.87.0: Teilen des Teilnehmerlinks (nur lokale App-Links bzw. Systemmenue, der Link inkl. Schluessel geht nie ueber einen Zwischenserver von uns oder wa.me) */
function shareVia(kind,src){
  const url=String(src==='part'?($('partLink')&&$('partLink').value):$('shareLink').textContent||'').trim();if(!url)return;
  const ti0=String(src==='part'?((state.poll&&state.poll.title)||''):(($('fTitle')&&$('fTitle').value)||(state.poll&&state.poll.title)||'')).trim().replace(/\s+/g,' ');
  const msg=ti0?t('shareMsgT').replace('{t}',()=>ti0):t('shareMsg'); // ohne Titel: bisheriger Text
  const open=h=>{const a=document.createElement('a');a.href=h;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();};
  if(kind==='mail'){const ti=ti0;open('mailto:?subject='+encodeURIComponent(t('shareSubject')+(ti?': '+ti:''))+'&body='+encodeURIComponent(msg+'\n\n'+url));return;} // BACKWARD COMPATIBILITY: ältere, noch zwischengespeicherte Seiten
  if(kind==='mailS'||kind==='mailD'){ // seit 2.129.0: Vorlage «Per Sie» / «Per Du», Text je Art (Terminvorschläge, Freitext-Abstimmung, Eintragungsliste)
    mailMenuClose(true);
    const type=src==='part'?((state.poll&&state.poll.type)||'date'):(state.pollType||'date');
    open('mailto:?subject='+encodeURIComponent(t('shareSubject')+(ti0?': '+ti0:''))+'&body='+encodeURIComponent(mailBody(type,kind==='mailS'?'S':'D',url)));return;}
  if(kind==='whatsapp'){
    open('whatsapp://send?text='+encodeURIComponent(msg+'\n'+url));
    // Keine App geoeffnet (Seite bleibt sichtbar und im Fokus): Link kopieren und Hinweis zeigen.
    setTimeout(()=>{if(document.visibilityState==='visible'&&document.hasFocus()){try{navigator.clipboard.writeText(url).catch(()=>{});}catch(e){}toast(t('shareNoApp'));}},1800);
    return;}
  if(kind==='more'&&navigator.share){navigator.share({text:msg,url:url}).catch(()=>{});}
}

/* ===================== E-Mail-Vorlage «Per Sie» / «Per Du» (seit 2.129.0) =====================
   Der Knopf «E-Mail» (Erfolgsseite und Teilnehmer-Link der Admin-Ansicht) öffnet ein Auswahlmenü «Per Sie» / «Per Du». Die Wahl öffnet das Mailprogramm (mailto:)
   mit einem fertigen Text je Art der Umfrage (Terminvorschläge, Freitext-Abstimmung, Eintragungsliste). Der Link geht wie bisher nur an die lokale Mail-App, nie über
   einen Server von uns. Texte sind im Texteditor anpassbar: «\n» gilt als Zeilenumbruch, «{link}» als Platzhalter für den Teilnehmer-Link (fehlt er, wird der Link angehängt).
   BACKWARD COMPATIBILITY: keine Daten-, API- oder Linkänderung; der bisherige Weg shareVia('mail') bleibt für noch zwischengespeicherte Seiten erhalten.
   BROWSER-KOMPATIBILITAET: echtes Menü aus Schaltflächen (kein <select>, kein showPicker), Bedienung mit Maus, Finger und Tastatur (Pfeile, Pos1/Ende, Esc). */
Object.assign(I18N.de,{"mailFmtS":"Per Sie","mailFmtD":"Per Du","mailMenuAria":"E-Mail-Vorlage wählen",
"mailDateS":"Guten Tag\n\nUnter folgendem Link finden Sie die Terminsuche:\n\n{link}\n\nIch bitte Sie, diese so bald wie möglich auszufüllen. Sobald ein Termin feststeht, erhalten Sie die Terminbestätigung per E-Mail.\n\nVielen Dank für Ihre Rückmeldung.\n\nFreundliche Grüsse\n",
"mailDateD":"Hallo zusammen\n\nUnter folgendem Link findet ihr die Terminsuche:\n\n{link}\n\nIch bitte euch, diese so bald wie möglich auszufüllen. Sobald ein Termin feststeht, erhaltet ihr die Terminbestätigung per E-Mail.\n\nVielen Dank für eure Rückmeldung.\n\nLiebe Grüsse\n",
"mailTextS":"Guten Tag\n\nUnter folgendem Link finden Sie die Abstimmung:\n\n{link}\n\nIch bitte Sie, diese so bald wie möglich auszufüllen.\n\nVielen Dank für Ihre Rückmeldung.\n\nFreundliche Grüsse\n",
"mailTextD":"Hallo zusammen\n\nUnter folgendem Link findet ihr die Abstimmung:\n\n{link}\n\nIch bitte euch, diese so bald wie möglich auszufüllen.\n\nVielen Dank für eure Rückmeldung.\n\nLiebe Grüsse\n",
"mailListS":"Guten Tag\n\nUnter folgendem Link finden Sie die Eintragungsliste:\n\n{link}\n\nIch bitte Sie, sich so bald wie möglich einzutragen.\n\nVielen Dank für Ihre Rückmeldung.\n\nFreundliche Grüsse\n",
"mailListD":"Hallo zusammen\n\nUnter folgendem Link findet ihr die Eintragungsliste:\n\n{link}\n\nIch bitte euch, euch so bald wie möglich einzutragen.\n\nVielen Dank für eure Rückmeldung.\n\nLiebe Grüsse\n",
"tprevSub":"So sehen Teilnehmende deine Terminsuche. Nichts wird gespeichert oder gesendet.","tprevMax":"Vergrössern","tprevMin":"Verkleinern","tprevDlg":"Live-Vorschau in Seitenbreite",
"tprevBlocked":"Das ist die Vorschau: Hier wird nichts gespeichert oder gesendet.",
"tprevEmptyD":"Noch keine Termine. Sobald du Termine hinzufügst, erscheinen sie hier.","tprevEmptyT":"Noch keine Optionen. Sobald du Optionen hinzufügst, erscheinen sie hier.",
"tprevEmptyL":"Noch keine Einträge. Sobald du Einträge hinzufügst, erscheint die Liste hier.","tprevEmptyR":"Noch kein Veranstaltungsdatum. Sobald du es eingibst, erscheint die Teilnahmeabfrage hier."}); // seit 2.129.0
/* Schweizerdeutsch: Mails werden schriftdeutsch geschrieben (Entscheid des Inhabers 24.11.2026) – gleiche Mailtexte wie Deutsch, Oberfläche in Mundart. */
Object.assign(I18N.de,{"textAnswerStd":"Standard"});Object.assign(I18N.ch,{"textAnswerStd":"Standard"}); // seit 2.130.0
Object.assign(I18N.ch,{"mailFmtS":"Per Sie","mailFmtD":"Per Du","mailMenuAria":"E-Mail-Vorlag wähle",
"mailDateS":I18N.de.mailDateS,"mailDateD":I18N.de.mailDateD,"mailTextS":I18N.de.mailTextS,"mailTextD":I18N.de.mailTextD,"mailListS":I18N.de.mailListS,"mailListD":I18N.de.mailListD,
"tprevSub":"So gsehnd Teilnähmendi dini Terminsuechi. Es wird nüt gspeicheret oder gschickt.","tprevMax":"Vergrössere","tprevMin":"Verchliinere","tprevDlg":"Live-Vorschau i Siitebreiti",
"tprevBlocked":"Das isch d Vorschau: Da wird nüt gspeicheret oder gschickt.",
"tprevEmptyD":"No kei Termin. Sobald du Termin dezuefüegsch, erschiined si da.","tprevEmptyT":"No kei Optione. Sobald du Optione dezuefüegsch, erschiined si da.",
"tprevEmptyL":"No kei Iiträg. Sobald du Iiträg dezuefüegsch, erschiint d Lischte da.","tprevEmptyR":"No kei Veranstaltigsdatum. Sobald du s iigisch, erschiint d Teilnahmeabfrag da."}); // seit 2.129.0
function mailTpl(type,form){return String(t('mail'+({text:'Text',list:'List'}[type]||'Date')+form)||'');}
function mailBody(type,form,url){
  let b=mailTpl(type,form).replace(/\\n/g,'\n').replace(/\r\n?/g,'\n'); // Texteditor: «\n» als Zeilenumbruch
  b=b.indexOf('{link}')>=0?b.replace(/\{link\}/g,()=>url):b.replace(/\s+$/,'')+'\n\n'+url;
  return b.replace(/\n/g,'\r\n'); // RFC 6068: Zeilenumbrüche im Mailtext als CRLF
}
/** Unterzeile der Menüpunkte: erste Zeile der Vorlage («Guten Tag» / «Hallo zusammen»), passend zur Art der Umfrage */
function mailMenuGreet(){
  document.querySelectorAll('[data-mm-greet]').forEach(el=>{
    const box=el.closest('.mail-menu-list'),part=!!(box&&box.id==='mailMenuP');
    const type=part?((state.poll&&state.poll.type)||'date'):(state.pollType||'date');
    el.textContent=mailTpl(type,el.dataset.mmGreet).replace(/\\n/g,'\n').split('\n')[0].trim();
  });
  document.querySelectorAll('.mail-menu-list').forEach(l=>l.setAttribute('aria-label',t('mailMenuAria')));
}
let MM_OPEN=null;
function mailMenuToggle(btn,ev){if(MM_OPEN&&MM_OPEN.btn===btn){mailMenuClose(true);return;}mailMenuOpen(btn,0,!!(ev&&ev.detail>0));} // detail>0: mit Maus/Finger geöffnet
function mailMenuOpen(btn,focusIdx,byPointer){
  mailMenuClose(false);
  const list=$(btn.getAttribute('aria-controls'));if(!list)return;
  mailMenuGreet();
  list.classList.remove('up');list.classList.toggle('mm-ptr',!!byPointer);list.hidden=false;btn.setAttribute('aria-expanded','true');MM_OPEN={btn,list}; // 2.129.1: Fokusrahmen nur bei Tastaturbedienung
  const r=btn.getBoundingClientRect(),h=list.offsetHeight; // nach oben öffnen, wenn unten zu wenig Platz ist
  if(window.innerHeight-r.bottom<h+16&&r.top>h+16)list.classList.add('up');
  const items=list.querySelectorAll('[role="menuitem"]'),it=items[focusIdx<0?items.length-1:focusIdx|0];if(it)it.focus();
}
function mailMenuClose(focusBtn){
  if(!MM_OPEN)return;const {btn,list}=MM_OPEN;MM_OPEN=null;
  list.hidden=true;list.classList.remove('up');btn.setAttribute('aria-expanded','false');if(focusBtn)try{btn.focus();}catch(e){}
}
document.addEventListener('pointerdown',e=>{if(MM_OPEN&&!(e.target.closest&&e.target.closest('.mail-menu')))mailMenuClose(false);});
document.addEventListener('focusin',e=>{if(MM_OPEN&&!(e.target.closest&&e.target.closest('.mail-menu')))mailMenuClose(false);});
document.addEventListener('keydown',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('.mail-menu-btn');
  if(b&&!MM_OPEN&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();mailMenuOpen(b,e.key==='ArrowUp'?-1:0);return;}
  if(!MM_OPEN)return;
  MM_OPEN.list.classList.remove('mm-ptr');
  const items=[...MM_OPEN.list.querySelectorAll('[role="menuitem"]')],i=items.indexOf(document.activeElement),n=items.length;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();mailMenuClose(true);}
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const d=e.key==='ArrowDown'?1:-1;items[i<0?(d>0?0:n-1):(i+d+n)%n].focus();}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();items[e.key==='Home'?0:n-1].focus();}
  else if(e.key==='Tab')mailMenuClose(false);
},true);

/* ===================== Live-Vorschau beim Erstellen (seit 2.129.0) =====================
   Zeigt laufend die ECHTE Teilnehmeransicht der Umfrage, wie sie aus den aktuellen Eingaben entstünde: Titel, Beschreibung (formatiert), Ort/Dauer, alle Termine bzw.
   Optionen mit Uhrzeiten, Eintragungslisten aller Formate, Hinweise (Platzvergabe, verborgene Namen), Zusatzfragen, Anhang, Bezeichnung des Namensfelds, Logo und Farbe,
   Löschdatum. Dafür wird die Teilnehmeransicht (#viewPoll) während des Erstellens in die Vorschau verschoben und mit renderPoll() aus einem Umfrage-Objekt gezeichnet,
   das genau wie beim Erstellen gebaut und mit normalizePollData() normalisiert wird – so zeigt die Vorschau immer dieselbe Darstellung wie die echte Umfrage.
   NUR IM BROWSER: nichts wird verschlüsselt, gespeichert oder gesendet. In der Vorschau wirken nur Anzeige-Aktionen (Antippen Ja/Nein/Vielleicht, Zeilen und Spalten
   tauschen, Kompakte Ansicht); alles andere (Abstimmen, Druckvorschau, Anhang laden) zeigt einen Hinweis.
   Darstellung: breite Bildschirme rechts neben dem Formular (mitlaufend, verkleinert auf eine Desktop-Breite von TPREV_VW px), sonst unter dem Formular;
   «Vergrössern» zeigt die Vorschau in Seitenbreite (Esc/«Verkleinern» schliesst).
   BACKWARD COMPATIBILITY: keine Änderung an Umfragen, Antworten, Links, Verschlüsselung oder API. Ist eine echte Umfrage geladen, wird sie beim Verlassen der Vorschau
   unverändert zurückgesetzt. BROWSER-KOMPATIBILITAET: Verkleinern per transform (kein CSS-zoom, Firefox ESR); Messungen in equalizeMatrix() rechnen den Massstab heraus;
   ohne ResizeObserver Anpassung beim Ändern der Fenstergrösse. */
var TPREV={on:false,poll:null,sig:'',my:{},timer:0,max:false,anchor:null,saved:null,booted:false,fitQ:0,pinQ:0,lastW:0};
const TPREV_VW=820; // 2.129.1: 820 statt 900 – grössere Schrift in der Spalte, weiterhin Desktop-Darstellung (> 720 px)
function tprevPoll(){
  const type=state.pollType,v=id=>{const e=$(id);return e?String(e.value||'').trim():'';};
  let listConfig=null;
  if(type==='list'){
    const ed=parseSwissDate(v('eventDate'))||'',eed=parseSwissDate(v('eventEndDate'))||'',st=v('eventStart'),en=v('eventEnd');
    listConfig={format:state.listFormat,primary:[...state.listPrimary],secondary:[...state.listSecondary],includeNote:!!($('listIncludeNote')&&$('listIncludeNote').checked),
      event:{date:ed,start:validOptionalTime(st)?st:'',endDate:eed||ed,end:validOptionalTime(en)?en:'',location:v('eventLocation'),timezone:'Europe/Zurich'}};
  }
  const options=type==='text'?[...state.textOptions]:type==='date'?[...state.dates]:[];
  const title=v('fTitle');
  const raw={schemaVersion:3,title:title||t('proPrevTitle'),...rtDesc($('fDesc'),0),type,options:options.length||type==='list'?options:['-'],listConfig,
    ...(type==='date'?locDurPayload(formDur()||0):{}),requiredDecision:reqChosen(),allowMaybe:maybeChosen(),...slotPayload(),...(hideNamesChosen()?{hideNames:true}:{}),
    ...proPayload(true),...extPayload(),...nameLblPayload(),textAnswerMode:type==='text'?state.textAnswerMode:'choice',
    textOptionNumbers:type==='text'&&state.textAnswerMode==='text'?state.textOptions.map((_,i)=>!!state.textOptionNumbers[i]):[],...attPayload()};
  try{Object.assign(raw,mlPayload(mlSpecForm(options,listConfig),false));}catch(e){} // seit 2.148.0: Sprachen in der Vorschau (unvollständige Sprachen fehlen)
  let p;try{p=normalizePollData(raw);}catch(e){return null;}
  delete p._legacyTextModeMissing;
  if(!options.length&&type!=='list'){p.options=[];p.textOptionNumbers=[];}
  p.closed=false;p.expiresAt=Math.floor(Date.now()/1000)+(+v('fExpire')||548)*86400;
  p._tpNoTitle=!title;
  p._tpEmpty=type==='date'?(options.length?'':'tprevEmptyD'):type==='text'?(options.length?'':'tprevEmptyT'):
    (listConfig.format==='rsvp'?(listConfig.event.date?'':'tprevEmptyR'):(listConfig.primary.length?'':'tprevEmptyL'));
  return p;
}
function tprevHeader(b){
  const img=$('tPrevLogo'),br=$('tPrevBrand');if(!img||!br)return;
  const logo=b&&b.logo;img.hidden=!logo;br.hidden=!!logo;
  if(logo){img.src=logo;img.style.height=((b.size|0)||40)+'px';}else img.removeAttribute('src');
}
function tprevRender(){
  clearTimeout(TPREV.timer);TPREV.timer=0;if(!TPREV.on)return;
  const p=tprevPoll();if(!p)return;
  const sig=p.type+'\u0001'+p.textAnswerMode+'\u0001'+p.options.join('\u0002');if(sig!==TPREV.sig){TPREV.sig=sig;TPREV.my={};} // Antippen bleibt, solange die Optionen gleich sind
  // Seit 2.148.0: mehrsprachig – Vorschau in der gewählten Sprache (Sprachumschalter in der Vorschau, Standard = Hauptsprache)
  let fc=TPREV.flang;if(!mlPollOn(p)||!p.langs.some(x=>x.c===fc))fc=mlPollOn(p)?p.langs[0].c:null;
  const pl=fc?mlLoc(p,fc):p;
  TPREV.poll=pl;state.pollAll=p;state.flang=fc;
  state.poll=pl;state.votes=[];state.admin=null;state.id=null;state.key=null;state.keyB64=null;state.nsPriv=null;
  state.editVoteId=null;state.editDraft=null;state.myChoices=TPREV.my;state.filters={name:'',option:'all',vote:'all'};
  const pg=$('tPrevPage'),em=$('tPrevEmpty');
  try{renderPoll();}catch(e){}
  {const ti=$('pollTitle');if(ti)ti.classList.toggle('tprev-ph',!!p._tpNoTitle);}
  if(em){em.hidden=!p._tpEmpty;em.textContent=p._tpEmpty?t(p._tpEmpty):'';const ph=document.querySelector('#viewPoll .poll-head');if(ph&&ph.nextElementSibling!==em)ph.after(em);} // Hinweis direkt unter Titel und Beschreibung
  if(pg)pg.classList.toggle('is-empty',!!p._tpEmpty);
  const dl=$('attDl');if(dl)dl.onclick=tprevBlocked;
  tprevFit(true);tprevPin();
}
function tprevQueue(){if(!TPREV.on)return;clearTimeout(TPREV.timer);TPREV.timer=setTimeout(tprevRender,120);}
function tprevBlocked(e){if(e&&e.preventDefault)e.preventDefault();toast(t('tprevBlocked'));}
/** true = Aktion in der Vorschau abgefangen */
function tprevGuard(el){
  if(!TPREV.on||!el.closest('#tPrevSlot'))return false;
  if(['cycle','transpose','compact'].includes(el.dataset.act))return false;
  tprevBlocked();return true;
}
/** Massstab und Höhe der Vorschau (verkleinerte Desktop-Ansicht in schmaler Spalte, sonst 1:1) */
function tprevFit(eq){
  const st=$('tPrevStage'),pg=$('tPrevPage');if(!st||!pg||!TPREV.on)return;
  const W=st.clientWidth;if(!W)return;
  const mob=!!(window.matchMedia&&matchMedia('(max-width:720px)').matches);
  const s=!TPREV.max&&!mob&&W<TPREV_VW?W/TPREV_VW:1;
  pg.style.width=s<1?TPREV_VW+'px':'';
  pg.style.transform=s<1?'scale('+s.toFixed(4)+')':'';
  st.classList.toggle('is-scaled',s<1);
  if(TPREV.max){ // wie die Umfrageseite (fitPollWidth): mindestens Startseitenbreite, bei breiter Tabelle bis zur Fensterbreite
    const m=$('matrix'),a=$('tPrev'),pad=a?(parseFloat(getComputedStyle(a).paddingLeft)||0)*2:0,avail=(a?a.clientWidth:window.innerWidth)-pad;
    const need=m&&!pg.classList.contains('is-empty')?m.offsetWidth+56:0;st.style.maxWidth=Math.max(320,Math.min(avail,Math.max(1040,need)))+'px';
  }else st.style.removeProperty('max-width');
  st.style.height=s<1?Math.ceil(pg.offsetHeight*s)+'px':'';
  if(eq||W!==TPREV.lastW){TPREV.lastW=W;equalizeMatrix();st.style.height=s<1?Math.ceil(pg.offsetHeight*s)+'px':'';}
}
/** Breite Bildschirme: Vorschau läuft beim Scrollen mit (wie position:sticky), ausgerichtet an der rechten Spalte #tPrevCol; endet mit dem Formular. */
const TPREV_STICKY=!!(window.CSS&&CSS.supports&&CSS.supports('overflow-x','clip')); // seit 2.129.1: Browser führt die Vorschau selbst (position:sticky), Skript-Ausrichtung nur noch als Rückfall
function tprevPin(){
  const a=$('tPrev'),col=$('tPrevCol');if(!a||!col)return;
  if(TPREV_STICKY&&!a.classList.contains('is-pinned'))return;
  const side=!TPREV_STICKY&&TPREV.on&&!TPREV.max&&col.offsetParent!==null&&col.offsetWidth>0;
  if(!side){if(a.classList.contains('is-pinned')){['position','top','left','width','maxHeight'].forEach(k=>{a.style[k]='';});a.classList.remove('is-pinned');}return;}
  const r=col.getBoundingClientRect(),gap=16,vh=window.innerHeight||document.documentElement.clientHeight;
  const h=Math.min(a.scrollHeight,vh-2*gap);
  const top=Math.min(Math.max(gap,r.top),r.bottom-h);
  a.classList.add('is-pinned');a.style.position='fixed';a.style.left=Math.round(r.left)+'px';a.style.width=Math.round(r.width)+'px';
  a.style.top=Math.round(top)+'px';a.style.maxHeight=Math.max(160,Math.round(vh-Math.max(top,gap)-gap))+'px';
}
function tprevPinQ(){if(TPREV.pinQ)return;TPREV.pinQ=requestAnimationFrame(()=>{TPREV.pinQ=0;tprevPin();});}
function tprevFitQ(){if(TPREV.fitQ)return;TPREV.fitQ=requestAnimationFrame(()=>{TPREV.fitQ=0;tprevFit(false);tprevPin();});}
function tprevMax(on){
  on=!!on;const a=$('tPrev'),b=$('tPrevMax'),tx=$('tPrevMaxT');if(!a||TPREV.max===on)return;
  TPREV.max=on;a.classList.toggle('is-max',on);document.documentElement.classList.toggle('tprev-lock',on);
  if(on){a.setAttribute('role','dialog');a.setAttribute('aria-modal','true');a.setAttribute('aria-label',t('tprevDlg'));}
  else{a.removeAttribute('role');a.removeAttribute('aria-modal');a.removeAttribute('aria-label');}
  if(tx){tx.dataset.i=on?'tprevMin':'tprevMax';tx.textContent=t(tx.dataset.i);}
  const ic=b&&b.querySelector('.tsi');if(ic){ic.classList.toggle('tsi-expand',!on);ic.classList.toggle('tsi-shrink',on);}
  tprevPin();if(TPREV.on){tprevFit(true);}
  if(b){try{b.focus({preventScroll:true});}catch(e){b.focus();}}
  if(on)a.scrollTop=0;else if(b&&b.scrollIntoView&&window.matchMedia&&!matchMedia('(min-width:1280px)').matches)b.scrollIntoView({block:'nearest'});
}
function tprevBoot(){
  if(TPREV.booted)return;TPREV.booted=true;
  const main=document.querySelector('#viewCreate .tc-main');
  const onEdit=e=>{if(TPREV.on&&e.target&&e.target.closest&&e.target.closest('#viewCreate .tc-main'))tprevQueue();};
  document.addEventListener('input',onEdit);document.addEventListener('change',onEdit);
  // Programmatische Änderungen (Termin-Chips, Optionen, Listeneinträge, Umschalten der Art, Entwürfe/Vorlagen laden) ändern das Formular-DOM
  if(main&&window.MutationObserver)new MutationObserver(()=>tprevQueue()).observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  if(window.ResizeObserver){const ro=new ResizeObserver(()=>tprevFitQ());const st=$('tPrevStage'),pg=$('tPrevPage');if(st)ro.observe(st);if(pg)ro.observe(pg);const cl=$('tPrevCol');if(cl)ro.observe(cl);}
  window.addEventListener('resize',tprevFitQ);if(!TPREV_STICKY)window.addEventListener('scroll',tprevPinQ,{passive:true});
  const b=$('tPrevMax');if(b)b.addEventListener('click',()=>tprevMax(!TPREV.max));
  document.addEventListener('keydown',e=>{
    if(!TPREV.max)return;
    if(e.key==='Escape'&&!MM_OPEN){e.preventDefault();tprevMax(false);return;}
    if(e.key==='Tab'){ // Fokus bleibt in der vergrösserten Vorschau
      const a=$('tPrev'),f=[...a.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);
      if(!f.length)return;const first=f[0],last=f[f.length-1];
      if(!a.contains(document.activeElement)){e.preventDefault();first.focus();}
      else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
}
function tprevStart(){
  const vp=$('viewPoll'),slot=$('tPrevSlot');if(!vp||!slot)return;
  if(TPREV.on){vp.hidden=false;tprevQueue();return;} // show('viewCreate') erneut (z. B. Entwurf weiterbearbeiten): show() hat #viewPoll ausgeblendet
  // Eine bereits geladene echte Umfrage (gleiche Seite) wird gesichert und beim Verlassen der Vorschau unverändert zurückgesetzt.
  TPREV.saved=state.poll?{poll:state.poll,pollAll:state.pollAll,flang:state.flang,votes:state.votes,admin:state.admin,id:state.id,key:state.key,keyB64:state.keyB64,nsPriv:state.nsPriv,myChoices:state.myChoices,filters:state.filters}:null;
  if(!TPREV.anchor){TPREV.anchor=document.createComment('viewPoll');vp.parentNode.insertBefore(TPREV.anchor,vp);}
  slot.appendChild(vp);vp.hidden=false;vp.classList.add('in-tprev');
  TPREV.on=true;tprevBoot();tprevRender();
}
function tprevStop(){
  if(!TPREV.on)return;
  tprevMax(false);TPREV.on=false;clearTimeout(TPREV.timer);TPREV.timer=0;tprevPin();
  const vp=$('viewPoll'),pg=$('tPrevPage');
  if(vp&&TPREV.anchor&&TPREV.anchor.parentNode)TPREV.anchor.parentNode.insertBefore(vp,TPREV.anchor.nextSibling);
  if(vp){vp.classList.remove('in-tprev');if(state.poll===TPREV.poll){vp.classList.remove('branded');brandVars(vp,'');}}
  if(pg)brandVars(pg,'');
  {const em=$('tPrevEmpty');if(em&&pg){em.hidden=true;pg.insertBefore(em,$('tPrevSlot'));}} // Hinweis «Noch keine Termine» zurück in die Vorschau (nie in der echten Umfrage)
  if(state.poll===TPREV.poll){ // nur die Vorschau-Daten verwerfen; eine inzwischen gesetzte echte Umfrage (z. B. Beispiel der Einführung) bleibt
    const s0=TPREV.saved;
    if(s0)Object.assign(state,s0);else{state.poll=null;state.pollAll=null;state.flang=null;state.votes=[];state.admin=null;state.id=null;state.key=null;state.keyB64=null;state.nsPriv=null;state.myChoices={};state.filters={name:'',option:'all',vote:'all'};}
  }
  TPREV.saved=null;TPREV.poll=null;TPREV.sig='';TPREV.my={};
}



/* ===================== Mehrsprachige Terminsuche (seit 2.148.0) =====================
   Gleiche Funktionsweise wie die mehrsprachige Umfrage (survey.js, seit 2.146.0): Eine Terminsuche, Freitext-Abstimmung oder Eintragungsliste
   kann in 2 bis 6 Sprachen erstellt werden. Die erste Sprache ist die Hauptsprache. Für alle kostenlos.
   Datenmodell (alles additiv, im verschlüsselten Umfrageblock):
   - langs = [{c,n}] wie bei den Umfragen. Systemsprachen de, ch, fr, it, rm, en. Eigene Sprachen erhalten den Code «x-<name>».
   - Die Texte der Hauptsprache stehen wie bisher in title, desc, location, options, listConfig.primary/secondary, listConfig.event.location,
     extraFields[].label und nameLabel.
   - Übersetzungen in tr[c] = {title, desc, descFmt, location, nameLabel, evLoc, opts:[…], pri:[…], sec:[…], ext:{<Zusatzfrage-ID>:Text}}.
     opts/pri/sec stehen an der GESPEICHERTEN Position der Option bzw. des Listeneintrags (wie die Stimmen, vgl. optOrder/pOrder/sOrder).
     Termine und Daten werden nicht übersetzt (Anzeige folgt der Oberflächensprache).
   - Stimmen verweisen nur auf Positionen. Darum entsteht die Auswertung immer in der Hauptsprache. Eine Stimme speichert zusätzlich
     die gewählte Sprache (additives Feld «l» im verschlüsselten Antwortblock).
   - Sprache im Teilnahme-Link: #<Schlüssel>..<Code> (zweiter Teil leer). Abweichung zur Umfrage (#<Schlüssel>.<Code>): Bei Terminsuchen ist der
     zweite Teil der Admin-Token (#<Schlüssel>.<Token>). Ältere Programmstände lesen den leeren Teil als «kein Token» und öffnen den Link
     als Teilnahme-Link in der Hauptsprache. Ohne Code wählen Teilnehmende die Sprache zuerst. Der Admin-Link zeigt immer die Hauptsprache.
   BACKWARD COMPATIBILITY: Fehlt «langs» (alle bisherigen Terminsuchen), ist alles einsprachig wie bisher. Einsprachige Terminsuchen speichern
   kein neues Feld. LEGACY NORMALIZATION: mlNormP() verwirft defekte Sprachen und Übersetzungen einzeln, nie die ganze Terminsuche. */
Object.assign(I18N.de,{"lgTaken":"bereits gewählt","lgTitle":"Mehrsprachige Terminsuche","lgHint":"Erstelle deine Terminsuche in mehreren Sprachen. Zu jedem Text erscheint ein Feld pro Sprache. Die Auswertung erfolgt in der Hauptsprache.","lgCount":"Anzahl Sprachen","lgCount1":"1 (nur eine Sprache)","lgMain":"Hauptsprache","lgLangN":"Sprache {n}","lgPick":"Bitte wählen","lgOther":"Andere Sprache …","lgName":"Name der Sprache","lgNamePh":"z. B. Español","lgRecog":"Erkannt: {l}","lgDup":"Diese Sprache ist bereits gewählt.","errLgLang":"Bitte wähle für jede Sprache eine Sprache aus oder gib ihren Namen ein.","lgFallback":"Bleibt eine Übersetzung leer, sehen Teilnehmende den Text der Hauptsprache.","lgLinksH":"Teilnahme-Links je Sprache","lgLinkAll":"Alle Sprachen (mit Sprachwahl)","lgPickHint":"Bitte wähle die Sprache für diese Terminsuche.","lgSwitch":"Sprache","lgTrH":"Übersetzungen","xSheetAll":"Gesamt","xLang":"Sprache"});
Object.assign(I18N.ch,{"lgTaken":"scho gwählt","lgTitle":"Mehrsprachigi Terminsuechi","lgHint":"Erstell dini Terminsuechi i mehrere Sprache. Zu jedem Text gits es Feld pro Sprach. D Uswärtig lauft i de Hauptsprach.","lgCount":"Aazahl Sprache","lgCount1":"1 (nur ei Sprach)","lgMain":"Hauptsprach","lgLangN":"Sprach {n}","lgPick":"Bitte wähle","lgOther":"Anderi Sprach …","lgName":"Name vo de Sprach","lgNamePh":"z. B. Español","lgRecog":"Erkannt: {l}","lgDup":"Die Sprach isch scho gwählt.","errLgLang":"Bitte wähl für jedi Sprach e Sprach us oder gib ihre Name ii.","lgFallback":"Blibt e Übersetzig leer, gsehnd Teilnehmendi de Text vo de Hauptsprach.","lgLinksH":"Teilnahme-Links pro Sprach","lgLinkAll":"Alli Sprache (mit Sprachwahl)","lgPickHint":"Bitte wähl d Sprach für die Terminsuechi.","lgSwitch":"Sprach","lgTrH":"Übersetzige","xSheetAll":"Gesamt","xLang":"Sprach"});
const tv=(k,o)=>{let s=String(t(k));if(o)for(const a of Object.keys(o))s=s.split('{'+a+'}').join(String(o[a]));return s;};
const ML_MAX=6,ML_CODE_RE=/^[a-z][a-z0-9-]{1,15}$/;
const ML_SYS=['de','ch','fr','it','rm','en'];
const ML_NATIVE={de:'Deutsch',ch:'Schwiizerdütsch',fr:'Français',it:'Italiano',rm:'Rumantsch',en:'English'};
const ML_CODE={de:'DE',ch:'CH-DE',fr:'FR',it:'IT',rm:'RM',en:'EN'};
/* Oberflächensprache und Domain je Sprache. Rumantsch hat keine eigene Oberfläche und Domain (terminsuche.ch, Oberfläche Deutsch). */
const ML_UI_OF={de:'de',ch:'ch',fr:'fr',it:'it',en:'en',rm:'de'};
const ML_HTML={de:'de',ch:'de-CH',fr:'fr-CH',it:'it-CH',rm:'rm',en:'en'};
const ML_GUESS={de:['de','deu','ger','deutsch','german','allemand','tedesco','hochdeutsch','standarddeutsch'],
  ch:['ch','chde','dech','gsw','schweizerdeutsch','schwiizerdutsch','schwizerdutsch','schwyzerdutsch','swissgerman','suisseallemand','svizzerotedesco'],
  fr:['fr','fra','fre','franzosisch','franzoesisch','francais','french','francese'],
  it:['it','ita','italienisch','italiano','italian','italien'],
  rm:['rm','roh','rumantsch','rumauntsch','rumantschgrischun','romanisch','ratoromanisch','raetoromanisch','romansh','romanche','romancio'],
  en:['en','eng','englisch','english','anglais','inglese']};
function mlNormTxt(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z]/g,'');}
function mlGuess(s){const n=mlNormTxt(s);if(!n)return '';for(const c of ML_SYS)if(ML_GUESS[c].includes(n))return c;return '';}
function mlCustomCode(name,used){const b='x-'+(mlNormTxt(name).slice(0,10)||'lang');let c=b,k=2;while(used.includes(c))c=b+'-'+(k++);return c;}
const mlName=l=>l?(l.n||ML_NATIVE[l.c]||l.c||''):'';
const mlSysName=c=>ML_NATIVE[c]+' ('+ML_CODE[c]+')';
const mlStr=(v,m)=>typeof v==='string'&&v.trim()?v.trim().slice(0,m):'';
const mlPollOn=p=>!!(p&&Array.isArray(p.langs)&&p.langs.length>1);
const ML_TR_STR={title:120,desc:1500,location:160,nameLabel:40,evLoc:160};

/* LEGACY NORMALIZATION (aus normalizePollData): Sprachen und Übersetzungen prüfen. Ohne gültige Sprachliste (mindestens 2) = einsprachig. */
function mlNormP(p){
  const seen=new Set(),L=[];
  if(Array.isArray(p.langs))p.langs.forEach(x=>{
    if(L.length>=ML_MAX||!x||typeof x!=='object'||typeof x.c!=='string'||!ML_CODE_RE.test(x.c)||seen.has(x.c))return;
    seen.add(x.c);L.push({c:x.c,n:typeof x.n==='string'&&x.n.trim()?x.n.trim().slice(0,40):(ML_NATIVE[x.c]||x.c)});
  });
  if(L.length<2){delete p.langs;delete p.tr;return;}
  p.langs=L;
  const src=p.tr&&typeof p.tr==='object'&&!Array.isArray(p.tr)?p.tr:{},out={};
  const arr=(a,n,m)=>{if(!Array.isArray(a))return null;const r=Array.from({length:Math.min(a.length,n)},(_,i)=>mlStr(a[i],m));return r.some(Boolean)?r:null;};
  const cfg=p.type==='list'&&p.listConfig?p.listConfig:null,xf=Array.isArray(p.extraFields)?p.extraFields:[];
  L.slice(1).forEach(l=>{
    const v=src[l.c];if(!v||typeof v!=='object'||Array.isArray(v))return;const o={};
    Object.keys(ML_TR_STR).forEach(k=>{const s=mlStr(v[k],ML_TR_STR[k]);if(s)o[k]=s;});
    if(o.desc&&v.descFmt!==undefined){const x=RT?RT.clean(v.descFmt,o.desc):null;if(x)o.descFmt=x;}
    if(p.type==='text'){const a=arr(v.opts,p._sLen,300);if(a)o.opts=a;}
    if(cfg){const a=arr(v.pri,cfg.primary.length,120);if(a)o.pri=a;const b=arr(v.sec,cfg.secondary.length,120);if(b)o.sec=b;}
    if(v.ext&&typeof v.ext==='object'&&!Array.isArray(v.ext)){const e={};xf.forEach(f=>{const s=mlStr(v.ext[f.id],60);if(s)e[f.id]=s;});if(Object.keys(e).length)o.ext=e;}
    if(Object.keys(o).length)out[l.c]=o;
  });
  if(Object.keys(out).length)p.tr=out;else delete p.tr;
}
/* Terminsuche in der Sprache c (flache Kopie, Laufzeitfelder bleiben). Leere Übersetzungen = Text der Hauptsprache. */
function mlLoc(p,c){
  if(!mlPollOn(p)||!c||c===p.langs[0].c||!p.tr||!p.tr[c])return p;
  const x=p.tr[c],g=Object.assign({},p);
  if(x.title)g.title=x.title;
  if(x.desc){g.desc=x.desc;if(x.descFmt)g.descFmt=x.descFmt;else delete g.descFmt;}
  if(x.location&&p.type==='date')g.location=x.location;
  if(x.nameLabel&&p.nameLabel)g.nameLabel=x.nameLabel;
  if(p.type==='text'&&x.opts)g.options=p.options.map((o,i)=>x.opts[p._ord?p._ord[i]:i]||o);
  if(p.type==='list'&&p.listConfig){
    const c0=p.listConfig,cfg=Object.assign({},c0);
    if(x.pri)cfg.primary=c0.primary.map((o,i)=>x.pri[c0._pi?c0._pi[i]:i]||o);
    if(x.sec)cfg.secondary=c0.secondary.map((o,j)=>x.sec[c0._si?c0._si[j]:j]||o);
    if(x.evLoc&&c0.event)cfg.event=Object.assign({},c0.event,{location:x.evLoc});
    g.listConfig=cfg;
  }
  if(x.ext&&Array.isArray(p.extraFields))g.extraFields=p.extraFields.map(f=>x.ext[f.id]?Object.assign({},f,{label:x.ext[f.id]}):f);
  return g;
}
/* Link-Basis einer Sprache (wie pollBase): Systemsprachen auf ihrer Domain bzw. mit Sprachpräfix, eigene Sprachen = Basis der Hauptsprache */
function mlBase(c){
  const u=ML_UI_OF[c];if(!u)return null;
  if(TSU.domains&&TSU.domains[u])return TSU.domains[u]+'/';
  if(TSU.rootUrl)return TSU.rootUrl+(u==='de'?'':u+'/');
  return null;
}
function mlUrl(id,L,c){return (mlBase(c)||mlBase(L[0].c)||pollBase())+'?p='+id;}
/* Alle Teilnahme-Links: erster Eintrag (c='') = Link für alle Sprachen mit Sprachwahl */
function mlLinks(id,kB,L){
  if(!Array.isArray(L)||L.length<2||!id||!kB)return [];
  return [{c:'',n:'',url:mlUrl(id,L,L[0].c)+'#'+kB}].concat(L.map(l=>({c:l.c,n:l.n,url:mlUrl(id,L,l.c)+'#'+kB+'..'+l.c})));
}
function mlLinksHtml(links,pre){
  if(!links.length)return '';
  return '<div class="ml-links"><strong>'+esc(t('lgLinksH'))+'</strong>'+links.map((x,k)=>{const id=pre+k;
    return '<div class="ml-link"><label class="ml-tag'+(x.c?'':' ml-tag-all')+'" for="'+id+'">'+esc(x.c?x.n:t('lgLinkAll'))+'</label>'+
      '<div class="part-link-row"><input id="'+id+'" type="text" readonly value="'+esc(x.url)+'"><button class="btn btn-sm" type="button" data-mlcopy="'+id+'">'+esc(t('copyBtn'))+'</button></div></div>';}).join('')+'</div>';
}
function mlLinksRender(boxId,pre){
  const box=$(boxId);if(!box)return;
  const p=state.pollAll,on=mlPollOn(p)&&!!state.id&&!!state.keyB64;
  box.innerHTML=on?mlLinksHtml(mlLinks(state.id,state.keyB64,p.langs),pre):'';box.hidden=!on;
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-mlcopy]');if(!b)return;const inp=$(b.dataset.mlcopy);if(!inp)return;
  navigator.clipboard.writeText(inp.value).then(()=>toast(t('copied')),()=>{inp.select();toast(inp.value);});
});
document.addEventListener('focusin',e=>{if(e.target&&e.target.matches&&e.target.matches('.ml-link input'))e.target.select();});

/* ---------- Editor ----------
   Laufzeitzustand state.ml: langs [{c,n,other?}] und tr[Schlüssel] = {title,desc,descFmt,location,evLoc,nameLabel, opt:Map, pri:Map, sec:Map, ext:{Zeile:Text}}.
   Schlüssel = Sprachcode oder «_<Platz>», solange noch keine Sprache gewählt ist. Optionen und Listeneinträge sind nach ihrem Text abgelegt (Map),
   weil Chips nur hinzugefügt und entfernt werden. Entwürfe/Vorlagen speichern die Übersetzungen als Listen in derselben Reihenfolge wie die Einträge. */
state.ml={langs:null,tr:{}};
const mlOn=()=>!!(state.ml.langs&&state.ml.langs.length>1);
const mlKey=(l,s)=>l.c||('_'+s);
const mlKeys=()=>state.ml.langs.slice(1).map((l,j)=>mlKey(l,j+1));
const mlLbl=s=>{const l=state.ml.langs[s];return mlName(l)||tv('lgLangN',{n:s+1});};
let ML_ID=0;
function mlTrO(k){const T=state.ml.tr;if(!T[k]||typeof T[k]!=='object')T[k]={};const o=T[k];['opt','pri','sec'].forEach(f=>{if(!(o[f] instanceof Map))o[f]=new Map();});if(!o.ext||typeof o.ext!=='object')o.ext={};return o;}
function mlItemGet(k,kind,v){const o=state.ml.tr[k];if(!o)return '';const x=kind==='ext'?(o.ext&&o.ext[v]):(o[kind] instanceof Map?o[kind].get(v):'');return typeof x==='string'?x:'';}
function mlRename(a,b){if(a===b)return;const T=state.ml.tr;if(Object.prototype.hasOwnProperty.call(T,a)){if(!T[b])T[b]=T[a];delete T[a];}}
function mlReset(){state.ml={langs:null,tr:{}};mlRender();}
/* Felder der Zusatzsprachen unter einem Feld der Hauptsprache */
function mlX(f,max,area,label){
  if(!mlOn())return '';
  return '<div class="ml-xs">'+mlKeys().map((k,j)=>{const id='mlx'+(++ML_ID),o=state.ml.tr[k],v=o&&typeof o[f]==='string'?o[f]:'',aria=label?' aria-label="'+esc(label+' ('+mlLbl(j+1)+')')+'"':'';
    return '<div class="ml-x"><label class="ml-tag" for="'+id+'">'+esc(mlLbl(j+1))+'</label>'+
      (area?'<textarea id="'+id+'" data-mlf="'+f+'" data-tl="'+esc(k)+'" maxlength="'+max+'" rows="2"'+aria+'>'+esc(v)+'</textarea>':
        '<input type="text" id="'+id+'" data-mlf="'+f+'" data-tl="'+esc(k)+'" maxlength="'+max+'" autocomplete="off" value="'+esc(v)+'"'+aria+'>')+'</div>';}).join('')+'</div>';
}
/* Übersetzungen der Chips (Antwortmöglichkeiten, Listeneinträge) und der Zusatzfragen: je Eintrag der Text der Hauptsprache und ein Feld je Zusatzsprache */
function mlItemsHtml(kind,items,max){
  if(!mlOn()||!items.length)return '';
  return '<div class="ml-items"><span class="ml-items-h">'+esc(t('lgTrH'))+'</span>'+items.map(it=>'<div class="ml-item"><div class="ml-item-m"><span class="ml-tag ml-tag-main">'+esc(mlLbl(0))+'</span><span class="ml-item-t">'+esc(it.label)+'</span></div>'+
    '<div class="ml-xs">'+mlKeys().map((k,j)=>{const id='mlx'+(++ML_ID);
      return '<div class="ml-x"><label class="ml-tag" for="'+id+'">'+esc(mlLbl(j+1))+'</label><input type="text" id="'+id+'" data-mlk="'+kind+'" data-mlv="'+esc(it.v)+'" data-tl="'+esc(k)+'" maxlength="'+max+'" autocomplete="off" value="'+esc(mlItemGet(k,kind,it.v))+'" aria-label="'+esc(it.label+' ('+mlLbl(j+1)+')')+'"></div>';}).join('')+'</div></div>').join('')+'</div>';
}
const mlListText=side=>side==='pri'?(state.listFormat==='textDate'||state.listFormat==='textOnly'):state.listFormat==='dateText';
function mlExtRows(){const r=[];document.querySelectorAll('#extRows [data-ext]').forEach(el=>{const label=el.value.trim().slice(0,60);if(label)r.push({r:+el.dataset.ext,label});});return r;}
function mlItems(){
  const put=(id,html)=>{const b=$(id);if(!b)return;b.innerHTML=html;b.hidden=!html;};
  put('mlXOpts',mlItemsHtml('opt',state.textOptions.map(v=>({v,label:v})),300));
  put('mlXPri',mlListText('pri')?mlItemsHtml('pri',state.listPrimary.map(v=>({v,label:v})),120):'');
  put('mlXSec',mlListText('sec')?mlItemsHtml('sec',state.listSecondary.map(v=>({v,label:v})),120):'');
  put('mlXExt',mlItemsHtml('ext',mlExtRows().map(x=>({v:String(x.r),label:x.label})),60));
}
/* Bereich «Mehrsprachige Terminsuche» (gleich wie bei den Umfragen) */
function mlRender(){
  const sel=$('mlCount'),box=$('mlRows');if(!sel||!box)return;
  const L=state.ml.langs,n=mlOn()?L.length:1;
  if(!sel.options.length||sel.dataset.l!==lang){sel.dataset.l=lang;let h='';for(let k=1;k<=ML_MAX;k++)h+='<option value="'+k+'">'+esc(k===1?t('lgCount1'):String(k))+'</option>';sel.innerHTML=h;}
  sel.value=String(n);
  if(n<2){box.innerHTML='';box.hidden=true;}else{
    box.hidden=false;
    box.innerHTML='<p class="hint ml-fallback">'+esc(t('lgFallback'))+'</p>'+L.map((l,s)=>{
      const sys=ML_SYS.includes(l.c),cust=!!l.c&&!sys||l.other===true,used=L.filter((x,k)=>k!==s).map(x=>x.c); // in anderen Plätzen gewählte Sprachen: nicht wählbar (disabled)
      return '<div class="ml-row" data-s="'+s+'"><span class="ml-num" aria-hidden="true">'+(s+1)+'</span>'+
        '<div class="field"><label for="mlSel'+s+'">'+esc(s===0?t('lgMain'):tv('lgLangN',{n:s+1}))+'</label>'+
        '<select id="mlSel'+s+'" data-mls="'+s+'"><option value="">'+esc(t('lgPick'))+'</option>'+ML_SYS.map(c=>'<option value="'+c+'"'+(l.c===c?' selected':used.includes(c)?' disabled':'')+'>'+esc(mlSysName(c)+(l.c!==c&&used.includes(c)?' · '+t('lgTaken'):''))+'</option>').join('')+
        '<option value="*"'+(cust?' selected':'')+'>'+esc(t('lgOther'))+'</option></select></div>'+
        '<div class="field ml-name"'+(cust?'':' hidden')+'><label for="mlName'+s+'">'+esc(t('lgName'))+'</label><input type="text" id="mlName'+s+'" data-mln="'+s+'" maxlength="40" autocomplete="off" placeholder="'+esc(t('lgNamePh'))+'" value="'+esc(cust?l.n:'')+'"></div></div>';
    }).join('');
  }
  mlHead();
}
/* Kennzeichnungen und Zusatzfelder bei Titel, Beschreibung, Standort, Veranstaltungsort und Namensfeld */
function mlHead(){
  const on=mlOn();
  ['mlTagTitle','mlTagDesc','mlTagLoc','mlTagEvLoc','mlTagName'].forEach(id=>{const x=$(id);if(x){x.hidden=!on;x.textContent=on?mlLbl(0):'';}});
  const put=(id,f,max,area,lk)=>{const box=$(id);if(!box)return;box.innerHTML=on?mlX(f,max,area,lk?String(t(lk)).replace(/\s*[*(].*$/,''):''):'';box.hidden=!on;};
  put('mlXTitle','title',120,false,'fTitle');put('mlXDesc','desc',1500,true,'fDesc');put('mlXLoc','location',160,false,'fLocation');
  put('mlXEvLoc','evLoc',160,false,'eventLocation');put('mlXName','nameLabel',40,false,'nameTitle');
  if(on&&RT){const b=$('mlXDesc');if(b)b.querySelectorAll('textarea[data-mlf=desc]').forEach(ta=>{RT.enhance(ta,{t});const o=state.ml.tr[ta.dataset.tl];RT.set(ta,o&&typeof o.desc==='string'?o.desc:'',o&&o.descFmt||null);});}
  mlItems();
}
function mlSetSlot(s,c,n){
  const L=state.ml.langs,l=L[s];if(!l)return false;
  if(c&&L.some((x,k)=>k!==s&&x.c===c)){toast(t('lgDup'));return false;}
  const old=s>0?mlKey(l,s):'';l.c=c;l.n=n;
  if(s>0)mlRename(old,mlKey(l,s));
  return true;
}
function mlWire(){
  const p=$('mlPanel');if(!p||p.dataset.w)return;p.dataset.w='1';
  p.addEventListener('change',e=>{
    const el=e.target,M=state.ml;
    if(el.id==='mlCount'){
      const n=Math.min(ML_MAX,Math.max(1,+el.value||1));
      if(n<2){if(M.langs)M.langs=M.langs.slice(0,1);}
      else{if(!Array.isArray(M.langs)||!M.langs.length)M.langs=[{c:lang,n:ML_NATIVE[lang]||''}];while(M.langs.length<n)M.langs.push({c:'',n:''});M.langs=M.langs.slice(0,n);}
      if(M.langs&&M.langs.length<2)M.langs=null;
      mlRender();const x=$('mlCount');if(x)x.focus();return;
    }
    if(el.dataset.mls!==undefined){
      const s=+el.dataset.mls,l=M.langs&&M.langs[s];if(!l)return;
      if(el.value==='*'){l.other=true;if(ML_SYS.includes(l.c))mlSetSlot(s,'','');}
      else{delete l.other;if(!mlSetSlot(s,el.value,el.value?ML_NATIVE[el.value]:'')){mlRender();return;}}
      mlRender();const f=el.value==='*'?$('mlName'+s):$('mlSel'+s);if(f)f.focus();return;
    }
    if(el.dataset.mln!==undefined){ // Freitext: bekannte Systemsprache erkennen, sonst eigene Sprache
      const s=+el.dataset.mln,l=M.langs&&M.langs[s];if(!l)return;const v=el.value.trim().slice(0,40),g=mlGuess(v);
      if(g){if(mlSetSlot(s,g,ML_NATIVE[g])){delete l.other;toast(tv('lgRecog',{l:mlSysName(g)}));}}
      else if(v){const used=M.langs.filter((x,k)=>k!==s).map(x=>x.c);const c=l.c&&!ML_SYS.includes(l.c)&&mlNormTxt(l.n)===mlNormTxt(v)?l.c:mlCustomCode(v,used);mlSetSlot(s,c,v);l.other=true;}
      else{mlSetSlot(s,'','');l.other=true;}
      mlRender();const sel=$(g?'mlSel'+s:'mlName'+s);if(sel)sel.focus();
    }
  });
  p.addEventListener('input',e=>{const el=e.target;if(el.dataset.mln!==undefined){const l=state.ml.langs&&state.ml.langs[+el.dataset.mln];if(l&&l.c&&!ML_SYS.includes(l.c))l.n=el.value.slice(0,40);}});
  const vc=$('viewCreate');
  if(vc)vc.addEventListener('input',e=>{
    const el=e.target;if(!el||!el.dataset)return;
    if(el.matches&&el.matches('#extRows [data-ext]')){clearTimeout(mlWire.q);mlWire.q=setTimeout(mlItems,250);return;} // Zusatzfrage der Hauptsprache geändert
    if(!el.dataset.tl)return;const o=mlTrO(el.dataset.tl);
    if(el.dataset.mlf){o[el.dataset.mlf]=el.value;if(el.dataset.mlf==='desc'){const fm=RT?RT.get(el):null;if(fm)o.descFmt=fm;else delete o.descFmt;}}
    else if(el.dataset.mlk==='ext')o.ext[el.dataset.mlv]=el.value;
    else if(el.dataset.mlk)o[el.dataset.mlk].set(el.dataset.mlv,el.value);
  });
}
/* Sprachliste beim Erstellen/Speichern (wirft verständliche Fehler) */
function mlOutLangs(){
  if(!mlOn())return null;
  const L=state.ml.langs;
  if(L.some(l=>!l.c||!ML_CODE_RE.test(l.c)||(!ML_SYS.includes(l.c)&&!String(l.n||'').trim())))throw new Error(t('errLgLang'));
  if(new Set(L.map(l=>l.c)).size!==L.length)throw new Error(t('lgDup'));
  return L.map(l=>({c:l.c,n:ML_SYS.includes(l.c)?ML_NATIVE[l.c]:String(l.n).trim().slice(0,40)}));
}
/* Gespeicherte Form {langs,tr}. spec: {type, fmt, opts/pri/sec:{st (gespeicherte Liste), act (Set aktiver Positionen oder null = alle), old (bisherige Übersetzungen)}|null,
   xf (Zusatzfragen [{id}]), xr (Zeile je Zusatzfrage oder null = bisherige Übersetzung), nameOn, old (bisheriges tr)}. strict=false: Vorschau (unvollständige Sprachen weglassen). */
function mlPayload(spec,strict){
  if(!mlOn())return {};
  let L;
  if(strict)L=mlOutLangs();
  else{const seen=new Set();L=state.ml.langs.filter(l=>l.c&&ML_CODE_RE.test(l.c)&&!seen.has(l.c)&&seen.add(l.c)).map(l=>({c:l.c,n:mlName(l)}));if(L.length<2||L[0].c!==state.ml.langs[0].c)return {};}
  const tr={},old=spec.old&&typeof spec.old==='object'&&!Array.isArray(spec.old)?spec.old:{};
  const arr=(sp,map,ol,max)=>{if(!sp)return null;const a=sp.st.map((v,si)=>(!sp.act||sp.act.has(si))?mlStr(map&&map.get(v),max):mlStr(Array.isArray(ol)?ol[si]:'',max));return a.some(Boolean)?a:null;};
  L.slice(1).forEach(l=>{
    const s=state.ml.tr[l.c]||{},ot=old[l.c]&&typeof old[l.c]==='object'?old[l.c]:{},o={};
    {const v=mlStr(s.title,120);if(v)o.title=v;}
    if(mlStr(s.desc,1500)){const pk=rtPack(s.desc,s.descFmt||null,1500);if(pk.text){o.desc=pk.text;if(pk.fmt)o.descFmt=pk.fmt;}}
    if(spec.type==='date'){const v=mlStr(s.location,160);if(v)o.location=v;}
    if(spec.type==='text'){const a=arr(spec.opts,s.opt,ot.opts,300);if(a)o.opts=a;}
    if(spec.type==='list'){
      if(spec.fmt==='textDate'||spec.fmt==='textOnly'){const a=arr(spec.pri,s.pri,ot.pri,120);if(a)o.pri=a;}
      else if(spec.pri&&Array.isArray(ot.pri)){const a=arr(Object.assign({},spec.pri,{act:new Set()}),null,ot.pri,120);if(a)o.pri=a;} // Datumsspalte: bisherige Übersetzungen unverändert
      if(spec.fmt==='dateText'){const a=arr(spec.sec,s.sec,ot.sec,120);if(a)o.sec=a;}
      else if(spec.sec&&Array.isArray(ot.sec)){const a=arr(Object.assign({},spec.sec,{act:new Set()}),null,ot.sec,120);if(a)o.sec=a;}
      if(spec.fmt==='rsvp'){const v=mlStr(s.evLoc,160);if(v)o.evLoc=v;}
    }
    if(Array.isArray(spec.xf)&&spec.xf.length){const e={},oe=ot.ext&&typeof ot.ext==='object'?ot.ext:{};
      spec.xf.forEach((f,i)=>{const r=spec.xr?spec.xr[i]:undefined,v=r!==undefined&&r!==null?mlStr(s.ext&&s.ext[r],60):mlStr(oe[f.id],60);if(v)e[f.id]=v;});
      if(Object.keys(e).length)o.ext=e;}
    if(spec.nameOn){const v=mlStr(s.nameLabel,40);if(v)o.nameLabel=v;}
    if(Object.keys(o).length)tr[l.c]=o;
  });
  return Object.keys(tr).length?{langs:L,tr}:{langs:L};
}
/* Spezifikation aus der Maske (Erstellen und Vorschau) */
function mlSpecForm(options,listConfig){
  const xf=extPayloadFields();
  return {type:state.pollType,fmt:state.listFormat,opts:{st:options,act:null},pri:listConfig?{st:listConfig.primary,act:null}:null,sec:listConfig?{st:listConfig.secondary,act:null}:null,
    xf,xr:mlExtRows().map(x=>String(x.r)),nameOn:!!nameLblPayload().nameLabel};
}
/* Entwurf/Vorlage: Sprachen und Übersetzungen (Listen in derselben Reihenfolge wie textOptions, listPrimary, listSecondary, extra) */
function mlToDraft(d){
  if(!mlOn())return;
  d.langs=state.ml.langs.map(l=>({c:l.c||'',n:l.c&&!ML_SYS.includes(l.c)?String(l.n||'').slice(0,40):(l.c?ML_NATIVE[l.c]||'':'')}));
  const rows=mlExtRows(),tr={};
  mlKeys().forEach(k=>{
    const s=state.ml.tr[k];if(!s)return;const o={};
    ['title','desc','location','evLoc','nameLabel'].forEach(f=>{if(typeof s[f]==='string'&&s[f].trim())o[f]=s[f].slice(0,ML_TR_STR[f]);});
    if(o.desc&&s.descFmt)o.descFmt=s.descFmt;
    const al=(list,map)=>{const a=(list||[]).map(v=>map instanceof Map&&typeof map.get(v)==='string'?map.get(v).slice(0,300):'');return a.some(Boolean)?a:null;};
    {const a=al(d.textOptions,s.opt);if(a)o.opts=a;}{const a=al(d.listPrimary,s.pri);if(a)o.pri=a;}{const a=al(d.listSecondary,s.sec);if(a)o.sec=a;}
    {const a=rows.map(x=>s.ext&&typeof s.ext[x.r]==='string'?s.ext[x.r].slice(0,60):'');if(a.some(Boolean))o.ext=a;}
    if(Object.keys(o).length)tr[k]=o;
  });
  if(Object.keys(tr).length)d.tr=tr;
}
/* Entwurf/Vorlage/Kopie einsetzen (defensiv; fehlt «langs», ist die Maske einsprachig) */
function mlFromDraft(d){
  state.ml={langs:null,tr:{}};
  const x=d&&Array.isArray(d.langs)?d.langs:null;
  if(x){
    const L=x.slice(0,ML_MAX).filter(l=>l&&typeof l==='object').map(l=>{const c=typeof l.c==='string'&&ML_CODE_RE.test(l.c)?l.c:'';return {c,n:c&&!ML_SYS.includes(c)&&typeof l.n==='string'?l.n.slice(0,40):(c?ML_NATIVE[c]||'':'')};});
    const seen=new Set();L.forEach(l=>{if(l.c&&seen.has(l.c))l.c='';else if(l.c)seen.add(l.c);if(l.c&&!ML_SYS.includes(l.c))l.other=true;});
    if(L.length>1)state.ml.langs=L;
  }
  const src=d&&d.tr&&typeof d.tr==='object'&&!Array.isArray(d.tr)?d.tr:null;
  if(state.ml.langs&&src){
    const lists={opt:d.textOptions,pri:d.listPrimary,sec:d.listSecondary};
    mlKeys().forEach(k=>{
      const v=src[k];if(!v||typeof v!=='object'||Array.isArray(v))return;const o=mlTrO(k);
      Object.keys(ML_TR_STR).forEach(f=>{if(typeof v[f]==='string')o[f]=v[f].slice(0,ML_TR_STR[f]);});
      if(o.desc&&v.descFmt&&RT){const fm=RT.clean(v.descFmt,o.desc);if(fm)o.descFmt=fm;}
      [['opt','opts'],['pri','pri'],['sec','sec']].forEach(([m,a])=>{const L=Array.isArray(lists[m])?lists[m]:[];if(Array.isArray(v[a]))L.forEach((val,i)=>{if(typeof val==='string'&&typeof v[a][i]==='string'&&v[a][i])o[m].set(val,v[a][i].slice(0,300));});});
      if(Array.isArray(v.ext))v.ext.forEach((s,i)=>{if(typeof s==='string'&&s&&i<EXTRA_MAX)o.ext[String(i)]=s.slice(0,60);});
    });
  }
  mlRender();
}
/* Umfrage (gespeicherte Form) in Entwurfsform (für «Bearbeiten» und «Als neue Umfrage kopieren»): Anzeige-Reihenfolge statt gespeicherter Position */
function mlDraftOf(p,d){
  if(!mlPollOn(p))return;
  d.langs=p.langs.map(l=>({c:l.c,n:l.n}));
  if(!p.tr)return;const tr={},xf=extraFieldsOf(p),cfg=p.listConfig;
  p.langs.slice(1).forEach(l=>{
    const x=p.tr[l.c];if(!x)return;const o={};
    Object.keys(ML_TR_STR).forEach(f=>{if(x[f])o[f]=x[f];});if(x.descFmt)o.descFmt=x.descFmt;
    if(p.type==='text'&&x.opts)o.opts=p.options.map((_,i)=>x.opts[p._ord?p._ord[i]:i]||'');
    if(p.type==='list'&&cfg){if(x.pri)o.pri=cfg.primary.map((_,i)=>x.pri[cfg._pi?cfg._pi[i]:i]||'');if(x.sec)o.sec=cfg.secondary.map((_,j)=>x.sec[cfg._si?cfg._si[j]:j]||'');}
    if(x.ext)o.ext=xf.map(f=>x.ext[f.id]||'');
    tr[l.c]=o;
  });
  if(Object.keys(tr).length)d.tr=tr;
}

/* ---------- Teilnahme: Sprachwahl und Sprachwechsel ---------- */
/* Sprache aus dem Fragment (#<Schlüssel>..<Code>); ungültig oder fehlend = '' */
function mlFragLang(p){const parts=location.hash.slice(1).split('.');const c=parts[1]===''?(parts[2]||''):'';return mlPollOn(p)&&p.langs.some(x=>x.c===c)?c:'';}
/* Eingaben der Eintragungsliste beim Umschalten erhalten */
function mlKeepEntries(){const o={};document.querySelectorAll('#entryFields [data-entry]').forEach(el=>{o[el.dataset.entry]=el.value;});const n=$('vName');if(n)state.voteName=n.value;return o;}
function mlRestoreEntries(o){if(o)document.querySelectorAll('#entryFields [data-entry]').forEach(el=>{if(o[el.dataset.entry]!==undefined)el.value=o[el.dataset.entry];});}
async function mlEnter(c){
  const f=state.pollAll;if(!f)return;
  if(TPREV.on&&state.poll===TPREV.poll){TPREV.flang=c;tprevRender();return;} // Vorschau: nur Inhalt umschalten
  const keep=state.view==='viewPoll'?mlKeepEntries():null;
  state.flang=c;state.poll=mlLoc(f,c);
  if(!state.admin&&state.keyB64){try{history.replaceState(history.state,'',location.pathname+location.search+'#'+state.keyB64+'..'+c);}catch(e){}}
  show('viewPoll');applyBranding(state.poll);
  const ui=ML_UI_OF[c]; // Oberflächensprache dieser Sprache (Rumantsch → Deutsch, eigene Sprachen → unverändert)
  if(ui&&ui!==lang&&await loadDict(ui)){await setLang(ui);if(window.tsuLangMark)window.tsuLangMark(lang);}
  else renderPoll();
  mlRestoreEntries(keep);equalizeMatrix();
}
function mlPickShow(){
  const f=state.pollAll;if(!f)return;
  show('viewLang');applyBranding(f);mlPickRender();
}
function mlPickRender(){
  const f=state.pollAll,box=$('lpList');if(!f||!box||!mlPollOn(f))return;
  $('lpTitle').textContent=f.title;
  box.innerHTML=f.langs.map(l=>{const tt=mlLoc(f,l.c).title,hl=ML_HTML[l.c]||'';
    return '<button type="button" class="ml-pick-btn" data-mlpick="'+esc(l.c)+'"'+(hl?' lang="'+hl+'"':'')+'><span class="ml-pick-n">'+esc(l.n)+'</span>'+
      (ML_CODE[l.c]?'<span class="ml-pick-c" aria-hidden="true">'+ML_CODE[l.c]+'</span>':'')+(tt&&tt!==f.title||l.c===f.langs[0].c?'<span class="ml-pick-t">'+esc(tt)+'</span>':'')+'</button>';}).join('');
}
/* Sprachumschalter über der Tabelle (Teilnahme und Vorschau, nicht beim Admin-Link) */
function mlSwitchRender(){
  const box=$('tLangSw');if(!box)return;
  const f=state.pollAll,on=mlPollOn(f)&&!state.admin&&!!state.flang;box.hidden=!on;
  if(!on){box.innerHTML='';return;}
  box.innerHTML='<span class="ml-sw-l" id="tLangSwL">'+esc(t('lgSwitch'))+'</span><div class="ml-sw" role="group" aria-labelledby="tLangSwL">'+
    f.langs.map(l=>{const hl=ML_HTML[l.c]||'';return '<button type="button" class="ml-sw-b" data-mlsw="'+esc(l.c)+'" aria-pressed="'+(l.c===state.flang)+'"'+(hl?' lang="'+hl+'"':'')+'>'+esc(l.n)+'</button>';}).join('')+'</div>';
}
document.addEventListener('click',e=>{
  const p=e.target.closest&&e.target.closest('[data-mlpick]');if(p){mlEnter(p.dataset.mlpick);return;}
  const s=e.target.closest&&e.target.closest('[data-mlsw]');if(!s||s.dataset.mlsw===state.flang)return;
  mlEnter(s.dataset.mlsw);
});
/* Sprachmenü der Seite während der Teilnahme: Gibt es die neue Oberflächensprache auch als Sprache der Terminsuche, folgt der Inhalt. */
function mlFollowUi(){
  const f=state.pollAll;
  if(!mlPollOn(f)||state.admin||!state.flang||state.flang===lang||ML_UI_OF[state.flang]===lang||!f.langs.some(x=>x.c===lang))return;
  if(typeof TPREV!=='undefined'&&TPREV.on)return;
  state.flang=lang;state.poll=mlLoc(f,lang);
  if(state.keyB64){try{history.replaceState(history.state,'',location.pathname+location.search+'#'+state.keyB64+'..'+lang);}catch(e){}}
}
/* Sprache einer Stimme (ohne Angabe = Hauptsprache, z. B. von älteren Programmständen) */
function mlRespCode(f,v){return v&&typeof v.l==='string'&&f.langs.some(x=>x.c===v.l)?v.l:f.langs[0].c;}
function mlRespLang(f,v){const c=mlRespCode(f,v);return mlName(f.langs.find(x=>x.c===c));}

/* --- Umfrage laden & rendern --- */

/*
 * RUECKWAERTSKOMPATIBILITAET - FESTE PROJEKTREGEL
 * ------------------------------------------------
 * Verschluesselte, bereits gespeicherte Umfragen und Antworten sind historische
 * Datensaetze und duerfen durch neue Funktionen nicht unlesbar werden.
 *
 * Neue Umfragen verwenden das jeweils aktuelle Schema (schemaVersion). Alte
 * Poll- und Vote-Schemata werden AUSSCHLIESSLICH nach dem Entschluesseln im
 * Browser in ein einheitliches Laufzeitformat ueberfuehrt. Die verschluesselten
 * Originaldaten auf dem Server werden dabei weder migriert noch umgeschrieben.
 *
 * Bei jeder kuenftigen Schema-Aenderung gilt: neue Felder additiv einfuehren,
 * alte Felder/Antwortformen hier weiter erkennen und erst danach rendern.
 */
function normalizePollData(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('data');
  const p={...raw};

  // Historische, bereits verwendete Feldnamen defensiv akzeptieren.
  if(typeof p.title!=='string'&&typeof p.name==='string')p.title=p.name;
  if(typeof p.desc!=='string')p.desc=typeof p.description==='string'?p.description:'';
  if(!Array.isArray(p.options)){
    if(Array.isArray(p.dates))p.options=p.dates;
    else if(Array.isArray(p.textOptions))p.options=p.textOptions;
    else p.options=[];
  }

  const legacyType=typeof p.pollType==='string'?p.pollType:'date';
  p.type=['date','text','list'].includes(p.type)?p.type:(['date','text','list'].includes(legacyType)?legacyType:'date');
  p.requiredDecision=!!p.requiredDecision;
  // BACKWARD COMPATIBILITY (seit 2.86.0): «Vielleicht» ist jetzt unabhängig von «Verbindliche Antwort». Ältere Umfragen ohne Feld verhalten sich wie bisher:
  // verbindlich = nur Ja/Nein, nicht verbindlich = Ja/Vielleicht/Nein.
  p.allowMaybe=typeof p.allowMaybe==='boolean'?p.allowMaybe:!p.requiredDecision;
  // Standort/Dauer (2.45.0): additiv; fehlend/ungültig = keine Angabe (BACKWARD COMPATIBILITY)
  p.location=typeof p.location==='string'?p.location.trim().slice(0,160):'';
  {const dn=Number(p.duration);p.duration=Number.isInteger(dn)&&dn>0&&dn<1440?dn:0;}
  // Zusatzfragen (2.32.0): nur gültige Einträge, sonst keine
  p.extraFields=Array.isArray(p.extraFields)?p.extraFields.filter(x=>x&&typeof x.id==='string'&&/^[A-Za-z0-9_-]{1,20}$/.test(x.id)&&typeof x.label==='string'&&x.label.trim()).slice(0,5).map(x=>({id:x.id,label:x.label.slice(0,60),required:!!x.required})):[];
  // Bezeichnung des Namensfelds (2.69.0): additiv; fehlend/ungültig = Standardtext (BACKWARD COMPATIBILITY)
  p.nameLabel=typeof p.nameLabel==='string'?p.nameLabel.trim().slice(0,40):'';
  // Dateianhang (2.37.0): nur gültige Metadaten, sonst keiner
  p.attachment=p.attachment&&typeof p.attachment==='object'&&typeof p.attachment.name==='string'&&Number.isFinite(Number(p.attachment.size))?{name:p.attachment.name.slice(0,120),size:Math.max(0,Number(p.attachment.size)),type:String(p.attachment.type||'').slice(0,100)}:undefined;
  p.schemaVersion=Number.isFinite(Number(p.schemaVersion))?Number(p.schemaVersion):0;

  // Text-Abstimmungen gab es historisch als choice, text und kurzzeitig number.
  // "number" wird heute als Freitext mit Zahlenpflicht fuer alle Optionen gelesen.
  const explicitTextMode=typeof p.textAnswerMode==='string';
  const rawMode=explicitTextMode?p.textAnswerMode:'choice';
  if(p.type==='text'){
    p.textAnswerMode=rawMode==='text'||rawMode==='number'?'text':'choice';
    const flags=Array.isArray(p.textOptionNumbers)?p.textOptionNumbers:[];
    p.textOptionNumbers=Array.from({length:p.options.length},(_,i)=>rawMode==='number'?true:!!flags[i]);
    p._legacyTextModeMissing=!explicitTextMode;
  }else{
    p.textAnswerMode='choice';
    p.textOptionNumbers=[];
    p._legacyTextModeMissing=false;
  }
  /* Seit 2.131.0 (additiv): Bearbeiten laufender Umfragen mit gleichem Link. Stimmen speichern Antworten nach POSITION der gespeicherten Optionen;
     darum werden Optionen beim Bearbeiten nie verschoben oder physisch entfernt, sondern nur hinten angehängt (append-only).
     «optOrder» = Anzeige-Reihenfolge als Liste gespeicherter Positionen (entfernte Optionen fehlen darin, ihre Antworten bleiben verschlüsselt gespeichert).
     «optBase» = Anzahl Optionen vor der ersten Erweiterung: Stimmen, die eine später hinzugefügte Option nicht enthalten, zeigen dort «keine Antwort» (null).
     BACKWARD COMPATIBILITY: fehlen beide Felder (alle bisherigen Umfragen), bleibt alles exakt wie bisher (Reihenfolge wie gespeichert, fehlende Werte = Nein).
     Laufzeitfelder: _sLen (gespeicherte Anzahl), _base, _ord (null = Reihenfolge wie gespeichert). Sie werden nie gespeichert. */
  p._sLen=p.options.length;
  {const bn=Number(raw.optBase);p._base=Number.isInteger(bn)&&bn>=0&&bn<=p._sLen?bn:p._sLen;}
  p._ord=null;
  if(p.type!=='list'){
    const ord=ordClean(raw.optOrder,p._sLen);
    if(ord&&!(ord.length===p._sLen&&ord.every((x,i)=>x===i))){
      const st=p.options;p._ord=ord;p.options=ord.map(i=>st[i]);
      if(p.type==='text'){const nf=p.textOptionNumbers;p.textOptionNumbers=ord.map(i=>!!nf[i]);}
    }
  }

  // Seit 2.125.0 (additiv): Platzvergabe nur bei Terminvorschlägen und Ja/Nein-Abstimmungen; dabei kein «Vielleicht». Fehlt = aus (BACKWARD COMPATIBILITY).
  p.slotOnce=p.slotOnce===true&&(p.type==='date'||(p.type==='text'&&p.textAnswerMode==='choice'));
  p.slotOne=p.slotOnce&&p.slotOne!==false;
  // Seit 2.126.0 (additiv): Höchstzahl Eintragungen je Option. Fehlt/ungültig = 1 (Verhalten 2.125.x, im Zweifel die strengere Grenze).
  p.slotMax=p.slotOnce&&Number.isInteger(p.slotMax)&&p.slotMax>=1&&p.slotMax<=999?p.slotMax:1;
  if(p.slotOnce)p.allowMaybe=false;
  // Seit 2.151.0 (additiv): «Pro Person nur eine Option» unabhängig von der Platzvergabe (Feld oneChoice; nur Terminvorschläge und Ja/Nein-Abstimmungen).
  // BACKWARD COMPATIBILITY: fehlt = aus. Ältere Umfragen mit Platzvergabe und slotOne behalten ihr Verhalten. Laufzeitfeld _one = wirksame Regel (nie gespeichert).
  p.oneChoice=p.oneChoice===true&&(p.type==='date'||(p.type==='text'&&p.textAnswerMode==='choice'));
  p._one=p.oneChoice||p.slotOne;
  // Seit 2.125.0 (additiv): verborgene Namen; nameKey nur mit gültigen Base64url-Werten (sonst kann nicht versiegelt werden → Abstimmen gesperrt)
  p.hideNames=p.hideNames===true;
  {const k=p.nameKey;p.nameKey=p.hideNames&&k&&typeof k==='object'&&typeof k.pub==='string'&&/^[A-Za-z0-9_-]{80,100}$/.test(k.pub)?{pub:k.pub,priv:typeof k.priv==='string'&&/^[A-Za-z0-9_-]{40,400}$/.test(k.priv)?k.priv:''}:null;}

  // Alte Listen-Konfigurationen vervollstaendigen, ohne die Quelldaten zu aendern.
  if(p.type==='list'){
    const cfg=(p.listConfig&&typeof p.listConfig==='object'&&!Array.isArray(p.listConfig))?{...p.listConfig}:{};
    cfg.format=['dateText','textDate','textOnly','rsvp'].includes(cfg.format)?cfg.format:'textOnly';
    cfg.primary=Array.isArray(cfg.primary)?cfg.primary:[];
    cfg.secondary=Array.isArray(cfg.secondary)?cfg.secondary:[];
    // Seit 2.131.0 (additiv): Reihenfolge bearbeiteter Listen (pOrder/sOrder, gespeicherte Positionen; Einträge «p<i>s<j>» bleiben an der Position gespeichert).
    // BACKWARD COMPATIBILITY: fehlt das Feld, gilt die gespeicherte Reihenfolge. _pi/_si sind Laufzeitfelder (Spaltenschlüssel in listColumns).
    cfg._pi=null;cfg._si=null;
    {const o=ordClean(cfg.pOrder,cfg.primary.length);if(o){const a=cfg.primary;cfg._pi=o;cfg.primary=o.map(i=>a[i]);}}
    {const o=ordClean(cfg.sOrder,cfg.secondary.length);if(o){const a=cfg.secondary;cfg._si=o;cfg.secondary=o.map(i=>a[i]);}}
    // LEGACY NORMALIZATION: Alte RSVP-Listen ohne «includeNote» hatten das Bemerkungsfeld immer
    // (vgl. listIncludesNote). Bisher wurde undefined hier zu false → gespeicherte Bemerkungen unsichtbar.
    cfg.includeNote=cfg.includeNote===true||(cfg.includeNote===undefined&&cfg.format==='rsvp');
    const ev=(cfg.event&&typeof cfg.event==='object'&&!Array.isArray(cfg.event))?{...cfg.event}:{};
    cfg.event={date:typeof ev.date==='string'?ev.date:'',start:typeof ev.start==='string'?ev.start:'',endDate:typeof ev.endDate==='string'?ev.endDate:(typeof ev.date==='string'?ev.date:''),end:typeof ev.end==='string'?ev.end:'',location:typeof ev.location==='string'?ev.location:'',timezone:typeof ev.timezone==='string'?ev.timezone:'Europe/Zurich'};
    p.listConfig=cfg;
  }

  // Seit 2.25.0 (Pro): optionales Erscheinungsbild; fehlt es, bleibt alles wie bisher.
  p.branding=cleanBranding(p.branding);
  if(p.descFmt!==undefined){const x=RT?RT.clean(p.descFmt,p.desc):null;if(x)p.descFmt=x;else delete p.descFmt;} // seit 2.122.0 – LEGACY NORMALIZATION: Format nur, wenn es zum Text passt
  if(typeof p.title!=='string'||!p.title.trim())throw new Error('data');
  if(p.type!=='list'&&(p.options.length<1||p.options.length>100||p.options.some(o=>typeof o!=='string'||o.length<1||o.length>300)))throw new Error('data');
  mlNormP(p); // seit 2.148.0 – LEGACY NORMALIZATION: Sprachen/Übersetzungen (fehlen bei allen bisherigen Terminsuchen = einsprachig)
  return p;
}

/* Seit 2.131.0: gültige Reihenfolge (eindeutige gespeicherte Positionen 0 … n-1, mindestens eine) oder null (= gespeicherte Reihenfolge, LEGACY NORMALIZATION) */
function ordClean(o,n){
  if(!Array.isArray(o)||!o.length||o.length>n)return null;
  const seen=new Set();
  for(const i of o){if(!Number.isInteger(i)||i<0||i>=n||seen.has(i))return null;seen.add(i);}
  return o.slice();
}
/* Seit 2.131.0: Stimme aus der Anzeige-Reihenfolge in die gespeicherte Reihenfolge übertragen (vor dem Verschlüsseln).
   Ohne bearbeitete Reihenfolge (_ord null) unverändert – exakt dasselbe Stimmenformat wie bisher (BACKWARD COMPATIBILITY).
   Entfernte Optionen erhalten null bzw. ''; «keine Antwort» bleibt null. slotSeats {Option: Platz} wird ebenfalls umgeschlüsselt. */
function voteToStore(pl,p){
  p=p||state.poll;if(!p||!p._ord||!pl||typeof pl!=='object')return pl;
  const o={...pl},n=p._sLen;
  if(Array.isArray(pl.choices)){const a=new Array(n).fill(null);p._ord.forEach((si,di)=>{const x=pl.choices[di];a[si]=x===undefined?null:x;});o.choices=a;}
  if(Array.isArray(pl.answers)){const a=new Array(n).fill('');p._ord.forEach((si,di)=>{a[si]=String(pl.answers[di]??'');});o.answers=a;}
  if(pl.slotSeats&&typeof pl.slotSeats==='object'&&!Array.isArray(pl.slotSeats)){const s={};Object.keys(pl.slotSeats).forEach(k=>{const si=p._ord[+k];if(si!==undefined)s[si]=pl.slotSeats[k];});o.slotSeats=s;}
  return o;
}
function hasLegacyTextAnswers(raw){
  return !!raw&&typeof raw==='object'&&!Array.isArray(raw)&&(Array.isArray(raw.answers)||Array.isArray(raw.responses));
}

function normalizeVoteData(raw,poll){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const v={...raw};
  if(typeof v.name!=='string')v.name=typeof v.participant==='string'?v.participant:(typeof v.participantName==='string'?v.participantName:'');
  v.name=String(v.name||'').trim();
  if(!v.name)return null;
  // Zusatzangaben (2.32.0): nur Textwerte übernehmen, sonst verwerfen
  if(v.extras&&typeof v.extras==='object'&&!Array.isArray(v.extras)){const e2={};Object.keys(v.extras).slice(0,10).forEach(k=>{if(typeof v.extras[k]==='string')e2[k]=v.extras[k].slice(0,250);});v.extras=e2;}else delete v.extras;

  if(poll.type==='list'){
    if(!v.entries||typeof v.entries!=='object'||Array.isArray(v.entries))v.entries={};
    return v;
  }

  if(poll.type==='text'&&poll.textAnswerMode!=='choice'){
    let answers=Array.isArray(v.answers)?v.answers:(Array.isArray(v.responses)?v.responses:[]);
    // Sehr defensive Altform: Textwerte konnten in einem choices-Array liegen.
    if(!answers.length&&Array.isArray(v.choices)&&v.choices.some(x=>typeof x==='string'&&!['0','1','2'].includes(x)))answers=v.choices;
    const ordT=poll._ord; // seit 2.131.0: gespeicherte → angezeigte Reihenfolge
    v.answers=Array.from({length:poll.options.length},(_,i)=>String(answers[ordT?ordT[i]:i]??''));
    delete v.choices;
    return v;
  }

  // Klassische Stimmen: bekannte Altbezeichnung "votes" und textuelle Ja/Nein-Werte.
  if(!Array.isArray(v.choices)&&Array.isArray(v.votes))v.choices=v.votes;
  if(!Array.isArray(v.choices))v.choices=[];
  // Seit 2.131.0: Reihenfolge bearbeiteter Umfragen; Optionen ab optBase, die die Stimme nicht enthält (oder null), = «keine Antwort» (null).
  // BACKWARD COMPATIBILITY: ohne optOrder/optBase ist ord null und base = Anzahl gespeicherter Optionen → Verhalten wie bisher.
  const ord=poll._ord,base=Number.isInteger(poll._base)?poll._base:Infinity,src=v.choices;
  if(ord&&v.slotSeats&&typeof v.slotSeats==='object'&&!Array.isArray(v.slotSeats)){const s={};ord.forEach((si,di)=>{if(v.slotSeats[si]!==undefined)s[di]=v.slotSeats[si];});v.slotSeats=s;}
  v.choices=Array.from({length:poll.options.length},(_,i)=>{
    const si=ord?ord[i]:i,x=src[si];
    if(si>=base&&(x===undefined||x===null))return null;
    if(x===1||x==='1'||x===true||x==='yes'||x==='ja')return 1;
    if(x===2||x==='2'||x==='maybe'||x==='vielleicht'||x==='villicht')return 2;
    if(x===0||x==='0'||x===false||x==='no'||x==='nein'||x==='nei')return 0;
    return 0;
  });
  return v;
}

async function loadPoll(id,adminToken,keyB64){

  try{

    if(!keyB64)throw new Error('key');

    state.keyB64=keyB64;try{state.key=await importKey(b64u.dec(keyB64));}catch(e){throw new Error('key');}state.id=id;state.admin=adminToken||null; // seit 2.132.9: ungültiger Schlüssel = «Link unvollständig» statt «Serverfehler»

    const r=await fetch(TS_API+'&action=get&id='+encodeURIComponent(id));

    if(!r.ok){
      // Seit 2.151.0: Gelöscht oder abgelaufen (404 «not_found») → Eintrag verschwindet aus der Liste dieses Kontos und aus den Team-Ordnern
      if(r.status===404&&ACC.user&&!(window.TSU_DEMO&&TSU_DEMO.active())){let ec='';try{ec=(await r.json()).error||'';}catch(x){}if(ec==='not_found')accForget(id).then(had=>{if(had)toast(t('goneRemoved'));}).catch(()=>{});}
      throw new Error('nf');
    }
    const j=await r.json();

    let plain;try{plain=await decrypt(state.key,j.blob);}catch(e){throw new Error('key');} // seit 2.132.9: falscher Schlüssel (Entschlüsselung scheitert) = «Link unvollständig»
    state.poll=normalizePollData(plain);
    state.poll.closed=!!j.closed;state.poll.expiresAt=Number(j.expiresAt);
    state.pollAll=state.poll;state.flang=null; // seit 2.148.0: vollständige Terminsuche (alle Sprachen); state.poll = Anzeige in der gewählten Sprache

    // Seit 2.125.0: verborgene Namen – privaten Schlüssel nur mit dem Admin-Token öffnen
    state.nsPriv=null;
    if(state.poll.hideNames&&state.admin&&state.poll.nameKey&&state.poll.nameKey.priv){try{state.nsPriv=await nsUnwrap(state.poll.nameKey.priv,state.admin,id);}catch(e){state.nsPriv=null;}}
    const decryptedVotes=[];let anonNo=0;
    for(const v of (Array.isArray(j.votes)?j.votes:[])){
      try{let payload=await decrypt(state.key,v.blob);if(state.poll.hideNames&&payload&&typeof payload==='object'&&!Array.isArray(payload))payload=await nsReveal(payload,++anonNo);payload._voteId=v.id||'';decryptedVotes.push(payload);}catch(e){}
    }

    // Falls eine sehr alte Freitext-Umfrage noch keinen Modus im Poll gespeichert
    // hatte, ist das Vorhandensein von answers/responses in den Stimmen eindeutig.
    if(state.poll.type==='text'&&state.poll._legacyTextModeMissing&&decryptedVotes.some(hasLegacyTextAnswers)){
      state.poll.textAnswerMode='text';
    }
    delete state.poll._legacyTextModeMissing;

    state.votes=[];
    for(const rawVote of decryptedVotes){
      const vote=normalizeVoteData(rawVote,state.poll);
      if(vote){vote._voteId=rawVote._voteId||'';state.votes.push(vote);}
    }

    // Seit 2.148.0: mehrsprachige Terminsuche – Teilnahme-Link mit Sprache (#Schlüssel..Code) direkt, sonst zuerst die Sprachwahl. Admin-Link: Hauptsprache.
    if(mlPollOn(state.pollAll)&&!state.admin){const c=mlFragLang(state.pollAll);if(c){await mlEnter(c);return;}mlPickShow();return;}

    renderPoll();show('viewPoll');equalizeMatrix();

  }catch(e){

    const ek=e.message==='key'?'errKey':e.message==='nf'?'notFound':'errNet';
    show('viewHome');if(ek!=='errNet')history.replaceState(null,'',location.pathname); // seit 2.132.9: bei Netzwerkfehler bleibt die Adresse, damit Neuladen es erneut versucht
    loadErrShow(ek); // seit 2.132.9: fester Hinweis statt nur kurzer Meldung

  }

}

function filteredVotes(){
  const name=state.filters.name.trim().toLocaleLowerCase();
  const option=state.filters.option==='all'?null:Number(state.filters.option);
  const vote=state.filters.vote==='all'?null:Number(state.filters.vote);
  const freeText=state.poll.type==='text'&&state.poll.textAnswerMode!=='choice';
  return state.votes.filter(v=>{
    if(name&&!String(v.name||'').toLocaleLowerCase().includes(name))return false;
    if(freeText){if(option!==null&&!String(v.answers?.[option]??'').trim())return false;return true;}
    if(state.poll.type!=='list'){if(!Array.isArray(v.choices))return vote===null;if(option!==null&&vote!==null&&v.choices[option]!==vote)return false;if(option===null&&vote!==null&&!v.choices.some(x=>x===vote))return false;}
    return true;
  });
}

function setupAdminFilters(){
  if(!state.admin||!state.poll)return;
  const option=$('filterOption'),vote=$('filterVote');
  const freeText=state.poll.type==='text'&&state.poll.textAnswerMode!=='choice';
  option.closest('.field').hidden=state.poll.type==='list';vote.closest('.field').hidden=state.poll.type==='list'||freeText;
  if(freeText)state.filters.vote='all';
  const selectedOption=state.filters.option;
  option.innerHTML='<option value="all">'+esc(t('filterAllOptions'))+'</option>'+state.poll.options.map((o,i)=>'<option value="'+i+'">'+esc(state.poll.type==='text'?o:fmtDate(o))+'</option>').join('');
  option.value=[...option.options].some(o=>o.value===selectedOption)?selectedOption:'all';
  /* Seit 2.132.6: «Vielleicht» nur anbieten, wenn die Umfrage es erlaubt oder eine Stimme es enthält.
     BACKWARD COMPATIBILITY: ältere Umfragen ohne allowMaybe-Feld (undefined) behalten «Vielleicht». */
  const maybeOk=state.poll.allowMaybe!==false||state.votes.some(v=>v&&v.choices&&Object.values(v.choices).includes(2));
  vote.innerHTML='<option value="all">'+esc(t('filterAllVotes'))+'</option><option value="1">'+esc(t('filterYes'))+'</option>'+(maybeOk?'<option value="2">'+esc(t('filterMaybe'))+'</option>':'')+'<option value="0">'+esc(t('filterNo'))+'</option>';
  if(!maybeOk&&state.filters.vote==='2')state.filters.vote='all';
  vote.value=state.filters.vote;
  $('filterName').value=state.filters.name;
}

function updateFilterSummary(count){
  if(!state.admin)return;
  $('filterSummary').textContent=t('filterCount')+': '+count+' / '+state.votes.length;
}

function xmlCell(value,type='String',style=''){
  const safe=String(value??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[m]));
  return '<Cell'+(style?' ss:StyleID="'+style+'"':'')+'><Data ss:Type="'+type+'">'+safe+'</Data></Cell>';
}

function exportExcel(){
  if(!state.admin||!state.poll)return;const votes=filteredVotes(),p=state.poll;
  /* Seit 2.148.0: mehrsprachige Terminsuche – Blatt «Gesamt» (alle Stimmen in der Hauptsprache, mit Spalte «Sprache») und ein Blatt je Sprache
     (Stimmen dieser Sprache, beschriftet in dieser Sprache). BACKWARD COMPATIBILITY: einsprachige Terminsuchen exportieren unverändert (Blatt «Auswertung»). */
  const F=mlPollOn(state.pollAll)?state.pollAll:null;
  const build=(p,votes,lc)=>{const rows=[],nl=typeof p.nameLabel==='string'&&p.nameLabel.trim()?p.nameLabel.trim().slice(0,NAME_LBL_MAX)+' *':t('vName'),lh=lc?xmlCell(t('xLang'),'String','Header'):'',lv=v=>lc?xmlCell(lc(v)):'',le=lc?xmlCell('','String','Header'):'';
  rows.push('<Row>'+xmlCell(p.title,'String','Header')+'</Row>');rows.push('<Row>'+xmlCell(t(p.type==='list'?'pollTypeList':p.type==='text'?'pollTypeText':'pollTypeDate'))+xmlCell(new Date().toLocaleString('de-CH'))+'</Row>');if(p.type==='date'&&p.location)rows.push('<Row>'+xmlCell(t('locLabel'),'String','Header')+xmlCell(p.location)+'</Row>');if(p.type==='date'&&p.duration>0)rows.push('<Row>'+xmlCell(t('durLabel'),'String','Header')+xmlCell(durText(p.duration))+'</Row>');rows.push('<Row>'+xmlCell(t('filterCount'))+xmlCell(votes.length,'Number')+xmlCell(state.votes.length,'Number')+'</Row>');rows.push('<Row/>');
  if(p.type==='list'){const cols=listColumns(p.listConfig);rows.push('<Row>'+xmlCell(nl,'String','Header')+lh+cols.map(c=>xmlCell(c.label,'String','Header')).join('')+'</Row>');votes.forEach(v=>rows.push('<Row>'+xmlCell(v.name)+lv(v)+cols.map(c=>xmlCell(v.entries?.[c.key]??'')).join('')+'</Row>'));}
  else if(p.type==='text'&&p.textAnswerMode!=='choice'){rows.push('<Row>'+xmlCell(nl,'String','Header')+lh+p.options.map(o=>xmlCell(o,'String','Header')).join('')+'</Row>');votes.forEach(v=>rows.push('<Row>'+xmlCell(v.name)+lv(v)+p.options.map((_,i)=>xmlCell(v.answers?.[i]??'')).join('')+'</Row>'));}
  else{const answer={1:t('yes'),2:t('maybe'),0:t('no')},xf=extraFieldsOf(p);rows.push('<Row>'+xmlCell(nl,'String','Header')+lh+p.options.map(o=>xmlCell(p.type==='text'?o:fmtDate(o),'String','Header')).join('')+xf.map(x=>xmlCell(x.label,'String','Header')).join('')+'</Row>');votes.forEach(v=>rows.push('<Row>'+xmlCell(v.name)+lv(v)+p.options.map((_,i)=>xmlCell(answer[v.choices?.[i]]??'')).join('')+xf.map(x=>xmlCell(v.extras?.[x.id]??'')).join('')+'</Row>'));rows.push('<Row>'+xmlCell(t('excelParticipants'),'String','Header')+le+p.options.map((_,i)=>xmlCell(votes.reduce((sum,v)=>sum+(v.choices?.[i]===1?1:0),0),'Number','Header')).join('')+'</Row>');const maybeCounts=p.options.map((_,i)=>votes.reduce((sum,v)=>sum+(v.choices?.[i]===2?1:0),0));if(maybeCounts.some(n=>n>0))rows.push('<Row>'+xmlCell(t('maybeTally'),'String','Header')+le+maybeCounts.map(n=>xmlCell(n,'Number','Header')).join('')+'</Row>');}
  return rows;};
  const used=new Set(),nm=n=>{let b=String(n||'').replace(/[\[\]\*\?\/\\:]/g,' ').trim().slice(0,28)||'Sprache',x=b,k=2;while(used.has(x.toLowerCase()))x=b.slice(0,26)+' '+(k++);used.add(x.toLowerCase());return x;};
  const ws=(name,rows)=>'<Worksheet ss:Name="'+String(name).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[m]))+'"><Table>'+rows.join('')+'</Table></Worksheet>';
  let sheets;
  if(F){sheets=ws(nm(t('xSheetAll')),build(p,votes,v=>mlRespLang(F,v)));F.langs.forEach(l=>{sheets+=ws(nm(l.n),build(mlLoc(F,l.c),votes.filter(v=>mlRespCode(F,v)===l.c),null));});}
  else sheets=ws('Auswertung',build(p,votes,null));
  const xml='<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="Header"><Font ss:Bold="1"/><Interior ss:Color="#EDE9FF" ss:Pattern="Solid"/></Style></Styles>'+sheets+'</Workbook>';
  const blob=new Blob(['\ufeff',xml],{type:'application/vnd.ms-excel;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(p.title||'Auswertung').replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,70)+'_Auswertung.xls';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast(t('exported'));
}

/* ---------- PDF / Drucken (Browser-Druckdialog «Als PDF speichern», ohne Bibliothek) ---------- */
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

function exportPdf(){
  if(!state.admin||!state.poll)return;const votes=filteredVotes(),p=state.poll,rows=[];
  if(p.type==='list'){const cols=listColumns(p.listConfig);rows.push([nameLbl().replace(/\s*\*$/,''),...cols.map(c=>c.label)]);votes.forEach(v=>rows.push([v.name,...cols.map(c=>v.entries?.[c.key]??'')]));}
  else if(p.type==='text'&&p.textAnswerMode!=='choice'){rows.push([nameLbl().replace(/\s*\*$/,''),...p.options]);votes.forEach(v=>rows.push([v.name,...p.options.map((_,i)=>v.answers?.[i]??'')]));}
  else{const answer={1:t('yes'),2:t('maybe'),0:t('no')},xf=extraFieldsOf(p);rows.push([nameLbl().replace(/\s*\*$/,''),...p.options.map(o=>p.type==='text'?o:fmtDate(o)),...xf.map(x=>x.label)]);votes.forEach(v=>rows.push([v.name,...p.options.map((_,i)=>answer[v.choices?.[i]]??''),...xf.map(x=>v.extras?.[x.id]??'')]));rows.push([t('excelParticipants'),...p.options.map((_,i)=>votes.reduce((sum,v)=>sum+(v.choices?.[i]===1?1:0),0))]);const mc=p.options.map((_,i)=>votes.reduce((sum,v)=>sum+(v.choices?.[i]===2?1:0),0));if(mc.some(n=>n>0))rows.push([t('maybeTally'),...mc]);}
  printSheet(p.title||'',new Date().toLocaleDateString('de-CH')+' · '+t('filterCount')+': '+votes.length+' / '+state.votes.length,rows,p.branding);
}

/* ===================== Druckvorschau für Teilnehmende (seit 2.92.0) =====================
   Reine Darstellung im Browser: liest nur bereits entschlüsselte Daten (state.poll, state.votes); nichts wird gespeichert oder an den Server gesendet.
   BACKWARD COMPATIBILITY: fehlende Felder (choices, extras, name, branding) haben sichere Standardwerte; defekte Stimmen werden einzeln übersprungen.
   Der QR-Code enthält den Teilnehmerlink (Schlüssel im Fragment) und wird nur im Browser erzeugt. Der Admin-Token ist nie enthalten. */

/* ---------- QR-Code: kleiner eigener Encoder (Byte-Modus, Fehlerkorrektur M, Version 1–10), keine Bibliothek ---------- */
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

/* ---------- Blatt (Vorschau und Ausdruck verwenden denselben Aufbau) ---------- */
const PV={land:null,names:true,extras:true,qr:true,one:false,scale:100,_obs:null,_opener:null,
  sort:'in',fName:'',fOpt:'all',fVote:'all',colSort:'in',hide:new Set()}; // seit 2.151.0: Sortieren und Filtern (nur im Speicher, nur Darstellung)
/* ---------- Seit 2.151.0: Sortieren und Filtern im Ausdruck ----------
   Teilnehmende: Reihenfolge (Eingang, Name A–Z, Name Z–A) und Filter (Name, Option, Antwort; wie der Admin-Filter, aber für alle).
   Spalten: Reihenfolge (wie erfasst oder meiste Zusagen) und Auswahl der gedruckten Spalten. Summen und «Meiste Zusagen» beziehen sich auf die
   angezeigten Teilnehmenden. Nichts wird gespeichert oder gesendet. BACKWARD COMPATIBILITY: Standardwerte ergeben genau das bisherige Blatt. */
function pvFiltered(kind,votes){
  const p=state.poll,nm=PV.fName.trim().toLocaleLowerCase(),o=PV.fOpt==='all'?null:+PV.fOpt,vt=PV.fVote==='all'?null:+PV.fVote;
  let out=votes.filter(v=>{
    if(nm&&!String(v.name??'').toLocaleLowerCase().includes(nm))return false;
    if(kind==='free'){if(o!==null&&!String(v.answers&&v.answers[o]!==undefined?v.answers[o]:'').trim())return false;return true;}
    if(kind==='choice'){const ch=v.choices||{};if(o!==null&&vt!==null)return ch[o]===vt;if(o!==null)return ch[o]===1||ch[o]===2||ch[o]===0;if(vt!==null)return p.options.some((_,k)=>ch[k]===vt);}
    return true;
  });
  if(PV.sort==='az'||PV.sort==='za'){const d=PV.sort==='az'?1:-1,cmp=(a,b)=>String(a.name??'').localeCompare(String(b.name??''),lang==='ch'?'de':lang,{sensitivity:'base',numeric:true});out=out.map((v,i)=>[v,i]).sort((x,y)=>cmp(x[0],y[0])*d||x[1]-y[1]).map(x=>x[0]);}
  return out;
}
function pvActive(){return PV.sort!=='in'||!!PV.fName.trim()||PV.fOpt!=='all'||PV.fVote!=='all'||PV.colSort!=='in'||PV.hide.size>0;}
function pvFltRender(){
  const p=state.poll,kind=pvKind(p),fs=$('pvFltFs');if(!p||!fs)return;
  const heads=kind==='list'?listColumns(p.listConfig).map(c=>c.label):p.options.map(o=>p.type==='date'?fmtDate(o):String(o));
  $('pvFOptRow').hidden=kind==='list';$('pvFVoteRow').hidden=kind!=='choice';$('pvColSortRow').hidden=kind!=='choice';
  const so=$('pvFOpt');so.innerHTML='<option value="all">'+esc(t('filterAllOptions'))+'</option>'+(kind==='list'?'':heads.map((h,i)=>'<option value="'+i+'">'+esc(h)+'</option>').join(''));
  if(![...so.options].some(x=>x.value===PV.fOpt))PV.fOpt='all';so.value=PV.fOpt;
  const maybeOk=p.allowMaybe!==false||(state.votes||[]).some(v=>v&&v.choices&&Object.values(v.choices).includes(2));
  const sv=$('pvFVote');sv.innerHTML='<option value="all">'+esc(t('filterAllVotes'))+'</option><option value="1">'+esc(t('filterYes'))+'</option>'+(maybeOk?'<option value="2">'+esc(t('filterMaybe'))+'</option>':'')+'<option value="0">'+esc(t('filterNo'))+'</option>';
  if(![...sv.options].some(x=>x.value===PV.fVote))PV.fVote='all';sv.value=PV.fVote;
  $('pvSort').value=PV.sort;$('pvColSort').value=PV.colSort;if(document.activeElement!==$('pvFName'))$('pvFName').value=PV.fName;
  const box=$('pvCols');[...PV.hide].forEach(i=>{if(i>=heads.length)PV.hide.delete(i);});
  box.innerHTML=heads.map((h,i)=>'<label class="pv-chk pv-col"><input type="checkbox" data-pvcol="'+i+'"'+(PV.hide.has(i)?'':' checked')+'><span>'+esc(h)+'</span></label>').join('');
  const left=heads.length-PV.hide.size;box.querySelectorAll('input').forEach(x=>{x.disabled=x.checked&&left<=1;}); // mindestens eine Spalte bleibt
  $('pvColsRow').hidden=heads.length<2;
  $('pvFReset').hidden=!pvActive();
}
function pvKind(p){return p.type==='list'?'list':(p.type==='text'&&p.textAnswerMode!=='choice')?'free':'choice';}
function pvPollUrl(){
  // Teilnehmerlink wie in partLinkFill(); nur Schlüssel (Base64url), niemals Admin-Token.
  if(!state.id||!state.keyB64||!/^[A-Za-z0-9_-]+$/.test(state.keyB64))return '';
  return pollBase()+'?p='+state.id+'#'+state.keyB64;
}
function pvSymbol(v){
  const NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg'),mk=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);s.appendChild(e);return e;};
  s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','ps2-ic');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  if(v===1){mk('circle',{cx:12,cy:12,r:11,fill:'#1d1a3a'});mk('path',{d:'M6.5 12.5l4 4 7-8.5',fill:'none',stroke:'#fff','stroke-width':2.6,'stroke-linecap':'round','stroke-linejoin':'round'});}
  else if(v===2){mk('circle',{cx:12,cy:12,r:10,fill:'#fff',stroke:'#1d1a3a','stroke-width':2,'stroke-dasharray':'3.2 2.6'});mk('path',{d:'M9.6 9.7a2.5 2.5 0 1 1 3.5 2.3c-.8.5-1.1 1-1.1 1.9M12 16.5v.1',fill:'none',stroke:'#1d1a3a','stroke-width':2,'stroke-linecap':'round'});}
  else mk('path',{d:'M7 12h10',fill:'none',stroke:'#6b6785','stroke-width':2.4,'stroke-linecap':'round'});
  return s;
}
/* Seit 2.95.0: Mehrseitiges Druckblatt. Der Browser kann «Seite x von y» im Seiteninhalt nicht selbst liefern (nur über Randfelder, die Firefox/Safari/iOS nicht kennen).
   Darum wird das Blatt hier nach Messung in echte Seiten zerlegt: auf jeder Seite stehen die Spaltentitel, Seite 1 trägt «Seite 1 von N» im Titelbereich,
   ab Seite 2 ein kompakter Titelbereich mit Titel und gut sichtbarer Seitenzahl; Legende/QR stehen auf der letzten Seite. Passt alles auf eine Seite, bleibt das Blatt unverändert.
   Nur Darstellung; Daten, Zeilen und Reihenfolge bleiben unverändert. */
function pvPageLabel(i,n){return t('pvPageOf').replace('{i}',String(i)).replace('{n}',String(n));}
function pvTitleBar(titleEl,i,n,compact,titleTxt){
  const bar=document.createElement('div');bar.className='ps2-titlebar'+(compact?' ps2-titlebar-c':'');
  let h=titleEl;if(!h){h=document.createElement('h1');h.className='ps2-title';h.textContent=titleTxt||'';}
  bar.appendChild(h);const b=document.createElement('span');b.className='ps2-pg';b.textContent=pvPageLabel(i,n);bar.appendChild(b);return bar;
}
function pvPaginate(root,land,mode,sc){
  /* Seit 2.96.0: optionale manuelle Skalierung sc (0.3–2). Titelbereich + Tabelle jeder Seite liegen dann in einem skalierten Rahmen (Breite = 100 %/sc), die Fusszeile bleibt in Originalgrösse.
     Gemessen wird in rohen Einheiten (Breite W/sc, Seitenhöhe Hb/sc). Ohne sc (=1) bleibt alles wie in 2.95.0. */
  sc=sc>0&&sc!==1?sc:1;
  try{
    const mm=96/25.4,ios=pvIsIOS(),W=land?273:186,Hb=(land?180:266)*mm*(ios?0.86:1)/sc;
    const table=root.querySelector('table'),foot=root.querySelector('.ps2-foot');if(!table||!foot||!table.tHead||!table.tBodies[0])return root;
    const oldCls=root.className,host=document.createElement('div');
    host.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden;width:'+(W/sc)+'mm';
    root.className='ps2 '+(land?'ps2-land':'ps2-port')+' ps2-measure';host.appendChild(root);document.body.appendChild(host);
    const done=()=>{root.className=oldCls;if(root.parentNode===host)host.removeChild(root);host.remove();};
    const rr=root.getBoundingClientRect(),tr0=table.getBoundingClientRect(),hdrH=tr0.top-rr.top,theadH=table.tHead.getBoundingClientRect().height;
    const rows=[...table.tBodies[0].rows],rh=rows.map(r=>r.getBoundingClientRect().height),footH=foot.getBoundingClientRect().height/sc;
    const colW=[...table.tHead.rows[0].cells].map(c=>c.getBoundingClientRect().width),tw=tr0.width||1;
    const p=state.poll,probe=document.createElement('div');probe.className='ps2-chead';probe.appendChild(pvTitleBar(null,99,99,true,p&&p.title));
    const rl=document.createElement('div');rl.className='ps2-rule';probe.appendChild(rl);root.appendChild(probe);const chH=probe.getBoundingClientRect().height+parseFloat(getComputedStyle(rl).marginBottom||0);root.removeChild(probe);
    const sum=rh.reduce((a,b)=>a+b,0);
    if(sc===1&&hdrH+theadH+sum+footH<=Hb){done();return root;} // passt auf eine Seite → unverändert
    const pages=[[]];let cur=hdrH+theadH;
    rows.forEach((r,i)=>{if(cur+rh[i]>Hb&&pages[pages.length-1].length){pages.push([]);cur=chH+theadH;}pages[pages.length-1].push(i);cur+=rh[i];});
    if(cur+footH>Hb){const last=pages[pages.length-1];if(last.length>2)pages.push(last.splice(last.length-2,2));else pages.push([]);}
    const n=pages.length,head=[...root.children].filter(e=>e!==table&&e!==foot),thead=table.tHead;
    root.textContent='';
    pages.forEach((idx,pi)=>{
      const pg=document.createElement('div');pg.className='ps2-page';
      let box=null,tgt=pg;
      if(sc!==1){box=document.createElement('div');box.className='ps2-fit1-box';tgt=document.createElement('div');tgt.className='ps2-fit1-in';tgt.style.width='calc(100% / '+sc+')';tgt.style.transform='scale('+sc+')';box.appendChild(tgt);pg.appendChild(box);
        box.style.height=Math.ceil(((pi===0?hdrH:chH)+(idx.length?theadH:0)+idx.reduce((a,i)=>a+rh[i],0))*sc)+'px';}
      if(pi===0){head.forEach(e=>{tgt.appendChild(e.classList.contains('ps2-title')&&n>1?pvTitleBar(e,1,n,false):e);});}
      else{const ch=document.createElement('div');ch.className='ps2-chead';ch.appendChild(pvTitleBar(null,pi+1,n,true,p&&p.title));ch.appendChild(Object.assign(document.createElement('div'),{className:'ps2-rule'}));tgt.appendChild(ch);}
      if(idx.length){
        const tb=document.createElement('table');tb.style.tableLayout='fixed';
        const cg=document.createElement('colgroup');colW.forEach(w=>{const c=document.createElement('col');c.style.width=(w/tw*100).toFixed(3)+'%';cg.appendChild(c);});tb.appendChild(cg);
        tb.appendChild(thead.cloneNode(true));const body=document.createElement('tbody');idx.forEach(i=>body.appendChild(rows[i]));tb.appendChild(body);tgt.appendChild(tb);
      }
      if(pi===n-1)pg.appendChild(foot);
      root.appendChild(pg);
    });
    root.classList.add('ps2-multi');root._pages=n;
    root.className=oldCls+' ps2-multi';host.remove();
    return root;
  }catch(e){return root;} // Bei jedem Fehler: bisheriges einseitiges Blatt
}
/* Seit 2.96.0: «Alles auf 1 Seite». Statt in mehrere Seiten zu zerlegen, wird Titelbereich + Tabelle verkleinert, bis alles auf EINE Seite passt.
   Lesbarkeit: (1) zuerst dichtere Zeilen (kleinere Zellabstände/Symbole, Schriftgrösse unverändert), (2) Massstab per Intervallhalbierung so gross wie möglich –
   die Tabelle wird dabei auf Breite/s gelegt, so brechen Namen seltener um und der Massstab fällt grösser aus als bei reinem Herunterskalieren, (3) Fusszeile mit QR-Code
   bleibt in Originalgrösse (QR muss scanbar bleiben), (4) Untergrenze PV_ONE_MIN; wird sie unterschritten, bleibt das Blatt mehrseitig (root._oneFail).
   Passt das Blatt ohne Verkleinerung, bleibt es unverändert. Nur Darstellung; Daten und Zeilen bleiben unverändert. */
const PV_ONE_MIN=0.3,PV_ONE_WARN=0.7;
function pvFitOne(root,land,mode){
  try{
    const mm=96/25.4,ios=pvIsIOS(),W=land?273:186,Hb=(land?180:266)*mm*(ios?0.86:1)*0.98;
    const table=root.querySelector('table'),foot=root.querySelector('.ps2-foot');if(!table||!foot)return root;
    const oldCls=root.className,host=document.createElement('div');
    host.style.cssText='position:absolute;left:-10000px;top:0;visibility:hidden;width:'+W+'mm';
    root.className='ps2 '+(land?'ps2-land':'ps2-port')+' ps2-measure';host.appendChild(root);document.body.appendChild(host);
    const done=()=>{root.className=oldCls;if(root.parentNode===host)host.removeChild(root);host.remove();};
    const head=[...root.children].filter(e=>e!==foot),box=document.createElement('div'),inn=document.createElement('div');
    box.className='ps2-fit1-box';inn.className='ps2-fit1-in';head.forEach(e=>inn.appendChild(e));box.appendChild(inn);root.insertBefore(box,foot);
    const footH=foot.getBoundingClientRect().height,avail=Hb-footH;
    const hAt=s=>{inn.style.transform='none';inn.style.width=(s>=1?'100%':'calc(100% / '+s+')');return inn.getBoundingClientRect().height;};
    const finish=(s,h)=>{inn.style.width=s>=1?'100%':'calc(100% / '+s+')';inn.style.transform=s<1?'scale('+s+')':'none';box.style.height=Math.ceil(h*s)+'px';root._fitScale=s;root.classList.add('ps2-fit1');done();root.className=oldCls+' ps2-dense ps2-fit1';return root;};
    if(hAt(1)<=avail){ // passt ohne Verkleinerung → Blatt unverändert (Hilfsstruktur wieder entfernen)
      head.forEach(e=>root.insertBefore(e,box));root.removeChild(box);root._fitScale=1;done();return root;
    }
    root.classList.add('ps2-dense'); // dichtere Zeilen vor dem Verkleinern
    if(hAt(1)<=avail)return finish(1,hAt(1));
    let lo=PV_ONE_MIN,hi=1;
    if(hAt(lo)*lo>avail){ // auch bei Untergrenze zu gross → mehrseitig (Hilfsstruktur zurückbauen)
      root.classList.remove('ps2-dense');head.forEach(e=>root.insertBefore(e,box));root.removeChild(box);done();root._oneFail=true;return pvPaginate(root,land,mode);
    }
    for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(hAt(mid)*mid<=avail)lo=mid;else hi=mid;}
    const s=Math.floor(lo*1000)/1000;return finish(s,hAt(s));
  }catch(e){return root;} // Bei jedem Fehler: bisheriges einseitiges Blatt
}
function pvBuild(mode,forceLand){
  const p=state.poll,kind=pvKind(p),def=kind==='choice'?p.options.length>=4:true,land=forceLand!==undefined?forceLand:PV.land===null?def:PV.land;
  /* Seit 2.96.0: «Alles auf 1 Seite» ohne gewähltes Format: das Format mit dem grösseren Massstab (= lesbarere Schrift) wird gewählt; die Format-Schalter zeigen die Wahl an. */
  if(PV.one&&PV.land===null&&forceLand===undefined){
    const a=pvBuild(mode,def);if(a._fitScale===1)return a;
    const b=pvBuild(mode,!def),sc=r=>r._fitScale!==undefined?r._fitScale:(r._oneFail?0:1);
    return sc(b)>sc(a)?b:a;
  }
  const votes=(state.votes||[]).filter(v=>v&&typeof v==='object'&&(kind==='choice'?v.choices&&typeof v.choices==='object':kind==='free'?v.answers&&typeof v.answers==='object':v.entries&&typeof v.entries==='object')); // BACKWARD COMPATIBILITY: strukturell defekte Stimmen werden einzeln übersprungen
  const allN=votes.length,shown=pvFiltered(kind,votes); // seit 2.151.0: Sortieren und Filtern
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined&&txt!==null)e.textContent=txt;return e;};
  const root=el('div','ps2 '+(land?'ps2-land':'ps2-port')+(mode==='print'?' ps2-print':' ps2-prev'));
  const b=cleanBranding(p.branding);let logoImg=null;
  if(b){
    if(b.color){root.classList.add('ps2-branded');root.style.setProperty('--ps-accent',b.color);root.style.setProperty('--ps-on',brandOnAccent(b.color));root.style.setProperty('--ps-title',brandOnAccent(b.color)==='#FFFFFF'?b.color:'#1A1A1A');}
    if(b.logo){const row=el('div','ps2-logo-row'),img=document.createElement('img');img.className='ps2-logo';img.alt='';root.style.setProperty('--ps-logo-h',Math.round((b.size||40)*1.2)+'px');img.src=b.logo;row.appendChild(img);root.appendChild(row);logoImg=img;}
  }
  /* Seit 2.92.2: terminsuche.ch-Wortmarke oben rechts (wie das Logo der Seite). Hat die Umfrage ein eigenes Premium-Logo, steht dieses an derselben Stelle statt der Wortmarke. */
  if(!logoImg){const row=el('div','ps2-logo-row'),wm=el('span','ps2-wm','termin');wm.appendChild(el('em',null,'suche'));wm.appendChild(el('small',null,'.ch'));row.appendChild(wm);root.appendChild(row);}
  root._logo=logoImg;
  root.appendChild(el('h1','ps2-title',p.title||''));
  const meta=el('p','ps2-meta'),item=(txt)=>{if(txt)meta.appendChild(el('span',null,txt));};
  if(p.type==='date'&&p.location)item(t('locLabel')+': '+p.location);
  if(p.type==='date'&&p.duration>0)item(t('durLabel')+': '+durText(p.duration));
  if(finalOf(p))item(t('finBanner')+' '+fmtDate(finalOf(p)));
  item(shown.length!==allN?t('pvCountF').replace('{n}',String(shown.length)).replace('{m}',String(allN)):t('pvCount').replace('{n}',String(allN))); // seit 2.151.0: gefiltert «n von m»
  {const n=new Date(),z=x=>String(x).padStart(2,'0');item(t('pvAsOf')+' '+z(n.getDate())+'.'+z(n.getMonth()+1)+'.'+n.getFullYear());}
  root.appendChild(meta);
  if(p.desc){const d=String(p.desc);root.appendChild(el('p','ps2-desc',d.length>420?d.slice(0,417)+'…':d));}
  root.appendChild(el('div','ps2-rule'));
  // Spalten
  const names=PV.names,xf=kind==='choice'&&PV.extras?extraFieldsOf(p):[];
  const table=el('table'),thead=el('thead'),hr=el('tr'),th=(txt,cls)=>{const e=el('th',cls);if(txt!==undefined)e.textContent=txt;return e;};
  hr.appendChild(th(names?(typeof p.nameLabel==='string'&&p.nameLabel.trim()?p.nameLabel.trim().slice(0,NAME_LBL_MAX):t('pvName')):t('pvNr'),'ps2-n'));
  let heads=[];
  if(kind==='choice')heads=p.options.map(o=>{const m=String(o||'').replace('T',' ').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?$/);
    if(p.type==='date'&&m)return {main:weekdays()[new Date(+m[1],+m[2]-1,+m[3]).getDay()]+' '+m[3]+'.'+m[2]+'.'+m[1],sub:m[4]?fmtRange(m[4],curDur()):''};
    return {main:p.type==='date'?fmtDate(o):String(o),sub:''};});
  else if(kind==='free')heads=p.options.map(o=>({main:String(o),sub:''}));
  else heads=listColumns(p.listConfig).map(c=>({main:c.label,sub:''}));
  // Seit 2.151.0: gedruckte Spalten (Auswahl) und ihre Reihenfolge (wie erfasst oder meiste Zusagen unter den angezeigten Teilnehmenden)
  let cols=heads.map((_,k)=>k).filter(k=>!PV.hide.has(k));if(!cols.length)cols=heads.map((_,k)=>k);
  const yesAll=kind==='choice'?p.options.map((_,k)=>shown.reduce((s,v)=>s+(v.choices&&v.choices[k]===1?1:0),0)):null;
  if(kind==='choice'&&PV.colSort==='yes')cols=cols.map((k,i)=>[k,i]).sort((a,b)=>yesAll[b[0]]-yesAll[a[0]]||a[1]-b[1]).map(x=>x[0]);
  cols.forEach(k=>{const h=heads[k],e=th(h.main);if(h.sub)e.appendChild(el('span','ps2-t',h.sub));hr.appendChild(e);});
  xf.forEach(x=>hr.appendChild(th(x.label,'ps2-n')));
  thead.appendChild(hr);table.appendChild(thead);
  const tb=el('tbody'),td=(cls,txt)=>el('td',cls,txt);
  const lblCols=kind==='list'?listColumns(p.listConfig):null;
  shown.forEach((v,i)=>{
    const tr=el('tr'),c0=td('ps2-n');c0.textContent=names?String(v.name??''):String(i+1);tr.appendChild(c0);
    if(kind==='choice')cols.forEach(k=>{const c=td(),ch=v.choices&&typeof v.choices==='object'?v.choices[k]:undefined;if(ch===0||ch===1||ch===2){c.appendChild(pvSymbol(ch));c.appendChild(el('span','ps2-sr',ch===1?t('yes'):ch===2?t('maybe'):t('no')));}tr.appendChild(c);});
    else if(kind==='free')cols.forEach(k=>{const c=td();c.textContent=String(v.answers&&v.answers[k]!==undefined?v.answers[k]:'');tr.appendChild(c);});
    else cols.map(k=>lblCols[k]).forEach(col=>{const c=td();c.textContent=String(v.entries&&v.entries[col.key]!==undefined?v.entries[col.key]:'');tr.appendChild(c);});
    xf.forEach(x=>{const c=td('ps2-n');c.textContent=String(v.extras&&v.extras[x.id]!==undefined?v.extras[x.id]:'');tr.appendChild(c);});
    tb.appendChild(tr);
  });
  const ncols=1+cols.length+xf.length;
  if(!shown.length){const tr=el('tr'),c=el('td','ps2-n',t('pvNoVotes'));c.colSpan=ncols;tr.appendChild(c);tb.appendChild(tr);}
  let anyMaybe=false;
  if(kind==='choice'&&shown.length){
    const yes=cols.map(k=>yesAll[k]),may=cols.map(k=>shown.reduce((s,v)=>s+(v.choices&&v.choices[k]===2?1:0),0)),max=Math.max(0,...yes);
    anyMaybe=may.some(x=>x>0);
    const sumRow=(label,arr,markBest)=>{const tr=el('tr','ps2-sum'),c=td('ps2-n',label);tr.appendChild(c);arr.forEach(n=>{const e=td(markBest&&max>0&&n===max?'ps2-best':'');e.textContent=String(n);tr.appendChild(e);});if(xf.length){const e=td();e.colSpan=xf.length;tr.appendChild(e);}tb.appendChild(tr);};
    sumRow(t('tally'),yes,true);if(anyMaybe)sumRow(t('maybeTally'),may,false);
    root._best=max>0;
  }
  table.appendChild(tb);root.appendChild(table);
  // Fuss: Legende/Status links, QR-Code unten rechts
  const foot=el('div','ps2-foot'),left=el('div','ps2-foot-l');
  if(kind==='choice'){const lg=el('div','ps2-legend');[[1,t('yes')],[2,t('maybe')],[0,t('no')]].forEach(([v,l])=>{const s=el('span');s.appendChild(pvSymbol(v));s.appendChild(document.createTextNode(' '+l));lg.appendChild(s);});
    if(root._best){const s=el('span','ps2-lg-best');s.appendChild(el('i','ps2-sw'));s.appendChild(document.createTextNode(' '+t('pvBestLegend')));lg.appendChild(s);}left.appendChild(lg);}
  left.appendChild(el('p','ps2-status',p.closed?t('pvClosed'):t('pvOpen')));
  left.appendChild(el('p','ps2-brand',t('footer').replace(/^terminsuche(?![.\w])/,'terminsuche.ch'))); // Fusszeile des Blatts nennt die Adresse (terminsuche.ch); der Seitentext «footer» bleibt unverändert
  foot.appendChild(left);
  root._qrOk=false;
  const url=pvPollUrl(),qr=url?qrSvg(url):null;
  root._qrOk=!!qr;
  if(PV.qr&&qr){const box=el('div','ps2-qr');qr.setAttribute('class','ps2-qr-svg');box.appendChild(qr);box.appendChild(el('span','ps2-qr-cap',t('pvScan')));foot.appendChild(box);}
  root.appendChild(foot);
  if(PV.one)return pvFitOne(root,land,mode); // seit 2.96.0: «Alles auf 1 Seite»
  return pvPaginate(root,land,mode,PV.scale/100); // seit 2.96.0: manuelle Skalierung (100 = unverändert)
}

/* ---------- Dialog ---------- */
function pvFit(){
  /* Seit 2.92.1: Die Vorschau wird so skaliert, dass immer das GANZE (erste) Blatt sichtbar ist (Breite und Höhe); weitere Seiten erreicht man durch Scrollen im Vorschaufeld.
     Seit 2.93.0: Hochformat-Handy + einseitiges Querformat-Blatt: Die Vorschau wird um 90° gedreht und füllt so den Bildschirm (nur Vorschau, der Druck bleibt unverändert). */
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
  /* Handy: Vorschaufeld nie kleiner als das skalierte Blatt (sonst abgeschnitten); der Rest des Dialogs scrollt. */
  st.style.minHeight=phone?Math.ceil(parseFloat(fit.style.height)+padY)+'px':'';
  const pg=$('pvPages');
  if(pg){
    if(PV.one&&sheet._fitScale!==undefined&&sheet._fitScale<1){const pc=Math.round(sheet._fitScale*100);pg.textContent=t('pvOneInfo').replace('{p}',String(pc))+(sheet._fitScale<PV_ONE_WARN?' '+t('pvOneSmall'):'');}
    else if(PV.one&&sheet._oneFail)pg.textContent=t('pvOneFail')+' '+t('pvPages').replace('{n}',String(pages));
    else pg.textContent=pages>1?t('pvPages').replace('{n}',String(pages)):'';
  }
}
function pvRender(){
  const p=state.poll;if(!p)return;
  const paper=$('pvPaper');if(!paper)return;
  paper.textContent='';const sheet=pvBuild('preview');paper.appendChild(sheet);
  // Schalter-Zustand
  const kind=pvKind(p),hasX=kind==='choice'&&extraFieldsOf(p).length>0;
  $('pvExtrasRow').hidden=!hasX;
  const qrOk=!!sheet._qrOk;$('pvQrRow').hidden=!qrOk;
  const land=sheet.classList.contains('ps2-land');$('pvOrientL').checked=land;$('pvOrientP').checked=!land;
  pvFltRender(); // seit 2.151.0
  $('pvNames').checked=PV.names;$('pvExtras').checked=PV.extras;$('pvQr').checked=PV.qr;$('pvOne').checked=PV.one;
  {const sf=$('pvScale');sf.disabled=PV.one; // «Alles auf 1 Seite» bestimmt den Massstab selbst und zeigt ihn im gesperrten Feld
    if(PV.one)sf.value=String(Math.round((sheet._fitScale!==undefined?sheet._fitScale:1)*100));else if(document.activeElement!==sf)sf.value=String(PV.scale);}
  const hint=$('pvHint');hint.textContent='';
  if(qrOk&&PV.qr){hint.appendChild(document.createTextNode(t('pvQrHint')));if(!PV.names&&!(state.poll&&state.poll.hideNames))hint.appendChild(document.createTextNode(' '+t('pvQrNamesHint'))); /* seit 2.125.0: bei verborgenen Namen stimmt der Hinweis nicht */hint.hidden=false;}else hint.hidden=true;
  pvFit();
}
function pvOpen(){
  const p=state.poll,d=$('pvDlg');if(!p||!d)return;
  PV.land=null;PV.names=true;PV.extras=true;PV.qr=true;PV.one=false;PV.scale=100;PV._opener=document.activeElement;
  PV.sort='in';PV.fName='';PV.fOpt='all';PV.fVote='all';PV.colSort='in';PV.hide=new Set();
  if(state.admin&&state.filters){PV.fName=state.filters.name||'';PV.fOpt=String(state.filters.option||'all');PV.fVote=String(state.filters.vote||'all');} // seit 2.151.0: Admin-Filter übernehmen
  pvRender();
  if(typeof d.showModal==='function'){if(!d.open)d.showModal();}else d.setAttribute('open','');
  pvFit();
  if(typeof ResizeObserver==='function'&&!PV._obs){PV._obs=new ResizeObserver(()=>pvFit());PV._obs.observe($('pvStage'));}
  const f=$('pvPrint');if(f)f.focus();
}
function pvClose(){const d=$('pvDlg');if(d){if(d.close)d.close();else d.removeAttribute('open');}const o=PV._opener;PV._opener=null;if(o&&o.focus&&document.contains(o))o.focus();}
function pvIsIOS(){
  /* BROWSER-KOMPATIBILITAET (seit 2.93.1): iPhone/iPad (Safari und alle iOS-Browser nutzen WebKit; iPadOS meldet sich als «Macintosh» mit Touch). */
  const ua=navigator.userAgent||'';return /iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&(navigator.maxTouchPoints||0)>1);
}
function pvPrint(){
  const p=state.poll;if(!p)return;
  const sheet=pvBuild('print');let host=document.getElementById('printSheet2');if(host)host.remove();
  host=document.createElement('div');host.id='printSheet2';host.className=sheet.classList.contains('ps2-land')?'ps2-land':'ps2-port';
  const ios=pvIsIOS();
  /* Seit 2.93.1 (iOS): Der iOS-Druckdialog erstellt seine Vorschau asynchron und nutzt dafür die dann gerade sichtbare Seite; «afterprint» feuert dort sofort.
     Räumte man das Blatt wie bisher dort auf, zeigte die iOS-Druckvorschau die normale Seite. Darum bleibt das Blatt auf iOS als sichtbare Vollbild-Ebene
     (mit Schliessen/Drucken-Leiste, die im Druck ausgeblendet ist) stehen, bis die Person sie schliesst. Andere Browser: unverändertes Verhalten. */
  const clean=()=>{document.body.classList.remove('print-sheet2','ps2-ios-on');host.remove();window.removeEventListener('afterprint',clean);};
  if(ios){
    const bar=document.createElement('div');bar.className='ps2-ios-bar';
    const bc=document.createElement('button');bc.type='button';bc.className='btn';bc.textContent=t('pvClose');bc.addEventListener('click',clean);
    const bp=document.createElement('button');bp.type='button';bp.className='btn btn-accent';bp.textContent=t('pvPrint');bp.addEventListener('click',()=>window.print());
    bar.appendChild(bc);bar.appendChild(bp);host.appendChild(bar);
  }
  host.appendChild(sheet);
  const d=$('pvDlg');if(d&&d.open){if(d.close)d.close();else d.removeAttribute('open');}
  document.body.appendChild(host);document.body.classList.add('print-sheet2');
  if(ios){document.body.classList.add('ps2-ios-on');host.scrollTop=0;}else window.addEventListener('afterprint',clean);
  const go=()=>{ if(ios){requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()));} else window.print(); };
  if(sheet._logo&&sheet._logo.decode)sheet._logo.decode().then(go,go);else go(); // Logo zuerst fertig laden, sonst fehlt es im Ausdruck
}
function pvInit(){
  const d=$('pvDlg');if(!d||d._pvInit)return;d._pvInit=true;
  $('pvOrientL').addEventListener('change',()=>{PV.land=true;pvRender();});
  $('pvOrientP').addEventListener('change',()=>{PV.land=false;pvRender();});
  $('pvNames').addEventListener('change',e=>{PV.names=e.target.checked;pvRender();});
  $('pvExtras').addEventListener('change',e=>{PV.extras=e.target.checked;pvRender();});
  $('pvQr').addEventListener('change',e=>{PV.qr=e.target.checked;pvRender();});
  $('pvOne').addEventListener('change',e=>{PV.one=e.target.checked;pvRender();});
  // Seit 2.151.0: Sortieren und Filtern
  $('pvSort').addEventListener('change',e=>{PV.sort=e.target.value;pvRender();});
  {let tm=0;$('pvFName').addEventListener('input',e=>{PV.fName=e.target.value;clearTimeout(tm);tm=setTimeout(pvRender,220);});}
  $('pvFOpt').addEventListener('change',e=>{PV.fOpt=e.target.value;pvRender();});
  $('pvFVote').addEventListener('change',e=>{PV.fVote=e.target.value;pvRender();});
  $('pvColSort').addEventListener('change',e=>{PV.colSort=e.target.value;pvRender();});
  $('pvCols').addEventListener('change',e=>{const x=e.target.closest('[data-pvcol]');if(!x)return;const k=+x.dataset.pvcol;if(x.checked)PV.hide.delete(k);else PV.hide.add(k);pvRender();const n=$('pvCols').querySelector('[data-pvcol="'+k+'"]');if(n)n.focus();});
  $('pvFReset').addEventListener('click',()=>{PV.sort='in';PV.fName='';PV.fOpt='all';PV.fVote='all';PV.colSort='in';PV.hide=new Set();pvRender();$('pvSort').focus();});
  /* Manuelle Skalierung (seit 2.96.0): gültige Eingabe (30–200) wirkt sofort; beim Verlassen/Enter wird korrigiert (leer/ungültig → 100, sonst auf 30–200 begrenzt, ganze Zahl). */
  const sf=$('pvScale');
  sf.addEventListener('input',()=>{const v=parseFloat(sf.value);if(isFinite(v)&&v>=30&&v<=200){PV.scale=Math.round(v);pvRender();}});
  sf.addEventListener('change',()=>{let v=parseFloat(sf.value);v=isFinite(v)?Math.min(200,Math.max(30,Math.round(v))):100;PV.scale=v;sf.value=String(v);pvRender();});
  $('pvPrint').addEventListener('click',pvPrint);$('pvCloseBtn').addEventListener('click',pvClose);
  d.addEventListener('click',e=>{if(e.target===d)pvClose();}); // Klick auf den Hintergrund schliesst
  window.addEventListener('resize',()=>{if(d.open)pvFit();});
  d.addEventListener('close',()=>{const o=PV._opener;PV._opener=null;if(o&&o.focus&&document.contains(o))o.focus();});
}

/* ===================== Termin festlegen + Kalenderdatei (seit 2.30.0) =====================
   Der festgelegte Termin steht im verschlüsselten Umfrage-Inhalt (optionales Feld «final» = Wert einer Option).
   BACKWARD COMPATIBILITY: Umfragen ohne «final» verhalten sich unverändert; der Server sieht den Termin nicht.
   Festlegen = Premium-Funktion (Komfortprüfung im Browser); die .ics-Datei können alle Teilnehmenden laden. */
function finalOf(p){return p&&p.type==='date'&&typeof p.final==='string'&&p.options.includes(p.final)?p.final:'';}
function renderFinal(){
  const p=state.poll,fin=finalOf(p),b=$('finBanner');if(!b)return;
  /* Seit 2.67.0: Hinweis auch bei geschlossener Terminumfrage ohne Termin; Kalenderdatei nur wenn der Organisator sie freigeschaltet hatte (finIcs ≠ 0) */
  const closedDate=!!(p&&p.type==='date'&&p.closed);
  /* Seit 2.132.7: ohne festgelegten Termin kein eigener Hinweis mehr – der Kasten «Diese Umfrage ist beendet …» (closedNote) sagt dasselbe (vorher doppelt). */
  b.hidden=!fin;b.classList.toggle('is-closed',!fin&&closedDate);
  if(!b.hidden){
    $('finMain').hidden=!fin;if(fin)$('finText').textContent=fmtDate(fin);
    $('finInfo').textContent=t(fin?(p.closed?'finInfoClosed':'finInfoOpen'):'finInfoNoDate');
    $('finIcsBtn').hidden=!(fin&&p.finIcs!==0);
  }
  const box=$('finBox');if(!box)return;
  const show=!!state.admin&&p&&p.type==='date';box.hidden=!show;if(!show)return;
  const sel=$('finSelect'),keep=sel.value;
  sel.innerHTML='<option value="">'+esc(t('finPick'))+'</option>'+p.options.map((o,i)=>'<option value="'+i+'">'+esc(fmtDate(o))+'</option>').join('');
  sel.value=keep&&p.options[+keep]!==undefined?keep:(fin?String(p.options.indexOf(fin)):'');
  $('finClear').hidden=!fin;
}
async function finalSave(val,quiet){
  if(!state.admin)return false;
  try{
    const g=await fetch(TS_API+'&action=get&id='+encodeURIComponent(state.id));if(!g.ok)throw 0;
    const raw=await decrypt(state.key,(await g.json()).blob);
    /* Seit 2.67.0: «finIcs» (1/0) = Kalenderdatei (.ics) für Teilnehmende; nur mit aktivem Premium (additiv, fehlt = Altbestand, .ics erlaubt) */
    if(val){raw.final=val;raw.finIcs=proUnlocked()?1:0;}else{delete raw.final;delete raw.finIcs;}
    const blob=await encrypt(state.key,raw);
    const r=await fetch(TS_API+'&action=update_poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin,blob})});
    if(!r.ok)throw 0;
    if(val){state.poll.final=val;state.poll.finIcs=raw.finIcs;}else{delete state.poll.final;delete state.poll.finIcs;}
    if(!quiet){renderPoll();toast(t(val?'finSaved':'finCleared'));}
    return true;
  }catch(e){toast(t('errNet'));return false;}
}
function finalSet(){
  if(!proUnlocked()){toast(t('finNeedProToast'));return;} /* seit 2.67.1: kein Premium-Hinweis unter dem Knopf mehr (Badge am Titel genügt) */
  const i=$('finSelect').value;if(i==='')return toast(t('finPick'));
  finalSave(state.poll.options[+i]);
}
function finalClear(){finalSave('');}
if($('lsSize')){
  $('lsSize').addEventListener('input',e=>{const v=+e.target.value;$('lsOut').textContent=v+' px';document.documentElement.style.setProperty('--logo-h',v+'px');});
  $('lsSize').addEventListener('change',e=>logoSzSave(+e.target.value));
}
function icsEsc(s){return String(s??'').replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');}
function icsFold(l){const out=[];while(l.length>72){out.push(l.slice(0,72));l=' '+l.slice(72);}out.push(l);return out.join('\r\n');}
function buildIcs(p,fin){
  const m=String(fin).replace('T',' ').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/);if(!m)return '';
  const z=n=>String(n).padStart(2,'0'),ymd=d=>d.getFullYear()+z(d.getMonth()+1)+z(d.getDate());
  const start=new Date(+m[1],+m[2]-1,+m[3],m[4]?+m[4]:0,m[5]?+m[5]:0);
  let dt;
  if(m[4]){const dm=(p.type==='date'&&p.duration>0)?p.duration:60,end=new Date(start.getTime()+dm*60000);dt='DTSTART:'+ymd(start)+'T'+z(start.getHours())+z(start.getMinutes())+'00\r\nDTEND:'+ymd(end)+'T'+z(end.getHours())+z(end.getMinutes())+'00';}
  else{const end=new Date(start.getTime());end.setDate(end.getDate()+1);dt='DTSTART;VALUE=DATE:'+ymd(start)+'\r\nDTEND;VALUE=DATE:'+ymd(end);}
  const now=new Date(),stamp=now.getUTCFullYear()+z(now.getUTCMonth()+1)+z(now.getUTCDate())+'T'+z(now.getUTCHours())+z(now.getUTCMinutes())+z(now.getUTCSeconds())+'Z';
  const uid=Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>x.toString(16).padStart(2,'0')).join('');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//terminsuche.ch//Terminumfrage//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid+'@terminsuche.ch','DTSTAMP:'+stamp,dt,icsFold('SUMMARY:'+icsEsc(p.title)),p.desc?icsFold('DESCRIPTION:'+icsEsc(p.desc)):'',(p.type==='date'&&p.location)?icsFold('LOCATION:'+icsEsc(p.location)):'','END:VEVENT','END:VCALENDAR'].filter(Boolean);
  return lines.join('\r\n')+'\r\n';
}
function finalIcs(){
  const p=state.poll,fin=finalOf(p);if(!fin)return;
  const ics=buildIcs(p,fin);if(!ics)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
  a.download=(p.title||'Termin').replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,70)+'.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

/* ===================== Zusatzfragen (seit 2.32.0, Premium) =====================
   Poll: optionales Feld «extraFields» [{id,label,required}] (höchstens 5, Textfelder). Stimme: optionales Feld «extras» {id:Text}.
   BACKWARD COMPATIBILITY: Umfragen/Stimmen ohne diese Felder verhalten sich unverändert. Verschlüsselt wie alles andere.
   Hinweis: Wer den Teilnehmerlink kennt, kann die Angaben technisch entschlüsseln; die Ansicht zeigt sie nur im Admin-Bereich. */
const EXTRA_MAX=5;
state.extraVals={};
function extraFieldsOf(p){return p&&(p.type==='date'||(p.type==='text'&&p.textAnswerMode==='choice'))&&Array.isArray(p.extraFields)?p.extraFields.filter(x=>x&&typeof x.id==='string'&&typeof x.label==='string'&&x.label.trim()).slice(0,EXTRA_MAX):[];}
function extUsed(){return extPayloadFields().length>0;}
function extPayloadFields(){
  if(!$('extBox')||$('extBox').hidden)return [];
  const out=[];document.querySelectorAll('#extRows [data-ext]').forEach(el=>{const label=el.value.trim().slice(0,60);if(label){const i=el.dataset.ext;out.push({id:'x'+(out.length+1),label,required:!!document.querySelector('[data-extreq="'+i+'"]').checked});}});
  return out;
}
/* ===================== Bezeichnung des Namensfelds (seit 2.69.0, Organisation) =====================
   Poll: optionales Feld «nameLabel» (Text, höchstens 40 Zeichen), z. B. «Name Kind» statt «Dein Name». Nur Konten mit aktiver Organisations-Lizenz können es setzen;
   Teilnehmende sehen die Bezeichnung für jede Umfrage, die sie trägt. BACKWARD COMPATIBILITY: Umfragen ohne dieses Feld zeigen unverändert «Dein Name *». Verschlüsselt wie alles andere. */
const NAME_LBL_MAX=40;
function nameLbl(){const q=state.poll;return q&&typeof q.nameLabel==='string'&&q.nameLabel.trim()?q.nameLabel.trim().slice(0,NAME_LBL_MAX)+' *':t('vName');}
function nameLblPayload(){const b=$('nameBox'),i=$('nameLabel');if(!b||b.hidden||!i)return {};const v=i.value.trim().slice(0,NAME_LBL_MAX);return v?{nameLabel:v}:{};}
function nameBoxRender(){const b=$('nameBox');if(b)b.hidden=!PRO.orgOk;}
function extPayload(){const f=extPayloadFields();return f.length?{extraFields:f}:{};}
/* seit 2.86.0: «Verbindliche Antwort» ist keine Auswahl mehr, sondern Standard (nur Ja/Nein); requiredDecision wird fuer neue Umfragen aus dem Vielleicht-Kaestchen abgeleitet (BACKWARD COMPATIBILITY: Feld und Auswertung unveraendert). */
function reqChosen(){const m=$('fAllowMaybe');return !!m&&!m.closest('.field').hidden&&!m.checked;}
function maybeChosen(){const m=$('fAllowMaybe');return !!m&&m.checked&&!m.closest('.field').hidden;}
/* Seit 2.130.0: Bei Freitext-Abstimmungen steht «Vielleicht» als optionales Kästchen direkt unter der Standard-Antwortart «Ja / Nein» (#textMaybeSlot);
   bei Terminvorschlägen und «Teilnahme» an seinem bisherigen Platz. Es bleibt dasselbe Feld (#fAllowMaybe): Zustand, Speichern, Vorlagen, Entwürfe und
   Platzvergabe-Sperre unverändert. BACKWARD COMPATIBILITY: keine Daten- oder Feldänderung (allowMaybe wie bisher). */
function maybePlace(){
  const f=$('maybeField'),slot=$('textMaybeSlot');if(!f||!slot)return;
  if(!maybePlace.home){maybePlace.home=document.createComment('maybeField');f.parentNode.insertBefore(maybePlace.home,f);}
  const nest=state.pollType==='text';
  if(nest&&f.parentNode!==slot)slot.appendChild(f);
  else if(!nest&&f.parentNode===slot)maybePlace.home.parentNode.insertBefore(f,maybePlace.home.nextSibling);
  f.classList.toggle('is-nested',nest);
  const o=$('maybeOption');if(o)o.classList.toggle('sub-option',nest);
  slot.hidden=!nest||f.hidden;
}
function extVisibility(){const mf=$('fAllowMaybe');if(mf)mf.closest('.field').hidden=(state.pollType==='list'&&state.listFormat!=='rsvp')||(state.pollType==='text'&&state.textAnswerMode!=='choice');const b=$('extBox');if(b)b.hidden=state.pollType==='list'||(state.pollType==='text'&&state.textAnswerMode!=='choice');try{if($('proLic'))proRender();}catch(e){/* PRO noch nicht initialisiert */}slotUi(); /* seit 2.125.0 */maybePlace();}
/* ===================== Platzvergabe und verborgene Namen (seit 2.125.0) =====================
   1) «Option darf nur 1x gewählt werden» (Poll-Felder slotOnce, slotOne; nur Terminvorschläge und Ja/Nein-Abstimmungen):
      Sobald eine Stimme eine Option mit Ja belegt, ist sie für alle anderen gesperrt (Schloss in der Eintragszeile). «Vielleicht» ist dabei
      ausgeschaltet; «Pro Person nur eine Option» (slotOne, Standard an) verhindert, dass eine Person mehrere Optionen blockiert.
      Durchsetzung: im Browser (belegte Optionen nicht wählbar) UND auf dem Server über anonyme Platz-Kennungen («slots» bei vote/update_vote):
      HMAC-SHA-256 mit einem aus dem Umfrage-Schlüssel abgeleiteten Schlüssel über die Optionsnummer. Der Server sieht nur zufällig wirkende Werte
      und lehnt doppelte ab (409 slot_taken), auch bei gleichzeitigem Eintragen. Er erfährt nicht, welche Option belegt ist.
   2) «Namen sind für Teilnehmende nicht sichtbar» (Poll-Felder hideNames, nameKey {pub, priv}):
      Beim Erstellen entsteht ein ECDH-Schlüsselpaar (P-256). Der öffentliche Schlüssel steht im Umfrage-Block; der private liegt dort nur
      verschlüsselt mit einem Schlüssel aus dem Admin-Token (HKDF) – Teilnehmende können ihn also nicht öffnen, obwohl sie den Umfrage-Block lesen.
      Stimmen speichern Name und Zusatzangaben nur versiegelt im Feld «ns» (ephemeres ECDH → HKDF → AES-256-GCM); «name» bleibt leer.
      Teilnehmende sehen «Person 1, 2 …», der Admin-Link die echten Namen. Der Server sieht weiterhin nur Chiffrat (der Umfrage-Block bleibt mit
      dem Umfrage-Schlüssel verschlüsselt, den der Server nie erhält).
   BACKWARD COMPATIBILITY: Alle Felder sind additiv; fehlen sie, verhält sich die Umfrage wie bisher. Stimmen ohne «ns» (z. B. von einem noch
   zwischengespeicherten älteren Skript) werden bei verborgenen Namen für Teilnehmende ebenfalls ohne Namen angezeigt.
   BROWSER-KOMPATIBILITAET: nur Web Crypto (ECDH P-256, HKDF, HMAC, AES-GCM; pkcs8/raw-Import) – in Chromium, Firefox und Safari vorhanden. */
const NS_ENC=new TextEncoder();
function slotEligible(){return state.pollType==='date'||(state.pollType==='text'&&state.textAnswerMode==='choice');}
function slotChosen(){const s=$('fSlotOnce');return !!s&&s.checked&&slotEligible();}
/* Seit 2.151.0: «Pro Person nur eine Option» ist ein eigenes Kästchen (#fOneChoice) und gilt auch ohne Platzvergabe. slotOne bleibt für ältere Skripte gesetzt. */
function oneChosen(){const s=$('fOneChoice');return !!s&&s.checked&&slotEligible();}
function slotOneChosen(){return slotChosen()&&oneChosen();}
function hideNamesChosen(){const h=$('fHideNames');return !!h&&h.checked;}
/* Seit 2.126.0: «Maximale Eintragungen pro Termin/Option» – Anzahl aus Auswahl (1, 2, 3) oder «Andere Anzahl …» (1–999).
   slotCapForm(): Zahl 1–999, null = «Andere» mit ungültiger/leerer Eingabe. Poll-Feld slotMax nur, wenn > 1
   (BACKWARD COMPATIBILITY: Anzahl 1 erzeugt genau dieselben Daten wie 2.125.x; fehlt slotMax, gilt 1). */
function slotCapParse(v){v=String(v??'').trim();if(!/^[0-9]{1,3}$/.test(v))return null;const n=parseInt(v,10);return n>=1&&n<=999?n:null;}
function slotCapForm(){const sel=$('fSlotCap');if(!sel)return 1;if(sel.value==='other')return slotCapParse($('fSlotCapNum').value);return slotCapParse(sel.value)||1;}
function slotPayload(){const one=oneChosen()?{oneChoice:true}:{};if(!slotChosen())return one;const k=slotCapForm()||1;return {...one,slotOnce:true,slotOne:slotOneChosen(),...(k>1?{slotMax:k}:{})};} // seit 2.151.0 mit oneChoice
/* Formular auf eine Anzahl setzen (Vorlage, Entwurf, Kopie); ungültig/fehlend = 1 */
function setSlotCapUi(k){
  const sel=$('fSlotCap'),num=$('fSlotCapNum');if(!sel||!num)return;k=slotCapParse(k)||1;
  if(k<=3){sel.value=String(k);num.value='';}else{sel.value='other';num.value=String(k);}
  slotCapSync();
}
/* «Andere Anzahl …»: Zahlenfeld ein-/ausblenden, Hinweis/Fehler direkt beim Feld (nicht nur als Meldung) */
function slotCapSync(){
  const sel=$('fSlotCap'),w=$('fSlotCapNumWrap'),num=$('fSlotCapNum'),msg=$('slotCapMsg');if(!sel||!w||!num||!msg)return;
  const other=sel.value==='other';w.hidden=!other;msg.hidden=!other;
  if(!other){num.removeAttribute('aria-invalid');msg.classList.remove('is-err');msg.dataset.i='slotCapNumHint';msg.textContent=t('slotCapNumHint');}
}
function slotCapMark(bad){
  const num=$('fSlotCapNum'),msg=$('slotCapMsg');if(!num||!msg)return;
  if(bad)num.setAttribute('aria-invalid','true');else num.removeAttribute('aria-invalid');
  msg.classList.toggle('is-err',!!bad);msg.dataset.i=bad?'slotCapErr':'slotCapNumHint';msg.textContent=t(msg.dataset.i);
}
/* Vor dem Erstellen: bei «Andere Anzahl …» muss eine gültige Zahl stehen (sonst Fehler beim Feld + Fokus) */
function slotCapCheck(){if(!slotChosen()||slotCapForm()!==null)return true;slotCapMark(true);const n=$('fSlotCapNum');if(n){try{n.focus({preventScroll:false});}catch(e){n.focus();}}toast(t('slotCapErr'));return false;}
/* Formular: Unteroption ein-/ausblenden, «Vielleicht» bei Platzvergabe sperren (vorherigen Zustand merken und beim Ausschalten zurückgeben) */
function slotUi(){
  const f=$('slotField'),m=$('fAllowMaybe');if(!f||!m)return;
  f.hidden=!slotEligible();
  const on=slotChosen();
  $('slotOneBox').hidden=true; // seit 2.151.0: ersetzt durch #oneField (eigenes Kästchen)
  {const of=$('oneField');if(of)of.hidden=!slotEligible();}
  {const cb=$('slotCapBox');if(cb)cb.hidden=!on;slotCapSync();} // seit 2.126.0
  {const o=state.pollType==='text',l=$('slotOnceLbl'),h=$('slotOnceHintTxt'); // seit 2.126.0: «pro Termin» bzw. «pro Option»
   if(l){l.dataset.i=o?'slotCapO':'slotCapD';l.textContent=t(l.dataset.i);}if(h){h.dataset.i=o?'slotCapHintO':'slotCapHintD';h.textContent=t(h.dataset.i);}}
  if(on&&!m.disabled){m.dataset.prev=m.checked?'1':'0';m.checked=false;}
  if(!on&&m.disabled){m.checked=m.dataset.prev==='1';delete m.dataset.prev;}
  m.disabled=on;
  const mo=$('maybeOption');if(mo)mo.classList.toggle('is-off',on);
  const mn=$('maybeOffNote');if(mn)mn.hidden=!on;
}
/* Hinweis bei den Zusatzfragen: mit verborgenen Namen sind auch die Zusatzangaben nur mit dem Admin-Link lesbar */
function hideNamesUi(){const p=$('extPrivacy');if(!p)return;p.dataset.i=hideNamesChosen()?'extPrivacySealed':'extPrivacy';p.textContent=t(p.dataset.i);}
function slotFormBoot(){
  const s=$('fSlotOnce');if(s)s.addEventListener('change',slotUi);
  // seit 2.126.0: Anzahl. «Andere Anzahl …» setzt den Fokus ins Zahlenfeld; Eingabe nur Ziffern (max. 3), Prüfung beim Verlassen
  const cs=$('fSlotCap'),cn=$('fSlotCapNum');
  if(cs&&cn&&cs.dataset.ready!=='1'){cs.dataset.ready='1';
    cs.addEventListener('change',()=>{slotCapSync();if(cs.value==='other'){if(!cn.value)cn.value='4';try{cn.focus();cn.select();}catch(e){}}});
    cn.addEventListener('input',()=>{const v=cn.value.replace(/[^0-9]/g,'').slice(0,3);if(v!==cn.value)cn.value=v;if(cn.getAttribute('aria-invalid')==='true'&&slotCapParse(v)!==null)slotCapMark(false);});
    cn.addEventListener('blur',()=>{if(cs.value!=='other')return; /* Wechsel weg von «Andere»: keine Fehlermarkierung am verborgenen Feld */const k=slotCapParse(cn.value);if(k!==null){cn.value=String(k);slotCapMark(false);}else slotCapMark(true);});
    cn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();cn.blur();}});
  }
  const h=$('fHideNames');if(h)h.addEventListener('change',hideNamesUi);
  slotUi();hideNamesUi();
}
/* --- Krypto: Platz-Kennungen --- */
async function slotHmacKey(){
  if(state._slotKey&&state._slotKeyFor===state.id)return state._slotKey;
  const ikm=await crypto.subtle.importKey('raw',b64u.dec(state.keyB64),'HKDF',false,['deriveKey']);
  state._slotKey=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:NS_ENC.encode('tsu-slot|'+state.id),info:NS_ENC.encode('tsu-slot')},ikm,{name:'HMAC',hash:'SHA-256',length:256},false,['sign']);
  state._slotKeyFor=state.id;return state._slotKey;
}
/* Seit 2.126.0: Bei einer Höchstzahl k > 1 hat jede Option k Plätze (0 … k-1). Platz 0 nutzt dieselbe Kennung wie 2.125.x («slot|c»),
   Platz j > 0 die Kennung «slot|c|j». Der Server bleibt unverändert: Er lehnt nur doppelte Kennungen ab und erfährt weder Option noch Platz
   noch Höchstzahl. Welchen Platz eine Stimme belegt, steht verschlüsselt in der Stimme (additives Feld slotSeats {Option: Platz}).
   BACKWARD COMPATIBILITY: Stimmen ohne slotSeats (2.125.x, Höchstzahl 1) belegen Platz 0. */
async function slotTokens(choices,seats){
  const p=state.poll;if(!p||!p.slotOnce)return undefined; // undefined = Feld nicht senden (bisheriges Verhalten)
  const k=await slotHmacKey(),out=[];
  for(let c=0;c<p.options.length;c++)if(choices[c]===1){const j=seats&&Number.isInteger(seats[c])?seats[c]:0,sc=p._ord?p._ord[c]:c; // seit 2.131.0: Kennung über die gespeicherte Position (bleibt beim Bearbeiten gleich)
    out.push(b64u.enc(await crypto.subtle.sign('HMAC',k,NS_ENC.encode(j>0?'slot|'+sc+'|'+j:'slot|'+sc))));}
  return out;
}
function slotCap(){const p=state.poll;return p&&p.slotOnce?(p.slotMax||1):1;}
/* Platz einer Stimme v in Option c (nur sinnvoll, wenn v.choices[c]===1); fehlend/ungültig = 0 */
function slotSeatOf(v,c){const s=v&&v.slotSeats;if(!s||typeof s!=='object'||Array.isArray(s))return 0;const j=s[c];return Number.isInteger(j)&&j>=0&&j<999?j:0;}
/* Anzahl Ja-Eintragungen ANDERER Stimmen in Option c (exceptId = eigene Stimme beim Ändern/Bearbeiten) */
function slotCount(c,exceptId){return state.votes.reduce((n,v)=>n+(v._voteId!==exceptId&&Array.isArray(v.choices)&&v.choices[c]===1?1:0),0);}
/* Ist Option c voll? (Höchstzahl 1 = wie 2.125.x: eine andere Ja-Stimme genügt) */
function slotTaken(c,exceptId){const p=state.poll;if(!p||!p.slotOnce)return false;return slotCount(c,exceptId)>=slotCap();}
function slotOwnId(){return state.undo&&state.undo.editing?state.undo.voteId:null;}
function slotFreeCount(){const p=state.poll;return p.options.reduce((n,_,c)=>n+(slotTaken(c,null)?0:1),0);}
function slotFreePlaces(){const p=state.poll,k=slotCap();return p.options.reduce((n,_,c)=>n+Math.max(0,k-slotCount(c,null)),0);}
/* Plätze für eine neue/geänderte Stimme: bisherige Plätze der eigenen Stimme bleiben, sonst kleinster freier Platz. null = Höchstzahl 1 (kein Feld). */
function slotSeatsFor(choices,ownId){
  const p=state.poll,k=slotCap();if(!p||!p.slotOnce||k<=1)return null;
  const own=ownId?state.votes.find(v=>v._voteId===ownId):null,out={};
  for(let c=0;c<p.options.length;c++){if(choices[c]!==1)continue;
    if(own&&Array.isArray(own.choices)&&own.choices[c]===1&&own.slotSeats&&Number.isInteger(own.slotSeats[c])){out[c]=slotSeatOf(own,c);continue;}
    const used=new Set(state.votes.filter(v=>v._voteId!==ownId&&Array.isArray(v.choices)&&v.choices[c]===1).map(v=>slotSeatOf(v,c)));
    let j=0;while(used.has(j)&&j<k)j++;out[c]=j<k?j:0;}
  return out;
}
/* Eintragszelle: volle Option mit Schloss (Bedeutung nicht nur über Farbe: Symbol, Beschriftung für Screenreader, Tooltip) */
function slotLockedCell(c){const l=t(slotCap()>1?'slotFull':'slotTaken');return '<button type="button" class="vote-cell slot-taken" data-c="'+c+'" disabled aria-disabled="true" aria-label="'+esc(l)+'" title="'+esc(l)+'"><span class="tsi tsi-lock" aria-hidden="true"></span></button>';}
/* Summenzelle bei Höchstzahl > 1: «2 / 3» (zählt alle Stimmen, unabhängig vom Filter) */
function slotTallyHtml(c,n){const k=slotCap();if(k<=1)return String(n);const used=slotCount(c,null);return n+'<span class="tally-cap" title="'+esc(t('slotTallyT').replace('{n}',String(used)).replace('{k}',String(k)))+'"> / '+k+'</span>';}
/* Seit 2.132.9: Hinweis auf der Startansicht, wenn ein Link nicht geöffnet werden konnte (gelöscht, abgelaufen, unvollständig oder Netzwerkfehler). */
function loadErrShow(k){state.loadErr=k||null;const b=$('loadErr');if(!b)return;b.hidden=!k;if(!k)return;$('loadErrH').textContent=t(k);$('loadErrT').textContent=t(k==='errNet'?'loadErrNetHint':'loadErrHint');}
function renderPollNotes(){
  const p=state.poll,sn=$('slotNote'),nn=$('namesNote');
  if(sn){
    sn.hidden=!p.slotOnce;
    if(p.slotOnce){const free=slotFreeCount(),m=p.options.length,k=slotCap(),hd=sn.querySelector('strong');
      // seit 2.126.0: bei Höchstzahl > 1 Kopfzeile «Höchstens k Eintragungen pro Termin/Option» und freie Plätze statt freier Optionen
      if(hd)hd.textContent=k>1?t(p.type==='text'?'slotNoteHO':'slotNoteHD').replace('{k}',String(k)):t('slotNoteH');
      $('slotNoteText').textContent=(free?(k>1?t('slotNoteTN').replace('{n}',String(slotFreePlaces())).replace('{m}',String(m*k)):t('slotNoteT').replace('{n}',String(free)).replace('{m}',String(m))):t('slotNoneFree'))+(p._one&&!p.closed&&free?' '+t('slotNoteOne'):'');}
  }
  {const on=$('oneNote');if(on)on.hidden=!(p._one&&!p.slotOnce&&!p.closed);} // seit 2.151.0: Hinweis «Pro Person nur eine Option» (bei Platzvergabe steht er im Platzhinweis)
  if(nn){nn.hidden=!p.hideNames;if(p.hideNames)$('namesNoteText').textContent=t(state.admin&&state.nsPriv?'namesNoteTA':'namesNoteT');}
}
/* --- Krypto: verborgene Namen --- */
async function nsAdminKey(tok,pollId){
  const ikm=await crypto.subtle.importKey('raw',NS_ENC.encode(String(tok)),'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:NS_ENC.encode('tsu-name-key|'+pollId),info:NS_ENC.encode('tsu-name-key')},ikm,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function nsGenerate(){
  const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  return {pub:b64u.enc(await crypto.subtle.exportKey('raw',kp.publicKey)),pk8:new Uint8Array(await crypto.subtle.exportKey('pkcs8',kp.privateKey))};
}
async function nsWrap(pk8,tok,pollId){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:NS_ENC.encode('tsu-name-key|'+pollId)},await nsAdminKey(tok,pollId),pk8));
  const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return b64u.enc(out);
}
async function nsUnwrap(priv,tok,pollId){
  const d=b64u.dec(priv);
  const pk8=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:NS_ENC.encode('tsu-name-key|'+pollId)},await nsAdminKey(tok,pollId),d.slice(12));
  return crypto.subtle.importKey('pkcs8',pk8,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
}
async function nsAesKey(shared,pollId){
  const ikm=await crypto.subtle.importKey('raw',shared,'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:NS_ENC.encode(String(pollId)),info:NS_ENC.encode('tsu-name-seal')},ikm,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
/* Versiegeln: ephemerer Schlüssel(65) | IV(12) | Chiffrat – nur mit dem privaten Schlüssel des Admin-Links zu öffnen */
async function nsSeal(pubB64,pollId,obj){
  const pub=await crypto.subtle.importKey('raw',b64u.dec(pubB64),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const key=await nsAesKey(await crypto.subtle.deriveBits({name:'ECDH',public:pub},eph.privateKey,256),pollId);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:NS_ENC.encode('tsu-name-seal|'+pollId)},key,NS_ENC.encode(JSON.stringify(obj))));
  const ep=new Uint8Array(await crypto.subtle.exportKey('raw',eph.publicKey));
  const out=new Uint8Array(ep.length+12+ct.length);out.set(ep);out.set(iv,ep.length);out.set(ct,ep.length+12);return b64u.enc(out);
}
async function nsOpen(priv,pollId,s){
  const d=b64u.dec(s);if(d.length<65+12+16)throw new Error('ns');
  const ep=await crypto.subtle.importKey('raw',d.slice(0,65),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const key=await nsAesKey(await crypto.subtle.deriveBits({name:'ECDH',public:ep},priv,256),pollId);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(65,77),additionalData:NS_ENC.encode('tsu-name-seal|'+pollId)},key,d.slice(77));
  return JSON.parse(new TextDecoder().decode(pt));
}
/* Gespeicherte Form einer Stimme: bei verborgenen Namen Name und Zusatzangaben versiegeln (keepNs: unveränderte Altversiegelung übernehmen) */
async function nsWire(payload,keepNs){
  const p=state.poll;if(!p||!p.hideNames)return payload;
  if(!p.nameKey||!p.nameKey.pub)throw new Error('ns'); // ohne öffentlichen Schlüssel nie im Klartext speichern
  const w={...payload};delete w.name;delete w.extras;delete w._voteId;
  w.ns=keepNs||await nsSeal(p.nameKey.pub,state.id,payload.extras&&Object.keys(payload.extras).length?{n:payload.name,x:payload.extras}:{n:payload.name});
  w.name='';return w;
}
/* Nach dem Entschlüsseln (vor normalizeVoteData): echten Namen (Admin) bzw. «Person n» (Teilnehmende) einsetzen */
async function nsReveal(raw,anonNo){
  if(typeof raw.ns==='string'){raw._ns=raw.ns;
    if(state.nsPriv){try{const o=await nsOpen(state.nsPriv,state.id,raw.ns);raw.name=String(o&&o.n||'');if(o&&o.x&&typeof o.x==='object'&&!Array.isArray(o.x))raw.extras=o.x;else delete raw.extras;delete raw._anon;return raw;}catch(e){}}
  }else if(state.admin&&typeof raw.name==='string'&&raw.name.trim())return raw; // LEGACY: Klartextname (älteres Skript) – nur der Admin sieht ihn
  raw._anon=anonNo;raw.name=anonName(anonNo);delete raw.extras;return raw;
}
function anonName(n){return t('anonName').replace('{n}',String(n));}
setTimeout(slotFormBoot,0); // erst nach vollständiger Initialisierung (t/esc)
/* Server meldet «slot_taken»: aktuellen Stand neu laden (Eingaben bleiben), belegte Optionen werden gesperrt und abgewählt */
async function slotConflict(mayRetry){
  const keep={...state.myChoices},nm=getVoteName(),ex={...(state.extraVals||{})};
  try{await loadPoll(state.id,state.admin,state.keyB64);}catch(e){}
  state.myChoices=keep;state.voteName=nm;state.extraVals=ex;if($('vName'))$('vName').value=nm;
  if(state.editVoteId){state.editVoteId=null;state.editDraft=null;}
  // seit 2.126.0: Rückgabe true = alle gewählten Optionen haben noch freie Plätze (Aufrufer darf einmal erneut senden, keine Meldung)
  const yes=Object.keys(keep).map(Number).filter(c=>keep[c]===1);
  const retry=!!mayRetry&&slotCap()>1&&!state.editVoteId&&yes.length>0&&!yes.some(c=>slotTaken(c,slotOwnId()));
  renderPoll();if(!retry)toast(t('slotTakenErr'));
  return retry;
}
function renderExtras(){
  const p=state.poll,fields=extraFieldsOf(p),box=$('extraFill');if(!box)return;
  box.hidden=!fields.length||!!p.closed;
  if(!box.hidden){
    box.innerHTML='<strong>'+esc(t('extFillTitle'))+'</strong>'+fields.map(x=>'<div class="field"><label>'+esc(x.label)+(x.required?' *':'')+'</label><input type="text" data-extrafill="'+esc(x.id)+'" maxlength="250" value="'+esc(state.extraVals[x.id]||'')+'"></div>').join('');
    box.querySelectorAll('[data-extrafill]').forEach(el=>el.addEventListener('input',()=>{state.extraVals[el.dataset.extrafill]=el.value;}));
  }
  const ad=$('extraAdmin');if(!ad)return;
  ad.hidden=!(state.admin&&fields.length);
  if(!ad.hidden){
    const vs=filteredVotes();
    ad.innerHTML='<h3>'+esc(t('extAdminTitle'))+'</h3><div class="matrix-scroll"><table class="result-matrix"><thead><tr><th>'+esc(nameLbl().replace(/\s*\*$/,''))+'</th>'+fields.map(x=>'<th>'+esc(x.label)+'</th>').join('')+'</tr></thead><tbody>'+
      (vs.length?vs.map(v=>'<tr><td>'+esc(v.name)+'</td>'+fields.map(x=>'<td>'+esc((v.extras&&v.extras[x.id])||'')+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+(fields.length+1)+'">'+esc(t('extNone'))+'</td></tr>')+'</tbody></table></div>';
  }
}
function extCollect(){const out={};extraFieldsOf(state.poll).forEach(x=>{const v=String(state.extraVals[x.id]||'').trim().slice(0,250);if(v)out[x.id]=v;});return out;}
function extMissing(){return extraFieldsOf(state.poll).some(x=>x.required&&!String(state.extraVals[x.id]||'').trim());}
function eventDisplay(event){
  const datePart=[formatStoredDateTime(event.date),event.location].filter(Boolean).join(' · ');
  const endDate=event.endDate||event.date;
  const hasEnd=endDate&&endDate!==event.date;
  const timePart=[event.start,event.end].filter(Boolean).join('–');
  return [datePart,hasEnd?formatStoredDateTime(endDate):'',timePart].filter(Boolean).join(' · ');
}

function listIncludesNote(cfg){
  return cfg.includeNote===true||(cfg.includeNote===undefined&&cfg.format==='rsvp');
}
function listColumns(cfg){
  let cols;
  if(cfg.format==='rsvp')cols=[{key:'attendance',label:t('entryAttendance')}];
  else if(cfg.format==='textOnly')cols=cfg.primary.map((x,i)=>({key:'p'+(cfg._pi?cfg._pi[i]:i),label:x})); // seit 2.131.0: Schlüssel = gespeicherte Position
  else{const secondary=cfg.secondary.length?cfg.secondary:[t('entryValue')],sj=j=>cfg.secondary.length&&cfg._si?cfg._si[j]:j;cols=[];cfg.primary.forEach((p,i)=>secondary.forEach((q,j)=>cols.push({key:'p'+(cfg._pi?cfg._pi[i]:i)+'s'+sj(j),label:formatStoredDateTime(p)+' · '+formatStoredDateTime(q),type:'text'})));}
  if(listIncludesNote(cfg))cols.push({key:'note',label:t('entryNote'),type:'text'});
  return cols;
}

/* DARSTELLUNG (seit 2.3.0): Aufeinanderfolgende Terminoptionen am selben Tag (mehrere
   Uhrzeiten) teilen sich einen Kopf mit dem Datum und einen gemeinsamen Rahmen.
   Reine Anzeige – Reihenfolge, Spaltenindizes und gespeicherte Daten bleiben unverändert.
   BACKWARD COMPATIBILITY: Ohne mehrere Uhrzeiten am selben Tag (alle bestehenden
   Umfragen dieser Art) bleibt der Tabellenkopf exakt wie bisher. */
function dateGroups(p){
  if(!p||p.type!=='date'||!Array.isArray(p.options))return null;
  const groups=[];
  p.options.forEach((o,c)=>{
    const m=String(o||'').replace('T',' ').match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/);
    const last=groups[groups.length-1];
    if(m&&last&&last.d===m[1]){last.cols.push(c);last.times.push(m[2]);}
    else groups.push({d:m?m[1]:null,cols:[c],times:[m?m[2]:'']});
  });
  return groups.some(g=>g.d&&g.cols.length>1)?groups:null;
}
function groupColClasses(groups,n){
  const cls=new Array(n).fill('');
  (groups||[]).forEach(g=>{if(!g.d||g.cols.length<2)return;g.cols.forEach((c,i)=>{cls[c]='grp'+(i===0?' grp-s':'')+(i===g.cols.length-1?' grp-e':'');});});
  return cls;
}

/* DARSTELLUNG (seit 2.3.0): Alle Optionsspalten gleich breit und so schmal wie möglich.
   Zuerst schrumpft jede Spalte auf ihren Mindestinhalt (Kopf darf an Leerzeichen umbrechen),
   dann erhalten alle die Breite der breitesten. Reine Anzeige. */
/* Kompakter Datumskopf für schmale Spalten: Wochentag / Tag.Monat. / Jahr / Uhrzeit untereinander.
   Unbekannte Formate fallen auf die bisherige Darstellung zurück (BACKWARD COMPATIBILITY). */
function dateHeadHtml(o){
  const m=String(o||'').replace('T',' ').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?$/);
  if(!m)return esc(fmtDate(o));
  const wd=weekdays()[new Date(+m[1],+m[2]-1,+m[3]).getDay()];
  return '<span class="hd-wd">'+wd+'</span><span class="hd-dm">'+m[3]+'.'+m[2]+'.</span><span class="hd-yr">'+m[1]+'</span>'+(m[4]?'<span class="hd-tm">'+esc(fmtRange(m[4],curDur())).replace('–','–<wbr>')+'</span>':'');
}
function matrixColgroup(n){return '<colgroup><col>'+'<col class="opt-col">'.repeat(n)+(state.admin?'<col>':'')+'</colgroup>';}
/* KOMPAKTE ANSICHT (seit 2.94.0; ab 3 Optionen seit 2.94.3): nur Handy (max-width:720px), ab 3 Optionen, Standard = aus (wird bewusst nicht gespeichert – keine Cookies/kein Speicher).
   Gleiche Daten, gleiche Tabelle: Optionsspalten werden auf die Bildschirmbreite gestaucht, die Ja-Summe steht oben. Reine Darstellung. */
let COMPACT=false;
function compactEligible(){
  const m=$('matrix');
  return !!(m&&state.poll&&window.matchMedia&&matchMedia('(max-width:720px)').matches&&!TRANSPOSED&&!m.classList.contains('list-table')&&!m.classList.contains('t-matrix')&&m.querySelectorAll('col.opt-col').length>=3&&!m.querySelector('.response-input'));
}
function compactMoveTally(m,top){
  const tb=m.tBodies[0];if(!tb)return;
  const rows=[...tb.rows].filter(r=>r.cells[0]&&r.cells[0].classList.contains('tally'));if(!rows.length)return;
  if(top){const ref=[...tb.rows].find(r=>!(r.cells[0]&&r.cells[0].classList.contains('tally')));rows.forEach(r=>tb.insertBefore(r,ref||null));}
  else rows.forEach(r=>tb.appendChild(r));
}
function compactMetrics(m,n){
  const host=m.parentElement,W=host?host.clientWidth:360;
  const nm=Math.max(84,Math.min(118,W-n*46)),w=Math.max(44,Math.floor((W-nm)/n));
  return {w,nm};
}
function compactSet(m,cols,cp,w,nm){
  m.style.setProperty('--cp',cp.toFixed(3));
  const fc=m.querySelector('colgroup col:first-child');if(fc)fc.style.width=Math.round(nm)+'px';
  cols.forEach(c=>{c.style.width=Math.round(w)+'px';});
  m.style.setProperty('--opt-w',Math.round(w)+'px');m.style.setProperty('--nm-w',Math.round(nm)+'px');
}
function placePrintBtn(){
  const b=$('btnPrintPv'),tools=$('matrixTools'),below=$('matrixBelow');if(!b||!tools||!below)return;
  const mob=!!(window.matchMedia&&matchMedia('(max-width:720px)').matches),to=mob?below:tools;
  if(b.parentNode!==to)to.appendChild(b); // Handy: Druckvorschau unterhalb der Umfrage
}
function updateCompactUi(){
  const m=$('matrix'),btn=$('btnCompact');placePrintBtn();if(!m)return false;
  const ok=compactEligible();
  if(btn){btn.hidden=!ok;btn.setAttribute('aria-pressed',String(ok&&COMPACT));}
  if(!ok&&m.classList.contains('m-cmpx')){m.classList.remove('m-cmpx');m.style.removeProperty('--cp');compactMoveTally(m,false);}
  return ok;
}
(function(){const m=document.getElementById('matrix');if(m&&window.MutationObserver)new MutationObserver(()=>{try{updateCompactUi();}catch(e){}}).observe(m,{childList:true,attributes:true,attributeFilter:['class']});})(); // Schalter/Zustand auch nach «Zeilen und Spalten tauschen» aktuell halten
function toggleCompact(){
  const m=$('matrix'),btn=$('btnCompact');if(!m||!btn||toggleCompact._busy||!compactEligible())return;
  const to=!COMPACT,cols=[...m.querySelectorAll('col.opt-col')],n=cols.length,px=v=>parseFloat(v)||0;
  const fcell=()=>m.querySelector('tbody td:first-child');
  state.voteName=getVoteName()||state.voteName;
  COMPACT=to;btn.setAttribute('aria-pressed',String(to));
  if(RM_TERMIN||!window.requestAnimationFrame||m.querySelectorAll('td,th').length>400){equalizeMatrix();return;}
  let from,dest;
  if(to){
    from={w:px(m.style.getPropertyValue('--opt-w')),nm:fcell()?fcell().getBoundingClientRect().width:118,cp:0};
    const mt=compactMetrics(m,n);dest={w:mt.w,nm:mt.nm,cp:1};
    m.classList.add('m-cmpx');compactMoveTally(m,true);compactSet(m,cols,0,from.w,from.nm);
  }else{
    from={w:px(m.style.getPropertyValue('--opt-w')),nm:fcell()?fcell().getBoundingClientRect().width:118,cp:1};
    equalizeMatrix(); // Normalzustand (Zielmasse) messen
    dest={w:px(m.style.getPropertyValue('--opt-w')),nm:fcell()?fcell().getBoundingClientRect().width:118,cp:0};
    m.classList.add('m-cmpx');compactSet(m,cols,1,from.w,from.nm);
  }
  toggleCompact._busy=true;const t0=performance.now(),D=300,ease=x=>1-Math.pow(1-x,3);
  const step=now=>{
    const k=Math.max(0,Math.min(1,(now-t0)/D)),e=ease(k);
    compactSet(m,cols,from.cp+(dest.cp-from.cp)*e,from.w+(dest.w-from.w)*e,from.nm+(dest.nm-from.nm)*e);
    if(k<1)requestAnimationFrame(step);else{toggleCompact._busy=false;equalizeMatrix();}
  };
  requestAnimationFrame(step);
}
function equalizeMatrix(tries){
  const m=$('matrix');if(!m)return;
  const compactOk=updateCompactUi();
  if(m.classList.contains('list-table'))return;
  // Solange die Tabelle noch ausgeblendet ist, lässt sich nichts messen → kurz danach erneut
  // Das Laden grosser Umfragen (Entschlüsseln vieler Stimmen) kann dauern → bis zu 10 s nachfassen
  if(!m.offsetParent){if((tries|0)<100)setTimeout(()=>equalizeMatrix((tries|0)+1),100);return;}
  const cols=[...m.querySelectorAll('col.opt-col')];if(!cols.length)return;
  if(COMPACT&&compactOk){ // Kompakte Ansicht (Endzustand)
    const mt=compactMetrics(m,cols.length);m.classList.add('m-cmpx');compactSet(m,cols,1,mt.w,mt.nm);compactMoveTally(m,true);nameAutosize($('vName'));return;
  }
  if(m.classList.contains('m-cmpx')&&!toggleCompact._busy){m.classList.remove('m-cmpx');m.style.removeProperty('--cp');compactMoveTally(m,false);const fc0=m.querySelector('colgroup col:first-child');if(fc0)fc0.style.removeProperty('width');}
  m.style.setProperty('--opt-w','0px');cols.forEach(c=>{c.style.width='1px';});
  const row=[...m.tBodies[0]?.rows||[]].find(r=>r.cells.length>=cols.length+1&&[...r.cells].every(td=>td.colSpan===1));
  if(!row)return;
  const sc=m.offsetWidth?(m.getBoundingClientRect().width/m.offsetWidth)||1:1; // seit 2.129.0: in der verkleinerten Live-Vorschau (transform: scale) in Layout-Pixel umrechnen
  const w=Math.ceil(Math.max(...cols.map((_,i)=>row.cells[i+1].getBoundingClientRect().width))/sc);
  cols.forEach(c=>{c.style.width=w+'px';});
  // Zusätzlich als Mindestbreite der Zellen: Ist die Tabelle breiter als der Bildschirm (Handy,
  // Adminspalte), dürfen Spaltenbreiten sonst unterschiedlich stark gestaucht werden.
  m.style.setProperty('--opt-w',w+'px');
  // seit 2.74.0 (Handy): freie Breite der Namensspalte geben, damit die ganze Bildschirmbreite genutzt wird
  m.style.removeProperty('--nm-w');
  try{
    if(window.matchMedia('(max-width:720px)').matches){
      const host=m.parentElement,W=host?host.clientWidth:0,fc=m.querySelector('tr.vote-entry-row td:first-child')||m.querySelector('tbody td:first-child');
      if(W&&fc){const free=W-m.offsetWidth;if(free>2)m.style.setProperty('--nm-w',Math.floor(fc.offsetWidth+free)+'px');}
    }
  }catch(e){}
  nameAutosize($('vName'));
}

/* seit 2.19.0/2.19.1: Die Umfrageseite ist nur so breit wie nötig (max. 90 % des Bildschirms) und zentriert */
function fitPollWidth(){
  const wr=document.querySelector('.wrap');const m=$('matrix');if(!wr||!m)return;
  if(!wr.classList.contains('poll-view')||window.innerWidth<=720){wr.style.removeProperty('--pv-w');return;}
  /* seit 2.89.9: Mindestbreite = Startseitenbreite (1040 px, Rand 67 px = 906 px Inhalt); bei breiter Tabelle wächst die Seite bis zur Fensterbreite.
     BACKWARD COMPATIBILITY: nur Layout; Daten und Tabelleninhalt unverändert. */
  const cw=document.documentElement.clientWidth||window.innerWidth;
  wr.style.setProperty('--pv-w',cw+'px');
  const need=Math.ceil(m.getBoundingClientRect().width)+2*(parseFloat(getComputedStyle(wr).paddingLeft)||0)+4;
  wr.style.setProperty('--pv-w',Math.min(cw,Math.max(1040,need))+'px');
}
let fitQueued=0;
function queueFit(){if(fitQueued)return;fitQueued=requestAnimationFrame(()=>{fitQueued=0;fitPollWidth();});}
(function(){const m=document.getElementById('matrix');if(m&&window.MutationObserver)new MutationObserver(queueFit).observe(m,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});window.addEventListener('resize',queueFit);})();
let equalizeTimer=0;
window.addEventListener('resize',()=>{clearTimeout(equalizeTimer);equalizeTimer=setTimeout(equalizeMatrix,150);});

/* ANSICHT DREHEN (seit 2.17.0): gleiche Daten, gleiche Stimmenformate – nur die Darstellung der Terminumfrage wird gedreht.
   Normal: Zeilen = Teilnehmende, Spalten = Termine. Gedreht: Zeilen = Termine, Spalten = Teilnehmende (links: Termin, dann Eintragung, Summe, Teilnehmende). */
const RM_TERMIN=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function toggleTranspose(){
  const sc=document.querySelector('.matrix-scroll'),btn=$('btnTranspose'),m=$('matrix');
  if(toggleTranspose._busy)return;
  state.voteName=getVoteName()||state.voteName;
  TRANSPOSED=!TRANSPOSED;try{sessionStorage.setItem('tsu_transpose',TRANSPOSED?'1':'0');}catch(e){}
  if(RM_TERMIN||!sc||!sc.animate){renderPoll();return;}
  toggleTranspose._busy=true;
  /* BROWSER-KOMPATIBILITAET (seit 2.83.2): Firefox (und sehr grosse Tabellen) rendern 3D-Drehung + Unschärfe + Einzelanimation jeder Zelle sehr langsam
     (Ruckeln, lange Wartezeit). Dort nur ein kurzes Ein-/Ausblenden der Tabelle – gleiche Daten, gleiche Darstellung, keine Zellanimation. */
  if(IS_FIREFOX||m.querySelectorAll('td,th').length>150){
    btn.classList.remove('spin');
    const o2=sc.animate([{opacity:1},{opacity:0}],{duration:90,easing:'ease-out',fill:'forwards'});
    const fin=()=>{try{renderPoll();}finally{o2.cancel();try{sc.animate([{opacity:0},{opacity:1}],{duration:140,easing:'ease-out'});}catch(e){}toggleTranspose._busy=false;}};
    o2.onfinish=fin;o2.oncancel=()=>{toggleTranspose._busy=false;};
    return;
  }
  // 1) Symbol dreht sich, Ring-Impuls am Schalter  2) Tabelle klappt weg (3D-Drehung)  3) neu zeichnen, Tabelle klappt herein, Zellen poppen gestaffelt auf
  btn.classList.remove('spin');void btn.offsetWidth;btn.classList.add('spin');
  const away={transform:'perspective(1100px) rotateY(-72deg) scale(.88)',opacity:0,filter:'blur(3px)'},home={transform:'perspective(1100px) rotateY(0deg) scale(1)',opacity:1,filter:'blur(0px)'};
  const out=sc.animate([home,away],{duration:240,easing:'cubic-bezier(.5,0,.9,.5)',fill:'forwards'});
  out.onfinish=()=>{
    renderPoll();out.cancel();
    [...m.rows].forEach((tr,r)=>[...tr.cells].forEach((c,k)=>c.style.setProperty('--i',String(Math.min(r+k,14)))));
    m.classList.add('t-pop');
    const inn=sc.animate([{transform:'perspective(1100px) rotateY(72deg) scale(.88)',opacity:0,filter:'blur(3px)'},home],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.12)'});
    const done=()=>{toggleTranspose._busy=false;};
    inn.onfinish=done;inn.oncancel=done;
    setTimeout(()=>{m.classList.remove('t-pop');btn.classList.remove('spin');done();},1400);
  };
  out.oncancel=()=>{toggleTranspose._busy=false;};
}
function rowHeadHtml(o){
  const m=String(o||'').replace('T',' ').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}:\d{2}))?$/);
  if(!m)return '<span class="rd-d">'+esc(fmtDate(o))+'</span>';
  const wd=weekdays()[new Date(+m[1],+m[2]-1,+m[3]).getDay()];
  return '<span class="rd-d"><b>'+wd+'</b> '+m[3]+'.'+m[2]+'.'+m[1]+'</span>'+(m[4]?'<span class="rd-t">'+esc(fmtRange(m[4],curDur()))+'</span>':'');
}
/* Allgemeine gedrehte Darstellung für ALLE Umfragetypen (Termine, Freitext-Auswahl, Freitext-Antworten/Zahlen, Eintragungslisten).
   c = {rows:[{head,cls}], votes, entry:null|{head,cell(i)}, sums:null|{yes,maybe,best(i)}, voteHead(v,editing), voteCell(v,i,editing), wide, afterRender}
   Reine Anzeige: gleiche Daten, gleiche Ids/Attribute (data-c, data-response, data-edit-*) wie in der normalen Ansicht. */
function renderMatrixTransposed(c){
  const m=$('matrix'),votes=c.votes,nV=votes.length,entry=c.entry,nSum=c.sums?(c.sums.maybe?2:1):0;
  // Feste Spaltenbreiten (table-layout:fixed): zuverlässig auf Desktop, Tablet und Handy; breite Tabellen scrollen waagrecht, die erste Spalte bleibt stehen.
  let html='<colgroup><col class="t-c-first">'+(entry?'<col class="t-c-entry">':'')+'<col class="t-c-sum">'.repeat(nSum)+'<col class="t-c-v">'.repeat(nV)+'</colgroup><thead><tr><th class="t-corner"></th>';
  if(entry)html+='<th class="t-entry-head">'+entry.head+'</th>';
  const sh=x=>esc(x).replace(/^Teil/,'Teil­');
  if(c.sums)html+='<th class="t-sum-head">'+sh(t('tally'))+'</th>'+(c.sums.maybe?'<th class="t-sum-head">'+sh(t('maybeTally'))+'</th>':'');
  for(const v of votes){const editing=!!(state.admin&&state.editVoteId===v._voteId);html+='<th class="t-v-head">'+c.voteHead(v,editing)+'</th>';}
  html+='</tr></thead><tbody>';
  c.rows.forEach((r,i)=>{
    html+='<tr class="'+(r.cls||'')+'"><td class="t-rowhead">'+r.head+'</td>';
    if(entry)html+=entry.cell(i);
    if(c.sums)html+='<td class="tally '+c.sums.best(i)+'">'+(c.sums.fmt?c.sums.fmt(i,c.sums.yes[i]):c.sums.yes[i])+'</td>'+(c.sums.maybe?'<td class="tally">'+c.sums.maybe[i]+'</td>':'');
    for(const v of votes){const editing=!!(state.admin&&state.editVoteId===v._voteId);html+=c.voteCell(v,i,editing);}
    html+='</tr>';
  });
  if(state.admin&&nV){
    html+='<tr class="t-actions"><td class="t-rowhead"></td>'+(entry?'<td></td>':'')+'<td></td>'.repeat(nSum);
    for(const v of votes){
      const editing=state.editVoteId===v._voteId;
      html+=editing?'<td><div class="edit-actions t-stack"><button class="admin-row-btn" data-act="saveVoteEdit">'+esc(t('savePerson'))+'</button><button class="admin-row-btn" data-act="cancelVoteEdit">'+esc(t('cancelEdit'))+'</button></div></td>'
        :'<td><div class="admin-actions t-stack"><button class="admin-row-btn" data-act="beginVoteEdit" data-arg="'+esc(v._voteId)+'">'+esc(t('editPerson'))+'</button><button class="admin-row-btn danger" data-act="deleteSingleVote" data-arg="'+esc(v._voteId)+'">'+esc(t('deletePerson'))+'</button></div></td>';
    }
    html+='</tr>';
  }
  html+='</tbody>';
  m.classList.remove('list-table');m.classList.add('t-matrix');m.classList.toggle('t-wide',!!c.wide);
  m.style.setProperty('--opt-w','0px');m.style.setProperty('--t-n',String(nV));m.style.setProperty('--t-sum-n',String(nSum));m.style.setProperty('--t-has-entry',entry?'1':'0');
  m.innerHTML=html;
  votes.forEach((v,k)=>{if(!undoOf(v._voteId))return;const ci=1+(entry?1:0)+nSum+k;[...m.rows].forEach(r=>{const x=r.cells[ci];if(x&&!r.classList.contains('t-actions')){x.classList.add('own-col');x.dataset.own=v._voteId;}});}); // seit 2.152.0: eigene Antwort = Spalte
  if(c.afterRender)c.afterRender();syncVoteName();updateFilterSummary(nV);
}
const nameEntryHead=()=>'<textarea id="vName" class="vote-name-input" rows="1" maxlength="60" autocomplete="name" enterkeyhint="done" spellcheck="false" placeholder="'+esc(nameLbl())+'">'+esc(getVoteName())+'</textarea><span class="inline-vote-hint">'+esc(t('vNameInlineHint'))+'</span><button class="btn btn-accent btn-sm entry-submit" data-act="submitVote">'+esc(t(undoEditingNow()?'undoSave':'vSubmit'))+'</button>';
const nameVoteHead=(v,editing)=>editing?'<input class="edit-input" id="editName" maxlength="120" value="'+esc(state.editDraft.name||'')+'">':'<span class="t-name">'+esc(v.name||'')+'</span>'+ownBtnHtml(undoOf(v._voteId));
/* Spaltenstil der Vorlage zurücksetzen, wenn die normale Ansicht gezeichnet wird */
function resetTransposedStyle(){const m=$('matrix');m.classList.remove('t-matrix','t-wide');['--t-n','--t-sum-n','--t-has-entry'].forEach(k=>m.style.removeProperty(k));}

/* Seit 2.131.0: «keine Antwort» (null) – Option wurde nach dieser Stimme hinzugefügt. Bedeutung nicht nur über Farbe: Strich, Tooltip, Text für Screenreader. */
function noAnsTd(cls){const l=esc(t('noAnswer'));return '<td class="'+(cls?cls+' ':'')+'no-ans" title="'+l+'"><span aria-hidden="true">–</span><span class="ts-sr">'+l+'</span></td>';}
function noAnsOpt(ch){return ch===null||ch===undefined?'<option value="" selected>– '+esc(t('noAnswer'))+'</option>':'';}
function renderPoll(){

  const p=state.poll;if(!p)return;

  applyBranding(p);logoSzRender();
  mlSwitchRender();if(state.admin)mlLinksRender('mlLinksA','mlla');else{const a=$('mlLinksA');if(a){a.hidden=true;a.innerHTML='';}} // seit 2.148.0
  $('pollTitle').textContent=p.title;if(RT)RT.render($('pollDesc'),p.desc||'',p.descFmt);else $('pollDesc').textContent=p.desc||''; // seit 2.122.0: formatiert
  {const pi=$('pollInfo');if(pi){pi.textContent='';const parts=[];if(p.type==='date'&&p.location)parts.push([t('locLabel'),p.location]);if(p.type==='date'&&p.duration>0)parts.push([t('durLabel'),durText(p.duration)]);parts.forEach(([k,v])=>{const sp=document.createElement('span');sp.className='poll-info-item';const b=document.createElement('b');b.textContent=k+': ';sp.append(b,document.createTextNode(v));pi.appendChild(sp);});pi.hidden=!parts.length;}}
  {const mt2=$('matrixTools');if(mt2){mt2.hidden=false;const b=$('btnTranspose');if(b)b.setAttribute('aria-pressed',String(TRANSPOSED));}}
  renderFinal();renderExtras();renderAttachment();
  {const cn=$('closedNote');if(cn){cn.hidden=!p.closed;const sp=cn.querySelector('.closed-note-txt span');if(sp){sp.dataset.i=state.admin?'closedNoteAdmin':'closedNote';sp.textContent=t(sp.dataset.i);}}} // seit 2.98.0: Hinweis «beendet, nur noch ansehen» oberhalb der Tabellen-Schalter; seit 2.132.9 eigener Text für den Admin (darf Einträge weiter bearbeiten/löschen)

  const expiryDate=new Date(p.expiresAt*1000);
  const expiryFormatted=String(expiryDate.getDate()).padStart(2,'0')+'.'+String(expiryDate.getMonth()+1).padStart(2,'0')+'.'+expiryDate.getFullYear();
  $('pollMetaText').textContent=t('metaExp').replace('{date}',expiryFormatted)+(p.closed&&!$('closedNote')?' · '+t('closed'):''); // seit 2.132.9: «beendet» nicht doppelt (steht im Hinweis oben)

  // Seit 2.3.0: Bei Termin- und Freitext-Umfragen steht die Eintragung zuoberst in der Tabelle
  // (mit eigener Abstimmen-Schaltfläche); das Panel unter dem Titel dient nur noch der Eintragungsliste.
  $('votePanel').hidden=!!p.closed||p.type!=='list';$('adminPanel').hidden=!state.admin;{const cb=document.querySelector('#adminPanel [data-act="closeAsk"]');if(cb)cb.hidden=!!p.closed;} /* seit 2.132.6: «Umfrage beenden» nur bei offener Umfrage */partLinkFill();dupRender();editRender(); // seit 2.121.0; seit 2.131.0 Bearbeiten
  orgAdminBox();
  if(p.hideNames)state.votes.forEach(v=>{if(v._anon)v.name=anonName(v._anon);}); // seit 2.125.0: «Person n» in der aktuellen Sprache
  renderPollNotes(); // seit 2.125.0
  if(state.admin)setupAdminFilters();
  if(p.type==='list'){{const na=$('noAnsNote');if(na)na.hidden=true;}renderEntryList();return;}
  $('listEventHeading').hidden=true;$('listEventHeading').textContent='';

  {const na=$('noAnsNote');if(na)na.hidden=!(p.type!=='list'&&!(p.type==='text'&&p.textAnswerMode!=='choice')&&state.votes.some(v=>Array.isArray(v.choices)&&v.choices.includes(null)));} // seit 2.131.0
  if(p.type==='text'&&p.textAnswerMode!=='choice'){renderTextResponses();return;}

  const sym={1:'✓',2:'~',0:'✕'};
  const currentName=getVoteName();

  const visibleVotes=state.admin?filteredVotes():state.votes;
  const yesTallies=p.options.map((_,c)=>visibleVotes.reduce((s,v)=>s+(v.choices[c]===1?1:0),0));
  const maybeTallies=p.options.map((_,c)=>visibleVotes.reduce((s,v)=>s+(v.choices[c]===2?1:0),0));
  const showMaybeTallies=maybeTallies.some(n=>n>0);

  const best=Math.max(...yesTallies,0);

  const groups=dateGroups(p),gc=groupColClasses(groups,p.options.length);
  /* Seit 2.67.10: Ist ein Termin festgelegt («final»), wird die GANZE Terminspalte (Kopf, Stimmen, Summe) klar hervorgehoben (Klasse fin-col). Reine Anzeige;
     die Best-Option-Hervorhebung bleibt wie vorgegeben nur auf der Summenzelle. BACKWARD COMPATIBILITY: ohne «final» unverändert. */
  const finI=finalOf(p)?p.options.indexOf(finalOf(p)):-1;
  if(finI>=0)gc[finI]=(gc[finI]+' fin-col').trim();
  const finTh=c=>c===finI?' fin-col':'';
  // UX-Vorgabe (Projektbeschreibung): Beste Option nur auf der Summenzelle hervorheben, nicht auf der ganzen Spalte.
  const bestCls=c=>!p.slotOnce&&yesTallies[c]===best&&best>0?'best':''; // seit 2.125.0: bei Platzvergabe keine «beste» Option
  const cls=(...a)=>a.filter(Boolean).join(' ');
  const adminTh=state.admin?'<th'+(groups?' rowspan="2"':'')+'>'+esc(t('actions'))+'</th>':'';

  const isDate=p.type!=='text';
  if(TRANSPOSED){
    if(p.slotOnce&&!p.closed)p.options.forEach((_,c)=>{if(slotTaken(c,slotOwnId()))state.myChoices[c]=0;}); // seit 2.125.0
    const maybeOn=showMaybeTallies;
    renderMatrixTransposed({
      votes:visibleVotes,
      rows:p.options.map((o,ci)=>({head:isDate?rowHeadHtml(o):'<span class="rd-d">'+esc(o)+'</span>',cls:gc[ci].replace(/grp/g,'tg')})),
      entry:p.closed?null:{head:nameEntryHead(),cell:ci=>'<td class="t-entry">'+(slotTaken(ci,slotOwnId())?slotLockedCell(ci):'<button class="vote-cell" data-c="'+ci+'" data-v="'+(state.myChoices[ci]??'')+'" data-act="cycle" aria-label="'+esc(cellAria(state.myChoices[ci]))+'">'+(sym[state.myChoices[ci]]??'·')+'</button>')+'</td>'},
      sums:{yes:yesTallies,maybe:maybeOn?maybeTallies:null,best:bestCls,fmt:p.slotOnce?slotTallyHtml:null}, // seit 2.126.0: «n / k»
      voteHead:nameVoteHead,
      voteCell:(v,ci,editing)=>{
        if(editing){const d=state.editDraft;return '<td><select class="edit-select" data-edit-choice="'+ci+'">'+noAnsOpt(d.choices[ci])+'<option value="1" '+(d.choices[ci]===1?'selected':'')+(slotTaken(ci,state.editVoteId)?' disabled':'')+'>'+esc(t('yes'))+'</option>'+(p.allowMaybe||d.choices[ci]===2?'<option value="2" '+(d.choices[ci]===2?'selected':'')+'>'+esc(t('maybe'))+'</option>':'')+'<option value="0" '+(d.choices[ci]===0?'selected':'')+'>'+esc(t('no'))+'</option></select></td>';}
        const ch=v.choices[ci];if(ch===null)return noAnsTd('');return '<td style="color:'+(ch===1?'var(--yes)':ch===2?'var(--maybe)':'var(--no)')+';font-weight:700">'+(sym[ch]??'')+'</td>';}
    });
    return;
  }
  resetTransposedStyle();
  let html=matrixColgroup(p.options.length);
  if(groups){
    html+='<thead><tr><th rowspan="2"></th>'+groups.map(g=>g.d&&g.cols.length>1
      ?`<th colspan="${g.cols.length}" class="day-head grp grp-s grp-e">${esc(fmtDate(g.d))}</th>`
      :`<th rowspan="2" class="date-head${finTh(g.cols[0])}">${dateHeadHtml(p.options[g.cols[0]])}</th>`).join('')+adminTh+'</tr><tr class="time-row">'+
      groups.filter(g=>g.d&&g.cols.length>1).map(g=>g.cols.map((c,i)=>`<th class="${cls('time-head',gc[c])}">${esc(fmtRange(g.times[i],curDur()))}</th>`).join('')).join('')+'</tr></thead><tbody>';
  }else{
    html+='<thead><tr><th></th>'+p.options.map((o,c)=>
      p.type==='text'?`<th>${esc(o)}</th>`:`<th class="date-head${finTh(c)}">${dateHeadHtml(o)}</th>`).join('')+adminTh+'</tr></thead><tbody>';
  }

  // Seit 2.3.0: Eintragung zuoberst, damit niemand bis ans Ende der Liste scrollen muss.
  if(!p.closed){
    // Seit 2.7.0: Jede Option ist in der Eintragszeile mit «Nein» (0) vorbelegt; Antippen wechselt auf «Ja».
    // Betrifft nur die Eingabe neuer Stimmen (Ja/Nein/Vielleicht-Modus); gespeicherte Stimmen und das
    // Stimmenformat {name, choices[]} bleiben unverändert (BACKWARD COMPATIBILITY).
    if(p.type!=='list'&&!(p.type==='text'&&p.textAnswerMode!=='choice'))p.options.forEach((_,c)=>{if(state.myChoices[c]===undefined)state.myChoices[c]=0;});
    if(p.slotOnce)p.options.forEach((_,c)=>{if(slotTaken(c,slotOwnId()))state.myChoices[c]=0;}); // seit 2.125.0: belegte Optionen nie mitsenden
    html+='<tr class="vote-entry-row"><td><textarea id="vName" class="vote-name-input" rows="1" maxlength="60" autocomplete="name" enterkeyhint="done" spellcheck="false" placeholder="'+esc(nameLbl())+'">'+esc(currentName)+'</textarea><span class="inline-vote-hint">'+esc(t('vNameInlineHint'))+'</span><button class="btn btn-accent btn-sm entry-submit" data-act="submitVote">'+esc(t(undoEditingNow()?'undoSave':'vSubmit'))+'</button></td>'+p.options.map((_,c)=>
      `<td class="${gc[c]}">${slotTaken(c,slotOwnId())?slotLockedCell(c):`<button class="vote-cell" data-c="${c}" data-v="${state.myChoices[c]??''}" data-act="cycle" aria-label="${esc(cellAria(state.myChoices[c]))}">${sym[state.myChoices[c]]??'·'}</button>`}</td>`).join('')+(state.admin?'<td></td>':'')+'</tr>';
  }

  for(const v of visibleVotes){
    const editing=state.admin&&state.editVoteId===v._voteId;
    if(editing){
      const d=state.editDraft;
      html+='<tr><td><input class="edit-input" id="editName" maxlength="120" value="'+esc(d.name||'')+'"></td>'+p.options.map((_,c)=>'<td class="'+gc[c]+'"><select class="edit-select" data-edit-choice="'+c+'">'+noAnsOpt(d.choices[c])+'<option value="1" '+(d.choices[c]===1?'selected':'')+(slotTaken(c,state.editVoteId)?' disabled':'')+'>'+esc(t('yes'))+'</option>'+(p.allowMaybe||d.choices[c]===2?'<option value="2" '+(d.choices[c]===2?'selected':'')+'>'+esc(t('maybe'))+'</option>':'')+'<option value="0" '+(d.choices[c]===0?'selected':'')+'>'+esc(t('no'))+'</option></select></td>').join('')+'<td><div class="edit-actions"><button class="admin-row-btn" data-act="saveVoteEdit">'+esc(t('savePerson'))+'</button><button class="admin-row-btn" data-act="cancelVoteEdit">'+esc(t('cancelEdit'))+'</button></div></td></tr>';
    }else{
      const own=undoOf(v._voteId); // seit 2.152.0: eigene, noch änderbare Antwort hervorheben (mit Knopf)
      html+='<tr'+(own?' class="own-row" data-own="'+esc(v._voteId)+'"':'')+'><td>'+esc(v.name)+ownBtnHtml(own)+'</td>'+p.options.map((_,c)=>{const ch=v.choices[c];if(ch===null)return noAnsTd(gc[c]);return `<td class="${gc[c]}" style="color:${ch===1?'var(--yes)':ch===2?'var(--maybe)':'var(--no)'};font-weight:700">${sym[ch]??''}</td>`;}).join('')+(state.admin?'<td><div class="admin-actions"><button class="admin-row-btn" data-act="beginVoteEdit" data-arg="'+esc(v._voteId)+'">'+esc(t('editPerson'))+'</button><button class="admin-row-btn danger" data-act="deleteSingleVote" data-arg="'+esc(v._voteId)+'">'+esc(t('deletePerson'))+'</button></div></td>':'')+'</tr>';
    }
  }

  html+='<tr><td class="tally">'+t('tally')+'</td>'+p.options.map((_,c)=>

    `<td class="${cls('tally',gc[c],bestCls(c))}">${p.slotOnce?slotTallyHtml(c,yesTallies[c]):yesTallies[c]}</td>`).join('')+(state.admin?'<td></td>':'')+'</tr>';

  if(showMaybeTallies){
    html+='<tr><td class="tally">'+t('maybeTally')+'</td>'+p.options.map((_,c)=>
      `<td class="${cls('tally',gc[c])}">${maybeTallies[c]}</td>`).join('')+(state.admin?'<td></td>':'')+'</tr>';
  }

  html+='</tbody>';

  $('matrix').classList.remove('list-table');$('matrix').innerHTML=html;equalizeMatrix();syncVoteName();
  updateFilterSummary(visibleVotes.length);

}


function renderTextResponses(){
  const p=state.poll,visible=state.admin?filteredVotes():state.votes,currentName=getVoteName();
  $('entryFields').hidden=true;$('entryFields').innerHTML='';
  const numIn=i=>p.textOptionNumbers?.[i]?'decimal':'text';
  if(TRANSPOSED){
    renderMatrixTransposed({
      votes:visible,wide:true,
      rows:p.options.map(o=>({head:'<span class="rd-d">'+esc(o)+'</span>'})),
      entry:p.closed?null:{head:nameEntryHead(),cell:i=>'<td class="t-entry response-cell"><input class="response-input" data-response="'+i+'" inputmode="'+numIn(i)+'" maxlength="250" placeholder="'+esc(t(p.textOptionNumbers?.[i]?'numberPlaceholder':'responsePlaceholder'))+'" value="'+esc(String(state.myChoices[i]??''))+'"></td>'},
      sums:null,voteHead:nameVoteHead,
      voteCell:(v,i,editing)=>editing?'<td class="response-cell"><input class="edit-input" data-edit-answer="'+i+'" inputmode="'+numIn(i)+'" maxlength="250" value="'+esc(String(state.editDraft.answers?.[i]??''))+'"></td>'
        :'<td class="response-cell">'+(String(v.answers?.[i]??'').trim()?esc(String(v.answers[i])):'<span class="response-empty">–</span>')+'</td>',
      afterRender:()=>document.querySelectorAll('[data-response]').forEach(el=>el.addEventListener('input',()=>{state.myChoices[el.dataset.response]=el.value;}))
    });
    return;
  }
  resetTransposedStyle();
  let html=matrixColgroup(p.options.length)+'<thead><tr><th></th>'+p.options.map(o=>'<th>'+esc(o)+'</th>').join('')+(state.admin?'<th>'+esc(t('actions'))+'</th>':'')+'</tr></thead><tbody>';
  // Seit 2.3.0: Eintragung zuoberst (mit eigener Abstimmen-Schaltfläche)
  if(!p.closed){
    html+='<tr class="vote-entry-row"><td><textarea id="vName" class="vote-name-input" rows="1" maxlength="60" autocomplete="name" enterkeyhint="done" spellcheck="false" placeholder="'+esc(nameLbl())+'">'+esc(currentName)+'</textarea><span class="inline-vote-hint">'+esc(t('vNameInlineHint'))+'</span><button class="btn btn-accent btn-sm entry-submit" data-act="submitVote">'+esc(t(undoEditingNow()?'undoSave':'vSubmit'))+'</button></td>'+p.options.map((_,i)=>'<td class="response-cell"><input class="response-input" data-response="'+i+'" inputmode="'+(p.textOptionNumbers?.[i]?'decimal':'text')+'" maxlength="250" placeholder="'+esc(t(p.textOptionNumbers?.[i]?'numberPlaceholder':'responsePlaceholder'))+'" value="'+esc(String(state.myChoices[i]??''))+'"></td>').join('')+(state.admin?'<td></td>':'')+'</tr>';
  }
  visible.forEach(v=>{
    const editing=state.admin&&state.editVoteId===v._voteId,d=state.editDraft;
    if(editing){
      html+='<tr><td><input class="edit-input" id="editName" maxlength="120" value="'+esc(d.name||'')+'"></td>'+p.options.map((_,i)=>'<td class="response-cell"><input class="edit-input" data-edit-answer="'+i+'" inputmode="'+(p.textOptionNumbers?.[i]?'decimal':'text')+'" maxlength="250" value="'+esc(String(d.answers?.[i]??''))+'"></td>').join('')+'<td><div class="edit-actions"><button class="admin-row-btn" data-act="saveVoteEdit">'+esc(t('savePerson'))+'</button><button class="admin-row-btn" data-act="cancelVoteEdit">'+esc(t('cancelEdit'))+'</button></div></td></tr>';
    }else{
      html+='<tr><td>'+esc(v.name||'')+'</td>'+p.options.map((_,i)=>'<td class="response-cell">'+(String(v.answers?.[i]??'').trim()?esc(String(v.answers[i])):'<span class="response-empty">–</span>')+'</td>').join('')+(state.admin?'<td><div class="admin-actions"><button class="admin-row-btn" data-act="beginVoteEdit" data-arg="'+esc(v._voteId)+'">'+esc(t('editPerson'))+'</button><button class="admin-row-btn danger" data-act="deleteSingleVote" data-arg="'+esc(v._voteId)+'">'+esc(t('deletePerson'))+'</button></div></td>':'')+'</tr>';
    }
  });
  html+='</tbody>';$('matrix').classList.remove('list-table');$('matrix').innerHTML=html;equalizeMatrix();
  document.querySelectorAll('[data-response]').forEach(el=>el.addEventListener('input',()=>{state.myChoices[el.dataset.response]=el.value;}));
  syncVoteName();updateFilterSummary(visible.length);
}

function renderEntryList(){
  const p=state.poll,cfg=p.listConfig,cols=listColumns(cfg),visible=state.admin?filteredVotes():state.votes;
  const heading=$('listEventHeading');
  if(cfg.format==='rsvp'&&cfg.event?.date){heading.textContent=eventDisplay(cfg.event);heading.hidden=false;}else{heading.textContent='';heading.hidden=true;}
  $('entryFields').hidden=!!p.closed;$('entryFields').innerHTML='';
  if(!p.closed){
    if(cfg.format==='rsvp'){
      const g=document.createElement('fieldset');g.className='entry-group';
      const attendanceOptions=p.requiredDecision?'<option value="Ja" selected>'+esc(t('yes'))+'</option><option value="Nein">'+esc(t('no'))+'</option>':'<option value="Ja" selected>'+esc(t('yes'))+'</option><option value="Nein">'+esc(t('no'))+'</option><option value="Noch offen">'+esc(t('open'))+'</option>';
      const noteField=listIncludesNote(cfg)?'<div class="entry-field"><label>'+esc(t('entryNote'))+'</label><input data-entry="note" maxlength="250"></div>':'';
      g.innerHTML='<legend>'+esc(eventDisplay(cfg.event))+'</legend><div class="entry-grid"><div class="entry-field"><label>'+esc(nameLbl())+'</label><input id="vName" maxlength="60" autocomplete="name" value="'+esc(state.voteName||'')+'"></div><div class="entry-field"><label>'+esc(t('entryAttendance'))+'</label><select data-entry="attendance">'+attendanceOptions+'</select></div>'+noteField+'</div>';
      $('entryFields').appendChild(g);
    }else{
      const g=document.createElement('fieldset');g.className='entry-group';
      g.innerHTML='<legend>'+esc(t('pollTypeList'))+'</legend><div class="entry-grid"><div class="entry-field"><label>'+esc(nameLbl())+'</label><input id="vName" maxlength="60" autocomplete="name" value="'+esc(state.voteName||'')+'"></div>'+cols.map(c=>'<div class="entry-field"><label>'+esc(c.label)+'</label><input data-entry="'+c.key+'" type="'+(c.type||'text')+'" maxlength="250"></div>').join('')+'</div>';
      $('entryFields').appendChild(g);
    }
  }
  if(TRANSPOSED){
    renderMatrixTransposed({
      votes:visible,wide:true,
      rows:cols.map(c=>({head:'<span class="rd-d">'+esc(c.label)+'</span>'})),
      entry:null,sums:null,voteHead:nameVoteHead,
      voteCell:(v,i,editing)=>{const c=cols[i],d=state.editDraft;
        if(editing){if(c.key==='attendance')return '<td><select class="edit-select" data-edit-entry="attendance"><option value="Ja" '+(d.entries?.attendance==='Ja'?'selected':'')+'>'+esc(t('yes'))+'</option><option value="Nein" '+(d.entries?.attendance==='Nein'?'selected':'')+'>'+esc(t('no'))+'</option><option value="Noch offen" '+(d.entries?.attendance==='Noch offen'?'selected':'')+'>'+esc(t('open'))+'</option></select></td>';
          return '<td><input class="edit-input" data-edit-entry="'+c.key+'" maxlength="250" value="'+esc(String(d.entries?.[c.key]??''))+'"></td>';}
        return '<td>'+esc(String(v.entries?.[c.key]??''))+'</td>';}
    });
    return;
  }
  resetTransposedStyle();
  let html='<thead><tr><th>'+esc(nameLbl())+'</th>'+cols.map(c=>'<th>'+esc(c.label)+'</th>').join('')+(state.admin?'<th>'+esc(t('actions'))+'</th>':'')+'</tr></thead><tbody>';
  visible.forEach(v=>{
    const editing=state.admin&&state.editVoteId===v._voteId;
    if(editing){const d=state.editDraft;html+='<tr><td><input class="edit-input" id="editName" maxlength="120" value="'+esc(d.name||'')+'"></td>'+cols.map(c=>{if(c.key==='attendance')return '<td><select class="edit-select" data-edit-entry="attendance"><option value="Ja" '+(d.entries?.attendance==='Ja'?'selected':'')+'>'+esc(t('yes'))+'</option><option value="Nein" '+(d.entries?.attendance==='Nein'?'selected':'')+'>'+esc(t('no'))+'</option><option value="Noch offen" '+(d.entries?.attendance==='Noch offen'?'selected':'')+'>'+esc(t('open'))+'</option></select></td>';return '<td><input class="edit-input" data-edit-entry="'+c.key+'" maxlength="250" value="'+esc(String(d.entries?.[c.key]??''))+'"></td>';}).join('')+'<td><div class="edit-actions"><button class="admin-row-btn" data-act="saveVoteEdit">'+esc(t('savePerson'))+'</button><button class="admin-row-btn" data-act="cancelVoteEdit">'+esc(t('cancelEdit'))+'</button></div></td></tr>';}
    else html+='<tr><td>'+esc(v.name||'')+'</td>'+cols.map(c=>'<td>'+esc(String(v.entries?.[c.key]??''))+'</td>').join('')+(state.admin?'<td><div class="admin-actions"><button class="admin-row-btn" data-act="beginVoteEdit" data-arg="'+esc(v._voteId)+'">'+esc(t('editPerson'))+'</button><button class="admin-row-btn danger" data-act="deleteSingleVote" data-arg="'+esc(v._voteId)+'">'+esc(t('deletePerson'))+'</button></div></td>':'')+'</tr>';
  });
  html+='</tbody>';$('matrix').classList.add('list-table');$('matrix').innerHTML=html;syncVoteName();updateFilterSummary(visible.length);
}

/* Seit 2.132.9 (Barrierefreiheit): Abstimmfeld nennt die aktuelle Antwort; ohne Wahl gilt wie beim Absenden «Nein» (myChoices[c]??0). */
function cellAria(v){return t('cellAria').replace('{v}',t(v===1?'yes':v===2?'maybe':'no'));}
function cycle(c,btn){

  // Seit 2.7.0 Start bei «Nein»: Nein → Ja → (Vielleicht) → Nein.
  const order=state.poll?.allowMaybe?[0,1,2]:[0,1];const cur=state.myChoices[c]??0;
  if(state.poll?.slotOnce&&slotTaken(c,slotOwnId()))return; // seit 2.125.0: belegt

  state.myChoices[c]=order[(order.indexOf(cur)+1)%order.length];

  btn.dataset.v=state.myChoices[c];btn.textContent={1:'✓',2:'~',0:'✕'}[state.myChoices[c]];btn.setAttribute('aria-label',cellAria(state.myChoices[c]));
  // Seit 2.125.0 «Pro Person nur eine Option»: eine neue Wahl ersetzt die bisherige (wie Optionsfelder)
  if(state.poll?._one&&state.myChoices[c]===1)document.querySelectorAll('#matrix .vote-cell[data-act="cycle"]').forEach(b=>{const k=+b.dataset.c;if(k!==c&&state.myChoices[k]===1){state.myChoices[k]=0;b.dataset.v='0';b.textContent='✕';b.setAttribute('aria-label',cellAria(0));}});

}

/* ===================== Eigene Antwort ändern (seit 2.70.0; seit 2.152.0: 1 Stunde statt 60 Sekunden, mit Hinweisfenster) =====================
   Nach dem Eintragen (Termin- und Auswahl-Umfragen) liefert der Server einen Änderungs-Code (HMAC, nur in der Antwort auf «vote»). Der Code liegt NUR im Speicher
   dieser Seite (kein Speichern, kein URL-Teil); Neuladen oder Schliessen beendet die Möglichkeit. Der Server erzwingt das Zeitfenster selbst (VOTE_EDIT_SECONDS),
   ersetzt nur die eigene Stimme und nur in offenen Umfragen. BACKWARD COMPATIBILITY: Antworten ohne «editToken» (ältere Server) zeigen keine Änderungsmöglichkeit,
   ohne «editSeconds» gelten 60 Sekunden.
   Seit 2.152.0: state.undos = alle auf dieser Seite eingetragenen, noch änderbaren Antworten (z. B. für die ganze Familie); state.undo = die zuletzt eingetragene bzw. die gerade bearbeitete. */
const UNDO_SECONDS=60;state.undo=null;state.undos=[];let undoTimer=0;
function undoChoiceType(){const p=state.poll;return !!p&&p.type!=='list'&&!(p.type==='text'&&p.textAnswerMode!=='choice');}
function undoLeft(u=state.undo){return u?Math.max(0,Math.ceil((u.until-Date.now())/1000)):0;}
function undoOf(voteId){return !!voteId&&!!state.poll&&!state.poll.closed&&state.undos.find(u=>u.voteId===voteId&&u.pid===state.id&&undoLeft(u)>0)||null;}
function undoEditingNow(){return !!(state.undo&&state.undo.editing);}
function undoDur(s){return s===3600?t('undoHour'):s>=120?t('undoMin').replace('{n}',String(Math.ceil(s/60))):t('undoSec').replace('{n}',String(s));}
/* Knopf direkt beim eigenen Namen (Admins haben dort bereits «Bearbeiten») */
function ownBtnHtml(u){return u&&!state.admin&&!u.editing?'<button type="button" class="btn btn-sm own-edit" data-act="undoEdit" data-arg="'+esc(u.voteId)+'"><span class="tsi tsi-pen" aria-hidden="true"></span><span>'+esc(t('undoBtn'))+'</span></button>':'';}
function undoStart(voteId,tok,payload,secs){
  if(typeof tok!=='string'||!tok||!voteId||!undoChoiceType())return null;
  const s=Number.isFinite(secs)&&secs>0?Math.min(secs,3600):UNDO_SECONDS;
  const u={pid:state.id,voteId,tok,secs:s,until:Date.now()+s*1000,payload:JSON.parse(JSON.stringify(payload)),editing:false};
  state.undos.push(u);state.undo=u;clearInterval(undoTimer);undoTimer=setInterval(undoTick,1000);
  return u;
}
function undoReset(){state.myChoices={};state.extraVals={};state.voteName='';if($('vName'))$('vName').value='';}
/* Jede Sekunde: Restzeit nachführen, abgelaufene Antworten freigeben. Ohne Neuzeichnen der Tabelle, damit eine laufende Eingabe den Fokus behält. */
function undoTick(){
  const gone=state.undos.filter(u=>undoLeft(u)<=0);
  if(gone.includes(state.undo)&&undoEditingNow()){undoEnd(true);toast(t('undoExpired'));return;}
  gone.forEach(undoDrop);undoRender();
}
function undoDrop(u){
  state.undos=state.undos.filter(x=>x!==u);if(state.undo===u)state.undo=state.undos[state.undos.length-1]||null;
  if(!state.undos.length)clearInterval(undoTimer);
  document.querySelectorAll('#matrix [data-own]').forEach(el=>{if(el.dataset.own===u.voteId){el.classList.remove('own-row','own-col');delete el.dataset.own;}});
  document.querySelectorAll('#matrix .own-edit').forEach(el=>{if(el.dataset.arg===u.voteId)el.remove();});
  const d=$('ownDlg');if(d&&d.dataset.id===u.voteId)d.close();
}
function undoEnd(rerender){
  const u=state.undo;if(u){const was=u.editing;undoDrop(u);if(was)undoReset();}
  undoRender();
  if(rerender&&state.poll&&!state.poll.closed)renderPoll();
}
function undoBegin(voteId){
  const u=(voteId&&state.undos.find(x=>x.voteId===voteId))||state.undo;if(!u)return;
  state.undos.forEach(x=>{x.editing=false;});state.undo=u;
  if(undoLeft(u)<=0){undoEnd(true);return toast(t('undoExpired'));}
  u.editing=true;state.voteName=String(u.payload.name||'');state.myChoices={};(u.payload.choices||[]).forEach((v,i)=>{state.myChoices[i]=v===null?0:v;});state.extraVals=Object.assign({},u.payload.extras||{});
  if($('vName'))$('vName').value=state.voteName;renderPoll();undoRender();
  // seit 2.152.0: zur Eingabe führen (Hinweis, Schalter und Eingabefelder stehen oben an der Tabelle); Fokus auf die erste Auswahl, ohne Bildschirmtastatur
  const sc=document.querySelector('#viewPoll .matrix-scroll');if(sc)sc.scrollLeft=0;
  // seit 2.152.1: Bei Zusatzfragen steht der Hinweis über diesen (siehe undoRender); Fokus dann auf den Hinweis, damit nichts ausserhalb des Bildschirms fokussiert ist
  const b=$('undoBar'),x=undoExtras(),f=x?b:document.querySelector('#matrix .vote-cell[data-act="cycle"]');
  scrollToY(b);if(f){if(x)b.tabIndex=-1;f.focus({preventScroll:true});}
}
function undoCancel(){const u=state.undo;if(!u)return;u.editing=false;undoReset();renderPoll();undoRender();ownScroll(u.voteId);}
/* Seit 2.152.1: Zusatzfragen (Feld «extraFields») sichtbar? Dann gehören sie beim Ändern in den Blick. */
function undoExtras(){const x=$('extraFill');return !!x&&!x.hidden;}
function undoRender(){
  if(state.poll&&state.poll.closed){state.undo=null;state.undos=[];clearInterval(undoTimer);} // seit 2.132.7: nach dem Beenden kein «Antwort ändern» mehr anbieten
  const m=$('matrix');if(m)m.classList.toggle('own-editing',undoEditingNow());
  let b=$('undoBar');const u=state.undo;
  if(!u){if(b)b.remove();return;}
  const mode=u.editing?'e':'i';
  if(!b||b.dataset.mode!==mode){
    if(!b){b=document.createElement('div');b.id='undoBar';b.className='undo-bar';const sc=document.querySelector('#viewPoll .matrix-scroll');if(!sc||!sc.parentNode)return;sc.parentNode.insertBefore(b,$('matrixTools')||sc);}
    {const x=$('extraFill'),to=mode==='e'&&undoExtras()?x:($('matrixTools')||document.querySelector('#viewPoll .matrix-scroll'));if(to&&b.nextElementSibling!==to)to.parentNode.insertBefore(b,to);} // seit 2.152.1: beim Ändern über die Zusatzfragen, sonst über die Tabelle
    b.dataset.mode=mode;b.innerHTML='<span class="undo-text"></span> <button type="button" class="btn btn-sm btn-ghost" data-act="'+(mode==='e'?'undoCancel':'undoEdit')+'"></button>';
  }
  // seit 2.148.1: Beschriftung folgt der Oberflächensprache. Seit 2.152.0: bei mehreren eigenen Antworten steht der Name dabei.
  b.querySelector('button').textContent=mode==='e'?t('undoCancel'):t('undoBtn')+(state.undos.length>1?': '+String(u.payload.name||''):'');
  b.querySelector('.undo-text').textContent=t(mode==='e'?(undoExtras()?'undoEditingX':'undoEditing'):state.admin?'undoInfoAdmin':'undoInfo').replace('{z}',undoDur(undoLeft(u)));
}

/* ---------- Seit 2.152.0: eigene Antwort zeigen (Scrollen, Hervorhebung, Hinweisfenster) ----------
   Das Fenster (<dialog>, modal) liegt über der ganzen Seite. Ein Ausschnitt lässt die eigene Zeile (gedrehte Ansicht: Spalte) hell, der Rest ist abgedunkelt.
   Ausgabe nur per textContent. BROWSER-KOMPATIBILITAET: Abdunkelung per box-shadow statt Filter/backdrop-filter, keine transform-Effekte (Firefox);
   ohne <dialog>.showModal nur Scrollen und Meldung. */
function ownCells(voteId){return [...document.querySelectorAll('#matrix [data-own]')].filter(el=>el.dataset.own===voteId);}
/* Sichtbarer Bereich der eigenen Antwort im Fenster (auf die scrollbare Tabelle begrenzt) */
function ownRect(voteId){
  const els=ownCells(voteId),sc=document.querySelector('#viewPoll .matrix-scroll');if(!els.length||!sc)return null;
  const rs=els.map(e=>e.getBoundingClientRect()),s=sc.getBoundingClientRect();
  const l=Math.max(s.left,Math.min(...rs.map(r=>r.left))),r=Math.min(s.right,Math.max(...rs.map(r=>r.right))),tp=Math.min(...rs.map(r=>r.top)),bt=Math.max(...rs.map(r=>r.bottom));
  return r>l?{left:l,top:tp,width:r-l,height:Math.min(bt-tp,Math.max(120,window.innerHeight*.3))}:null; // hohe Spalten: nur der obere Teil
}
function scrollToY(el,off){if(!el)return;const r=typeof el.getBoundingClientRect==='function'?el.getBoundingClientRect():el;window.scrollTo({top:Math.max(0,r.top+window.scrollY-(off||16)),behavior:RM_TERMIN?'auto':'smooth'});}
function ownScroll(voteId){
  const els=ownCells(voteId),sc=document.querySelector('#viewPoll .matrix-scroll');if(!els.length||!sc)return;
  if(els[0].classList.contains('own-col')){const c=els[0].getBoundingClientRect(),s=sc.getBoundingClientRect(),fix=sc.querySelector('.t-corner'),fw=fix?fix.offsetWidth:0;
    if(c.left<s.left+fw)sc.scrollLeft-=s.left+fw-c.left;else if(c.right>s.right)sc.scrollLeft+=c.right-s.right;} // Spalte waagrecht in Sicht holen
  else sc.scrollLeft=0;
  scrollToY(ownRect(voteId),24);
}
function ownSummary(u){
  const n=k=>u.payload.choices.filter(x=>x===k).length,p=[n(1)+' × '+t('yes')];
  if(n(2))p.push(n(2)+' × '+t('maybe'));p.push(n(0)+' × '+t('no'));return p.join(', ');
}
/* Die eigene Zeile steht meist zuunterst: Platzhalter am Seitenende, damit sie nach oben scrollen kann und das Fenster darunter Platz hat. Wird beim Schliessen entfernt. */
function ownPad(voteId){
  const r=ownRect(voteId);if(!r)return null;
  const need=Math.ceil(r.top+window.scrollY-24+window.innerHeight-document.documentElement.scrollHeight);if(need<=0)return null;
  const e=document.createElement('div');e.setAttribute('aria-hidden','true');e.style.height=need+'px';document.body.appendChild(e);return e;
}
function ownUnpad(e){
  if(!e)return;const max=Math.max(0,document.documentElement.scrollHeight-e.offsetHeight-window.innerHeight);
  if(window.scrollY<=max||RM_TERMIN){e.remove();return;}
  window.scrollTo({top:max,behavior:'smooth'});setTimeout(()=>e.remove(),600);
}
function ownShow(u){
  const d=document.createElement('dialog');
  if(typeof d.showModal!=='function'){ownScroll(u.voteId);toast(t('voted'));return;}
  const pad=ownPad(u.voteId);ownScroll(u.voteId);
  // Erst öffnen, wenn das Scrollen ruht (höchstens 0,9 s). setInterval statt requestAnimationFrame: läuft auch im Hintergrund-Tab.
  let y=-1,n=0,same=0;const w=setInterval(()=>{const c=window.scrollY;same=c===y?same+1:0;y=c;if(same<2&&++n<15)return;clearInterval(w);if(undoOf(u.voteId)&&!u.editing&&!$('ownDlg'))ownOpen(d,u,pad);else if(pad)pad.remove();},60);
}
function ownOpen(d,u,pad){
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const ic=n=>{const s=el('span','tsi tsi-'+n);s.setAttribute('aria-hidden','true');return s;};
  d.id='ownDlg';d.className='own-dlg';d.dataset.id=u.voteId;d.setAttribute('aria-labelledby','ownH');d.setAttribute('aria-describedby','ownD');
  const spot=el('div','own-spot'),card=el('div','own-card'),body=el('div','own-body'),h=el('h2','own-h');spot.setAttribute('aria-hidden','true');
  h.id='ownH';h.tabIndex=-1;h.append(ic('check'),el('span','',t('ownH')));
  const sum=el('p','own-sum');sum.append(el('strong','',String(u.payload.name||'')),document.createTextNode(': '+ownSummary(u)));
  const desc=el('div');desc.id='ownD';
  const ed=el('button','btn own-dlg-edit');ed.type='button';ed.append(ic('pen'),el('span','',t('undoBtn')));
  const e=new Date(u.until),hm=String(e.getHours()).padStart(2,'0')+':'+String(e.getMinutes()).padStart(2,'0');
  const chg=el('div','own-chg');chg.append(el('strong','',t('ownChangeH')),el('p','',t('ownChangeT')),ed,el('p','own-time',t('ownTime').replace('{t}',hm).replace('{d}',undoDur(u.secs))));
  const aft=el('div','warn own-aft'),ax=el('div');ax.append(el('strong','',t('ownAfterH')),el('p','',t('ownAfterT')));aft.append(ic('warn'),ax);
  desc.append(sum,chg,aft);body.append(h,desc);
  const row=el('div','own-foot'),ok=el('button','btn btn-accent',t('ownOk'));ok.type='button';row.append(ok);
  card.append(body,row);d.append(spot,card);document.body.appendChild(d);
  let edit=false;
  const place=()=>{
    const r=ownRect(u.voteId),vh=window.innerHeight,g=12;
    if(!r||r.top+r.height<0||r.top>vh)spot.style.cssText='left:50%;top:-20px;width:0;height:0';
    else spot.style.cssText='left:'+(r.left-4)+'px;top:'+(r.top-4)+'px;width:'+(r.width+8)+'px;height:'+(r.height+8)+'px';
    // Karte unter die eigene Antwort, sonst darüber, sonst unten am Bildschirm (Inhalt scrollt in der Karte, Knöpfe bleiben sichtbar)
    card.style.top='auto';card.style.bottom='auto';const ch=card.offsetHeight,b=r?r.top+r.height+4+g:0;
    let top=vh-ch-g;if(r&&b+ch+g<=vh)top=b;else if(r&&r.top-4-g-ch>=g)top=r.top-4-g-ch;
    card.style.top=Math.max(g,top)+'px';
  };
  ok.addEventListener('click',()=>d.close());ed.addEventListener('click',()=>{edit=true;d.close();});
  d.addEventListener('click',ev=>{if(ev.target===d)d.close();}); // Klick neben die Karte schliesst
  window.addEventListener('scroll',place,{passive:true});window.addEventListener('resize',place);
  d.addEventListener('close',()=>{
    window.removeEventListener('scroll',place);window.removeEventListener('resize',place);d.remove();
    if(edit){if(pad)pad.remove();undoBegin(u.voteId);return;}
    ownUnpad(pad);
    const b=[...document.querySelectorAll('#matrix .own-edit')].find(x=>x.dataset.arg===u.voteId);if(b)b.focus({preventScroll:true});
  });
  d.showModal();place();h.focus({preventScroll:true});
}
async function submitVote(){

  const U=state.undo&&state.undo.editing?state.undo:null;
  if(U&&undoLeft()<=0){undoEnd(true);return toast(t('undoExpired'));}
  const name=getVoteName();

  if(!name)return toast(t('errName'));

  if(state.poll.type!=='list'&&!(state.poll.type==='text'&&state.poll.textAnswerMode!=='choice')&&!Object.keys(state.myChoices).length)return toast(t('errVote'));
  if(state.poll.type==='text'&&state.poll.textAnswerMode!=='choice'&&!state.poll.options.some((_,i)=>String(state.myChoices[i]??'').trim()))return toast(t('errTextAnswer'));
  if(state.poll.type==='text'&&state.poll.textAnswerMode!=='choice'&&state.poll.options.some((_,i)=>state.poll.textOptionNumbers?.[i]&&String(state.myChoices[i]??'').trim()&&!isValidDecimal(state.myChoices[i])))return toast(t('errNumberAnswer'));
  if(state.poll.type!=='list'&&!(state.poll.type==='text'&&state.poll.textAnswerMode!=='choice')&&state.poll.requiredDecision&&state.poll.options.some((_,c)=>!(state.poll.allowMaybe?[0,1,2]:[0,1]).includes(state.myChoices[c])))return toast(t(state.poll.allowMaybe?'errRequiredDecisionM':'errRequiredDecision'));

  if(extMissing())return toast(t('extRequired'));
  // Seit 2.125.0: Platzvergabe – mindestens eine freie Option, bei «pro Person eine» genau eine, keine belegte
  if(state.poll.slotOnce){
    const yes=state.poll.options.map((_,c)=>c).filter(c=>state.myChoices[c]===1);
    if(yes.some(c=>slotTaken(c,U?U.voteId:null)))return toast(t('slotTakenErr'));
    if(!yes.length)return toast(t('slotNeedOne'));
  }
  // Seit 2.151.0: «Pro Person nur eine Option» gilt auch ohne Platzvergabe (oneChoice). Nur im Browser durchgesetzt (der Server sieht die Wahl nicht).
  if(state.poll._one&&Array.isArray(state.poll.options)&&state.poll.options.filter((_,c)=>state.myChoices[c]===1).length>1)return toast(t('slotOnlyOne'));
  try{
    let payload;if(state.poll.type==='list'){const entries={};$('entryFields').querySelectorAll('[data-entry]').forEach(el=>entries[el.dataset.entry]=el.value.trim());if(state.poll.listConfig.format==='rsvp'&&state.poll.requiredDecision&&!['Ja','Nein'].includes(entries.attendance))return toast(t('errChooseAttendance'));if(!Object.values(entries).some(Boolean))return toast(t('errVote'));payload={name,entries};}else if(state.poll.type==='text'&&state.poll.textAnswerMode!=='choice'){const answers=state.poll.options.map((_,c)=>{const value=String(state.myChoices[c]??'').trim();return state.poll.textOptionNumbers?.[c]&&value?normalizeDecimal(value):value;});payload={name,answers};}else{const choices=state.poll.options.map((_,c)=>state.myChoices[c]??0);payload={name,choices};{const ex=extCollect();if(Object.keys(ex).length)payload.extras=ex;}}
    if(mlPollOn(state.pollAll)&&state.flang)payload.l=state.flang; // seit 2.148.0 (additiv): Sprache der Stimme (verschlüsselt)
    {const st=payload.choices?slotSeatsFor(payload.choices,U?U.voteId:null):null;if(st)payload.slotSeats=st;} // seit 2.126.0: belegte Plätze (nur bei Höchstzahl > 1)

    const blob=await encrypt(state.key,await nsWire(voteToStore(payload))); // seit 2.125.0: bei verborgenen Namen versiegelt; seit 2.131.0: gespeicherte Reihenfolge
    const slots=state.poll.type!=='list'&&payload.choices?await slotTokens(payload.choices,payload.slotSeats):undefined; // seit 2.125.0: nur bei Platzvergabe
    if(U){ // 2.70.0: eigene Stimme innerhalb des Änderungsfensters ersetzen
      const ru=await fetch(TS_API+'&action=update_vote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,voteId:U.voteId,editToken:U.tok,blob,...(slots?{slots}:{})})});
      if(!ru.ok){let ec='';try{ec=(await ru.json()).error||'';}catch(e){}if(ec==='slot_taken'){await slotConflict();return;}if(ec==='edit_expired'||ec==='forbidden'||ec==='closed'||ec==='not_found'){undoEnd(true);toast(t(ec==='closed'||ec==='not_found'?'undoGone':'undoExpired'));return;}throw 0;}
      payload._voteId=U.voteId;const iu=state.votes.findIndex(v=>v._voteId===U.voteId);if(iu>=0)state.votes[iu]=payload;else state.votes.push(payload);
      U.payload=JSON.parse(JSON.stringify(payload));U.editing=false;state.extraVals={};state.myChoices={};state.voteName='';if($('vName'))$('vName').value='';
      renderPoll();undoRender();toast(t('undoSaved'));ownScroll(U.voteId);return; // seit 2.152.0: zurück zur eigenen Zeile
    }

    const r=await fetch(TS_API+'&action=vote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,blob,...(slots?{slots}:{})})});

    if(!r.ok){ // seit 2.53.3: Limit erreicht → verständliche Meldung statt «Serverfehler»
      let ec='';try{ec=(await r.json()).error||'';}catch(e){}
      if(ec==='slot_taken'){ // seit 2.125.0: inzwischen von jemand anderem gewählt
        // seit 2.126.0: Bei Höchstzahl > 1 kann nur der gleiche Platz gleichzeitig vergeben worden sein. Ist die Option nach dem Neuladen
        // noch nicht voll, wird einmal automatisch mit dem nächsten freien Platz erneut gesendet (keine Endlosschleife: state._slotRetry).
        const again=await slotConflict(!state._slotRetry);
        if(again&&!state._slotRetry){state._slotRetry=true;try{await submitVote();}finally{state._slotRetry=false;}}
        return;
      }
      if(ec==='full'){toast(t('errFull'));return;}
      throw 0;
    }
    const result=await r.json();payload._voteId=result.voteId||'';

    state.votes.push(payload);state.extraVals={};state.myChoices={};state.voteName='';if($('vName'))$('vName').value='';

    const own=undoStart(result.voteId,result.editToken,payload,result.editSeconds);renderPoll();undoRender();
    // seit 2.152.0: zur eigenen Antwort scrollen und Hinweisfenster zeigen. Ohne Änderungs-Code (Listen, Freitext-Antworten, ältere Server) wie bisher nur die Meldung.
    if(own&&!state.admin)ownShow(own);else{toast(t('voted'));if(own)ownScroll(own.voteId);}

  }catch(e){toast(t('errNet'));}

}

function beginVoteEdit(voteId){
  const vote=state.votes.find(v=>v._voteId===voteId);if(!vote)return;
  state.editVoteId=voteId;state.editDraft=JSON.parse(JSON.stringify(vote));renderPoll();
}
function cancelVoteEdit(){state.editVoteId=null;state.editDraft=null;renderPoll();}
async function saveVoteEdit(){
  if(!state.admin||!state.editVoteId)return;
  const name=($('editName')?.value||'').trim();if(!name)return toast(t('errName'));
  const payload={name};
  if(state.editDraft&&state.editDraft.extras)payload.extras=state.editDraft.extras; // Zusatzangaben bleiben beim Bearbeiten erhalten
  if(state.editDraft&&typeof state.editDraft.l==='string')payload.l=state.editDraft.l; // seit 2.148.0: Sprache der Stimme bleibt erhalten
  if(state.poll.type==='list'){const entries={};document.querySelectorAll('[data-edit-entry]').forEach(el=>entries[el.dataset.editEntry]=el.value.trim());payload.entries=entries;}
  else if(state.poll.type==='text'&&state.poll.textAnswerMode!=='choice'){payload.answers=state.poll.options.map((_,i)=>{const value=(document.querySelector('[data-edit-answer="'+i+'"]')?.value||'').trim();return state.poll.textOptionNumbers?.[i]&&value?normalizeDecimal(value):value;});if(payload.answers.some((v,i)=>state.poll.textOptionNumbers?.[i]&&v&&!isValidDecimal(v)))return toast(t('errNumberAnswer'));}
  else{payload.choices=state.poll.options.map((_,i)=>{const s=document.querySelector('[data-edit-choice="'+i+'"]').value;return s===''?null:Number(s);}); /* seit 2.131.0: '' = keine Antwort */{const st=slotSeatsFor(payload.choices,state.editVoteId);if(st)payload.slotSeats=st;}} // seit 2.126.0: Plätze
  if(state.poll.slotOnce&&payload.choices){ // seit 2.125.0: Platzvergabe auch beim Bearbeiten
    const yes=payload.choices.map((v,i)=>v===1?i:-1).filter(i=>i>=0);
    if(yes.some(i=>slotTaken(i,state.editVoteId)))return toast(t('slotTakenErr'));
  }
  if(state.poll._one&&payload.choices&&payload.choices.filter(v=>v===1).length>1)return toast(t('slotOnlyOne')); // seit 2.151.0
  const d0=state.editDraft||{},keepNs=d0._anon&&d0._ns&&name===d0.name?d0._ns:''; // seit 2.125.0: nicht lesbare Versiegelung unverändert lassen
  if(keepNs)delete payload.extras;
  try{const blob=await encrypt(state.key,await nsWire(voteToStore(payload),keepNs)),slots=payload.choices?await slotTokens(payload.choices,payload.slotSeats):undefined;const r=await fetch(TS_API+'&action=update_vote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin,voteId:state.editVoteId,blob,...(slots?{slots}:{})})});if(!r.ok){let ec='';try{ec=(await r.json()).error||'';}catch(e){}if(ec==='slot_taken'){await slotConflict();return;}throw 0;}if(keepNs){payload._anon=d0._anon;payload._ns=keepNs;}payload._voteId=state.editVoteId;const i=state.votes.findIndex(v=>v._voteId===state.editVoteId);if(i>=0)state.votes[i]=payload;state.editVoteId=null;state.editDraft=null;renderPoll();toast(t('personUpdated'));}catch(e){toast(t('errNet'));}
}
async function deleteSingleVote(voteId){
  if(!state.admin||!await TSU_CONFIRM(t('confirmDeletePerson')))return; // seit 2.132.6: Dialog im Design statt confirm()
  try{const r=await fetch(TS_API+'&action=delete_vote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin,voteId})});if(!r.ok)throw 0;state.votes=state.votes.filter(v=>v._voteId!==voteId);if(state.editVoteId===voteId){state.editVoteId=null;state.editDraft=null;}renderPoll();toast(t('personDeleted'));}catch(e){toast(t('errNet'));}
}

// Seit 2.8.0: Beschreibung nachträglich ändern (nur mit Admin-Link). Es wird der ROHE, entschlüsselte Umfrageblock
// mit unverändertem Rest neu verschlüsselt (BACKWARD COMPATIBILITY: keine Normalisierung, keine Feldverluste).
// Seit 2.9.0: reiner Teilnehmer-Link (ohne Admin-Token) im Admin-Bereich
function partLinkFill(){const el=$('partLink');if(el&&state.id&&state.keyB64)el.value=pollBase()+'?p='+state.id+'#'+state.keyB64;}
function partLinkCopy(){const v=$('partLink').value;navigator.clipboard.writeText(v).then(()=>toast(t('copied')),()=>{$('partLink').select();toast(v);});}
/* Seit 2.66.4: Logo-Grösse einer bereits veröffentlichten Umfrage nachträglich ändern (nur Admin-Link).
   BACKWARD COMPATIBILITY: nur das Feld «branding.size» im entschlüsselten Rohblock wird angepasst; alle übrigen Felder bleiben unverändert. */
function logoSzRender(){
  const bx=$('logoSzBox');if(!bx)return;
  const b=state.poll&&state.poll.branding,show=!!state.admin&&!!(b&&b.logo);bx.hidden=!show;if(!show)return;
  const v=b.size||40;$('lsSize').value=v;$('lsOut').textContent=v+' px';
}
async function logoSzSave(v){
  if(!state.admin)return;
  const old=state.poll.branding;
  try{
    const g=await fetch(TS_API+'&action=get&id='+encodeURIComponent(state.id));if(!g.ok)throw 0;
    const raw=await decrypt(state.key,(await g.json()).blob);
    const cur=cleanBranding(raw.branding);if(!cur||!cur.logo)throw 0;
    const nb=cleanBranding({color:cur.color,logo:cur.logo,size:v===40?0:v});
    raw.branding=nb;
    const blob=await encrypt(state.key,raw);
    const r=await fetch(TS_API+'&action=update_poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin,blob})});
    if(!r.ok)throw 0;
    state.poll.branding=nb;applyBranding(state.poll);toast(t('lsSaved'));
  }catch(e){state.poll.branding=old;applyBranding(state.poll);logoSzRender();toast(t('errNet'));}
}
function descEditOpen(){const box=$('descEditBox');if(!box)return;box.hidden=false;$('descEditText').value=state.poll.desc||'';if(RT){RT.set($('descEditText'),state.poll.desc||'',state.poll.descFmt);const e=$('descEditText')._rt;if(e)e.ed.focus();}else $('descEditText').focus();$('descEditBtn').hidden=true;}
function descEditCancel(){$('descEditBox').hidden=true;$('descEditBtn').hidden=false;}
async function descEditSave(){
  if(!state.admin)return;
  const dp=rtPack($('descEditText').value,RT?RT.get($('descEditText')):null,1500),val=dp.text;const btn=$('descEditSave');btn.disabled=true; // seit 2.122.0: mit Formatierung
  try{
    const g=await fetch(TS_API+'&action=get&id='+encodeURIComponent(state.id));if(!g.ok)throw 0;
    const raw=await decrypt(state.key,(await g.json()).blob);
    raw.desc=val;if(dp.fmt)raw.descFmt=dp.fmt;else delete raw.descFmt; // BACKWARD COMPATIBILITY: nur desc/descFmt ändern sich
    const blob=await encrypt(state.key,raw);
    const r=await fetch(TS_API+'&action=update_poll',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin,blob})});
    if(!r.ok)throw 0;
    state.poll.desc=val;if(dp.fmt)state.poll.descFmt=dp.fmt;else delete state.poll.descFmt;descEditCancel();renderPoll();toast(t('descSaved'));
  }catch(e){toast(t('errNet'));}
  finally{btn.disabled=false;}
}

/* ===================== Datum wählen und Umfrage beenden (seit 2.67.0) =====================
   Bei Terminumfragen öffnet «Umfrage beenden» einen Dialog: Vorschlag = Termin mit den meisten Ja (dann Vielleicht, dann wenigste Nein, dann frühester),
   änderbar; speichert den Termin im verschlüsselten Inhalt («final», wie «Termin festlegen») und schliesst die Umfrage.
   BACKWARD COMPATIBILITY: andere Umfragetypen und der Server (Aktion «close») unverändert; «finIcs» ist ein optionales Zusatzfeld. */
function closeBest(p){
  let bi=0,bk=null;
  p.options.forEach((_,i)=>{
    let y=0,m=0,n=0;state.votes.forEach(v=>{const c=v.choices&&v.choices[i];if(c===1)y++;else if(c===2)m++;else if(c===0)n++;});
    const k=[y,m,-n];
    if(bk===null||k[0]>bk[0]||(k[0]===bk[0]&&(k[1]>bk[1]||(k[1]===bk[1]&&k[2]>bk[2])))){bk=k;bi=i;}
  });
  return bi;
}
function closeShut(){const d=$('closeDlg');if(d){if(d.close)d.close();else d.removeAttribute('open');}}
async function closeAsk(){
  const p=state.poll,dlg=$('closeDlg');if(!state.admin||!p)return;
  /* Seit 2.132.9: Beenden ist endgültig – ohne Termin-Dialog (Freitext, Eintragungsliste) immer erst eine Sicherheitsrückfrage. Der Termin-Dialog ist selbst die Rückfrage (Abbrechen möglich). */
  if(p.type!=='date'||!p.options.length||!dlg){if(!await TSU_CONFIRM(t('confirmClose'),{ok:t('aClose'),danger:false}))return false;return adminAct('close');}
  const fin=finalOf(p),best=closeBest(p),sel=$('closeSel');
  const yes=p.options.map((_,i)=>state.votes.reduce((s,v)=>s+(v.choices&&v.choices[i]===1?1:0),0));
  sel.innerHTML=p.options.map((o,i)=>'<option value="'+i+'">'+esc(fmtDate(o)+' · '+t('closeOptYes').replace('{n}',yes[i])+(i===best?' · '+t('closeSuggested'):''))+'</option>').join('');
  sel.value=String(fin?p.options.indexOf(fin):best);
  $('closeIcsNote').textContent=t(proUnlocked()?'closeIcsOn':'closeIcsOff');
  if(typeof dlg.showModal==='function')dlg.showModal();else dlg.setAttribute('open','');
  sel.focus();
}
async function closeConfirm(withDate){
  const p=state.poll,btns=[$('closeDo'),$('closeNoDate'),$('closeCancel')];
  btns.forEach(b=>{b.disabled=true;});
  try{
    let ok=true;
    if(withDate){const i=+$('closeSel').value;ok=p.options[i]!==undefined&&await finalSave(p.options[i],true);}
    if(ok&&await adminAct('close')){closeShut();if(withDate)toast(t('finSaved'));}
  }finally{btns.forEach(b=>{b.disabled=false;});}
}
(function(){
  const dlg=$('closeDlg');if(!dlg)return;
  $('closeCancel').addEventListener('click',closeShut);
  $('closeNoDate').addEventListener('click',()=>closeConfirm(false));
  $('closeForm').addEventListener('submit',e=>{e.preventDefault();closeConfirm(true);});
})();

async function adminAct(action){

  if(action==='delete'&&!await TSU_CONFIRM(t('confirmDel')))return false; // seit 2.132.6

  try{

    const r=await fetch(TS_API+'&action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,token:state.admin})});

    if(!r.ok)throw 0;

    if(action==='delete'){const gid=state.id;toast(t('deleted'));show('viewHome');history.replaceState(null,'',location.pathname);accForget(gid).catch(()=>{});} // seit 2.151.0: auch aus Liste und Team-Ordnern

    else{state.poll.closed=true;renderPoll();}

    return true;

  }catch(e){toast(t('errNet'));return false;}

}

const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));



/* Hintergrundpartikel, Einblenden beim Scrollen und Karten-Animation liegen seit 2.5.0
   in common.js (gemeinsam für alle Seiten der Website). */

/* =====================================================================
   KONTO-ANMELDUNG IN DER TERMINSUCHE (seit 2.43.0)
   Die Anmeldung gilt für diesen Browser-Tab (sessionStorage, endet beim Schliessen des Tabs bzw. nach 8 Stunden):
   sie wird von der Konto-Seite (survey.js) übernommen und umgekehrt. Gespeichert werden nur Benutzername,
   der Anmelde-Nachweis (abgeleitet, nicht das Passwort) und der Tresor-Schlüssel; nie Passwort, nie Cookie.
   Anmelden ist hier ohne Seitenwechsel möglich, die Eingaben der neuen Terminsuche bleiben erhalten.
   BACKWARD COMPATIBILITY: Das Format von Konto, Tresor und Admin-Links ist unverändert (wie survey.js).
   ===================================================================== */
const ACC_ITER=600000,ACC_VAULT_AAD=new TextEncoder().encode('tsu1-vault'),ACC_WRAP_AAD=new TextEncoder().encode('tsu1-wrap'),ACC_SESS='tsu_acc_sess',ACC_SESS_MAX=8*3600*1000;
const ACC={user:'',auth:'',vkRaw:null,brand:null,lic:'',mfaTok:'',drafts:[]};let ACC_LAST=null,ACC_SAVE_AFTER=false;
/* Seit 2.54.0 (2FA): Hat das Konto 2FA, hängt accApi() das Sitzungs-Token («mfaTok») an Konto-Aktionen an. */
async function accApi(action,body){
  if(ACC.mfaTok&&body&&body.user===ACC.user&&body.mfaTok===undefined)body.mfaTok=ACC.mfaTok;
  let r;try{r=await fetch(TSU.apiForm+'&action='+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});}catch(e){const n=new Error('network');n.code='network';throw n;}
  let j={};try{j=await r.json();}catch(e){}
  if(!r.ok){const e=new Error(j.error||('http_'+r.status));e.code=j.error||('http_'+r.status);e.data=j;throw e;}
  return j;
}
function accSessSet(){try{sessionStorage.setItem(ACC_SESS,JSON.stringify({u:ACC.user,a:ACC.auth,v:b64u.enc(ACC.vkRaw),t:Date.now(),m:ACC.mfaTok||''}));}catch(e){}}
function accSessClear(){ACC.user='';ACC.auth='';ACC.vkRaw=null;ACC.mfaTok='';try{sessionStorage.removeItem(ACC_SESS);}catch(e){}}
function accSessLoad(){
  try{const s=JSON.parse(sessionStorage.getItem(ACC_SESS)||'null');
    if(s&&typeof s.u==='string'&&typeof s.a==='string'&&typeof s.v==='string'&&Date.now()-(+s.t||0)<ACC_SESS_MAX){const v=b64u.dec(s.v);if(v.length===32){ACC.user=s.u;ACC.auth=s.a;ACC.vkRaw=v;ACC.mfaTok=typeof s.m==='string'?s.m:'';return true;}}
    sessionStorage.removeItem(ACC_SESS);}catch(e){}
  return false;
}
async function accLogin(user,pw){
  const {salt}=await accApi('acc_salt',{user});
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:b64u.dec(salt),iterations:ACC_ITER},base,512));
  const auth=b64u.enc(bits.slice(0,32)),kek=await importKey(bits.slice(32,64));
  let j=await accApi('acc_login',{user,auth});
  if(j.mfa){ // Seit 2.54.0: zweiter Schritt (2FA) im Dialog aus mfa.js
    if(!window.TSU_MFA){const n=new Error('network');n.code='network';throw n;}
    j=await TSU_MFA.challenge({accountUrl:()=>location.origin+TSU.routes.account,lang:()=>lang,post:(a,b)=>accApi(a,b)},j,{user,auth},'pw');
    ACC.mfaTok=j.mfaTok||'';
  }
  const d=b64u.dec(j.wrapped);
  const vkRaw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:ACC_WRAP_AAD},kek,d.slice(12)));
  ACC.user=user;ACC.auth=auth;ACC.vkRaw=vkRaw;accSessSet();
}
/* Erneute Abfrage des Tresors in der laufenden Sitzung. Verlangt der Server nochmals die 2FA (Token abgelaufen), gilt die Sitzung als beendet. */
async function accLoginJ(){
  const j=await accApi('acc_login',{user:ACC.user,auth:ACC.auth});
  if(j.mfa){const e=new Error('mfa_required');e.code='mfa_required';throw e;}
  return j;
}
/* Tresor ändern: andere Felder des Tresors (z. B. «brand», «lic») bleiben unverändert erhalten */
async function accMutate(fn){
  const vk=await importKey(ACC.vkRaw);
  for(let i=0;i<3;i++){
    const j=await accLoginJ();
    const d=b64u.dec(j.vault);
    const v=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:ACC_VAULT_AAD},vk,d.slice(12))));
    const nv=Object.assign({},v&&typeof v==='object'&&!Array.isArray(v)?v:{});nv.v=1;if(!Array.isArray(nv.forms))nv.forms=[];
    if(fn(nv)===false)return nv; // seit 2.151.0: nichts zu ändern → nicht speichern
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:ACC_VAULT_AAD},vk,new TextEncoder().encode(JSON.stringify(nv))));
    const o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);
    try{await accApi('acc_save',{user:ACC.user,auth:ACC.auth,vault:b64u.enc(o),rev:j.rev});return nv;}
    catch(e){if(e.code!=='conflict')throw e;}
  }
  throw new Error('conflict');
}
/* Seit 2.151.0: Gelöschte Terminsuche aus der Liste dieses Kontos und aus allen lesbaren Team-Ordnern entfernen (beim Löschen im Admin-Link
   und automatisch, wenn der Server beim Öffnen «nicht gefunden» meldet). ZERO-KNOWLEDGE: nur der eigene Tresor und die eigenen Team-Tresore. */
async function accForget(id){
  if(!ACC.user||!id)return false;let had=false;
  try{await accMutate(nv=>{const n0=nv.forms.length;nv.forms=nv.forms.filter(e=>!(e&&e.id===id));had=nv.forms.length!==n0;if(!had)return false;});}catch(e){/* Liste bleibt; beim nächsten Öffnen erneut */}
  try{if(window.TSU_ORG&&TSU_ORG.forget&&await TSU_ORG.forget(ORG_HOST,id))had=true;}catch(e){/* Team-Ordner: best effort */}
  return had;
}
async function accAddEntry(entry){return accMutate(nv=>{nv.forms=nv.forms.filter(e=>e&&e.id!==entry.id);nv.forms.unshift(entry);});}
/* Standard-Branding und Lizenzschlüssel im Konto (seit 2.44.0) */
async function accSavePrefs(fn){
  const nv=await accMutate(v=>{
    const pr=fn({brand:cleanBranding(v.brand),lic:typeof v.lic==='string'?v.lic:''});
    if(pr.brand)v.brand=pr.brand;else delete v.brand;
    if(pr.lic)v.lic=pr.lic;else delete v.lic;
  });
  ACC.brand=cleanBranding(nv.brand);ACC.lic=typeof nv.lic==='string'?nv.lic:'';
}
async function accLoadPrefs(){
  try{
    const vk=await importKey(ACC.vkRaw),j=await accLoginJ(),d=b64u.dec(j.vault);
    const v=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:ACC_VAULT_AAD},vk,d.slice(12))));
    ACC.brand=cleanBranding(v&&v.brand);ACC.lic=v&&typeof v.lic==='string'?v.lic:'';
    ACC.drafts=window.TSU_DRAFTS?TSU_DRAFTS.clean(v&&v.drafts):[]; // seit 2.99.0: Entwürfe aus dem Konto-Tresor (optionales Feld)
  }catch(e){if(e.code==='forbidden'||e.code==='not_found'||e.code==='mfa_required'){accSessClear();accRenderBtn();}}
  proAccAfter();
  if(window.TSU_DRAFTS&&typeof DR_HOST!=='undefined')TSU_DRAFTS.paint(DR_HOST);
}
function accRenderBtn(){
  const b=$('accBtn');if(!b)return;
  if(ACC.user){b.removeAttribute('data-i');b.textContent='';const ic=document.createElement('span');ic.className='tsi tsi-user';ic.setAttribute('aria-hidden','true');b.append(ic,' '+ACC.user);b.title=t('accAs').replace('{user}',ACC.user);}
  else{b.setAttribute('data-i','accLink');b.textContent=t('accLink');b.removeAttribute('title');}
  if(window.TSU_HDR_MENU_SYNC)TSU_HDR_MENU_SYNC();
}
/* Seit 2.89.1: «Abmelden» im Kopf-Menü (common.js): Konto im Speicher leeren, Kopfzeile zurücksetzen */
document.addEventListener('tsu-logout',()=>{if(!ACC.user)return;accSessClear();ACC.brand=null;ACC.lic='';ACC.drafts=[];if(window.TSU_DRAFTS){TSU_DRAFTS.forget('termin');TSU_DRAFTS.status(DR_HOST);TSU_DRAFTS.paint(DR_HOST);}accRenderBtn();});
/* Organisation (seit 2.46.0): «Im Team speichern» nach dem Erstellen (org.js; nur wenn das Konto Mitglied einer Organisation mit Team ist) */
async function accReadVault(){const vk=await importKey(ACC.vkRaw),j=await accLoginJ(),d=b64u.dec(j.vault);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12),additionalData:ACC_VAULT_AAD},vk,d.slice(12))))||{};}
/* ===================== Entwürfe (seit 2.99.0) =====================
   Eine Terminsuche/Abstimmung als Entwurf speichern, später weiterbearbeiten und mit «Erstellen» veröffentlichen (Logik und Liste: drafts.js).
   Mit Konto im verschlüsselten Tresor (Feld «drafts», andere Tresorfelder bleiben durch accMutate unberührt), sonst nur in diesem Browser.
   Ein Entwurf enthält die Eingaben dieser Maske (Titel, Beschreibung, Art, Termine/Optionen/Listeneinträge, Veranstaltungsangaben, Zusatzfragen,
   Namensfeld, Standort/Dauer, Vielleicht, Löschfrist). Nicht enthalten: Dateianhang sowie Logo/Farbe (kommen wie bisher aus Konto/Organisation).
   BACKWARD COMPATIBILITY: kein Umfrage-Schema, keine API; fehlt das Tresorfeld, ändert sich nichts. */
function drCapture(){
  const d=tpltDraft();
  d.v=1;d.dates=[...state.dates];
  d.textOptions=[...state.textOptions];d.textOptionNumbers=state.textOptions.map((_,i)=>!!state.textOptionNumbers[i]);d.textAnswerMode=state.textAnswerMode;
  d.listFormat=state.listFormat;d.listPrimary=[...state.listPrimary];d.listSecondary=[...state.listSecondary];
  d.includeNote=$('listIncludeNote').checked;d.eventStart=$('eventStart').value.trim();d.eventEnd=$('eventEnd').value.trim();d.eventLocation=$('eventLocation').value.trim().slice(0,160);
  d.eventDate=$('eventDate').value.trim().slice(0,10);d.eventEndDate=$('eventEndDate').value.trim().slice(0,10);
  d.expire=$('fExpire').value;
  delete d.tr;mlToDraft(d); // seit 2.148.0: Übersetzungen passend zu den vollständigen Listen des Entwurfs
  return {has:tpltHasContent(d)||d.dates.length>0||!!(d.eventDate||d.eventEndDate||d.eventStart||d.eventEnd),title:d.title,d};
}
function drRestore(e){
  const d=e&&e.d&&typeof e.d==='object'?e.d:{};
  tplLoad({n:'draft',d},true); // stellt alle Felder der Maske wieder her (gleiche, defensive Prüfung wie bei Vorlagen)
  const arr=a=>Array.isArray(a)?a.filter(z=>typeof z==='string'&&z.length<=40).slice(0,200):[];
  state.dates=arr(d.dates);renderChips();
  $('eventDate').value=typeof d.eventDate==='string'?d.eventDate.slice(0,10):'';$('eventEndDate').value=typeof d.eventEndDate==='string'?d.eventEndDate.slice(0,10):'';
  const ex=$('fExpire');if(typeof d.expire==='string'&&[...ex.options].some(o=>o.value===d.expire))ex.value=d.expire;
  show('viewCreate');
}
const DR_HOST={kind:'termin',lang:()=>lang,toast:m=>toast(m),user:()=>ACC.user,
  t:(k,v)=>{let s=t(k);if(v)for(const[a,b]of Object.entries(v))s=s.split('{'+a+'}').join(String(b));return s;},
  vaultList:()=>ACC.drafts||[],
  vaultSet:async fn=>{const nv=await accMutate(v=>{const l=TSU_DRAFTS.clean(fn(TSU_DRAFTS.clean(v.drafts)));if(l.length)v.drafts=l;else delete v.drafts;});ACC.drafts=TSU_DRAFTS.clean(nv.drafts);return ACC.drafts;},
  capture:drCapture,restore:drRestore,
  hasInput:()=>!!($('fTitle').value.trim()||$('fDesc').value.trim()||state.textOptions.length||state.listPrimary.length||state.listSecondary.length||state.dates.length)};
function drBoot(){
  if(!window.TSU_DRAFTS||!$('drBox'))return;
  TSU_DRAFTS.mount(DR_HOST,$('drBox'));
  if(TSU.mode==='create')TSU_DRAFTS.resume(DR_HOST); // Sprung vom Dashboard («Weiterbearbeiten»)
}
const ORG_HOST={lang:()=>lang,startCreate:k=>{const u=TSU.routes[k==='termin'?'termin':'survey'];location.href=u+(u.includes('?')?'&':'?')+'mode=create';},user:()=>ACC.user,auth:()=>ACC.auth,post:(a,b)=>accApi(a,b),
  getPrefs:async()=>{const v=await accReadVault();return {ecdh:v.ecdh||null,org:v.org||null,tord:v.tord||null,lic:v.lic||'',adm:typeof v.adm==='string'?v.adm:''};}, // seit 2.128.0: adm (nur lesen; der Tresor bleibt sonst unverändert)
  setPrefs:fn=>accMutate(v=>{const r=fn({ecdh:v.ecdh,org:v.org,tord:v.tord,lic:v.lic})||{};if(r.ecdh)v.ecdh=r.ecdh;else delete v.ecdh;if(r.org)v.org=r.org;else delete v.org;if(r.tord)v.tord=r.tord;else delete v.tord;}),
  toast:m=>toast(m),adminUrl:e=>pollBase()+'?p='+e.id+'#'+e.k+'.'+e.tok,orgChanged:()=>orgSwitched()};
let ORG_BOX=null;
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
  if(!ACC.user)return;
  if(!window.TSU_ORG){document.addEventListener('tsu-org-ready',()=>orgToolInit(),{once:true});return;}
  let r=null;try{r=await TSU_ORG.toolInit(ORG_HOST,'termin');}catch(e){}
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
  const d=tpltDraft();if(!tpltHasContent(d))return toast(t('tplNoQ'));
  const v=$('orgTplTarget').value,target=v==='o'?{k:'org'}:{k:'team',id:v.slice(2)};
  try{await TSU_ORG.saveTemplate(ORG_HOST,target,name,d);$('tplName').value='';toast(t('orgTplSaved'));await orgToolInit();}
  catch(e){toast(t('orgTplErr'));}
}

/* Seit 2.89.6: Ablage in Team/Ordner auch in der Admin-Ansicht bestehender Terminsuchen (Ablegen/Verschieben). BACKWARD COMPATIBILITY: nur Anzeige. */
let ORG_ADMIN_KEY='';
function orgAdminBox(){
  if(window.TSU_DEMO&&TSU_DEMO.kind()==='termin'){const h=$('orgSaveA');if(h){h.hidden=true;h.textContent='';}ORG_ADMIN_KEY='';return;} // seit 2.116.0: im Beispiel der Einführung keine echte Team-Ablage
  const host=$('orgSaveA');if(!host||!window.TSU_ORG||!ACC.user||!state.admin||!state.poll||!state.keyB64)return;
  const key=ACC.user+'|'+state.id;if(ORG_ADMIN_KEY===key)return;ORG_ADMIN_KEY=key;
  TSU_ORG.saveBox(ORG_HOST,host,()=>({kind:'termin',id:state.id,title:state.poll.title||'',k:state.keyB64,d:'',tok:state.admin,created:Date.now(),exp:+state.poll.expiresAt||0})).refresh();
}
function orgSaveRefresh(){if(!window.TSU_ORG||!ACC.user||!ACC_LAST||!$('orgSaveT')||(ORGT&&ORGT.filed))return;if(!ORG_BOX)ORG_BOX=TSU_ORG.saveBox(ORG_HOST,$('orgSaveT'),()=>ACC_LAST);ORG_BOX.refresh();}
function accShowSaved(){const o=$('accOffer'),s=$('accSaved');if(!o||!s)return;o.hidden=true;s.textContent=t('accSavedIn').replace('{user}',ACC.user);s.hidden=false;orgSaveRefresh();}
async function accSaveLast(){
  if(!ACC.user||!ACC_LAST)return;
  try{await accAddEntry(ACC_LAST);accShowSaved();}
  catch(e){if(e.code==='forbidden'){accSessClear();accRenderBtn();}toast(t('accSaveFail'));}
}
function accOpenDialog(saveAfter){
  const dlg=$('accDlg');if(!dlg)return;ACC_SAVE_AFTER=!!saveAfter;
  $('accErr').hidden=true;$('accPw').value='';
  if(typeof dlg.showModal==='function')dlg.showModal();else dlg.setAttribute('open','');
  $('accUser').focus();
}
function accInit(){
  accSessLoad();accRenderBtn();if(ACC.user)Promise.resolve(accLoadPrefs()).then(()=>{orgAdminBox();drBoot();}).catch(()=>{drBoot();});else setTimeout(drBoot,0); // seit 2.99.0: Entwürfe erst nach dem Laden des Tresors (mit Konto) bzw. nach dem Initialisieren der Maske anzeigen
  const b=$('accBtn'),dlg=$('accDlg'),f=$('accForm');if(!b||!dlg||!f)return;
  b.addEventListener('click',e=>{if(ACC.user||e.ctrlKey||e.metaKey||e.shiftKey||e.button)return;e.preventDefault();accOpenDialog(false);});
  $('accCancel').addEventListener('click',()=>{if(dlg.close)dlg.close();else dlg.removeAttribute('open');});
  f.addEventListener('submit',async e=>{
    e.preventDefault();
    const user=$('accUser').value.trim().toLowerCase(),pw=$('accPw').value;if(!user||!pw)return;
    const btn=$('accDo');btn.disabled=true;$('accErr').hidden=true;
    try{
      await accLogin(user,pw);$('accPw').value='';
      if(dlg.close)dlg.close();else dlg.removeAttribute('open');
      accRenderBtn();
      await accLoadPrefs();orgAdminBox();
      if(ACC_LAST)await accSaveLast();
    }catch(err){
      if(err.code==='cancelled'){btn.disabled=false;return;} // 2FA-Dialog abgebrochen (seit 2.54.0)
      const mf=window.TSU_MFA&&['locked','mfa_expired'].includes(err.code)?TSU_MFA.text({lang:()=>lang},err.code==='locked'?'errLocked':'errExpired'):'';
      $('accErr').textContent=mf||t(err.code==='forbidden'||err.name==='OperationError'||err.code==='not_found'?'accErrLogin':'accErrNet');$('accErr').hidden=false;
    }finally{btn.disabled=false;}
  });
}

applyLang();
/* ===================== Einführung «Terminsuche erstellen und auswerten» (seit 2.115.0; seit 2.116.0 mit Beispielinhalten) =====================
   Gestartet in «Mein Konto» (Umfragen-Seite) über TSU_TOUR.handoff (sessionStorage, nur Art/Teil). Teil 1 am echten Editor, gefüllt mit der Beispiel-
   Terminsuche (Standardvorlage «Teamsitzung» mit fünf Terminen); Teil 2 an der Admin-Ansicht dieser Beispiel-Terminsuche mit erfundenen Stimmen (tour-demo.js),
   auf derselben Seite ohne Server. So sehen alle dieselbe Einführung mit allen Schritten (auch «Termin festlegen»), unabhängig vom Konto.
   SICHERHEIT: Das Beispiel lebt nur im Arbeitsspeicher und nur solange die Einführung läuft. Seite gesperrt (inert), alle data-act-Aktionen und schreibenden
   Serveraufrufe abgewiesen (hier und in tour-demo.js). Am Ende: zurück zu «Mein Konto» › «Einstellungen» (neuer Seitenaufruf, Beispieldaten sind damit weg).
   BACKWARD COMPATIBILITY: ohne tour.js/tour-demo.js oder ohne Übergabe passiert nichts; Editor, Umfragen, Daten, API und Links unverändert.
   Seit 2.116.0 läuft keine Einführung mehr an einer eigenen Terminsuche (vorher Teil 2 an der neuesten eigenen Terminsuche aus dem Konto-Tresor). */
function tTourLabels(doneKey){return {step:t('tourStep'),next:t('tourNext'),back:t('tourBack'),skip:t('tourSkip'),done:t(doneKey||'tourDone'),close:t('tourClose')};}
function tTourField(id){const n=$(id);return n?(n.closest('.field')||n):null;}
function terminDemoOn(){return !!(window.TSU_DEMO&&TSU_DEMO.kind()==='termin');}
function terminTourResume(p){
  if(!window.TSU_TOUR||!TSU_TOUR.handoff)return;
  const h=TSU_TOUR.handoff.take('termin',p);if(!h)return;
  setTimeout(()=>{if(p==='create')terminTourCreate();},500);
}
function terminTourCreate(){
  if(!window.TSU_TOUR||!window.TSU_DEMO||$('viewCreate').hidden)return;
  const D=TSU_DEMO.termin(lang);if(!D)return;
  TSU_DEMO.on('termin');
  drRestore({d:D.draft}); // füllt die Maske wie ein geöffneter Entwurf (Titel, Beschreibung, Art, Termine, Ort/Dauer, Zusatzfrage, Löschfrist) – nichts wird gespeichert
  TSU_DEMO.band($('viewCreate'),t('demoBand'));
  const steps=[
    {el:()=>[tTourField('fTitle'),tTourField('fDesc')].filter(Boolean),title:t('tc1h'),text:t('tc1p')},
    {el:()=>document.querySelector('#viewCreate .type-switch'),title:t('tc2h'),text:t('tc2p')},
    {el:()=>$('dateFields'),title:t('tc3h'),text:t('tc3p')},
    {el:()=>tTourField('fExpire'),title:t('tc4h'),text:t('tc4p')},
    {el:()=>document.querySelector('#viewCreate .dr-btns')||document.querySelector('[data-act="createPoll"]'),title:t('tc5h'),text:t('tc5p')}
  ];
  const ok=TSU_TOUR.start({steps,labels:tTourLabels('tourEvalGo'),badge:t('demoBadge'),onEnd:r=>{if(r==='done'&&terminDemoOn())terminDemoEval(D);else terminDemoExit(r);},returnFocus:()=>null});
  if(!ok)terminDemoExit('');
}
/** Teil 2: Admin-Ansicht der Beispiel-Terminsuche (ohne Server, ohne Schlüssel; Adresse unverändert). */
function terminDemoEval(D){
  try{
    const p=normalizePollData(JSON.parse(JSON.stringify(D.poll)));delete p._legacyTextModeMissing;
    p.closed=false;p.expiresAt=Math.floor(Date.now()/1000)+180*86400;
    state.poll=p;state.votes=D.votes.map((v,i)=>{const n=normalizeVoteData(JSON.parse(JSON.stringify(v)),p);if(n)n._voteId='demo'+(i+1);return n;}).filter(Boolean);
    state.id='Beispiel-Termin-Demo';state.keyB64='Beispiel';state.key=null;state.admin='demo';
    state.filters={name:'',option:'all',vote:'all'};state.myChoices={};state.editVoteId=null;state.editDraft=null;
    renderPoll();show('viewPoll');equalizeMatrix();TSU_DEMO.band($('viewPoll'),t('demoBand'));
  }catch(e){terminDemoExit('');return;}
  setTimeout(()=>{if(terminDemoOn()&&!$('viewPoll').hidden)terminTourEval();else terminDemoExit('');},350);
}
function terminTourEval(){
  if(!window.TSU_TOUR||$('viewPoll').hidden||!state.admin||!terminDemoOn())return;
  const steps=[
    {el:()=>document.querySelector('#adminPanel .part-link'),title:t('te1h'),text:t('te1p')},
    {el:()=>document.querySelector('#viewPoll .matrix-scroll')||$('matrix'),title:t('te2h'),text:t('te2p')},
    {el:()=>$('finBox'),optional:true,title:t('te3h'),text:t('te3p')}, // seit 2.115.2: optional (die Beispiel-Terminsuche hat Termine, also immer sichtbar)
    {el:()=>document.querySelector('#adminPanel .admin-tools'),title:t('te4h'),text:t('te4p')},
    {el:()=>[...document.querySelectorAll('#adminPanel [data-act="closeAsk"],#adminPanel [data-i="aDelete"]')],title:t('te5h'),text:t('te5p')} // seit 2.115.1: nur die zwei Knöpfe (vorher ganzer Admin-Bereich)
  ];
  const ok=TSU_TOUR.start({steps,labels:tTourLabels('tourDone'),badge:t('demoBadge'),onEnd:r=>terminDemoExit(r),returnFocus:()=>null});
  if(!ok)terminDemoExit('');
}
/** Ende des Beispiels: Sperre lösen, Beispieldaten verwerfen und (ausser bei «stop») zurück zu «Mein Konto» › «Einstellungen». */
function terminDemoExit(r){
  if(!terminDemoOn())return;
  TSU_DEMO.off();
  state.poll=null;state.votes=[];state.admin=null;state.id=null;state.keyB64=null;state.key=null;state.dates=[];
  if(r==='stop')return;
  if(TSU.routes&&TSU.routes.account){TSU_TOUR.handoff.set({t:'back',p:'termin'});location.href=TSU.routes.account;}
  else location.reload();
}
proInit();
accInit();
protectBetaMail();
setupCharCounter('fDesc','fDescCounter');
setupCharCounter('fOption','fOptionCounter');

const qp=new URLSearchParams(location.search);
/* Seit 2.153.0: Art der Terminsuche per Link vorwählen, z. B. /terminsuche?mode=create&typ=liste (Knöpfe auf den Funktionsseiten).
   Nur feste Werte, alles andere wird ignoriert (Standard Terminvorschläge). BACKWARD COMPATIBILITY: Ohne «typ» unverändert. Kopie, Entwurf und Einführung gehen vor (sie laufen danach). */
function typeFromUrl(){
  const id={termin:'typeDate',abstimmung:'typeText',liste:'typeList'}[String(qp.get('typ')||'').toLowerCase()],r=id&&$(id);
  if(!r)return;
  // Seit 2.154.0: Format der Eintragungsliste, z. B. &typ=liste&liste=teilnahme. Bewusst nicht «format»: Joomla wertet diesen Namen selbst aus (Ausgabeformat).
  if(id==='typeList'){
    const f=new Map([['datum-text','dateText'],['text-datum','textDate'],['nur-text','textOnly'],['teilnahme','rsvp']]).get(String(qp.get('liste')||'').toLowerCase());
    const b=f&&$('lf'+f[0].toUpperCase()+f.slice(1));if(b){b.checked=true;state.listFormat=f;}
  }
  r.checked=true;setPollType(id==='typeDate'?'date':id==='typeText'?'text':'list');
}

$('listPrimaryInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addListItem('primary')}});$('listSecondaryInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addListItem('secondary')}});
$('fOption').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addTextOption();}});
$('filterName').addEventListener('input',e=>{state.filters.name=e.target.value;renderPoll();});
$('filterOption').addEventListener('change',e=>{state.filters.option=e.target.value;renderPoll();});
$('filterVote').addEventListener('change',e=>{state.filters.vote=e.target.value;renderPoll();});
document.querySelectorAll('.share-more').forEach(b=>{b.hidden=!navigator.share;}); /* BROWSER-KOMPATIBILITAET: Teilen-Menue nur wo vorhanden */
setListFormat('dateText');setTextAnswerMode('choice');setPollType('date');refreshDatePickers();refreshTimePickers();
mlWire();mlRender(); // seit 2.148.0: Bereich «Mehrsprachige Terminsuche»
if(qp.get('p')){const parts=location.hash.slice(1).split('.');loadPoll(qp.get('p'),parts[1]||qp.get('a'),parts[0]);}
// INTEGRATION: /neuer-termin öffnet direkt das Erstellen-Formular.
else if(TSU.mode==='create'){show('viewCreate');typeFromUrl();dupResume();terminTourResume('create');} // seit 2.121.0: Kopie aus der Adminansicht einsetzen // seit 2.115.0: Einführung fortsetzen (nur nach Klick in «Mein Konto»)

/* CSP-KOMPATIBILITÄT: Alle Schaltflächen und Auswahlfelder werden über
   data-act / data-change angebunden statt über Inline-Handler (onclick="…").
   Inline-Handler werden von einer strengen Content-Security-Policy
   (script-src 'self', ohne 'unsafe-inline') blockiert und die Oberfläche
   bliebe dann funktionslos. Verhalten und Reihenfolge sind unverändert. */
(function(){
  var CLICK={
    show:function(el){show(el.dataset.arg);},
    addDate:function(){addDate();},
    addTextOption:function(){addTextOption();},
    addListItem:function(el){addListItem(el.dataset.arg);},
    createPoll:function(){createPoll();},
    saveDraft:function(el){if(window.TSU_DRAFTS)TSU_DRAFTS.onSave(DR_HOST,el);}, // seit 2.99.0
    dupPoll:function(){dupPoll();}, // seit 2.121.0
    editPoll:function(){editPoll();},editCancel:function(){editCancel();}, // seit 2.131.0
    copy:function(el){copy(el.dataset.arg);},
    shareVia:function(el){shareVia(el.dataset.arg,el.dataset.src);},
    submitVote:function(){submitVote();},undoEdit:function(el){undoBegin(el.dataset.arg);},undoCancel:function(){undoCancel();},
    exportExcel:function(){exportExcel();},
    exportPdf:function(){exportPdf();},
    pvOpen:function(){pvInit();pvOpen();},
    finalSet:function(){finalSet();},finalClear:function(){finalClear();},finalIcs:function(){finalIcs();},
    adminAct:function(el){adminAct(el.dataset.arg);},closeAsk:function(){closeAsk();},
    descEdit:function(){descEditOpen();},partLinkCopy:function(){partLinkCopy();},descEditCancel:function(){descEditCancel();},descEditSave:function(){descEditSave();},
    // Seit 2.2.0: Admin-Link an die Kontoseite der Umfragen übergeben (nur im URL-Fragment, nie an den Server)
    saveToAcc:function(){if(ACC.user)return accSaveLast();if($('accDlg'))return accOpenDialog(true);location.href=TSU.routes.account+'#add='+encodeURIComponent($('adminLink').textContent);},
    transpose:function(){toggleTranspose();},
    compact:function(){toggleCompact();},
    saveVoteEdit:function(){saveVoteEdit();},
    cancelVoteEdit:function(){cancelVoteEdit();},
    beginVoteEdit:function(el){beginVoteEdit(el.dataset.arg);},
    deleteSingleVote:function(el){deleteSingleVote(el.dataset.arg);},
    cycle:function(el){cycle(Number(el.dataset.c),el);},
    mailMenu:function(el,e){mailMenuToggle(el,e);} // seit 2.129.0
  };
  var CHANGE={
    setPollType:function(el){setPollType(el.dataset.arg);},
    setTextAnswerMode:function(el){setTextAnswerMode(el.value);},
    setListFormat:function(el){setListFormat(el.value);}
  };
  document.addEventListener('click',function(e){
    var el=e.target.closest('[data-act]');
    if(!el)return;
    var fn=CLICK[el.dataset.act];
    if(!fn)return;
    e.preventDefault();
    if(window.TSU_DEMO&&TSU_DEMO.active()){toast(t('demoBlocked'));return;} // seit 2.116.0: im Beispiel der Einführung keine Aktionen (zusätzlich zur Sperre der Seite)
    if(tprevGuard(el))return; // seit 2.129.0: in der Live-Vorschau nur Anzeige-Aktionen (Antippen, Drehen, Kompakt), nichts wird gesendet
    fn(el,e); // seit 2.129.1: Ereignis mitgeben (Mail-Menü: Maus oder Tastatur)
  });
  document.addEventListener('change',function(e){
    var el=e.target.closest('[data-change]');
    if(!el)return;
    if(window.TSU_DEMO&&TSU_DEMO.active())return; // seit 2.116.0
    var fn=CHANGE[el.dataset.change];
    if(fn)fn(el);
  });
})();
