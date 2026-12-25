# Änderungsprotokoll

Das Format folgt lose [Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
die Versionen [Semantic Versioning](https://semver.org/lang/de/).

## 2.154.0

- **Format der Eintragungsliste per Link vorwählen:** `/terminsuche?mode=create&typ=liste&liste=datum-text`. Weitere Werte: `text-datum`, `nur-text`, `teilnahme`. Gedacht für die vier Karten auf der Seite «Eintragungslisten». Gilt in allen Sprachen.
- **BACKWARD COMPATIBILITY:** Ohne `liste` oder mit unbekanntem Wert gilt wie bisher «Datum und Text». Kopien, Entwürfe und die Einführung gehen vor. API, Daten und Links unverändert.

## 2.153.0

- **Art der Terminsuche per Link vorwählen:** `/terminsuche?mode=create&typ=liste` öffnet eine neue Terminsuche mit gewählter Eintragungsliste. Weitere Werte: `termin`, `abstimmung`. Gedacht für die Knöpfe auf den Funktionsseiten. Gilt in allen Sprachen.
- **BACKWARD COMPATIBILITY:** Ohne `typ` oder mit unbekanntem Wert unverändert. Kopien, Entwürfe und die Einführung gehen vor. API, Daten und Links unverändert.

## 2.152.1

- **Dunkelmodus: «Ja» und «Vielleicht» im Abstimmfeld wieder farbig** (Befund des Tests von 2.152.0). Eine allgemeine Dunkel-Regel überdeckte Grün und Orange. Der Fehler bestand schon vor 2.152.0.
- **Zusatzfragen beim Ändern sichtbar:** Hat die Terminsuche Zusatzfragen, steht der Hinweis beim Ändern über diesen. Die Seite scrollt dorthin, und der Text nennt die Zusatzangaben (`undoEditingX`, 5 Sprachen).
- **Rahmen der eigenen Antwort** rundum gleich dick (2 px, vorher links 4 px). In der gedrehten Ansicht ist der Rahmen jetzt auch unten geschlossen.
- **Firmenfarbe** gilt auch für die Markierung der eigenen Antwort, die Hinweisleiste und den Knopf «Antwort ändern». Die Textfarbe wird für die Lesbarkeit abgemischt.
- **Konto, «Passwort ändern»:** Der Hinweis passt jetzt zur Kontoart. Komfort-Konto: per E-Mail-Link. «Ultra-sicher»: Link aus der Schlüssel-Mail. Ohne E-Mail: Wiederherstellungscode (neu `accPwHintC`, `accPwHintM`, 5 Sprachen). Gedankenstrich in `accPwHint` entfernt, auch in der Server-Vorbelegung.
- **Konto, Sicherheitsstufe:** Abstand zwischen Text und Knopf.
- **BACKWARD COMPATIBILITY:** Nur Darstellung und Texte. API, Daten, Verschlüsselung und Links unverändert.

## 2.152.0

- **Terminsuche: eigene Antwort 1 Stunde lang ändern statt 60 Sekunden** (Auftrag des Inhabers 23.12.2026). Die Frist gilt im Browser und auf dem Server (`VOTE_EDIT_SHOW` 3600 s, `VOTE_EDIT_SECONDS` 3615 s, Feld `editSeconds` 3600). Sie wird durch Änderungen nicht verlängert. Der Änderungs-Code liegt wie bisher nur im Speicher der offenen Seite. Neuladen oder Schliessen beendet die Möglichkeit.
- **Hinweisfenster nach dem Abstimmen:** Die Seite scrollt zur eigenen Antwort. Der Rest wird abgedunkelt. Ein Fenster zeigt den Knopf «Antwort ändern», die Uhrzeit bis wann das geht und den Hinweis, dass danach nur noch der Organisator ändern kann.
- **Eigene Zeile hervorgehoben** (gedrehte Ansicht: Spalte) mit Knopf «Antwort ändern» direkt beim Namen, solange die Änderung möglich ist. Beim Ändern scrollt die Seite zur Eingabe, und der Knopf heisst «Änderung speichern» statt «Abstimmen».
- **Mehrere Antworten von derselben Seite** (z. B. Familie): Jede bleibt bis zu ihrer Frist änderbar. Vorher galt das nur für die letzte.
- **Klarere Meldungen:** Eigene Meldung, wenn die Terminsuche inzwischen beendet oder die Antwort gelöscht wurde (`undoGone`). Läuft die Zeit während des Änderns ab, erscheint ein Hinweis.
- **Texte:** `undo*` angepasst, neu `undoInfoAdmin`, `undoGone`, `undoHour`, `undoMin`, `undoSec`, `own*` (5 Sprachen).
- **BACKWARD COMPATIBILITY:** Aktionen, Feldnamen, Verschlüsselung, Links und Datenbank unverändert. Eintragungslisten, Freitext-Antworten und die Admin-Ansicht zeigen kein Fenster. Ohne `editSeconds` gelten 60 Sekunden, ohne `editToken` keine Änderung.
- **BROWSER-KOMPATIBILITAET:** `<dialog>` mit Abdunkelung über box-shadow, ohne Filter und ohne transform. Farben über Variablen (Hell und Dunkel).

## 2.151.0

- **Druckvorschau: Sortieren und filtern** (Auftrag des Inhabers 10.12.2026). Neuer Bereich «Sortieren und filtern» im Dialog, unter «Anzeigen».
  - **Terminsuche (`termin.js`):** Teilnehmende sortieren (Eingang, Name A bis Z, Name Z bis A) und filtern (Name, Option, Antwort, wie der Admin-Filter, jetzt für alle). Spalten sortieren (wie erfasst oder meiste Zusagen zuerst) und einzelne Spalten aus dem Ausdruck nehmen. Mindestens eine Spalte bleibt. Summen und «Meiste Zusagen» zählen nur die angezeigten Teilnehmenden. Der Kopf zeigt dann «n von m Teilnehmenden». Ein aktiver Admin-Filter wird beim Öffnen übernommen.
  - **Umfrage (`survey.js`):** Zeitraum (Eingangstag von/bis), Teilgruppe nach Antwort (nur Personen mit Antwort Y bei Frage X, steht im Kopf des Blatts), Antwortoptionen nach Häufigkeit sortieren (die Farbe bleibt bei der Option) und Fragen ein-/ausblenden. Der Kopf zeigt dann «Antworten: n von m».
  - Knopf «Sortierung und Filter zurücksetzen». Alles nur im Speicher, nichts wird gespeichert oder gesendet. Standardwerte ergeben das bisherige Blatt.
- **Dashboard: Umfragen und Terminsuchen direkt löschen.** Jede Karte in «Letzte Umfragen und Terminsuchen» hat einen quadratischen Knopf mit Papierkorb (44×44 px, aria-label mit Titel). Rückfrage im Design-Dialog («Endgültig löschen»). Der Browser löscht mit dem gespeicherten Admin-Token (gleicher Weg wie «Mein Konto und alle Daten löschen»), entfernt danach den Eintrag aus der Liste und aus allen lesbaren Team-Ordnern. Verweigert der Server (Admin-Link ungültig), bleibt der Eintrag und es erscheint ein Hinweis.
- **Gelöschte Einträge verschwinden zuverlässig aus Liste und Ordnern.**
  - Ursache: Das Löschen im Admin-Link einer Terminsuche räumte weder die Liste noch die Ordner auf. Bei Umfragen wurde nur die eigene Liste bereinigt, nie die Team-Ordner. Listen anderer Konten kann ein Browser nicht entschlüsseln (Zero-Knowledge).
  - Neu: Löschen im Admin-Link (Terminsuche und Umfrage) entfernt den Eintrag aus der eigenen Liste und aus allen lesbaren Team-Ordnern (neu `TSU_ORG.forget`). Meldet der Server beim Öffnen «nicht gefunden» (404 `not_found`, gelöscht oder abgelaufen), verschwindet der Eintrag automatisch aus Liste und Ordnern dieses Kontos, mit kurzem Hinweis. Nie bei Netzwerk- oder Serverfehlern, nie bei unvollständigem Link.
- **Reihenfolge der Spalten ändern (Terminsuche).** Termine, Antwortmöglichkeiten und Listeneinträge tragen im Formular einen Griff. Ziehen mit Maus, Stift oder Finger, mit der Tastatur (Pfeiltasten, Pos1, Ende) oder ohne Ziehen (Griff antippen, dann Ziel antippen, gemäss WCAG 2.5.7). Beim Bearbeiten einer laufenden Terminsuche wird die Reihenfolge über die bestehenden Felder `optOrder` bzw. `listConfig.pOrder/sOrder` gespeichert (seit 2.131.0). Optionen und Stimmen bleiben an ihrer gespeicherten Position, nichts wird umgeschrieben. Wurden Termine von Hand umsortiert, kommt ein neuer Termin ans Ende statt in die chronologische Reihenfolge.
- **«Pro Person nur eine Option» als eigenes Kästchen** (Freitext-Abstimmung mit Ja/Nein und Terminvorschläge). Bisher nur als Unterpunkt von «Maximale Eintragungen». Neues additives Poll-Feld `oneChoice`. Eine neue Ja-Wahl ersetzt die bisherige. Abstimmen und Bearbeiten einer Stimme prüfen die Regel. Teilnehmende sehen den Hinweis «Nur eine Option wählbar». Mit Platzvergabe wird `slotOne` wie bisher mitgeschrieben (für noch zwischengespeicherte ältere Skripte). Das Kästchen ist gesperrt, sobald Antworten vorliegen.
- **Texte:** neue Schlüssel in `termin.*.json` und `survey.*.json` (5 Sprachen) sowie Inline de/ch in `termin.js` und `survey.js`.
- **BACKWARD COMPATIBILITY:** Keine Änderung an API, Server, Verschlüsselung oder Link-Format. Fehlt `oneChoice`, gilt wie bisher `slotOnce` mit `slotOne`. Ältere Vorlagen und Entwürfe mit Platzvergabe behalten «Pro Person nur eine Option». Unbekanntes `oneChoice` bei Freitext-Antworten oder Listen wird ignoriert. Konto- und Team-Tresore erhalten keine neuen Felder.
- **BROWSER-KOMPATIBILITAET:** Ziehen über Pointer Events am Fenster (keine HTML5-Drag-and-Drop-API), kein transform an Klickzielen. Neue Flächen nutzen nur Farbvariablen (Hell und Dunkel). Dunkle Hover-Farbe des Papierkorbs von Hand in `ui.css`.

## 2.150.3

- **Kontoerstellung: Hinweis zur Schlüssel-Mail stimmt jetzt für beide Stufen** (Befund der Prüfung von 2.150.2 auf dem Testserver, 07.12.2026). Unter «Wie möchtest du dein Konto absichern?» stand «Mit E-Mail läuft er einmal kurz über unseren Server … gespeichert wird er dort nicht». Das stimmt nur für «Ultra-sicher». Neu steht dort: Bei «Ultra-sicher» speichern wir den Schlüssel nicht. Beim Komfort-Konto («Super-sicher», Standard) liegt er verschlüsselt auf dem Server. So ist ein Reset per E-Mail-Link möglich. Gleich formuliert wie die Konto-Hilfe.
  - Text `typeBoth` in 5 Sprachen (`survey.*.json`, Inline de/ch in `survey.js`).
  - Server-Vorbelegung `COM_TERMINSUCHE_F_{DE,CH}_{TYPEBOTH,TYPEINFOMAIL,TYPEINFOZK}` (site de-DE und en-GB) an die Texte aus 2.150.2 und 2.150.3 angeglichen. In 2.150.2 waren TYPEINFOMAIL und TYPEINFOZK dort noch alt. Der Browser ersetzte sie nach dem Laden, kurz sichtbar war aber der alte Text.
  - BACKWARD COMPATIBILITY: nur Texte. Keine Änderung an Schlüsselnamen, Daten, API, Verschlüsselung oder Stilen.

## 2.150.2

- **Einheitliche Begriffe für Sicherheitsstufen und Kontoarten** (Auftrag des Inhabers 07.12.2026). Überall gelten jetzt zwei Stufen und zwei Kontoarten: «Super-sicher» ist das Komfort-Konto, «Ultra-sicher» ist ein Zero-Knowledge-Konto. Ein Konto ohne E-Mail heisst Zero-Knowledge-Konto ohne E-Mail. FR «Super-sûr»/«Ultra-sûr» (compte confort, compte Zero-Knowledge), IT «Super-sicuro»/«Ultra-sicuro» (account comfort, account Zero-Knowledge), EN “Super-secure”/“Ultra-secure” (comfort account, Zero-Knowledge account).
  - **Kontobereich (5 Sprachen):** Einleitung `accLede`, Untertitel des Reglers (`sliderMaxSub`, `sliderComfortSub`, `sliderComfortNote`), Kontoart-Hinweise (`typeInfoComfort`, `typeInfoMail`, `typeInfoZk`), Sicherheitsstufe (`modeToMax`, `modeToComfort`, `modeComfortText`, `modeMaxText`, `confirmToMax`, `confirmToComfort`) und «Passwort vergessen» (`forgotMailText`). FR/IT/EN zusätzlich `forgotMailSent`, `errComfort`. Bisher standen dort «Komfort», «Maximale Sicherheit», «Zero-Trust» und «Rundum-sorglos-Komfort» nebeneinander. Gedankenstriche in diesen Texten entfernt.
  - **Bestellung:** Untertitel und Notiz des Reglers in `PremiumOrderTexts` gleich wie im Kontobereich. FR/IT/EN Stufennamen mit Bindestrich.
  - **Schlüssel-Mail (Komfort-Konto, 5 Sprachen):** «Komfort-Konto («Super-sicher»)» und Schlusszeile ohne Gedankenstrich.
  - **Backend:** Beschreibung der Option «Komfort-Konto anbieten» nennt Zero-Knowledge-Konten.
  - **Seitenübersetzungen `media/i18n/pages/pages.{ch,fr,it,en}.json`:** Konto-Hilfe gleich wie die Live-Seiten. Überschriften «Mit E-Mail («Super-sicher» oder «Ultra-sicher»)» und «Ohne E-Mail (immer Zero-Knowledge)». Der Satz «wird dort nicht gespeichert» ist korrigiert: Beim Komfort-Konto liegt der Schlüssel verschlüsselt auf dem Server.
  - **BACKWARD COMPATIBILITY:** Nur Texte. Keine Änderung an Schlüsselnamen, Datenformat, Verschlüsselung, API, Konten, Umfragen oder Links. Layout und Stile unverändert.

## 2.150.1

- **Bestellung: Hinweis bei «Ultra-sicher» passt zum Abo-Ablauf** (Befund der Live-Prüfung von 2.150.0, Auftrag des Inhabers 07.12.2026). Unter dem Bestellknopf stand bei «Ultra-sicher» noch «Ein Passwort-Reset per E-Mail-Link ist dann nicht möglich». Dieser Text gilt für das Konto ohne E-Mail. Im Abo-Ablauf ist «Ultra-sicher» aber ein Konto mit E-Mail, und der Reset geht über den Link der Schlüssel-Mail. Neu steht dort «Maximaler Schutz: Wir speichern deinen Schlüssel nicht. Passwort vergessen? Dann hilft nur der Link in deiner Schlüssel-Mail.»
  - Neuer Text `comfortHintMaxMail` in `PremiumOrderTexts` (5 Sprachen), nur im Abo-Ablauf als `data-maxmail` ausgegeben. `premium.js` (`syncNerd`) wählt ihn dort.
  - BACKWARD COMPATIBILITY: Ohne Konto-Pflicht und für das Konto ohne E-Mail gilt weiter der bisherige Hinweis. Keine Änderung an Daten, API oder Verschlüsselung.

## 2.150.0

- **Premium-Abo auch mit Zero-Knowledge-Konto** (Entscheid des Inhabers 07.12.2026). Das Komfort-Konto («Super-sicher», Ersatzschlüssel verschlüsselt hinterlegt) ist für Abos nur noch der Standard, nicht mehr Pflicht. Wer es nicht will, wählt bewusst «Ultra-sicher»: Konto mit E-Mail ohne Hinterlegung. Der Passwort-Reset geht dann nur über den Link in der Schlüssel-Mail.
  - **Server:** `FormApi::requireComfortAccount()` nimmt bei der Bestellung Konten vom Typ `comfort` und `mail` an. Konten ohne E-Mail bleiben ausgeschlossen, weil die Konto-Adresse die Rechnungsadresse ist. Die Prüfung `comfort_unavailable` bei der Bestellung entfällt.
  - **Bestellung (/preise, Konto anlegen):** Der Bereich «Für Privacy-Nerds» mit dem Schieberegler erscheint jetzt auch im Abo-Ablauf. Vorauswahl bleibt «Super-sicher». Im Abo-Ablauf ist «Ultra-sicher» ein Konto mit E-Mail (eigener Erklärtext `comfortDescMaxMail`) und nicht mit der Kontoart gekoppelt. Bietet der Server keine Komfort-Konten an, ist die Bestellung trotzdem möglich (ohne Regler).
  - **Kontoeinstellungen › Sicherheitsstufe:** Der Wechsel auf «Ultra-sicher» braucht eine ausdrückliche Bestätigung: Die Folgen stehen direkt im Bereich, der Knopf wird erst nach dem Häkchen aktiv, «Abbrechen» schliesst ohne Änderung. Ersetzt die Browser-Rückfrage. Der Wechsel auf Komfort bleibt wie bisher. Gilt für alle Konten mit E-Mail, auch mit Abo.
  - **Texte:** `PremiumOrderTexts` (accReqLead, accLoginReqD, accReqNote, e_acc_not_comfort, e_acc_unavailable, aboAccText, neu comfortDescMaxMail) und neue Kontotexte `modeMaxConfH`, `modeMaxConf1–3`, `modeMaxOk`, `modeMaxGo`, `modeCancel` in 5 Sprachen. Bestehende Klassen, keine neuen Stile (Hell und Dunkel unverändert).
  - **BACKWARD COMPATIBILITY:** Keine Änderung an Datenformat, Verschlüsselung, Umfragen, Antworten oder Links. Bestehende Konten und Abos bleiben, wie sie sind. Fehlercode `account_not_comfort` bleibt (bedeutet jetzt «Konto ohne E-Mail»). Eine alte, zwischengespeicherte Konto-Seite ohne neues Element fällt auf die bisherige Browser-Rückfrage zurück. Option «Konto bei Bestellung» unverändert.

## 2.149.1

- **Systemmails: nur noch das helle Symbol** (Auftrag des Inhabers 03.12.2026). Jede Systemmail enthielt zwei Symbole (hell und dunkel), umgeschaltet nur per CSS (`prefers-color-scheme`). Mailprogramme ohne Unterstützung dafür zeigten beide nebeneinander (gemeldet bei der täglichen Zusammenfassung der Beitrittsanfragen, betrifft alle Mailarten). Jetzt steht nur das helle Symbol im HTML, auch im Dunkelmodus. Die Umschaltregel `.m-ico-l/.m-ico-d` ist entfernt. Übrige Dunkel-Regeln unverändert.
  - BACKWARD COMPATIBILITY: Die Dateien `media/images/mail/ic-…-d.png` bleiben im Paket, weil bereits versandte Mails darauf verweisen.
  - Geprüft: alle 33 Mailarten in 5 Sprachen (165 Mails) mit genau einem Symbol und ohne Verweis auf `-d.png`. Darstellung hell und dunkel per Bildschirmfoto.

## 2.149.0

- **Organisation: Info-Mail bei Beitrittsanfragen per Code mit Häufigkeit und Uhrzeit** (Auftrag des Inhabers 03.12.2026). Stellt jemand mit dem Beitrittscode eine Anfrage, erhält der Org-Admin eine Mail, dass eine Person den Beitritt angefordert hat und auf die Freigabe wartet.
  - **Standard eingeschaltet:** Beim Einschalten eines Beitrittscodes ist die Info-Mail vorgewählt, mit der Login-Adresse des Admins (wenn sie eine E-Mail-Adresse ist und der Server Mails versenden kann). Bei bestehenden Codes, deren Info-Mail nie festgelegt wurde, schaltet der Browser des Org-Admins sie beim nächsten Öffnen der Verwaltung einmal ein und meldet das. Wer sie danach ausschaltet, bleibt bei «aus».
  - **Einstellung unter Organisation › Einstellungen › Beitritt per Code:** Schalter, Adresse und Auswahl «Sofort bei neuen Anfragen» (höchstens alle 10 Minuten eine Mail, mit Hinweis) oder «Einmal täglich» mit Uhrzeit (volle Stunde, Schweizer Zeit). Echte Radio-Knöpfe in einer Gruppe mit Legende, die Uhrzeit erscheint nur bei «täglich».
  - **Tägliche Zusammenfassung:** über den bestehenden stündlichen Cron `api.monitor`. Sie nennt die neuen Anfragen seit der letzten Zusammenfassung und die offenen insgesamt. Ohne neue Anfragen kommt keine Mail. Ein bedingtes UPDATE verhindert doppelten Versand.
  - **Datenschutz (Entscheid des Inhabers):** Die Mails nennen keine Namen und keine Login-Adressen. Name und Login liegen verschlüsselt vor und sind nur im Konto des Admins sichtbar. Die Zusammenfassung kennt nur Anzahlen. Die Adresse des Admins wird nur dafür gespeichert und beim Ausschalten gelöscht (wie bisher).
  - **Texte:** neue Mailtexte in `JoinMail.php` (DE, CH, FR, IT, EN), Sofort-Mail mit Hinweis auf die 10-Minuten-Grenze. Neue Oberflächentexte `jMailHint2`, `jMailAddr`, `jWhen`, `jNow`, `jNowHint`, `jDay`, `jDayHint`, `jHour`, `jMailAuto` in `org.js`. Stile in `common.css` nur über Variablen (Hell und Dunkel ohne DARK-Eintrag).
  - **Datenbank:** Update `2.149.0.sql` ergänzt `orgs.join_freq`, `join_hour`, `join_sent` (keine Personendaten).
  - **BACKWARD COMPATIBILITY:** Ohne Update 2.149.0 (Spalten fehlen) bleibt die Info-Mail wie bisher (sofort, höchstens alle 10 Minuten), die Auswahl erscheint nicht und der Cron tut nichts. Aufrufe ohne `freq` ändern die Einstellung nicht. Bestehende Info-Mails mit Adresse laufen als «sofort» weiter. Keine Änderung an Umfragen, Antworten, Links oder Verschlüsselung.

## 2.148.1

- **Terminsuche: Knopf «Antwort ändern» folgt der Sprache** (Befund im Test von 2.148.0 auf dem Testserver, 03.12.2026). Wechselte die Oberflächensprache innerhalb der 60 Sekunden nach dem Abstimmen, blieb der Knopf in der alten Sprache (z. B. «Modifier la réponse» neben deutschem Text). Ursache: `undoRender()` beschriftete den Knopf nur beim ersten Anzeigen. Jetzt bei jedem Zeichnen (jede Sekunde). Der Fehler bestand schon vor 2.148.0, der neue Sprachumschalter macht ihn aber häufiger sichtbar. Keine Daten- oder Formatänderung.

## 2.148.0

- **Terminsuche: Mehrsprachige Terminsuche** (Auftrag des Inhabers 03.12.2026, für alle kostenlos wie bei den Umfragen). Neuer Bereich «Mehrsprachige Terminsuche» direkt unter «Vorlagen». Funktionsweise wie bei der mehrsprachigen Umfrage (2.146.0/2.147.0): Anzahl Sprachen 1 bis 6, Systemsprachen DE, CH-DE, FR, IT, RM, EN oder eigene Sprache, Erkennung frei eingegebener Namen, bereits gewählte Sprachen sind ausgegraut, die erste Sprache ist die Hauptsprache.
  - **Editor:** Felder je Zusatzsprache mit kleiner Sprachkennzeichnung bei Titel, Beschreibung (mit Formatierung), Standort, Veranstaltungsort, Bezeichnung des Namensfelds sowie unter den Chips der Antwortmöglichkeiten, der Text-Listeneinträge und der Zusatzfragen (Bereich «Übersetzungen»). Termine und Daten werden nicht übersetzt. Leere Übersetzungen zeigen den Text der Hauptsprache. Die Live-Vorschau hat einen Sprachumschalter.
  - **Links:** ein Teilnahme-Link für alle Sprachen (zuerst Sprachwahl) und einer je Sprache, nach dem Erstellen und im Admin-Bereich. Systemsprachen auf ihrer Sprachdomain bzw. mit Sprachpräfix, Rumantsch und eigene Sprachen über die Adresse der Hauptsprache.
  - **Linkformat:** `#<Schlüssel>..<Code>` (zweiter Teil leer). Abweichung zur Umfrage (`#<Schlüssel>.<Code>`), weil der zweite Teil bei Terminsuchen der Admin-Token ist. Ältere Programmstände öffnen solche Links als Teilnahme-Link in der Hauptsprache (getestet). Der Admin-Link zeigt immer die Hauptsprache.
  - **Teilnahme:** Sprachwahl, Sprachumschalter über der Tabelle, Oberfläche folgt der Systemsprache (Rumantsch: Deutsch). Eingaben bleiben beim Umschalten erhalten. Jede Stimme speichert ihre Sprache (Feld `l`, verschlüsselt). Druckvorschau und Kalenderdatei in der gewählten Sprache.
  - **Auswertung und Excel:** Auswertung in der Hauptsprache. Excel mehrsprachiger Terminsuchen: Blatt «Gesamt» (mit Spalte «Sprache») und je Sprache ein Blatt. Einsprachige Terminsuchen exportieren unverändert (Blatt «Auswertung», Inhalt mit dem alten Stand verglichen).
  - **Datenmodell (additiv, im verschlüsselten Umfrageblock):** `langs` [{c,n}], `tr[c]` = {title, desc, descFmt, location, nameLabel, evLoc, opts[], pri[], sec[], ext{}}. Listen an der gespeicherten Position (wie die Stimmen, append-only beim Bearbeiten). Vorlagen, Entwürfe, «Als neue Umfrage kopieren» und «Terminsuche bearbeiten» übernehmen Sprachen und Übersetzungen.
  - **BACKWARD COMPATIBILITY:** Ohne `langs` (alle bisherigen Terminsuchen) bleibt alles einsprachig. Einsprachige Terminsuchen speichern kein neues Feld. LEGACY NORMALIZATION: `mlNormP()` verwirft defekte Sprachen und Übersetzungen einzeln. Keine API-, Server- oder SQL-Änderung. Neue Texte (Schlüssel `lg…`, `xSheetAll`, `xLang`) DE/CH in `termin.js`, FR/IT/EN in `media/i18n/termin.*.json`.
  - **Darstellung:** Regeln aus `survey.css` in `termin.css` übernommen (nur Variablen und transparente Violett-Töne, Hell und Dunkel ohne DARK-Eintrag), echte select/input/button-Elemente.
  - BROWSER-KOMPATIBILITAET: Firefox und Safari in der Entwicklungsumgebung nicht ausführbar, Prüfung auf dem Testserver nötig.
- **Terminsuche: Premium-Bereiche eingeklappt** (Auftrag des Inhabers 03.12.2026). «Eigenes Logo und Farbe» öffnet sich auf breiten Bildschirmen nicht mehr von selbst. Auch beim Bearbeiten bleiben die Premium-Bereiche eingeklappt (bisher klappten Bereiche mit Inhalt auf). Sichtbar sind nur die Titel. «Vorlagen» unverändert. Der Lizenzbereich öffnet sich weiterhin, wenn er einen Hinweis zeigen muss.

## 2.147.0

- **Umfragen: Sprachkennzeichnungen im Design-System** (Auftrag des Inhabers 02.12.2026). Die Kennzeichnungen über den Übersetzungsfeldern, die Nummern der Sprachzeilen, die Kennzeichnungen der Linkliste, der Sprachumschalter beim Ausfüllen und die Kürzel auf den Sprachkarten haben jetzt den Radius des Design-Systems (`--r1`, 6 px) statt der Pillenform. Farben unverändert, Hell und Dunkel ohne DARK-Eintrag.
- **Umfragen: Fragetyp «E-Mail-Adresse» mit vorbelegtem Titel und strengerer Prüfung** (Auftrag des Inhabers 02.12.2026).
  - Eine neu hinzugefügte Frage vom Typ «E-Mail-Adresse» heisst direkt «E-Mail-Adresse» in der Hauptsprache der Umfrage. Bei mehrsprachigen Umfragen sind auch die Systemsprachen vorbelegt (Adresse e-mail, Indirizzo e-mail, Adressa dad e-mail, Email address, E-Mail-Adrässe). Eigene Sprachen bleiben leer und zeigen die Hauptsprache. Wechselt eine Frage ohne Titel auf diesen Typ, erhält sie den Titel ebenfalls. Ein eigener Titel bleibt erhalten.
  - Die Antwort muss das Format name@domain.endung haben. Die Endung besteht nur aus Buchstaben (mindestens 2, auch .swiss oder .рф). Abgelehnt werden z. B. «name@domain», «name@domain.12», «name@domain..ch». Neue Fehlermeldung `errMailFmt` mit Beispiel name@domain.ch (5 Sprachen).
  - BACKWARD COMPATIBILITY: kein neues Datenfeld. Die strengere Prüfung gilt nur beim Ausfüllen von Umfragen (`validAnsEmail`). Konto-Adressen prüft weiterhin `validEmail()`. Gespeicherte Antworten werden nicht neu geprüft. Bestehende Fragen behalten ihren Titel.
- Nicht umgesetzt auf Wunsch des Inhabers: Schriftgrösse beim «Per Mail versenden» (mailto übergibt nur Text, die Grösse bestimmt das Mailprogramm).

## 2.146.0

- **Umfragen: Mehrsprachige Umfrage** (Auftrag des Inhabers 02.12.2026, für alle kostenlos). Neuer Bereich «Mehrsprachige Umfrage» im Editor direkt unter «Vorlagen» und vor dem Titel. Dort wählt man die Anzahl Sprachen (1 bis 6) und für jede Sprache eine Systemsprache (Deutsch DE, Schwiizerdütsch CH-DE, Français FR, Italiano IT, Rumantsch RM, English EN) oder «Andere Sprache …» mit eigenem Namen. Freitext wie «Deutsch», «DE», «Französisch», «FR», «Englisch», «EN», «Italienisch», «IT», «Schweizerdeutsch», «CH-DE», «Rumantsch», «Romanisch» oder «RM» wird als Systemsprache erkannt. Die erste Sprache ist die Hauptsprache. Eine in einem anderen Feld gewählte Sprache (z. B. die Hauptsprache) ist in den übrigen Auswahlfeldern ausgegraut und nicht wählbar (`disabled`, mit Zusatz «bereits gewählt»).
  - **Rumantsch:** keine eigene Oberfläche und keine eigene Domain. Links laufen über terminsuche.ch ohne Sprachpräfix, die Oberfläche erscheint auf Deutsch. Der Inhalt bleibt Rumantsch, auch wenn die Seite dabei auf Deutsch umstellt.
  - **Editor:** Jedes Textfeld erhält pro Zusatzsprache ein eigenes Feld mit kleiner Sprachkennzeichnung darüber: Titel, Beschreibung (mit Formatierung), Dankestext, Frage, Hinweis, Optionen, Bildbeschriftungen, Skalen-Beschriftungen, Einheit, Bereichsname, Abschnittstitel und -beschreibung sowie die Texte der persönlichen Auswertung (Titel, Stufen, Kategorien). Leere Übersetzungen zeigen den Text der Hauptsprache. Wechselt man die Sprache eines Platzes, wandern die eingegebenen Übersetzungen mit. Die Vorschau hat einen Sprachumschalter.
  - **Links:** Ein Teilnahme-Link für alle Sprachen (Teilnehmende wählen zuerst die Sprache) und ein Link je Sprache. Die Sprache steht im Fragment (`#<Schlüssel>.<Code>`) und erreicht den Server nie. Systemsprachen verlinken auf ihre Sprachdomain (Mehrdomain) bzw. ihr Sprachpräfix, damit die Seite gleich in dieser Sprache erscheint. Eigene Sprachen nutzen die Adresse der Hauptsprache, die Oberfläche bleibt dort in der Sprache der Domain. Links in der Linkansicht, in der Textdatei und in der Auswertung.
  - **Teilnahme:** Sprachwahl als eigene Ansicht, danach ein Sprachumschalter über den Fragen. Antworten bleiben beim Umschalten erhalten. Wechselt man die Seitensprache im Menü und gibt es diese Sprache in der Umfrage, folgt der Inhalt.
  - **Auswertung und Excel:** Fragen- und Options-IDs sind in allen Sprachen gleich. Die Auswertung entsteht deshalb in der Hauptsprache. Jede Antwort speichert zusätzlich ihre Sprache (Feld `l`, verschlüsselt). Excel: Blatt «Gesamt» (alle Antworten in der Hauptsprache, mit Spalte «Sprache»), je Sprache ein Blatt mit dem Namen der Sprache (Antworten dieser Sprache, beschriftet in dieser Sprache) und wie bisher «Übersicht». Einsprachige Umfragen exportieren unverändert.
  - **Datenmodell (additiv, im verschlüsselten Formularblock):** `langs` [{c,n}], `tr` am Formular, an Fragen, Abschnitten (`sec.tr`), Optionen und an der persönlichen Auswertung (`scoring.tr`, `bands[].tr`, `cats[].tr`). Eigene Sprachen erhalten den Code `x-<name>`. Vorlagen, Entwürfe, «Als neue Umfrage kopieren» und «Umfrage bearbeiten» übernehmen Sprachen und Übersetzungen.
  - **BACKWARD COMPATIBILITY:** Fehlt `langs` (alle bisherigen Umfragen), ist die Umfrage einsprachig wie bisher. Einsprachige Umfragen speichern kein neues Feld. Ältere Programmstände zeigen die Hauptsprache und öffnen Links mit Sprache wie bisher als Teilnahme-Link. Keine API-, Server- oder SQL-Änderung. LEGACY NORMALIZATION: `mlNorm()` verwirft defekte Sprachen und Übersetzungen einzeln. Weniger als zwei gültige Sprachen ergeben eine einsprachige Umfrage.
  - **Darstellung:** neue Regeln in `survey.css` nur über Variablen und transparente Violett-Töne, gelten in Hell und Dunkel ohne DARK-Eintrag. Echte select/input/button-Elemente (kein datalist, kein showPicker). Texte DE, CH, FR, IT, EN (Schlüssel `lg…`, `errLgLang`, `xSheetAll`, `xLang`). Plugin unverändert.
  - BROWSER-KOMPATIBILITAET: Firefox und Safari in der Entwicklungsumgebung nicht ausführbar, Prüfung auf dem Testserver nötig.

## 2.145.0

- **Konto erstellen: Schieberegler «Sicherheitsstufe» nur noch als Option am Formularende** (Auftrag des Inhabers 01.12.2026). Normale Nutzer verwirrte der Regler mehr, als er nützte. Er steht jetzt in einem aufklappbaren Bereich «Für Privacy-Nerds: Sicherheitsstufe ändern» unter dem Knopf «Konto erstellen». Das gilt für die Konto-Seite und für das Konto bei der Bestellung auf /preise.
  - **Hinweis über dem Knopf (einzeilig, 5 Sprachen):** Er nennt die Standardstufe «Super-sicher» (Passwort-Reset per E-Mail, Schlüssel liegt dafür verschlüsselt beim Server) und verweist auf den Bereich darunter. Bei «Ultra-sicher» wechselt der Hinweis. Die Standardstufe bleibt unverändert.
  - **Neue Texte (additiv):** `nerdTitle`, `comfortHintOn`, `comfortHintMax` in `media/i18n/survey.<Sprache>.json`, in `survey.js` (de/ch) und in `PremiumOrderTexts.php`.
  - **BACKWARD COMPATIBILITY:** Registrierung, `comfortOn()`, die Kopplung von Regler und Kontoart auf /preise und alle API-Aufrufe sind unverändert. Nur die Lage im Formular ändert sich. Dunkelmodus über die Variablen `--ink`, `--ink-soft`, `--line`, kein DARK-Eintrag nötig.
- **Organisation: Nach dem Beitritt nachladen und Branding auch bei mehreren Teams** (`org.js`). Ein neues Mitglied kann Vorlagen und Branding erst lesen, wenn ein Admin-Browser seinen Teamschlüssel verpackt hat (Zero-Knowledge). Eine geöffnete Seite erfuhr davon erst nach einem Neuladen.
  - Der Beitritt (Einladung oder Code) setzt eine Marke (sessionStorage, nur Zeitstempel, 30 Minuten). Solange sie gilt und noch kein lesbares Team da ist, lädt die Seite alle 30 Sekunden (nur bei sichtbarem Tab) den Organisationszustand neu und übernimmt Branding und Vorlagen sofort.
  - Mitglieder mehrerer Teams bekommen Logo und Farbe als Standard, wenn alle Teams dasselbe Branding haben, sonst die Vorgabe der Organisation. Bisher gab es bei mehreren Teams keinen Standard.
  - Keine neuen API-Aktionen und keine neuen Daten. Ohne Beitritt in diesem Tab gibt es keine zusätzlichen Aufrufe.

## 2.144.0

- **Sicherheit: E-Mail-Adresse vor Kontoerstellung, Kauf und Beitritt per Code bestätigen** (Auftrag des Inhabers 30.11.2026, Befund 1 der Sicherheitsanalyse vom 29.11.2026). Bisher wählte der Browser den Code der Bestätigungs-Mail selbst. Eine fremde Adresse liess sich so ohne Zugriff auf das Postfach ans eigene Konto binden. Neu erzeugt der Server einen 6-stelligen Code und einen Link. Beides gilt 15 Minuten. Die Person gibt den Code ein oder öffnet den Link (auch in einem anderen Tab oder auf einem anderen Gerät, der wartende Dialog merkt das von selbst). Das schützt auch vor Tippfehlern in der Adresse.
  - **Neue API-Aktionen (additiv):** `mv_send`, `mv_check`, `mv_link`, `mv_status`, `acc_mail_ok`. Ergebnis ist ein Nachweis `mailProof` (30 Minuten, an die Adresse gebunden, zustandslos per HMAC). Gespeichert wird nur in `meta` (`mv:<id>`, `mva:<HMAC>`): HMAC der Adresse, HMAC von Code und Link-Token, Ablauf, Versuche. Nie die Adresse oder der Code im Klartext. Grenzen: 5 Fehlversuche je Code, 60 s Abstand und 8 Mails je Adresse und Tag, 5 Anforderungen je Client und Minute, 20 je Tag.
  - **Kontoerstellung mit E-Mail** (Konto-Seite und /preise): nur mit Nachweis. Das Konto gilt danach sofort als bestätigt (neues optionales Kontofeld `mailOk`). Die Schlüssel-Mail mit dem Ersatzschlüssel wird weiterhin gesendet.
  - **Kauf:** Mit Konto braucht das Konto `mailOk` oder einen gültigen Nachweis im Kontonachweis (`acc.mailProof`). Ohne Konto (Notausschalter «Konto bei Bestellung» = Nein) braucht die Rechnungsadresse einen Nachweis (`mailProof`). Ältere Konten bestätigen einmal, danach nicht mehr.
  - **Beitritt per Code:** `org_join_request` nur mit bestätigter Adresse. `org_join_check` meldet «Login bestätigt» nur noch für vom Server bestätigte Adressen (Benutzernamen unverändert).
  - **Adresswechsel:** Der Bestätigungslink enthält zusätzlich ein Einmal-Token vom Server (`#chg.….<Token>`). Ohne dieses Token wird eine neue Anforderung nicht bestätigt.
  - **Oberfläche:** neues Skript `media/js/mailverify.js` (Dialog mit Codefeld, `autocomplete="one-time-code"`, Einfügen erlaubt, «Code erneut senden» mit Countdown, Fehler direkt unter dem Feld, Fokus-Rückgabe). Abbrechen bzw. «Adresse ändern» legt nichts an. Neuer Abschnitt 22 in `ui.css` (hell und dunkel, mobil). Texte DE, CH, FR, IT, EN.
  - **Mail:** neue Mailart `account_verify`. Der Code steht als Block (`MailHtml::OTP_RE`), der Link als Knopf «E-Mail-Adresse bestätigen». Texte in 5 Sprachen, ohne Gedankenstriche und Semikolons.
  - **Neue Option** «E-Mail-Adresse vorher bestätigen» (`mail_proof`, Standard Ja). Nein = Notausschalter, Verhalten wie 2.143.0.
  - Basis ist 2.143.0 (Beta-Hinweis nur auf Testserver). Die Änderungen wurden zuerst als 2.141.0 auf Basis 2.140.0 entwickelt und nie veröffentlicht. Sie heissen jetzt 2.144.0, weil 2.141.0 bis 2.143.0 bereits vergeben sind.
  - BACKWARD COMPATIBILITY: nur neue Aktionen, Felder (`mailOk`, `mailProof`, `nonce`) und Antwortfelder (`mv` in `acc_features`, `mailOk` in `acc_login`). Bestehende Konten bleiben gültig und melden sich unverändert an. Sie bestätigen nur beim ersten Kauf und beim Beitritt per Code. Offene Adresswechsel von vor dem Update (ohne Token) laufen wie bisher ab. Offene Beitrittsanfragen von vor dem Update zeigen beim Admin «nicht bestätigt», bis sie ablaufen. Kein SQL-Update, Plugin unverändert (2.15.19).
  - BROWSER-KOMPATIBILITAET: `<dialog>.showModal()` mit Rückfall auf `window.prompt`, echtes Eingabefeld, keine Overlays, Transforms oder Filter. Firefox und Safari in der Entwicklungsumgebung nicht ausführbar, Prüfung auf dem Testserver nötig.
  - Geprüft lokal: PHP 8.3 mit SQLite 62 Prüfungen (Senden, Code, Link, Ablauf, Sperre, gefälschter Nachweis, Mailfehler, Notausschalter, Kauf mit und ohne Bestätigung, Adresswechsel mit und ohne Token, Legacy-Anforderung, Beitritt), Chromium 21 Prüfungen (Dialog, Fehler, Link-Erkennung, Abbrechen, Sitzungs-Wiederverwendung, Englisch, dunkel, 375 px, Klickziele). Nicht geprüft: Firefox, Safari/iOS, MySQL, echter Mailversand, Bestellung bis Payrexx, Beitritt mit zwei echten Konten.

## 2.143.0

- **Beta-Hinweis auf den Werkzeugseiten nur noch auf Testserver und Entwicklungsadressen** (Auftrag des Inhabers 30.11.2026: Der Hinweis wird auf der Live-Seite entfernt und bleibt auf dem Testserver für immer).
  - **Neue Hilfsfunktion `Lang::isLiveHost($host)`:** liefert true, wenn der Hostname eine der fünf Live-Domains ist (`Lang::DOMAINS`, auch mit «www.» und Port). Testserver (z. B. `tsetved.terminsuche.ch`), `localhost` und fremde Hostnamen liefern false.
  - **Templates `termin` und `survey`:** Der Block `<aside class="beta-notice">` wird nur noch ausgegeben, wenn `isLiveHost` false liefert. Markup, IDs und Klassen des Hinweises sind unverändert.
  - **Seiten des Page Builders:** Der Hinweis auf den Startseiten und der Satz «ist im Beta-Test» auf den Feedback-Seiten wurden am 30.11.2026 direkt auf Live entfernt. Das gehört nicht zum Paket. Der Testserver behält seine Inhalte.
  - BACKWARD COMPATIBILITY: Keine Änderung an Daten, API, Verschlüsselung oder Datenbank. Kein SQL-Update. Die Texte `betaNotice` und `betaMailLabel` bleiben in den Wörterbüchern. `betaMailLabel` nutzt weiterhin auch der Missbrauchshinweis der Teilnehmeransicht. Die Skripte `termin.js` und `survey.js` prüfen das Element `betaMail` schon auf Vorhandensein.
  - BROWSER-KOMPATIBILITAET: nur serverseitige Ausgabe, keine Änderung an Skripten oder Stilen.
  - Basis ist 2.142.0 (robots.txt und llms.txt aus dem Plugin). Plugin unverändert (2.15.21).
  - Geprüft lokal (PHP 8.3): Syntaxprüfung aller PHP-Dateien, 15 Prüfungen für `isLiveHost` und 10 Prüfungen der Ausgabe beider Templates, alle ohne Fehler. Nicht geprüft: Joomla live und auf dem Testserver, Darstellung der Seiten ohne den Hinweis (Abstand über dem Titel), Firefox und Safari.

## 2.142.0

- **robots.txt, llms.txt und llms-full.txt versioniert aus dem Plugin** (Entscheid des Inhabers 30.11.2026, Variante A).
  - Live lieferte der Server eine fast leere robots.txt («User-agent: *», «Crawl-delay: 10», keine Sitemap) und eine llms.txt ohne Zeichensatz (Umlaute verstümmelt, Inhalt veraltet). llms-full.txt fehlte (404).
  - Neu im Plugin unter `seo/`: `robots.txt` (Regeln wie im SEO-Konzept, kein Crawl-delay, KI-Crawler erlaubt, Umfrage-Links gesperrt), `llms.txt` und `llms-full.txt` (Stand Dezember 2026: fünf Sprachen, Premium, Passkey, Anlass-Seiten, AGPL-3.0-or-later).
  - `robots()` arbeitet jetzt auch ohne Mehrdomain-Modus und ergänzt die Sitemap-Zeile der aufgerufenen Domain. Fehlt `seo/robots.txt`, gilt wie bisher `/robots-base.txt`.
  - Neu `llms()`: liefert beide Dateien mit `Content-Type: text/plain; charset=utf-8`, `X-Robots-Tag: noindex` und einer Stunde Cache. Nur GET und HEAD, nur feste Dateinamen.
  - **Voraussetzung:** In der .htaccess muss die Regel `RewriteRule ^(robots|llms|llms-full)\.txt$ index.php [L]` vor den Joomla-Regeln stehen. Ohne sie liefert Apache weiter die physischen Dateien aus.
  - BACKWARD COMPATIBILITY: ohne die .htaccess-Regel keine Änderung. Kein SQL-Update.
  - Plugin 2.15.21.
  - Geprüft lokal (PHP 8.3, Stubs): 10 neue und 43 bisherige Prüfungen ohne Fehler.

## 2.141.0

- **SEO: Werkzeugseiten aus der Suche, Titel und Beschreibungen, Anlass-Seiten, Fusszeile** (Auftrag des Inhabers 30.11.2026, Variante B: auf der Startseite ändert sich nichts Sichtbares).
  - **Werkzeugseiten `noindex, follow`:** `terminsuche` und `umfragen` stehen neu in `Lang::NOINDEX` (alle Sprachen). Sie tragen keine hreflang-Links mehr und fehlen in der Sitemap. Die Startseite soll für «Terminsuche» ranken. robots.txt bleibt unverändert und darf die Werkzeuge nicht sperren.
  - **Titel und Beschreibung (nur Deutsch):** Startseite «Terminsuche und Terminumfrage online | terminsuche.ch», `/fragebogen` «Umfrage online erstellen, kostenlos | terminsuche.ch», `/freitext-abstimmung` «Abstimmung online erstellen, kostenlos | terminsuche.ch» (`Lang::SEO_TITLE_DE`, Beschreibungen in `Lang::DESCS['de']`). Sie überschreiben die Angaben aus dem Page Builder. Schweizerdeutsch behält seine Titel.
  - **Link-Vorschau:** `og:title` ohne den Zusatz « | terminsuche.ch» (`og:site_name` nennt die Marke). Ungültige `twitter:site`-Angaben (Handle mit Punkt, live «@Terminsuche.ch») werden entfernt, gültige bleiben.
  - **Anlass-Seiten:** neue Landingpages `verein` (/verein-sitzung-gv), `klassentreffen` (/klassentreffen-planen) und `helfer` (/helferliste), vorerst nur Deutsch. Titel und Beschreibung setzt das Plugin (`Lang::LANDING_SEO`), canonical, hreflang (de, de-CH, x-default), FAQPage wie bei der Doodle-Seite. Die Seiten selbst werden im Page Builder angelegt (je ein versteckter Menüeintrag).
  - **Teilweise übersetzte Landingpages:** Sitemap und hreflang nennen nur Sprachen mit eigener Seite (`Lang::landingLangs()`). `Lang::landingPath()` führt bei fehlender Sprache auf die Startseite dieser Sprache (Sprachmenü). Die Doodle-Seite hat alle Sprachen und bleibt unverändert.
  - **Fusszeile:** zusätzliche Linkzeile unter der Fusszeile des Page Builders (`Plugin::footerLanding()`): DE und CH «Vereinssitzung und GV · Klassentreffen · Helferliste · Doodle-Alternative», FR/IT/EN nur die Doodle-Alternative. Eigener Absatz mit der bestehenden Klasse `ts-fl`, kein neues CSS (Hell/Dunkel wie die Fusszeile). Die Werkzeugseiten behalten ihre Fusszeile.
  - Sitemap: 78 statt 85 Adressen (minus 10 Werkzeugadressen, plus 3 Anlass-Seiten).
  - BACKWARD COMPATIBILITY: Adressen, Umfrage-Links, Verschlüsselung, API und Datenmodell unverändert. Kein SQL-Update. Rein additiv bis auf die Indexierung der Werkzeugseiten (gewollt).
  - Plugin 2.15.20.
  - Geprüft lokal (PHP 8.3, Joomla-Stubs): 43 Prüfungen ohne Fehler (Kopfangaben je Sprache, noindex, Titel, Sitemap einfach und Mehrdomain, og:title, twitter:site, Fusszeile je Sprache, JSON-LD). Nicht geprüft: Joomla live, Darstellung der Fusszeile, Firefox und Safari.

## 2.140.0

- **Konto per E-Mail-Bestätigung löschen** (Auftrag des Inhabers 30.11.2026, Variante A). Für Personen, die Passwort, Ersatzschlüssel und eine allfällige 2FA verloren haben: Sie können das Konto samt Passkeys per Link in einer E-Mail löschen und danach mit derselben Adresse ein neues Konto erstellen.
  - **Neue API-Aktionen (additiv):** `acc_del_mail` sendet den Löschlink und antwortet immer gleich (keine Auskunft, ob ein Konto existiert). Gesendet wird nur an Konten mit E-Mail (Typ `mail`/`comfort`). Das Token (32 Zeichen, nur als SHA-256 im neuen optionalen Kontofeld `del`) gilt eine Stunde und einmal. Grenzen: 60 s zwischen zwei Mails (wie `MAIL_GAP`), 3 Mails je Konto und Tag (`dlDay`), 10 je Client und Tag. `acc_del_confirm` löscht Kontodatensatz (Tresor, Passkeys, 2FA, Komfort-Hinterlegung), Passkey-Zuordnung und Mitgliedschaften. Admins einer Organisation werden abgewiesen (`org_admin`). Umfragen und Terminsuchen bleiben bis zum Ablauf bestehen.
  - **Zero-Knowledge unverändert:** Die Löschung braucht keinen Schlüssel. Das Token steht nur im Fragment des Links (`/konto#del.<Adresse>.<Token>`), nie im Pfad.
  - **Bewusst ohne 2FA-Nachweis:** Der Weg ist der Ausweg für Personen ohne Gerät und ohne Codes. Wer das Postfach hat, kann das Konto löschen, aber nichts lesen oder übernehmen.
  - **Offener Löschlink verfällt** bei Passwortwechsel, Zurücksetzen mit Ersatzschlüssel und neuer Schlüssel-Mail (wie `pend`).
  - **Alias-Verweise bereinigt:** Hat ein Konto die E-Mail-Adresse gewechselt, bleibt ein Verweis (`al:`) in der Tabelle `meta`. Er wird bei der Löschung per E-Mail und neu auch bei `acc_delete` (Passwort) entfernt, damit keine Adresse auf ein später neu erstelltes Konto zeigt.
  - **Oberfläche:** Neues Formular im Tab «Passwort vergessen», Bestätigungsseite mit Häkchen (Fokus auf der Überschrift, Tastatur bedienbar), Abschlussseite mit «Neues Konto erstellen» (Adresse vorausgefüllt). Neuer Link «Gerät verloren und keine Codes?» im 2FA-Dialog (`#delmail`, nur wenn die Seite eine Konto-Adresse liefert). Kein neues CSS (bestehende Klassen, Hell/Dunkel wie bisher).
  - **Wartezeit klar gemeldet:** Der Server bleibt bei 60 s Mindestabstand und antwortet gleich. Der Browser merkt sich in der Tab-Sitzung (`tsu_mail_at`), wann er selbst eine Mail ausgelöst hat, und zeigt «Bitte warte noch n Sekunden». Das verrät nichts über fremde Adressen.
  - **Mail:** neue Mailart `account_delete` (Symbol «alert», Knopf «Löschung bestätigen»), Texte DE/CH in `FormApi::deleteMailText()`, FR/IT/EN in `MailTexts::DELETE`. Betreff «… · terminsuche.ch»: Die Überschrift der HTML-Mail entfernt den Marken-Zusatz jetzt auch nach «·».
  - **Texte:** 18 neue Schlüssel in `media/i18n/survey.{de,ch,fr,it,en}.json` und für DE/CH zusätzlich in `survey.js`, dazu `lLostDel` in `mfa.js`.
  - BACKWARD COMPATIBILITY: nur neue Aktionen, Felder (`del`, `dlDay`) und Elemente. Bestehende Konten, Antworten und Links unverändert. Kein SQL-Update, Plugin unverändert (2.15.19). Meldet ein älterer Server `unknown_action`, erscheint die übliche Fehlermeldung.
  - BROWSER-KOMPATIBILITAET: nur `dialog`, `sessionStorage` und bestehende Klassen. Firefox und Safari in der Entwicklungsumgebung nicht ausführbar, Prüfung auf dem Testserver nötig.
  - Geprüft lokal (PHP 8.3 mit SQLite, Chromium): PHP-Harness 64 Prüfungen, Browser-Test 41 + 15 Prüfungen, alle ohne Fehler. Nicht geprüft: Firefox/Safari, MySQL, echter Mailversand, Komfort-Konten, `acc_key_mail`-Verfall einzeln.

## 2.139.3

- **Sicherheit: Admin-Links per `#add=` und «Hinzufügen» nur noch geprüft und ohne stilles Überschreiben** (Befund 3 der Sicherheitsanalyse vom 29.11.2026). Bisher konnte ein Teilnehmer mit einem präparierten Link (`/konto#add=…` mit echtem Teilnehmerschlüssel und gefälschtem Admin-Token) den gespeicherten Admin-Link einer Terminsuche im Konto des Opfers ersetzen – automatisch, sobald es angemeldet war oder sich anmeldete.
  - **Neue API-Aktion `check`** (Terminsuche, additiv, ohne Nebenwirkung): prüft nur, ob der Admin-Token zur Umfrage passt (200/403/404); POST, Origin-Prüfung und Rate-Limit wie die übrigen Admin-Aktionen. Das Konto übernimmt den Admin-Link einer Terminsuche nur noch, wenn er echt ist – wie bei Umfragen (Prüfung über `results`).
  - **Kein stilles Überschreiben:** Ist für dieselbe Umfrage schon ein Eintrag gespeichert, ändert ein gleicher Link nichts; ein anderer Link ersetzt ihn erst nach Rückfrage im Design (Standard: behalten, Meldung «Der gespeicherte Admin-Link bleibt unverändert»). Gilt für «Hinzufügen», `#add=` und das Hinzufügen nach der Anmeldung.
  - Neue Texte in DE, CH, FR, IT, EN (`addReplaceQ`, `addReplaceOk`, `addKept`).
  - BACKWARD COMPATIBILITY: bestehende API-Aktionen, Felder und Antworten unverändert; Einträge beim Erstellen einer Umfrage unverändert; der normale Ablauf «Terminsuche erstellen → anmelden → automatisch im Konto» bleibt ohne zusätzlichen Klick. Meldet ein älterer Server `unknown_action`, gilt das bisherige Verhalten. Kein SQL, Plugin unverändert (2.15.19).
  - Geprüft lokal (PHP 8.3, SQLite): `check` mit richtigem Token 200, falschem/leerem Token 403, unbekannter ID 404, GET 405, fremdem Origin 403, keine Änderung an der Umfrage, Rate-Limit greift; `node --check`, `php -l`. Browser-Ablauf auf dem Testserver zu prüfen.

## 2.139.2

- **Sicherheit: Datenbudget gilt für alle Änderungen an Terminumfragen** (Befund 2 der Sicherheitsanalyse vom 29.11.2026). Bisher belasteten Änderungen mit Admin-Token (`update_vote`, `update_poll`) das Tagesbudget je Client (50 MB) nicht. Wer eigene Umfragen erstellt, konnte darum Stimmen ohne Budget auf 64 KB aufblähen und mit einer einzigen IP die globale Speichergrenze (`max_storage_mb`, Standard 3 GB) füllen, worauf neue Terminumfragen für alle mit «storage_full» scheiterten. Neu wird bei diesen Änderungen das **Wachstum** gegenüber dem bisherigen Block angerechnet (wie schon bei `FormApi::update`); gleich grosse oder kleinere Änderungen kosten nichts.
- **Platz-Kennungen** («Option nur 1x wählbar», «Maximale Eintragungen pro Termin») zählen mit 110 Byte je Kennung zum Budget (`vote`, `update_vote`), und die Tabelle `poll_slots` zählt zur globalen Speichergrenze.
- BACKWARD COMPATIBILITY: API, Feldnamen, Antworten und Grenzwerte unverändert; die eigene Änderung einer Stimme (Änderungs-Code, 75 s) wird wie bisher mit der vollen Länge angerechnet. Bestehende Umfragen und Stimmen werden nicht verändert. Normale Nutzung liegt weit unter 50 MB je Client und Tag (eine maximal grosse Änderung kostet 64 KB). Kein SQL, keine neuen Optionen, Plugin unverändert (2.15.19).
- Nicht geändert (bewusst): Dateianhänge (Premium, Lizenzschlüssel nötig) zählen weiterhin weder zum Budget noch zur globalen Grenze, damit zahlende Kundschaft mit vielen Anhängen nicht gebremst wird.
- Geprüft lokal (PHP 8.3, SQLite-Harness): Anrechnung bei Erstellen, Stimme, Admin-Änderung (Wachstum/kein Wachstum), eigener Änderung, Umfrage-Änderung, Platz-Kennungen; falscher Token 403, unbekannte Stimme 404 unverändert; Angriffsszenario (1 IP, 1000 Stimmen auf 64 KB) stoppt nach 762 Änderungen (≈ 50 MB) mit 429, vorher unbegrenzt. Abfrage auf MySQL (information_schema mit drei Tabellen) nicht lokal ausführbar: Prüfung auf dem Testserver.
- **Druck und PDF im Design-System 2.132** (Auftrag des Inhabers 30.11.2026):
  - **Druckansichten** (Terminsuche und Umfragen: Druckblatt `#printSheet`, Druckvorschau/Ausdruck `.ps2`, Fragenkarten `.ps3`): Schrift Atkinson Hyperlegible 400/700, Tinte #1A1730, gedämpft #5A5672, Linien #E3E0EE/#CFCAE0, Tönung #EEEBFD, Grund #F7F6FB, Akzent #5B43E8, Radien 6/10 px, Seitenzahl ohne Pille, Fusszeile mit Linie, Vorschaublatt mit Linie statt Schatten, Säulen im Akzent bzw. Grün wie in der Übersicht, Kennzahl im Ring 700 statt 800. Neuer Abschnitt 21 in `ui.css`; `survey.js` nur Gewicht/Farbe der Ring-Zahl. Das Blatt bleibt in jedem Farbmodus hell; Premium-Branding (Farbe, Logo) hat weiterhin Vorrang.
  - **Beleg-PDFs** (Rechnung, Quittung, Lizenzbeleg): Kopfzeile weiss mit Linie, Logo mit runden Ecken und Wortmarke «termin**suche**.ch» wie in den Mails 2.139.0; Farben des Design-Systems; Tabellenkopf getönt mit Radius; Schrift **Atkinson Hyperlegible, eingebettet** (TrueType, `admin/fonts/`, OFL 1.1; neue Methoden `PdfWriter::fontsOk()`, `roundRect()`, `qrMode()`, Eigenschaft `ink`; `PdfLogo::dataWhite()`). Texte, Positionen, Beträge und QR-Daten unverändert.
  - **QR-Zahlteil bleibt Helvetica und schwarz** (Vorgabe der Swiss Implementation Guidelines QR-bill: Arial, Frutiger, Helvetica oder Liberation Sans).
  - BACKWARD COMPATIBILITY: Fehlen die Schriftdateien, oder enthält ein Text Zeichen, die Atkinson nicht kennt (Š, š, Ž, ž, Ÿ, ‰, †, ‡, ƒ), wird dieser Text wie bisher in Helvetica gesetzt. `PdfWriter::text()`, `width()` und `wrap()` behalten ihre Parameter (neu je ein optionaler letzter Parameter); `PdfLogo::data()`/`BG` bleiben. PDFs werden durch die eingebettete Schrift etwa 45 KB grösser. Kein SQL, Plugin unverändert.
  - BROWSER-KOMPATIBILITAET: keine neuen CSS-Eigenschaften; `print-color-adjust` wie bisher. Firefox/Safari in der Entwicklungsumgebung nicht ausführbar.
  - Geprüft lokal: Rechnung (DE/FR), Quittung, Lizenzbeleg erzeugt, mit `qpdf --check` gültig, `pdffonts` zeigt Atkinson Regular/Bold eingebettet und Helvetica für den Zahlteil, Darstellung per Poppler; Rückfall ohne Schriftdateien (nur Helvetica, gültig); Druckvorschau, Druckblatt und Fragenkarten in Chromium (Bildschirm und Druckmedium) vorher/nachher verglichen.

## 2.139.1

- **Mails: Codeblock vollständig eingerahmt.** Der Wiederherstellungscode (8 Gruppen zu 4 Zeichen, z. B. `ESUB-ID3L-7FZA-T6JT-R3Y6-LA6L-E5YZ-N2XO`) wurde nur bis zur fünften Gruppe erkannt und eingerahmt, der Rest stand ausserhalb des Kastens (gleiches Verhalten bereits in der Mail vor 2.139.0). Die Erkennung (`MailHtml::CODE_RE`) nimmt jetzt jeden Code aus 4–5-stelligen Gruppen mit Bindestrich ab vier Gruppen, vollständig und ohne Teilmatch: Lizenzschlüssel (4×5), Verwaltungscode, Wiederherstellungscode (8×4) und längere Varianten.
- BACKWARD COMPATIBILITY: nur die Darstellung in der HTML-Fassung; Klartext, Mailtexte, Codes, API unverändert. Kein SQL, Plugin unverändert (2.15.19).
- Geprüft lokal (Chromium, hell/dunkel, 390 px): Code im Kasten komplett, bricht auf Mobil am Bindestrich um; 119 Mails (Art × Sprache) ohne Inhaltsverlust. Echte Mailprogramme nicht ausführbar.

## 2.139.0

- **Alle Systemmails im Design-System 2.132** (Auftrag des Inhabers 29.11.2026): Die HTML-Vorlage `MailHtml::render()` ist neu aufgebaut, damit sind **sämtliche automatischen Mails** der Komponente in allen fünf Sprachen (DE, CH, FR, IT, EN) umgestellt – Konto (Bestätigung/Schlüssel, Passwort zurücksetzen, neue E-Mail-Adresse bestätigen), Organisation (Einladung, Info «Beitrittsanfrage»), Premium (Rechnung, Erweiterung, Verlängerung, Zahlung erhalten, Quittung mit Lizenzschlüssel, neuer Schlüssel, Lizenz ausgestellt, Verwaltungscode, Vereinsbestellung wartet/abgelehnt/verfallen, automatische Verlängerung angekündigt, Belastung fehlgeschlagen/letzte Erinnerung), Widerruf (angenommen/manuell/Prüfung/abgelehnt) sowie die Meldungen an den Betreiber (Widerruf mit Wichtigkeit hoch, Bestell- und Betriebshinweise, Speicher-Wächter).
- **Farben:** Akzent #5B43E8 (Knopf, «suche» in der Wortmarke), Tinte #1A1730, Text gedämpft #5A5672, Grund #F7F6FB, Linien #E3E0EE/#CFCAE0, Hinweise getönt (#F1EFFA, #FBF3E0, #E7F4F0), Töne Grün #128A6E und Koralle #E5603D für Symbole. Keine Verläufe, keine Schatten, Radien 6/10/14 px. Die frühere violette Vollflächen-Kopfzeile entfällt: weisse Kopfzeile mit Logo (`icon-192.png`, Symbol Kalender mit Haken) und Wortmarke «termin**suche**.ch» wie im Footer-Banner.
- **Schriften:** Atkinson Hyperlegible 400/700 (Fliesstext 16 px, Überschrift 24 px) und IBM Plex Mono für Codes, jeweils als `@font-face` von terminsuche.ch (selbst gehostet, kein CDN) mit Rückfall `Segoe UI`, `Helvetica Neue`, Arial bzw. Consolas/Menlo. Programme ohne Webschriften (Gmail, Outlook) zeigen die Rückfallschrift.
- **Symbole:** Neue Symbolkacheln (PNG 96×96, Anzeige 48×48) unter `media/images/mail/ic-<Symbol>-<Ton>[-d].png` (16 Kombinationen, je hell und dunkel): Umriss 24×24, Strich 1.65, Kachel wie `.feature-icon`. Je Mailart ein festes Symbol (Brief, Schlüssel, Organisation, Team, Beleg, Erneuern, Haken, Uhr, Kreuz, Warnung, Geldbeutel, Datenbank, Info) und eine Kennzeichnung («Konto», «Organisation», «Premium», «Widerruf», …) in allen Sprachen.
- **Aufbau und Bedienung:** Handlungsknopf (mind. 44 px hoch) für Bestätigen/Zurücksetzen/Einladung/«Jetzt bezahlen», darunter die Adresse als Rückfall zum Kopieren; Lizenzschlüssel, Verwaltungscode und Wiederherstellungscode als eigener, markierbarer Block; Belege und Betreiberangaben als Tabelle; «BEWAHRE DIESE E-MAIL AUF» als getönter Hinweis; Statuszeilen (Kritisch/Warnung/In Ordnung, nie nur Farbe) beim Speicher-Wächter; Zahlungshinweis steht in der HTML-Fassung vor dem Gruss; Vorschautext (Preheader) ohne Schlüssel/Adressen; Betreff als Überschrift ohne Zusatz « – terminsuche.ch Premium».
- **Dunkelmodus:** `prefers-color-scheme: dark` (Apple Mail, iOS-Mail, Outlook-Apps): Grund #151027, Fläche #1C1733, Linien #2F2850/#3D3563, Text weiss/#CFC9E8, Links #C9BFFF, helle Symbole; Knöpfe in Akzentfarbe unverändert. Andere Programme zeigen die helle Fassung oder färben selbst um.
- BACKWARD COMPATIBILITY: Der **Klartext der Mails ist unverändert** (multipart/alternative); alle Mailtexte, Betreffzeilen, Platzhalter, Links, Codes, Versandwege (Joomla-Mailer, SMTP aus `config.php`, `.eml`-Ablage) und Optionen bleiben wie bisher. `MailHtml::send()`, `sendPriority()` und `render()` behalten ihre Parameter; die Mailart ist ein zusätzlicher, optionaler letzter Parameter (ohne Angabe: neues Design ohne Symbol und Kennzeichnung). Kein SQL-Update, keine neuen Optionen, Plugin unverändert (2.15.19).
- BROWSER-KOMPATIBILITAET / Mailprogramme: nur Tabellen-Layout, Inline-Styles und ein `<style>`-Block für Schriften, Dunkelmodus und schmale Bildschirme; keine Skripte, kein `transform`, kein `backdrop-filter`. Outlook (Desktop) zeigt eckige Flächen statt Radien (gewollt). Bilder und Schriften laden von terminsuche.ch erst nach Installation dieses Pakets **auf dem Liveserver**; bis dahin erscheinen Alternativtexte bzw. Rückfallschriften (Testserver-Mails verweisen wie bisher auf die Live-Adresse). Lokal in Chromium geprüft (hell, dunkel, 390 px, alle 119 Kombinationen aus Mailart und Sprache auf Vollständigkeit der Inhalte und Links); Gmail, Outlook, Apple Mail, Thunderbird und Safari/Firefox nicht in der Entwicklungsumgebung ausführbar: Prüfung mit echten Testmails nötig.
- Dateien: `admin/src/Core/MailHtml.php` (neu aufgebaut), `FormApi.php`, `LicenseService.php`, `Monitor.php`, `Withdrawal.php` (nur Mailart an den Aufrufen), `media/images/mail/*.png` (neu), `site/src/View/AppView.php`, `media/joomla.asset.json`, Manifeste.

## 2.138.0

- **Favicon, App-Symbole und Link-Vorschau im Design-System 2.132** (Auftrag des Inhabers 29.11.2026): Fläche #5B43E8 flach (bisher Verlauf #8576FF→#5A45F0 und älteres Violett), Symbol Kalender mit Haken als Vektor. Neue Dateien unter `media/images/` mit **unveränderten Namen**: `favicon.svg`, `favicon.ico` (jetzt 16/32/48 mit kräftigeren Strichen in den kleinen Grössen), `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` (vollflächig, ohne Transparenz) und `og-de/ch/fr/it/en.png` (1200×630, Atkinson Hyperlegible, weisse Fläche, violette Symbolfläche, Kennzeichnung «Zero-Knowledge», Texte je Sprache unverändert).
- **Plugin 2.15.19:** Die Adressen von Favicon, Apple-Symbol, `icon-192`, `og:image` und `twitter:image` erhalten den Cache-Parameter `?v=2138`, damit Browser und soziale Netze die neuen Bilder laden. Sonst keine Änderung an `brandHead()`.
- BACKWARD COMPATIBILITY: Dateinamen, Pfade und Bildgrössen unverändert; kein SQL-Update, keine neuen Optionen. Ohne Plugin-Update bleiben die alten Adressen gültig und zeigen die neuen Bilder (nur mit länger zwischengespeichertem Cache). Das fest eingebettete PDF-Logo (`PdfLogo.php`) und das Logo in Mails (`icon-192.png`, abgerundet per Mail-CSS) bleiben unverändert bzw. folgen dem neuen Symbol.
- BROWSER-KOMPATIBILITAET: reine Bilddateien. `favicon.svg` ohne Verlauf, Filter oder Skript; `favicon.ico` als Rückfall für Safari und ältere Browser. Firefox/Safari (auch iOS) in der Entwicklungsumgebung nicht ausführbar: Prüfung auf dem Testserver nötig.
- Dateien: `media/images/favicon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `og-*.png`; `plg_system_terminsuche/src/Extension/Terminsuche.php`; Versionen in `pkg_terminsuche.xml`, `terminsuche.xml` (Komponente, Plugin), `joomla.asset.json`, `AppView.php`.

## 2.137.0

- **Konto-Pflicht bei der Premium-Bestellung** (Entscheid des Inhabers 29.11.2026; Begründung: weniger Supportanfragen, weil Kundschaft ihr Passwort selbst zurücksetzen kann): Neue Abos (`order`, Pro/Team/Organisation, auch Vereine) verlangen ein **Komfort-Konto** (Konto mit E-Mail, Reset-Link per E-Mail, Schieberegler «Super-sicher»). Auf `/preise` entfällt «Ohne Konto bestellen»; Kontoart «ohne E-Mail» und der Schieberegler sind in diesem Ablauf ausgeblendet (immer Komfort). Die Konto-Adresse ist die Rechnungsadresse (bei bestehendem Konto schreibgeschützt).
- **Serverseitig erzwungen:** `order` prüft den Kontonachweis `acc` (Benutzer, Anmelde-Nachweis wie `acc_login`, optional `mfaTok`): Konto vorhanden, Passwort-Nachweis gültig (gleiche Sperre/Verzögerung/2FA), Typ «comfort» mit Escrow, Adresse = Rechnungsadresse. Fehlercodes `account_required`, `account_not_comfort`, `account_email_mismatch`, `comfort_unavailable` (503, wenn Mailversand/Komfort-Konten serverseitig nicht verfügbar sind), sonst `forbidden`/`locked`/`mfa_required`. Neue Methode `FormApi::requireComfortAccount()`; abgelehnte Bestellungen erzeugen weder Bestellung noch Lizenz.
- **Notausschalter:** Option «Konto bei Bestellung: Pflicht» (`acc_required`, Standard Ja). Nein = Verhalten wie 2.136.1. Fehlt die Option, gilt die Pflicht.
- **Bestandskunden:** nur Hinweis in «Mein Abo» (Konto anlegen oder anmelden, Link zur Konto-Seite), sichtbar nur ohne angemeldetes Konto in diesem Tab. Keine Pflicht für Erweiterung, Verlängerung, Widerruf und bestehende Lizenzen.
- **Texte:** neue Bestelltexte in DE/CH/FR/IT/EN (`PremiumOrderTexts.php`); FAQ-Antwort «Eine Registrierung ist nicht nötig» in allen 5 Sprachen ersetzt (Ini DE/EN, `PremiumTexts.php`).
- **Fund/Korrektur:** `HtmlView` setzte `urls['account']` nie; `data-account` auf `/preise` war leer, die Weiterleitung für Konten mit 2FA hatte kein Ziel. Eintrag ergänzt.
- ACHTUNG Datenschutz: Für Abos ist der Komfort-Escrow nicht mehr freiwillig (der Betreiber könnte mit Datenbank und Serverkonfiguration den Konto-Tresor entschlüsseln). Datenschutzerklärung, AGB, FAQ und SEO-Texte (nicht im Paket) müssen angepasst werden – siehe Projektdokument NACHTRAG_2_137_0.
- BACKWARD COMPATIBILITY: kein SQL-Update, keine neuen Datenfelder; bestehende Konten, Lizenzen, Bestellungen, Links unverändert. Eine bereits geöffnete Bestellseite mit altem Skript sendet keinen Kontonachweis und erhält `account_required` – Seite neu laden genügt. Konten vom Typ «mail» oder ohne E-Mail können erst bestellen, wenn sie unter «Konto» auf «Super-sicher» umgestellt sind (oder ein neues Konto angelegt wird).
- BROWSER-KOMPATIBILITAET: echte Felder (`readonly` statt Overlay), keine `transform`-Effekte, keine Inline-Skripte. Dunkelmodus: neue Flächen nutzen nur Farb-Variablen (keine eigene DARK-Regel). Firefox/Safari nicht in der Entwicklungsumgebung geprüft.
- Dateien: `admin/src/Core/FormApi.php`, `LicenseApi.php`, `LicenseConfig.php`, `site/src/Controller/ApiController.php`, `admin/config.xml`, Sprachdateien DE/EN (Admin und Site), `site/src/Service/PremiumOrderTexts.php`, `PremiumTexts.php`, `site/src/View/Premium/HtmlView.php`, `site/tmpl/premium/default.php`, `media/js/premium.js`, `media/css/premium.css`, `joomla.asset.json`, `AppView.php`, Manifeste. Plugin unverändert (2.15.18).

## 2.136.1

- **Löschroutine für das Widerrufs-Register** (Entscheid des Inhabers 29.11.2026; Aufbewahrung 10 Jahre gemäss Datenschutzerklärung 3.10): Abgeschlossene Einträge (Status «zurückerstattet», «abgelehnt») werden nach Ablauf der Frist **automatisch gelöscht** – im Abrechnungslauf (Cron, Backend «Rechnungslauf» und nebenbei bei API-Aufrufen), höchstens einmal je 20 Stunden und höchstens 200 Einträge je Lauf. Massgebend ist das Datum des Entscheids (sonst des Eingangs). **Offene Fälle (Prüfung, läuft, manuell zu erstatten) werden nie automatisch gelöscht.** Je gelöschtem Eintrag entsteht ein Journal-Eintrag «wd_purged» (nur Bestellnummer und Frist, keine E-Mail-Adresse, keine Hashes).
- **Manuelle Löschung im Backend** (Bestellungen › «Widerrufe»): Feld «Aufbewahrung» mit Frist, Anzahl abgelaufener Einträge und Knopf «Abgelaufene jetzt löschen» (mit Häkchen); je abgeschlossenem Eintrag «Eintrag löschen» (z. B. auf Wunsch der betroffenen Person; mit Erklärung der Folgen und Häkchen). Offene Fälle lassen sich nicht löschen. Journal-Eintrag «wd_deleted» mit Bearbeiter. **Folge:** Ein früherer Widerruf dieser E-Mail-Adresse bzw. dieses Zahlungsmittels wird danach nicht mehr erkannt; die Lizenz bleibt beendet, Bestellung, Rechnung und Journal bleiben erhalten.
- Neue Option «Widerruf: Aufbewahrung des Registers (Jahre)» (Standard 10, 1–30; ungültige Werte gelten als 10). Bei einer Änderung muss der Text der Datenschutzerklärung (3.10 und Aufbewahrungsdauer) angepasst werden.
- Hinweis zur Umsetzung: Die Abgelaufen-Bedingung kommt ohne `CASE` aus (gleicher Vergleich auf MySQL und SQLite).
- BACKWARD COMPATIBILITY: **kein SQL-Update**, keine neuen Felder; fehlt die Tabelle, passiert nichts (Fehler werden still protokolliert). Bestellungen, Rechnungen, Lizenzen, Journal und Export unverändert.
- BROWSER-KOMPATIBILITAET: nur Backend (Joomla-Oberfläche), keine Auswirkung auf Konto- und Preisseiten.
- Dateien: `admin/src/Core/Withdrawal.php`, `LicenseService.php` (Aufruf im Abrechnungslauf), `LicenseConfig.php`, `admin/src/Controller/OrdersController.php`, `admin/src/View/Orders/HtmlView.php`, `admin/tmpl/orders/withdrawals.php`, `admin/config.xml`, Sprachdateien DE/EN, Manifeste, `joomla.asset.json`, `AppView.php` (Versionsnummer). Plugin unverändert (2.15.18).

## 2.136.0

- **14-tägiges Widerrufsrecht** (Entscheide des Inhabers 29.11.2026; vertragliches Recht gemäss AGB Ziff. 6.3): Neuer Knopf «14-tägiges Widerrufsrecht nutzen» in **Mein Konto** (vor «Konto löschen») und auf **/preise unter «Mein Abo»** (für Käufe ohne Konto, mit Verwaltungscode). Der Bereich erscheint nur, wenn der Server «berechtigt» meldet: nur der **Erstkauf** (Bestellung Typ «new», bezahlt), **14 Tage nach Zahlungseingang**, alle Pläne, **keine Vereinsbestellungen**, keine manuell ausgestellten oder gesperrten Lizenzen, je Bestellung nur ein Widerruf.
- **Bestätigungsdialog** (neues `withdraw.js`, Texte DE/CH/FR/IT/EN): zählt die Folgen auf (Lizenz endet sofort, Rückerstattung, nur einmal je E-Mail-Adresse bzw. Zahlungsmittel, Prüfung 2–3 Werktage, Missbrauchsvorbehalt der Betreiberin) und verlangt zwei Häkchen («Ich bin Privatkunde», «Folgen gelesen»); der Server erzwingt beide (`consumer`, `accept`).
- **Abgleich und Rückerstattung (Server, `Withdrawal.php`):** Neue Tabelle `#__terminsuche_withdrawals` (**SQL-Update 2.136.0**, additiv). Sie enthält nur gesalzene Hashes (HMAC) der normalisierten E-Mail-Adresse (klein, ohne «+Zusatz», bei Gmail ohne Punkte) und eines von Payrexx gemeldeten maskierten Kartenmerkmals (leer bei TWINT/ohne Merkmal → dann nur E-Mail) – nie Klartext-Adressen oder Kartendaten. Kein früherer Widerruf → **automatische Rückerstattung per Payrexx-API** (`PayrexxPayment::refund()`, Prüfung von Bestellnummer, Betrag, Währung, Status vorher/nachher) und sofortiges Ende der Lizenz (auch der Kulanzfrist; keine Verlängerung, Zahlungsmittel-Verknüpfung und offene Rechnungen entfernt). Früherer Widerruf erkannt → Status «Prüfung»: Lizenz läuft bis zum Entscheid weiter, Kundschaft erhält den Hinweis «2–3 Werktage». Fehler oder unklarer Ausgang der API → Status «manuell» (nie ein zweiter automatischer Versuch). Eine vom Betreiber gesperrte Lizenz kann nicht selbst widerrufen werden.
- **Mail mit Wichtigkeit hoch** (`Importance: High`, `X-Priority: 1`, neu `PriorityMailer` für Joomla-Mailer und SMTP-Konfiguration) an kontakt@terminsuche.ch bei jedem Widerruf: Bestellnummer, Betrag, Payrexx-Transaktion und Zahlungsmittel-Token, Zahlungsdatum, Frist, Kunde, Adresse, Abgleichsergebnis und Ergebnis der Rückerstattung (nie der Lizenzschlüssel). Kundenmails (bestätigt/Prüfung/manuell/abgelehnt) in der Sprache der Lizenz.
- **Backend:** Bestellungen › Filter **«Widerrufe»** (offene zuerst, Zähler am Knopf, Startansicht bei offenen Fällen): Freigeben und zurückerstatten, Ablehnen (Begründung geht per Mail an die Kundschaft; Lizenz läuft weiter), «Als erstattet markieren» nach manueller Rückerstattung. Neue Optionen: «Widerruf: automatisch zurückerstatten» (Standard Ja) und «Widerruf: Meldung an» (Standard kontakt@terminsuche.ch).
- **Buchhaltung:** Der CSV-Export enthält je erstattetem Widerruf eine **Gegenbuchung** direkt unter der Zahlung: Nummer «<Rechnungsnummer>-W», Typ «withdrawal», **negativer Betrag**, Spalte «Beleg/Referenz» = «Widerruf zu Zahlung <Rechnungsnummer> (Zahlungsbeleg <Payrexx-Transaktion>) · Erstattung <…>». Die ursprüngliche Zeile bleibt unverändert («paid»). Negative Beträge werden beim Formelschutz nicht mehr mit «\'» markiert.
- BACKWARD COMPATIBILITY: nur additiv (neue Tabelle, neue API-Aktionen `withdraw_info`/`withdraw`, neues Feld `wdUntil` in «check»). Fehlt das Datenbank-Update, bleibt der Knopf unsichtbar und alles andere unverändert; ältere Seitenskripte ignorieren das neue Feld. Bestehende Lizenzen, Bestellungen, Rechnungen und Links unverändert.
- BROWSER-KOMPATIBILITAET: echtes `<dialog>.showModal()` mit Tastatur-Bedienung (Fokus startet auf «Abbrechen», Esc/Hintergrund schliessen, Fokus kehrt zurück), echte Checkboxen/Schaltflächen, keine Overlays, keine `transform`-Effekte. Dunkelmodus: Einträge in `ui.css` (roter Knopf bleibt rot).
- Hinweis: Rückerstattung und Kartenmerkmale sind **nicht gegen das echte Payrexx-Konto geprüft** (Aufruf `Transaction/{id}/refund/`; Aufbau von `payment.cardNumber` unbestätigt). Dateien: `admin/src/Core/Withdrawal.php` (neu), `PriorityMailer.php` (neu), `PayrexxPayment.php`, `LicenseApi.php`, `LicenseService.php`, `LicenseConfig.php`, `MailHtml.php`, `ConfigMailer.php`, `site/src/Service/JoomlaMailer.php`, `admin/src/Controller/OrdersController.php`, `admin/src/View/Orders/HtmlView.php`, `admin/tmpl/orders/default.php` + `withdrawals.php` (neu), `admin/config.xml`, Sprachdateien DE/EN, `sql/install.mysql.utf8.sql` + `updates/mysql/2.136.0.sql`, `site/tmpl/survey/default.php`, `site/tmpl/premium/default.php`, `site/src/View/AppView.php`, `site/src/View/Premium/HtmlView.php`, `media/js/withdraw.js` (neu), `survey.js`, `premium.js`, `media/css/ui.css`, `premium.css`, `joomla.asset.json`, Manifeste. Plugin unverändert (2.15.18).

## 2.135.6

- **AGB-Häkchen im Bestellprozess** (Entscheid des Inhabers 29.11.2026; AGB geprüft): Unter dem bestehenden Häkchen «Ich bestelle kostenpflichtig …» steht neu «Ich habe die AGB gelesen und akzeptiere sie.» (nicht vorangekreuzt, in DE/CH/FR/IT/EN). «AGB» verlinkt auf die AGB-Seite der aktiven Sprache (de/ch `/agb`, fr `/conditions-generales`, it `/condizioni-generali`, en `/terms`; Adresse aus `Lang::abs()`), Link in neuem Tab (`rel="noopener"`), damit die Eingaben erhalten bleiben. Gilt für die Bestellung auf `/preise` (inkl. Konto anlegen/anmelden, Verein) und für die Erweiterung um Konten («Mein Abo»).
- **Serverseitig erzwungen:** `order` und `seats_order` lehnen Bestellungen ohne `terms: true` mit `terms_required` ab. Nachweis: Journal-Eintrag `order_created` bzw. `seats_order` enthält `terms: 1` und `termsLang`; der Zeitpunkt ist `created_at` des Eintrags. Kein neues Datenfeld, keine Personendaten.
- BACKWARD COMPATIBILITY: kein SQL-Update; bestehende Bestellungen, Lizenzen und Rechnungen unverändert (kein Eintrag `terms` bei Altbestellungen). Eine bereits geöffnete Bestellseite mit altem Skript kann nach dem Update nicht mehr bestellen (generische Fehlermeldung) – Seite neu laden genügt.
- BROWSER-KOMPATIBILITAET: echte Checkbox mit `<label>` (Firefox, Safari, Chromium), kein Overlay, keine `transform`-Effekte; Link innerhalb des Labels schaltet das Häkchen nicht um.
- Barrierefreiheit (Prüfung mit ui-ux-pro-max, 29.11.2026): Bei fehlendem AGB-Häkchen setzt das Skript `aria-invalid="true"` und `aria-describedby` (Fehlermeldung) auf das Häkchen; beides wird beim Anhaken bzw. neuen Absenden entfernt. Gilt auch für das Häkchen bei der Erweiterung um Konten. Kein Einfluss auf das Aussehen.
- Dunkelmodus: nur Unterstreichung/Gewicht des Links, Farbe erbt vom Template – kein neues DARK-Gegenstück nötig.
- Dateien: `site/tmpl/premium/default.php`, `site/src/View/Premium/HtmlView.php`, `site/src/Service/PremiumOrderTexts.php`, `media/js/premium.js`, `media/css/premium.css`, `admin/src/Core/LicenseApi.php`, `admin/src/Core/LicenseService.php`, `site/src/View/AppView.php`, Manifeste. Plugin unverändert (2.15.18).

## 2.135.5

- **Seitentitel einheitlich ohne Zusatz «– terminsuche.ch»** (Entscheid des Inhabers 28.11.2026): Preisseite und Preisseite für Vereine in allen 5 Sprachen (`PremiumBillingTexts.php`), Fehlerseite 404 (Plugin 2.15.18), Titel der deutschen Startseite in der Sprachtabelle «Terminsuche & Umfragen» (`Lang.php`). Ausnahme bleibt die SEO-Seite «Doodle-Alternative» (Menüeintrag, nicht im Paket).
- **AGB je Sprache vorbereitet:** Seitenschlüssel `agb` in `Lang.php` (Adressen fr `/conditions-generales`, it `/condizioni-generali`, en `/terms`, de/ch `/agb`; Titel je Sprache; `noindex` wie Impressum/Datenschutz, nicht in der Sitemap; canonical je Sprache). Angezeigt wird die Page-Builder-Seite «AGB [fr|it|en]»; fehlt sie, bleibt wie bisher die deutsche Seite sichtbar (Schweizerdeutsch zeigt immer die deutsche Seite). BACKWARD COMPATIBILITY: /agb leitet auf den FR/IT/EN-Domains per 301 auf die neue Adresse; der Fusszeilen-Link wird vom Plugin automatisch auf die Sprachadresse umgeschrieben.
- Enthält 2.135.3 und 2.135.4. Kein SQL-Update.
- Dateien: `site/src/Service/PremiumBillingTexts.php`, `site/src/Service/Lang.php`, Plugin `src/Extension/Terminsuche.php`, Manifeste.

## 2.135.4

- **Konto erstellen (Konto-Seite und /preise): Schieber «Super-sicher ↔ Ultra-sicher» wieder mit der vollständigen Hero-Animation von 2.131.1** (Entscheid des Inhabers 28.11.2026, bewusste Ausnahme vom Design-System). Wiederhergestellt aus 2.131.1: Verläufe der Fläche (hell und dunkel) und des Füllbalkens, Leuchten der Ultra-Fläche, Schattenwurf von Schild und Griff, federnde Übergänge, pulsierende Ringe, Schild-Pop bzw. -Schrumpfen, Schockwelle, Funken, Titel-Einblendung und Aufblitzen. Entfernt: Sperre «Effekte entfallen» in `ui.css` (Abschnitt 13, jetzt Kommentar zur Ausnahme). Beibehalten aus dem Design-System: Radius 14 px, Schriftgrössen und -gewichte, Akzentfarbe des Griff-Symbols.
- BROWSER-KOMPATIBILITAET: unverändert wie 2.131.1 – der Griff bewegt sich über `left` (kein `transform` bei :hover/:active), der Schatten am Schild ist ein statischer `drop-shadow` (nicht animiert). `prefers-reduced-motion`: Ring, Welle, Funken, Pop und Titel-Animation bleiben aus (bestehende Regel).
- BACKWARD COMPATIBILITY: nur CSS; Markup, JS, Daten und Ablauf der Kontoerstellung unverändert.
- Dateien: `media/css/survey.css`, `media/css/premium.css`, `media/css/ui.css`, Manifeste. Plugin unverändert (2.15.17). Kein SQL-Update.

## 2.135.3

- **Fehlerseite 404: aktuelle Template-`user.css`.** Die Fehlerseite band `user.css` ohne Versionsangabe ein; Browser zeigten deshalb nach dem Design-Wechsel noch die alte, zwischengespeicherte Fassung (Live-Audit: «Anmelden» mit Radius 12 px statt 6 px). Das Systemplugin hängt jetzt – nur auf der Fehlerseite – den Änderungszeitpunkt der Datei an (`?v=<filemtime>`). Plugin 2.15.17.
- **Seitentitel CH-Startseite** «Terminsuechi & Umfrage» (war im ersten Build von 2.135.2 noch nicht enthalten; `site/src/Service/Lang.php`).
- BACKWARD COMPATIBILITY: keine Änderung an Daten, Verschlüsselung, API oder Links; nur Ausgabe der Fehlerseite und ein Seitentitel. Kein SQL-Update.
- Dateien: Plugin `src/Extension/Terminsuche.php`, `site/src/Service/Lang.php`, Manifeste.

## 2.135.2

Befunde aus dem Live-Audit 2.135.1 (claude/AUDIT_Live_2.135.1):
- **Französisch durchgehend in der Du-Form** (Regel Ansprache): Restliche «vous/votre» in Bedienoberfläche und Mails auf «tu/ton» umgestellt – Abmelde-Meldung im Seitenkopf («Tu es déconnecté(e).»), Organisation verlassen/beitreten (4 Texte), Premium-Bestellung mit Konto (11 Texte: Konto anlegen/anmelden, Kontoart, Passwort, Wiederherstellungscode, 2FA), Hinweis «Teilnehmerfeld umbenennen», Rückgängig-Leiste nach dem Abstimmen (2 Texte), Einladungsmail Organisation (1 Satz). Die Einladungstexte an Teilnehmende («Bonjour à tous …») bleiben bewusst in der Mehrzahl («vous»), weil sie an eine Gruppe gerichtet sind.
- **Kontrast:** Deaktivierter Knopf in den Preiskarten (z. B. «Aktueller Plan») #5A5672 statt #6A7088 (6.1 : 1 statt 4.3 : 1). Dunkelmodus unverändert.
- **Seitentitel CH-Startseite:** «Terminsuechi & Umfrage» statt «Umfrage Startsiite» (einheitliche Begriffe; CH ist noindex, keine SEO-Wirkung). Datei `site/src/Service/Lang.php`.
- **Dunkelmodus:** Auch der Seitenhintergrund (`html`) wird dunkel (#151027). Vorher blieb er weiss; beim Über-Scrollen (iOS/macOS) und unter kurzen Seiten blitzte ein weisser Rand auf. Druck bleibt hell.
- BACKWARD COMPATIBILITY: nur Texte und CSS; keine Änderung an Daten, Verschlüsselung, API oder Links. Backend-Overrides der Sprachtexte haben weiterhin Vorrang.
- Dateien: `media/js/common.js`, `media/js/org.js`, `media/i18n/termin.fr.json`, `site/src/Service/PremiumOrderTexts.php`, `admin/src/Core/MailTexts.php`, `site/src/Service/Lang.php`, `media/css/premium.css`, `media/css/common.css`, Manifeste. Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.135.1

- **Wartungshinweis: Änderung im Backend kommt jetzt nach höchstens etwa einer Minute an.** Beim Test auf dem Testserver (2.135.0) verschwand der Hinweis auf einer offenen Seite nach «Jetzt beenden» erst nach rund zwei Minuten: Der Minuten-Takt hat den knapp unter 60 s alten Zwischenspeicher noch einmal verwendet statt neu abzufragen. Der Takt fragt jetzt immer neu ab. Seitenaufrufe und die Rückkehr in den Tab nutzen den Zwischenspeicher weiterhin (höchstens 1 Abfrage pro Minute und Tab).
- Datei: `media/js/common.js`. Sonst nichts geändert. Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.135.0

- **Wartungshinweis (neu):** Im Backend (Terminsuche › Dashboard › Karte «Wartungshinweis») ein- und ausschaltbar mit Ablaufzeit: Schnellwahl 15/30/60/120 Min. oder eigene Dauer (1–1440 Min.), «Neu setzen» und «Jetzt beenden». Erlischt automatisch nach Ablauf (kein Cron). Nur Administratoren (`core.admin`), jede Aktion mit CSRF-Token.
- **Anzeige:** Band ganz oben auf allen Seiten (Werkzeuge, Konto, Premium und – über die bestehende Einbindung von `common.js`/`common.css` – die Website-Seiten), über der Kopfzeile im normalen Fluss: kein Modal, kein Overlay, verdeckt weder Inhalt noch Fokus. Text mit Endzeit in Ortszeit, fest in DE, CH, FR, IT, EN (folgt dem Sprachwechsel ohne Neuladen). Schliessen-Knopf (44 px, beschriftet, sichtbarer Fokus); weggeklickt bleibt der Hinweis in diesem Tab weg, bis die Wartung neu gesetzt wird. `role="status"`, kein Fokusraub; Sprunglink bleibt erster Tabstopp. Hell/Dunkel (Kontrast ≥ 5.4:1), mobil, Druck ausgeblendet, bei «Bewegung reduzieren» ohne Einblendung. Kein Springen des Inhalts, wenn die Seite schon gescrollt ist.
- **Datenschutz/Sicherheit:** neue öffentliche, nur lesende Abfrage `task=api.notice` mit Antwort `{active, until, now}` (keine Texte, keine Personendaten, keine Cookies, `no-store`, nur GET/HEAD). Der Browser fragt höchstens einmal pro Minute nach (sessionStorage, ohne Cookies und Referrer); das URL-Fragment wird nie gesendet. Kein Inline-Skript, CSP unverändert. Texte sind fest im Skript – über das Backend lässt sich kein HTML einschleusen.
- BACKWARD COMPATIBILITY: Gespeichert wird nur der Ablaufzeitpunkt in der bestehenden Tabelle `meta` (Schlüssel `maint_notice`); fehlt er, ist der Hinweis aus. Kein SQL-Update. Umfragen, Antworten, Konten, Links und Verschlüsselung unberührt.
- Dateien: `admin/src/Core/Notice.php` (neu), `admin/src/Controller/ToolsController.php`, `admin/src/View/Dashboard/HtmlView.php`, `admin/tmpl/dashboard/default.php`, `admin/language/de-DE|en-GB/com_terminsuche.ini`, `site/src/Controller/ApiController.php`, `media/js/common.js`, `media/css/common.css`. Plugin unverändert (2.15.16). Hinweis: Auf den Website-Seiten erscheint das Band nur, wenn im Systemplugin «Hintergrundanimation auf allen Seiten» eingeschaltet ist (Standard).

## 2.134.0

- **Organisation: Anmeldung ohne Passwort mit Passkey zulassen/verbieten.** Neuer Schieberegler «Anmeldung mit Passkey ohne Passwort zulassen» unter Organisation › Einstellungen › Sicherheit, direkt unter der 2FA-Pflicht. Standard und bisheriges Verhalten: erlaubt. Ausgeschaltet melden sich alle Mitglieder nur noch mit Passwort (und 2FA) an. Wie bei der 2FA-Pflicht gilt die strengste Vorgabe kontoweit, auch für den Org-Admin selbst.
- **Serverseitig durchgesetzt** (nicht nur ausgeblendet): `acc_pk_login` antwortet nach gültiger Signatur mit `pk_org_denied` (403), ohne Sitzung und ohne Tresor-Block; neue Passkeys für die Anmeldung ohne Passwort (`acc_pk_begin`, `acc_pk_add` mit Modus «prf») werden abgelehnt; eine früher ausgestellte Passkey-Sitzung zählt nicht mehr als zweiter Faktor (auch nicht für die Pflicht-2FA). Passkeys als zweiter Faktor (2FA), Passwort-Anmeldung, Umbenennen und Entfernen bleiben unverändert möglich. Vorhandene Passkeys werden nicht gelöscht: Sie ruhen und funktionieren wieder, sobald die Organisation sie erlaubt.
- **Mein Konto › Passkeys:** Bei einem Verbot erscheint ein Hinweis, «Passkey hinzufügen» entfällt; die einmalige Einladung erscheint nicht (und gilt nicht als gesehen, sie kommt später, falls wieder erlaubt). Die Anmeldeseite zeigt «Deine Organisation erlaubt die Anmeldung mit Passkey nicht. Melde dich mit Passwort an.».
- BACKWARD COMPATIBILITY: neue Spalte `orgs.pk_denied` (Update `2.134.0.sql`, Standard 0 = erlaubt); neue API-Aktion `org_pk_set` (nur Org-Admin), neue Felder `pkDenied` (org_state) und `orgDenied` (acc_pk_list, nur bei Verbot). Fehlt die Spalte (Datenbank-Aktualisierung noch nicht ausgeführt), verhält sich alles wie bis 2.133.0 («erlaubt»); der Schalter meldet dann «Datenbank-Aktualisierung fehlt». Kein bestehender Poll, keine Antwort, kein Konto und kein Link betroffen.
- Alle Texte in DE, CH, FR, IT, EN. Dateien: `OrgStore.php`, `FormApi.php`, `media/js/org.js`, `passkey.js`, `survey.js`, `sql/install.mysql.utf8.sql`, `sql/updates/mysql/2.134.0.sql`. Plugin unverändert (2.15.16). **Datenbank-Aktualisierung nach dem Einspielen ausführen** (Joomla › System › Datenbank › Korrigieren).

## 2.133.0

- **Anmeldung mit Passkey ohne Passwort (freiwillig):** Ein Passkey (Fingerabdruck, Gesichtserkennung oder Geräte-PIN) ersetzt Passwort und zweiten Faktor. Zero-Knowledge bleibt: Der Browser leitet aus der WebAuthn-Erweiterung PRF einen Schlüssel ab, der den Tresor-Schlüssel verpackt; Anmelde-Nachweis und Benutzername liegen verschlüsselt mit einem Schlüssel aus dem Tresor-Schlüssel. Der Server speichert pro Passkey nur Kennung, öffentlichen Schlüssel, Zähler, Domain, Zeitpunkte und verschlüsselte Blöcke (auch der Name ist verschlüsselt). Gerätebestätigung (userVerification «required») wird bei Erstellung und Anmeldung serverseitig geprüft; Challenge einmalig (HMAC-signiert, 3 Min.), Signaturzähler, Domainbindung, Sperre nach Fehlversuchen wie bei der 2FA.
- **Einmalige Einladung** nach dem Erstellen eines Kontos (erster Besuch im Dashboard, nach der Einführung) und einmal für bestehende Konten ohne Passkey beim nächsten Login: Dialog «Schneller anmelden mit Passkey» mit Hinweis, dass sich ein Passkey jederzeit unter «Mein Konto › Passkeys» einrichten lässt. Vermerk verschlüsselt im Konto-Tresor (neues optionales Feld «pkq», kein Cookie). Nur in Browsern mit Passkey-Unterstützung.
- **Rückfall ohne PRF:** Unterstützt Gerät oder Passwortmanager die Anmeldung ohne Passwort nicht, wird der Passkey automatisch als zweiter Faktor (2FA) gespeichert, beim ersten Faktor mit Wiederherstellungscodes.
- **Mein Konto › Passkeys:** Liste mit Kennzeichnung «Ohne Passwort», Umbenennen, Entfernen (Rückfrage im Design; der verpackte Tresor-Schlüssel wird sofort gelöscht), Passkey hinzufügen. Anmeldeseite: Knopf «Mit Passkey anmelden» über dem Formular.
- Eine Sitzung aus der Passkey-Anmeldung gilt als Zwei-Faktor-Anmeldung, auch für die Pflicht-2FA einer Organisation. Passwort ändern/zurücksetzen erneuert den verschlüsselten Anmelde-Block der Passkeys mit; ältere Programmstände oder eine E-Mail-Änderung verwerfen ihn, dann genügt eine Passwort-Anmeldung zur Erneuerung.
- BACKWARD COMPATIBILITY: neue API-Aktionen acc_pk_options, acc_pk_login, acc_pk_begin, acc_pk_add, acc_pk_list, acc_pk_rename, acc_pk_remove, acc_pk_sync; neues optionales Kontofeld «pkl», Zuordnung in der Tabelle meta («pk:…»). Konten ohne Passkeys: unveränderte Antworten. Bestehende 2FA-Passkeys unverändert.
- Alle Texte in DE, CH, FR, IT, EN; Hell- und Dunkelmodus; mobil. Dateien: `admin/src/Core/Passkey.php` (neu), `FormApi.php`, `Mfa.php`, `media/js/passkey.js` (neu), `survey.js`, `media/css/common.css`, `site/tmpl/survey/default.php`, `AppView.php`, `joomla.asset.json`.
- Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.12

- **FAQ: Rubriken-Leiste im neuen Design:** Die Rubriken-Knöpfe über den Fragen waren beim Umstieg auf Variante B (2.132.3) übersehen worden und hatten noch die runde Pillenform mit Rahmen. Sie sehen jetzt aus wie die übrigen Auswahl-Chips: getönter Grund ohne Rahmen, Radius 6 px, beim Überfahren etwas dunkler, mit Dunkelmodus. Die Zahl im Knopf bleibt rund (Zählerkreis) und steht auf heller bzw. dunkler Fläche, damit sie sich vom getönten Grund abhebt. Grösse, Tippfläche (≥ 44 px), Fokusrahmen, Suche, Direktlinks und die waagrecht scrollende Leiste auf dem Handy sind unverändert. Datei: `media/css/ui.css`.
- Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.11

- **Screenshots erneuert (alle 5 Sprachen):** Die 7 FAQ-Bilder (`faq-entwuerfe`, `faq-nur-ich-team`, `faq-einfuehrung`, `faq-nachfragen`, `faq-header-bild`, `faq-verteiler-abgleich`, `faq-druckvorschau`, je `-de/-ch/-fr/-it/-en`) sowie die Info-Seiten-Bilder `links-d`, `umfrage-m`, `admin-d`, `organisation-ablage-d` (DE ohne Suffix, sonst `-ch/-fr/-it/-en`) zeigen den aktuellen Stand mit den einheitlichen Begriffen aus 2.132.9 (Terminsuche/Umfrage), den Kennzeichnungen nach Variante B und den aktuellen Admin-Knöpfen. Aus dem echten Programm mit Beispieldaten erzeugt (lokale Testumgebung, Chromium), WebP Qualität 82. Dateinamen unverändert – die Seiten brauchen keine Anpassung.
- **Entwürfe im Dashboard:** Die Art-Kennzeichnung («Terminsuche»/«Umfrage») vor dem Entwurfstitel erschien noch als Grossbuchstaben-Abzeichen (eine allgemeinere `.pill`-Regel war stärker). Sie folgt jetzt wie die Listenkarten der Variante B (helle Akzentfläche, normale Schreibweise), inklusive Dunkelmodus. Datei: `media/css/ui.css`.
- Kompatibilität 2.131.1 → 2.132.x geprüft (claude/PRUEFUNG_Kompatibilitaet_2.131.1_zu_2.132.10.md): keine Lücke, keine Code-Änderung nötig.
- Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.10

- **Sicherheitsrückfrage vor dem Beenden einer Terminsuche** (Befund B8 aus claude/TESTPROTOKOLL_2.132.9_Testserver.md): Bei Freitext-Abstimmung und Eintragungsliste beendete «Terminsuche beenden» sofort. Jetzt kommt immer zuerst ein Dialog im Design (TSU_CONFIRM, Fokus auf «Abbrechen», Esc bricht ab): «Terminsuche beenden? Danach kann niemand mehr antworten. Das lässt sich nicht rückgängig machen.» – Bestätigen mit «Terminsuche beenden» (5 Sprachen). Bei Terminvorschlägen ist der bestehende Dialog «Datum wählen und Terminsuche beenden» die Rückfrage; sein Hinweis sagt jetzt zusätzlich, dass sich das Beenden nicht rückgängig machen lässt.
- Die Umfragen sind nicht betroffen (dort lässt sich eine geschlossene Umfrage wieder öffnen).
- Dateien: `media/js/termin.js`, `media/i18n/termin.*.json`, Manifeste. Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.9

Befunde aus dem Testprotokoll 2.132.8 (claude/TESTPROTOKOLL_2.132.8_Testserver.md) behoben:
- **Einheitliche Begriffe (beschlossene Strategie: zwei feste Begriffe):** Alles, was mit dem Terminsuche-Werkzeug erstellt wird, heisst überall «Terminsuche» (CH «Terminsuechi», Mehrzahl einheitlich «Terminsuechine»), das Umfragen-Werkzeug «Umfrage». FR/IT/EN nach Entscheid des Inhabers mit den Werkzeug-Begriffen «sondage de dates» / «sondaggio sulle date» / «date poll» – das Dashboard («Recherche de date», «Ricerca data», «Scheduling poll») und die Organisation wurden angeglichen; in FR/IT wurde das allein stehende «le sondage / il sondaggio» im Terminsuche-Werkzeug zu «le sondage de dates / il sondaggio sulle date» (keine Verwechslung mit dem Umfragen-Werkzeug). Betroffen u. a. Erfolgsseite («Deine Terminsuche ist bereit», «Zur Terminsuche →»), Admin-Knöpfe («Terminsuche bearbeiten/kopieren/beenden/löschen»), Hinweise, Dialoge, Teilen-Texte, Mailvorlage, Einführung, Org-Vorlagen und Team-Liste. «beendet» statt gemischt «beendet/geschlossen». Typ-Kennzeichnung «Terminvorschläge» statt «Terminumfrage». «Abstimmen»/«Freitext-Abstimmung» bleiben (Tätigkeit bzw. Art).
- **Seitentitel der Terminsuche je Ansicht** (vorher immer «Terminumfrage erstellen»): «Terminsuche – terminsuche» (Teilnehmende), «Terminsuche verwalten – terminsuche» (Admin), «Deine Terminsuche ist bereit – terminsuche» (nach dem Erstellen); ohne entschlüsselten Titel (Zero-Knowledge, wie die Umfragen seit 2.132.6). Erstellen/Startseite behalten den Menütitel.
- **Beendete Terminsuche:** «beendet» steht nicht mehr doppelt (Fusszeile). Der Admin sieht einen eigenen Hinweis («Teilnehmende können nicht mehr antworten. Als Admin kannst du Einträge noch bearbeiten oder löschen.»), passend zu den weiterhin vorhandenen Knöpfen.
- **Französisch:** Erstellen-Knopf einheitlich «Créer un sondage de dates».
- **Barrierefreiheit:** Die Abstimmfelder nennen die aktuelle Antwort («Deine Antwort: Ja. Zum Ändern auswählen.») statt fest «Ja/Vielleicht/Nein».
- **Link lässt sich nicht öffnen:** fester Hinweis auf der Startansicht (role=alert) statt nur kurzer Meldung – mit Erklärung. Ein falscher oder unvollständiger Schlüssel meldet jetzt «Link unvollständig …» statt «Serverfehler». Bei Netzwerkfehlern bleibt die Adresse erhalten, damit Neuladen es erneut versucht.
- BACKWARD COMPATIBILITY: keine Änderung an Daten, Verschlüsselung, API oder Links; nur Texte und Anzeige. Backend-Overrides der Sprachtexte haben weiterhin Vorrang.
- Dateien: `media/js/termin.js`, `media/js/org.js`, `media/js/survey.js` (CH-Mehrzahl), `media/i18n/termin.*.json`, `media/i18n/survey.{fr,it,en,ch}.json`, `site/language/{de-DE,en-GB}/com_terminsuche.ini`, `site/tmpl/termin/default.php`, `site/src/Service/{FeaturesTexts,PremiumTexts,PremiumOrderTexts}.php`, Manifeste. Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.8

Audit Konto-Bereich (Dashboard, angemeldet, Testserver):
- **Kennzeichen in Listen als Variante B:** Typ «Umfrage/Terminsuche» in «Letzte Umfragen und Terminsuchen», Status «Admin/Aktiv/Eingeladen» bei Mitgliedern sowie «eigene Einstellung/nicht festgelegt» in den Organisations-Einstellungen erschienen als graue/grüne Grossbuchstaben ohne Fläche (Eyebrow-Stil) neben getönten Tags wie «2FA fehlt». Jetzt einheitlich getönt, Radius 6 px, ohne Grossbuchstaben (Typ: Akzent; Status: neutral, Erfolg, Warnung, Fehler), hell und dunkel.
- **Lizenz und Belege:** «Aktiv», «Kostenlos», «Bezahlt» und Warnungen als getönte Tags statt farbiger Text.
- **«+ Ordner»** als Knopf mit 6 px statt Pille.
- **Konto-Einstellungen:** Unter «Konto löschen» steht jetzt, was der Knopf bewirkt (nur Konto und gespeicherte Admin-Links; Umfragen bleiben) – Abgrenzung zu «Konto und alle Daten löschen» (5 Sprachen, `deleteAccHint`). Abstand zwischen Erklärtext und Lösch-Knöpfen.
- **Dunkelmodus:** aktiver Reiter (Organisation/Umfragen/Mein Konto, Anmelde-Reiter) #C9BFFF statt Akzent auf Dunkel (vorher 3 : 1).
- Dateien: `media/css/ui.css` (Abschnitt 19), `media/js/survey.js`, `media/i18n/survey.*.json`, `site/tmpl/survey/default.php`, Manifeste. Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.7

Nachtest von 2.132.6 auf dem Testserver:
- **Begriffe Terminsuche DE/CH jetzt wirklich sichtbar:** Die Texte kommen für DE/CH zuerst aus den Joomla-Sprachdateien (`site/language/{de-DE,en-GB}/com_terminsuche.ini`, überschreibbar unter System → Sprachen → Overrides). Dort standen noch «Neue Abstimmung», «Abstimmung erstellen», «Umfrage erstellen» → angepasst auf «Neue Terminsuche» / «Terminsuche erstellen» (CH «Neui Terminsuechi» / «Terminsuechi erstelle»). Hinweis: Hat jemand diese Texte im Backend überschrieben, gilt weiterhin der überschriebene Text.
- **Geschlossene Terminsuche ohne festgelegten Termin:** nur noch ein Hinweis (der Kasten «Diese Umfrage ist beendet …»); der zusätzliche Banner «Diese Terminumfrage ist geschlossen.» entfällt. Mit festgelegtem Termin bleibt der Banner.
- **Nach dem Beenden** wird «Antwort ändern» (Rückgängig-Leiste) nicht mehr angeboten.
- Dateien: `site/language/*/com_terminsuche.ini`, `media/js/termin.js`, Manifeste. Plugin unverändert (2.15.16). Kein SQL-Update.

## 2.132.6

Befunde aus dem Test-Audit 2.132.5 (claude/AUDIT_2.132.5_Testserver_2026-11-27.md) behoben:
- **Matrix:** Die eigene Eingabezelle bleibt im Startzustand neutral (grau ✕), auch bei verbindlicher Antwort. Gedämpftes Rot nur noch für abgegebene «Nein»-Stimmen (hell und dunkel).
- **Zero-Knowledge – Seitentitel:** Die Umfrage-App schreibt den entschlüsselten Umfragetitel nicht mehr in den Seitentitel (Browserverlauf, synchronisierte Tabs). Titel jetzt «Umfrage – terminsuche» bzw. «Auswertung – terminsuche»; beim Wechsel innerhalb der App wird der ursprüngliche Titel wiederhergestellt.
- **Löschen mit Dialog im Design** statt Browser-`confirm()`: Terminsuche (Umfrage löschen, Eintrag löschen, Anhang entfernen) und Umfrage (Umfrage löschen, Antwort löschen, unlesbare Antworten löschen, Konto löschen, aus Liste entfernen). Neue Funktion `TSU_CONFIRM` in common.js: Fokus auf «Abbrechen», Esc und Klick daneben brechen ab, Fokus kehrt zurück, 5 Sprachen, hell/dunkel, auf schmalen Bildschirmen untereinander. Übrige Rückfragen (Vorlagen, Bearbeiten verlassen, Team/Organisation) folgen.
- **Preise:** Funktionslisten oben bündig (die Zeilen streckten sich auf die Kartenhöhe → grosse Lücken).
- **404-Seite:** kein waagrechter Überlauf mehr (Breite = Inhaltsbreite statt 1180 px).
- **Terminsuche:** «Umfrage beenden» bei geschlossener Umfrage ausgeblendet; Filter «Antwort» zeigt «Vielleicht» nur, wenn die Umfrage es erlaubt oder eine Stimme es enthält (ältere Umfragen ohne Feld unverändert); Hinweis nach Festlegen/Schliessen geschlechtsneutral («Dieser Termin ist festgelegt …», 5 Sprachen); Platzhalter «Dauer – Andere» folgt der Sprache (`timePh`).
- **Begriffe Terminsuche (5 Sprachen):** «Neue Abstimmung» → «Neue Terminsuche», «Abstimmung erstellen» und «Umfrage erstellen» → «Terminsuche erstellen» (FR/IT/EN entsprechend «sondage de dates», «sondaggio sulle date», «date poll»).
- **Umfrage-Auswertung:** doppelter Knopf «Teilnehmer-Link kopieren» ausgeblendet (Kasten oben bleibt).
- **Dunkelmodus:** Nummern im Inhaltsverzeichnis der Rechtsseiten und Kopf «Pro» in der Premium-Tabelle mit ausreichendem Kontrast; Pflicht-Stern im Feedback-Formular.
- **Theme-Wechsel** ohne kurzes Aufblitzen der Knöpfe (Übergänge für zwei Frames aus).
- `.btn[hidden]` wird zuverlässig ausgeblendet.
- **Plugin 2.15.16:** strenge CSP der Website-Seiten erlaubt auch leere Inline-Skripte von SP Page Builder (keine CSP-Fehler mehr in der Konsole der Startseiten).
- **Template-`user.css` (nicht im Paket, auf dem Testserver gespeichert):** Feedback-Formular im Design-System (Atkinson, Felder und Knopf 6 px, Labels 700); Schrittnummern der Startseite und Code-Stellen mit ausreichendem Kontrast; Fusszeilen-Linie im neuen Ton.
- Dateien: `media/js/{common,termin,survey}.js`, `media/i18n/termin.*.json`, `media/css/{common,ui}.css`, `site/tmpl/{termin,survey}/default.php`, Plugin `Terminsuche.php`, Manifeste. Kein SQL-Update.

## 2.132.5

- **Dashboard: «Bogen» der Erstellen-Knöpfe beim Wechsel der Hauptreiter** (Organisation / Umfragen / Mein Konto). Wechsel in die Team-Ablage: «+ Neue Terminsuche» und «+ Neue Umfrage» schweben im Bogen herunter und vereinen sich zu «+ Neu»; zurück: «+ Neu» steigt auf und teilt sich in die zwei Knöpfe – dieselbe Animation (TSU_TABS.fly, 400 ms), die seit 2.109.0 beim Wechsel innerhalb der Organisation läuft. Nur nach Klick oder Pfeiltaste auf einen Hauptreiter; bei «Bewegung reduzieren»/schwachen Geräten bleibt das Einblenden von oben. Stellvertreter ohne Klickziel, echte Knöpfe ohne transform (Firefox).
- **Startseite (Template-`user.css`, nicht im Paket):** Werkzeug-Kacheln unter «Jetzt kostenlos starten …» – Icon und Schrittnummer mit derselben Hover-/Scroll-Animation wie die Kacheln darüber; auf dem Testserver gespeichert.
- Dateien: `media/js/survey.js`, Manifeste. Plugin unverändert. Kein SQL-Update.

## 2.132.4

- **Hero der Systemseiten (Datenschutz, Impressum, AGB, Fehler 404): Kennzeichnungen nach Design-System mit eigenem Symbol.** Kicker-Zeile und Chips im Stil «getönt ohne Rahmen» (Radius 6 px, Fett 700); jede Aussage erhält ein passendes Linien-Symbol statt des Häkchens: Keine Cookies (durchgestrichenes Cookie), Kein Tracking (durchgestrichenes Auge), Server/Hosting in der Schweiz (Standort), Automatische Löschung (Zeitschaltuhr), Schweizer GmbH (Gebäude), Kontakt per E-Mail (Brief), Basisversion kostenlos (Geschenk), Kündigung jederzeit (Kalender mit Kreuz), Schweizer Recht (Waage); 404-Links Funktionen (Raster), Anleitung (Buch), FAQ (Fragezeichen). Zuordnung in allen 5 Sprachen über Stichwörter bzw. Link-Ziel, optional übersteuerbar mit `data-ic`, unbekannt → Häkchen im Kreis; ohne JavaScript bleibt das bisherige ✓. Hero, Animation und Reaktion unverändert.
- **Grundstock der Symbolbibliothek** `window.TSU_ICONS` / `TSU_ICON(name)` in common.js (13 Symbole, 24 × 24, Strich 2, currentColor, aria-hidden, ohne innerHTML) – wird in Phase 2 ausgebaut.
- Dateien: `media/js/common.js`, `media/css/common.css`, Manifeste. Plugin und Page-Builder-Inhalte unverändert. Kein SQL-Update.

## 2.132.3

- **Kleine Kennzeichnungen einheitlich, Variante B «getönt ohne Rahmen»** (Entscheid des Inhabers 26.11.2026, Canvas-Board 8): Konto-Sichtbarkeit («Nur ich», «Team …»), Premium-Funktion, Status offen/geschlossen, Fragetyp, Standard-Antwortart, «Neu»-Hinweise, Organisations-/2FA-Kennzeichen, Rabatt, Vorschau-Pille und Empfehlung: Radius 6 px wie Knöpfe und Felder, kein Rahmen (transparent, keine Grössenänderung), kein Schatten, keine Grossbuchstaben. Fünf Töne: neutral, Akzent, Premium (Bernstein), Erfolg (Grün), Warnung (Rot) – Bedeutung steht immer im Text. Auswahl-Chips (Sichtbarkeit, Filter, Kopfbild, Organisation, Datum) getönt, Radius 6 px, ausgewählt im Akzent. Dunkelmodus mit eigenen Tönen. Fortschrittsbalken, Zählerkreise und die Hero-Chips der Rechts-/Fehlerseiten bleiben unverändert.
- **«Nein» in der Abstimmungsmatrix gedämpft rot** (#A8434F, Zelle #FBEDEE; dunkel #FF9AAA auf #3A1520) statt Grau mit zu wenig Kontrast (≈ 2,5 : 1). Symbol ✕ bleibt, Druck/PDF unverändert.
- Dateien: `media/css/ui.css`, Manifeste. Plugin unverändert (2.15.15). Kein SQL-Update.

## 2.132.2

- **Kopf der Seiten 404, Datenschutz, Impressum und AGB wieder im bisherigen Design** (Entscheid des Inhabers 26.11.2026): dunkler Hero mit Schild-Animation, Partikeln und Reaktion auf Maus/Touch vollständig zurück (common.css `.tsh`/`.ts404` aus 2.131.1). Nach Design-System nur: Radius 14 px, Fett 700, kein äusserer Schatten. Die helle Fassung aus 2.132.1 entfällt; Überschreibungen in ui.css entfernt.
- **Kleinteile aus dem Test von 2.132.1:**
  - WhatsApp-Knopf wieder grün (die Primärregel übersteuerte die Markenfarbe; auch im Dunkelmodus).
  - Premium-Hinweis (z. B. Vorlagen): Stern-Symbol steht auf der ersten Textzeile statt allein darüber.
  - Auswahlzeilen Radius 10 px wie Optionskarten; Kästchen der Entscheidungskarten 20 px, Beschreibung normal statt fett.
  - Aufklappbereiche (Premium-Boxen, Lizenz, Vorlagen, Score, Konto «Bestehende Umfrage hinzufügen», Mailverteiler, Organisation): einheitlicher Pfeil rechts statt nativem Dreieck, dreht beim Öffnen («Bewegung reduzieren» ohne Drehanimation).
  - Datei-Auswahl (Logo, Anhang) mit Knopf im Stil des Sekundärknopfs statt Browser-Grau.
  - Terminsuche DE/CH: Platzhalter `TT.MM.JJJJ` und `hh:mm` (statt englischer Kürzel); neuer Text `timePh` in allen 5 Sprachen. Löschknopf einer Option als Gefahr-Knopf gekennzeichnet.
  - Seitentitel der Kontoansicht (`?mode=account`) «Konto» bzw. «Mon compte», «Il mio account», «My account» statt «Umfragen» (ein eigener Menüeintrag behält seinen Titel).
- **Template-`user.css` (nicht im Paket):** Raster mit genau 4 Kacheln (Feedback) zweispaltig statt 3 + 1; auf dem Testserver bereits gespeichert.
- Dateien: `media/css/{common,ui}.css`, `media/js/termin.js`, `media/i18n/termin.*.json`, `site/tmpl/termin/default.php`, `AppTexts.php`, `Lang.php`, `AppView.php`, Manifeste. Plugin unverändert (2.15.15). Kein SQL-Update.

## 2.132.1

- **Korrekturen nach der Prüfung von 2.132.0 auf dem Testserver** (Befundliste: `claude/BEFUND_2.132.0_Testserver.md`).
- **Kacheln der Startseiten wieder mit Farbcode und Animationen** (Entscheid des Inhabers 26.11.2026): Violett = Terminsuche, Koralle = Umfrage, Grün = 3. Spalte; Balken oben, Kreisbogen, Icon-Kachel, Anheben bei Maus, auf Touch beim Scrollen (`--mobile-progress`, `bar-on`, `mobile-icon-active` aus common.js wirken wieder), Einblenden beim Scrollen (`.reveal`) wieder aktiv. Gilt für die Website-Startseite (user.css) und gleichartig für die Startansichten von Terminsuche und Umfragen (ui.css). Ohne Verläufe, Radius 14 px (Icon-Kachel 10 px), Töne kontraststark: #5B43E8, #E5603D, #128A6E. «Bewegung reduzieren» schaltet alles ab. Dunkel: Icon-Kachel getönt, füllt sich beim Hovern/Scrollen mit dem Kartenton (auch Konto-Kachel und Kacheln der Unterseiten).
- **Rechtsseiten (Datenschutz, Impressum, AGB):** Der fett gesetzte Einstieg im Einleitungstext war im Hellmodus unsichtbar (weiss auf weiss) – behoben; Hero vollständig hell (Eyebrow, Titel, Text, Merkmale mit Häkchen-Symbol statt «✓»), Illustration ausgeblendet, Text nutzt die ganze Breite. 404 unverändert, Hauptknopf jetzt im Akzent.
- **Fett** überall 700 (vorher teils synthetisch 900 durch «bolder»).
- **Abstimmungsmatrix:** Datumsköpfe, «Teilnehmende» und Zahlen in der Textschrift mit tabellarischen Ziffern statt Schreibmaschinenschrift; Zeilenknöpfe in Textfarbe.
- **Tippziele:** kleine Knöpfe 40 px (Touch 44 px), Rich-Text-Knöpfe 40/44 px, Darstellung-Auswahl 44 px.
- **Server-Hinweis** unter den Kacheln als schlichte Zeile statt grüner Pille; **Eyebrow** der Preis- und Funktionsseite ohne Pille und ohne Schreibmaschinenschrift.
- **Template-`user.css` (nicht im Paket):** Kacheln mit Farbcode/Animationen; Konto-/Premium-Kasten und Abschnitte «Terminsuche/Umfragen» der Startseite einheitlich (einfarbige Knöpfe ohne Schatten, Radien 14/10/6 px, Fett 700; Link-Kontrast im Dunkeln); Unterseiten (Funktionen, Anleitung, FAQ, Feedback): Eyebrow ohne Pille, Knöpfe 6 px, sekundärer Knopf neutral, Screenshots ohne Schatten, Hinweis ohne Seitenbalken, FAQ-Kästen 10 px.
- Dateien: `media/css/{common,ui}.css`, Manifeste, `AppView.php`. Plugin unverändert (2.15.15).

## 2.132.0

- **Design-System Phase 1 «ohne KI-Look»** (Grundlage: `claude/AUDIT_UX-UI_2.131.1_KI-Merkmale.md`, Canvas «UX/UI-Vorschlag ohne KI-Look»; Entscheide des Inhabers 26.11.2026: Radien 6/10/14 px, Dunkelmodus «Fast-Schwarz mit Ebenen», Akzent #5B43E8 inkl. Logo, CSS + Page-Builder-Inhalte). Reine Darstellung: Datenmodell, API, Verschlüsselung, Links und Texte unverändert.
  - **Neue letzte Stilebene `media/css/ui.css`** (Tokens, Knöpfe, Eyebrow, Flächen, Hinweise, Funktionskarten, Schritte, Premium-Kasten, Aktionsleiste, Felder, Datenschutz-Hero/404, Rechtsseiten, FAQ-Chips, Dunkel-Ablösung). Geladen in `AppView` (nach termin.css/survey.css), Funktionen- und Preis-Ansicht sowie über das Systemplugin auf allen Website-Seiten und der Fehlerseite.
  - **Bereinigt in common/termin/survey/premium.css (skriptgesteuert, Hellregeln und DARK-Blöcke):** 46 Radien → Skala 6 (Felder, Knöpfe) / 10 (Optionen, Hinweise, Menüs) / 14 px (Karten, Panels, Dialoge), «voll rund» nur für Chips/Status; 80 Schatten → keine auf ruhenden Flächen, ein Overlay-Schatten für Menüs/Dialoge/Toasts, Fokusringe und Linien bleiben; alle Verläufe → Vollfarben (Knöpfe, Fortschritt, Balken, Hintergründe); Schriftgewichte 500/600/750/800/900 → 400/700 (nur diese Schnitte sind geladen, keine synthetische Fettung mehr), IBM Plex Mono nur 400; 71 Schriftgrössen → 13 Stufen (12–56 px); Übergänge ohne `transform`, Dauer 120/200 ms; Hover-/Active-Verschiebungen und -Skalierungen an Klickzielen entfernt; dekorative Animationen (Schweben, Pulsieren, Glühen, Funken, Zellen-Popp) entfernt; `backdrop-filter` und `drop-shadow` entfernt.
  - **Farben:** Akzent #6F5CFF → #5B43E8 (Weiss darauf 6,2 : 1), Hover #4A33D1, Text #1A1730, Text leise #5A5672, Grund #F7F6FB, Linie #E3E0EE. Branding-Standard im Farbwähler und in den Optionen-Hinweisen ebenfalls #5B43E8. Gespeicherte Kundenfarben bleiben unverändert; Hover von Primärknöpfen dunkelt die jeweilige Kundenfarbe ab.
  - **Knöpfe:** Grundknopf weiss mit Linie (keine schwarzen Knöpfe mehr), Primär einfarbig im Akzent, Gefahr rot umrandet, 44 px hoch, Radius 6 px, Fokusring 2 px.
  - **Scroll-Effekte entfernt:** Einblenden beim Scrollen und Karten-Animation auf Touch-Geräten (Klassen bleiben, wirken nicht mehr). Hintergrundpartikel bleiben (Entscheid des Inhabers).
  - **Dunkelmodus «Fast-Schwarz mit Ebenen»:** Grund #151027, Fläche #1C1733 (statt #000), Linien #2F2850/#3D3563, leiser Text #B9B3D4; Variablen in allen DARK-Blöcken nachgeführt, neuer Abschnitt «DARK von Hand (seit 2.132.0)» in common.css für die Website-Seiten (Variablen `--ts-*`).
  - Mail-Kopf (HTML-Mails, Einladungsvorschau) und PDF-Logo ohne Verlauf, Akzent #5B43E8.
- **Template-`user.css` (nicht im Paket, auf Test und Live von Hand ersetzen):** neue Fassung im gleichen Stil, Farben nur über Variablen; liegt als `user.css` im Projekt.
- Plugin 2.15.15: lädt `ui.css` auf Website-Seiten und der Fehlerseite.
- Dateien: `media/css/{common,termin,survey,premium,ui}.css`, `joomla.asset.json`, `AppView.php`, `Features/HtmlView.php`, `Premium/HtmlView.php`, `site/tmpl/{termin,survey,premium}/default.php` (Farbwähler-Standard), `media/js/{termin,survey,team,org}.js` (Farbwähler-Standard, Mailvorschau), `admin/config.xml` (Hinweise), `MailHtml.php`, `PdfLogo.php`, Plugin. Kein SQL-Update.

## 2.131.1

- **Umfrage, Admin-Ansicht: einheitliche Knöpfe mit Symbolen.** «Beschreibung bearbeiten» entfällt (die Beschreibung wird im Editor über «Umfrage bearbeiten» geändert; Datenmodell unverändert). Alle Aktionsknöpfe tragen jetzt Symbol + Beschriftung im gleichen Linienstil (Excel-Auswertung, PDF / Drucken, Aktualisieren, Teilnehmer-Link kopieren, Im Konto speichern, Als neue Umfrage kopieren, Umfrage schliessen/Wieder öffnen, Umfrage löschen, Neue Umfrage), Klickziel mindestens 44 px. Farbrollen: Violett = Hauptaktion (Excel), Schwarz = Bearbeiten, Weiss mit Rand = übrige Aktionen (neu auch «PDF / Drucken»), Rot = Löschen. Hell/Dunkel: Symbole übernehmen die Textfarbe.

## 2.131.0

- **Laufende Terminsuchen und Umfragen bearbeiten – Links bleiben gleich.** Im Admin-Link öffnet «Umfrage bearbeiten» die gewohnte Erstell-Maske mit allen Inhalten; «Änderungen speichern» verschlüsselt mit dem bisherigen Schlüssel neu und ersetzt nur den Umfrage-Block (bestehende Aktionen `update_poll` bzw. `update`). Teilnehmer- und Admin-Link, Löschfrist und alle Antworten bleiben unverändert. Entscheide des Inhabers (25.11.2026): für alle mit Admin-Link (Premium-Teile bleiben Premium; unverändertes Branding, Zusatzfragen, Auswertung oder grosses Header-Bild bleiben auch ohne Lizenz erhalten); Entfernen von Optionen/Fragen mit Antworten nach Rückfrage; sobald Antworten vorliegen, ist das Datenformat gesperrt; Nachtragen durch Teilnehmende nur als Hinweis (eigenes Release).
  - **Terminsuche:** Titel, Beschreibung, Termine/Optionen (hinzufügen, entfernen, Gross-/Kleinschreibung korrigieren), Listeneinträge und Anlass, Ort, Dauer, «Vielleicht», Zusatzfragen (IDs bleiben), Namensfeld, Logo/Farbe, neuer Dateianhang. Mit Antworten gesperrt (mit Begründung beim Feld): Art der Abstimmung, Antwortart, Listenformat, «Namen nicht sichtbar», «Maximale Eintragungen»; «Vielleicht» lässt sich nicht ausschalten, wenn jemand «Vielleicht» gewählt hat. Ohne Antworten ist alles änderbar (inkl. Art; «Namen nicht sichtbar» erzeugt dann ein neues Schlüsselpaar).
  - **Datenmodell (additiv, BACKWARD COMPATIBILITY):** Stimmen speichern Antworten nach Position. Optionen und Listeneinträge werden darum nur angehängt (append-only), nie verschoben oder physisch entfernt. Neue Felder `optOrder` (Anzeige-Reihenfolge, entfernte fehlen), `optBase` (Anzahl vor der ersten Erweiterung) und `listConfig.pOrder`/`sOrder`. Fehlen sie (alle bisherigen Umfragen), bleibt alles exakt wie bisher. Bei bearbeiteten Umfragen schreibt der Browser Stimmen und Platz-Kennungen (`slot|<Position>`) in der gespeicherten Reihenfolge; auch eine noch offene, veraltete Teilnehmerseite trägt dadurch richtig ein.
  - **«Keine Antwort»:** Ein nach einer Stimme hinzugefügter Termin zeigt bei dieser Stimme «–» (gedämpft, Tooltip, Text für Screenreader) statt «Nein», zählt nicht und erscheint in Excel leer; Legende unter der Tabelle. Beim Bearbeiten einer Zeile im Admin-Link ist «– Keine Antwort» vorausgewählt.
  - **Umfragen:** Alles wie beim Erstellen mit den bisherigen Fragen- und Options-IDs; neue Fragen sind bei bisherigen Antworten leer. Bei Fragen mit Antworten nur verträgliche Fragetypen (Einfachauswahl ↔ Dropdown, Kurzantwort ↔ E-Mail ↔ Langantwort), sonst gesperrt; Mehrfachauswahl bei Bildfragen gesperrt. Antworten auf entfernte Optionen erscheinen als «(entfernte Option)» statt «?». Eigentümer-Schlüssel (`pub`) und unbekannte Felder bleiben erhalten.
  - **UX nach ui-ux-pro-max:** «Umfrage bearbeiten» neben «Beschreibung bearbeiten» (Stift-Symbol); Hinweis oben («Du bearbeitest …», Links bleiben gleich, Nachtragen); gesperrte Felder abgeschwächt und mit Schloss-Begründung direkt beim Feld; «Abbrechen» und Zurück-Taste führen zurück (Rückfrage nur bei ungespeicherten Änderungen); Speicherknopf mit «Wird gespeichert …»; Rückfrage mit Liste der betroffenen Optionen samt Anzahl Antworten; bereichsweise Aufklappen vorhandener Inhalte; mobil (Umfragen) «Vorschau»/«Abbrechen» nebeneinander. Hell/Dunkel nur über Variablen.
  - Titel im Dashboard (Konto-Tresor) wird nachgeführt, wenn angemeldet. Die Titel in Team-Ablagen der Organisation werden **nicht** nachgeführt.
- **Sicherheit:** `FormApi::update` zählt den Zuwachs gegenüber dem bisherigen Block im Tagesbudget `f_bytes_day` (Token zuerst geprüft); Verkleinern oder gleich grosse Änderungen zählen nicht.
- Texte in DE/CH/FR/IT/EN (`termin.*.json`, `survey.fr|it|en.json`, DE/CH eingebaut), Schlüssel in `AppTexts::KEYS`. Neues Symbol `.tsi-pen`.
- Dateien: `termin.js`, `survey.js`, `termin.css`, `survey.css`, `common.css`, `site/tmpl/termin/default.php`, `site/tmpl/survey/default.php`, `i18n/termin.*.json`, `i18n/survey.{fr,it,en}.json`, `AppTexts.php`, `FormApi.php`, Manifeste, `AppView.php`. Kein SQL-Update, keine neue API-Aktion, Plugin unverändert.

## 2.130.0

- **Freitext-Abstimmung: «Ja / Nein» ist Standard, «Vielleicht» optional direkt darunter.** Die Karte hiess bisher «Ja / Nein / Vielleicht», obwohl «Vielleicht» ein eigenes Kästchen weiter unten war (getrennt durch «Maximale Eintragungen»). Neu:
  - Antwortart «Ja / Nein» mit Kennzeichnung «Standard» (vorausgewählt wie bisher); «Freitext» muss bewusst gewählt werden.
  - Das Kästchen «‹Vielleicht› als Antwort ermöglichen» steht bei Freitext-Abstimmungen direkt unter «Ja / Nein» (eingerückt, mit Verbindungslinie), ist standardmässig nicht angekreuzt und verschwindet bei «Freitext». Bei Terminvorschlägen und «Teilnahme» bleibt es an seinem bisherigen Platz.
  - Schmale Bildschirme: Reihenfolge Ja / Nein → Vielleicht → Freitext. Antwortarten als `radiogroup` beschriftet.
  - Gleiches Feld wie bisher (`#fAllowMaybe`): Speichern, Vorlagen, Entwürfe und die Sperre bei «Maximale Eintragungen» unverändert.
- Texte: `textAnswerChoice` DE «Ja / Nein», CH «Ja / Nei», FR «Oui / Non», IT «Sì / No», EN «Yes / No» (auch in den Sprachdateien de-DE/en-GB); neu `textAnswerStd` («Standard», «Par défaut», «Predefinito», «Default»).
- Dateien: `termin.js`, `termin.css` (inkl. Dunkel von Hand), `site/tmpl/termin/default.php`, `i18n/termin.*.json`, `language/*/com_terminsuche.ini`, `AppTexts.php`, `tpl-defaults.js` (nur Kommentar), Manifeste. Daten, Links, API unverändert; kein SQL-Update, Plugin unverändert.

## 2.129.1

- **Korrektur Live-Vorschau: Mitlaufen ruckelte, Übergang an der Kopfzeile unsauber** (Befund Testserver 24.11.2026). Ursache: `body` ist wegen `overflow-x:hidden` (bei `html{overflow-x:clip}`) ein eigener Scroll-Container, darum greift `position:sticky` nicht; die Vorschau wurde ersatzweise bei jedem Scroll-Schritt per Skript ausgerichtet und hinkte dabei einen Bildaufbau hinter der Seite her (beim schnellen Hochscrollen deutlich sichtbar). Neu wird während des Erstellens (`html.tsu-create`) `body` mit `overflow-x:clip` statt `hidden` beschnitten (kein Scroll-Container, seitlich weiterhin nichts überstehend); die Vorschau läuft mit `position:sticky` vom Browser geführt mit. Die Kopfzeile verhält sich wie bisher (scrollt weg). Ältere Browser ohne `overflow:clip` (Safari < 16) behalten die Ausrichtung per Skript.
- **Analyse nach ui-ux-pro-max, behoben:**
  - Verschachtelter Scrollbereich: Über der mitlaufenden Vorschau blieb das Mausrad am Ende der Vorschau hängen (`overscroll-behavior: contain`); jetzt scrollt die Seite weiter. Im Vollbild bleibt das Scrollen in der Vorschau.
  - Lesbarkeit: verkleinerte Vorschau auf 820 statt 900 px Desktop-Breite berechnet (rund 10 % grössere Schrift in der Spalte, weiterhin Desktop-Darstellung).
  - Mail-Menü: Mit Maus oder Finger geöffnet kein Fokusrahmen mehr auf «Per Sie»; mit Tastatur (Enter, Pfeiltasten) wie bisher sichtbar.
- Nur `termin.js`, `termin.css`, `common.css`, Manifeste. Daten, Texte, Links, API unverändert; kein SQL-Update, Plugin unverändert.

## 2.129.0

- **Terminsuche: E-Mail mit Vorlage «Per Sie» / «Per Du».** Auf der Seite «Deine Umfrage ist bereit» und beim Teilnehmer-Link der Admin-Ansicht öffnet der Knopf «E-Mail» ein Auswahlmenü «Per Sie» / «Per Du» (darunter jeweils die Anrede). Die Wahl öffnet das Mailprogramm mit fertigem Text und dem Teilnehmer-Link. Entscheide des Inhabers (24.11.2026):
  - Terminvorschläge: Text des Inhabers wörtlich («Guten Tag … Terminumfrage … Terminbestätigung per E-Mail … Freundliche Grüsse» bzw. «Hallo zusammen … Liebe Grüsse»). Freitext-Abstimmung («… die Abstimmung …») und Eintragungsliste («… sich einzutragen») mit angepasstem Text, ohne den Satz zur Terminbestätigung.
  - Schweizerdeutsche Oberfläche: Mailtext schriftdeutsch wie Deutsch. FR/IT/EN übersetzt (formell/informell).
  - Betreff unverändert («Einladung zur Umfrage: <Titel>»). Zeilenumbrüche als CRLF (RFC 6068). Texte im Texteditor anpassbar (`mailDateS/D`, `mailTextS/D`, `mailListS/D`, `mailFmtS/D`; «\n» = Zeilenumbruch, «{link}» = Link).
  - Gestaltung nach ui-ux-pro-max: echtes Menü aus Schaltflächen (`aria-haspopup`, `aria-expanded`, `role=menu`), Tastatur (Pfeile, Pos1/Ende, Esc mit Fokus zurück, Tab schliesst), Tippflächen 48 px, öffnet nach oben, wenn unten kein Platz ist; Hell/Dunkel.
- **Terminsuche erstellen: vollständige Live-Vorschau.** Statt der kleinen Vorschau im Bereich «Eigenes Logo und Farbe» zeigt ein eigener Bereich laufend die echte Teilnehmeransicht aus den aktuellen Eingaben: Titel, formatierte Beschreibung, Standort/Dauer, alle Termine mit Uhrzeiten (Tagesgruppen), Optionen, Freitext-/Nur-Zahlen-Felder, alle vier Listenformate, «Vielleicht», Platzvergabe und Höchstzahl, «Namen nicht sichtbar», Zusatzfragen, Anhang, Bezeichnung des Namensfelds, Logo und Farbe, Löschdatum.
  - Breite Bildschirme (ab 1280 px): Formular links, Vorschau rechts, läuft beim Scrollen mit (verkleinerte Desktop-Ansicht). Darunter: Vorschau unter dem Formular. «Vergrössern» zeigt sie in Seitenbreite (1:1), «Verkleinern»/Esc schliesst; Fokus bleibt dabei in der Vorschau.
  - In der Vorschau lassen sich Ja/Nein/Vielleicht antippen, Zeilen und Spalten tauschen und die kompakte Ansicht testen; Abstimmen, Druckvorschau und Anhang zeigen den Hinweis «Das ist die Vorschau …». Nichts wird verschlüsselt, gespeichert oder gesendet.
  - Technik: Die Teilnehmeransicht wird während des Erstellens in die Vorschau verschoben und mit derselben Darstellung (`renderPoll`, `normalizePollData`) gezeichnet; Logo und Farbe gelten nur in der Vorschau. Eine geladene echte Umfrage wird beim Verlassen unverändert zurückgesetzt.
- Dateien: `termin.js`, `termin.css`, `common.css` (Menü, Symbole Pfeil/Vergrössern/Verkleinern, je mit Dunkel-Abschnitt von Hand), `site/tmpl/termin/default.php`, `i18n/termin.{de,ch,fr,it,en}.json`, `AppTexts.php`, Manifeste. Daten, Links, Verschlüsselung, API und Datenbank unverändert; **kein SQL-Update**, Plugin unverändert.

## 2.128.2

- **Korrektur Umfragen: Antworten gingen beim Neuladen verloren, Abschnitte erschienen leer.** Wurde die Umfrage-Seite neu geladen (Umfrage verlassen und mit Browser-Zurück/-Vor zurückkehren, F5, vom Handy verworfener Tab, Sprachwechsel), war das Formular leer, während die Verlaufseinträge der Abschnitte bestehen blieben. Folgen: leere Abschnitte, verdrehte Reihenfolge bei Zurück/Vor, Weiterblättern per Browser-Vor ohne Prüfung der Pflichtfragen (Absenden blieb geschützt). In Chrome trat das praktisch immer auf, weil der Back-Forward-Cache wegen `Cache-Control: no-store` nicht greift.
  - **Zwischenstand im Tab:** Eingaben werden laufend gesichert, verschlüsselt (AES-256-GCM mit dem Umfrageschlüssel aus dem URL-Fragment, eigene AAD `tsu1-filldraft:<ID>`) im sessionStorage dieses Tabs (`tsuFill:<ID>`). Der Schlüssel wird nie gespeichert. Beim Zurückkehren werden Antworten und Abschnitt wiederhergestellt. Gelöscht nach erfolgreichem Absenden, bei geschlossener Umfrage, nach 48 Stunden oder wenn unlesbar; mit dem Tab verschwindet er ohnehin. Nicht in der Vorschau.
  - **Verlauf = Anzeige:** Browser-Vor (auch auf alte Verlaufseinträge) prüft wie «Weiter»; scheitert eine Seite, bleibt die Ansicht dort, die Frage wird markiert und der Verlaufseintrag umgeschrieben. Rückwärts wird nie geprüft.
  - Server, API, Datenbank, Antwortformat und Texte unverändert; kein SQL-Update, Plugin unverändert. Datenschutzerklärung: Browser-Speicher um den Zwischenstand ergänzen (siehe Nachtrag).

## 2.128.1

- **Korrektur Backend:** «Verwaltungscode neu ausstellen» ohne Mailversand zeigte «Den **Schlüssel** der Kundschaft auf anderem Weg übermitteln». Neu eigener Text: «… den **Verwaltungscode** … möglichst nicht in derselben Nachricht wie den Lizenzschlüssel» (`COM_TERMINSUCHE_LICENSE_ADMIN_NOT_MAILED`, DE/EN).
- **Gestaltung Verwaltungscode nach ui-ux-pro-max** (Formulare, Rückmeldung, Tippflächen; nur Darstellung und Bedienung, keine Daten-/API-Änderung):
  - *Mein Konto › Lizenz:* Fehler («stimmt nicht», «Das ist der Lizenzschlüssel», Speicherfehler) stehen direkt unter dem Feld (`role=alert`, Feld `aria-invalid` + `aria-describedby`, roter Rand), die Eingabe bleibt zum Korrigieren stehen, Tippen hebt den Fehler auf. Enter speichert. Ladeanzeige im Knopf («Wird geprüft …» / «Wird gesendet …», `aria-busy`). Erfolg grün mit Fokus auf der Bestätigung, Sendefehler rot. Knopftext «Im Konto speichern» bleibt einzeilig.
  - *Premium › Mein Abo:* Beschriftung kurz «Verwaltungscode» statt «Verwaltungscode (zum Kündigen und Erweitern)» (brach auf Desktop zweizeilig um), dafür Hilfetext unter dem Formular (`aria-describedby`). Feld wird bei fehlendem/falschem Code rot markiert, Tippen hebt das auf. «Code an Rechnungsadresse senden» und «Abbrechen» als umbrechende Zeile mit Abstand, Textknöpfe mit 44 px Tippfläche.
  - *Team-Bereich ersetzen:* Codefeld bei Fehlern markiert (`aria-invalid`), Meldung über `aria-describedby` verknüpft.
  - *Organisation einrichten:* Code-Fehler zusätzlich zur Kurzmeldung direkt unter dem Feld.
- Neue Texte DE/CH/FR/IT/EN (`admChecking`, `admSending`, `admFieldHint`; `admField` gekürzt). Dunkelmodus: Fehler über `--danger`, Erfolgs- und Org-Fehlerfarbe in Abschnitten «DARK von Hand» (survey.css, common.css). Kein SQL-Update, Plugin unverändert.

## 2.128.0

- **Sicherheit: Verwaltungscode schützt die Lizenz vor Missbrauch mit dem Lizenzschlüssel** (Entscheid des Inhabers 24.11.2026, Variante A). Der Lizenzschlüssel wird im Team bewusst weitergegeben; bisher konnte jeder mit dem Schlüssel einen bestehenden Team-Bereich löschen und ersetzen, als Erster eine Organisation anlegen (und Admin werden), das Abo still kündigen oder den Rhythmus wechseln, Konten nachbestellen und die Belege mit Name und Adresse des Käufers abrufen. Neu gibt es pro Lizenz einen zweiten Geheimwert, den **Verwaltungscode** (20 Zeichen, 100 Bit, Anzeige in Vierergruppen `XXXX-XXXX-XXXX-XXXX-XXXX`, damit er nicht mit dem Schlüssel verwechselt wird). Der Server speichert nur den SHA-256-Hash (eigener Präfix, Spalte `admin_hash`).
  - **Nur mit Schlüssel und Code:** Organisation anlegen (`org_create`), bestehenden Team-Bereich ersetzen (`team_create` mit `replace`), Kündigen/Zurücknehmen (`autorenew`), Rhythmuswechsel (`period`), Zahlungslink (`renew_pay`), Konten nachbestellen (`seats_order`), Belege (`billing`, `doc`). Fehler: 403 `admin_required` / `admin_invalid` / `admin_is_key` (Schlüssel statt Code eingegeben) / `admin_missing` (Lizenz ohne Code), 503 `update_required` (Datenbank-Update fehlt).
  - **Weiterhin nur mit Schlüssel:** Premium nutzen, Status (`check`), Preisauskunft (`seats_quote`), Team-Bereich erstmals anlegen.
  - **Ausgabe:** mit dem Schlüssel und erst nach bestätigter Zahlung (Online-Bestellung: aus dem Server-Geheimnis abgeleitet wie der Schlüssel, Bestätigungsseite und Quittungsmail), bei manuell ausgestellten Lizenzen mit der Ausstellungsmail und einmalig im Backend.
  - **Code verloren / Lizenz von vor 2.128.0:** «Code an Rechnungsadresse senden» in «Mein Abo» und «Mein Konto» (neue Aktion `admin_send`, nur mit Schlüssel; der Code steht nie in der Antwort, nur in der Mail; gespeichert wird er erst, wenn die Mail verschickt ist; höchstens 3 Anforderungen je Lizenz und Tag; der bisherige Code wird ungültig). Im Backend (Lizenz-Detail) «Verwaltungscode neu ausstellen», Anzeige des Hash-Anfangs, Journal-Eintrag «Verwaltungscode ausgestellt» (ohne Code im Klartext).
  - **Unbezahlte Nachbestellungen** wurden geprüft: Die Kontenzahl steigt nur mit bestätigter Zahlung (`markPaid`); das war kein Leck. Neu braucht auch die Nachbestellung den Code.
- **Oberfläche:** «Mein Konto › Lizenz» mit Feld für den Verwaltungscode (Prüfung beim Server vor dem Speichern, Ablage nur im verschlüsselten Konto-Tresor, neues optionales Tresorfeld `adm`), Anzeigen/Kopieren, «Anderen Code eingeben», «Code verloren?» mit Bestätigung im Bereich. Ohne Code zeigen «Laufzeit und Verlängerung» und «Abrechnung und Belege» einen Hinweis statt der Aktionen. Premium-Seite: Code auf der Bestätigung, Feld in «Mein Abo», Senden an die Rechnungsadresse; Team-Bereich: Codefeld erscheint, wenn schon ein Bereich besteht. Organisation einrichten: Codefeld (aus dem Tresor vorbelegt). Texte DE/CH/FR/IT/EN, Mails DE/FR/IT/EN, HTML-Mail hebt den Code hervor.
- **Kompatibilität:** Datenbank-Update `2.128.0.sql` (additive Spalte `admin_hash`, Standard leer). Lizenzen ohne Code bleiben voll nutzbar; nur die Verwaltungsaktionen verlangen zuerst den Code (sicherste Variante, offengelegter Zielkonflikt). Bestehende Team-Bereiche, Organisationen, Umfragen und Tresore unverändert. Ein noch zwischengespeichertes Seitenskript 2.127.0 sendet keinen Code: Verwaltungsaktionen enden dann mit einer Fehlermeldung, bis die Seite neu geladen ist. Plugin unverändert.

## 2.127.0

- **Mein Konto: Bereich «Zwei-Faktor-Authentifizierung (2FA)» als Kachel.** Der Bereich hing lose auf dem Seitenhintergrund (nur eine Linie darüber) und fiel gegenüber «Lizenz» und «Laufzeit und Verlängerung» aus dem Rahmen. Neu ist er eine Kachel wie die übrigen: gleicher Rand, gleiche Rundung, gleicher Schatten und Innenabstand, Überschrift und Einleitung im selben Abstand. Die Unterabschnitte «Deine Methoden» und «Methode hinzufügen» sind durch eine feine Linie getrennt (wie bei «Laufzeit und Verlängerung»), die Schaltflächen zum Hinzufügen haben den gleichen dunklen Stil wie «Anzeigen/Kopieren» bei der Lizenz, «Entfernen» und «Neue Codes erzeugen» bleiben hell.
- Nur Darstellung (`mfa.js`: Klassen `panel dash-mfa`, `mfa-sub`, `mfa-primary`; `common.css`). Texte, Abläufe, Kennungen (`mfa`, `mfaH`, `mfaRoot`), API, Daten und Datenbank unverändert; **kein SQL-Update**. Die Texte aller 5 Sprachen bleiben, der Bereich wurde in DE/CH/FR/IT/EN geprüft (kein Überlauf auf 375 px). Dunkelmodus: die alte Kopf-Linie im DARK-Block entfällt (die Kachel hat ihren eigenen Rand), Trennlinie der Unterabschnitte in beiden Dunkel-Varianten von Hand ergänzt (Generator liegt nicht im Paket). Plugin unverändert.

## 2.126.0

- **Terminsuche: «Maximale Eintragungen pro Termin»** (ersetzt «Option darf nur 1x gewählt werden»; bei Ja/Nein-Abstimmungen «… pro Option»). Nach dem Häkchen erscheint die Auswahl **Anzahl 1, 2, 3 oder «Andere Anzahl …»** mit Zahlenfeld (ganze Zahl 1–999). Ist die Anzahl erreicht, ist die Option für alle anderen gesperrt (Schloss «Ausgebucht»). Anzahl 1 verhält sich genau wie bisher.
  - Gestaltung nach ui-ux-pro-max im bestehenden Design: eingerückter Bereich unter dem Kästchen, sichtbare Beschriftungen, Hinweis «Ganze Zahl von 1 bis 999», Fehler direkt beim Feld (rot + Text + `aria-invalid`), Fokus ins Feld bei «Andere Anzahl …» und beim Erstellen mit ungültiger Zahl. Zahlenfeld als Textfeld mit Zifferntastatur (`inputmode=numeric`, nur Ziffern, max. 3 Stellen) – ohne Pfeilknöpfe, gleich in Chromium, Firefox und Safari. 48 px hoch, 16 px Schrift (kein iOS-Zoom), Hell/Dunkel.
  - Umfrage: Hinweis «Höchstens k Eintragungen pro Termin/Option · Noch n von m Plätzen frei», Summenzelle «2 / 3» (Tooltip «2 von 3 Plätzen belegt»).
  - **Durchsetzung weiterhin im Browser und auf dem Server**, ohne dass der Server Option, Platz oder Höchstzahl erfährt: Bei Höchstzahl k hat jede Option k Plätze; die anonyme Kennung wird über Option **und** Platz gebildet (Platz 0 = unveränderte Kennung von 2.125.x). Welchen Platz eine Stimme belegt, steht verschlüsselt in der Stimme (`slotSeats`). Tragen zwei Personen gleichzeitig auf denselben Platz ein und ist noch ein Platz frei, wird einmal automatisch mit dem nächsten freien Platz erneut gesendet; ist die Option inzwischen voll, erscheint wie bisher «inzwischen von jemand anderem gewählt».
- **API/Server:** Grenze der Kennungen je Umfrage von 200 auf 20'000 erhöht (bis zu Optionen × Höchstzahl). Keine neue Aktion, kein neues Feld, **kein SQL-Update**.
- **Kompatibilität:** neue Felder additiv – Umfrage `slotMax` (nur wenn > 1; fehlt/ungültig = 1), Stimme `slotSeats` (fehlt = Platz 0). Bestehende «nur 1x»-Umfragen und -Stimmen unverändert. Vorlagen, Team-Vorlagen, Entwürfe und «Als neue Umfrage kopieren» übernehmen die Anzahl (ältere Vorlagen = 1). Ein noch zwischengespeichertes Skript 2.125.x behandelt neue Umfragen strenger (sperrt nach 1 Eintrag), nie lockerer.
- Neue Texte DE/CH/FR/IT/EN (auch im Texteditor). Dateien: `termin.js`, `team.js`, `termin.css` (hell + Dunkel-Abschnitt nach DARK-END), `site/tmpl/termin/default.php`, `i18n/termin.{de,ch,fr,it,en}.json`, `AppTexts.php`, `TerminApi.php`, Manifeste. Plugin unverändert (2.15.14).

## 2.125.1

- **Korrektur: Rahmen um Kästchen nach dem Anklicken.** Kästchen (u. a. «Option darf nur 1x gewählt werden», «Pro Person nur eine Option», «Vielleicht», «Namen sind für Teilnehmende nicht sichtbar») zeigten nach dem Anklicken einige Sekunden einen hellvioletten Rahmen (Hell- und Dunkelmodus), weil die allgemeine Eingabefeld-Fokusregel auch für Kästchen galt. Der Rahmen erscheint jetzt nur noch bei Tastaturbedienung (Barrierefreiheit bleibt erhalten), nicht mehr nach Mausklick oder Fingertipp. Nur CSS, keine Datenänderung.

## 2.125.0

- **Terminsuche: «Option darf nur 1x gewählt werden»** (Terminvorschläge und Ja/Nein-Abstimmungen, oberhalb von «Vielleicht»). Sobald sich jemand für eine Option mit Ja eingetragen hat, ist sie für alle anderen gesperrt – z. B. um Zeitfenster an verschiedene Personen zu vergeben. Entscheide des Inhabers (23.11.2026):
  - **Durchsetzung im Browser und auf dem Server.** Belegte Optionen zeigen in der Eintragszeile ein Schloss (gesperrte Schaltfläche, Beschriftung «Vergeben»). Zusätzlich sendet der Browser je gewählter Option eine anonyme Platz-Kennung (HMAC-SHA-256 mit einem aus dem Umfrage-Schlüssel abgeleiteten Schlüssel über die Optionsnummer). Der Server lehnt doppelte Kennungen ab (409 `slot_taken`), auch wenn zwei Personen gleichzeitig eintragen; er erfährt nicht, welche Option belegt ist. Bei Ablehnung lädt die Seite den aktuellen Stand, Name und übrige Eingaben bleiben, Hinweis «inzwischen von jemand anderem gewählt».
  - **«Pro Person nur eine Option»** als Unteroption (erscheint nur bei «nur 1x», vorausgewählt). Eine neue Wahl ersetzt dann die bisherige (wie Optionsfelder).
  - **«Vielleicht» ist dabei ausgeschaltet** (Kästchen gesperrt mit Begründung; beim Ausschalten der Platzvergabe kehrt der vorherige Zustand zurück).
  - Hinweis über der Tabelle «Jede Option nur einmal wählbar · Noch frei: n von m»; keine «beste Option»-Hervorhebung. Admin-Bearbeitung: Ja für belegte Optionen nicht wählbar; Löschen einer Stimme gibt ihre Optionen frei; eigene Änderung innerhalb 60 s behält die eigene Option.
- **«Namen sind für Teilnehmende nicht sichtbar»** (alle Umfragearten). Teilnehmende sehen die Antworten als «Person 1, 2 …», nur der Admin-Link zeigt die Namen. Entscheid des Inhabers: echter Schutz statt nur Ausblenden. Beim Erstellen entsteht ein ECDH-Schlüsselpaar (P-256); der öffentliche Schlüssel steht im Umfrage-Block, der private nur verschlüsselt mit einem aus dem Admin-Token abgeleiteten Schlüssel. Stimmen speichern Name und Zusatzangaben versiegelt im Feld `ns`. Linkformat unverändert. Hinweis über der Tabelle (Teilnehmende bzw. Admin); Hinweis bei den Zusatzfragen angepasst.
- Vorlagen, Entwürfe, Team-Vorlagen und «Als neue Umfrage kopieren» übernehmen die drei Einstellungen (Kopie mit neuem Schlüsselpaar).
- **Datenbank (additiv):** neue Tabelle `#__terminsuche_poll_slots` (SQL-Update 2.125.0). Ohne ausgeführtes Update prüft nur der Browser.
- **API (additiv):** optionales Feld `slots` bei `vote` und `update_vote` (fehlt = bisheriges Verhalten), Fehler `bad_slots` (400) und `slot_taken` (409). `delete_vote`/`delete`/Ablauf entfernen die Kennungen.
- **Kompatibilität:** neue Poll-Felder `slotOnce`, `slotOne`, `hideNames`, `nameKey` und Stimmenfeld `ns` sind additiv; bestehende Umfragen und Stimmen unverändert. Neue Texte DE/CH/FR/IT/EN (auch im Texteditor). Plugin unverändert (2.15.14).
- Dateien: `TerminApi.php`, `sql/install.mysql.utf8.sql`, `sql/updates/mysql/2.125.0.sql`, `termin.js`, `team.js`, `termin.css`, `site/tmpl/termin/default.php`, `i18n/termin.{de,ch,fr,it,en}.json`, `AppTexts.php`, Manifeste.

## 2.124.0

- **AGB:** Link «AGB» in der Fusszeile der Werkzeugseiten (Terminsuche, Umfragen, Konto) nach «Impressum», in allen 5 Sprachen (AGB / AGB / CG / CG / Terms). Die AGB gibt es nur auf Deutsch: Bei mehreren Domains führt der Link immer auf https://terminsuche.ch/agb, sonst auf /agb der Website. Neuer Text `footerTerms` (auch im Texteditor).
- **Hero-Icon «Vertrag» für die AGB-Seite** (`data-tsh="vertrag"`, common.js/common.css): Dokument mit Unterschrift und Siegel im Stil von Schild (Datenschutz) und Berg (Impressum) – schwebt, pulsierende Ringe, 3D-Neigung; die Unterschrift zeichnet sich, das Siegel «stempelt». Bei «Bewegung reduzieren» und in Firefox (wie bei der Fahne) statisch. Seiten ohne neuen Wert unverändert.
- Keine Änderung an API, Server, Datenbank, Verschlüsselung, Datenformat oder Plugin (2.15.14).

## 2.123.0

- **Auswertung als PDF / Drucken im Terminsuche-Layout** (Umfragen, Adminansicht). «PDF / Drucken» druckt nicht mehr die Tabelle der Einzelantworten (wie Excel), sondern öffnet eine Druckvorschau wie bei der Terminsuche und folgt der Übersicht auf der Webseite.
  - **Inhalt:** Kopf mit terminsuche.ch-Wortmarke bzw. eigenem Logo und Akzentfarbe, Titel, «Antworten: n», Eingangszeitraum, Stand, Beschreibung (mit Formatierung). Danach jede Frage als Karte wie in der Übersicht: Nummer und Titel, Fragetyp und «x von y beantwortet» (Nachfragen mit «Nur bei …» und Akzentrand), Kennzahlen (Durchschnitt, Median, Minimum, Maximum), Diagramm (Ring für Einfachauswahl/Dropdown, Balken für Mehrfachauswahl/Bilder mit Vorschaubild/Datum, Säulen für Skala/Sterne/Zahl) und Freitext-Antworten. Alle Werte stehen als Zahl und Prozent neben dem Diagramm (auch schwarzweiss lesbar). Fusszeile mit Status (offen/geschlossen), terminsuche.ch und QR-Code.
  - **Funktionen wie Terminsuche-Druckvorschau:** Hoch-/Querformat (Querformat zweispaltig), «Freitext-Antworten anzeigen», «QR-Code anzeigen» (Teilnahmelink, nur bei offener Umfrage, nie Admin-Token), «Alles auf 1 Seite», Skalierung 30–200 %, «Seite x von y» mit kompaktem Titel ab Seite 2, massstäbliche Vorschau (Handy: Querformat gedreht), iOS-Sonderweg mit Schliessen/Drucken-Leiste. Fragenkarten werden nicht im Diagramm getrennt; lange Freitext-Listen laufen mit «Fortsetzung» auf der nächsten Seite weiter.
  - Diagramme im Blatt statisch (keine Animation), Blatt immer hell; Dialog mit Dunkel-Entsprechung.
  - Die Tabellen-Druckfunktion bleibt für den Ausdruck der persönlichen Auswertung unverändert.
- Keine Änderung an API, Server, Datenbank, Verschlüsselung oder Plugin (2.15.14). Neue Texte DE/CH/FR/IT/EN.
- Dateien: `survey.js` (Druckvorschau, QR-Encoder aus `termin.js` übernommen), `survey.css` (Dialog/Blatt aus `termin.css`, Fragenkarten, Dunkel von Hand), `site/tmpl/survey/default.php` (Dialog `#pvDlg`), `i18n/survey.{fr,it,en}.json`, Manifeste.

## 2.122.1

- **Formatierte Beschreibungen – Farbe Schwarz:** In der Farbwahl steht neu als erster Farbpunkt «Schwarz (Standard)». Er setzt markierten Text auf die normale Textfarbe zurück (im Dunkelmodus weiss, Beschriftung dann «Weiss (Standard)»). Die bisherige Zeile «Standardfarbe» entfällt; technisch gleich wie bisher (gespeichert wird «keine Farbe»), kein neues Datenformat. Rückmeldung des Inhabers: Zurückwechseln auf Schwarz war nicht erkennbar.
- Dateien: `richtext.js`, `common.css`, Texte `rtColorNone` (geändert) und `rtColorNoneDark` (neu) in `survey.js`, `termin.js`, `i18n/{survey,termin}.{fr,it,en}.json`, Manifeste.

## 2.122.0

- **Formatierte Beschreibungen** (für alle, kostenlos): fett, kursiv, unterstrichen und Textfarbe für markierten Text. Entscheide des Inhabers (23.11.2026): Beschreibung von Umfrage und Terminsuche inkl. «Beschreibung bearbeiten» in der Adminansicht sowie die Abschnittsbeschreibungen; feste Farbpalette.
  - **Editor:** Werkzeugleiste über dem Textfeld mit «Fett», «Kursiv», «Unterstrichen» und «Textfarbe» (Palette Rot, Orange, Grün, Blau, Violett, Grau, «Standardfarbe»). Tastenkürzel Strg/⌘+B, I, U; Rückgängig/Wiederholen Strg/⌘+Z, Strg/⌘+Umschalt+Z bzw. Strg+Y. Ohne Auswahl wird die Formatierung für den nächsten getippten Text vorgemerkt. Einfügen übernimmt nur reinen Text (keine fremde Formatierung, keine Bilder); Höchstlängen bleiben (Umfrage 3000, Terminsuche 1500, Abschnitt 1000 Zeichen). Zeichenzähler der Terminsuche läuft weiter. Knöpfe mit `aria-pressed`, Werkzeugleiste `role=toolbar`, Farbwahl per Tastatur (Pfeiltasten, Esc); Handy: Tippflächen 44 px, Farbwahl bleibt im Bildschirm.
  - **Anzeige:** Teilnahme (Beschreibung und Abschnittsköpfe), Auswertung bzw. Adminansicht, Vorschau. Farben hell mit Kontrast ≥ 4.5:1, im Dunkelmodus eigene, helle Töne; Druck bleibt hell.
  - **Datenformat (additiv):** Text bleibt Klartext (`desc`, `sec.desc`); neu `descFmt` bzw. `sec.fmt` = `{v:1, h:<Prüfsumme des Texts>, r:[[von, bis, flags, farbe], …]}`. BACKWARD COMPATIBILITY: Ohne Feld (alle bisherigen Umfragen) unverändert. Ältere Programmstände, Excel, PDF/Druck der Terminsuche und Mailtexte zeigen den Klartext. Ändert ein älterer Stand den Text, passt die Prüfsumme nicht mehr und die Formatierung wird ignoriert (LEGACY NORMALIZATION).
  - **Sicherheit:** Es wird nie HTML gespeichert oder übernommen; Anzeige nur über Textknoten bzw. maskierten Text mit festen Klassen, Farben nur als Palettenschlüssel. Manipulierte Bereiche/Farben werden verworfen. CSP unverändert (`script-src 'self'`).
  - Vorlagen, Entwürfe und «Als neue Umfrage kopieren» übernehmen die Formatierung (Ausnahme: Vorlagen im alten Team-Bereich speichern sie nicht).
- **Neues Skript** `media/js/richtext.js` (Asset `com_terminsuche.richtext`, in `AppView.php` vor den App-Skripten geladen). Stile in `common.css` (Hell vor DARK-BEGIN, Dunkel von Hand nach DARK-END).
- Keine Änderung an API, Server, Datenbank, Verschlüsselung oder Plugin (2.15.14). Neue Texte DE/CH/FR/IT/EN.
- Dateien: `richtext.js` (neu), `survey.js`, `termin.js`, `common.css`, `joomla.asset.json`, `AppView.php`, `i18n/{survey,termin}.{fr,it,en}.json`, Manifeste.

## 2.121.0

- **Als neue Umfrage kopieren** (Umfragen und Terminsuche, Premium: Pro, Team oder Organisation). In der Auswertung bzw. Adminansicht (nur mit Admin-Link) öffnet der neue Knopf «Als neue Umfrage kopieren» den Editor mit denselben Inhalten wie die bestehende Umfrage – wie eine Vorlage, aber vollständig und sofort bearbeitbar. Erst «Umfrage erstellen» legt eine neue Umfrage an (neuer Schlüssel, neue Links). Entscheide des Inhabers (23.11.2026): alles inkl. Bilder übernehmen, gleicher Titel, Knopf ohne Premium sichtbar mit Abzeichen, vergangene Termine übernehmen und melden.
  - **Umfragen:** Titel, Beschreibung, Dankestext, Fragen mit Abschnitten, Nachfragen und Bereichen, Bildfragen, Header-Bild, persönliche Auswertung, Logo/Farbe, «Auswertung für Teilnehmende». Frische Fragen-/Options-IDs. Hinweis «Kopie von …» im Editor. Die Zurück-Taste führt zur Auswertung zurück.
  - **Terminsuche:** Titel, Beschreibung, Art, Termine bzw. Optionen (inkl. «Nur Zahlen»), Eintragungsliste mit Format, Einträgen und Anlass, Ort, Dauer, «Vielleicht», Zusatzfragen, Namensfeld, Logo/Farbe. Hinweis im Editor mit Anzahl vergangener Termine und, falls vorhanden, dass der Dateianhang nicht kopiert wird. Übergabe an «Neue Abstimmung» einmalig über sessionStorage `tsu_dup_t` (nur dieser Tab, höchstens 10 Minuten, beim Lesen gelöscht; keine Schlüssel/Links).
  - Nicht übernommen: Antworten/Stimmen, Admin-Link und Schlüssel, Status (geschlossen/beendet), festgelegter Termin, Löschfrist (Standard im Editor), Dateianhang.
  - Ohne Premium: Knopf mit Abzeichen «Premium-Funktion»; Klick zeigt den Hinweis «Kopieren ist eine Premium-Funktion (Pro, Team oder Organisation).» mit Link «Premium ansehen». Komfortprüfung im Browser wie bei Vorlagen (Option «Pro-Funktionen nur mit Lizenz»).
- Keine Änderung an API, Server, Datenbank, Verschlüsselung oder Plugin (2.15.14). Neue Texte DE/CH/FR/IT/EN.
- Dateien: `survey.js`, `termin.js`, `survey.css`, `termin.css`, `tmpl/survey/default.php`, `tmpl/termin/default.php`, `i18n/survey.{fr,it,en}.json`, `i18n/termin.{fr,it,en}.json`, Manifeste.

## 2.120.0

- **Abschnitte in Umfragen (neue Seite mit «Weiter»).** Im Editor gibt es neu «+ Abschnitt (neue Seite)». Jeder Abschnitt hat einen optionalen Titel und eine optionale Beschreibung; Teilnehmende sehen Abschnitt für Abschnitt und klicken auf «Weiter» bzw. «Zurück». «Absenden» erscheint auf der letzten Seite.
  - «Weiter» prüft nur die Fragen der aktuellen Seite (Pflichtfragen, Zahl, Datum, E-Mail) und setzt den Fokus auf die erste markierte Frage. «Absenden» prüft alle Seiten und springt bei Bedarf auf die Seite mit der ersten markierten Frage. Enter in einem Feld einer früheren Seite wirkt wie «Weiter».
  - Antworten bleiben beim Blättern erhalten. Die Zurück-Taste des Browsers/Handys geht eine Seite zurück, statt die Umfrage zu verlassen (Verlaufseintrag je Seite, gleiche Adresse, ohne Schlüssel im Verlaufszustand). In der Vorschau keine Verlaufseinträge.
  - Nachfragen stehen immer auf der Seite ihrer Auslöserfrage. Die Beschreibung der Umfrage erscheint nur auf der ersten Seite.
  - Editor: Abschnittskarten mit Nummer; der erste Abschnitt erhält bei mehreren Seiten eine eigene Karte (Titel optional). Abschnittsgrenzen bleiben beim Verschieben von Fragen an ihrer Position; Duplikate beginnen keinen Abschnitt; beim Löschen der ersten Frage eines Abschnitts geht der Abschnitt auf die nächste Frage über; Typwechsel behält den Abschnitt. Vorlagen und Entwürfe enthalten die Abschnitte (der Abschnitt einer weggelassenen Bildfrage geht auf die nächste Frage über).
- **Fortschrittsbalken beim Ausfüllen** (alle Umfragen, auch bestehende einseitige). Schmaler Balken in der klebenden Kopfzeile, bleibt beim Scrollen sichtbar, gleitet weich (nur `transform`; ohne Animation bei «Bewegung reduzieren»). Daneben «Seite x von y» (bei mehreren Seiten) und der Prozentwert; `role="progressbar"` mit Textwert für Screenreader. Mit eigener Akzentfarbe (Premium) in dieser Farbe.
  - Berechnung (Entscheid des Inhabers: Fragen + Seiten + Scrollposition): erledigte von allen sichtbaren Fragen. Erledigt sind beantwortete Fragen, alle Fragen früherer Seiten (bei «Weiter» geprüft) und freiwillige Fragen der aktuellen Seite, an denen man vorbeigescrollt ist. Pflichtfragen zählen erst mit Antwort; Nachfragen nur, wenn sichtbar.
- **Datenmodell (additiv):** optionales Feld `sec {title ≤150, desc ≤1000}` an einer Hauptfrage = mit dieser Frage beginnt ein neuer Abschnitt (an der ersten Frage nur Titel/Beschreibung). BACKWARD COMPATIBILITY: Fehlt das Feld (alle bisherigen Umfragen), bleibt die Umfrage eine Seite. Ältere Programmstände ignorieren das Feld (alle Fragen auf einer Seite). Antworten, Auswertung, Excel und PDF unverändert (Abschnitte erscheinen dort bewusst nicht – Entscheid des Inhabers). LEGACY NORMALIZATION: defektes `sec` sowie `sec` an Nachfragen werden beim Laden entfernt.
- Keine Änderung an API, Server, Datenbank, Verschlüsselung, Security-Headern oder Plugin (2.15.14). Neue Texte in DE/CH/FR/IT/EN.
- Dateien: `survey.js`, `survey.css`, `tmpl/survey/default.php`, `i18n/survey.{fr,it,en}.json`, Manifeste.

## 2.119.3

- **Ungenutzte Schrift Bricolage Grotesque entfernt** (Entscheid des Inhabers: keine ungenutzten Schriften im Paket und im Repo). Die Schrift war in `termin.css` per @font-face deklariert, wurde aber von keiner Regel verwendet und nie geladen (auf terminsuche.ch geprüft: Startseite und Terminumfrage, auch mit der Template-user.css). Entfernt: `media/fonts/bricolage-800.woff2`, `media/fonts/OFL-Bricolage-Grotesque.txt` (aus 2.119.2), die @font-face-Regel in `termin.css` und der Eintrag in `HERKUNFT.txt`.
- Keine sichtbare Änderung. Plugin unverändert (2.15.14).
- Hinweis Update: Die alte Datei `media/com_terminsuche/fonts/bricolage-800.woff2` kann auf bestehenden Installationen liegen bleiben; sie wird nirgends mehr referenziert und kann von Hand gelöscht werden.

## 2.119.2

- **Lizenz der Schrift Bricolage Grotesque ergänzt.** `media/fonts/bricolage-800.woff2` wurde bisher ohne Lizenztext mitgeliefert. Neu: `media/fonts/OFL-Bricolage-Grotesque.txt` (SIL Open Font License 1.1, unveränderte `OFL.txt` aus github.com/ateliertriay/bricolage) und Eintrag in `HERKUNFT.txt` (bisher fälschlich «nicht benötigt»; die Schrift ist per @font-face deklariert, wird aber von keiner Regel verwendet).
- Keine Änderung an Funktion, Darstellung, Texten, API oder Datenbank. Plugin unverändert (2.15.14).

## 2.119.1

- **Lizenzumstellung auf AGPL-3.0-or-later** (Entscheid des Inhabers vom 22.11.2026, Vorbereitung der Veröffentlichung als Open Source). Bisher: GPL-2.0-or-later.
  - Grund: Die AGPL verpflichtet auch Betreiber veränderter Fassungen als Webdienst zur Offenlegung des Quellcodes. Ziel ist die Nachprüfbarkeit des Zero-Knowledge-Versprechens.
  - `LICENSE.txt` (Paket, Komponente, Plugin) enthält den Lizenztext der GNU Affero General Public License v3.0.
  - Manifeste (`<license>`), README und die Dateiköpfe der eigenen PHP-, JS- und CSS-Dateien nennen die AGPL; jede eigene Quelldatei trägt `SPDX-License-Identifier: AGPL-3.0-or-later`.
  - Drittcode bleibt unter seiner eigenen Lizenz: `admin/lib/lbuchs-webauthn` und `admin/lib/robthree-twofactorauth` (MIT), Schriften unter `media/fonts` (SIL OFL 1.1).
- Keine Änderung an Funktion, Darstellung, Texten, API oder Datenbank. Die JS-/CSS-Dateien ändern sich nur durch die Kommentarköpfe (neue Asset-Version).
- Plugin 2.15.14: nur Lizenzangabe und `LICENSE.txt`.

## 2.119.0

- **Automatische Belastung über Payrexx** (Entscheid des Inhabers 22.11.2026). Verlängerungen werden nicht mehr per Rechnung/Zahlungslink bezahlt, sondern automatisch über ein bei Payrexx gespeichertes Zahlungsmittel belastet (Payrexx-Tokenisierung). Auf dem eigenen Server werden keine Zahlungsdaten gespeichert, nur die Payrexx-Nummer der Autorisierung.
  - **Erste Zahlung:** Jede Payrexx-Zahlungsseite speichert das Zahlungsmittel (`preAuthorization`). Nach der Rückkehr bzw. dem Webhook (Status «authorized») belastet der Server den Rechnungsbetrag sofort. Gilt für Bestellung, Konten-Erweiterung und Zahlung einer offenen Verlängerungsrechnung.
  - **Verlängerung:** Ankündigungsmail 7 Tage (Jahresabo) bzw. 3 Tage (Monatsabo) vor Ablauf. Belastung am Ablauftag.
  - **Fehlschlag:** neue Versuche nach 1, 3 und 7 Tagen (Jahresabo) bzw. 1 Tag (Monatsabo), jeweils mit Mail und frischem Link «Jetzt bezahlen / anderes Zahlungsmittel».
  - **Kulanzfrist neu je Rhythmus:** Monatsabo 1 Tag, Jahresabo 7 Tage (neue Optionen, ersetzen «Kulanzfrist nach Ablauf»).
  - **Sicherheit gegen Doppelbelastung:** Sperre je Rechnung. Ein unklarer Ausgang (Netzwerk) wird 24 Stunden nicht wiederholt, und der Betreiber wird informiert. Laufende Belastungen fragt der Abrechnungslauf bei Payrexx nach.
  - **Bestehende Abos ohne Zahlungsmittel:** Die nächste Verlängerung läuft noch über den Zahlungslink (Mail mit Hinweis); beim Bezahlen wird das Zahlungsmittel gespeichert, danach automatisch.
  - **Vereinsbestellung:** Statt der Reservation wird nur das Zahlungsmittel gespeichert; belastet wird bei der Freigabe im Backend, danach automatisch verlängert. BACKWARD COMPATIBILITY: offene Reservationen (vor 2.119.0) laufen wie bisher.
  - **Wechsel/Kündigung:** Während eine Belastung läuft, wird nichts storniert (Meldung «läuft gerade eine Online-Zahlung»). Nach einer Kündigung wird nicht mehr belastet.
- **Abrechnungslauf:** läuft zusätzlich über den bestehenden Cron-Aufruf des Speicher-Wächters (`task=api.monitor`, auf Live stündlich) und über «Rechnungslauf» im Backend. Belastet wird nur dort, nicht bei zufälligen Besucheraufrufen.
- **QR-Rechnung vorerst komplett aus:** Die Option «QR-Rechnung aktiv» wird ignoriert; bestellbar nur mit eingeschaltetem Payrexx. Der Code bleibt ruhend erhalten.
- **Mein Konto › Laufzeit und Verlängerung:** Zeile «Zahlung» (automatisch über Payrexx bzw. über Zahlungslink); Hinweise «Am … belasten wir …», «Belastung läuft», «hat nicht geklappt – nächster Versuch am …» mit Knopf «Jetzt bezahlen» (neue API-Aktion `renew_pay`). 5 Sprachen.
- **Texte:** Zustimmung bei der Bestellung (automatische Belastung über das bei Payrexx gespeicherte Zahlungsmittel), Hinweis beim Bezahlen, Vereinstexte (5 Sprachen). Neue Mails: Ankündigung, Fehlschlag, letzte Erinnerung, Vereinsmails ohne Reservation (DE/FR/IT/EN).
- **Backend:** Lizenz zeigt «Automatische Belastung» (hinterlegt seit …). Neue Journal-Einträge: Zahlungsmittel gespeichert, automatisch belastet, abgelehnt, läuft, unklar. Rechnungslauf meldet Belastungen; Vereinskarte «Zahlungsmittel gespeichert».
- **Datenbank (additiv):** `licenses.pay_token`, `pay_token_at`; `orders.tries`, `next_try`, `charge_lock`, `charge_ref`. Fehlt das Update, laufen Bestellung, Zahlung und Abrechnung wie bisher, nur ohne automatische Belastung.
- HINWEIS: Gegen das echte Payrexx noch zu prüfen (Payrexx-Testmodus auf dem Testserver): Tokenisierung, Belastung (`POST Transaction/{id}/`), Status der neuen Transaktion.
- Dateien: `PayrexxPayment.php`, `LicenseService.php`, `LicenseApi.php`, `LicenseConfig.php`, `LicenseTexts.php`, `OrdersController.php`, `tmpl/license`, `tmpl/orders`, `config.xml`, Backend-Sprachdateien, SQL (`2.119.0.sql`, install), `ApiController.php`, `PremiumOrderTexts.php`, `survey.js`, `i18n/survey.*.json`, Manifeste.

## 2.118.1

- **Payrexx vor Rhythmuswechsel und Kündigung nachfragen** (Rückfrage des Inhabers zu 2.118.0). Wurde zur offenen Verlängerungsrechnung schon eine Online-Zahlung gestartet, blieb die Payrexx-Zahlungsseite nach dem Stornieren noch bis zu 120 Minuten bezahlbar. Dann wäre Geld ohne Verlängerung eingegangen, sichtbar nur im Journal.
  - Neu (`LicenseService::settleRenewalPayments`, `PayrexxPayment::deleteGateway`): Vor dem Stornieren fragt der Server jede gemerkte Zahlungsseite bei Payrexx ab.
    - **Bezahlt:** Die Zahlung wird verbucht und die Lizenz verlängert, danach wird gewechselt bzw. gekündigt.
    - **Nicht bezahlt:** Die Zahlungsseite wird bei Payrexx gelöscht (Journal «Offene Online-Zahlung … geschlossen»).
    - **Unklar** (reserviert, Payrexx nicht erreichbar, Löschen gescheitert): Es wird nichts geändert. Die Kundschaft sieht «… läuft gerade eine Online-Zahlung … bitte in einigen Minuten nochmals» (`payment_pending`, 409).
  - Rechnungen ohne gestartete Online-Zahlung und ausgeschaltetes Payrexx: unverändert. Kündigung über die Preise-Seite (`autorenew`) ist ebenfalls abgesichert.
- **Fokus nach «Wechsel zurücknehmen»** liegt jetzt auf der gewählten Rhythmus-Karte.
- Texte DE/CH/FR/IT/EN (`termPayPending`), Backend-Journal DE/EN (`pay_closed`).
- Hinweis: Das Löschen einer Payrexx-Zahlungsseite (API «Delete a Gateway») ist gegen das echte Payrexx-Konto noch zu bestätigen.
- Dateien: `PayrexxPayment.php`, `LicenseService.php`, `LicenseApi.php`, `survey.js`, `i18n/survey.*.json`, Backend-Sprachdateien, Manifeste. Keine Datenbank-Änderung.

## 2.118.0

- **Mein Konto › Laufzeit und Verlängerung** (Wunsch des Nutzers): Neuer Bereich zwischen «Lizenz» und «Abrechnung und Belege». Sichtbar mit Lizenzschlüssel im Konto-Tresor.
  - **Übersicht:** Rhythmus mit Preis, nächste Verlängerung bzw. Ablaufdatum, Status «Verlängert sich automatisch» oder «Gekündigt». Hinweise auf einen vorgemerkten Wechsel, eine offene Verlängerungsrechnung und die Kulanzfrist.
  - **Rhythmus wechseln (jährlich ↔ monatlich):** wirkt ab der nächsten Verlängerung (Entscheid 22.11.2026). Die bezahlte Laufzeit bleibt, keine Gutschrift. Bestätigung im Bereich, Rücknahme jederzeit bis zur Verlängerung. Eine offene Verlängerungsrechnung im alten Rhythmus wird storniert und, wenn fällig, sofort im neuen Rhythmus neu erstellt (Mail wie bisher). Monatsabo nur mit Online-Zahlung und ohne Vereinsrabatt (wie bei der Bestellung).
  - **Abo kündigen** zum Laufzeitende mit Bestätigung im Bereich (bestehende Aktion `autorenew`, offene Verlängerungsrechnung wird storniert); **Kündigung zurücknehmen** bis zum Ablauf. Neu: Ist die Verlängerung beim Zurücknehmen schon fällig, wird die Verlängerungsrechnung sofort erstellt.
  - Kostenlos ausgestellte Lizenzen, abgelaufene, gesperrte und noch unbezahlte Lizenzen zeigen nur einen Hinweis.
  - UX: echte Radio-Karten (Tastatur), Bestätigungen ohne Browser-Dialog, Fokus auf der sicheren Option, Esc schliesst, Statusmeldung beim auslösenden Bereich (`role="status"`), Knöpfe mind. 38/44 px, mobil volle Breite. Hell/Dunkel (Variablen + eine Regel von Hand), 5 Sprachen (DE/CH/FR/IT/EN).
- **Server:** neue Aktion `period` (POST, Schlüssel im Body, eigenes Ratenlimit). `check`/`autorenew` liefern zusätzlich `renewable`, `nextPeriod`, `amounts`, `monthOk`, `club`, `openRenewal` (additiv, keine Rechnungsdaten). Abrechnungslauf verlängert im vorgemerkten Rhythmus (Schleifenkörper unverändert in `createRenewal()` ausgelagert); nach Zahlung im neuen Rhythmus wird die Vormerkung gelöscht. Journal-Eintrag «Abrechnungsrhythmus gewechselt» im Backend.
- **Datenbank:** `#__terminsuche_licenses.next_period` (additiv, leer = kein Wechsel). BACKWARD COMPATIBILITY: Bestehende Lizenzen verlängern sich unverändert; fehlt die Spalte (Update nicht gelaufen), funktionieren Zahlung und Abrechnung wie bisher und der Bereich zeigt keine Wechsel-Möglichkeit. Umfragen, Antworten, Links und Verschlüsselung unberührt.
- Dateien: `LicenseService.php`, `LicenseApi.php`, `sql/install.mysql.utf8.sql`, `sql/updates/mysql/2.118.0.sql` (neu), `tmpl/license/default.php`, Backend-Sprachdateien DE/EN, `tmpl/survey/default.php`, `survey.js`, `survey.css`, `i18n/survey.*.json`, Manifeste.

## 2.117.0

- **FAQ: Suche, Rubriken-Leiste und Direktlink je Frage** (Wunsch des Nutzers, UX-Prüfung der FAQ): Neues Modul in `common.js`/`common.css`, das auf der FAQ-Seite des Page Builders startet, sobald dort ein Platzhalter `<div data-tsd-faq …>` steht (Texte über `data-*`-Attribute je Sprache). Ohne Platzhalter ändert sich auf keiner Seite etwas.
  - **Suchfeld** mit sichtbarer Beschriftung, Löschen-Knopf (44 px), Esc und Statuszeile für Screenreader (`role="status"`). Sucht in Frage und Antwort, ohne Gross-/Kleinschreibung und Akzente (ß = ss), alle Wörter müssen vorkommen. Treffer werden markiert (Wörter ab 3 Zeichen); bei höchstens 3 Treffern klappen die Antworten von selbst auf und beim Ändern der Suche wieder zu. Leere Rubriken werden ausgeblendet; bei 0 Treffern erscheint ein Hinweis.
  - **Rubriken-Leiste** (Chips mit Anzahl Fragen, springt zur Rubrik; auf dem Handy waagrecht wischbar statt umbrechend).
  - **Aufklapp-Symbol** (Chevron) an jeder Frage, grössere Klickfläche (mind. 48 px), Fokusrahmen, Hover; offene Fragen mit kräftigerem Rand.
  - **Direktlink je Frage:** Jede Frage und Rubrik hat eine feste ID (`#f-…`, `#r-…`). Ein Link mit `#…` öffnet und zeigt die Frage (auch bei aktiver Suche); «Link zu dieser Frage kopieren» unter jeder Antwort; beim Auf- und Zuklappen wird die Adresse ohne neuen Verlaufseintrag nachgeführt.
  - Bilder in Antworten (`figure.tsd-shot`), Dunkelmodus von Hand (beide Auslöser), `prefers-reduced-motion`, Druck ohne Werkzeuge. Keine Inline-Skripte (CSP), kein `transform` an Klickzielen (nur am Chevron-Pseudoelement), keine Overlays.
- **FAQ-Bilder:** 7 Bildschirmfotos je Sprache (DE/CH/FR/IT/EN) in `media/images/faq-*.webp` (Entwürfe, «Nur ich»/«Team», Einführungen, Verteiler-Abgleich, Header-Bild, Nachfragen, Druckvorschau), aus dem echten Programm mit Beispieldaten erstellt.
- Der FAQ-Inhalt selbst (Page-Builder-Seiten) wird separat aktualisiert (neue Rubrik «Umfragen und Fragebögen», neue und überarbeitete Fragen, siehe Nachtrag). Plugin unverändert; JSON-LD (FAQPage) liest die `<details>` wie bisher.
- BACKWARD COMPATIBILITY: keine Änderung an Umfragen, Antworten, Links, API oder Speicherformaten.
- Dateien: `common.js`, `common.css`, `media/images/faq-*.webp` (neu), Manifeste.

## 2.116.1

- **Korrekturen aus dem Test auf dem Testserver** (Einführungen mit Beispielinhalten 2.116.0, Chrome):
  - **Sprechblase verdeckte in niedrigen Fenstern das Ziel** (z. B. Schritt «Verteiler-Abgleich» bei 495 px Fensterhöhe; betrifft auch Handys im Querformat). Ursache: Das Ziel wird mittig eingescrollt, dann passt die Sprechblase weder darüber noch darunter und rutscht über das Ziel. Neu (`tour.js`): Passen Ziel und Sprechblase zusammen ins Fenster, wird das Ziel nach dem Einscrollen einmal sofort so verschoben, dass die Sprechblase darunter (bzw. darüber) Platz hat. Höhere Ziele verhalten sich wie bisher. Das Nachführen wartet jetzt, bis das Scrollen steht (vorher fest 700 ms; lange Wege im Umfrage-Editor dauerten länger).
  - **Echte Team-Ablage und «Im Konto speichern» in der Beispiel-Auswertung:** In der Beispiel-Terminsuche erschien das Speichern-Feld der echten Team-Ablage des Kontos (z. B. «TEST-Alpha»), in der Umfrage der Knopf «Im Konto speichern». Beides war schon gesperrt, gehört aber nicht ins Beispiel (alle sollen dasselbe sehen). Im Beispiel jetzt ausgeblendet.
- Dateien: `tour.js`, `survey.js`, `termin.js`, Manifeste. Daten, API und Links unverändert.

## 2.116.0

- **Einführungen mit Beispielinhalten** (Wunsch des Nutzers): Alle drei Einführungen in «Mein Konto» › «Einführungen / Hilfe» laufen jetzt an **Beispielinhalten** statt an den eigenen Daten. So sehen alle Nutzerinnen und Nutzer dieselbe Einführung mit allen Schritten, unabhängig davon, was im Konto liegt.
  - **Dashboard:** drei Beispielkarten (Terminsuche «Teamsitzung», Umfragen «Kundenfeedback» und «Mitarbeiterbefragung Kurzcheck») mit Abzeichen «Beispiel», «Nur ich» bzw. «Team Marketing» und Filter; Schritt «Organisation» mit einem gemeinsamen Text (Beitrittscode, eigene Organisation, Team-Ablage). Eigene Einträge und Entwürfe sind während der Einführung verborgen und danach sofort zurück.
  - **Terminsuche:** Teil 1 im echten Editor, gefüllt mit der Standardvorlage «Teamsitzung» und fünf Terminen an drei Tagen. Teil 2 auf derselben Seite an der Beispiel-Terminsuche mit sechs erfundenen Stimmen; «Termin festlegen» erscheint immer.
  - **Umfrage:** Teil 1 im echten Editor, gefüllt mit der Standardvorlage «Kundenfeedback» und einer zusätzlichen Frage «E-Mail-Adresse». Teil 2 an der Auswertung mit acht erfundenen Antworten; «Verteiler-Abgleich» erscheint immer.
  - Texte in DE, CH, FR, IT, EN (Vorlagentexte aus `tpl-defaults.js`, erfundene Antworten in `tour-demo.js`). Neutrales Erscheinungsbild der Auswertung (keine Team- oder Organisationsfarbe).
- **Klar als Beispiel erkennbar:** Abzeichen «Beispiel» in jeder Sprechblase (für Screenreader Teil des Dialognamens) und Hinweisband «Beispiel mit erfundenen Daten. Nichts wird gespeichert oder gesendet.» oben in Editor und Auswertung (Hell und Dunkel).
- **Nichts wird gespeichert oder gesendet (Sperre im Code):** Das Beispiel lebt nur im Arbeitsspeicher und nur, solange die Einführung läuft. Währenddessen (1) weist `tour-demo.js` jede schreibende Anfrage an die API der Komponente ab (erlaubt sind nur Leseaktionen wie Anmeldung wiederherstellen, Team-Stand, Lizenzprüfung), (2) `api()` in survey.js meldet «Das ist ein Beispiel …», (3) die Seite ist `inert`, (4) in der Terminsuche sind alle `data-act`/`data-change`-Aktionen gesperrt. Am Ende (Fertig, Überspringen, Esc, Klick daneben, Zurück-Taste) werden die Beispieldaten verworfen; man landet wieder in «Mein Konto» › «Einstellungen» mit dem Fokus auf dem Knopf der Einführung.
- Hinweise in «Mein Konto» angepasst («An einer Beispiel-Terminsuche …», «An einer Beispiel-Umfrage …», Dashboard «… mit Beispielinhalten»). Entfallen: Teil 2 an der neuesten eigenen Terminsuche/Umfrage (2.115.0) und die zugehörigen Hinweise «sobald du … erstellt hast».
- Technik: neues Skript `tour-demo.js` (Asset `com_terminsuche.tourdemo`, nach `tour.js`, vor dem App-Skript), `tour.js` mit Option `badge`, Übergabe `back` für die Rückkehr von der Terminsuche-Seite. Styles `.tour-meta`, `.tour-badge`, `.demo-band`, `.acc-demo-pill` in `common.css` (Dunkel von Hand im Tour-Abschnitt).
- BACKWARD COMPATIBILITY: keine Änderung an Umfragen, Antworten, Links, API, Tresor oder Speicherformaten. Ohne `tour-demo.js` (Cache) sind die Einführungen «Terminsuche/Umfrage» ausgeblendet und die Dashboard-Einführung läuft wie bisher am echten Dashboard. Plugin unverändert.
- Dateien: `tour-demo.js` (neu), `tour.js`, `survey.js`, `termin.js`, `common.css`, `survey.*.json`, `termin.*.json`, `joomla.asset.json`, `AppView.php`, Manifeste.

## 2.115.2

- **Einführung «Umfrage auswerten»: Verteiler-Abgleich** (Wunsch des Nutzers). Hat die Umfrage eine Frage «E-Mail-Adresse» (nur dann gibt es den Reiter), folgt nach «Auswertung» der eigene Schritt **«Verteiler-Abgleich»**: Liste per Excel, CSV oder Einfügen abgleichen, sehen, wer noch nicht geantwortet hat, gezielt erinnern (Premium). Ohne E-Mail-Frage nennt der Schritt «Auswertung» den Reiter in einem Zusatzsatz, damit die Funktion nicht untergeht.
- **«Einführungen / Hilfe»**: Überschrift des Abschnitts in «Mein Konto» (CH «Iiführige / Hilf», FR «Présentations / Aide», IT «Introduzioni / Aiuto», EN «Introductions / Help»). Die Verweise in den Hinweistexten («Mein Konto» › …) sind angepasst.
- tour.js: Schritte mit `optional:true` werden schon beim Start weggelassen, wenn ihr Ziel nicht sichtbar ist. So stimmt «Schritt n von m» (Verteiler-Abgleich; «Termin festlegen» bei Terminsuchen ohne Datum).
- Dateien: `tour.js`, `survey.js`, `termin.js`, `survey.*.json`, `termin.*.json`, Manifeste. Daten, API und Links unverändert.

## 2.115.1

- **Korrekturen aus dem Test auf dem Testserver** (Einführungen 2.115.0):
  - Terminsuche, Auswertung, Schritt «Beenden oder löschen»: Hervorgehoben werden nur noch die zwei Knöpfe «Umfrage beenden» und «Umfrage löschen». Vorher war es der ganze Admin-Bereich (über 1000 px hoch); die Knöpfe lagen dabei ausserhalb des Bildschirms.
  - Schrittangabe («Schritt n von m») jetzt in gedämpfter Schriftfarbe statt in der Akzentfarbe. Mit hellen Organisationsfarben (z. B. Grün) war sie kaum lesbar.
  - Knopf «Weiter zur Auswertung» heisst jetzt «Zur Auswertung» (CH «Zur Uswärtig», FR «Vers l’évaluation», IT «Alla valutazione», EN «To the results»), und die Knöpfe der Sprechblase brechen nicht mehr um.
  - Umfrage, Auswertung, Schritt 1: Der Text nennt nur noch die Zahl der Antworten. Hervorgehoben ist nur die Zahl; den Status zeigt der Schritt nicht.
- Dateien: `termin.js`, `survey.js`, `common.css`, `survey.*.json`, `termin.*.json`, Manifeste. Daten, API und Links unverändert.

## 2.115.0

- **Neu: Einführungen «Terminsuche erstellen und auswerten» und «Umfrage erstellen und auswerten»** im gleichen Stil wie die Dashboard-Einführung (Spotlight-Tour, tour.js). Nur freiwillig: «Mein Konto» › Abschnitt «Einführungen» (vorher «Einführung») mit drei Einträgen: Dashboard · Terminsuche · Umfrage. Kein automatischer Start, kein Vermerk im Tresor.
- **Zwei Teile je Tour** (Entscheid des Nutzers): Teil 1 am echten Editor, Teil 2 («Weiter zur Auswertung») an der **neuesten eigenen** Terminsuche bzw. Umfrage aus dem Konto (Entscheid des Nutzers). Ohne eigene endet Teil 1 mit «Fertig» und dem Hinweis, dass die Auswertung später über «Mein Konto» › «Einführungen» gezeigt wird.
  - Terminsuche Teil 1 (5 Schritte): Titel/Beschreibung · Art der Abstimmung · Termine vorschlagen · Automatische Löschung · Erstellen. Teil 2 (bis 5): Teilnehmer-Link teilen · Alle Antworten (Tabelle/Summen) · Termin festlegen (nur wenn vorhanden) · Filtern und exportieren · Beenden oder löschen.
  - Umfrage Teil 1 (4): Titel/Beschreibung · Fragen hinzufügen · Automatische Löschung · Vorschau und erstellen. Teil 2 (5): Antworten auf einen Blick · Teilnehmer-Link teilen · Auswertung (Übersicht/Einzelne Antworten) · Exportieren · Schliessen oder löschen.
- **Seitenwechsel ohne Geheimnisse:** `TSU_TOUR.handoff` übergibt nur Art/Teil/ID im sessionStorage dieses Tabs (10 Minuten gültig, beim Lesen gelöscht). Den Admin-Link der Terminsuche holt die Terminsuche-Seite selbst aus dem Konto-Tresor (wie das Dashboard). Normales Öffnen von Editor oder Auswertung startet nie eine Einführung.
- Technik: `tour.js` jetzt auf beiden Werkzeug-Seiten geladen (AppView); Tour-Styles von `survey.css` nach `common.css` verschoben (Hell + Dunkel von Hand nach DARK-END, Schrift erbt von der Seite). `survey.js`: `surveyTourCreate/Eval/Resume`, Knöpfe `#btnTourTermin`/`#btnTourSurvey`. `termin.js`: `terminTourCreate/Eval/Resume/GoEval`.
- BACKWARD COMPATIBILITY: IDs aus 2.114.0 bleiben (`#tourBox`, `#btnTourStart`); Editor, Auswertung, Daten, API und Links unverändert. Ohne tour.js (Cache) kein Abschnitt in «Mein Konto».
- Texte DE, CH, FR, IT, EN (survey/termin).
- Dateien: `tour.js`, `survey.js`, `termin.js`, `common.css`, `survey.css`, `survey.*.json`, `termin.*.json`, `tmpl/survey/default.php`, `AppView.php`, `joomla.asset.json`, Manifeste. Plugin unverändert (2.15.13).

## 2.114.0

- **Neu: Einführung im Dashboard** (Variante A «Spotlight-Tour» aus drei Entwürfen, Entscheid des Nutzers). 4 kurze Schritte am echten Dashboard: (1) «+ Neue Terminsuche / + Neue Umfrage», (2) Liste «Letzte Umfragen und Terminsuchen» (mit Organisation inkl. «Nur ich»/«Team»), (3) Reiter «Organisation» (Team-Ablage bzw. Beitrittscode/eigene Organisation), (4) Reiter «Mein Konto». Die Seite wird abgedunkelt, das Element hervorgehoben, daneben eine Sprechblase mit «Schritt n von 4», Punkten, «Zurück», «Weiter»/«Fertig», «Überspringen» und ✕.
- **Jederzeit beenden:** «Überspringen», ✕, Esc oder Klick neben die Einführung. Ein Klick auf das hervorgehobene Element wird abgefangen (keine Navigation mitten in der Einführung). Tastatur: Fokus startet auf «Weiter», bleibt in der Sprechblase (Tab-Falle), Pfeil links/rechts blättern; danach kehrt der Fokus zurück. Schrittwechsel werden für Screenreader angesagt (`role="dialog"`, `aria-modal`, `aria-live`).
- **Wann automatisch:** Nur einmal und nur bei leeren Konten (keine gespeicherten Umfragen/Terminsuchen), die die Einführung noch nicht abgeschlossen oder übersprungen haben (Entscheid des Nutzers). Nicht bei Einladungen, `#mfa`/`#org=`/`#join=` oder offenem Dialog. Bestehende Konten mit Einträgen werden nicht gestört.
- **Wiederholbar:** Reiter «Mein Konto» › neuer Abschnitt «Einführung» › «Einführung starten». Danach zurück in «Mein Konto», Fokus auf dem Knopf.
- **Vermerk verschlüsselt im Konto** (Entscheid des Nutzers): additives Tresorfeld `tour` (Ganzzahl, aktuell 1) im Konto-Tresor, kein Cookie, kein localStorage, der Server sieht es nicht. Gilt auf allen Geräten.
- Technik: neue Datei `tour.js` (`TSU_TOUR.start/stop/active`, kennt keine Inhalte), Schritte/Texte/Speichern in `survey.js` (`tourAuto`, `tourStart`, `tourMark`, `cleanTour`). Abdunkeln über den Schatten des Rahmens (kein Filter, kein backdrop-filter), nur Einblenden (opacity), bei «Bewegung reduzieren» ohne. Sprechblase am Ende von `<body>`, nur `position:fixed` – keine Abhängigkeit von `<dialog>` oder Blink/WebKit-Eigenheiten. Druck: ausgeblendet.
- BACKWARD COMPATIBILITY: Tresore ohne `tour` gelten als «noch nie gesehen». `termin.js` und `premium.js` behalten unbekannte Tresorfelder bereits; ein noch zwischengespeichertes `survey.js` ≤ 2.113 lässt `tour` beim nächsten Speichern weg (Folge höchstens: Einführung erscheint bei einem weiterhin leeren Konto ein zweites Mal). Ohne `tour.js` (Cache) keine Einführung und kein Abschnitt in «Mein Konto». API, Datenbank, Verschlüsselung der Umfragen und Links unverändert.
- Texte DE, CH, FR, IT, EN. Dunkel-Regeln von Hand im Abschnitt nach DARK-END von `survey.css`.
- Dateien: `tour.js` (neu), `survey.js`, `survey.css`, `survey.{de,ch,fr,it,en}.json`, `tmpl/survey/default.php`, `AppView.php`, `joomla.asset.json`, Manifeste. Plugin unverändert (2.15.13).

## 2.113.0

- **Neu: Sichtbarkeit im Dashboard** (Reiter «Umfragen», Liste «Letzte Umfragen und Terminsuchen»; Variante A aus den drei Entwürfen, Entscheid des Nutzers). Jeder Eintrag zeigt vor dem Datum ein Abzeichen: **«Nur ich»** (Schloss, neutral grau) oder **«Team …»** (Personen-Symbol, Teamname), eingefärbt in der Farbe des Teams bzw. der Organisation. Fehlt eine Farbe, gilt Türkis. Liegt ein Eintrag in mehr als zwei Teams, folgt «+n». Darüber stehen die Filter **Alle · Nur ich · Team** mit Anzahl (Wahl nur im Speicher, beim Abmelden zurückgesetzt).
- **Lesbarkeit der Teamfarbe:** Fläche = Teamfarbe stark aufgehellt (hell) bzw. abgedunkelt (dunkel); die Schrift wird so lange Richtung Schwarz bzw. Weiss gemischt, bis der Kontrast mindestens 4.8:1 beträgt (WCAG AA 4.5:1 mit Reserve). Der Rand wird nachgeschärft, wenn er sich sonst nicht von der Karte abhebt (z. B. Teamfarbe Weiss/Schwarz). Bedeutung nie nur über Farbe: immer Symbol und Text.
- **Erklärung per Klick, Tippen oder Enter** auf dem Abzeichen (kein Hover-Tooltip): «Nur ich» = liegt in keiner Team-Ablage dieses Kontos, im Dashboard sieht nur die Person den Eintrag; **wer den Link hat, kommt trotzdem an die Umfrage**. «Team …» = alle Mitglieder dieses Teams sehen den Eintrag. `aria-expanded`/`aria-controls`, Fokusring, Tippfläche erweitert.
- **Konten ohne Organisation sehen keine Änderung** (Markup der Liste nachweislich byte-gleich wie 2.112.0). Kein falsches «Nur ich»: Sind nicht alle Team-Ablagen des Kontos lesbar (Team-Schlüssel fehlt, 2FA-Pflicht) oder gehört das Konto mehreren Organisationen an (geladen ist nur die gewählte), erscheinen nur die sicheren Team-Abzeichen, ohne «Nur ich» und ohne diesen Filter.
- Technik: `org.js` liefert neu `TSU_ORG.visIndex()` (rein lesend aus den bereits im Browser entschlüsselten Team-Tresoren; Treffer nur bei gleicher Umfrage-ID **und** gleichem Schlüssel) und meldet geänderte Team-Daten mit dem Ereignis `tsu-org-data`. `survey.js`: Liste in eigene Funktion `renderAccList()` ausgelagert, Abzeichen, Filter, Farbberechnung. Kein Serveraufruf, kein neues Datenfeld, keine Änderung an Verschlüsselung, API, Datenbank oder Links.
- BACKWARD COMPATIBILITY: Reihenfolge (neueste zuerst), Admin-Links, ganze Karte anklickbar, «Aus Liste entfernen» unverändert. Ein noch zwischengespeichertes älteres `org.js` liefert keinen Index → keine Abzeichen, sonst wie bisher. Dunkel-Regeln von Hand im neuen Abschnitt nach DARK-END von `survey.css` (Generator nicht im Paket). Druck hell.
- Dateien: `org.js`, `survey.js`, `survey.css`, `survey.{de,ch,fr,it,en}.json`, `tmpl/survey/default.php`, `AppView.php`, `joomla.asset.json`, Manifeste. Plugin unverändert (2.15.13).

## 2.112.0

- **Neu: Tageslimit für neue Umfragen je Client («normal use»-Limit gegen Bilder-Spam).** Der Server sieht verschlüsselte Blöcke und kann Bilder nicht erkennen, deshalb zählt er die Grösse neuer Umfrage-Blöcke (darin liegen Header-Bild, Bildfragen und Logo) je Client und Tag: **kostenlos 20 MB, mit aktiver Premium-Lizenz 500 MB** (Entscheid des Nutzers). Normale Nutzung (Umfragen von wenigen KB bis ca. 1 MB) merkt davon nichts.
- **Eigener Zähler** (`f_create_bytes_day`, `FormApi::CREATE_BUDGET_FREE_DAY` / `CREATE_BUDGET_PRO_DAY`), zählt nur neue Umfragen. Antworten und Konten bleiben im bisherigen gemeinsamen Tagesbudget (100 MB, seit 2.100.0) unberührt. Kostenlose Umfragen zählen zusätzlich wie bisher dort; lizenzierte Umfragen zählen nur im eigenen Budget, sonst wäre ihre Grenze wegen der 100 MB des gemeinsamen Zählers wirkungslos.
- **Premium-Nachweis:** Der Browser sendet den (im Browser als aktiv geprüften) Lizenzschlüssel jetzt bei jedem Erstellen mit (additives Feld `licenseKey`, bisher nur bei langer Aufbewahrung). Der Server prüft ihn selbst; ein fehlender oder ungültiger Schlüssel ist kein Fehler, die Umfrage zählt dann als kostenlos. Der Nachweis für lange Aufbewahrung (402 `license_required`) ist unverändert.
- **Meldung:** Neuer Fehlercode `quota_create` (HTTP 429, mit `Retry-After`). Der Editor zeigt einen verständlichen Text mit Limit und Hinweis (morgen wieder, kleinere Bilder, Premium) statt «Zu viele Anfragen» (DE, CH, FR, IT, EN).
- BACKWARD COMPATIBILITY: Bestehende Umfragen, Antworten, Links und Feldnamen unverändert; Blockgrösse (4 MB), Raten und das gemeinsame Budget unverändert. Ältere Programmstände im Browser zeigen bei `quota_create` die bisherige Meldung «Zu viele Anfragen – bitte kurz warten.» (unbekannter Code fällt auf die allgemeine Meldung zurück).
- Grenzen: Der Zähler gilt je Client-Adresse (Teilen sich viele Personen eine Adresse, z. B. Firmennetz, teilen sie das Budget). Team-/Organisationslizenzen ohne eigenen Lizenzschlüssel im Browser zählen als kostenlos.
- Dateien: `FormApi.php`, `survey.js`, `survey.{fr,it,en}.json`, `joomla.asset.json`, `AppView.php`, Manifeste. Datenbank-Schema, API-Aktionen und Plugin unverändert.

## 2.111.0

- **Reiterwechsel gleiten wie im Team-Bereich** (Wunsch des Nutzers, neue Projektregel `REGEL_Reiterwechsel_gleiten`). Die Unterstreichung der Reiter in der Auswertung (Übersicht · Einzelne Antworten · Verteiler-Abgleich) und bei der Anmeldung (Anmelden · Registrieren · Wiederherstellen) gleitet jetzt zum gewählten Reiter: 320 ms, gleiche Kurve wie Dashboard-Reiter und Segment-Leiste, über die gemeinsame Funktion `TSU_TABS.watch` (common.js). Aussehen unverändert. Keine Bewegung bei «Bewegung reduzieren», schwachen Geräten oder Ruckeln. Fokusmarkierung dieser Reiter wie bei den Dashboard-Reitern (violetter Ring statt Browser-Standard). BACKWARD COMPATIBILITY: ohne `TSU_TABS` unverändert. Der Zwei-Faktor-Dialog ist noch nicht umgestellt (zurückgestellt).
- **Neu: Header-Bild für Umfragen** (wie bei Google/Microsoft Forms, für alle kostenlos). Im Editor über dem Titel: «Header-Bild hinzufügen» → Zuschneide-Dialog (Formate Frei, Banner 4:1, 3:1, 16:9, 1:1, Original). Rahmen verschieben, Ecken und Kanten ziehen (Maus, Finger, Stift), Tastatur (Pfeiltasten verschieben, Umschalt + Pfeiltasten Grösse), Esc bricht ab. Danach «Zuschnitt ändern» (mit dem Original in voller Auflösung, solange die Seite offen ist), «Bild ersetzen», «Entfernen» und eine optionale Bildbeschreibung für Screenreader. Beim Ausfüllen und in der Vorschau steht das Bild über dem Titel (Breite und Höhe vorab gesetzt, kein Springen der Seite).
- **Grösse (Entscheid des Nutzers):** ohne Premium höchstens 300 KB und 1600 px (längste Seite), mit Premium höchstens 1 MB und 2400 px. WebP, wo der Browser es kodieren kann, sonst JPEG (Safari). Die Qualität sinkt stufenweise, danach die Auflösung, bis das Ergebnis passt. Läuft die Lizenz ab, bevor erstellt wird, sperrt «Umfrage erstellen» ein Bild über 300 KB mit dem Hinweis «Auf 300 KB verkleinern».
- **Zero-Knowledge:** Zuschneiden und Verkleinern nur im Browser. Gespeichert wird nur der Ausschnitt, als additives Feld `header` (`{img, w, h, alt?}`) im verschlüsselten Umfrage-Block, wie die Bilder der Bildfragen. Das Original verlässt das Gerät nie. Server, API und Grenzwerte unverändert (Umfrage-Block weiterhin ≤ 4 MB).
- BACKWARD COMPATIBILITY: Umfragen ohne `header` unverändert. Ältere Programmstände ignorieren das Feld (geprüft mit 2.109.0). LEGACY NORMALIZATION: Nur `data:image/(webp|jpeg|png);base64` mit gültigen Massen wird übernommen, alles andere (z. B. SVG, javascript:) wird beim Laden verworfen. Vorlagen und Entwürfe enthalten wie bei Bildfragen kein Header-Bild (Hinweis im Editor). Beim Laden einer Vorlage bleibt ein gewähltes Header-Bild erhalten.
- Gestaltung nach ui-ux-pro-max mit vorhandenen Bausteinen (`.sum-card`, `.pro-note`, `.btn`). Neue Flächen nutzen nur Variablen, darum braucht es in Hell und Dunkel keine DARK-Einträge. Die Bühne des Dialogs ist bewusst immer dunkel. Klickflächen der Griffe 44 px, Fokusringe, `role="radiogroup"` für die Formate, Fokus kehrt zurück. BROWSER-KOMPATIBILITAET: echte Schaltfläche + `input.click()`, Pointer Events mit `setPointerCapture`, `<dialog>`, kein transform an Klickzielen.
- Dateien: `hdrimg.js` (neu), `survey.js`, `survey.css`, `survey.{fr,it,en}.json`, `tmpl/survey/default.php`, `AppView.php`, `joomla.asset.json`. Datenbank, API, Terminsuche und Plugin unverändert.

## 2.110.0

- **Neu: Fragetyp «E-Mail-Adresse» in Umfragen** (Wunsch des Nutzers). Im Editor als eigener Fragetyp wählbar (auch als Nachfrage). Beim Ausfüllen ein E-Mail-Feld (`type="email"`, `autocomplete="email"`) mit derselben Prüfung wie die Konto-Adresse; ungültige Eingaben zeigen «Bitte eine gültige E-Mail-Adresse eingeben.» direkt an der Frage. Frei nutzbar (keine Premium-Sperre).
- BACKWARD COMPATIBILITY: Gespeichert als Kurzantwort mit additivem Zusatzfeld `fmt:'email'` (`{type:'short', fmt:'email'}`). Ein noch geladener älterer Programmstand zeigt die Frage als gewöhnliche Kurzantwort, statt sie zu verwerfen (im Test mit `survey.js` 2.109.0 geprüft). Bestehende Umfragen (ohne `fmt`) bleiben unverändert; unbekannte `fmt`-Werte werden beim Laden entfernt (LEGACY NORMALIZATION). Auswertungs-Kopie für Teilnehmende und persönliche Auswertung enthalten E-Mail-Antworten wie bisher bei Kurzantworten nicht.
- **Neu (Premium): Verteiler-Abgleich** in der Auswertung (Reiter «Verteiler-Abgleich», nur bei Umfragen mit E-Mail-Frage). Verteilerliste als Excel (.xlsx), CSV/Text oder eingefügt (Semikolon; auch Komma, Zeilen, «Name <adresse>»). Ergebnis: «Noch nicht erfasst», «Bereits erfasst» und eingeklappt «In der Umfrage, aber nicht auf der Liste» (Tippfehler/andere Adresse); Gross-/Kleinschreibung egal, Doppelte entfernt, ungültige Einträge gezählt. Erinnerung per «Im Mailprogramm öffnen» (BCC, Betreff und Text mit Teilnehmer-Link) oder «Adressen kopieren»; bei sehr vielen Adressen öffnet das Mailprogramm ohne Empfänger und die Adressen werden kopiert.
- **Zero-Knowledge/Datenschutz (Entscheid des Nutzers):** Die Liste wird nur im Browser verarbeitet, nie an den Server gesendet und nie gespeichert (kein localStorage/Tresor); nach Schliessen/Neuladen ist sie weg. Deutlicher Hinweis «Wird nicht gespeichert» im Bereich. Kein Serverversand, keine neue API-Aktion.
- Umsetzung: neues Modul `maillist.js` (nur auf der Umfragen-Seite geladen). Excel ohne externe Bibliothek (ZIP-Verzeichnis selbst gelesen, Entpacken mit `DecompressionStream('deflate-raw')`: Chromium 103+, Firefox 113+, Safari 16.4+). Altes `.xls` wird erkannt und mit Hinweis abgelehnt. Grenzen: Datei ≤ 10 MB, entpackt ≤ 30 MB je Eintrag/60 MB gesamt, ≤ 10 000 Adressen. BROWSER-KOMPATIBILITAET: Dateiwahl über echte Schaltfläche (kein unsichtbares Overlay-Feld), Kopieren mit Rückfall `execCommand`, kein transform an Klickzielen.
- Premium-Sperre im Browser wie beim Branding (Lizenz, Team oder Organisation; offen, wenn die Premium-Sperre ausgeschaltet ist). Ohne Lizenz: Hinweis mit Link «Premium ansehen», Eingabe gesperrt.
- Gestaltung nach ui-ux-pro-max mit vorhandenen Bausteinen (`.sum-card`, `.part-link`, `.pro-note`, `.stats`): eine Hauptaktion je Bereich, Status als `role="status"`, Fehler als `role="alert"`, Fokus nach dem Abgleich auf «Ergebnis», lange Listen mit «Alle anzeigen». Neue CSS-Regeln nur mit Variablen → Hell/Dunkel ohne neue DARK-Einträge. 5 Sprachen.
- Dateien: `survey.js`, `maillist.js` (neu), `survey.css`, `survey.{fr,it,en}.json`, `tmpl/survey/default.php`, `AppView.php`, `joomla.asset.json`. Datenbank, API, Terminsuche und Plugin unverändert.

## 2.109.0

- **Erstellen-Knopf «schwebt» beim Reiterwechsel** (Wunsch des Nutzers, nach ui-ux-pro-max). Beim Wechsel von «Ablage» zu einem anderen Reiter der Organisation steigt «+ Neu» in einem Bogen nach oben und teilt sich in «+ Neue Terminsuche» und «+ Neue Umfrage»; beim Wechsel zurück schweben die beiden Knöpfe herunter und vereinen sich wieder zu «+ Neu». So ist sichtbar, wo die Erstellen-Funktion auf jeder Seite liegt. 400 ms, gleiche Kurve wie die übrigen Bewegungen; Grösse, Ecken und Beschriftung gehen fliessend über.
- Umsetzung: neue Funktionen `TSU_TABS.fly` / `flyHide` (common.js). Geflogen wird mit Stellvertretern (`.tsu-fly`, aria-hidden, kein Klickziel, über der Seite); die echten Knöpfe bleiben an ihrem Platz und erscheinen bei der Landung. `org.js` merkt sich die Lagen vor dem Neuaufbau und startet den Flug nur direkt nach einem Klick auf einen Reiter der Segment-Leiste (auch Pfeiltasten), nie beim Neuzeichnen im Hintergrund. Das gleitende Öffnen/Schliessen der oberen Knopfzeile (2.108.0) läuft gleichzeitig weiter.
- Kein Flug (nur Ein-/Ausblenden wie 2.108.0) bei «Bewegung reduzieren», schwachen Geräten, erkanntem Ruckeln, ohne «+ Neu» in der Ablage (z. B. keine Berechtigung) und beim Wechsel über die Dashboard-Reiter. BACKWARD COMPATIBILITY: ohne `TSU_TABS.fly` unverändert. BROWSER-KOMPATIBILITAET: kein transform an Klickzielen.
- Nur `common.js`, `org.js`, `common.css`; Daten, API und Datenbank unverändert.

## 2.108.0

- **Dashboard: Seite rutscht nicht mehr seitlich** (gemeldet: «Einstellungen» leicht verschoben gegenüber «Teams»/«Mitglieder»). Ursache: Nur die lange Einstellungsseite war höher als das Fenster; die eingeblendete Bildlaufleiste (15 px) verschmälerte den Platz, die zentrierte Seite rutschte um ca. 7.5 px nach links. Neu bleibt im Dashboard der Platz der Bildlaufleiste reserviert (`scrollbar-gutter: stable`, Klasse `tsu-gutter` am html-Element, gesetzt von `common.js`). Auf dem Testserver nachgemessen: Box in allen vier Reitern an derselben Stelle. Wirkt nur bei sichtbaren Bildlaufleisten (Windows, macOS mit Maus); Chromium 94+, Firefox 97+, Safari 18.2+.
- **«+ Neue Terminsuche» / «+ Neue Umfrage» gleiten ein und aus** (Wunsch des Nutzers, nach ui-ux-pro-max). Beim Wechsel zur Team-Ablage bzw. zurück (auch über die Dashboard-Reiter) blenden die Knöpfe von oben ein bzw. nach oben aus – gleiche Dauer und Kurve wie die Reiter-Markierung (320 ms, `cubic-bezier(.4,0,.2,1)`). Der Inhalt darunter gleitet mit statt zu springen. Neue Funktion `TSU_TABS.reveal` (common.js): Höhe und Deckkraft des Bereichs, Inhalt unten ausgerichtet; Richtungswechsel mitten im Gleiten setzt ab der aktuellen Höhe fort. Kein transform an den Knöpfen (Firefox), keine Bewegung bei «Bewegung reduzieren», schwachen Geräten oder unsichtbarem Bereich; erster Aufbau ohne Animation.
- BACKWARD COMPATIBILITY: Endzustand ist wie bisher das hidden-Attribut; ohne `TSU_TABS.reveal` blendet survey.js sofort ein/aus.
- Nur `common.js`, `survey.js`, `common.css`; Daten, API und Datenbank unverändert.

## 2.107.2

- **Fehler behoben (Nachprüfung auf dem Testserver): Beitrittslink der Einladungsnachricht weiterhin immer auf Deutsch.** Die Korrektur aus 2.107.1 las die Sprach-Adressen über `window.TSU`. `TSU` ist in `survey.js`/`termin.js` aber als `const` deklariert – global erreichbar, jedoch nicht als Eigenschaft von `window`; darum griff der Fallback (deutsche Adresse). Neu liest `org.js` die Konfiguration über `TSU` bzw. den JSON-Block `tsu-config` (neue Hilfsfunktion `tsuCfg`). Gleiches gilt für die Logo-Adresse der Nachricht (vorher zufällig über den Fallback richtig).
- Der lokale Test-Harness bildet jetzt `const TSU` wie auf dem Server nach; mit dem Stand 2.107.1 schlägt er sichtbar fehl (Gegenprobe).
- Nur `org.js`; Daten, API und Datenbank unverändert.

## 2.107.1

- **Fehler behoben (Test auf dem Testserver): Erster Reiterwechsel nach einer Pause glitt nicht.** Die Segment-Leiste der Organisation knüpfte nur an, wenn das letzte Zeichnen weniger als 1.5 s zurücklag; nach längerem Verweilen sprang die Markierung. Die Frist beginnt jetzt beim Klick (Capture-Phase, auch bei Pfeiltasten). Ein Neuzeichnen ohne Klick (z. B. Aktualisierung im Hintergrund) gleitet weiterhin nicht.
- **Fehler behoben (Test auf dem Testserver): Beitrittslink der Einladungsnachricht immer auf Deutsch.** Die Konto-Adresse lautet `/umfragen?mode=account`, nicht `/konto`; das angenommene Muster passte nicht, darum erhielten alle Nachrichtensprachen die deutsche Adresse. Neu stammt die Adresse aus den Sprach-Adressen des Servers (`TSU.routesL`, z. B. `/fr/sondages?mode=account`, `/ch/umfragen?mode=account`; bei mehreren Domains absolut). Fallback wie «Beitrittslink kopieren».
- Nur `common.js` und `org.js`; Daten, API und Datenbank unverändert.

## 2.107.0

- **Organisation: Hauptleiste gleitet** (Wunsch des Nutzers, nach ui-ux-pro-max). In der Segment-Leiste «Ablage · Mitglieder · Teams · Einstellungen» (bzw. «Mein Team» für Team-Admins) gleitet die violette Markierung beim Wechsel zum neuen Reiter – gleiche Dauer und Kurve wie die Tab-Linie und der Rollen-Schalter (320 ms, `cubic-bezier(.4,0,.2,1)`); die Schriftfarbe der beiden beteiligten Reiter wechselt mit. Per Klick und per Pfeiltasten.
- Umsetzung: neue Funktion `TSU_TABS.seg` in `common.js` (nutzt Ruckel-Erkennung und Regeln der Tab-Linie mit). Ein Element in der Grösse der Leiste, sichtbar ist nur der Ausschnitt unter dem gewählten Reiter (`clip-path: inset(… round 10px)`) – so werden unterschiedlich breite Reiter ohne Layout-Animation und ohne verzerrte Ecken angefahren. Die Leiste wird bei jedem Wechsel neu aufgebaut; die Bewegung knüpft nur direkt nach einem Klick (≤ 1.5 s) an die letzte Lage an.
- Keine Bewegung (Markierung springt) bei «Bewegung reduzieren», schwachen Geräten oder erkanntem Ruckeln. BACKWARD COMPATIBILITY: Ohne die neue Funktion (älterer, noch geladener Stand von `common.js`) färbt sich der gewählte Reiter wie bisher selbst. BROWSER-KOMPATIBILITAET: Die Reiter bewegen sich nicht (kein transform an Klickzielen), die Markierung ist kein Klickziel.
- Nur Darstellung (`common.js`, `org.js`, `common.css`, Dunkel-Einträge von Hand für beide Auslöser); Daten, API und Datenbank unverändert. Enthält 2.106.0.

## 2.106.0

- **Neu: Einladungsnachricht zum Beitritt per Code** (Wunsch des Nutzers). Unter Organisation › Einstellungen › Beitritt per Code erstellt «Einladungsnachricht erstellen» eine fertige Nachricht mit terminsuche.ch-Logo, Beitrittslink (Knopf «Beitritt starten»), Beitrittscode und einer Anleitung in vier Schritten – gestaltet wie die Server-Mails. Sprache der Nachricht wählbar (DE/CH/FR/IT/EN, unabhängig von der Oberfläche; der Link führt auf die Kontoseite der gewählten Sprache). «Nachricht kopieren» legt die gestaltete Fassung (HTML) und eine Textfassung in die Zwischenablage, «Im Mailprogramm öffnen» öffnet eine neue E-Mail mit der Textfassung, «Als Text kopieren» für Chats.
- **Zero-Knowledge bleibt (Entscheid des Nutzers):** Die Nachricht entsteht vollständig im Browser und wird vom Admin aus dem eigenen Mailprogramm versendet. Der Beitrittscode ist ein Schlüssel (er entschlüsselt Organisationsname und Anfragen) und gelangt weiterhin nie zum Server; es werden keine Empfängeradressen übermittelt. Kein Serverversand, keine neue API-Aktion.
- **Einstellungen der Organisation neu gegliedert** (Wunsch des Nutzers, nach ui-ux-pro-max): Abschnitte «Allgemein», «Sicherheit», «Beitritt per Code», «Vorgaben für alle Teams», «Gefahrenzone» mit einheitlichen Überschriften, Abständen und Trennlinien. Alles Ein-/Ausschaltbare ist jetzt ein Schieberegler in derselben Zeilenform (Titel und Erklärung links, Schalter rechts): «2FA für alle Mitglieder verlangen» und «Info-Mail bei neuen Anfragen» waren Kontrollkästchen. Ein Hauptknopf je Abschnitt («Code kopieren» ist Nebenaktion), «Organisation löschen» in Warnfarbe.
- Bedienung: Schalter sind echte Schaltflächen (`role="switch"`), per Tastatur und über die Beschriftung umschaltbar, Erklärung per `aria-describedby` verbunden. BROWSER-KOMPATIBILITAET: kein unsichtbares Overlay-Feld, kein `:has()`, kein transform an Klickzielen; Kopieren ohne `ClipboardItem` (ältere Firefox) über die markierte Vorschau.
- Nur Oberfläche (`org.js`, `common.css`): Aktionen, Kennungen (`orgMfaReq`, `orgJoinMail`), gespeicherte Daten, API und Datenbank unverändert; kein SQL-Update. 5 Sprachen, Hell/Dunkel (Vorschau der Nachricht bleibt hell), mobil.

## 2.105.1

- **Sicherheit: Schlüssel-Bindung beim Beitritt per Code** (Ergebnis der Sicherheitsprüfung, vom Nutzer gewählt). Die anfragende Person legt ihren öffentlichen Schlüssel zusätzlich in die mit dem Beitrittscode verschlüsselte Anfrage. Vor der Freigabe vergleicht der Browser des Admins ihn mit dem Schlüssel, den der Server liefert – auch ein manipulierter Server bzw. eine manipulierte Datenbank kann so keinen eigenen Schlüssel unterschieben und an die Teamschlüssel gelangen. Bei Abweichung: Warnung, Pill «Schlüssel verändert», «Freigeben» gesperrt; nach der Freigabe wird erneut geprüft, bevor Teamschlüssel verpackt werden. Anfragen aus 2.105.0 (ohne Schlüssel) zeigen den Hinweis «Ältere Anfrage ohne Schlüsselprüfung» und bleiben freigebbar. Nur Browser-Code, keine Server-/Datenbankänderung. 5 Sprachen.

## 2.105.0

- **Neu: Beitritt per Code mit Freigabe** (Wunsch des Nutzers). Org-Admins schalten unter Organisation › Einstellungen einen Beitrittscode ein (16 Zeichen, im Browser erzeugt, nur verschlüsselt im Organisations-Tresor). Mitarbeitende geben den Code im eigenen Konto unter «Organisation» ein (oder öffnen den Beitrittslink `…/konto#join=CODE`), sehen zur Bestätigung den Namen der Organisation und senden eine Anfrage mit ihrem Namen. Der Org-Admin sieht die Anfrage unter Mitglieder (Filter «Anfragen», Zähler am Reiter, Hinweis in der Ablage) mit Name, Login und Prüfung «Login bestätigt / passt nicht zum Konto», teilt per Rollen-Schalter direkt die Teams zu und gibt frei oder lehnt ab. Anfragende sehen «Anfrage gesendet» und können sie zurückziehen. Neuer Code macht den alten ungültig (offene Anfragen bleiben lesbar), Ausschalten stoppt neue Anfragen. Optional Info-Mail an den Admin (ohne Namen, höchstens alle 10 Minuten; Adresse nur dafür gespeichert).
- **Zero-Knowledge:** Der Server kennt nur den Hash einer aus dem Code abgeleiteten Kennung; Name der Organisation, Name/Login der anfragenden Person und der Org-Name für die Wartekarte liegen verschlüsselt vor. Die Login-Prüfung vergleicht nur «gleich/ungleich», der Login wird dafür nicht gespeichert.
- **Server/Datenbank (additiv):** Update `2.105.0.sql` (Spalten `join_hash`, `join_info`, `join_mail` in `orgs`, `join_note` in `org_members`), neuer Mitgliedsstatus `requested`, Aktionen `org_join_set/info/request/withdraw/decide/check`, Limits (50 offene Anfragen je Organisation, Verfall nach 30 Tagen, Ratenbremsen). Ohne Update meldet der Server «update_required»; alles Bestehende bleibt unverändert.
- 5 Sprachen, Hell/Dunkel, mobil.

## 2.104.4

- **Fehler behoben: Klick auf die Dashboard-Karte tat nichts** (gemeldet vom Nutzer, auf dem Testserver nachvollzogen). Ursache: Beim Drücken setzt eine allgemeine Regel (`html .btn:active{filter:brightness(.93)}`) einen Filter auf den Link «Verwalten». Ein Filter macht das Element zum Bezugsrahmen seines `::after` – die über die Karte gespannte Klickfläche schrumpfte im Moment des Drückens auf die Grösse des Knopfs, das Loslassen landete auf der Karte, der Klick ging ins Leere. Jetzt für den Karten-Link ohne Filter/Transform beim Drücken; die Rückmeldung kommt vom Kartenrahmen. Nur CSS.

## 2.104.3

- **Dashboard › Umfragen: ganze Karte anklickbar** (Wunsch des Nutzers). Ein Klick irgendwo auf eine Terminsuche oder Umfrage öffnet die Verwalten-Seite; der Knopf «Verwalten →» bleibt sichtbar, «Aus Liste entfernen» funktioniert weiter separat. Umsetzung als «Stretched Link» (ein einziger Link je Karte, Tastatur und Screenreader unverändert). Hover: violetter Rahmen und leichter Schatten. Abgelaufene Einträge bleiben ohne Link.
- BROWSER-KOMPATIBILITAET: Beim Antippen der Karte kein Verschieben/Skalieren mehr (Firefox kann sonst Klicks verlieren), stattdessen Rahmenfarbe.
- Kleinigkeit: Ohne Ablaufdatum steht am Ende der Zeile kein «·» mehr.
- Nur Darstellung; Daten, Links und API unverändert.

## 2.104.2

- **Organisation: Rollen-Schalter reagiert sofort und gleitet** (Wunsch des Nutzers). Bisher wechselte die Anzeige erst nach der Serverantwort (gemessen auf dem Testserver ca. 0.6 s, bei «Kein Zugriff» länger). Jetzt bewegt sich die Markierung beim Klick sofort und gleitet wie die Tab-Linie (320 ms, gleiche Kurve) zur neuen Rolle; der Server bestätigt im Hintergrund. Bei Fehler oder Abbruch der Rückfrage gleitet sie zurück. Klicks während einer laufenden Speicherung werden ignoriert. Auch beim Einladen.
- Fokusrahmen im Schalter nur noch bei Tastaturbedienung (nicht nach Mausklick).
- `prefers-reduced-motion`: ohne Animation. Dunkelmodus angepasst. Nur Darstellung; Serveraufrufe, Daten und API unverändert.

## 2.104.1

- **Organisation: verständlichere Rückfrage beim Entfernen** (Wunsch des Nutzers nach dem Testserver-Test). Statt «Der Teamschlüssel wird erneuert; bereits bekannte Umfrage-Links lassen sich nicht zurückrufen» steht jetzt neutral formuliert, was passiert: «{Name} sieht die Ablage dieses Teams danach nicht mehr. Admin-Links, die {Name} bereits kopiert oder gespeichert hat, funktionieren aber weiter – diese lassen sich nicht sperren.» Gleich vereinfacht beim Entfernen aus der Organisation. Alle 5 Sprachen.
- **Einladen:** Beim Abbrechen bzw. Zuklappen werden die vorgemerkten Rollen zurückgesetzt (blieben bisher bis zum nächsten Öffnen gewählt).
- Nur Texte und Bedienzustand; Daten, Verschlüsselung und API unverändert.

## 2.104.0

- **Organisation: Rolle je Team als Segment-Schalter «Kein Zugriff · Mitglied · Team-Admin ★»** (UX-Prüfung mit dem ui-ux-pro-max-Skill, Variante A vom Nutzer gewählt). Ersetzt die zwei Häkchen «Zugriff» + «Team-Admin», bei denen das zweite erst nach dem ersten erschien.
  - Gilt überall gleich: Mitglied › Rolle je Team, Team › Rollen im Team und beim Einladen (vorgemerkte Rolle je Team).
  - Ein Klick setzt die Rolle; Stand auf einen Blick (Team-Admin violett gefüllt). Echte Radio-Knöpfe (Tastatur ←/→, Screenreader «Rolle für …»), Fokus bleibt nach dem Speichern im Schalter. Bis 600 px volle Breite mit Kurzbeschriftungen (Kein · Mitglied · Admin), Ziele ≥ 44 px.
  - «Kein Zugriff» fragt vorher nach (Teamschlüssel wird erneuert); Abbrechen lässt alles unverändert.
  - Ohne Datenbank-Update 2.63.0 nur «Kein Zugriff · Mitglied». Beim Einladen bleiben eingegebene Felder beim Wählen der Rolle erhalten.
  - Gleiche Serveraufrufe (org_team_set über addToTeam/removeFromTeam, org_team_role; Einladung mit Plan wie bisher). Neue Texte DE/CH/FR/IT/EN, Dunkelmodus-Regeln ergänzt. BACKWARD COMPATIBILITY: kein Datenmodell, keine API geändert.

## 2.103.0

- **Organisation: Klick auf den Namen öffnet die Bearbeitung** (Wunsch des Nutzers). Mitglieder- und Teamnamen sind Schalter: ein Klick klappt die Bearbeitung unter der Zeile auf, ein weiterer Klick klappt sie wieder zu (Pfeil ▾/▴, `aria-expanded`). Es ist jeweils nur ein Mitglied bzw. ein Team offen.
  - **Mitglied (aktiv):** Name direkt bearbeiten (Speichern oder Enter), Teams zuweisen inkl. Team-Admin. **Eingeladen:** Name bearbeiten. Eigene Admin-Zeile nicht klickbar.
  - **Team:** Teamname, **Mitglieder im Team** (neu auch von der Team-Seite aus: Häkchen je aktivem Mitglied inkl. Team-Admin) und Vorlage, Logo und Farbe.
  - **Team-Admin-Ansicht:** Klick auf den Teamnamen öffnet Name sowie Vorlage, Logo und Farbe.
  - Menü ⋯: «Teams zuweisen» und «Name ändern» bzw. «Umbenennen» und «Vorlage, Logo und Farbe» sind zu «Bearbeiten» zusammengefasst (öffnet dieselbe Bearbeitung); übrige Aktionen unverändert. Umbenennen ohne Browser-Dialog.
  - Gleiche Serveraufrufe wie bisher (saveOrgVault, renameTeam, addToTeam, removeFromTeam, org_team_role). Neue Texte in DE/CH/FR/IT/EN. BACKWARD COMPATIBILITY: kein Datenmodell, keine API geändert.

## 2.102.1

- **Organisation: Menü ⋯ am Desktop ohne Zeilenumbruch.** Beim Test auf dem Testserver brach «In Ordner verschieben …» im Aufklappmenü um (Mindestbreite 210 px). Jetzt mindestens 230 px und Einträge ohne Umbruch (nur ab 601 px; das Blatt auf dem Handy bleibt unverändert). Nur CSS.

## 2.102.0

- **Organisation: Team-Admin-Ansicht im selben Muster wie «Mitglieder»** (UX-Prüfung mit dem ui-ux-pro-max-Skill, Mockup vom Nutzer freigegeben). Gleiche Rechte, Daten und Serveraufrufe.
  - Reiter heisst «Mein Team» bzw. bei mehreren Teams «Meine Teams» (statt «Team-Verwaltung»).
  - Ein Team zur Zeit: bei mehreren Teams Auswahlfeld oben statt aller Teams untereinander.
  - Kopf mit Teamname, Kennzahlen (Mitglieder, Umfragen), «+ Person einladen» und Menü ⋯ («Umbenennen», «Vorlage, Logo und Farbe» – Tafel klappt erst auf Klick auf).
  - Eine Liste statt «Mitglieder» + «Wartet auf Zuordnung»: Status als Pille (Aktiv, Team-Admin ★, Wartet auf Zuordnung, Eingeladen bis …, Einladung abgelaufen), nächste nötige Aktion direkt («Zum Team hinzufügen», «Neuer Link»), «Aus dem Team entfernen» im ⋯ – wie bisher nur bei normalen Mitgliedern.
  - Einladen erst nach «+ Person einladen», mit sichtbaren Beschriftungen (Name, E-Mail, Sprache) statt nur Platzhaltern; Fokus springt ins erste Feld.
  - Neue Texte in DE/CH/FR/IT/EN. BACKWARD COMPATIBILITY: kein Datenmodell, keine API geändert.

## 2.101.0

- **Organisation: vereinfachte Oberfläche für Handy und Desktop** (UX-Prüfung mit dem ui-ux-pro-max-Skill, Mockup vom Nutzer freigegeben). Reine Darstellung und Bedienung: gleiche Daten, Verschlüsselung, Tresorfelder und API-Aufrufe.
  - **Fehler behoben:** Auf dem Handy (≤ 480 px) waren im Organisationsbereich alle Pillen ausgeblendet (`survey.css` `.pill{display:none}`): Status «Eingeladen»/«Einladung abgelaufen», Art «Terminsuche/Umfrage» und Herkunft der Vorgaben fehlten. Ausserdem erbten die Ordnerzeilen der Team-Ablage 16 px Abstand vom Namensfeld der Organisation (`.org-name`) – ungleiche Abstände, gewählter Ordner zu hoch.
  - **Kopf und Unterreiter:** Name der Organisation mit Kennzahlen (Teams, Mitglieder); Unterreiter als Segment-Leiste, **4 statt 5**: «Ablage · Mitglieder · Teams · Einstellungen» (auf dem Handy Zahnrad für Einstellungen; passt in allen 5 Sprachen auf 390 px). Der Reiter «Vorlagen & Branding» ist aufgeteilt: Vorgaben für alle Teams → Einstellungen, Vorgaben je Team → Teams › ⋯ › «Vorlage, Logo und Farbe». Pfeiltasten wechseln die Reiter.
  - **Ablage:** Team-Wahl als Auswahlfeld (persönliche Reihenfolge bleibt, Umordnen über ⋯ daneben); Ordnerbaum links, auf schmalen Bildschirmen hinter dem Feld «Ordner» eingeklappt, damit die Umfragen direkt sichtbar sind. Eine Zeile je Umfrage (Titel = Öffnen, Art, Ordner, Ablaufdatum) mit Menü ⋯: «In Ordner verschieben …», «Admin-Link kopieren», «Aus dem Team entfernen» (rot, zuletzt, mit Rückfrage). «+ Neu ▾» enthält zusätzlich «Bestehende per Admin-Link hinzufügen» (ersetzt das Formular am Seitenende).
  - **Mitglieder:** «+ Mitglied einladen» oben (öffnet die bisherige Einladung), Filter «Alle · Aktiv · Eingeladen · 2FA fehlt» mit Anzahl, Status farbig, Teams als Chips (★ = Team-Admin), bei abgelaufener Einladung «Neuer Link» direkt; übrige Aktionen im Menü ⋯ (Teams zuweisen, Name ändern, Neuer Link, Per E-Mail senden, 2FA zurücksetzen, Entfernen).
  - **Teams:** «Neues Team» oben, Liste mit Mitgliedern/Umfragen je Team und Menü ⋯.
  - **Menü ⋯:** Desktop als Aufklappmenü, bis 600 px als Blatt von unten (Klickziele ≥ 44 px, Hintergrund schliesst). Tastatur: ↑/↓ im Menü, Escape schliesst und setzt den Fokus zurück.
  - **Logo wählen** als Schaltfläche statt des nativen Dateifelds.
  - Hinweistext «Vorlagen … werden im Konto … verwaltet» (Werkzeuge Terminsuche/Umfrage) auf die neuen Orte angepasst (5 Sprachen). Dunkelmodus-Regeln im DARK-Block von `common.css` ergänzt (von Hand, beide Auslöser).
  - BACKWARD COMPATIBILITY: kein Datenmodell, keine API geändert; ein gemerkter Reiter «brand» öffnet «Einstellungen». Team-Admins (ohne Org-Admin) sehen unverändert «Ablage» und «Team-Verwaltung».

## 2.100.0

- **Sicherheit (Audit mit dem Cloudflare security-audit-skill, Befunde nach Schweregrad behoben).** Alle Änderungen sind additiv; bestehende Umfragen, Formulare, Antworten, Links und Konten funktionieren unverändert (Tests mit neuen und Legacy-Daten).
  - **Formulare/Konten: Datenbudget und Speichergrenze (mittel).** Neue Formulare, Antworten und Konten zählen auf ein Tagesbudget von 100 MB je Client (wie bei den Umfragen, eigener Zähler; Fehler `quota`, im Browser als «Zu viele Anfragen» gemeldet). Die Komponenten-Option «Speichergrenze» gilt jetzt getrennt auch für Formulare, Antworten und Konten: Ist sie erreicht, werden keine neuen Formulare und Konten mehr angelegt; Antworten auf bestehende Formulare und das Speichern bestehender Konten bleiben immer möglich. Der Speicher-Wächter zeigt die neue Messung «Formulare und Konten» an.
  - **Team-Admin kann den Teamschlüssel des Org-Admins und anderer Team-Admins nicht mehr überschreiben** (`org_team_set` add). Der normale Ablauf (neue Person hinzufügen, reguläre Mitglieder) ist unverändert.
  - **Gesperrte Lizenz bleibt gesperrt**, auch wenn eine offene Rechnung bezahlt wird. Die Zahlung wird verbucht und die Laufzeit gesetzt (wirksam nach «Sperre aufheben»), Journal `paid_while_blocked` und Benachrichtigung.
  - **Veraltete Erweiterungsrechnungen (Konten):** Wurde die Lizenz seit dem Angebot verlängert, wird die Rechnung vor einer neuen Online-Zahlung storniert. Eine trotzdem eingehende Zahlung wird verbucht, im Journal (`seats_stale`) markiert und gemeldet.
  - **Abstimmungs- und Antwortgrenzen:** Zuerst greift die Grenze je Client, erst dann der gemeinsame Zähler der Umfrage bzw. des Formulars. Ein einzelner, bereits gebremster Client kann eine Umfrage nicht mehr für alle sperren.
  - **Unlesbare Formular-Antworten bereinigen:** Die Auswertung zeigt einen Hinweis mit Anzahl und der Schaltfläche «Unlesbare Antworten löschen» (mit Rückfrage; lesbare Antworten bleiben). Neue API-Aktion `delete_responses` (additiv, Admin-Token, höchstens 500 IDs je Aufruf). Texte in allen 5 Sprachen.
  - **Konten:** Ein nie bestätigtes E-Mail-Konto wird bei erneuter Registrierung derselben Adresse nur noch ersetzt, wenn es älter als 7 Tage **und** 7 Tage nicht benutzt wurde. Org-Admins werden nie ersetzt. Beim Ersetzen und bei der Bereinigung inaktiver Konten werden Mitgliedschaften in Organisationen entfernt; verwaiste Mitgliedschaften (ohne Konto, nicht Admin) werden aufgeräumt. Org-Admin-Konten bleiben bei der Inaktiv-Bereinigung bestehen.
  - **Offene E-Mail-Änderung verfällt** bei Passwortwechsel, Zurücksetzen und neuem Ersatzschlüssel.
  - **Reset-Mail «Passwort vergessen»:** höchstens 5 je Konto und Tag und 10 je Client und Tag (Antwort unverändert, keine Auskunft über Konten).
  - **Zahlungs-Webhook:** Rückfrage bei Payrexx nur noch für existierende Bestellnummern und mit globalem Budget (300 je Minute).
  - **Verlängerungsrechnungen:** Prüfung und Anlage atomar, damit gleichzeitige Abrechnungsläufe keine doppelte Rechnung erzeugen.
  - **Mail-Links:** Ohne feste `base_url` wird die Ersatzadresse nur für die bekannten Domains (terminsuche.ch, terminsuechi.ch, trouvedate.ch, trovadata.ch, finddate.ch und deren Subdomains) verwendet. Bei fremdem Host wird für diese Anfrage keine Mail versendet.

## 2.99.0

- **Entwürfe: Terminsuchen und Umfragen speichern, später weiterbearbeiten und veröffentlichen.** Neue zweite Schaltfläche «Als Entwurf speichern» direkt neben «Erstellen» (Terminsuche/Abstimmung und Umfrage; auf dem Handy steht «Erstellen» oben bzw. in der fixierten Leiste unten, «Vorschau» und «Entwurf» nebeneinander). Ein Entwurf erzeugt weder Link noch Server-Umfrage; veröffentlicht wird wie gewohnt mit «Erstellen», danach wird der Entwurf automatisch gelöscht. Gespeichert wird mit Konto **verschlüsselt im Konto-Tresor** (neues optionales Tresorfeld «drafts», auf allen Geräten verfügbar), ohne Konto **nur in diesem Browser** (localStorage «tsu_drafts», nie auf dem Server); ein lokaler Entwurf wandert beim erneuten Speichern mit Anmeldung ins Konto. Oberhalb des Formulars erscheint bei vorhandenen Entwürfen eine aufklappbare Liste (Titel, Datum, Speicherort, «Weiterbearbeiten», «Löschen» mit benannter Rückfrage), ein Hinweis nennt den bearbeiteten Entwurf und seinen Speicherort. Im Dashboard («Umfragen») stehen die Entwürfe beider Arten oberhalb der letzten Umfragen; «Weiterbearbeiten» öffnet das passende Werkzeug (Übergabe nur der Entwurfs-ID per sessionStorage). Enthalten: alle Eingaben der Maske (Termine/Optionen/Listeneinträge, Veranstaltungsangaben, Zusatzfragen, Namensfeld, Standort/Dauer, «Vielleicht», Löschfrist; bei Umfragen Fragen inkl. Nachfragen und persönlicher Auswertung, «Auswertung zeigen»). Nicht enthalten: Dateianhang, Logo/Farbe, Bildfragen (zu gross, Hinweis beim Speichern). Grenzen: höchstens 20 Entwürfe, je Entwurf 40 000 Zeichen, im Tresor insgesamt 80 000 Zeichen (Tresor-Limit des Servers 256 KB gilt für alle Tresorinhalte zusammen). Neues Skript `drafts.js` (gemeinsame Logik), Texte in allen 5 Sprachen, Darstellung in Hell und Dunkel über Variablen. BACKWARD COMPATIBILITY: kein Umfrage-Schema, keine API, kein Server-Eintrag geändert; Tresore ohne «drafts» (alle bestehenden Konten) unverändert. Cache-Version der Wörterbücher auf 2.99.0 angehoben, damit neue Texte in FR/IT/EN ankommen.

## 2.98.0

- **Beendete Umfragen: gut sichtbarer Hinweis oberhalb von «Zeilen und Spalten tauschen».** Ist eine Umfrage beendet, steht oberhalb der Tabellen-Schalter ein Hinweiskasten mit Schloss-Symbol, fettem Titel «Diese Umfrage ist beendet.» und der Erklärung, dass sie nur noch angesehen werden kann und Antworten und Änderungen nicht mehr möglich sind. Gilt für alle Umfragetypen (Termin, Freitext, Eintragungsliste); bei laufenden Umfragen bleibt der Bereich unverändert. Bedeutung steht in Symbol und Text (nicht nur in der Farbe), neutrale Violett-Fläche mit Akzentbalken, Dunkel-Entsprechung und Handy-Abstände ergänzt. Neuer Text «closedNote» in allen 5 Sprachen. Reine Darstellung.

## 2.97.0

- **Druckvorschau: Feld «Skalierung» (30–200 %)** unterhalb von «Alles auf 1 Seite». Der Massstab des Blatts lässt sich von Hand einstellen (Standard 100 % = unverändert); die Eingabe wirkt sofort, beim Verlassen des Felds wird ein ungültiger oder leerer Wert korrigiert (leer → 100, sonst auf 30–200 begrenzt). Titelbereich und Tabelle werden skaliert, die Fusszeile mit QR-Code bleibt in Originalgrösse; reicht eine Seite nicht, wird wie bisher in Seiten mit «Seite x von N» aufgeteilt (auf Basis des gewählten Massstabs, die Seitenzahl in der Vorschau passt sich an). Ist «Alles auf 1 Seite» aktiv, ist das Feld gesperrt und zeigt den automatisch berechneten Massstab; nach dem Abwählen gilt wieder der eigene Wert. Neue Texte in allen 5 Sprachen, Dunkel-Entsprechung für das Feld (das Blatt bleibt hell). Reine Darstellung.

## 2.96.0

- **Druckvorschau: neue Option «Alles auf 1 Seite»** (unterhalb von «QR-Code anzeigen», standardmässig aus, wird nicht gespeichert). Statt das Blatt auf mehrere Seiten zu verteilen, wird Titelbereich + Tabelle so verkleinert, dass alles auf eine Seite passt. Für gute Lesbarkeit: zuerst dichtere Zeilen bei unveränderter Schriftgrösse, dann der grösstmögliche Massstab (die Tabelle wird auf die Breite 1/Massstab gelegt, Namen brechen seltener um); die Fusszeile mit Legende und QR-Code bleibt in Originalgrösse, damit der QR-Code scanbar bleibt. Ohne gewähltes Format wird automatisch das Format mit dem grösseren Massstab gewählt (die Format-Schalter zeigen es an); ein gewähltes Format bleibt unverändert. Unter ca. 70 % erscheint ein Hinweis zur kleinen Schrift; ist selbst bei 30 % nicht genug Platz, bleibt der Ausdruck mehrseitig (mit Hinweis). Passt das Blatt ohne Verkleinerung, bleibt es unverändert. Neue Texte in allen 5 Sprachen. Reine Darstellung.

## 2.95.0

- **Druckvorschau/Druck: mehrseitige Blätter mit «Seite x von N».** Passt die Umfrage nicht auf eine Seite, wird das Blatt in echte Seiten zerlegt: auf jeder Seite stehen die Spaltentitel zuoberst, Seite 1 zeigt «Seite 1 von N» im Titelbereich, ab Seite 2 steht in einem kompakten Titelbereich der Umfragetitel mit gut sichtbarer Seitenzahl; Legende, Status und QR-Code stehen auf der letzten Seite. Die Vorschau zeigt die Seiten untereinander. Funktioniert in allen Browsern (auch iOS), da die Seitenzahl nicht über Randfelder erzeugt wird. Einseitige Blätter bleiben unverändert. Neuer Text «Seite {i} von {n}» in allen 5 Sprachen. Reine Darstellung.

## 2.94.3

- **Kompakte Ansicht ab 3 Optionen** (bisher ab 4). Sonst unverändert: nur Handy, nicht bei Freitext-Eingabefeldern und nicht in der gedrehten Ansicht. Reine Darstellung.

## 2.94.2

- **Kompakte Ansicht: Schalter inaktiv mit grauem Standardrahmen** wie die übrigen Schalter («Zeilen und Spalten tauschen», «Druckvorschau»); aktiv weiterhin Rahmen in der Akzentfarbe. Reine Darstellung.

## 2.94.1

- **Kompakte Ansicht: Schalter inaktiv mit schwarzem Rahmen** (im Dunkelmodus weiss, da Schriftfarbe); aktiv weiterhin mit Rahmen in der Akzentfarbe. Reine Darstellung.

## 2.94.0

- **Kompakte Ansicht für die Abstimmungstabelle (nur Handy, nur bei mehr als 3 Optionen).** Neuer Schalter «Kompakte Ansicht» (mit Tabellen-Symbol) vor «Zeilen und Spalten tauschen»; inaktiv ohne Rahmen, aktiv mit violettem Rahmen. Aktiv werden die Optionsspalten auf die Bildschirmbreite gestaucht (bis ca. 6 Optionen ohne Seitwärtsscrollen), die Ja-/Vielleicht-Summen stehen oben, der Hinweistext im Namensfeld entfällt. Der Wechsel wird animiert (Ansicht schrumpft bzw. wächst; bei «Bewegung reduzieren» und sehr grossen Tabellen ohne Animation). Standard ist aus; die Wahl wird nicht gespeichert. Bei «Zeilen und Spalten tauschen» und auf breiten Bildschirmen ist der Schalter ausgeblendet. Alle 5 Sprachen. Reine Darstellung.
- **Druckvorschau:** Schaltfläche mit Druckersymbol; auf dem Handy steht sie unterhalb der Tabelle, auf Desktop unverändert oben.

## 2.93.2

- **iPhone/iPad: Druckblatt bleibt einseitig.** Auf iOS entstand bei kurzen Umfragen eine zweite Seite nur mit Legende und QR-Code, weil die feste Mindesthöhe des Blatts die kleinere iOS-Druckfläche (eigene Ränder, Kopf-/Fusszeile) überschritt. Auf iOS entfällt die Mindesthöhe; die Fusszeile folgt direkt dem Inhalt. Andere Browser unverändert.

## 2.93.1

- **iPhone/iPad: Drucken aus der Druckvorschau zeigt jetzt das Druckblatt.** Der iOS-Druckdialog (Safari und andere iOS-Browser) zeigte bisher die normale Seite statt des Blatts, weil das Blatt beim sofort ausgelösten «afterprint» wieder entfernt wurde. Auf iOS bleibt das Blatt jetzt als Vollbild-Ebene mit Leiste «Schliessen» / «Drucken / Als PDF speichern» stehen (Leiste wird nicht gedruckt). Alle anderen Browser: unverändert. Reine Darstellung/Ablauf, keine Datenänderung.

## 2.93.0

- **Druckvorschau auf dem Hochformat-Handy: Blatt gedreht.** Ist ein Querformat-Blatt einseitig und das Handy im Hochformat, wird die Vorschau um 90° gedreht und füllt die Breite (rund 40 % statt 29 % Massstab, bei vier Terminen); das Vorschaufeld bleibt vollständig sichtbar, die Schalter darunter scrollen. Mehrseitige Blätter, Hochformat-Blätter, Tablets und Desktop bleiben unverändert. Gedruckt wird wie bisher; reine Darstellung der Vorschau.

## 2.92.2

- **Druckvorschau: terminsuche.ch-Wortmarke und Fusszeile.** Oben rechts über der Umfrage steht die Wortmarke «terminsuche.ch» (wie das Logo der Seite); hat die Umfrage ein eigenes Premium-Logo, steht dieses an derselben Stelle. Die Fusszeile des Blatts nennt «terminsuche.ch» statt «terminsuche» (alle Sprachen; der Fusszeilentext der Seite bleibt unverändert). Reine Darstellung.

## 2.92.1

- **Druckvorschau: Vorschau passt immer vollständig in den Dialog.** Das Blatt wird nach Breite und Höhe skaliert, sodass die ganze erste Seite sofort sichtbar ist (inkl. QR-Code und Fussbereich), auch bei niedrigen Fenstern; auf dem Handy steht die Vorschau über den Schaltern. Bei mehreren Seiten wird die erste Seite eingepasst und der Rest durch Scrollen erreicht. Reine Darstellung.

## 2.92.0

- **Neu: Druckvorschau für alle Teilnehmenden.** Unter der Umfrage-Tabelle gibt es die Schaltfläche «Druckvorschau» (auch im Admin-Link). Der Dialog zeigt das Blatt massstäblich und bietet Querformat/Hochformat, «Namen anzeigen» (ohne Namen: nummerierte Zeilen), «Zusatzfragen anzeigen» (nur wenn vorhanden) und «QR-Code anzeigen». Der QR-Code (klein, unten rechts, mit Beschriftung) enthält den Teilnehmerlink und wird im Browser erzeugt (eigener Mini-Encoder, keine Bibliothek, keine externen Dienste); der Admin-Token ist nie enthalten. Ja/Vielleicht/Nein erscheinen als Symbole (auch in Schwarzweiss lesbar), die Best-Option-Hervorhebung steht nur auf der Summenzelle. Gilt für Termin-, Freitext- und Listenumfragen; Premium-Logo und -Farbe werden übernommen. Alle fünf Sprachen, Hell-/Dunkelmodus (nur der Dialog; das Blatt bleibt hell).
- BACKWARD COMPATIBILITY: reine Darstellung; keine Änderung an Datenmodell, API oder bestehenden Umfragen. Der bisherige Admin-Button «PDF / Drucken» bleibt unverändert. Strukturell defekte Stimmen werden einzeln übersprungen.

## 2.91.1

- **Editor: Schalter «Abhängige Zusatzfragen verwenden» neu gestaltet.** Statt eines kleinen Kontrollkästchens eine Karte mit Titel, Kurzerklärung und Schiebeschalter (ganze Fläche klickbar, ≥ 44 px, sichtbarer Fokus, Dunkelmodus, reduzierte Bewegung). Der Schalter steht jetzt oberhalb der Optionen; die beiden Hinweistexte sind in die Karte gewandert. Keine Datenänderung.

## 2.91.0

- **Umfragen: Schalter «Abhängige Zusatzfragen verwenden».** Bei Einfach-, Mehrfachauswahl und Dropdown blendet der Schalter die «↳ Nachfrage»-Buttons ein oder aus. Hat die Frage schon Nachfragen, ist er an und gesperrt. Reiner Editor-Zustand, wird weder gespeichert noch in Vorlagen übernommen.
- **Bereiche.** Pro Option lassen sich Nachfragen mit «+ Bereich» unter einem Namen gruppieren (z. B. «Druckerdetails»); «+ Frage im Bereich» ergänzt den Bereich. Beim Ausfüllen erscheint weiterhin nur die violette Verbindungslinie, ohne Überschrift und Kasten. Der Name erscheint im Editor, in der Auswertung («Nur bei «Drucker» · Bereich «Druckerdetails»») und in Excel/PDF/Antwortenliste («Drucker › Druckerdetails › Fehlerbild»).
- **Nummerierung.** Neue Nachfragen werden nach der Reihenfolge der Optionen eingeordnet, damit 1.1, 1.2 … der Anzeige entspricht.
- **Kompatibilität.** Additives, optionales Feld `grp` (Text, max. 80 Zeichen) an Nachfragen; fehlt es (alle Umfragen bis 2.90.x), ist die Nachfrage eine Einzelfrage. Ungültige Werte werden ignoriert. Keine Änderung an Verschlüsselung, API, Server oder Antwortformat. Texte in DE/CH/FR/IT/EN.

## 2.90.0

- **Umfragen: Nachfragen (abhängige Fragen).** Bei Einfachauswahl, Mehrfachauswahl und Dropdown lässt sich jede Option mit «↳ Nachfrage» um eine oder mehrere zusätzliche Fragen ergänzen (alle Fragetypen ausser Bildauswahl, z. B. langer Text, Zahl oder Auswahl). Beim Ausfüllen erscheinen sie eingerückt direkt unter der gewählten Option (Dropdown: unter dem Feld) und verschwinden wieder, sobald die Option abgewählt wird. Nachfragen können Pflichtfragen sein; die Pflicht gilt nur, solange sie sichtbar sind. Eine Ebene (Nachfragen haben keine eigenen Nachfragen).
- **Editor.** Nachfragen stehen verschachtelt bei ihrer Option und sind als 1.1, 1.2 … nummeriert. Hauptfragen werden samt Nachfragen verschoben, kopiert (mit neuen Verweisen) und gelöscht; beim Löschen einer Option oder beim Wechsel auf einen Fragetyp ohne Nachfragen erfolgt eine Rückfrage. Vorlagen (eigene, Team, Organisation) behalten Nachfragen.
- **Auswertung.** Nachfragen zählen nur bei Antworten, bei denen sie sichtbar waren («n von m» bezieht sich darauf); Karte «Nur bei «Outlook» (Frage 1)». Antwortenliste, Excel und PDF beschriften sie mit «Option › Frage»; nicht sichtbare Nachfragen bleiben leer. Die persönliche Auswertung (Punkte, Quiz, Profil) ignoriert nicht sichtbare Nachfragen, auch im Maximum.
- **Kompatibilität.** Additives Feld `showIf` ({q, o}) an der Frage; fehlt es (alle bisherigen Umfragen und Vorlagen), ist die Frage immer sichtbar. Defekte Verweise werden ignoriert, die Frage erscheint dann normal. Antworten liegen wie bisher unter der Frage-ID; keine Änderung an Verschlüsselung, API, Server oder Antwortformat. Texte in DE/CH/FR/IT/EN.

## 2.89.20

- **Dashboard: Feld «Konto» oben links entfernt.** Das kleine Feld «Konto» direkt unter der Kopfzeile ist nicht mehr sichtbar; der Platz bleibt erhalten, der Abstand zum Kontonamen ist unverändert.
- **Gleitende Tab-Linie.** Die Unterstreichung des gewählten Reiters (Dashboard: Umfragen · Organisation · Mein Konto sowie die Reiter in der Organisation) gleitet beim Wechsel vom zuletzt gewählten zum neuen Reiter. Die Bewegung entfällt (Linie springt), wenn das Gerät die Bewegungsreduktion eingestellt hat, wenig Rechenleistung meldet (höchstens 2 Prozessorkerne bzw. 2 GB) oder die Animation ruckelt oder zu lange dauert; dann wird sofort ans Ziel gesprungen und die Bewegung für diese Sitzung abgeschaltet. Ohne JavaScript bleibt die bisherige Unterstreichung. Auf schmalen Bildschirmen (Organisations-Reiter als Kapseln) ändert sich nichts. Reine Darstellung, keine Daten, keine API.

## 2.89.19

- **Dateinamen der Belege: Belegtyp_Kontoname_Nr.** Heruntergeladene Belege in «Mein Konto → Abrechnung und Belege» heissen z. B. `Rechnung_verein.ch_2026-0012.pdf`, `Quittung_verein.ch_2026-0012.pdf`, `Lizenzbeleg_verein.ch_L-000009.pdf` (Kontoname = Name des angemeldeten Kontos; Sonderzeichen werden zu «-»). Nur der Dateiname ändert sich, nicht der Inhalt. Anhänge/Links in Mails behalten ihre bisherigen Dateinamen.

## 2.89.18

- **Belege (Rechnung, Quittung, Lizenzbeleg): Kopfzeile, Grusszeile, Fusszeile.** Oben ein violettes Band mit Logo und Schriftzug «terminsuche» (wie in den E-Mail-Benachrichtigungen). Unter dem Betrag steht neu «Vielen Dank für Deine Bestellung und Dein entgegengebrachtes Vertrauen in Terminsuche.ch!» (FR/IT/EN übersetzt, CH nutzt DE). Fusszeile: «Terminsuche.ch | FreiLine GmbH | 5420 Ehrendingen | kontakt@terminsuche.ch» (bei Rechnungen mit QR-Zahlteil oberhalb des Zahlteils, sonst am Seitenende). Der bisherige Zeile «Besten Dank für deine Bestellung.» entfällt; Absender-Block und Inhalt rücken um die Bandhöhe nach unten, Empfängeradresse und QR-Zahlteil bleiben an ihrer Stelle. Das Logo ist als Bild im Code eingebettet (keine Bildbibliothek nötig).

## 2.89.17

- **Lizenzbeleg (Betrag 0) für kostenlos ausgestellte Lizenzen.** Manuell ausgestellte Lizenzen (Gratis-, Test-, Partner-, Organisationslizenz) haben bewusst keine Bestellung und keine Rechnung (seit 2.42.0). Neu erzeugt der Server für sie bei Bedarf einen «Lizenzbeleg Nr. L-<Lizenz-Nr.>» im gleichen Layout wie alle Belege (Betrag CHF 0.00, «Kostenlos ausgestellt», Hinweis, dass keine Zahlung geschuldet ist). Er erscheint in «Mein Konto → Abrechnung und Belege» als PDF. Keine Datenbank-Änderung, keine Rechnungsnummer, kein Umsatz-/Export-Eintrag.
- **Laufzeit und Umfang stehen auf allen Belegen** (Rechnung, Quittung, Lizenzbeleg): «Leistungszeitraum: von – bis» (bei unbefristeten Lizenzen «unbefristet») und neu «Lizenzumfang: N Personen». Bei Erweiterungs-Rechnungen (Konten) steht der Umfang weiterhin in der Beschreibung. Texte in DE/FR/IT/EN (CH nutzt DE).

## 2.89.16

- **Reiterleisten im Dashboard scrollen nur waagrecht und nur bei Bedarf.** Die Leisten «Umfragen · Organisation · Mein Konto» und «Team-Ablage · Mitglieder · Teams · …» zeigten bisher einen senkrechten Bildlaufbalken (1 px Überlauf der aktiven Reiter-Linie) und brachen auf schmalen Bildschirmen (≤ 600 px) nach unten um. Neu: kein senkrechtes Scrollen, kein Umbruch; ist die Breite zu klein, erscheint eine immer sichtbare waagrechte Bildlaufleiste (Chromium/Safari: eigene Leiste, Firefox: dünne Standardleiste), bei genügend Breite keine. Reine Darstellung.

## 2.89.15

- **Team-Ablage: Ordnerzeile mit Textfeld direkt im Ordnerbaum.** «+ Ordner», «Unterordner erstellen» und «Ordner umbenennen» zeigen eine Ordnerzeile mit Textfeld (✓ / ✕, Enter, Esc) genau dort im Baum der Ordnerablage, wo der Ordner liegt: neue Unterordner zuerst unter dem Elternordner, neue oberste Ordner zuerst auf oberster Ebene, beim Umbenennen wird die Zeile selbst zum Textfeld. Die in 2.89.14 eingeführte Unterordner-Liste im rechten Bereich entfällt wieder. Kein Browser-Dialog; Datenmodell unverändert. Alle Sprachen, Hell/Dunkel, mobil.

## 2.89.14

- **Dashboard: separater «Abmelden»-Button entfernt.** Abmelden bleibt im Menü bei der E-Mail-Adresse in der Kopfzeile.
- **Team-Ablage: Unterordner zuerst, Benennung direkt im Ordner.** Die Unterordner des gewählten Ordners (auf Team-Ebene die obersten Ordner) stehen über den Einträgen. «Unterordner erstellen», «+ Ordner» und «Ordner umbenennen» öffnen eine Eingabezeile direkt in dieser Liste (Erstellen/Speichern, Abbrechen, Enter, Esc) statt des Browser-Dialogfensters; der Entwurf bleibt bei einer Aktualisierung der Ansicht erhalten. Datenmodell unverändert (Ordner im verschlüsselten Team-Tresor). Alle fünf Sprachen, Hell/Dunkel, mobil.

## 2.89.13

- **Mein Konto: neuer Bereich «Lizenz».** Zeigt Lizenzart, Konten, Gültigkeit und Status sowie den im Konto gespeicherten Lizenzschlüssel (verborgen, mit «Anzeigen» und «Kopieren»). Liegt noch kein Schlüssel im Konto (z. B. bei bereits ausgestelltem Schlüssel), lässt er sich dort eingeben, wird geprüft und verschlüsselt im Konto-Tresor gespeichert; danach erscheinen auch «Abrechnung und Belege». Nutzt das bestehende Tresorfeld «lic» und die bestehende API-Aktion `check`; keine Änderung an Daten oder API. Alle fünf Sprachen, Hell/Dunkel, mobil.

## 2.89.12

- **Dashboard: Reiter «Einstellungen» heisst neu «Mein Konto» und enthält «Abrechnung und Belege».** Konten, in deren verschlüsseltem Konto-Tresor ein Lizenzschlüssel liegt (Pro/Team/Organisation, Admin-Konto), sehen im Reiter eine Liste aller Rechnungen ihrer Lizenz mit Betrag, Datum, Zeitraum und Status. Jede Rechnung und jede Quittung (bei bezahlten Bestellungen, inkl. Zahlungsart und Payrexx-Referenz) lässt sich jederzeit als PDF herunterladen. Alle fünf Sprachen, Hell- und Dunkelmodus, mobil.
- **Neue API-Aktionen `billing` und `doc` (additiv).** Nur POST, Lizenzschlüssel im Body (nie in der Adresse), Rate-Limit, Origin-Prüfung; eine Bestellung ist nur über den Schlüssel ihrer eigenen Lizenz abrufbar, stornierte Bestellungen und unbezahlte Quittungen werden verweigert. Die Antwort enthält keine Rechnungsadresse. Bestehender Rechnungsabruf per Bestellnummer + Token bleibt unverändert.
- **Quittung als neues PDF** (`Invoice::pdf` mit `receipt`): Titel «Quittung Nr.», Bezahlt-am, Zahlungsart, Referenz, ohne Zahlteil. Neue Textschlüssel in LicenseTexts (DE/FR/IT/EN, CH nutzt DE).
- Beleg-Quelle sind die eigenen Bestellungen (keine Live-Abfrage bei Payrexx).

## 2.89.11

- **Dashboard: nur die «Neu»-Buttons stechen in Violett hervor.** «+ Neue Terminsuche», «+ Neue Umfrage» und «+ Neu ▾» bleiben violett. «Verwalten →», «Einladung erstellen», «Team erstellen», «Namen speichern», «+ Ordner» und alle weiteren Buttons im Dashboard erscheinen in den normalen Farben (weiss bzw. im Dunkelmodus schwarz, mit dünner Linie). Gilt für alle Reiter des Dashboards; Buttons ausserhalb des Dashboards (z. B. «Speichern» beim Erstellen einer Umfrage) sind unverändert. Reine Darstellung.

## 2.89.10

- **Dashboard öffnet im Reiter «Organisation» (Team-Ablage).** Konten mit Ordnerablage (Organisation, Pro, Team) landen beim Wechsel ins Dashboard direkt in der Team-Ablage statt bei «Umfragen». Alle anderen Konten starten wie bisher bei «Umfragen»; eine bewusst gewählte Registerkarte bleibt bis zum Abmelden erhalten. Reine Anzeige, keine Änderung an Daten oder API.

## 2.89.9

- **Einheitliche Inhaltsbreite auf allen Seiten, Referenz Startseite.** Die Blöcke stehen jetzt überall auf derselben Breite (bei 1512 px: x=303 bis 1209 = 906 px, ab 900 px Fensterbreite). Angeglichen: Umfragen/Dashboard (vorher 808 px), Terminsuche (968 px), Premium-/Preise-/Funktionen-Seiten (888 px). Die Umfrage-Ansicht (Teilnehmer-/Admin-Link) steht mindestens auf derselben Breite und wächst nur bei breiter Auswertungstabelle (bis zur Fensterbreite). Datenschutz und Impressum bleiben bewusst unverändert.
- Reine Geometrie: Farben, Hell/Dunkel, Funktion, Daten und API unverändert.

## 2.89.8

- **Kopfzeile am Desktop wie auf der Startseite ausgerichtet, auf allen Seiten identisch.** Das Logo steht links bündig mit den Blöcken der Startseite, die Sprachwahl rechts bündig mit deren rechtem Rand (bei 1512 px: Logo ab x=303, Sprachwahl endet bei x=1209). Gilt ab 900 px Breite für die Joomla-Seiten (Startseite, FAQ, Funktionen …), das Dashboard/die Umfragen und die Terminsuche; darunter bleibt der bisherige flexible Seitenrand. Ersetzt die in 2.89.7 gewählten Dashboard-Masse (880 px).
- Reine Geometrie: Farben, Hell/Dunkel, Funktion, Daten und API unverändert.

## 2.89.7

- **Kopfzeile (Logo, Konto-Button, Sprache) steht auf allen Seiten an derselben Stelle.** Referenz ist das Dashboard: Inhaltsbreite 880 px, Seitenrand `clamp(16px,4vw,36px)`, Kopfzeile 75 px hoch. Bisher sass das Logo auf der Startseite (Joomla-Kopfzeile, 1040 px breit) weiter links als im Dashboard, und in der Terminsuche hing die Kopfzeile an der wechselnden Breite des Inhalts. Jetzt: Joomla-Kopfzeile in `common.css` auf dieselben Masse gesetzt (Logo, «Anmelden»-Button und Sprachwahl exakt wie im Dashboard), Terminsuche-Kopfzeile aus dem Inhalts-Container gelöst (`termin.css`, `termin/default.php`), Konto-Button-Innenabstand und Logo-Schrift auf Handy angeglichen.
- Reine Geometrie: Farben, Hell/Dunkel, Funktion, Daten und API unverändert.

## 2.89.6

- **Umfrage/Terminsuche aus der Admin-Ansicht in einem Team-/Ordner ablegen oder verschieben.** In einem angemeldeten Organisationskonto erscheint unter dem Admin-Link (Admin-Ansicht bestehender Umfragen und Terminsuchen; beim Erstellen wie bisher) die Box «Im Team-Bereich speichern» mit Team- und Ordnerwahl. Liegt die Umfrage schon in einem Team, wird der Ort angezeigt und vorgewählt, die Schaltfläche heisst «Verschieben», und beim Wechsel in ein anderes Team wird der alte Eintrag entfernt (kein Duplikat). Die Umfrage selbst, Links und Schlüssel bleiben unverändert.
- **Dashboard: «Meine Umfragen und Terminsuchen» heisst neu «Letzte Umfragen und Terminsuchen»** (fünf Sprachen). Die Liste enthält weiterhin alle Umfragen unsortiert, neueste zuerst.
- **Dashboard-Reiter: Organisation vor Umfragen** für Konten mit Ordnerablage (Organisation, Pro, Team); Gratis-Konten behalten «Umfragen, Organisation, Einstellungen». Vorgewählt bleibt «Umfragen». Reine Anzeige-Reihenfolge, auch für die Tastatursteuerung (Pfeiltasten).
- Keine Änderung an Daten, API, Server oder Plugin.

## 2.89.5

- **Team-Ablage: «+ Neu ▾» und «Vorlage, Logo und Farbe» auf jeder Ebene.** Nicht nur im geöffneten Ordner, sondern auch auf der obersten Stufe («Alle»/Team-Wurzel und «Ohne Ordner») und in allen Unterordnern stehen dieselben beiden Buttons; die grosse Erstellen-Box entfällt vollständig. Auf Team-Ebene öffnet «Vorlage, Logo und Farbe» die Team-Einstellungen (dieselben wie im Tab «Vorlagen & Branding») direkt in der Ablage.
- **Pfad immer sichtbar, Teamname als Start.** Der Pfad steht nun auch auf der obersten Stufe: «Teamname», «Teamname › Ohne Ordner», «Teamname › Ordner › Unterordner». Der Teamname ist anklickbar (zurück zur obersten Stufe); der Eintrag «Alle» im Pfad entfällt.
- Neuer Hinweistext im Menü «+ Neu» auf Team-Ebene («… dieses Teams …») in fünf Sprachen. Keine Änderung an Daten, API oder Server.

## 2.89.4

- **Team-Ablage: Erstellen-Buttons ohne Doppelung.** In der Team-Ablage entfallen oben die globalen Buttons «+ Neue Terminsuche/Umfrage» (auf den Tabs «Umfragen» und «Einstellungen» sowie den anderen Organisations-Tabs bleiben sie). Ohne geöffneten Ordner («Alle», «Ohne Ordner») bleiben die grossen Buttons im Team; im geöffneten Ordner ersetzt der violette Button **«+ Neu ▾»** (Terminumfrage / Umfrage erstellen) die grosse Box. Vorlage, Logo, Farbe und automatische Ablage des Ordners bleiben wirksam.
- **Ordnerbaum:** Der gewählte Ordner ist nur noch umrandet (nicht mehr gefüllt). Unterordner werden nur noch über das Menü «⋯» des Ordners erstellt (kein «+» je Zeile, kein Button «+ Unterordner erstellen» mehr); «+ Ordner» für die oberste Stufe bleibt.
- Fünf Sprachen, Hell-/Dunkelmodus, mobil. Keine Änderung an Daten, API oder Server.

## 2.89.3

- **Team-Ablage: Teams als Liste, Ordner direkt unter dem gewählten Team.** Die Team-Chips entfallen. Jedes Team steht als Zeile mit Name und Anzahl Einträge; das gewählte Team ist aufgeklappt und zeigt seinen Ordnerbaum («+ Ordner», Unterordner, Menü «⋯») direkt darunter, die übrigen Teams stehen eingeklappt darunter. Rechts bleibt der Inhalt unverändert; mobil steht alles untereinander.
- **Reihenfolge der Teams nachträglich änderbar.** Menü «⋯» je Team: «Nach oben», «Nach unten», «An den Anfang» (kein Ziehen nötig, per Tastatur bedienbar, Fokus bleibt auf dem verschobenen Team). Die Reihenfolge gilt nur für das eigene Konto und wird verschlüsselt im Konto-Tresor gespeichert (additives Feld `tord`, je Organisation). Ohne gespeicherte Reihenfolge bleibt alles wie bisher; neue Teams erscheinen hinten, gelöschte werden ignoriert.
- Alle fünf Sprachen, Hell- und Dunkelmodus. Keine Änderung an API, Server oder bestehenden Daten.

## 2.89.2

- **Konto-Menü: einheitliche Farben auf allen Seiten.** «Dashboard» erschien auf der Startseite (Joomla-Seiten) in der Link-Farbe des Templates (lila) bzw. unterstrichen, in den Werkzeugen schwarz. Jetzt überall normale Schrift (Hell: dunkles Schwarz #172033, Dunkel: Weiss), nie unterstrichen, unabhängig von Template-Linkfarben. **«Abmelden» ist überall rot** (Hell #c43d4f, Dunkel #ff8a98), damit es nicht versehentlich angeklickt wird. Geprüft in Chromium auf Umfragen, Terminsuche und einer Website-Seite mit absichtlich lila/unterstrichenen Template-Links (hell und dunkel). Nur CSS/Klasse im Konto-Menü (common.css, common.js), sonst nichts geändert.

## 2.89.1

- **Konto-Ansicht (umfragen?mode=account) als Dashboard mit Tabs.** Rückmeldung aus dem UX-Review: Kernaufgaben und Kontoverwaltung waren vermischt, «Neue Terminsuche/Neue Umfrage» stand ganz unten. Neu: oben die beiden Schaltflächen «+ Neue Terminsuche» / «+ Neue Umfrage», darunter die Tabs **Umfragen** (gespeicherte Umfragen und Terminsuchen; «Bestehende Umfrage oder Terminsuche hinzufügen» eingeklappt), **Organisation** und **Einstellungen** (Kontoart, Zwei-Faktor-Authentifizierung, Passwort, Kontoart-Wechsel, E-Mail-Adresse, Konto löschen, Konto und alle Daten löschen – Inhalt unverändert, nicht mehr eingeklappt). Tabs sind per Tastatur bedienbar (Pfeile, Pos1/Ende). Abmelden und die Warnung «E-Mail-Adresse nicht bestätigt» bleiben oben sichtbar. Ein Einladungslink zu einer Organisation öffnet einmalig den Tab «Organisation»; der Link `#mfa` (Pflicht-2FA-Hinweis) öffnet den Tab «Einstellungen» und springt zur 2FA-Verwaltung.
- **Organisation gegliedert.** Statt der langen Sammelseite «Verwaltung» gibt es für Organisations-Admins die Tabs **Team-Ablage · Mitglieder · Teams · Vorlagen & Branding · Einstellungen**. «Mitglieder»: «Mitglied einladen» steht oben (eingeklappt; offen, solange noch niemand eingeladen ist, und nach dem Einladen), die Team-Zuordnung je Mitglied ist eingeklappt und fasst die Teams in der Kopfzeile zusammen. «Teams»: Liste und «Team erstellen». «Einstellungen»: Name der Organisation, Pflicht-2FA und «Organisation löschen» unter «Gefahrenzone». Mitglieder und Team-Admins sehen weiterhin nur «Team-Ablage» bzw. «Team-Ablage» und «Team-Verwaltung». Auf Mobilgeräten stehen die Mitglieder-Schaltflächen zu zweit nebeneinander statt untereinander; die doppelte Überschrift «Organisation» ist nur noch für Hilfstechnik vorhanden. Der Hinweistext «Erstelle zuerst ein Team unter …» verweist neu auf «Teams».
- **UX-Prüfung (Skill ui-ux-pro-max), direkt umgesetzt:** Dashboard-Tabs passen auf Mobilgeräten ohne Scrollen und haben ≥8 px Abstand; die fünf Organisations-Tabs brechen mobil als Auswahl-Chips um statt horizontal zu scrollen; sichtbarer Fokusring für Tabs und Aufklapp-Titel (innen, wird vom Tab-Streifen nicht abgeschnitten); 8 px Abstand zwischen den Mitglieder-Schaltflächen; `scroll-padding-top` damit die feste Kopfzeile Sprungziele (z. B. `#mfa`) und fokussierte Felder nicht verdeckt.
- **Konto-Menü im Seitenkopf, auf jeder Seite.** Wer angemeldet ist, klickt auf seine E-Mail-Adresse bzw. den Benutzernamen (Website-Seiten, Terminsuche, Umfragen) und erhält ein Menü mit **Dashboard** und **Abmelden** (Kopfzeile «Angemeldet als …»; kleiner Pfeil am Namen). «Abmelden» beendet die Tab-Sitzung auch von der Terminsuche aus (dort gab es bisher keine Abmeldung), setzt Kopf und Werkzeuge zurück und zeigt kurz «Du bist abgemeldet.»; «Dashboard» führt zur bisherigen Konto-Adresse (in den Umfragen ohne Neuladen). Bedienung per Tastatur (Pfeile, Pos1/Ende, Esc gibt den Fokus zurück, Tab schliesst), 44 px hohe Einträge, Hell/Dunkel, 5 Sprachen. Ohne Anmeldung (oder mit Strg/Cmd/Shift-Klick) bleibt der Link «Anmelden» ein normaler Link. Umsetzung in common.js (Ereignis «tsu-logout», von termin.js/survey.js ausgewertet); nur Lesen/Löschen des Sitzungseintrags, kein Netzwerkzugriff. BACKWARD COMPATIBILITY: Ohne Sitzung und ohne JavaScript unverändert.
- **Fix: Namensfeld der Organisation.** Das Feld erbte durch eine gleichnamige CSS-Klasse (`.org-name`) das Layout der Ordner-Einträge und war verzogen; jetzt normal dargestellt.
- Neue Textschlüssel (DE, CH, FR, IT, EN): dashTabForms, dashTabOrg, dashTabSet (Umfragen/Konto), tabMembers, tabTeams, tabOrgSet, mTeamsSum, mNoTeams, dangerH (Organisation); noTeamsAdmin angepasst.
- BACKWARD COMPATIBILITY: Nur Anordnung und Darstellung. Keine Änderung an Datenmodell, Verschlüsselung, API, Datenbank, Links oder Tresoren; alle Element-IDs (accList, orgRoot, mfaRoot, formAddLink, formPw …) bleiben. Der frühere Organisations-Tab «admin» wird auf «Mitglieder» abgebildet. Die Tab-Wahl lebt nur im Speicher, die Adresse bleibt `?mode=account`. Der Organisations-Abgleich (org.js) pausiert bei verstecktem Tab; beim Öffnen des Tabs «Organisation» wird er sofort angestossen. Dunkelmodus: neue Regeln im DARK-Block von common.css (beide Varianten, von Hand analog zur Erzeugung ergänzt).

## 2.88.2

- **Kontaktadresse ersetzt durch Verweis auf das Kontaktformular.** Der Beta-Hinweis auf den Seiten «Terminsuche» und «Umfragen» sowie der Missbrauchshinweis in der Teilnehmeransicht nennen keine Mailadresse mehr, sondern verlinken das Kontaktformular der jeweiligen Sprache (DE/CH; Link aus `links['feedback']`). Meta-Beschreibung der Feedback-Seite (FR/IT/EN) ohne Adresse. Das JSON-LD der Organisation (Plugin 2.15.13) enthält keine Mailadresse mehr, sondern einen `contactPoint` mit der Adresse des Kontaktformulars. Die Adresse steht damit nur noch in Impressum und Datenschutzerklärung (Mails an Kundschaft und Manifest-Metadaten unverändert).
- **Dunkelmodus: Feedback-Formular (Convert Forms).** Beschriftungen hell (#cdc8e6), Felder schwarz mit weisser Schrift (inkl. Auswahlfeld und Sicherheitsfrage), auch gegenüber den seitenspezifischen `#feedback-formular`-Regeln. Hellmodus, Druck, Export unverändert. Neue Regeln im DARK-Block von common.css (beide Varianten).
- BACKWARD COMPATIBILITY: Ein Platzhalter-Link (`href="#"`) nutzt weiterhin den alten, per Skript zusammengesetzten Mail-Weg; Texte und Schlüssel sind unverändert (nur Wortlaut von `betaNotice`, `betaMailLabel`, `abuseNote`). Keine Datenbank-, API- oder Datenmodelländerung.

## 2.88.1

- **Vereinsbestellung: Hinweis zur Bearbeitungsdauer.** Die Texte zur manuellen Freigabe (Hinweis im Bestellformular und Bestätigung nach der Zahlung, DE/CH/FR/IT/EN) nennen neu: Die Freigabe erfolgt normalerweise innerhalb von 24–48 Stunden. Nur Texte, keine Logik- oder Datenänderung.

## 2.88.0

- **Vereinsbestellungen mit manueller Freigabe.** Wer auf «Preise für Vereine» als Verein bestellt, muss **Vereinsnamen** und einen **Nachweis (Link zur Vereinswebseite, zu Statuten oder einem Registereintrag)** angeben. Die Zahlung wird bei Payrexx nur **reserviert** (Kartendaten werden wie bisher nur bei Payrexx eingegeben); es gibt weder Lizenzschlüssel noch Quittung noch Freischaltung. Die Bestellung erscheint im Backend unter «Bestellungen» im neuen Filter **«Prüfung»** (Standardansicht, sobald etwas wartet). Dort: **«Freigeben und belasten»** belastet die Reservation (nur nach bestätigter Belastung wird die Lizenz freigeschaltet, Quittung und Schlüssel gehen per E-Mail) oder **«Ablehnen»** hebt die Reservation auf und sendet auf Wunsch eine Mail, deren Standardtext (in der Sprache der Bestellung) vorher angepasst werden kann. Nicht entschiedene Bestellungen werden nach der Frist (Option «Vereinsbestellung: Frist für die Freigabe», Standard 7 Tage) automatisch geschlossen, die Reservation aufgehoben und die Kundschaft per Mail informiert. Neue Mails (5 Sprachen; CH = Hochdeutsch): Bestelleingang (ohne Schlüssel), Ablehnung, Verfall; Hinweis an die Inhaberin bei Eingang.
- Nur die **erste** Bestellung (Typ «new») mit Vereinsrabatt ist betroffen. Normalbestellungen, Verlängerungen, Konten-Erweiterungen und bestehende Vereinslizenzen laufen unverändert. Wird ein Betrag trotz Reservationswunsch sofort belastet (Zahlungsart ohne Reservation), schaltet das System nie von selbst frei: Die Bestellung wartet im Backend auf die Freigabe (Hinweis, bei Ablehnung Rückerstattung bei Payrexx).
- Ohne aktive Online-Zahlung (Payrexx) kann der Vereinspreis nicht mehr bestellt werden (keine Reservation möglich; Meldung «Der Vereinspreis kann zurzeit nicht online bestellt werden. Bitte melde dich bei uns.»).
- BACKWARD COMPATIBILITY: Keine Datenbankänderung. Neue, additive Felder in den Rechnungsdaten (`clubReview`, `clubName`, `clubProof`) und neue Bestellstatus «review», «rejected», «expired». API-Aktionen und -Felder bleiben; `order_status` liefert wie bisher `status`. Neue Fehlercodes: `bad_clubname`, `bad_clubproof`, `club_unavailable`. Journal: neue Ereignisse club_reserved, club_approved, club_rejected, club_expired, club_paid_early, club_charge_fail.

## 2.87.4

- **Desktop: einheitliche Teilen-Ansicht.** Nach dem Erstellen stehen Link und «Kopieren» wie im Teilnehmer-Link-Feld der Admin-Ansicht nebeneinander, darunter die Zeile WhatsApp / E-Mail / Teilen; der Admin-Link hat «Kopieren» ebenfalls rechts neben dem Link. «Kopieren» beim Teilnehmerlink ist jetzt violett (wie «Link kopieren» in der Admin-Ansicht). Die Mobilansicht bleibt wie bisher (Elemente untereinander). Sonst nichts geändert (BACKWARD COMPATIBILITY).

## 2.87.3

- **Teilen-Buttons auch in der Admin-Ansicht.** Im Feld «Teilnehmer-Link zum Teilen» stehen unter «Link kopieren» jetzt ebenfalls **WhatsApp**, **E-Mail** und **Teilen** (mit Symbolen, wie nach dem Erstellen). Der Text enthält den Umfragetitel; geteilt wird nur der Teilnehmerlink, nie der Admin-Link. Sonst nichts geändert (BACKWARD COMPATIBILITY).

## 2.87.2

- **Teilen mit Umfragetitel.** Der vorbereitete Text lautet jetzt «Bitte nimm an der Umfrage «Titel» teil:» (in allen 5 Sprachen angepasst, Titel in Anführungszeichen). Gilt für WhatsApp, E-Mail (Text) und «Teilen». Ohne Titel bleibt der bisherige Text. Neuer Textschlüssel im Admin-Texteditor: shareMsgT (Platzhalter {t}). Sonst nichts geändert (BACKWARD COMPATIBILITY).

## 2.87.1

- **Teilen-Buttons mit Symbolen.** Vor «Kopieren» (beide Links), «WhatsApp», «E-Mail» und «Teilen» steht jetzt ein passendes Symbol (Umrissicons, Farbe = Textfarbe, Hell/Dunkel automatisch). «Signal / Teilen» heisst nur noch «Teilen» (5 Sprachen). Der WhatsApp-Button ist in WhatsApp-Grün (#25D366, bunte Fläche bleibt im Dunkelmodus unverändert). Sonst nichts geändert (BACKWARD COMPATIBILITY).

## 2.87.0

- **Teilnehmerlink direkt teilen.** Auf der Seite «Deine Umfrage ist bereit» gibt es neben «Kopieren» (Link zum Teilen) die Schaltflächen **WhatsApp**, **E-Mail** und **Signal / Teilen**. WhatsApp öffnet die App über `whatsapp://` (ohne Zwischenserver; öffnet sich nichts, wird der Link kopiert und ein Hinweis gezeigt), E-Mail öffnet das Mailprogramm (`mailto:` mit Betreff und Text), «Signal / Teilen» öffnet das Teilen-Menü des Geräts (dort Signal wählen) und erscheint nur, wo der Browser das kann (nicht z. B. Firefox am Computer). Es wird nur der Teilnehmerlink geteilt, nie der Admin-Link. Texte in 5 Sprachen, neue Textschlüssel im Admin-Texteditor: shareMail, shareMore, shareMsg, shareSubject, shareNoApp.
- Daten, API, Verschlüsselung, Schema unverändert (BACKWARD COMPATIBILITY). Der Schlüssel im Link verlässt den Browser nur über die vom Benutzer gewählte App.

## 2.86.2

- **Fix: «Vielleicht»-Kästchen bei Eintragungslisten.** Beim Umschalten des Listenformats wurde die Sichtbarkeit des Kästchens erst beim nächsten Umschalten der Umfrageart aktualisiert (live gefunden: nach «Teilnahme» blieb es bei den anderen Formaten sichtbar bzw. umgekehrt). Es folgt jetzt sofort dem Format (sichtbar nur bei «Teilnahme»). Sonst nichts geändert (BACKWARD COMPATIBILITY).

## 2.86.1

- **«Verbindliche Antwort verlangen» entfernt, nur noch «Vielleicht» wählbar.** Neue Umfragen haben standardmässig nur Ja und Nein; die dritte (orange) Antwort gibt es nur, wenn ««Vielleicht» als Antwort ermöglichen» angekreuzt ist. Das Kästchen erscheint bei Terminumfragen, Freitext-Umfragen mit Ja/Nein/Vielleicht und bei Eintragungslisten im Format «Teilnahme» (dort steht es für «Noch offen»); bei den übrigen Listenformaten und Freitext-Antworten bleibt es ausgeblendet.
- BACKWARD COMPATIBILITY: Gespeicherte Felder unverändert. `requiredDecision` wird für neue Umfragen aus dem Vielleicht-Kästchen abgeleitet (`!allowMaybe`), bisherige Umfragen und Vorlagen (mit oder ohne `allowMaybe`) verhalten sich wie vorher. Die Textschlüssel requiredDecision/requiredDecisionHint bleiben vorhanden, werden aber nicht mehr angezeigt.

## 2.86.0

- **Neue Terminumfrage: «Verbindliche Antwort verlangen» ist standardmässig angekreuzt, «Vielleicht» ist eine eigene Option.** Neues Kästchen ««Vielleicht» als Antwort ermöglichen» (Standard: aus; Beschreibung: neben Ja und Nein steht zusätzlich die orange Antwort «Vielleicht» zur Verfügung). Ohne Häkchen gibt es nur Ja und Nein. Das Kästchen erscheint nur bei Terminumfragen und Freitext-Umfragen mit Ja/Nein/Vielleicht, nicht bei Eintragungslisten und Freitext-Antworten. Text zu «Verbindliche Antwort verlangen» in allen 5 Sprachen angepasst; neue Meldung, wenn bei aktivem «Vielleicht» eine Option unbeantwortet ist.
- BACKWARD COMPATIBILITY: Neues additives Feld `allowMaybe` in der verschlüsselten Umfrage. Fehlt es (alle bisherigen Umfragen und Vorlagen), gilt `!requiredDecision`, d. h. bisherige Umfragen verhalten sich exakt wie vorher. Stimmen, API, Verschlüsselung, Schema-Version unverändert. Zusätzliche Textschlüssel im Admin-Texteditor: allowMaybe, allowMaybeHint, errRequiredDecisionM.

## 2.85.5

- **Cookie «nrid»: Löschen eines bereits vorhandenen Cookies nachgebessert** (Plugin 2.15.12). Auf dem Testserver (2.85.4) blieb ein vor dem Update gesetztes «nrid» im Browser bestehen; der Lösch-Header traf es nicht (vermutlich anderes Domain-Attribut). Der Lösch-Header wird jetzt zusätzlich mit `Domain=<Host>` und `Domain=.<Host>` gesendet. Neu gesetzt wird «nrid» seit 2.85.4 nicht mehr (im frischen Browser: bei jedem Absenden neue Besucher-ID, kein dauerhaftes Cookie). Sonst nichts geändert (BACKWARD COMPATIBILITY).

## 2.85.4

- **Cookie «nrid» des Feedback-Formulars unterdrückt.** Convert Forms setzt beim Absenden das Cookie «nrid» (zufällige Besucher-ID, ca. 2.8 Jahre). Das Formular beendet seine Antwort selbst, bevor der bisherige Cookie-Wächter läuft; das System-Plugin (2.15.11) entfernt «nrid» deshalb jetzt über einen PHP-Header-Rückruf unmittelbar vor dem Senden der Header (nur «nrid», andere Cookies bleiben unberührt). Ein bereits vorhandenes «nrid» wird beim nächsten Besuch gelöscht. Neuer Plugin-Parameter «Convert-Forms-Cookie entfernen» (Standard: Ja).
- Formular, Einträge und Mailbenachrichtigung unverändert (BACKWARD COMPATIBILITY); die Besucher-ID im Eintrag ist nicht mehr dauerhaft einem Browser zugeordnet. Komponente, Daten, API, Verschlüsselung, Schema unverändert.

## 2.85.3

- **Firefox: Datums-Schaltfläche beim Erstellen der Terminsuche geht wieder.** Der Klick auf das Kalender-Symbol öffnete in Firefox je nach Version keinen Kalender (unsichtbares Datumsfeld + `showPicker()`). In Firefox ist das Symbol jetzt eine echte Schaltfläche mit eigenem Monatskalender (Wochenbeginn Montag, Monats-/Wochentagsnamen in der gewählten Sprache, Heute-Markierung, Hell/Dunkel, Escape/Aussenklick schliesst, Tastatur bedienbar). Das Datum wird im Format TT.MM.JJJJ ins Textfeld übernommen; Eingabe per Tastatur unverändert.
- Chromium und Safari: unverändert (natives Verhalten). Daten, API, Verschlüsselung, Schema unverändert (BACKWARD COMPATIBILITY).

## 2.85.2

- **Dunkelmodus: FAQ-Seite lesbar.** Die Frage-Kästen (`.tsd details`) waren weiss mit weisser Schrift; jetzt schwarz mit weisser Schrift und violettem Rand (gilt auch für andere Seiten mit demselben Aufbau). Symbol-Kacheln der Funktionen-Seite (`.tsd-ico`) ebenfalls dunkel getönt.
- BACKWARD COMPATIBILITY: nur CSS (Dunkelmodus-Block in `common.css`), Hellmodus unverändert.

## 2.85.1

- **Dunkelmodus auf Joomla-/Page-Builder-Seiten korrigiert** (Startseite u. a.): dunkler Seiten- und Kopfhintergrund, schwarze Karten, Badges, Login-Schaltfläche, Hinweiskästen (Server/Beta), Konto-Kachel samt Symbol; das Logo wird im Dunkelmodus per CSS-Filter aufgehellt. Die Regeln stehen im Abschnitt `DARK-BEGIN … DARK-END` von `common.css`.
- BACKWARD COMPATIBILITY: nur CSS, keine Änderung an Daten, API, Texten; Hellmodus unverändert.

## 2.85.0

- **Dunkelmodus für die ganze Oberfläche.** Dunkelvioletter Seitenhintergrund, alle bisher weissen Flächen (Karten, Tabellen, Eingabefelder, Menüs, Schaltflächen) schwarz bzw. dunkelviolett mit weisser Schrift; blasse Hinweisflächen (grün/gelb/rot) dunkel in gleicher Farbrichtung; bunte Flächen (Akzent-Schaltflächen, Hero, Schild, Farbbalken, Ja/Vielleicht/Nein-Zeichen) unverändert. Formularelemente und Scrollleisten folgen über `color-scheme`.
- **Auslösung:** automatisch über die Browser-Einstellung (`prefers-color-scheme`) und per Auswahlfeld **«Darstellung: Automatisch (Browser) / Hell / Dunkel»** in der Fusszeile (DE, CH, FR, IT, EN). Die Wahl steht nur im `localStorage` dieses Browsers (`tsu_theme`), kein Cookie, keine Serverübertragung; bei gesperrtem Speicher gilt sie nur für die aktuelle Seite.
- Neues kleines Skript `theme-init.js` (im Kopf, ohne `defer`, vereinbar mit `script-src 'self'`) wendet eine gewählte Darstellung vor dem ersten Zeichnen an (kein Aufblitzen). Neue Meta-Angabe `color-scheme`.
- Die Dunkel-Regeln sind in `common.css`, `survey.css`, `termin.css`, `premium.css` je am Dateiende (Abschnitt `DARK-BEGIN … DARK-END`) und gelten nur auf dem Bildschirm – **Druck/PDF/Excel bleiben hell**.
- **Hinweis:** Seiten, die vom Joomla-Template und Page Builder stammen (Funktionen, Anleitung, Rechtsseiten), erhalten die Dunkel-Regeln der Komponente; Kopf-/Menübereiche des Templates liegen ausserhalb dieses Pakets.
- BACKWARD COMPATIBILITY: keine Änderung an Daten, API, Verschlüsselung, Texten; Hellmodus unverändert.

## 2.84.0

- **Firefox-Optimierung (auch Firefox-Forks wie LibreWolf, Waterfox, Tor Browser).** Gezielte, rein visuelle Anpassungen nur für Gecko-Browser; alle anderen Browser unverändert:
  - **Kopfzeile:** statt `backdrop-filter: blur()` (wird in Firefox bei animiertem Hintergrund bei jedem Bild neu berechnet) eine fast deckende Fläche – gleiches Aussehen, spürbar flüssigeres Scrollen.
  - **Hintergrund-Punkte (Canvas):** in Firefox höchstens 30 Bilder pro Sekunde und höchstens 40 statt 70 Punkte.
  - **Datenschutz-Hero (Impressum/Datenschutz) und 404-Seite:** keine Streifen-Welle bzw. kein animierter Schatten-Filter mehr (Firefox zeichnet das auf dem Hauptthread neu); Schweben, Ringe und Glühen bleiben.
  - **Auswertungstabelle:** kleinerer Schatten und dünne, passend gefärbte Scrollleiste.
  - **Schaltflächen:** kein gepunkteter Innenrahmen mehr beim Fokussieren (Firefox-Eigenheit).
  - Bereits in 2.83.2: «Zeilen und Spalten tauschen» ohne aufwendige Animation in Firefox.
- Geprüft: CSS/JS-Syntax, bestehende Regressionstests. **Nicht in Firefox gemessen** (nicht verfügbar in der Testumgebung) – Wirkung bitte auf dem Testserver in Firefox bestätigen.
- BACKWARD COMPATIBILITY: keine Änderung an Daten, API, Verschlüsselung, Texten oder Layout; `prefers-reduced-motion` weiterhin respektiert.

## 2.83.2

- **Firefox: «Zeilen und Spalten tauschen» ruckelt nicht mehr.** Die Dreh-Animation (3D-Drehung, Unschärfe und Einzelanimation jeder Tabellenzelle) war in Firefox bei grösseren Tabellen sehr langsam und verursachte lange Wartezeiten. In Firefox und bei Tabellen mit mehr als 150 Zellen blendet die Tabelle jetzt nur kurz aus und ein (ca. 0,2 s). Darstellung, Daten und alle anderen Browser (inkl. Animation bei kleinen Tabellen) unverändert; «Bewegung reduzieren» weiterhin ohne Animation. BROWSER-KOMPATIBILITAET.

## 2.83.1

- **Einladungshinweis deutlich sichtbarer.** Wer einen Einladungslink öffnet, sieht auf der Konto-Seite jetzt eine auffällige Karte (Akzentrahmen, Überschrift, zwei nummerierte Schritte: 1. Konto erstellen bzw. anmelden, 2. «Der Organisation beitreten» anklicken). Das Beitritts-Banner nach der Anmeldung ist ebenfalls hervorgehoben. Texte in 5 Sprachen (DE, CH, FR, IT, EN). Keine Änderung an Daten, API oder Verschlüsselung.

## 2.83.0

- **Team-Zuordnung ohne Admin: Neue Mitglieder sehen ihr Team sofort beim Beitritt.** Bisher konnte nur der Browser eines Admins den Teamschlüssel für das neue Mitglied verpacken – das Mitglied sah sein Team erst, nachdem ein Admin die Seite geöffnet hatte. Jetzt bereitet der Admin die Zuordnung **beim Einladen** vor: Die Teamschlüssel werden im Browser mit einem **Schlüsselteil** verschlüsselt, der nur im Einladungslink steht (4. Teil: `#org=Organisation.Mitglied.Code.Schlüsselteil`). Der Server speichert nur diese verschlüsselten Pakete und kann sie nicht lesen. Beim Beitritt öffnet das neue Mitglied die Pakete mit dem Link, verpackt die Teamschlüssel für den eigenen Schlüssel und der Server trägt die Zuordnung (inkl. vorgesehener Team-Admin-Rolle) sofort ein. Gilt für Einladungen durch Organisations-Admins (Zuordnung beim Einladen) und durch Team-Admins (ihr Team).
- **Zero-Knowledge bleibt:** Der Schlüsselteil gelangt nie zum Server – ausser bei Einladung **per E-Mail**, wo er (wie der Link bisher) einmal kurz für den Versand durch den Server läuft, nicht gespeichert und nicht protokolliert wird. Der Hinweistext beim E-Mail-Feld sagt das (5 Sprachen).
- **Schlüsselwechsel:** Wird ein Mitglied aus einem Team entfernt (neuer Teamschlüssel), verfallen vorbereitete Pakete dieses Teams in offenen Einladungen automatisch. «Neuer Link» erzeugt neue Pakete mit neuem Schlüsselteil; ohne Pakete übernimmt wie bisher ein Admin.
- **Datenbank-Update 2.83.0 nötig** (neue Spalte `org_members.invite_pre`, additiv). Ohne Update verhält sich alles wie bis 2.82.2 (Zuordnung durch einen Admin-Browser); die Nachfrage-Schleife aus 2.82.2 bleibt dafür als Absicherung.
- BACKWARD COMPATIBILITY: Links mit 3 Teilen, bestehende Einladungen und Mitglieder funktionieren unverändert; ältere Browser-Versionen ohne Schlüsselteil treten wie bisher bei. Neue API-Aktion `org_invite_info`; `org_invite`/`org_reinvite` nehmen optional `pre` (und `k` mit E-Mail), `org_join` optional `teams`; `org_state` (Admin) liefert zusätzlich `invitedTeam`.
- Hinweistexte «Zugriff und Rechte» und «Person in Team einladen» angepasst (5 Sprachen), da die Zuordnung nun sofort erfolgt.

## 2.82.2

- **Fehlerbehebung: Die Team-Ablage erscheint nach dem Beitritt ohne Neuladen.** Den Teamschlüssel kann nur der Browser eines Admins für das neue Mitglied verpacken (Zero-Knowledge: der Server kennt keine Schlüssel). Bisher geschah das erst, wenn der Admin seine Seite neu öffnete, und das neue Mitglied sah sein Team erst nach einem eigenen Neuladen. Jetzt fragt die offene Organisations-Ansicht (Konto-Seite) alle 12 Sekunden nach, **solange etwas aussteht**: Ein Mitglied ohne Team («wartet auf Zuordnung») sieht Team, Ordner und Vorlagen sofort, sobald die Zuordnung steht; ein Admin mit vorgemerkter Zuordnung (Einladung mit Team) wendet sie an, sobald die Person beigetreten ist – ohne dass er die Seite neu laden muss. Zusätzlich sofortige Prüfung beim Zurückkehren in den Tab. Ohne ausstehende Zuordnung wird nichts zusätzlich abgefragt; höchstens ca. 30 Minuten Dauerabfrage je Tab-Fokus; nie mitten in einer Texteingabe.
- Nur Anzeige-Logik im Browser (`org.js`); Daten, Verschlüsselung, API und Links unverändert (BACKWARD COMPATIBILITY). Grenze: Sind weder Admin noch Team-Admin online, bleibt das Mitglied bis zur nächsten Zuordnung ohne Team.

## 2.82.1

- **Premium-Bestellung, «Konto anlegen»: Schieberegler und Kontoart sind verknüpft.** «Super-sicher» (links) = Konto **mit E-Mail**, «Ultra-sicher» (rechts) = Konto **ohne E-Mail** (Benutzername + Wiederherstellungscode). Wer die Kontoart wechselt, bewegt den Regler; wer den Regler bewegt, wechselt die Kontoart. Der Erklärungstext zu «Ultra-sicher» beschreibt jetzt das Konto ohne E-Mail (alle fünf Sprachen). Bietet der Server keine Komfort-Konten an, bleiben die Kontoarten wie bisher ohne Regler.
- **Seitenkopf:** Nach «Anmelden und weiter» bzw. nach dem Anlegen eines Kontos zeigt der Knopf «Anmelden» im Kopf sofort den Kontonamen (statt erst nach dem nächsten Seitenwechsel). Abwärtskompatibel: ohne Sitzung unverändert.

## 2.82.0

- **Premium-Bestellung: Konto direkt auf /preise anlegen oder anmelden (keine Weiterleitung mehr).**
  - «Bestellen und Konto anlegen»: Unter den Bestellangaben erscheint der Bereich «Konto anlegen» mit Kontoart (**mit E-Mail** = Adresse der Bestellung, **ohne E-Mail** = Benutzername), dem Schieberegler **«Super-sicher ↔ Ultra-sicher»** (nur bei Kontoart mit E-Mail und nur, wenn der Server Komfort-Konten anbietet) sowie Passwort und Wiederholung (mind. 10 Zeichen). Das Konto wird beim Klick auf «Kostenpflichtig bestellen» **zuerst** erstellt (Schlüssel entstehen im Browser, gleiche Kryptografie und Formate wie auf der Konto-Seite); erst danach geht es zur Zahlung. Bei Konten ohne E-Mail muss vorher der Wiederherstellungscode bestätigt werden.
  - «Mit bestehendem Konto bestellen»: Die Anmeldefelder erscheinen sofort; nach erfolgreicher Anmeldung folgt direkt das Bestellformular (E-Mail-Konten übernehmen die Adresse). Konten mit Zwei-Faktor-Schutz werden wie bisher über die Konto-Seite angemeldet und kehren danach zur Bestellung zurück.
  - Nach bestätigter Zahlung wird der Lizenzschlüssel wie in 2.81.0 verschlüsselt im Konto-Tresor abgelegt.
- Passwort und Schlüssel verlassen den Browser nie; Server-API und Datenformate unverändert (BACKWARD COMPATIBILITY). Texte in allen fünf Sprachen, Schieberegler-Darstellung wie auf der Konto-Seite.

## 2.81.0

- **Premium-Bestellung: Auswahl «Ohne Konto bestellen» / «Bestellen und Konto anlegen» / «Mit bestehendem Konto bestellen»** als erster Schritt auf /preise (alle fünf Sprachen). «Ohne Konto» führt unverändert zum bisherigen Formular.
- **Konto anlegen/anmelden mitten in der Bestellung:** Bei den beiden Konto-Wegen öffnet sich die bestehende Konto-Seite (Anmeldung inkl. 2FA, Registrierung **mit oder ohne E-Mail**, Wiederherstellungscode). Ein Hinweis erklärt den Zusammenhang (die E-Mail-Adresse wird für die Zahlung benötigt: Quittung und Lizenzschlüssel kommen per E-Mail). Nach Anmeldung/Registrierung geht es automatisch zurück zur Bestellung (`#bestellen`). Bei einem Konto mit E-Mail wird die Adresse im Bestellformular vorausgefüllt; bei einem Konto ohne E-Mail erscheint der Hinweis, dass sie für die Zahlung trotzdem angegeben werden muss. «Ohne Konto bestellen» ist auf der Konto-Seite jederzeit wählbar.
- **Lizenz wird dem Konto zugeordnet:** Nach bestätigter Zahlung (bzw. bei Rechnung sofort) legt die Seite den Lizenzschlüssel verschlüsselt im Konto-Tresor ab (Feld `lic`, Format wie bisher; der Server erfährt nichts von der Zuordnung). Andere Tresor-Inhalte bleiben unverändert; bei gleichzeitiger Änderung bis zu 3 Versuche; bei Fehler bleibt der Schlüssel sichtbar und ein Hinweis erscheint.
- Technik: Rückkehr über sessionStorage (`tsu_order_ret`, `tsuOrdAcc`, höchstens 30 Minuten, nur Pfade der eigenen Website), Anmeldung weiterhin nur die Tab-Sitzung `tsu_acc_sess`. Server-API unverändert (additiv nur Adresse der Konto-API im Seitenmarkup).

## 2.80.0

- **Zahlung wird sofort aktiv bei Payrexx geprüft, nicht mehr nur per Webhook:** Bisher wurden Freischaltung, Quittung und Lizenzschlüssel-Mail ausschliesslich ausgelöst, wenn Payrexx den Webhook schickte. Kam er nicht oder verspätet, blieb die Bestellung «offen». Jetzt merkt sich der Server beim «Jetzt bezahlen» die Payrexx-Gateway-ID (in `provider_ref` der offenen Bestellung, `gw:ID`), und bei jeder Statusabfrage der Seite (`order_status`, alle 2 s nach der Rückkehr) fragt er das Gateway direkt bei Payrexx ab (`GET Gateway/{id}`, mit API-Schlüssel). Meldet Payrexx «confirmed» mit unserer Bestellnummer, wird sofort freigeschaltet und die Mail mit Quittung und Lizenzschlüssel verschickt (`markPaid`, idempotent: Webhook und Prüfung können sich nicht doppeln). Der Webhook bleibt als zweiter Weg bestehen.
- Sicherheit: Beweis ist allein die Antwort von Payrexx auf die Abfrage mit dem API-Schlüssel (Status «confirmed» und Referenz = Bestellnummer); Eingaben des Browsers entscheiden nichts. Fehler bei der Abfrage werden nur im Server-Log vermerkt, die Seite fragt erneut.

## 2.79.0

- **Nach erfolgreicher Zahlung bei Payrexx springt /preise automatisch zu «Mein Abo»:** Sobald die Zahlung bestätigt ist, wird der Lizenzschlüssel ins Feld von «Mein Abo» eingetragen, das Abo abgerufen und angezeigt, mit Hinweis (neuer Text `paidMy`, DE/CH/FR/IT/EN). Das Schlüsselfeld im darunterliegenden Team-Bereich wird gleich vorbelegt, sodass der Team-Bereich direkt angelegt werden kann. Bei «reduzierte Bewegung» ohne Animation. Schlüssel weiterhin erst nach bestätigter Zahlung.

## 2.78.0

- **«Kostenpflichtig bestellen» führt direkt zur Zahlungsseite von Payrexx** (bei aktiver Online-Zahlung). Keine Zwischenseite mehr: Nach dem Absenden legt der Server die Bestellung an und der Browser wechselt sofort zu Payrexx. Schlüssel und Quittung kommen wie in 2.76.0 erst nach bestätigter Zahlung (Anzeige auf /preise bei Rückkehr, dazu Mail). Bei Abbruch/Fehler oder «Zurück» steht der Zahlungsknopf wieder bereit; falls die Weiterleitung nach 8 s nicht erfolgt, ebenfalls.
- Einleitungstext des Bestellformulars bei Online-Zahlung angepasst (DE/CH/FR/IT/EN, neuer Text `orderLeadPay`); ohne Online-Zahlung unverändert.

## 2.77.1

- **HTML-Vorlage für ALLE automatischen Mails.** Zusätzlich zu den Premium-/Lizenzmails (2.77.0) nutzen jetzt auch Konto-Mails (Bestätigung/Schlüssel, Zurücksetzen, E-Mail-Adresse ändern), Einladungen in Organisation/Team und die Hinweis-Mails (Überwachung, Bestell-Hinweis an dich) die gestaltete Mail mit Kopfzeile, Logo und verlinkter Fusszeile; der Klartext bleibt als Alternative. Zentral über `MailHtml::send()`; Texte, Links, Codes und Ablauf der Mails sind unverändert. Lange Links werden umgebrochen.
- Nicht betroffen: Mails, die Joomla selbst oder Convert Forms versenden (z. B. Joomla-Benutzerkonten, Formular-Benachrichtigungen).

## 2.77.0

- **Infomails zu Premium/Lizenz als HTML-Mail.** Bestell-, Zahlungs-/Quittungs-, Verlängerungs-, Erweiterungs-, Lizenz- und Schlüssel-Mails erscheinen jetzt gestaltet: Kopfzeile mit Logo und Wortmarke, gut lesbarer Text, hervorgehobener Lizenzschlüssel, Zahlungs- und Rechnungslinks als Links, Fusszeile mit verlinktem Logo (Link auf terminsuche.ch). Der bisherige Klartext bleibt als Alternative im selben Mail (multipart/alternative). Neue Klassen `MailHtml`, `HtmlMailer` (additiv); `ConfigMailer` und `JoomlaMailer` können HTML senden. Andere Mails (Konto, Formulare, Hinweis an dich) bleiben Klartext.
- Das Logo wird als Bild von terminsuche.ch geladen (`/media/com_terminsuche/images/icon-192.png`, mit Alternativtext); die Wortmarke ist Text und erscheint auch bei blockierten Bildern.
- Bei «QR-Rechnung aktiv = Nein» enthalten die Zahlungsmails keinen Hinweis mehr auf die Überweisung mit QR-Zahlteil.

## 2.76.0

- **Online-Zahlung: Lizenzschlüssel und Quittung erst nach bestätigter Zahlung.** Bei Bestellungen über Payrexx gibt es vor der Zahlung weder Schlüssel noch Rechnungslink noch Bestell-Mail. Die Bestätigung auf /preise zeigt nur Bestellung, Betrag und «Jetzt online bezahlen». Nach der Zahlung (Webhook bestätigt, Betrag und Referenz bei Payrexx geprüft) erscheint der Schlüssel auf der Seite (Abfrage `order_status` mit Bestellnummer + Token, Wartezeit bis ca. 90 s) und wird mit der Quittung (Bestellung, Betrag, Datum, Payrexx-Referenz) per E-Mail gesendet (neue Mail `paidnew`, DE/FR/IT/EN; CH = Hochdeutsch). Bricht die Zahlung ab, bleibt der Knopf in derselben Browser-Sitzung erhalten.
- **Technik:** Der Schlüssel solcher Bestellungen wird aus einem geheimen Server-Schlüssel abgeleitet (HMAC; Eintrag `lickey` in der Tabelle meta, wird beim ersten Mal automatisch angelegt) und nur als Hash gespeichert; herausgegeben wird er ausschliesslich, wenn die Bestellung «paid» ist. Bestehende Lizenzen (Zufallsschlüssel) und Bestellungen per Rechnung (QR-Rechnung aktiv) bleiben unverändert. Eine unbezahlte Lizenz war und bleibt «pending» und schaltet nichts frei.
- Texte `doneTextDef`, `payWait`, `paidTitle`, `paidText`, `payNoKey` neu; `payOk`, `payFailed`, `payCancel` angepasst (DE/CH/FR/IT/EN). Keine Datenbankänderung.

## 2.75.0

- **Neuer Schalter «QR-Rechnung aktiv»** (Komponenten-Optionen, Reiter «Rechnung»; Standard **Ja** = bisheriges Verhalten, nichts ändert sich ohne Eingriff). Bei **Nein**: Bestellungen sind nur über die Online-Zahlung (Payrexx) möglich und nur, wenn diese aktiv und vollständig eingerichtet ist; die IBAN ist dann nicht mehr nötig (Name/Adresse bleiben). Das Rechnungs-PDF enthält keinen QR-Zahlteil, die Mails enthalten keine Zeile mit Rechnungslink, die Bestätigung auf /preise zeigt keinen Rechnungsknopf (API-Antwort ohne `invoiceUrl`). Bestehende Bestellungen/Rechnungen, das Erfassen von Zahlungen im Backend und der Rechnungs-Abruf per Link bleiben unverändert.
- `joomla.asset.json`: nur Versionsnummer (Cache-Auffrischung für `premium.js`).

## 2.74.1

- **Payrexx: Anbindung an die offizielle API-Doku angepasst (nur `PayrexxPayment.php`).** (1) Anfragen werden wie im Payrexx-SDK mit `ApiSignature` (Base64-HMAC-SHA256) signiert, als Formularfeld bzw. Query-Parameter; der `X-API-KEY`-Header bleibt zusätzlich gesetzt. (2) Betrag und Währung der Transaktionsabfrage werden auch aus `invoice.totalAmount` / `invoice.currencyAlpha3` gelesen (vorher nur oberste Ebene). (3) Webhook: Payrexx dokumentiert keine Signatur; ein mitgeschickter `X-Webhook-Signature`-Header wird weiterhin geprüft, fehlt er, entscheidet die Rückfrage bei Payrexx (Zahlungsbeweis, unverändert). Online-Zahlung bleibt standardmässig aus; keine Änderung an Umfragen, API-Vertrag, Datenbank oder Oberfläche.

## 2.74.0

- **Handy: Tabelle nutzt die ganze Bildschirmbreite.** Die Namensspalte bekommt die freie Breite (`--nm-w`, berechnet in `equalizeMatrix`); seitliche Ränder der Umfrageansicht auf 4 px reduziert; die gedrehte Tabelle ist mindestens bildschirmbreit. Desktop unverändert.
- **Namensfeld zeigt den ganzen Namen.** In der Eintragszeile (Termin-, Freitext-Umfragen) ist das Namensfeld jetzt ein mitwachsendes, mehrzeiliges Feld (`textarea`, `rows=1`, max. 60 Zeichen wie bisher). Zeilenumbrüche werden verhindert (Enter = fertig, Einfügen = Leerzeichen). Gespeichertes Stimmenformat unverändert (BACKWARD COMPATIBILITY).

## 2.73.0

- **«Neue Umfrage» erscheint mit angemeldetem Konto sofort.** Bisher wartete die Seite zuerst auf die Konto-Anmeldung beim Server (`acc_login`, eine Netzlaufzeit) und das Öffnen des Tresors, bevor das Formular erschien. Jetzt wird der Editor sofort gezeigt; die Wiederherstellung des Kontos läuft parallel und setzt danach wie bisher Marke, Lizenz und Organisation (`proAccAfter`). Die Kopfzeile zeigt den Kontonamen sofort. Test mit simuliertem 1,5-s-Login: Formular nach ca. 0,2 s statt 1,7 s. Gilt nur für die Erstellansicht; Konto-, Ausfüll- und Admin-Ansichten und `#add=` warten unverändert.
- **Skripte für Organisation, 2FA und Team mit niedriger Ladepriorität** (`fetchpriority="low"` in `joomla.asset.json`): Beim Erstaufruf bekommen Stylesheets und das Hauptskript die Bandbreite zuerst. Ältere Browser ignorieren das Attribut.
- **Teilnehmer- und Admin-Links der Terminsuche (`?p=`)** zeigen nicht mehr kurz die Willkommensansicht, bevor die Umfrage geladen ist (wie «Neue Terminsuche» seit 2.72.0).

## 2.72.0

- **«Neue Terminsuche» zeigt nicht mehr kurz die Willkommensansicht.** Ursache war keine Umleitung: Der Server lieferte beim Aufruf `/terminsuche?mode=create` die Willkommensansicht sichtbar aus, und erst das Skript (nach dem Laden von ca. 270 KB JavaScript, beim ersten Besuch deutlich länger) schaltete auf das Erstellformular um. Jetzt ist die Willkommensansicht bei `?mode=create` (ohne `?p=`) schon im HTML ausgeblendet; das Skript schaltet unverändert auf das Formular. Gilt für alle Sprachen.
- Rein additiv: neue Eigenschaft `AppView::$mode`; Umfrage-, Admin- und Teilnehmer-Links (`?p=`), die Startansicht und das Skript bleiben unverändert.
- Umfragen-Seite: dort sind alle Ansichten im HTML ausgeblendet, es erscheint keine falsche Ansicht (siehe Nachtrag).

## 2.71.0

- **Performance-Prüfung der Seite** (Messung der Live-Seite, Ergebnis siehe Nachtrag): Termin- und Umfragen-Seite laden bereits schnell (Erstaufruf rund 0,3–0,5 s, HTTP/2, gzip, Assets 1 Jahr gecacht, kein Layout-Versatz). Die Sprachwörterbücher werden schon im Leerlauf nachgeladen.
- **Schriften früher laden:** Die beiden Textschriften (Atkinson 400/700) werden jetzt per `preload` schon beim Lesen des HTML angefordert statt erst nach dem Auswerten der Stylesheets (ca. 130 ms früher). Reine Beschleunigung; Adresse identisch mit der im Stylesheet, daher keine doppelte Übertragung.
- Bewusst NICHT geändert (Risiko/Nutzen, siehe Nachtrag): Minimierung der Skripte (kein Build-Werkzeug verfügbar), Nachladen von org.js/mfa.js/team.js (Anmeldung bleibt unverändert), Seiten-Zwischenspeicher, Bilder.

## 2.70.0

- **Eigene Antwort 60 Sekunden ändern.** Nach dem Eintragen in einer Terminumfrage (und einer Auswahl-Umfrage mit Ja/Vielleicht/Nein) erscheint über der Tabelle der Hinweis «Du kannst deine Antwort noch 60 Sekunden ändern» mit Zähler und der Schaltfläche «Antwort ändern». Name und Auswahl werden vorbelegt; mit «Abstimmen» wird die eigene Antwort ersetzt (nicht doppelt eingetragen).
- **Nur solange die Seite offen ist:** Der Änderungs-Code liegt nur im Arbeitsspeicher der Seite (nicht in der URL, nicht im Browser-Speicher). Neu laden oder Schliessen beendet die Möglichkeit.
- **Sicherheit (serverseitig erzwungen):** Der Server liefert beim Eintragen einen zustandslosen Änderungs-Code (HMAC über Umfrage, Stimme und Eintragungszeit; Server-Geheimnis). `update_vote` ohne Admin-Token akzeptiert ihn nur für die EIGENE Stimme, nur bis 75 Sekunden nach der Eintragung (60 s + 15 s Netz-Toleranz, nicht verlängerbar), nur in offenen Umfragen, mit hash_equals(), Rate-Limit und Tagesbudget. Der Code ist aus «get» nicht ableitbar. Der Admin-Pfad (Admin-Token) ist unverändert.
- Rein additiv: neue Antwortfelder `editToken`/`editSeconds` bei `vote`, neues optionales Feld `editToken` bei `update_vote`, neuer Fehlercode `edit_expired`. Keine Datenbankänderung; bestehende Umfragen, Stimmen und Links unverändert. Texte DE/CH/FR/IT/EN.
- Nicht enthalten: Eintragungslisten und Freitext-Antworten (Änderung dort weiterhin nur über Admin).

## 2.69.0

- **Organisation: Bezeichnung des Namensfelds anpassbar.** Beim Erstellen einer Umfrage (Terminsuche, Freitext-Abstimmung, Eintragungsliste) können Konten mit aktiver Organisations-Lizenz unter «Bezeichnung des Namensfelds» einen eigenen Text festlegen, z. B. «Name Kind» für Elternlisten. Statt «Dein Name *» steht dann «Name Kind *» im Eingabefeld der Teilnehmenden sowie in den Überschriften, im Excel-Export und im PDF/Druck.
- Leer lassen = bisheriger Text «Dein Name *». Das Feld ist nur sichtbar, wenn die gewählte Organisation eine aktive Lizenz hat. Auch Vorlagen speichern die Bezeichnung.
- Rein additiv: neues optionales Feld `nameLabel` (höchstens 40 Zeichen) im verschlüsselten Umfrage-Block; bestehende Umfragen und Antworten unverändert, keine API- oder Datenbankänderung. Texte in DE/CH/FR/IT/EN.
- Browser: Hilfsfunktionen in Node geprüft, Chromium/Safari/Firefox-Seitentest nicht durchgeführt – bitte auf dem Testserver prüfen.

## 2.68.0

- **Ein Konto kann zu mehreren Organisationen gehören.** Wird dieselbe Person (dasselbe Konto) von zwei Organisationen eingeladen, scheitert der zweite Beitritt nicht mehr mit «Dieses Konto gehört bereits zu einer Organisation». Neu gibt es im Organisationsbereich des Kontos sowie auf den Seiten Terminsuche/Umfragen (über dem Erstellen) und im Feld «Im Team speichern» ein Auswahlfeld **«Organisation wählen»**. Es erscheint nur, wenn das Konto mehr als eine Organisation hat; mit einer Organisation sieht alles aus wie bisher.
- **Gewählte Organisation gilt für:** Premium und Dateianhang (Nachweis `org_pro` der gewählten Organisation), Branding, Vorlagen, Teams, Ordner und Ablage. Die Wahl gilt pro Browser-Tab (sessionStorage, nur die Kennung der Organisation). Nach dem Beitritt wird die neue Organisation automatisch gewählt.
- **Organisationsname.** Admins können im Reiter «Verwaltung» einen Namen der Organisation festlegen (im Organisations-Tresor, verschlüsselt; wird wie Branding/Vorlagen an die Team-Tresore verteilt). Er erscheint im Umschalter. Ohne Namen zeigt der Umschalter die Namen der eigenen Teams, sonst «Organisation #xxxx».
- **Plätze:** Eine Person zählt in jeder Organisation als Konto. Hinweis dazu auf der Preisseite (Organisations-Karte, DE/CH/FR/IT/EN).
- **Pflicht-2FA kontoweit:** Verlangt EINE der Organisationen des Kontos 2FA, gilt die Pflicht für das ganze Konto: Ohne eigene 2FA bleiben alle Organisationen gesperrt, bis die 2FA eingerichtet ist (wie bisher bei einer Organisation).
- **Konto löschen:** Entfernt alle Mitgliedschaften. Admin-Konten müssen weiterhin zuerst ihre Organisation löschen.
- **Organisation verlassen:** Mitglieder (nicht Admins) können eine Organisation selbst verlassen (Schaltfläche am Ende des Organisationsbereichs, mit Rückfrage). Admins löschen weiterhin zuerst die Organisation.
- **Gründen:** Wer Mitglied einer Organisation ist, darf zusätzlich eine eigene gründen; Admin ist ein Konto höchstens einer Organisation. Höchstens 10 Organisationen je Konto (`too_many_orgs`).
- **API (rein additiv):** `org_state` liefert zusätzlich `orgs[]` (Kennung, Rolle, Mitglieds-ID, Lizenzstatus) und bleibt sonst unverändert; alle `org_*`-Aktionen nehmen optional `orgSel` (Organisation); neue Aktion `org_leave`; neuer Fehlercode `too_many_orgs`. Ohne `orgSel` gilt die älteste Mitgliedschaft – bei Konten mit einer Organisation exakt das bisherige Verhalten. **Keine Datenbankänderung**, Einladungen, Links und Verschlüsselung unverändert; bestehende Konten und Organisationen laufen unverändert weiter.
- Browser: Chromium getestet (Mock-Server); Safari und Firefox nicht ausführbar – bitte auf dem Testserver prüfen (siehe Nachtrag).

## 2.67.12

- **Balken oben an den Boxen füllt sich beim Scrollen selbstständig.** Auf Handy und Tablet läuft beim Herunterscrollen dieselbe Füll-Animation wie am Desktop beim Darüberfahren mit der Maus: Sobald eine Box im Bild erscheint, füllt sich der farbige Balken oberhalb der Kachel von links nach rechts (0,45 s, gleiche Kurve wie am Desktop); verlässt die Box das Bild, leert er sich wieder. Vorher war der Balken fest an die Scrollposition gekoppelt und füllte sich nur ganz allmählich. Gilt für die Boxen der Startseite und die Funktionskarten der Werkzeug-Startseiten.
- Am Desktop unverändert: Der Balken füllt sich beim Darüberfahren mit der Maus. Bei «Bewegung reduzieren» keine Animation (Balken statisch). Nur Darstellung; Daten, API, Verschlüsselung unverändert.

## 2.67.11

- **Animationen in allen Browsern und auf dem Handy zuverlässiger.** Betrifft die Karten/Boxen der Startseite und der Werkzeug-Startseiten (Scroll-Animation), die Hintergrundpunkte und das Einblenden beim Scrollen. Nur Darstellung/Skript im Browser (`common.js`, `common.css`, `termin.css`, `survey.css`); Daten, Verschlüsselung, API und Links unverändert.
- **Gleiche Bedingung in Skript und Stylesheet.** Die Scroll-Animation der Boxen läuft jetzt überall, wo kein feiner Mauszeiger der Hauptzeiger ist: Handys, Tablets (auch quer, über 820 px) und Geräte mit grobem Zeiger. Bisher prüften JavaScript (`hover:none` oder `pointer:coarse`) und CSS (`hover:none`) unterschiedlich, sodass auf manchen Tablets nichts passierte. Auf Werkzeug-Startseiten gilt das auch für die drei Funktionskarten; die mittlere Karte behält ihren Versatz und hebt sich wie am Desktop.
- **Keine Sprünge beim Aufsetzen des Fingers.** Der «Tipp-Effekt» (leichte Verkleinerung bei `:active`) bewegte die Karten beim Berühren und zerstörte die laufende Scroll-Animation (vor allem iOS/Safari). Auf Touch-Geräten bewegt der Fingerdruck die Karten nicht mehr; am Desktop bleibt der Tipp-Effekt.
- **Gleich schnell auf allen Bildschirmen.** Nachlaufen der Karten und Bewegung der Hintergrundpunkte sind jetzt zeitbasiert statt bildweise; auf 90/120-Hz-Geräten (iPhone Pro, neuere Android, iPad Pro) liefen sie bisher doppelt so schnell.
- **Handy-Adressleiste:** Beim Scrollen ändert sich die Fensterhöhe laufend; die Hintergrundpunkte wurden dabei jedes Mal neu gestreut (Flackern, Ruckeln). Sie bleiben jetzt erhalten, nur die Zeichenfläche passt sich an.
- **Auslöser ergänzt:** Die Karten werden auch nach dem Laden der Seite und der Schriften, beim Drehen des Geräts, bei «Zurück» aus dem Seiten-Cache (Safari/Firefox) und beim Wechsel des Zeigertyps neu ausgerichtet; die Hintergrundanimation startet nach «Zurück» sicher wieder.
- **Einblenden beim Scrollen:** Sehr hohe Elemente blieben unsichtbar, wenn nie 10 % davon im Bild waren; jetzt genügt sichtbare Berührung. Fällt der Beobachter aus, bleibt alles sichtbar.
- **Rückfallfarben:** Vor jeder `color-mix()`-Zeile der Scroll-Animation steht eine einfache Farbe; ältere Browser verwerfen sonst die ganze Zeile. Zeichenfläche der Punkte zusätzlich mit `top/left/right/bottom` statt nur `inset`.
- **«Bewegung reduzieren» (iOS/Android/Desktop-Einstellung):** bleibt respektiert (keine Verschiebung, keine Punkte). Neu ändern die Boxen beim Scrollen aber weiterhin Rahmenfarbe und Symbolfarbe, damit auch dort etwas Rückmeldung sichtbar ist.
- Browser: Chromium getestet (Handy-/Tablet-Emulation mit Touch, Desktop, «Bewegung reduzieren»); Safari und Firefox in der Entwicklungsumgebung nicht ausführbar, bitte auf dem Testserver prüfen (siehe Nachtrag).

## 2.67.10

- **Festgelegter Termin: ganze Terminspalte hervorgehoben.** Sobald ein Termin festgelegt oder die Umfrage mit Datumswahl beendet ist, wird in der Ergebnistabelle die ganze Spalte dieses Termins klar hervorgehoben: grüner Hintergrund mit kräftigem grünem Rahmen, dunkler gefärbter Kopf, durchgehend über Eintragszeile, alle Stimmen und die Summe. In der gedrehten Ansicht (Termine als Zeilen) gilt dasselbe für die ganze Zeile. Gilt für Teilnehmenden- und Adminansicht, auch bei gruppierten Terminen mit mehreren Uhrzeiten.
- Die Best-Option-Hervorhebung bleibt wie bisher nur auf der Summenzelle und behält ihre Farbe. Umfragen ohne festgelegten Termin sehen unverändert aus. Reine Anzeige (CSS/Rendering); Daten, Verschlüsselung und API unverändert.

## 2.67.9

- **Dateianhang mit Organisations-Lizenz.** Konten, die über eine Organisation Premium haben («Premium aktiv» ohne eigenen Lizenzschlüssel), bekamen beim Erstellen die Meldung «Für Dateianhänge ist ein aktiver Premium-Lizenzschlüssel nötig», weil der Anhang nur mit persönlichem Schlüssel akzeptiert wurde. Neu holt das Konto beim Server einen kurzlebigen Nachweis (`org_pro`, 15 Minuten, nur bei aktiver Organisations-Lizenz) und sendet ihn mit dem Anhang (`proToken`, HMAC-geprüft). Der Lizenzschlüssel selbst bleibt unbekannt und ungespeichert; Schlüssel-Anhänge funktionieren unverändert.
- **Ohne geprüfte Lizenz ist kein Upload möglich:** Die Dateiauswahl ist gesperrt (mit Hinweistext), solange weder ein geprüfter Schlüssel noch eine aktive Organisations-Lizenz vorliegt; eine bereits gewählte Datei wird verworfen. Zusätzlich wird die Lizenz kurz vor dem Erstellen erneut geprüft; schlägt das fehl, wird nicht erstellt. Neue Meldung «Dateianhang nicht möglich: Die Premium-Lizenz konnte nicht geprüft werden …» in DE, CH, FR, IT, EN.
- Additive API-Erweiterung (neue Aktion `org_pro`, neues optionales Feld `proToken`); bestehende Felder und Aktionen unverändert. Gilt in allen Browsern (Chromium, Safari, Firefox).

## 2.67.8

- **Uhrzeit-Auswahl funktioniert in Safari/WebKit.** Safari (macOS, iPadOS) und alle Browser unter iOS (auch Chrome/Firefox dort, da sie WebKit nutzen) haben – wie Firefox – keine zuverlässige native Zeitauswahl hinter dem bisher unsichtbaren Zeitfeld. Die Uhr-Schaltfläche ist dort jetzt eine echte Schaltfläche und öffnet die Viertelstunden-Liste (00/15/30/45); die Eingabe per Tastatur (HH:MM, «930», «9.30» …) bleibt unverändert. Chrome, Edge und andere Chromium-Browser behalten die bisherige native Auswahl.
- Betrifft Terminzeit sowie Beginn- und Endzeit der Eintragungsliste. Nur Eingabe-Logik im Browser; Daten, Verschlüsselung und API unverändert.

## 2.67.7

- **Zusatzfragen: Checkbox «Pflicht» im Standard-Design.** Beim Erstellen einer Terminumfrage ist die Checkbox neben jeder Zusatzfrage jetzt klein und wie alle anderen Checkboxen gestaltet (Akzentfarbe, normale Schrift). Die Textfelder der Zusatzfragen sind etwas kürzer und alle gleich lang (feste Breite für die Checkbox), damit die Checkbox in allen Sprachen in derselben Zeile genug Platz hat (auch auf schmalen Bildschirmen).
- Nur Darstellung (CSS); Daten, Verschlüsselung und API unverändert.

## 2.67.6

- **Fehlerbehebung: Organisation, Teams und Ordner erscheinen nach der Anmeldung sofort.** Bisher wurden sie nach dem Login mit einem Konto einer Organisation erst nach einem Neuladen der Seite angezeigt. Ursache: Direkt nach der Anmeldung laden zwei Teile gleichzeitig die Organisationsdaten (Werkzeug-Vorbereitung und Organisations-Ansicht) und überschrieben sich gegenseitig den Zwischenstand. Die Ladungen laufen jetzt nacheinander und werden erst vollständig übernommen.
- Nur Anzeige-Logik im Browser (`org.js`); Daten, Verschlüsselung, API und Links unverändert.

## 2.67.5

- **Einladungs-E-Mail zur Organisation enthält einen direkten Link zur Anleitung.** Unter dem Einladungslink steht neu: «Bei Fragen findest du hier die Anleitung für den ersten Login:» mit Link auf den Abschnitt «Einladung zu einer Organisation annehmen» der Anleitungsseite (`#einladung`; DE, CH, FR, IT, EN, je mit dem Seitennamen der Sprache).
- Nur Mailtext; Einladungen, Links, API, Verschlüsselung unverändert. Bereits versendete Mails bleiben wie sie sind.

## 2.67.4

- **Einladungslinks zu einer Organisation (inkl. Team-Bereiche) öffnen direkt «Konto erstellen».** Eingeladene besitzen meist noch kein Konto. Nur über solche Links erscheint zusätzlich der Hinweis: «Falls du bereits registriert bist, melde dich mit deinem bestehenden Konto an – danach kannst du beitreten.» (DE, CH, FR, IT, EN). Die Registerkarte «Anmelden» bleibt jederzeit wählbar und wird danach nicht erneut überschrieben.
- Normale Aufrufe der Kontoseite unverändert (Anmelden zuerst). Der Premium-Team-Link (`?team=…`) braucht kein Konto und bleibt unverändert.
- Nur Oberfläche; Daten, Einladungen, API, Verschlüsselung unverändert. Bereits versendete Einladungen funktionieren weiter.
- Browser: Chromium, Safari, Firefox – reiner DOM/Tab-Wechsel ohne browserspezifische Funktionen.

## 2.67.3

- **Firefox: Schaltflächen reagierten erst nach mehrfachem Klicken.** Ursache: Schaltflächen und Stimmfelder verschoben/skalierten sich bei Hover und Klick (translateY/scale). Firefox löst «click» nur aus, wenn Maustaste-runter und -hoch auf demselben Element liegen; das wandernde Klickziel verlor dort Klicks. Jetzt bewegen sich Klickziele nicht mehr, Rückmeldung nur per Schatten/Helligkeit.
- **Firefox: Datums- und Uhrzeit-Symbol.** Firefox öffnete beim Klick auf die unsichtbaren Hilfsfelder keine Auswahl. Datum: Kalender via showPicker(); Uhrzeit: eigene Viertelstunden-Liste. Chromium und Safari unverändert (natives Verhalten).
- Nur Darstellung/Bedienung; Daten, API und Verschlüsselung unverändert.
- Projektregel: Chromium, Safari und Firefox werden bei jedem Schritt berücksichtigt.
- Hinweis: Firefox war in der Entwicklungsumgebung nicht ausführbar; bitte auf dem Testserver in Firefox prüfen.

## 2.67.2 (Plugin 2.15.10)

- **Behoben: Einladungslink zu einer Organisation (und andere Mail-Links) lieferte Fehler 404.** Der Link in der Einladungs-Mail lautet für Deutsch und Schweizerdeutsch `…/konto#org=…` (ohne Sprachzusatz). Für diese Adresse gab es im Plugin keine Weiterleitung auf das Konto der Umfragen; sie bestand nur für `/fr/konto`, `/it/konto` und `/en/konto` sowie auf den Sprachdomains. Jetzt führt `/konto` (auch `/de/konto`, `/ch/konto`) auf allen Domains zum Konto der Umfragen, das #-Fragment mit dem Schlüssel bleibt im Browser. Betrifft auch Passwort-Zurücksetzen, E-Mail-Bestätigung und E-Mail-Änderung (gleiche Adresse).
- Nur Plugin (Adressweiterleitung); Daten, Einladungen, API und Verschlüsselung unverändert. Bereits versendete Einladungen bleiben gültig (14 Tage) und funktionieren nach der Installation.
- BACKWARD COMPATIBILITY: bestehende Adressen unverändert; /konto war bisher ein 404.
- Testen zuerst auf dem Testserver, dann Live mit derselben ZIP.

## 2.67.1 (Plugin 2.15.9)

- **«Termin festlegen»: Premium-Hinweis unter den Knöpfen entfernt.** Der Hinweis «Premium-Funktion: Zum Festlegen braucht es …» mit Link ist weg; das Premium-Zeichen neben dem Titel genügt. Ohne aktives Premium erscheint beim Klick weiterhin die kurze Meldung «Dafür braucht es ein aktives Premium-Abo.»
- Nur Darstellung; Daten, API und Server unverändert.
- Testen zuerst auf dem Testserver, dann Live mit derselben ZIP.

## 2.67.0 (Plugin 2.15.9)

- **«Umfrage beenden» bei Terminumfragen: Datum wählen und beenden.** Der Knopf öffnet einen Dialog mit dem definitiven Termin. Vorgeschlagen ist der Termin mit den meisten Zusagen (bei Gleichstand mehr «Vielleicht», dann weniger «Nein», dann der frühere); er kann geändert werden. Mit «Termin festlegen und beenden» wird der Termin gespeichert und die Umfrage geschlossen; «Ohne Termin beenden» schliesst wie bisher. Umfragen mit Freitext und Eintragungslisten werden weiterhin direkt beendet.
- **Klarer Hinweis für Teilnehmende:** Wer den Link später öffnet, sieht oben den gewählten Termin und «Der Organisator hat diesen Termin gewählt und die Terminumfrage geschlossen.» Ohne Termin steht «Der Organisator hat die Terminumfrage geschlossen.»
- **Kalenderdatei (.ics) nur bei Premium:** Das Herunterladen als .ics erscheint nur, wenn der Organisator beim Festlegen ein aktives Premium hatte (neues optionales Feld «finIcs»). Umfragen mit bereits festgelegtem Termin (nur mit Premium möglich) behalten die .ics.
- Texte in DE, CH, FR, IT, EN.
- BACKWARD COMPATIBILITY: Server und API unverändert (Aktion «close», «update_poll»); neue Felder «final»/«finIcs» im verschlüsselten Inhalt sind optional, bestehende Umfragen unverändert.
- Testen zuerst auf dem Testserver, dann Live mit derselben ZIP.

## 2.66.9 (Plugin 2.15.9)

- **PDF / Drucken mit Premium-Branding (Terminsuche und Umfragen):** Hat die Umfrage ein eigenes Logo, steht es im Ausdruck oben rechts in der gewählten Logo-Grösse; darunter folgen Titel und die bisherige Tabelle. Ist eine Akzentfarbe gesetzt, färbt sie Titel (mit Linie) und Tabellenkopf (Schriftfarbe automatisch hell oder dunkel) und tönt die Tabellenlinien. Gilt auch für den Ausdruck des Ergebnisses bei Umfragen mit Auswertung.
- Ohne Logo und Farbe bleibt der Ausdruck wie bisher. Das Logo wird vor dem Öffnen des Druckdialogs fertig geladen.
- Nur Darstellung beim Drucken; Daten, API und Server unverändert. BACKWARD COMPATIBILITY: Branding-Felder (color, logo, size) werden nur gelesen.
- Testen zuerst auf dem Testserver, dann Live mit derselben ZIP.

## 2.66.8 (Plugin 2.15.9)

- **Eigene Akzentfarbe: Fusszeile bleibt im Standard-Design.** Die Farbe der Umfrage (Premium-Branding) gilt weiterhin für die Seite und die Kopfzeile, wird aber in der Fusszeile nicht mehr übernommen.
- **Weltkugel und Sprachwahl in der Akzentfarbe:** Symbol, Hover- und Fokusrahmen sowie die Sprachkürzel im Menü übernehmen die gewählte Farbe der Umfrage (Terminsuche und Umfragen). Ohne eigene Farbe bleibt alles im Standard-Violett.
- Nur Darstellung (CSS, nur mit gesetzter Akzentfarbe aktiv); Daten, API und Server unverändert. BACKWARD COMPATIBILITY: Umfragen ohne Farbe unverändert.
- Testen zuerst auf dem Testserver, dann Live mit derselben ZIP.

## 2.66.7 (Plugin 2.15.9)

- **Umfrageansicht: Reihenfolge und Typ-Hinweis:** Titel, dann Ort/Dauer, dann Beschreibung untereinander (alle Bildschirmgrössen). Der Hinweis «Terminumfrage» / «Freitext-Abstimmung» / «Eintragungsliste» oberhalb des Titels wird nicht mehr angezeigt.
- Ersetzt 2.66.6 vor dem Test (2.66.6 nebeneinander Desktop wurde verworfen).
- Nur Darstellung (CSS, Reihenfolge im Template, Entfall eines Textelements); Daten, API und Server unverändert. BACKWARD COMPATIBILITY wie 2.66.6.
- Testen zuerst auf dem Testserver, dann Live mit derselben ZIP.

## 2.66.6 (Plugin 2.15.9)

- **Umfrage auf dem Desktop kompakter (16:9):** Titel, Beschreibung und Ort/Dauer stehen in der Umfrageansicht nebeneinander statt untereinander. Dadurch beginnen Abstimmung und Tabelle auf einem typischen Bildschirm deutlich weiter oben. Ab 900 px Breite; auf dem Handy bleibt alles wie bisher.
- Nur Layout: Der Kopfblock ist neu gruppiert (`poll-head`), Texte, Felder und Daten bleiben unverändert. Ohne Beschreibung rückt der Titel mit Ort in eine Spalte.
- BACKWARD COMPATIBILITY: Keine Änderung an Umfragen, Antworten, Verschlüsselung, API oder Server.
- Testen zuerst auf dem Testserver (siehe REGEL_Releases_nur_ueber_Testserver), dann Live.

## 2.66.5 (Plugin 2.15.9)

- Neu: Die Standardgrösse des Logos (Slider, 24–69 px) kann beim Org-Admin unter «Vorlagen & Branding» zentral hinterlegt werden und gilt für alle Teams. Je Team (und je Ordner) gibt es einen eigenen Slider, der die Vorgabe nur für dieses Team bzw. diesen Ordner überschreibt; «Entfernen» bzw. das Zurücksetzen auf die Organisation stellt die Vererbung wieder her.
- Vererbung wie bei Logo und Farbe, aber getrennt: nächster Ordner nach oben, dann Team, dann Organisation. Die Grösse wird beim Erstellen im Werkzeug als Voreinstellung übernommen und ist dort weiter änderbar.
- BACKWARD COMPATIBILITY: Das Feld «size» ist optional und additiv; Tresore ohne Feld verhalten sich unverändert (Standard 40 px).

## 2.66.4 (Plugin 2.15.9)

- Neu: Die Logo-Grösse kann auch bei einer bereits veröffentlichten Umfrage (Terminsuche und Umfragen) im Verwaltungsbereich mit dem Slider angepasst werden. Der Slider erscheint nur mit Admin-Link und eigenem Logo, zeigt die Änderung sofort und speichert beim Loslassen (neu verschlüsselt, nur das Feld «size» ändert sich).
- Geändert: Der Slider endet jetzt bei 69 px (bisher 72), Schrittweite 1 px. Bereits gespeicherte Werte über 69 gelten als ungültig und fallen auf die Standardgrösse zurück.
- BACKWARD COMPATIBILITY: Umfragen ohne «size» unverändert; alle übrigen Felder des verschlüsselten Inhalts bleiben beim Speichern unangetastet.

## 2.66.3 (Plugin 2.15.9)

- **Logo-Grösse einstellbar:** Im Bereich «Eigenes Logo und Farbe» (Terminsuche und Umfragen) gibt es einen Schieberegler «Logo-Grösse» (24–72 px, Standard 40 px; sichtbar sobald ein Logo gewählt ist). Die Grösse gilt für das Logo in der Kopfzeile der Umfrage.
- **Live-Vorschau erweitert:** Die Vorschau zeigt jetzt die Kopfzeile (Logo in der gewählten Grösse oder Text-Logo, Menüpunkt in Akzentfarbe) und darunter die tatsächlichen Eingaben (Titel, Beschreibung, bei der Terminsuche der Ort, bei Umfragen die erste Frage); leere Felder zeigen Platzhalter. Aktualisierung beim Tippen und beim Verschieben des Reglers.
- Texte in DE, CH, FR, IT, EN.
- **BACKWARD COMPATIBILITY:** Neues optionales Feld «size» im Branding (nur mit Logo, 24–72). Fehlt es, gilt die Standardgrösse; bestehende Umfragen, Kontostandards und der Server bleiben unverändert. Ältere, noch geladene Programmstände ignorieren das Feld (Standardgrösse). Team-/Organisations-Branding kennt die Grösse noch nicht (Standardgrösse). Enthält 2.66.2.

## 2.66.2 (Plugin 2.15.9)

- **Eigenes Logo und Akzentfarbe prägen die Umfrage:** Das in der Premium-Lizenz hinterlegte Logo ersetzt auf der betreffenden Umfrage (Terminsuche und Umfragen) das terminsuche-Logo in der Kopfzeile (kein zweites Logo mehr im Inhalt). Die Akzentfarbe gilt für die ganze Seite, also auch für Menüpunkte und Schaltflächen im Kopfbereich. Beim Verlassen der Umfrage erscheint wieder das Standard-Design.
- Nur Darstellung; gespeichertes Branding (color, logo) und alle bestehenden Umfragen unverändert (BACKWARD COMPATIBILITY). Ohne Logo bleibt das Text-Logo, ohne Farbe das Standard-Violett. Enthält 2.66.1.

## 2.66.1 (Plugin 2.15.9)

- **Premium-Markierungen ruhiger:** Mit aktiver Premium-Lizenz (eigener Schlüssel, Team oder Organisation) erscheinen alle Premium-Badges in den Werkzeugen (Terminsuche und Umfragen) dezent grün mit dem Text «Premium aktiv» statt orange «Premium». Ohne Lizenz bleibt alles wie bisher.
- **Lizenzbereich einklappbar:** Der Bereich «Premium-Lizenz» ist in beiden Werkzeugen standardmässig eingeklappt (Titel und Status bleiben sichtbar); bei einem Premium-Hinweis öffnet er sich automatisch. Texte in DE, CH, FR, IT, EN.
- Nur Darstellung/Texte; Daten, API und Server unverändert. Enthält 2.66.0.

## 2.66.0 (Plugin 2.15.9)

- **Organisation: Vorlagen, Logo und Farbe mit Vererbung (Organisation → Team → Ordner).** Im neuen Tab «Vorlagen & Branding» legt der Org-Admin ein Logo, eine Farbe und Vorlagen fest; sie werden automatisch an alle Teams ausgespielt und erscheinen in der Vorlagenliste der Terminsuche und der Umfragen. Ein Team (Team-Admin oder Org-Admin) kann Logo und Farbe unabhängig voneinander überschreiben und eigene Vorlagen speichern: eine gleichnamige Team-Vorlage ersetzt die Organisations-Vorlage nur in diesem Team. Bis ein Team etwas Eigenes festlegt, gelten die Vorgaben der Organisation weiter (auch spätere Änderungen). Der Org-Admin kann Logo und Farbe eines Teams auf die Organisation zurücksetzen. Neue Teams erhalten die Vorgaben sofort.
- **Ordner-Zuweisung:** Je Ordner (Menü «⋯» bzw. Schaltfläche «Vorlage, Logo und Farbe») können Team-Admin/Org-Admin eine Vorlage für neue Terminumfragen, eine für neue Umfragen sowie Logo und Farbe festlegen. Unterordner erben vom übergeordneten Ordner, dann vom Team, dann von der Organisation.
- **Umfrage aus dem Ordner erstellen:** In der Team-Ablage gibt es «Terminumfrage erstellen» und «Umfrage erstellen». Das Werkzeug öffnet mit Vorlage, Logo und Farbe des gewählten Ordners; die fertige Umfrage wird automatisch im Ordner abgelegt. Eine Organisation mit aktiver Lizenz schaltet Branding und Vorlagen im Werkzeug frei. Gehört ein Konto nur einem Team, gilt dessen Logo/Farbe als Standard (ein persönlicher Standard im Konto hat Vorrang).
- Organisations-/Team-Vorlagen speichern: im Werkzeug «Als Vorlage speichern» (Organisation oder Team) für Admins.
- **BACKWARD COMPATIBILITY:** Alle neuen Felder (Organisations-Tresor: brand, tpl; Team-Tresor: brand, tpl, od; Ordner: brand, tp, ts) sind optional; bestehende Tresore und Umfragen bleiben unverändert und werden nicht umgeschrieben, solange nichts festgelegt wird. Der Server bleibt unverändert (keine neue API, keine Datenbank-Änderung). Logos höchstens 24 000 Zeichen, höchstens 20 Vorlagen je Ebene; ein voller Tresor wird mit einer Meldung abgewiesen.
- Enthält 2.65.2, 2.65.1 und 2.65.0.

## 2.65.2 (Plugin 2.15.9)

- **Team-Ablage (Organisation): Ordner als Baum in einer Seitenleiste, ähnlich Outlook.** Links die Ordnerleiste mit «Alle», «Ohne Ordner» und den Ordnern mit Zähler; Ordner mit Unterordnern lassen sich auf- und zuklappen (Pfeil). Neben jedem Ordner stehen «+» (Unterordner erstellen) und «⋯» (Menü: Unterordner erstellen, Umbenennen, Löschen für Admins; Nicht-Admins sehen den Hinweis). Oben «+ Ordner» für einen Hauptordner. Pfad (Breadcrumb) und Schaltfläche «+ Unterordner erstellen» bleiben im Hauptbereich. Auf schmalen Bildschirmen steht die Ordnerleiste über der Liste. Tastatur: Menü mit Escape schliessen; Pfeile und Menü mit Beschriftungen für Screenreader. Neue Texte in DE/CH/FR/IT/EN.
- Funktional unverändert: Ordnerdaten, Tiefe (4 Ebenen), Grenze (100 Ordner), Rechte und Server. Nur die Darstellung der Ordnerauswahl ist neu.
- Enthält 2.65.1 und 2.65.0.

## 2.65.1 (Plugin 2.15.9)

- **«Häufige Fragen» auf /preise überarbeitet (DE/CH/FR/IT/EN, jetzt 7 Fragen).** Entfernt: «Wann ist Premium verfügbar?» und «Was passiert mit bestehenden Umfragen?». Neu: «Wie bekomme ich Premium?», «Wie lange läuft das Abo und kann ich kündigen?», «Kann ich später weitere Konten hinzufügen?». «Wie wird bezahlt?» nennt jetzt den Zahlungsanbieter Payrexx. Unverändert: kostenlose Version, Inhalte lesen, Vereinsrabatt. Die FAQ-Daten (JSON-LD) enthalten die 7 Fragen.
- Enthält 2.65.0.

## 2.65.0 (Plugin 2.15.9)

- **Neue Preismodelle Team und Organisation mit Konten-Erweiterung.**
  - **Team:** 2 Konten inklusive für CHF 59 pro Jahr, jedes weitere Konto CHF 29.50 pro Jahr, bis insgesamt 10 Konten (bei Abschluss und nachträglich).
  - **Organisation:** 10 Konten inklusive für CHF 299 pro Jahr, jedes weitere Konto CHF 29.90 pro Jahr, keine Obergrenze; jetzt wie Team online bestellbar (Rechnung/Payrexx).
  - **Nachträglich erweitern («Mein Abo»):** Konten hinzufügen, anteiliger Preis bis zum Laufzeitende (auf 5 Rappen aufgerundet, mindestens CHF 1.00); danach gilt mit der Verlängerung der volle Preis. Neue API-Aktionen `seats_quote` und `seats_order` (POST, Schlüssel im Body), neuer Bestelltyp `seats`, eigener Rechnungs- und Mailtext (DE/CH/FR/IT/EN). Manuell ausgestellte Lizenzen sind nicht online erweiterbar.
  - Monatsabo (Jahrespreis ÷ 11) und Vereinsrabatt 16.9 % (nur Jahresabo, auch auf weitere Konten) gelten unverändert.
  - **Komponenten-Optionen:** vier neue Preisfelder (Team Grundpreis/weiteres Konto, Organisation Grundpreis/weiteres Konto).
- **Texte:** Organisation: Hook «Für Organisationen, Schulen und Vereine»; vier Punkte entfernt (eigene Domain/Erscheinungsbild, Support, Datenschutz-Unterlagen/AVV, Sonderkonditionen) auf /preise und /funktionen; Funktionslisten Team/Organisation nennen die inklusiven Konten.
- **Korrektur:** Der Vereinsrabatt-Vermerk erscheint nun auch auf dem Rechnungs-PDF, wenn die Bestellung als Array vorliegt (vorher nur bei Textform).
- **BACKWARD COMPATIBILITY:** Bestehende Lizenzen und Rechnungen bleiben gültig. Die früheren Preisoptionen «Team pro Nutzer» und «Team-Pauschale» sowie «Organisation ab» werden nicht mehr gelesen; Team-Verlängerungen werden mit der neuen Formel berechnet. Die neuen Preisfelder haben Standardwerte (59 / 29.50 / 299 / 29.90). Kein Datenbank-Update nötig (Spalte `type` fasst `seats`). Abrechnungslauf und Webhook unverändert; eine bezahlte Erweiterung wird durch eine ältere offene Verlängerungsrechnung nicht zurückgesetzt.

## 2.64.2 (Plugin 2.15.9)

- **Zahlung: QR-Rechnung aus den Besucher-Texten entfernt (Payrexx ist vorerst das einzige Zahlungsmittel).** Nur Texte und Vorlage, in DE/CH/FR/IT/EN; die Rechnungs-/QR-Funktion im Code bleibt unverändert und kann später wieder eingeblendet werden.
  - **Separate Hinweise entfernt:** «Du kannst die Rechnung auch per Überweisung mit dem QR-Zahlteil bezahlen» (nach der Bestellung bei Online-Zahlung) und «Monatliche Zahlung ist mit der QR-Rechnung nicht möglich …» (Preisseite). Die Texte (`payAlt`, `monthHint`) bleiben als Reserve in den Textdateien; `default.php` enthält einen Kommentar zum Wiedereinsetzen, `premium.js` toleriert die fehlenden Elemente.
  - **Neutral formuliert:** Team-Punkt «Rechnung mit QR-Rechnung» entfällt; Vereinsrabatt «nur bei jährlicher Zahlung» (Preise, Vereine, FAQ); Seitenbeschreibungen ohne «QR-Rechnung»; Bestelltext «Du erhältst die Rechnung per E-Mail und als PDF»; Meldung bei nicht möglichem Monatsabo ohne QR-Bezug; Premium-Funktionen-Seite «erhältst die Rechnung und danach deinen Schlüssel».
  - **Nicht geändert:** Rechnungs-PDF, Mailtexte und Backend (Rechnung mit QR-Zahlteil bleibt technisch erhalten).
- Enthält zusätzlich 2.64.1 (Funktionslisten auf /preise ergänzt).

## 2.64.1 (Plugin 2.15.9)

- **Preisseite /preise: Funktionslisten ergänzt (nur Texte).** Seit der Erstellung der Listen hinzugekommene Funktionen sind jetzt aufgeführt, in DE/CH/FR/IT/EN:
  - **Gratis:** optionales Konto mit Zwei-Faktor-Anmeldung (Authenticator-App, Passkey).
  - **Pro:** Persönliche Auswertung (Score) für Fragebogen (Quiz, Punkte oder Profil mit Ergebnisstufen).
  - **Organisation:** Team-Admins je Team samt Ordnern und Unterordnern; Einladung mit Auswahl der Teams und der Team-Admin-Rolle (auf Wunsch per E-Mail); Zwei-Faktor-Anmeldung für alle Mitglieder verlangen.
  - Die übrigen Angaben (500 bzw. 10’000 Teilnehmende, Aufbewahrung 3/5/10 Jahre, Anhang bis 2 MB, bis zu 5 Zusatzfragen) wurden gegen den Code geprüft und stimmen.
  - Keine Änderung an Preisen, Bestell-Schaltern oder Daten; bestehende Umfragen, Links und Konten unberührt.

## 2.64.0 (Plugin 2.15.9)

- **Organisation: Einladen mit Bereichs-Auswahl.** Beim Einladen wählst du per Checkbox je Team, in welche Teams die Person aufgenommen wird und für welche davon sie **Team-Admin** ist. Ohne Auswahl bekommt die neue Person keinen Admin-Zugriff. Es gibt weiterhin genau einen Organisations-Admin.
  - **Wie es funktioniert (Zero-Knowledge):** Die Auswahl steht verschlüsselt im Organisations-Tresor (`plan`). Sobald die eingeladene Person beigetreten ist und der Organisations-Admin die Seite öffnet, werden Teamzuordnung und Team-Admin-Rolle automatisch übernommen (`applyPlans`). Der Server sieht nur Mitgliedschaften und Rollen, wie bisher.
  - **Grenzen:** Der Organisations-Admin muss die Organisationsseite einmal öffnen, damit die Auswahl angewendet wird. Team-Admins können nur Personen zuordnen, die über ihr Team eingeladen wurden.
  - **BACKWARD COMPATIBILITY:** Das Feld `plan` ist additiv; alte Tresore ohne `plan` und alte Clients funktionieren unverändert.
- **Konto: E-Mail-Adresse ändern.** In den Kontoeinstellungen (nur E-Mail-Konten, auch Komfort-Konten) kann die Anmelde-Adresse geändert werden. An die **neue** Adresse geht ein Bestätigungs-Link (24 Stunden gültig); erst nach dem Öffnen gilt die neue Adresse. Passwort, Umfragen, 2FA/Passkeys und Organisations-Mitgliedschaft bleiben unverändert.
  - **Technik:** Der Konto-Schlüssel bleibt stabil; die neue Adresse wird als Alias (`al:`-Eintrag, nur HMAC) hinterlegt, die alte Adresse entfällt. Der Wiederherstellungs-Schlüssel wird mit der Bestätigungs-Mail an die neue Adresse neu erzeugt (er ist an die Adresse gebunden); bei Komfort-Konten wird er neu hinterlegt. Die Adresse steht nie im Klartext in der Datenbank. Neue Aktionen `acc_email_change` und `acc_email_confirm`, Rate-Limits und Mail-Abstand wie bei der Schlüssel-Mail.
  - **Grenzen:** Nur E-Mail-Konten (nicht Konten ohne E-Mail). Die ursprüngliche Adresse bleibt reserviert (nicht neu registrierbar). Nach der Bestätigung endet die Sitzung; Anmeldung mit der neuen Adresse und dem bisherigen Passwort. Der Anzeigename bereits registrierter Passkeys behält die alte Adresse.
  - **BACKWARD COMPATIBILITY:** Konten, die ihre Adresse nie ändern, verhalten sich exakt wie bisher (keine neuen Pflichtfelder, keine Datenmigration).
- **PHP-8.5-Kompatibilität (aus Nachtrag 2.62.1, Plugin 2.15.9):** `setAccessible` und `curl_close` nur noch bei PHP < 8.1 bzw. < 8.5 aufgerufen. Diese Änderungen waren im Stand 2.62.0 noch nicht enthalten und wurden hier erneut eingebaut.
- **Texte:** neue Schlüssel in DE/CH/FR/IT/EN.

## 2.63.0 (Plugin 2.15.8)

- **Organisation: Team-Admins und Unterordner.** Neue Rolle «Team-Admin» je Team und verschachtelte Ordner in der Team-Ablage.
  - **Team-Admin (pro Team):** Der Organisations-Admin ernennt aktive Mitglieder im Reiter «Verwaltung» zu Admins einzelner Teams (Schalter «Team-Admin» neben dem Team). Team-Admins sehen einen eigenen Reiter «Team-Verwaltung» und dürfen **nur in ihren Teams**: das Team umbenennen, Personen einladen (Link oder E-Mail wie bisher), beigetretene Eingeladene dem Team zuordnen, reguläre Mitglieder entfernen (mit Schlüsselerneuerung wie bisher) und **Ordner löschen**. Nicht erlaubt (auch serverseitig geprüft): Teams erstellen oder löschen, Rollen vergeben, den Org-Admin oder andere Team-Admins entfernen, beliebige Mitglieder der Organisation zuordnen, fremde Teams verwalten. Team-Admins sehen vom Server nur die Mitglieder ihrer Teams und die von ihnen Eingeladenen (Kennung, Status, öffentlicher Schlüssel), keine Namen aus dem Organisations-Tresor und keine 2FA-Angaben.
  - **Ordner und Unterordner:** Alle Teammitglieder dürfen in der Team-Ablage Ordner und Unterordner **erstellen und umbenennen** (bis 4 Ebenen, höchstens 100 Ordner je Team). Navigation über Hauptordner-Chips, Pfad («Alle › Sitzungen › Protokolle») und Unterordner-Chips; Zähler enthalten die Unterordner. Umfragen lassen sich in jeden Ordner verschieben (Auswahl mit Pfadnamen). **Löschen** (Ordner samt Unterordnern) dürfen nur der Organisations-Admin und die Admins des jeweiligen Teams; für alle anderen erscheint die Schaltfläche nicht, stattdessen ein Hinweis. Beim Löschen geht keine Umfrage verloren: Sie rückt in den übergeordneten Ordner bzw. «Ohne Ordner».
  - **Ehrliche Grenze (Zero-Knowledge):** Die Ordner liegen im verschlüsselten Team-Tresor, den der Server nicht lesen kann und in den jedes Teammitglied schreiben kann. Das Recht «Ordner löschen nur für Admins» (ebenso «Team umbenennen») wird deshalb **in der Oberfläche** durchgesetzt, nicht kryptografisch: Ein technisch versiertes Mitglied könnte mit manipuliertem Client Ordner löschen. Umfragen gehen dabei nicht verloren (nur die Ordnerstruktur). Alles, was der Server sehen kann (Mitglieder zuordnen/entfernen, einladen, Team löschen, Rollen), wird serverseitig durchgesetzt.
  - **BACKWARD COMPATIBILITY:** (1) Datenbank: zwei additive Spalten (`org_team_members.role`, Standard `member`; `org_members.invited_team`, Standard leer) per Update-Skript `2.63.0.sql`; bestehende Teams/Mitglieder bleiben unverändert. Ist das Update (noch) nicht ausgeführt, verhält sich alles wie in 2.62.0: keine Team-Admins, der Org-Admin verwaltet wie bisher, der Schalter «Team-Admin» wird nicht angezeigt (Antwortfeld `org.teamRoles`). (2) Team-Tresor: neue optionale Felder `parent` (je Ordner) und `members` (Namensliste für Team-Admins), additiv, `v:1` unverändert; bestehende Tresore (flache Ordner) sind ohne Migration gültig. Ungültige Verweise (unbekannter/zyklischer Elternordner, zu tiefe Verschachtelung) werden einzeln auf die oberste Ebene gesetzt. (3) API: neue Aktion `org_team_role`; `org_invite` nimmt das optionale Feld `team` an; `org_team_set`/`org_reinvite` akzeptieren zusätzlich Team-Admins; `org_state` liefert additiv `teams[].role`, `members[].teamAdmin`, `adminTeams`; ohne diese Felder unverändert. (4) Ein noch gecachtes, älteres Skript (2.62.0) liest die neuen Tresore ohne Absturz (Unterordner erscheinen flach), würde `parent`/`members` beim nächsten Speichern aber weglassen – die Skript-URL trägt die neue Versionsnummer, ein Neuladen genügt.
  - Technisch: `OrgStore.php` (`teamRole`, Rechteprüfung in `teamSet`/`invite`/`reinvite`/`state`), `FormApi.php` (Aktion `org_team_role`, Feld `team`), `org.js` (Ordnerbaum, `deleteFolder`, `drawTeamAdmin`, Texte DE/CH/FR/IT/EN), `common.css` (Pfad/Unterordner), SQL `2.63.0.sql` und `install.mysql.utf8.sql`. Keine Änderung an Plugin, Terminumfragen, Umfragen, Verschlüsselung der Umfragen, Zahlung oder 2FA.
  - **Nach der Installation:** Joomla führt das Datenbank-Update beim Einspielen automatisch aus (System → Datenbank → Behebung zeigt «keine Probleme»); danach ist der Schalter «Team-Admin» sichtbar.

## 2.62.0 (Plugin 2.15.8)

- **Premium: Persönliche Auswertung (Score) für Umfragen (Fragebogen).** Neues, optionales Menü «Persönliche Auswertung (Score)» im Umfrage-Editor. Der Ersteller wählt eine von drei Auswertungsarten; Teilnehmende sehen nach dem Absenden sofort ihr persönliches Ergebnis (Ring mit Prozentzahl, Punkte, Stufe mit Text) und können es speichern/drucken.
  - **Punkte & Gewichtung:** je Antwort Punkte (auch negativ/Dezimal), je Frage eine Gewichtung (0–10); Skalen-, Sterne- und Zahlfragen zählen linear bis «Max. Punkte», optional umgekehrt gewertet. Ergebnis: Punktzahl, Prozent, Stufe.
  - **Quiz (richtig/falsch):** richtige Antworten festlegen (Mehrfachauswahl: genau die markierten; Skala/Zahl: Zielwert, Zahl mit Toleranz). Optional Aufschlüsselung je Frage und Anzeige der richtigen Antworten.
  - **Profil (Kategorien):** 2–8 Kategorien, Antworten (bzw. Skalen-/Zahlfragen) zählen auf eine Kategorie; Ergebnis: stärkste Kategorie mit eigenem Text und Balken je Kategorie.
  - **Ergebnisstufen:** bei Punkten und Quiz bis zu 8 Stufen «ab x %» mit Titel und Beschreibung.
  - **Vorlagen:** vier fertige Beispiele (Quiz «Wissen Schweiz», «IT-Sicherheits-Check» mit Gewichtung, «Zufriedenheits-Score» mit umgekehrter Wertung, Profil «Lerntyp») in DE/CH/FR/IT/EN; sie werden Premium-Nutzenden einmalig zu den bestehenden Vorlagen hinzugefügt (Merker «tsu_tpl_seeded_sc») und lassen sich löschen. Vorlagen speichern die Auswertungsregeln mit.
  - **Datenschutz/Sicherheit:** Die Regeln liegen verschlüsselt im Formularinhalt, berechnet wird ausschliesslich im Browser der Teilnehmenden; der Server sieht weder Regeln noch Ergebnisse. Hinweis im Editor: Die Regeln sind für Teilnehmende technisch einsehbar (nicht manipulationssicher für Prüfungen/Wettbewerbe). Antworten, API, Datenbank und Admin-Auswertung/Excel-Export sind unverändert; das Ergebnis wird nirgends gespeichert.
  - **Premium-Prüfung:** wie Logo/Farbe (Option «Pro-Funktionen nur mit Lizenz»): ausprobieren und in der Vorschau ansehen geht immer, Erstellen nur mit aktiver Lizenz bzw. Team-Verbindung. Hinweistexte (Lizenzbereich, Sperrmeldung) nennen die Auswertung.
  - **BACKWARD COMPATIBILITY:** Neues optionales Feld `scoring` im verschlüsselten Formular (additiv, `v:1`); fehlt es (alle bisherigen Umfragen), ändert sich nichts. Fragen und Optionen bleiben unverändert, die Regeln verweisen per ID. Defekte Regelteile werden einzeln verworfen (`cleanScoring`), nie die ganze Umfrage. Ältere Programmstände ignorieren das Feld. Die nachträgliche Beschreibungsänderung (Admin) erhält das Feld.
  - Technisch: `survey.js` (Abschnitt «Persönliche Auswertung», Marker `SCORING-ENGINE-BEGIN/END`), `survey.css`, `tpl-defaults.js` (`listScoring`), Vorlage `survey/default.php` (Bereich `#scBox`), Sprachdateien `survey.{de,ch,fr,it,en}.json` (+ eingebettetes DE/CH), `AppView.php` (nur Versionsnummer für den Sprachdatei-Cache). Keine Änderung an API, Datenbank, Plugin oder Terminumfragen.
  - Bekannte Grenzen (bewusst): kein Score in der Admin-Auswertung/im Excel-Export; Freitext-/Datumsfragen werden nicht bewertet; unbeantwortete Fragen zählen 0 Punkte (Maximum bleibt).

## 2.61.4 (Plugin 2.15.8)

- **Sicherheit: Diagnose-Header «X-Terminsuche-404» standardmässig aus.** Der interne Diagnose-Header der 404-Seite (nur ein Statuswort wie «no404», keine Inhalte) wird nicht mehr nach aussen gesendet. Neuer Plugin-Schalter «Diagnose-Header der 404-Seite senden» (Standard «Nein»); nur zum Debuggen vorübergehend auf «Ja». Behebt Befund N1 der Sicherheitsprüfung vom 17.10.2026 (geringfügige Informationspreisgabe; der Header erschien zuvor doppelt, weil er in zwei Ereignissen angehängt wurde).
  - Technisch: nur `plg_system_terminsuche` – `src/Extension/Terminsuche.php` (die eine `header('X-Terminsuche-404: …')`-Zeile in `errorPageBody()` wird an den neuen Parameter `diag_header` gekoppelt), neuer Parameter in `terminsuche.xml`, Sprachtexte DE/EN. Keine Änderung an Komponente, API, Datenbank oder an der Darstellung der 404-Seite. HSTS (Befund N3) wird nicht im Code gesetzt, sondern beim Hoster – nicht Teil dieses Pakets.

## 2.61.3 (Plugin 2.15.7)

- **Preisseiten: Kontakt-Kachel entfernt.** Die Kachel «Fragen oder Interesse?» mit dem Button «E-Mail schreiben» am Ende von /preise und /preise-vereine (alle Sprachen) entfällt vollständig. Damit gibt es auf den Preisseiten keinen E-Mail-Button mehr; Rückfragen laufen über den Fusszeilen-Link «Feedback».
- **Preisseite: Satz zu Vereinen angepasst.** «Bist du ein Verein?» heisst jetzt «Bist du in einem Verein?» (CH: «Bisch du i me Verein?», FR: «Fais-tu partie d’une association ?», IT: «Fai parte di un’associazione?», EN: «Are you in a club or association?»).
  - Technisch: `tmpl/premium/default.php` (Abschnitt entfernt) und `PremiumBillingTexts.php` (Schlüssel `clubLinkText`). Die Textschlüssel `contactTitle`, `contactText`, `contactBtn` und die Option «Kontakt-Adresse» bleiben bestehen, werden auf der Preisseite aber nicht mehr angezeigt. Keine Änderung an API, Datenbank oder Plugin.
  - Hinweis: Eine interne Testversion 2.61.2 (Kontakt-Kachel mit Button zum Feedback-Formular) wurde nur auf dem Testserver geprüft und nicht ausgeliefert; sie ist in 2.61.3 durch die vollständige Entfernung ersetzt.

## 2.61.1 (Plugin 2.15.7)

- **Organisation: E-Mail-Adresse als Name.** Wird beim Einladen kein Name eingegeben, aber eine E-Mail-Adresse, erscheint die Adresse automatisch als Bezeichnung des Mitglieds (auch bei «Per E-Mail senden» für eine Einladung ohne Namen). Die Bezeichnung liegt wie jeder Name nur im verschlüsselten Organisations-Tresor, der Server erhält sie nicht im Klartext. Ohne Name und ohne Adresse erscheint weiterhin die Kurzbezeichnung `#xxxx`. Der Hinweistext im Formular nennt das jetzt ausdrücklich.
- **Bestätigungsseite (Schlüssel-Mail-Link): klare Aussage.** Statt «Dein Ersatzschlüssel funktioniert» mit sofort sichtbarem Passwort-Formular zeigt die Seite jetzt «Dein Konto ist verifiziert» und «Deine E-Mail-Adresse … ist bestätigt und dein Schlüssel funktioniert. Du kannst Terminsuche.ch jetzt nutzen – du musst nichts weiter tun.» mit dem Haupt-Knopf «Jetzt anmelden». Der Hinweis, die Schlüssel-Mail aufzubewahren, steht darunter in kleiner Schrift. Das Formular «Neues Passwort setzen» ist nur noch auf Wunsch aufklappbar («Passwort vergessen? Neues Passwort setzen»); die Funktion selbst ist unverändert. Texte in DE/CH/FR/IT/EN.
  - Technisch: `survey.js`, Vorlage `survey/default.php`, `survey.{de,ch,fr,it,en}.json` (geändert: `keyPill`, `keyH`, `keyVerified`, `keyPwQ`, `keyToLogin`; neu: `keyKeep`, `keyMore`) und `org.js`. API und Datenbank unverändert.

## 2.61.0 (Plugin 2.15.7)

- **Organisation: Name und E-Mail der eingeladenen Person sind freiwillig; Einladung per E-Mail.** Beim Einladen eines Mitglieds (Reiter «Verwaltung») ist der Name jetzt freiwillig (ohne Namen erscheint wie bisher eine Kurzbezeichnung `#xxxx`, der Name lässt sich später ändern). Neu kann der Admin zusätzlich eine E-Mail-Adresse eingeben: Der Server sendet der Person den Einladungslink automatisch (Sprache der Mail wählbar: Deutsch, Schweizerdeutsch, Französisch, Italienisch, Englisch). Bei offenen Einladungen gibt es zusätzlich «Per E-Mail senden» (erzeugt einen neuen Link, der alte wird ungültig). Ohne Adresse bleibt alles wie bisher: Link kopieren und selbst weitergeben.
  - **Datenschutz:** Die Adresse wird nicht gespeichert und nicht protokolliert, der Name bleibt im verschlüsselten Organisations-Tresor. Der Einladungscode läuft für den Versand einmal durch den Server; gespeichert wird weiterhin nur sein Hash, Team-Schlüssel bleiben im Browser (der Code ist kein Verschlüsselungsschlüssel). Der Link in der Mail wird serverseitig aus der festen Basis-Adresse gebaut (nie aus Angaben des Browsers); die Mail enthält weder Namen noch Konto des Admins.
  - **Voraussetzung:** zuverlässiger Mail-Versand (SMTP), wie für die Schlüssel-Mail. Ist er nicht verfügbar, erscheint das E-Mail-Feld nicht. Schlägt nur der Versand fehl, bleibt die Einladung gültig und der Link wird angezeigt.
  - **Missbrauchsbremse:** höchstens 10 Einladungs-Mails je Minute und 100 je Tag und Client; nur das Admin-Konto einer Organisation mit aktiver Lizenz kann Einladungen auslösen.
  - Technisch: `org_invite`/`org_reinvite` nehmen die optionalen Felder `email` und `lang` an (additiv; ohne `email` unveränderte Antwort, mit `email` zusätzlich `mailed: true|false`). Neu: `FormApi::orgInviteAction()`, `FormApi::orgInviteMailText()`, `MailTexts::ORG` (FR/IT/EN). Keine Datenbankänderung.
- **Konto: «Mein Konto und alle Daten löschen».** Neue Option unter «Konto-Einstellungen» (für alle Konten). Sie entfernt das Konto zusammen mit allen darin gespeicherten Umfragen und Terminsuchen (laufende und abgeschlossene, samt Antworten und Anhängen). Voraussetzung: Bestätigung per Häkchen und Eingabe des aktuellen Passworts. Weil der Server die Umfragen eines Kontos nicht kennt (Zero-Knowledge), löscht der Browser jede im Konto gespeicherte Umfrage mit ihrem Admin-Token und danach das Konto. Ablauf: Passwort prüfen → Organisations-Admin ausschliessen (dieses Konto muss zuerst die Organisation löschen) → Umfragen löschen (mit Fortschrittsanzeige, bei Rate-Limit automatische Wiederholung) → Tresor leeren → Konto löschen. Schlägt das Löschen einzelner Umfragen fehl (z. B. Netzwerk), wird das Konto NICHT gelöscht und bereits gelöschte Einträge verschwinden aus dem Tresor; ein erneuter Versuch löscht den Rest. Umfragen, deren Admin-Link nicht im Konto liegt, sowie Bestellungen und Rechnungen eines Abos sind nicht betroffen. Die bisherige Schaltfläche «Konto löschen» (Umfragen bleiben bestehen) ist unverändert.
  - Technisch: nur `survey.js` und die Vorlage `survey/default.php`; der bestehende API-Vertrag (`acc_delete`, `delete`) ist unverändert. Neue Texte in DE/CH/FR/IT/EN.

## 2.60.0 (Plugin 2.15.7)

- **Online-Zahlung über Payrexx (neu, standardmässig AUS).** Neue Optionen unter «Komponenten → Terminsuche → Optionen → Payrexx (Online-Zahlung)»: Schalter, Instanzname, API-Schlüssel, Webhook-Schlüssel. Solange der Schalter auf «Nein» steht, verhält sich alles wie in 2.59.19 (nur QR-Rechnung, nur Jahresabo). Es ändert sich nichts an Umfragen, Links, Verschlüsselung oder der Datenbank (keine neuen Tabellen/Spalten).
  - **Ablauf:** Bestellung → Lizenzschlüssel wird angezeigt (und per Mail gesendet) → «Jetzt online bezahlen» → Zahlungsseite von Payrexx (Karte, TWINT u. a.; es werden keine Skripte von Payrexx eingebunden, Zahlungsdaten berühren diesen Server nie) → Rückkehr auf die Preise-Seite → Freischaltung erst nach bestätigtem Webhook. Die Rechnung mit QR-Zahlteil bleibt als Alternative bestehen und wird im Backend wie bisher als bezahlt erfasst.
  - **Monatsabo** ist mit aktiver Online-Zahlung bestellbar (Vereinsrabatt weiterhin nur für Jahresabos). Verlängerungsrechnungen enthalten zusätzlich den Zahlungslink. Hinweis: Die Verlängerung wird vorerst vom Kunden per Link bezahlt, nicht automatisch belastet.
  - **Sicherheit:** Ein Webhook allein schaltet nie frei. (1) Ist ein Webhook-Schlüssel hinterlegt, wird die Signatur (`X-Webhook-Signature`, HMAC-SHA256 über den unveränderten Body) geprüft und bei Fehler sofort verworfen. (2) Danach wird die Transaktion direkt bei Payrexx abgefragt; nur bei Status «confirmed», gleicher Bestellnummer und gleichem Betrag (CHF) wird die Zahlung gebucht. Bei Abweichung bleibt die Bestellung offen und es entsteht ein Journal-Eintrag. Doppelzahlungen und Zahlungen auf nicht mehr offene Bestellungen verlängern nichts, erscheinen aber im Journal («Rückerstattung prüfen»). Der Zahlungslink leitet ausschliesslich auf https-Adressen unter `payrexx.com` weiter.
  - **Einrichtung:** In Payrexx einen API-Schlüssel anlegen und einen Webhook (Typ «Transaktion», Inhaltstyp «JSON») auf `https://terminsuche.ch/index.php?option=com_terminsuche&task=api.license&format=raw&action=webhook&provider=payrexx` eintragen; Instanzname, API-Schlüssel und Webhook-Schlüssel in den Optionen hinterlegen. Voraussetzung wie bisher: «Premium aktivierbar» = Ja und vollständige Rechnungsangaben (IBAN, Adresse).
  - Technisch: neue Klasse `PayrexxPayment` (nur PHP-cURL, kein SDK), neue API-Aktion `pay` (Gateway beim Klick erstellen und weiterleiten), `Payments::provider()` mit optionalen Optionen, `LicenseApi::webhook()` mit Betragsprüfung, Rate-Limit und Journal. Neue Texte in DE/CH/FR/IT/EN (Bestellformular, Mails) und DE/EN (Backend).

## 2.59.19 (Plugin 2.15.7)

- **Härtung nach dem XSS-Test (keine Funktionsänderung, bestehende Umfragen/Links unberührt).**
  - **Fehlerseiten (z. B. 404) erhalten jetzt dieselben Sicherheits-Header** wie die übrigen Website-Seiten (Content-Security-Policy, Referrer-Policy, Permissions-Policy). Bisher fehlten sie dort, weil Joomla Fehlerseiten als Dokumenttyp «error» ausliefert.
  - **Werkzeugseiten (Terminsuche, Umfragen): überflüssige Inline-Skripte des Templates/Page Builders werden nicht mehr ausgeliefert.** Die strenge Richtlinie `script-src 'self'` blockierte sie ohnehin (Konsolenfehler, keine Funktion). Skripte mit `src` und Datenblöcke (JSON) bleiben unberührt.
  - **Umfrage: defekte Einzel-Optionen** (z. B. `null` statt Objekt in einer manipulierten Umfrage) werden ignoriert, statt die ganze Umfrage zum Absturz zu bringen (`validForm()`, `survey.js`). Gültige Umfragen laden unverändert.

## 2.59.18 (Plugin 2.15.6)

- **Startseiten: Premium-Karte («Jetzt kostenlos starten – wenn du bereit bist, auf Premium upgraden») wieder als Karte.** Der Kartenrahmen (inkl. Stern-Symbol, Tonwechsel orange) ging verloren, weil der visuelle Editor des Page Builders umhüllende `<div>`/`<svg>` beim Bearbeiten entfernt. Das Plugin setzt den Rahmen beim Ausliefern in allen Sprachen wieder ein (nur wenn er fehlt; Konto-Karte und übrige Blöcke unberührt; Seiteninhalt in der Datenbank wird nicht verändert). Hinweis: diesen Block nicht im visuellen Editor, sondern nur über «Source code» bearbeiten.

## 2.59.17 (Plugin 2.15.5)

- **404-Seite: 3D-Neigung der grossen «404»** bei Mausbewegung bzw. Tippen/Wischen, wie im Hero von Impressum und Datenschutz (`common.js`, `common.css`). Bei «Bewegung reduzieren» und ohne JavaScript bleibt die Seite ruhig bzw. nur pulsierend. Reine Darstellung.

## 2.59.16 (Plugin 2.15.5)

- **404-Seite: Fehlerursache behoben.** In Joomla 6 hat das Fehlerdokument keine Methode `getError()`; das Plugin liest den Fehler nun über eine Reflexion bzw. weiterhin über `getError()`, falls vorhanden.

## 2.59.15 (Plugin 2.15.4)

- **404-Seite: Diagnose-Header nennt nun tatsächlich Klasse, Meldung und Zeile des Fehlers** (in 2.59.14 war die Änderung versehentlich nicht enthalten).

## 2.59.14 (Plugin 2.15.3)

- **404-Seite: Diagnose erweitert.** Der Diagnose-Header `X-Terminsuche-404` nennt bei einem Fehler Klasse, Meldung und Zeile.

## 2.59.13 (Plugin 2.15.2)

- **404-Seite: robustere Erkennung und Diagnose.** Die Fehlerseite wird nun über Statuscode, Fehlerdokument oder Antwort-Header als 404 erkannt. Der Antwort-Header `X-Terminsuche-404` nennt den Grund, falls die Seite nicht ersetzt wird (nur Diagnose, keine Inhalte).

## 2.59.12 (Plugin 2.15.1)

- **404-Seite: zweiter Weg zum Ersetzen.** In 2.15.0 griff die gestaltete Fehlerseite auf dem Live-System nicht, weil Joomla die Fehlerseite über die Anwendung ausgibt. Das Plugin ersetzt den Inhalt der 404-Seite jetzt zusätzlich direkt im Seitentext (nur bei Fehlercode 404, idempotent, bei Zweifel bleibt die Joomla-Seite).

## 2.59.11 (Plugin 2.15.0)

- **Gestaltete Fehlerseite 404 in allen fünf Sprachen.** Nicht gefundene Seiten zeigen statt der nüchternen Joomla-Meldung eine Seite im Design von Impressum und Datenschutz: grosse, pulsierende «404» in animierten Ringen, kurzer Text, drei Schaltflächen (Startseite, Neue Terminsuche, Neue Umfrage) und Links zu Funktionen, Anleitung und FAQ. Kopfzeile, Fusszeile und Sprachmenü bleiben erhalten (das Sprachmenü führt auf die Startseiten). Der HTTP-Status bleibt 404, die Seite ist `noindex`. Andere Fehlercodes, JSON/API und der Seitenbau-Editor bleiben unverändert; bei jedem Fehler im Filter erscheint die ursprüngliche Joomla-Seite. Plugin-Option «Gestaltete Fehlerseite 404» (Standard: Ja). Bewegung wird bei «Bewegung reduzieren» abgeschaltet.

## 2.59.10 (Plugin 2.14.1)

- **Übergabe der Anmeldung beim Domainwechsel wieder entfernt (Sicherheit vor Komfort).** Die in 2.59.9 eingeführte Mitgabe der Sitzung im URL-Fragment ist gestrichen. Die Anmeldung gilt wieder nur für die jeweilige Domain und den Browser-Tab; beim Wechsel auf eine andere Domain meldet man sich neu an. Ein eventuell noch vorhandenes Fragment `#tsx=…` wird ungelesen aus der Adresse entfernt. Der Anmeldestatus im Seitenkopf (2.59.8) bleibt.

## 2.59.9 (Plugin 2.14.1)

- **Anmeldung überlebt den Sprachwechsel (Mehrdomain-Modus).** Jede Domain hat einen eigenen Browser-Speicher, daher ging die Anmeldung beim Wechsel z. B. von terminsuche.ch auf trouvedate.ch verloren. Beim Klick auf eine Sprache einer anderen Domain wird die bestehende Tab-Sitzung einmalig im URL-Fragment (`#tsx=…`, wird nie an den Server gesendet) mitgegeben; die Zielseite übernimmt sie sofort und entfernt das Fragment aus der Adresse. Gilt für Website-Seiten (`common.js`) sowie Terminsuche und Umfragen (`termin.js`, `survey.js`). Nur zu Adressen des Sprachmenüs, nur https, nie bei bereits vorhandenem Fragment. Ohne Anmeldung unverändert.

## 2.59.8 (Plugin 2.14.1)

- **Anmeldestatus auf allen Website-Seiten.** Wer im Konto angemeldet ist, sieht im Seitenkopf der Website-Seiten (Startseite, Funktionen, FAQ usw.) statt «Anmelden» den Benutzernamen bzw. die E-Mail-Adresse – wie in den Werkzeugen. `common.js` liest dafür nur die bestehende Tab-Sitzung (`tsu_acc_sess`, max. 8 Stunden); nichts wird gespeichert oder übertragen. Ohne Sitzung bleibt «Anmelden» unverändert. Alle 5 Sprachen (Tooltip «Angemeldet als …»).

## 2.59.7 (Plugin 2.14.1)

- **Fix strenge Skript-Richtlinie:** Der Aufruf lief zu früh (vor dem Setzen der Grundrichtlinie in `onBeforeRespond`), deshalb wurde der Report-Only-Header nie gesendet. Berechnung jetzt am Ende von `onBeforeRespond`, wenn Seitentext und Grundrichtlinie feststehen. Keine Änderung bei Einstellung «Aus».

## 2.59.6 (Plugin 2.14.0)

- **Strenge Skript-Richtlinie für Website-Seiten (optional, Standard aus).** Neuer Plugin-Parameter «Strenge Skript-Richtlinie» (`site_csp_strict` = Aus | Nur melden | Erzwingen). Statt `'unsafe-inline'` erlaubt `script-src` nur noch `'self'` und die SHA-256-Hashes der tatsächlich ausgelieferten Inline-Skripte (Hash statt Nonce, damit Seiten-Caches nicht kollidieren; JSON-/JSON-LD-Blöcke werden nicht ausgeführt und brauchen keinen Hash). «Nur melden» sendet die strenge Richtlinie zusätzlich als Report-Only, die bisherige bleibt wirksam. Stile bleiben `'unsafe-inline'`. BACKWARD COMPATIBILITY: Standard «Aus» = Verhalten wie bisher; Fehler beim Berechnen lassen die bisherige Richtlinie stehen. Werkzeugseiten (eigene, bereits strenge Richtlinie) unverändert.

## 2.59.5 (Plugin 2.13.0)

- **Seitentitel FR/IT/EN aussagekräftiger** (wie DE: Nutzen + Stichwort, ≤ 60 Zeichen), z. B. «Sondage de dates gratuit et chiffré», «Guida: creare, condividere, analizzare», «Free encrypted scheduling polls»; ebenso die Titel der Werkzeugseiten («Créer un sondage de dates», «Creare sondaggi e questionari», «Create a date poll»). Nur Titel (`Lang::TITLES`, `Lang::SITE`); Adressen, Inhalte, DE und CH unverändert. Pläne-/Preise-Titel behalten die Marke terminsuche.ch.

## 2.59.4 (Plugin 2.13.0)

- **Werkzeugseiten (Terminsuche, Umfrage): Texte kommen jetzt vom Server.** Bisher waren alle rund 190 Texte (auch die H1) im HTML leer und wurden erst vom JavaScript gefüllt (bei FR/IT/EN nach einer Wörterbuch-Anfrage). Neu setzt das Plugin die Texte der Seitensprache schon ins HTML (`Service/Prefill.php`): sofort sichtbar, kein Aufblitzen, auch ohne JavaScript lesbar (Suchmaschinen, Vorschau). BACKWARD COMPATIBILITY: nur leere Elemente und fehlende Attribute werden ergänzt; das JavaScript setzt danach denselben Text wie bisher. Die Anmelde-Schaltfläche bleibt leer (richtet sich nach Anmeldung). Fehlt ein Wörterbuch, bleibt alles wie bisher.
- **Wörterbücher de/ch als Dateien** (`media/i18n/{termin,survey}.{de,ch}.json`), erzeugt aus den Wörterbüchern im JS mit `tools/gen_i18n.js` (nur für das Vorausfüllen; die Seiten selbst nutzen weiter das JS). Nach Textänderungen im JS neu erzeugen.
- **Startseite und Seiten mit Karten:** Karten einer Reihe sind gleich hoch; der Knopf unter einer Karte sitzt unten in der Karte (reine CSS-Darstellung in `common.css`, Page-Builder-Inhalt unverändert).
- **Premium-Funktionen FR:** Meta-Beschreibung auf 136 Zeichen gekürzt (vorher 175).

## 2.59.3 (Plugin 2.12.1)

- **Datums-Chips der Terminsuche wechseln beim Sprachwechsel mit** (Wochentag in der neuen Sprache, z. B. «Fr» → «ve»); Eingaben bleiben unverändert.

## 2.59.2 (Plugin 2.12.1)

- **Sprachwechsel mitten in der Erfassung (Mehrdomain-Modus) verliert keine Eingaben mehr.** Zur Domain der Zielsprache wird nur noch auf der unberührten Startseite gewechselt. Sobald in der Terminsuche das Formular oder eine Umfrage geöffnet ist bzw. in der Umfrage-Erstellung etwas erfasst wurde, bleibt die Seite stehen und nur die Sprache wechselt (wie im Präfix-Modell). Die Adresse bleibt dabei unverändert; Teilnehmer- und Umfrage-Links entstehen auf der Domain der gewählten Sprache.
- **BACKWARD COMPATIBILITY:** Präfix-Modell (Mehrere Domains aus) unverändert.

## 2.59.1 (Plugin 2.12.1)

- **SVG-Logo im Seitenkopf senkrecht mittig:** Zeilenhöhe und Abstand des Template-Blocks schoben das Logo nach oben; neu mittig zur Kopfzeile (nur wenn ein SVG-Logo gesetzt ist, Textlogo unverändert).

## 2.59.0 (Plugin 2.12.0)

- **Eigenes SVG-Logo je Sprache bzw. Domain (Plugin-Optionen «Logo (SVG) …», je Sprache ein Pfad, z. B. `images/logo-fr.svg`; dazu «Logohöhe», Standard 36 px).** Das Logo ersetzt das Textlogo «terminsuche» im Seitenkopf der Website und auf den Werkzeugseiten (Terminsuche, Umfrage). Gewählt wird nach der Sprache der Seite – also auf trouvedate.ch das französische Logo, auf finddate.ch das englische.
- **BACKWARD COMPATIBILITY:** Ohne Eintrag, bei ungültigem Pfad (nur `.svg` auf dieser Website, kein `..`) oder fehlender Datei bleibt das bisherige Textlogo. Link und Titel des Logos bleiben unverändert; das Bild kommt von der eigenen Domain (CSP unverändert).

## 2.58.0 (Plugin 2.11.0)

- **Eine Domain je Sprache (optional, Plugin-Option «Mehrere Domains», Standard aus).** terminsuche.ch (Deutsch), trouvedate.ch (Französisch), trovadata.ch (Italienisch), finddate.ch (Englisch), terminsuechi.ch (Schweizerdeutsch, voll nutzbar, `noindex, follow`). Adressen tragen keinen Sprachpräfix mehr (`trouvedate.ch/sondages`). Aktiv nur an diesen Domains; auf Testservern und unter anderen Hostnamen bleibt das Präfix-Modell (`/fr/…`) unverändert.
- **BACKWARD COMPATIBILITY:** Alle bisherigen Adressen mit Präfix (`terminsuche.ch/fr/sondages`, geteilte Links `/fr/?p=<ID>#<Schlüssel>`, `/fr/u/<ID>`, `/ch/…`, Landingpages) leiten per 301 auf die Domain der Sprache um; Abfrageteil bleibt, das `#`-Fragment mit dem Schlüssel behält der Browser (verlässt ihn nie). Alte deutsche Adressen ohne Präfix bleiben unverändert. `www.` der Sprachdomains leitet auf die Domain ohne `www.` um. Nicht-GET-Anfragen mit Präfix laufen wie bisher.
- **Google:** canonical, hreflang (`de`, `de-CH`, `x-default` → terminsuche.ch; `fr`/`it`/`en` → eigene Domain, gegenseitig), JSON-LD (mit `sameAs` zwischen den Domains) und `sitemap.xml` je Domain (nur eigene Adressen, mit Alternativen auf den anderen Domains; terminsuechi.ch ohne Einträge). `robots.txt` je Domain aus `robots-base.txt` mit der Sitemap der aufgerufenen Domain.
- **Links:** Teilnehmer- und Umfrage-Links entstehen auf der Domain der Sprache, in der die Umfrage angelegt wird. Interne Links der Seiten (`/fr/faq`) werden zu sauberen Adressen der Sprachdomain umgeschrieben. Das Sprachmenü wechselt in den Werkzeugen auf die Domain der Zielsprache (Abfrage und Fragment bleiben erhalten).
- **Konto und 2FA:** Konto, Anmeldung und Bezahlung laufen auf jeder Domain. Gespeicherte Daten im Browser (Konto, Schlüsselbund) sind je Domain getrennt. Passkeys sind an die Domain gebunden: neue Passkeys speichern ihre Domain (`rp`), die Anmeldung bietet nur die Passkeys der aufgerufenen Domain an und weist sonst auf die Domain des Passkeys hin; Authenticator-App und Wiederherstellungscodes gelten überall. Bisherige Passkeys gehören automatisch zu terminsuche.ch.
- Keine Datenbankänderung.

## 2.57.0 (Plugin 2.10.0)

- **Strukturierte Daten (JSON-LD) für Google, Gemini und andere KI-Dienste.** Startseite (de/fr/it/en): Organization, WebSite und WebApplication (kostenlos, CHF 0, Funktionsliste). FAQ-Seite und Doodle-Landingpages: WebPage und FAQPage, gelesen aus den `<details>`-Fragen der Seite (nur Seitentext, keine Umfragedaten). Nicht auf schweizerdeutschen Seiten (noindex), Werkzeugen und Umfrage-Links.
- **Doodle-/Nuudel-Alternative (Landingpages 67–71) besser auffindbar.** Neu in `sitemap.xml` (de, fr, it, en und ch), mit canonical und hreflang-Verbund (`de`, `de-CH`, `x-default` auf die deutsche Seite); die schweizerdeutsche Variante trägt wie alle `/ch/`-Seiten `noindex, follow`. Das Sprachmenü führt auf diesen Seiten jetzt auf die richtigen Adressen der anderen Sprachen (zuvor nicht vorhandene wie `/fr/doodle-alternative`). Das Routing bleibt unverändert (eigene Menüeinträge, neue Tabelle `Lang::LANDING` nur für Kopfangaben).
- Keine Datenbankänderung.

## 2.56.0 (Plugin 2.9.0)

- **Deutsche Seite ist in Google (auch in der Schweiz) wirklich die Standardseite.** Schweizerdeutsche Seiten (`/ch/…`) tragen jetzt `<meta name="robots" content="noindex, follow">`; sie bleiben erreichbar, im Sprachmenü wählbar und crawlbar (nicht in der robots.txt sperren, sonst sieht Google das noindex nicht), erscheinen aber nicht mehr in den Suchergebnissen. Die deutsche Seite trägt hreflang `de`, `de-CH` (Nutzer mit Schweizer Spracheinstellung erhalten Deutsch) und `x-default`; zuvor ging `de` verloren, weil Joomla Head-Links nach Adresse schlüsselt. Gleiches in der `sitemap.xml` (`de-CH` ergänzt). Die ch-Seiten bleiben vorerst in der Sitemap, damit Google sie rasch neu liest (später entfernbar).
- Keine Datenbankänderung. Backend unverändert.

## 2.55.0

- **Speicher-Wächter (Warnung per Mail, bevor der Platz knapp wird).** Neuer Bereich «Speicher-Wächter» in den Komponenten-Optionen und im Backend-Dashboard. Überwacht: Umfragedaten gegen die Speichergrenze der Komponente, die Datenbank gegen ein Kontingent, den Webspace dieser Installation (plus anderweitig belegter Platz) gegen das Hosting-Kontingent sowie den freien Platz des Server-Datenträgers. Stufen: Warnung (Standard 80 %) und kritisch (92 %); Datenträger: unter 5 % frei = kritisch, unter 10 % = Warnung. Mails nur bei Verschlechterung oder als Erinnerung (Warnung alle 7 Tage, kritisch täglich), über den Joomla-Mailer (SMTP). Auslöser: Cron-Aufruf `index.php?option=com_terminsuche&task=api.monitor&format=raw&key=<Schlüssel>` (Schlüssel in den Optionen, ohne Schlüssel deaktiviert, Antwort ohne Messwerte), Öffnen des Dashboards (gedrosselt, Standard 6 h) und «Jetzt prüfen» / «Testmail senden» im Dashboard. Gemessen werden nur Grössen, keine Inhalte.
- Keine Datenbankänderung (Zustand in der bestehenden Tabelle `meta`), Plugin unverändert. Backend-Texte de/en.

## 2.54.1

- **2FA-Reset durch Org-Admin.** Verlangt die Organisation die 2FA, kann der Admin in «Verwaltung» bei einem Mitglied «2FA zurücksetzen» wählen (Bestätigung vorher). Wirkt sofort und entfernt nur den zweiten Faktor (Methoden, Wiederherstellungscodes, Sitzungen, Fehlzähler); Passwort, Tresor und Ersatzschlüssel bleiben unverändert. Das Mitglied meldet sich danach nur mit Passwort an, muss wegen der Pflicht die 2FA neu einrichten und sieht im Konto den Hinweis mit Datum («Deine 2FA wurde am … von deiner Organisation zurückgesetzt»). Auflagen: nur Admin mit eigener aktiver 2FA und gültigem Token, nur bei eingeschalteter Pflicht, nur normale Mitglieder derselben Organisation (nicht sich selbst, nicht andere Admins). Neue API-Aktion `org_mfa_reset`; Fehler `mfa_not_required` (409). Texte in allen 5 Sprachen.
- Keine Datenbankänderung; Plugin unverändert. Zusätzlich auf der Website (Seiten, nicht im Paket): Abschnitt «2FA» in der Konto-Hilfe und drei FAQ-Einträge, je 5 Sprachen.

## 2.54.0

- **Zwei-Faktor-Authentifizierung (2FA) für Konten – freiwillig.** Im Konto (Bereich «Zwei-Faktor-Authentifizierung») lassen sich mehrere Methoden kombinieren: Authenticator-App (TOTP), Passkey und Sicherheitsschlüssel (WebAuthn, z. B. YubiKey) sowie 10 einmalige Wiederherstellungscodes. Nach dem Passwort folgt beim Anmelden ein zweiter Schritt (Terminsuche-Seite und Konto-Seite, alle 5 Sprachen). Der Tresor bleibt weiterhin nur mit dem Passwort verschlüsselt (Zero-Knowledge unverändert); die 2FA ist ein zusätzliches serverseitiges Tor vor allen Passwort- und Ersatzschlüssel-Aktionen. Der Ersatzschlüssel umgeht die 2FA nicht – Ausweg sind die Wiederherstellungscodes.
- **Pflicht-2FA für Organisationen.** Admins können «2FA für alle Mitglieder verlangen» einschalten (nur mit eigener aktiver 2FA). Mitglieder ohne 2FA sehen die Teams erst nach der Einrichtung; die letzte Methode kann bei Pflicht nicht entfernt werden. Admins sehen je Mitglied «2FA aktiv / keine 2FA».
- **Sicherheit.** TOTP-Geheimnisse werden verschlüsselt abgelegt (AES-256-GCM), bei Passkeys nur der öffentliche Schlüssel; Wiederherstellungscodes nur als Hash. Replay-Schutz (TOTP-Zeitfenster, WebAuthn-Zähler, einmalige Challenges), Begrenzung offener Anmeldungen und eskalierende Sperre bei Fehlversuchen (getrennt vom Passwortzähler).
- **Open Source.** Verwendet: lbuchs/WebAuthn und RobThree/TwoFactorAuth (beide MIT), unverändert mitgeliefert, Details in `com/admin/lib/THIRD-PARTY.md`. QR-Code lokal als SVG (keine externen Dienste).
- Datenbank: neue Spalte `orgs.mfa_required` (Update-Skript `2.54.0.sql`, Standard 0). Bestehende Konten und Umfragen unverändert; ohne 2FA verhält sich die Anmeldung wie bisher. Plugin unverändert.

## 2.53.5

- **Datenbudget (Missbrauchsschutz).** Neu zählt die API die geschriebenen Bytes (neue Umfragen und Stimmen) je Client und Tag (50 MB; IP nur als HMAC). Darüber: Fehler `quota` (429) bis zum Ablauf der 24 Stunden. Normale Nutzung (rund 100 Bytes je Stimme) ist nicht betroffen.
- **Globale Speichergrenze.** Neue Komponenten-Option «Speichergrenze Umfragedaten (MB)» (`max_storage_mb`, Standard 3072, 0 = aus). Ist die Grösse der Tabellen polls + poll_votes erreicht (Messung über information_schema), werden keine neuen Umfragen/Stimmen mehr angenommen (`storage_full`, 507); bestehende Daten bleiben unberührt. Bei Stimmen nur stichprobenartig (1:20).
- Keine Datenbankänderung, Plugin unverändert.

## 2.53.4 (Plugin 2.8.7)

- **SEO: Deutsche Seite als Standard.** Die schweizerdeutschen Seiten (`/ch/…`) sind nicht mehr Teil des hreflang-Verbunds (weder in den `<head>`-Links noch in der Sitemap) und tragen selbst keine hreflang-Links. Bisher war `/ch` als `de-CH` markiert und wurde Nutzern in der Schweiz bevorzugt gezeigt. `x-default` und `de` zeigen auf die deutsche Seite. Die Seiten bleiben erreichbar, im Sprachmenü wählbar und in der Sitemap (ohne Alternativen). Ob Google die Änderung übernimmt, dauert erfahrungsgemäss Tage bis Wochen.

## 2.53.3

- **Schutz bei Premium-Umfragen mit sehr grossen Antworten:** Ab 500 Antworten wird die Gesamtgrösse aller Antworten einer Premium-Umfrage begrenzt (25 MB, `PRO_MAX_BYTES`), weil der Abruf alle Antworten in einer Serverantwort liefert (Messung lokal: 4 KB je Antwort ×10'000 = 39 MB Antwort und ca. 94 MB PHP-Speicher; bei 20 KB je Antwort Abbruch bei 128 MB). Normale Antworten (ca. 100 Byte bis wenige KB) sind nicht betroffen; Gratis-Umfragen unverändert.
- **Meldung bei erreichtem Limit:** Beim Abstimmen in einer vollen Umfrage erscheint jetzt «Die maximale Anzahl Antworten ist erreicht …» (DE, CH, FR, IT, EN) statt «Serverfehler».
- Lasttest lokal (Chromium, 10'000 Antworten): Admin-Ansicht lädt in ca. 13 s, Teilnehmeransicht 10–16 s, Excel-Export 1.6 s (1.9 MB), Stimme 10'000 wird angenommen, Stimme 10'001 abgelehnt.

## 2.53.2

- **Premium-Limit 10'000 Antworten** (statt 5000) für Umfragen, die mit aktivem Lizenzschlüssel erstellt wurden; Gratis bleibt bei 500. Das Limit gilt immer in der aktuellen Höhe für alle Premium-Umfragen (auch solche, die mit 2.53.0/2.53.1 erstellt wurden). Mehr als 10'000 nur über den Support.
- Texte der Funktionslisten (Gratis/Pro) in DE, CH, FR, IT, EN: «Bis zu 10’000 Teilnehmende pro Umfrage» statt «Mehr als 500».
- FAQ (Obergrenze) und Datenschutzerklärung wurden direkt im Page Builder angepasst, nicht Teil dieses Pakets.

## 2.53.1

- **Rechtschreib-/Texte-Durchgang (Komponententexte):** Schweizerdeutsch «Widerkehrendi» → «Wiederkehrendi», «Ihrichtigshilf» → «Iirichtigshilf» (Premium-Funktionen/Preise), «Vilicht» → «Villicht» (Vorlagen, einheitlich mit der App); Französisch «Pouvez-vous lire mes contenus ?» → «Peux-tu lire mes contenus ?» (Du-Regel, auch im FAQ-Schema der Preisseite); einheitlich typografische Apostrophe (’) in den Preisseiten FR/IT.
- Die Texte der Page-Builder-Seiten (FR «vous» → «tu» auf Terminumfrage, Freitext-Abstimmung, Impressum, Doodle-Alternative; Apostrophe FR/IT/EN; «Vilicht» → «Villicht» CH) wurden direkt in Joomla angepasst, nicht Teil dieses Pakets.

## 2.53.0

- **Premium: mehr als 500 Antworten.** Umfragen (Termin, Freitext, Eintragungsliste), die mit aktivem Premium-Lizenzschlüssel erstellt werden, nehmen bis zu 5000 Antworten an. Alle anderen Umfragen (auch bestehende) bleiben bei 500. Der Lizenzschlüssel wird dafür nicht gespeichert, nur das Limit je Umfrage (neue Spalte `max_votes`, Standard 0 = 500; Datenbank-Update `2.53.0.sql`). Fehlt die Spalte, funktioniert alles wie bisher.
- termin.js sendet den Lizenzschlüssel beim Erstellen immer mit, wenn einer eingegeben ist.
- Lokal mit SQLite getestet: gratis lehnt die 501. Stimme ab, mit Lizenz sind 520 Stimmen möglich, ohne Spalte läuft die Gratis-Logik unverändert. Nicht getestet: echte MySQL-Umgebung, 5000 Stimmen, Oberfläche im Browser.

## 2.52.9

- **Schweizerdeutsch:** Titel der Preisseite jetzt «Plän & Priise» (Browser-Titel, Meta-Description, Schaltfläche «Plän und Priise»); Vereinsseite «Priise für Verein»; Fusszeile «Priise» (Terminsuche, Umfragen).
- Texte im Page Builder (FAQ, Anleitung, Fusszeile) wurden direkt in Joomla angepasst und sind nicht Teil dieses Pakets: FAQ «Wie exportiere ich?» nennt PDF/Drucken, FAQ «nachträglich ändern» nennt die Beschreibung, Anleitung führt PDF/Drucken auf; die französische FAQ hat ihr Auf-/Zuklappen (Details/Summary) zurück.

## 2.52.8

Begriffe vereinheitlicht (Entscheide vom 12.10.2026):
- **Excel:** Schaltfläche und Meldung heissen überall «Excel-Export» / «Excel-Export erstellt.» (bisher in Terminsuche/Umfragen DE «Excel-Auswertung», CH «Excel-Uuswärtig»/«Excel-Uswärtig», Umfragen-Meldung «Excel-Datei erstellt.»).
- **Team:** «Im Team-Bereich speichern» (CH «spichere») in org.js, Funktionsübersicht und Premium-Texte; fr «Enregistrer dans l’espace d’équipe», it «Salva nell’area del team», en «Save to team space».
- **Antwortreihenfolge in Beschriftungen:** «Ja / Nein / Vielleicht» (CH «Ja / Nei / Villicht», fr «Oui / Non / Peut-être», it «Sì / No / Forse», en «Yes / No / Maybe») in der Antwortart-Auswahl; ebenso in den Meta-Descriptions. Ablauf beim Antippen, Spaltenreihenfolge und gespeicherte Stimmen bleiben unverändert.

## 2.52.7

- **Meta-Descriptions:** Die 33 französischen, italienischen und englischen Seiten (Startseite, Funktionen, Terminumfrage, Freitext-Abstimmung, Eintragungslisten, Sicherheit, Konto-Hilfe, Anleitung, FAQ, Feedback, Fragebogen) trugen bisher die deutsche Beschreibung; jetzt je Sprache übersetzt (`Lang::DESCS`). Die Werkzeugseiten «Terminsuche» und «Umfragen» hatten in allen Sprachen keine Beschreibung und erhalten jetzt eine.
- **Impressum und Datenschutz** erscheinen nicht mehr in Suchmaschinen: `robots: noindex, follow` in allen 5 Sprachen, ohne hreflang-Alternativen und nicht mehr in `/sitemap.xml` (80 statt 90 Adressen). Die Seiten bleiben für Besucher unverändert.
- Plugin 2.8.6. Schweizerdeutsch behält die deutschen Beschreibungen (Suchmaschinen erwarten Hochdeutsch).

## 2.52.6

- **Plugin 2.8.5 – Sitemap:** `/sitemap.xml` wird jetzt vom Plugin erzeugt (alle Seiten in allen 5 Sprachen = 90 Adressen, mit hreflang-Alternativen und x-default). Neue Seiten oder Sprachen erscheinen automatisch.
- Voraussetzung (manuell): eine statische `sitemap.xml` im Webroot löschen und in der `.htaccess` die Regel `RewriteRule ^sitemap\.xml$ index.php [L]` ergänzen (siehe `htaccess-sitemap-2.52.6.txt`).

## 2.52.5

- **Plugin 2.8.4:** Fehler in der 301-Weiterleitung von `/index.php/<seite>` behoben (ungültiges Suchmuster; die Weiterleitung griff in 2.52.4 nicht). Bisher hat sie das Joomla-Plugin «System – SEF» erledigt.
- Hinweis zur Konfiguration: Mit eingeschaltetem URL-Rewriting müssen im Joomla-Plugin «System – SEF» **«Strikte Weiterleitung»** und **«Strenge Handhabung von index.php»** auf **Nein** stehen. Sonst leitet Joomla die intern umgeschriebenen Seiten (fr/it/en, /preise) auf Adressen wie `/?option=…` um.

## 2.52.4

### SEO: saubere Adressen
- **Plugin 2.8.3 – Canonical-Link** auf allen bekannten Seiten und Werkzeugen (Startseite, Seiten des Page Builders, Terminsuche, Umfragen, Premium-Seiten; je Sprache mit eigener Adresse, ohne Abfrageteil).
- **Plugin 2.8.3 – 301-Weiterleitung** von `/index.php/<seite>` auf `/<seite>` (nur GET/HEAD; `/index.php?option=…` und die API bleiben unberührt).
- Empfehlung (Joomla-Konfiguration, manuell): «URL-Rewriting» einschalten, damit die Komponente von sich aus Adressen ohne `/index.php/` erzeugt.

## 2.52.3

### Sicherheit
- **Plugin 2.8.2:** Website-Seiten (Page Builder, Joomla) senden jetzt `Referrer-Policy: no-referrer` und eine `Permissions-Policy` (wie in der Datenschutzerklärung beschrieben). Die Werkzeugseiten behalten ihre strengere Richtlinie.
- **Content-Security-Policy für Website-Seiten:** neuer Plugin-Parameter «Inhaltsrichtlinie (CSP) der Website-Seiten» (Aus / Nur melden / Erzwingen). Standard: **Nur melden** (`Content-Security-Policy-Report-Only`, blockiert nichts). Gilt nur für Besucher ohne Anmeldung. `unsafe-inline` bleibt für Skripte/Stile erlaubt (Page Builder), fremde Quellen, Plug-ins, `base`-Umbiegen und fremde Formularziele werden gemeldet bzw. blockiert.
- **Generator-Angabe «Joomla!»** wird aus dem Seitenkopf entfernt.
- **survey.js:** Bildoptionen im Editor laufen ebenfalls durch den Bildfilter (`safeImg`).
- Neu im Projekt: `.htaccess`-Snippet, das Standarddateien mit Versionshinweisen (README.txt, htaccess.txt, web.config.txt, Manifest-XML) sperrt.
- XSS-/Injection-Test der App (lokal, Chromium): feindliche Titel, Beschreibungen, Orte, Namen, Bemerkungen, Fragen und Antworten werden überall maskiert; Excel-Export bleibt gültig.

## 2.52.2

- **Stimmengrenze 500:** API-Grenze je Umfrage von 300 auf 500 angehoben (passend zu «Bis zu 500 Teilnehmende»). Die Grenze «Mehr als 500» im Premium-Plan ist weiterhin nicht technisch umgesetzt.
- **`<html lang>`** (Plugin 2.8.1): Auf allen Website-Seiten steht jetzt die Sprache der Seite (de, de-CH, fr-CH, it-CH, en) statt «de-de» auf fr/it/en/ch-Seiten.

## 2.52.1

### Sprachmenü: erster Klick wirkt sofort
- Wörterbücher der anderen Sprachen werden beim Überfahren/Fokussieren des Menüs (und im Leerlauf) vorgeladen; parallele Ladevorgänge werden zusammengefasst.
- Beim Klick auf eine Sprache wird die Anzeige sofort umgestellt (bei Fehler wieder zurück).
- Mausklick auf den Sprachknopf zieht den Fokus nicht mehr ins Menü (nur Tastatur).
- Website-Seiten: Zielseite wird beim Überfahren eines Eintrags vorgeladen.
- Hinweis: Das Problem war im Testbrowser nicht reproduzierbar; die Korrektur beseitigt die plausiblen Ursachen (Ladeverzögerung ohne Rückmeldung).

## 2.52.0

### Premium-Botschaft, Du-Form, übersetzte Adressen
- **Preise-Seiten (/preise, /preise-vereine, alle Sprachen):** Der Banner «Premium ist im Aufbau / nicht bestellbar» und der Zusatz «im Aufbau» im Kennzeichen sind entfernt. Bei den Plänen steht, solange die Bestellung nicht freigeschaltet ist, der deaktivierte Button «Demnächst verfügbar» (CH «Bald verfüegbar», FR «Bientôt disponible», IT «Disponibile a breve», EN «Coming soon»). Der Hinweis zur Monatszahlung erscheint nur noch, wenn die Bestellung aktiv ist.
- **Teilnehmende:** «Unbegrenzt viele Teilnehmende» ist ersetzt durch «Bis zu 500 Teilnehmende pro Umfrage» (Gratis); Pro nennt «Mehr als 500 Teilnehmende pro Umfrage». FAQ-Antwort «Wann ist Premium verfügbar?» ohne Verweis auf den entfernten Hinweis.
- **Du-Form überall (DE/CH/FR/IT):** Preise-Seiten, Bestell- und Team-Texte, E-Mails und Rechnungstexte, Premium-Funktionen, App-Skripte (survey.js, termin.js, org.js, tpl-defaults.js) und die französischen und italienischen Sprachdateien. «Guten Tag {name}» in Mails heisst jetzt «Hallo {name}». Aufforderungen im Plural («Findet euren Termin») sind in die Einzahl umgestellt.
- **Tippfehler:** «Eintragslisten» → «Eintragungslisten».
- **Übersetzte Adressen:** `/fr/trouver-une-date`, `/it/trova-una-data`, `/en/find-a-date` (Terminsuche) sowie `/fr/fonctions-premium`, `/it/funzioni-premium`, `/en/premium-features` (Premium-Funktionen). Die bisherigen Adressen (`/fr/terminsuche`, `/fr/premium-funktionen` …) bleiben gültig und leiten per 301 auf die neue Adresse um; Abfrageparameter bleiben erhalten. hreflang und Sprachmenü verwenden die neuen Adressen. Plugin 2.8.0.

## 2.51.1

### Korrektur: Fusszeile auf dem Desktop
- Die einheitliche Fusszeile stand in der breiten Ansicht schmal und links; sie ist jetzt mittig und so breit wie der Seiteninhalt (nur Darstellung, `common.css`). Handy unverändert.

## 2.51.0

### Neu: Einheitliche Fusszeile für alle Seiten
- **Fusszeile im Page Builder:** Das SP-Page-Builder-Modul «Fusszeile» (Position `footer`, alle Seiten) enthält die Fusszeile in allen fünf Sprachen als Absätze `<p class="ts-fl ts-fl-de|ch|fr|it|en">` (je Sprache eine Linkzeile und eine Zeile mit den Kernversprechen). Sie wird nur im Backend an einer Stelle gepflegt. Plugin 2.7.0 lässt auf jeder Seite nur die Absätze der aktuellen Sprache stehen (fehlt eine Sprache, bleibt Deutsch).
- Reihenfolge: Funktionen · Preise · Anleitung · FAQ · Feedback · Datenschutz · Impressum (Preise = /preise).
- Tool-Seiten (Terminsuche, Umfragen) haben keine Joomla-Vorlage und tragen die gleiche Linkzeile (neue Texte `footerFeatures`, `footerGuide`; fünf Sprachen), darunter ihre bisherige Zeile mit den Kernversprechen.
- Die bisherigen Einzel-Fusszeilen in den Seiten des Page Builders (Abschnitt «Fusszeile» je Seite) werden nach der Installation entfernt, damit sie nicht doppelt erscheinen.

## 2.50.3

### Behoben: Kanonische Adresse der Preisseiten fehlte
- Live geprüft: Der über das Dokument gesetzte `canonical`-Link erschien nicht im Seitenkopf. Das Plugin (2.6.2) ergänzt ihn jetzt für /preise und /preise-vereine (alle Sprachen) beim Aufbau des Seitenkopfs.

## 2.50.2

### Verbessert: Preisseiten für Suchmaschinen und KI-Systeme
- Tab-Titel: «Pläne & Preise – terminsuche.ch» (Verein: «Preise für Vereine – terminsuche.ch»), in allen fünf Sprachen übersetzt.
- Neu: Meta-Beschreibung je Sprache (je unter 160 Zeichen; sie dient auch als Vorschautext bei Open Graph), kanonische Adresse (/preise, /fr/tarifs, /it/prezzi, /en/pricing bzw. die Vereinsseiten), Robots-Angabe «index, follow».
- Neu: strukturierte Daten (schema.org, JSON-LD) mit Seite, FAQ und – nur wenn Premium bestellbar ist – den Preisen (Gratis, Pro, Team). Die hreflang-Verweise zwischen den Sprachen setzt weiterhin das Plugin.

## 2.50.1

### Geändert: Vereinspreise auf eigener Seite
- Die Hauptseite **/preise** zeigt wieder nur die normalen Preise; der Vereins-Umschalter, das Vereins-Ankreuzfeld und die Rabatt-Erläuterungen bei den Preisen sind entfernt. Unter den FAQ steht ein Link «Preise für Vereine».
- Neue Seite **/preise-vereine** (fr `/fr/tarifs-associations`, it `/it/prezzi-associazioni`, en `/en/pricing-clubs`): gleiche Darstellung, Umschalter «Privat & Firmen / Verein −16.9 %» (startet auf «Verein»), Vereinspreise ohne Zusatztext; der Rabatt steht nur am Knopf «Verein». Unter den FAQ ein Link zurück zu /preise. Plugin 2.6.1 (Routing).
- Behoben: Der Seitentitel von /preise war der Titel der Startseite; jetzt «Pläne und Preise» bzw. «Preise für Vereine» (alle Sprachen).

## 2.50.0

### Neu: Kurzadresse «Preise» und Link in der Fusszeile
- Die Seite «Pläne und Preise» ist unter **/preise** erreichbar (fr: `/fr/tarifs`, it: `/it/prezzi`, en: `/en/pricing`, ch wie de). Die bisherige Adresse `/component/terminsuche/premium` und ein vorhandener Menüpunkt funktionieren weiter. Alle internen Premium-Links zeigen jetzt auf /preise.
- Fusszeile von Terminsuche und Umfragen: neuer Link **«Preise»** (de, ch, fr, it, en). Plugin 2.6.0 (Routing der Kurzadresse).

### Geändert: QR-Rechnung nur für Jahresabos
- Neue Bestellungen sind nur noch als **Jahresabo** möglich (Server lehnt `period=month` mit `month_unavailable` ab). Der Umschalter «Monatlich» und die Monatspreise bleiben sichtbar, mit Hinweis; die Bestellung ist im Formular gesperrt, bis ein Online-Zahlungsanbieter angebunden ist.
- BACKWARD COMPATIBILITY: Bestehende Monatslizenzen und deren Verlängerungsrechnungen laufen unverändert weiter.

### Neu: Kategorie «Verein» (−16.9 %)
- Umschalter «Privat & Firmen / Verein» auf der Preisseite und Ankreuzfeld im Bestellformular. Der Rabatt von 16.9 % gilt für Pro, Team (inkl. Pauschale) und Organisation (Preis «ab»), **nur für Jahresabos**; Vereinspreise werden auf 5 Rappen gerundet (Pro 24.10, Team 49.05 je Person, Pauschale 157.90, Organisation ab 241.00 bei den Standardpreisen).
- Der Vereinsstatus steht in den Rechnungsdaten der Lizenz (`billing.club`); Verlängerungen behalten den Rabatt. Die Rechnung nennt «Vereinsrabatt 16.9 %». Ohne `club` ändert sich nichts (BACKWARD COMPATIBILITY).
- FAQ «Gibt es Rabatte für Vereine?» angepasst (de, ch, fr, it, en).

## 2.49.1

### Behoben: Rechtsseiten im Page Builder
- Breite Ansicht: Der Page Builder überschrieb die Abschnittsbreite und die Spaltenbreiten (je 100 %). Jetzt: Abschnitt zentriert bis fast an den Rand, links 25 % klebendes Inhaltsverzeichnis, rechts 75 % Karten (ab 1180 px); darunter untereinander.

## 2.49.0

### Neu: Impressum und Datenschutz im Page Builder mit vollem Design (reine Darstellung)
- **Gestaltung im Paket (`common.css`/`common.js`):** Hero mit schwebendem Symbol (Schild für den Datenschutz, Berg mit wehender Schweizer Fahne für das Impressum; `<div class="tsh-stage" data-tsh="shield|berg">`), Inhaltsverzeichnis, nummerierte Karten und mehrspaltiger Rechtstext, der auf grossen Bildschirmen fast die ganze Breite nutzt. Auf dem Handy einspaltig mit 44-px-Tippflächen.
- **Texte im Page Builder bearbeitbar:** Jeder Abschnitt ist ein eigener Text-Block mit der Klasse `tsl-card`; Nummern und Inhaltsverzeichnis entstehen automatisch aus den Überschriften (`<h2>` = nummerierter Abschnitt, weitere Blöcke mit `tsl-card tsl-sub` und `<h3>` = Unterabschnitt). E-Mail-Adresse als Link `class="tsl-mail"` (mailto wird erst beim Klick gebildet).
- «prefers-reduced-motion» schaltet alle Bewegungen ab. Ohne die neuen Klassen ändert sich an bestehenden Seiten nichts.

## 2.48.1

### Behoben: Falsche Schrift bei normalem Text
- **Schriftdatei ersetzt:** Im Paket lag für den normalen Schnitt «Atkinson Hyperlegible 400» (und für IBM Plex Mono) versehentlich die Teilmenge «latin-ext» ohne die Grundbuchstaben. Dadurch wurden fast alle Buchstaben in normaler Stärke (Hinweistexte, Beschreibungen, Eingabefelder) in einer Ersatzschrift dargestellt, einzelne Zeichen in Atkinson. Jetzt liegen die vollständigen Lateinisch-Dateien bei (inkl. OFL-Lizenztexten und Herkunft im Ordner `media/fonts`). Die Schrift-URLs tragen `?v=2.48.1`, damit Browser die alte Datei nicht aus dem Cache behalten.
- Hinweis: Für die Seiten des Page Builders (Template-Ordner `media/templates/site/cassiopeia/`) liegt dort dieselbe falsche `atkinson-400.woff2`; sie ist durch die richtige Datei aus `media/com_terminsuche/fonts/` zu ersetzen.

### Handy: Lesbarkeit und Tippflächen (reine Darstellung)
- Hinweis-, Zähler- und Badge-Texte mindestens 13 px (Hinweise 14 px), Fusszeilen-Links mit 44-px-Tippfläche und Abstand, Vorlagen-Leiste (Summary) 44 px hoch, kleinere Kopfzeile bei 320 px Breite.
- Seiten des Page Builders: Fusszeile, FAQ-Fragen (44 px), Badges und Hinweise.

## 2.48.0

### Neu: Schweber-Schild für Seiten-Heros (reine Darstellung)
- Ein Platzhalter `<div class="tsh-stage" data-tsh></div>` in einer Seite (z. B. im Hero der Datenschutzerklärung) wird zum Schild mit Schloss: schwebt leicht auf und ab, pulsierende Kreise dahinter, 3D-Neigung beim Darüberfahren mit der Maus bzw. beim Berühren auf Touchgeräten (Scrollen bleibt möglich). Läuft in `common.css`/`common.js` (sitewide geladen), ohne Daten, Netzwerk oder Cookies; «prefers-reduced-motion» schaltet die Bewegung ab. Ohne Platzhalter ändert sich nichts.

## 2.47.0

### Neu: Standardvorlagen für Premium-Nutzende (rein im Browser, additiv)
- **Je Umfragetyp eine geschäftlich nutzbare Beispielvorlage**, damit neue Premium-Nutzende die Vorlagenfunktion und das eigene Branding sofort testen können. Terminsuche: Teamsitzung (Terminumfrage), Entscheid im Team (Ja/Nein/Vielleicht), Bedarfsabfrage Arbeitskleidung (Freitext inkl. «Nur Zahlen»), Anmeldung Firmenanlass (Eintragungsliste RSVP), Helfereinsätze Veranstaltung (Eintragungsliste Text). Umfragen: Kundenfeedback und Mitarbeiterbefragung Kurzcheck. Alle in Deutsch, Schweizerdeutsch, Französisch, Italienisch und Englisch (Sprache zum Zeitpunkt der Anlage).
- **Gewöhnliche, löschbare Vorlagen:** Sie liegen wie eigene Vorlagen im lokalen Speicher des Browsers (nie auf dem Server) und lassen sich mit «Löschen» entfernen. Ein Merker verhindert, dass gelöschte Vorlagen wiederkehren.
- **Angelegt wird nur einmal und nur bei freigeschaltetem Premium** (Lizenz, Team-Lizenz oder Premium-Schranke aus). Wer bereits eigene Vorlagen hat, behält ausschliesslich diese.
- BACKWARD COMPATIBILITY: kein neues Datenformat, keine API-Änderung; neue Datei `tpl-defaults.js`.

## 2.46.2

### Sicherheit (Härtung der öffentlichen API, alles additiv – bestehende Aktionen, Felder und Antworten unverändert)
- **Umfragen/Formulare nicht mehr von verteilten Quellen volllaufen lassen:** Stimmen sind zusätzlich begrenzt je Umfrage (60 pro Minute, alle Clients zusammen) und je Client und Umfrage (60 pro Stunde); gleiches für Formular-Antworten (120 pro Minute je Formular, 120 pro Stunde je Client und Formular). Normale Nutzung ist nicht betroffen.
- **ID-Raten/Scannen gebremst:** Abfragen unbekannter Umfrage-/Formular-IDs zählen je Client (30 pro Minute); danach 429. Anhang-Abrufe sind zusätzlich je Umfrage begrenzt (Bandbreite).
- **Konto-Fehlversuche über alle Konten:** Fehlgeschlagene Anmeldungen/Nachweise zählen je Client (15 pro Minute) – bremst Passwort-Raten über viele Konten (Credential Stuffing). Die bestehende Sperre je Konto bleibt.
- **Speicher-Flut gebremst:** Tageslimits je Client für neue Umfragen (300), neue Formulare (150), neue Konten (20) und Bestellungen (15).
- **Bestell-Spam:** Je E-Mail-Adresse höchstens 3 Bestellungen in 24 Stunden, insgesamt höchstens 30 offene Neu-Bestellungen pro Stunde (die Adresse wird bei der Bestellung nicht bestätigt; verhindert Rechnungs-Mails an fremde Adressen und das Verbrennen von Rechnungsnummern).
- **Dokumentation im Code:** `validateOrigin()` ist nur Browser-Hygiene, kein Schutz gegen Skripte; Webhook-Anbieter müssen künftig die Signatur prüfen.
- `Support::rateLimit()` hat optionale Parameter `$window` und `$subject` (Zählung nach Umfrage-ID statt IP).

## 2.46.1

### Geändert
- **Funktionsübersicht und Pläne:** Die Seite «Premium-Funktionen» (Vergleichstabelle, alle fünf Sprachen) und die Planbeschreibung «Organisation» nennen jetzt die neuen Funktionen: Teams mit Rollen, Mitglieder in mehreren Teams, Ordner pro Team, Einladungslink; bei Gratis zusätzlich flexible Datums-/Zeiteingabe sowie Standort und Dauer.

### Behoben
- **Team-Ablage:** Auswahlfelder («Ordner», «Im Team speichern») nahmen die volle Breite ein und brachen die Zeilen unschön um; sie behalten jetzt ihre natürliche Breite (`common.css`).

## 2.46.0

### Neu – Organisation: Teams, Mitglieder, Ordner (Plan «Organisation»)
- **Admin-Konto der Organisation:** Mit einem Lizenzschlüssel des Plans «Organisation» wird ein Konto im Konto-Bereich zum Admin («Organisation einrichten»). Der Admin erstellt, benennt und löscht Teams, lädt Mitglieder per **Einladungslink** (14 Tage gültig, einmal verwendbar) ein und ordnet jedes Mitglied **einem oder mehreren Teams** zu (Häkchen pro Team). Mitglieder entfernen oder aus einem Team nehmen erneuert den Teamschlüssel (der Tresor wird neu verschlüsselt, das entfernte Mitglied kann ihn nicht mehr lesen).
- **Teams sehen nur ihre Umfragen:** Jedes Team hat einen eigenen Tresor. Mitglieder sehen und bearbeiten nur die Listen ihrer Teams (Server-seitige Zugriffskontrolle plus eigener Schlüssel pro Team). Der Admin ist Mitglied aller Teams.
- **Ordner pro Team:** Alle Teammitglieder erstellen, benennen und löschen Ordner und verschieben Umfragen und Terminsuchen dazwischen (flache Ordner, «Alle» / «Ohne Ordner»). Umfragen kommen nach dem Erstellen per «Im Team speichern» (Terminsuche und Umfragen) oder über den Admin-Link in die Team-Ablage.
- **Zero-Knowledge:** Teamnamen, Ordner, Mitgliedernamen und alle Links sind im Browser verschlüsselt. Die Teamschlüssel werden pro Mitglied mit einem ECDH-Schlüsselpaar (P-256) verpackt; das private Schlüsselpaar liegt im verschlüsselten Konto-Tresor (neue optionale Felder `ecdh` und `org`; ältere Tresore bleiben gültig). Der Server kennt nur zufällige IDs und die Zuordnung Mitglied ↔ Team.
- **Neu im Server:** vier Tabellen (`#__terminsuche_orgs`, `…_org_members`, `…_org_teams`, `…_org_team_members`; werden beim Update automatisch angelegt), API-Aktionen `org_*` in der Umfragen-API (additiv). Konten von Mitgliedern können gelöscht werden (Mitgliedschaft entfällt); Admin-Konten müssen zuerst die Organisation löschen. Organisationen ohne Lizenz (über 180 Tage abgelaufen) werden bereinigt.
- Bisheriger Team-Bereich (Einladungslink, Plan «Team») bleibt unverändert.
- Hinweis: Die Anzahl Plätze der Lizenz wird technisch nicht begrenzt (Abrechnung nach Plätzen). Bereits bekannte Umfrage-Links lassen sich nach dem Entfernen eines Mitglieds nicht zurückrufen (wer einen Link kannte, kennt ihn weiter).

## 2.45.0

### Neu – Terminsuche: Standort und Dauer
- **Optionale Felder «Standort» und «Dauer»** für die ganze Terminsuche. Dauer: 15 Min., 30 Min., 1/2/3/4 Std. oder «Andere» (Eingabe hh:mm).
- **Anzeige im Terminvorschlag:** Mit Dauer 1 Std. und Beginn 14:00 steht «14:00–15:00» (Tabelle, gedrehte Ansicht, festgelegter Termin, Filter, Excel). Vorschläge ohne Uhrzeit zeigen kein Ende; über Mitternacht: «23:00–00:30 (+1)». Standort und Dauer stehen zusätzlich über der Tabelle, im Excel-Export und in der Kalenderdatei (.ics: LOCATION, Endzeit).
- **Verschlüsselt:** additive Felder `location` und `duration` (Minuten) in der verschlüsselten Umfrage; nichts im Klartext zum Server. Ältere Umfragen ohne diese Felder werden unverändert dargestellt. Standort/Dauer sind Teil der Vorlagen.

### Verbessert – tolerante Eingabe
- **Datum:** `7.7.` statt `07.07.`, `7.7.26`, `7.7.2026`; ohne Jahr gilt das laufende Jahr (liegt das Datum in der Vergangenheit: nächstes Jahr).
- **Uhrzeit:** `7` → 07:00, `14` → 14:00, `750` → 07:50, `1430` → 14:30, `7:5` → 07:05, `7.30` → 07:30. Ungültige Eingaben (z. B. 2575) werden rot markiert statt still verändert.

## 2.44.0

### Neu – Standard-Branding im Konto (Premium)
- **Farbe und Logo nur einmal wählen:** Im Bereich «Eigenes Logo und Farbe» (Terminsuche und Umfragen) werden Farbe und Logo bei angemeldetem Konto sofort als **Standard im Konto** gespeichert (Häkchen «Als Standard in meinem Konto speichern», standardmässig an). Jede neue Terminsuche und Umfrage übernimmt den Standard automatisch, auch nach Seitenwechsel oder in einem anderen Browser nach der Anmeldung. Änderungen im Bereich aktualisieren den Standard; «Farbe zurücksetzen» und «Logo entfernen» entfernen ihn.
- **Verknüpft mit dem Konto, verschlüsselt:** Der Standard liegt als zusätzliches, optionales Feld `brand` im verschlüsselten Konto-Tresor. Der Server sieht ihn nicht. Bestehende Konten, Tresore und Admin-Links bleiben unverändert (ohne `brand` verhält sich alles wie bisher).
- **Lizenzschlüssel im Konto:** Der geprüfte Premium-Lizenzschlüssel wird ebenfalls im Tresor (`lic`) gemerkt und nach der Anmeldung automatisch angewendet. Auf einem neuen Gerät oder Browser muss er nicht erneut eingegeben werden.
- **Ohne Anmeldung:** Der Bereich erklärt den Vorteil und bietet «Anmelden» (Terminsuche: Anmeldefenster, ohne Eingaben zu verlieren).
- **Hinweis Datenschutz:** Standard-Branding und Lizenzschlüssel stehen verschlüsselt im Konto-Tresor, nie im Klartext auf dem Server.

## 2.43.0

### Neu – Konto bleibt über Seitenwechsel angemeldet; Anmelden direkt in der Terminsuche
- **Angemeldet bleiben pro Browser-Tab:** Die Anmeldung geht beim Wechsel zwischen Konto, Umfragen und Terminsuche nicht mehr verloren. Gespeichert werden nur Benutzername, der abgeleitete Anmelde-Nachweis und der Tresor-Schlüssel im `sessionStorage` dieses Tabs (nie das Passwort, nie ein Cookie). Der Eintrag endet beim Schliessen des Tabs, nach 8 Stunden, beim Abmelden und beim Löschen des Kontos. Bisher stand die Anmeldung nur im Arbeitsspeicher der Konto-Seite.
- **Anmelden ohne Verlust der Eingaben:** Der Button «Anmelden» in der Terminsuche öffnet ein Anmeldefenster. Eine begonnene Terminsuche bleibt unverändert und wird nach der Anmeldung weiter ausgefüllt. «Konto erstellen» öffnet in einem neuen Tab.
- **Automatisch im Konto ablegen:** Ist man angemeldet, wird eine neu erstellte Terminsuche sofort im Konto gespeichert («Im Konto «name» gespeichert»). Erstellt man sie ohne Anmeldung, meldet man sich nachträglich über «Im Konto speichern» an und sie wird danach gespeichert. Vorhandene Tresor-Einträge und das Tresor-Format bleiben unverändert.
- Texte in Deutsch, Schweizerdeutsch, Französisch, Italienisch und Englisch.
- **Hinweis Datenschutz:** Die Datenschutzerklärung sollte erwähnen, dass für die Anmeldung im Tab der `sessionStorage` des Browsers genutzt wird (kein Cookie, keine Übertragung, endet mit dem Tab).

## 2.42.2

### Verbessert – Branding (Pro/Team)
- **Einfarbige Buttons:** Mit eigener Markenfarbe sind die Hauptbuttons jetzt einfarbig in dieser Farbe, ohne Farbverlauf zur Standard-Violettfarbe. Gilt für Terminumfragen, Abstimmungen/Formulare und die Vorschau im Branding-Bereich. Ohne Branding bleibt das Standard-Design unverändert.

## 2.42.1

### Verbessert – Datums- und Zeiteingabe (Umfrage erstellen)
- **Tab-Reihenfolge:** Mit der Tabulatortaste geht es jetzt vom Datumsfeld direkt zur Uhrzeit (und weiter zum Hinzufügen-Button). Die unsichtbaren Kalender-/Uhr-Hilfsfelder hinter den Symbolen fangen den Fokus nicht mehr ab; per Mausklick oder Fingertipp öffnen sie sich wie bisher. Gilt für Terminvorschläge, Veranstaltungsbeginn/-ende und Datumsfelder der Eintragungsliste.
- **Kurz- und Langdatum:** `dd.mm.yy` wird als `20yy` gelesen und beim Verlassen des Felds automatisch zu `dd.mm.yyyy` ergänzt (z. B. 5.10.26 → 05.10.2026); `dd.mm.yyyy` bleibt unverändert. Gilt auch für Datum mit Uhrzeit in Listenfeldern. Bestehende Umfragen sind nicht betroffen (gespeichert wird weiterhin `yyyy-mm-dd`).

## 2.42.0

### Neu – Lizenz manuell ausstellen (Organisations-, Partner-, Gratis- und Testlizenzen)
- **Backend → Lizenzen → «Lizenz manuell ausstellen»:** Plan wählbar (Organisation vorgewählt, Team, Pro), Plätze, Gültig bis oder **unbefristet** (leer lassen), Art (Partner, Gratis, Test, Andere), Organisation/Kontaktperson/E-Mail/Sprache und ein **Pflicht-Grund**. Optional wird der Schlüssel per E-Mail gesendet; sonst wird er einmalig angezeigt. Gespeichert wird nur der Hash.
- **Keine Rechnung, keine Abrechnung:** Es entsteht keine Bestellung; die Lizenz fehlt in Umsatz und Zahlungs-Export und wird nie verlängert oder in Rechnung gestellt. «Mein Abo» zeigt «unbefristet» und blendet die Kündigung aus.
- **Journal:** Einträge «Manuell ausgestellt» (Art, Plan, Plätze, Laufzeit, Grund, Bearbeiter) und «Laufzeit geändert». Das Ablaufdatum lässt sich im Lizenz-Detail nachträglich setzen oder entfernen (nur bei manuell ausgestellten Lizenzen); sperren/entsperren und Schlüssel neu ausstellen wie bisher.
- **Plan «Organisation» (`org`):** schaltet wie Team den Team-Bereich frei. Unbefristet = Ablaufdatum 1.1.2100. Keine Datenbankänderung.

## 2.41.0

### Neu – Backend: Kundschaft, Zahlungen, Journal
- **Lizenzliste:** zeigt jetzt Kundschaft (Firma/Name, E-Mail), Plan, Laufzeit, letzte Zahlung, bisher bezahlte Summe und Hinweis «Rechnung offen».
- **Lizenz-Detail (neu):** Rechnungsdaten, Plan, Status, alle Rechnungen mit Zahlungen und das Journal einer Lizenz.
- **Zahlung erfassen:** Valuta, Zahlart (Überweisung/QR-Rechnung, Bar, TWINT, Andere), Beleg/Bankreferenz, erhaltener Betrag und Bemerkung. Ein Betrag unter dem Rechnungsbetrag wird nicht verbucht.
- **Journal (neue Tabelle `#__terminsuche_events`):** lückenlose, nur ergänzte Chronik zu Bestellung, Verlängerungsrechnung, Zahlung (wer, wann, Zahlart, Beleg, Betrag, Valuta), Storno, Sperre/Entsperrung, automatischer Verlängerung und Schlüssel-Neuausstellung. Enthält nie den Lizenzschlüssel. Webhooks künftiger Zahlungsanbieter werden automatisch mit «webhook:<anbieter>» protokolliert.
- **Schlüssel neu ausstellen:** für verlorene Schlüssel; der alte wird ungültig, Lizenz/Laufzeit/Rechnungen bleiben, der neue Schlüssel geht per E-Mail (DE/FR/IT/EN) an die Rechnungsadresse und wird einmalig im Backend angezeigt.
- **Export (CSV)** aller Rechnungen eines Jahres für die Buchhaltung (Semikolon, UTF-8, Excel-tauglich).
- Lizenz-, Bestell- und Journaldaten werden nie automatisch gelöscht (gesetzliche Aufbewahrung 10 Jahre).
- Bei einem Update legt das Paket die Journal-Tabelle selbst an; bestehende Daten bleiben unverändert.

## 2.40.1

### Geändert – Vorschau mehrsprachig
- Eigenes Vorschaubild für Schweizerdeutsch; Sprache von Bild, Titel und Beschreibung folgt dem Adresspräfix des geteilten Links.

## 2.40.0

### Neu – Logo und Vorschaubild
- Eigenes Logo (Kalender mit Häkchen auf violettem Grund) als Browser-Symbol: `favicon.svg`, `favicon.ico`, Apple-Touch-Icon und 192-px-Symbol unter `media/com_terminsuche/images/`.
- Vorschaubild für geteilte Links (Open Graph, 1200×630) in allen fünf Sprachen (Deutsch, Schweizerdeutsch, Französisch, Italienisch, Englisch). Die Sprache folgt dem Adresspräfix des Links (/en/…), den die Anwendung beim Erstellen automatisch setzt: Wer einen englischen Link teilt, zeigt Bild, Titel und Beschreibung auf Englisch. Ohne eigene Seitenbeschreibung gilt eine allgemeine Beschreibung in der jeweiligen Sprache.
- Systemplugin 2.5.0 setzt die Angaben auf allen Seiten ein (ersetzt die Joomla-Standardsymbole), nur wenn die Seite nicht selbst Open-Graph-Angaben liefert. Abschaltbar im Plugin («Logo und Vorschaubild für geteilte Links»). Enthält nie Umfrageinhalte.

## 2.39.3

### Geändert – keine Emojis mehr, nur noch Symbole
- Alle Emojis in Oberfläche und Texten (DE, Schweizerdeutsch, FR, IT, EN) durch die Umriss-Symbole der Anwendung ersetzt oder entfernt: Hinweise (Warnung, Schlüssel, Schloss), Beta-Hinweis, Bestätigungs-/Fehlermeldungen, Konto-Schaltfläche, Kalender- und Anhang-Symbol, Premium-Stern bei Listen, Abzeichen und Hinweisen, «Team»-Vorlagen mit Text-Präfix.
- Neue CSS-Klassen `.tsi .tsi-<name>` (Maske, Farbe = Textfarbe), in `common.css` und `premium.css`.
- Systemplugin 2.4.0: ersetzt Emojis in Seitentexten des Page Builders (🚧 → Symbol, 🔒 ⭐ 👁 👥 entfallen). Skripte, Attribute und der Editor bleiben unberührt.

## 2.39.2

### Geändert – Seite «Premium» auf dem Smartphone (bis 640 px; Desktop unverändert)
- Seitenränder schmaler, damit der Text mehr Platz hat.
- Pläne als Reiter (Gratis · Pro · Team · Organisation): es ist jeweils ein Plan sichtbar, «Pro» ist vorgewählt. Ohne JavaScript stehen alle Pläne untereinander.
- Bestellformular kürzer: Nr./PLZ und Land stehen nebeneinander, Laufzeit als Reihe.
- Kompaktere Kacheln («Warum Premium»), Jährlich/Monatlich-Umschalter über die ganze Breite.

## 2.39.0

### Neu – Seite «Premium»
- Umschalter «Jährlich / Monatlich» über den Plänen mit Hinweis «1 Monat gratis» beim Jahresabo (11 statt 12 Monate); Monatspreis = Jahrespreis ÷ 11, aufgerundet auf 5 Rappen (wie bei der Bestellung). Der Umschalter ist mit der Laufzeit im Bestellformular verknüpft; ohne JavaScript gelten die Jahrespreise. Fünf Sprachen.
- Kacheln mit passenden Umriss-Symbolen (Pläne, «Warum Premium?», Vorteile auf «Premium-Funktionen»).

## 2.38.2

### Behoben
- Seite «Premium-Funktionen»: Der Seitentitel (Browser-Tab) war in allen Sprachen deutsch (Menütitel); er wird jetzt in Französisch, Italienisch, Englisch und Schweizerdeutsch übersetzt angezeigt.

## 2.38.1

### Behoben
- Seite «Premium-Funktionen» (und Bestell-Schaltflächen der Premium-Seite): Link-Schaltflächen zeigten mit dem Website-Template weisse Schrift auf violettem Grund nicht an (Linkfarbe des Templates überschrieb die Schaltflächenfarbe).

## 2.38.0

### Hinzugefügt
- Neue Seite «Premium-Funktionen» (Ansicht `features`, DE/CH/FR/IT/EN): Nutzen der Premium-Funktionen, Hinweis auf das Premium-Konto (Lizenzschlüssel) und Haken-Vergleichstabelle Gratis / Pro / Team / Organisation. Im Menü als Menüpunkt «Premium-Funktionen» anlegbar, sonst erreichbar unter /component/terminsuche/features.
- Startseiten der Terminsuche und der Umfragen: Abschnitt «Mehr herausholen mit Premium» unterhalb von «So funktioniert’s», klar als Premium gekennzeichnet, mit Links zur Premium-Seite und zum Funktionsvergleich.

### Geändert
- Premium-Seite, Plan Pro: Liste korrigiert (Aufbewahrung 3, 5 oder 10 Jahre statt «unbegrenzt»; PDF-Export entfernt, da für alle verfügbar).

## 2.37.0

### Hinzugefügt
- Dateianhang für Terminumfragen (Premium): eine Datei bis 2 MB, im Browser mit dem Umfrage-Schlüssel verschlüsselt (AES-256-GCM); der Server speichert nur Chiffretext. Teilnehmende laden sie über die Umfrageseite herunter, der Admin kann sie entfernen. Neue API-Aktionen `attach`, `attachment`, `detach` (additiv); neue Tabelle `#__terminsuche_attachments` (wird beim Update angelegt). Der Anhang wird mit der Umfrage gelöscht.

### Hinweis
- Das Speichern erfordert einen aktiven Lizenzschlüssel (Server-Prüfung). Die Datenbank muss Pakete von ca. 3 MB zulassen (`max_allowed_packet`).

## 2.36.0

### Hinzugefügt
- Vorlagen für Terminumfragen (Premium): Titel, Beschreibung, Auswahl-/Listenpunkte, Einstellungen und Zusatzfragen als Vorlage speichern – lokal im Browser oder als Team-Vorlage. Konkrete Termine werden nicht gespeichert.

### Hinweis
- Team-Vorlagen der Umfragen- und Termin-Werkzeuge sind getrennt; bestehende Vorlagen bleiben unverändert.

## 2.35.0

### Geändert
- Verwaiste Team-Bereiche (Lizenz gelöscht oder seit über 180 Tagen abgelaufen) werden automatisch entfernt (läuft mit der Rechnungs-/Ablaufprüfung).

## 2.34.0

### Hinzugefügt
- Team-Branding: Farbe und Logo im Team-Bereich hinterlegen (verschlüsselt im Team-Tresor); Mitglieder wenden es mit einem Klick auf neue Umfragen an.
- Team-Vorlagen für Freitext-Abstimmungen (max. 20), für alle Mitglieder verfügbar.
- Mitglieder mit Team-Verbindung nutzen Branding, Vorlagen und Zusatzfragen ohne eigenen Lizenzschlüssel; lange Aufbewahrung (3/5/10 Jahre) benötigt weiterhin den Schlüssel.


## 2.33.0
- Neu: **Team-Bereich** (Stufe 3, Plan «Team»). Mit dem Team-Lizenzschlüssel legt der Inhaber auf der Premium-Seite («Team-Bereich») einen gemeinsamen Bereich an und erhält einen Einladungslink. Alle Mitglieder sehen dort eine gemeinsame Liste der Umfragen (Titel, Teilnehmer- und Admin-Link), können Einträge hinzufügen, entfernen und das Team umbenennen.
- Zero-Knowledge: Die Liste ist ein im Browser verschlüsselter Block (AES-256-GCM). Schlüssel und Zugriffstoken stehen nur im Einladungslink (URL-Fragment) und im localStorage des Browsers; der Server speichert nur den verschlüsselten Block, den Hash des Tokens und die Lizenz-Verknüpfung und sieht weder Titel noch Links. Gleichzeitige Änderungen werden über eine Revisionsnummer zusammengeführt (kein Datenverlust).
- Nach dem Erstellen einer Terminumfrage oder Umfrage erscheint «Im Team-Bereich speichern», sobald der Browser mit einem Team verbunden ist.
- Ist die Lizenz nicht mehr aktiv, bleibt der Team-Bereich lesbar, Änderungen sind gesperrt. Die Plätze der Lizenz werden abgerechnet, aber technisch nicht begrenzt (im Zero-Knowledge-Modell nicht erzwingbar).
- Server (additiv): neue Tabelle `#__terminsuche_teams` (Update-Skript 2.33.0), neue Aktionen `team_create`, `team_get`, `team_save`, `team_delete` in `api.license` (eigene Rate-Limits); fünf Sprachen. Bestehende Umfragen, Links, Schlüssel und APIs sind unverändert.

## 2.32.0
- Neu bei Terminumfragen und Auswahl-Umfragen (Ja/Nein/Vielleicht): Zusatzfragen (Premium-Funktion, klar gekennzeichnet). Beim Erstellen lassen sich bis zu 5 eigene Textfragen an Teilnehmende festlegen (z. B. Telefon, Allergien), je mit Option «Pflicht». Teilnehmende füllen sie beim Abstimmen aus; im Admin-Bereich erscheinen die Angaben als Tabelle «Zusatzangaben der Teilnehmenden» und im Excel- und PDF-Export als zusätzliche Spalten. Beim Bearbeiten einer Stimme bleiben die Angaben erhalten.
- Alles verschlüsselt (optionale Felder `extraFields` in der Umfrage und `extras` in der Stimme); Hinweis im Formular: Wer den Teilnehmerlink kennt, kann die Angaben technisch entschlüsseln, die Ansicht zeigt sie nur dem Admin.
- Erstellen mit Zusatzfragen braucht ein aktives Abo (Option «Premium-Funktionen nur mit Lizenz» = Ja); der Hinweistext nennt jetzt allgemein alle Premium-Funktionen. Fünf Sprachen.
- Bestehende Umfragen, Stimmen, Links, Schlüssel und die API sind unverändert; Umfragen ohne Zusatzfragen verhalten sich wie bisher.

## 2.31.0
- Neu im Umfrage-Editor (Fragebogen): Bereich «Vorlagen» (Premium-Funktion, klar gekennzeichnet). Den aktuellen Entwurf (Titel, Beschreibung, Dankestext, Fragen und Optionen) als Vorlage speichern, später laden und neue Umfragen daraus erstellen; Vorlagen lassen sich löschen.
- Vorlagen liegen nur im Browser (localStorage «tsu_templates», höchstens 20), nie auf dem Server und nicht auf anderen Geräten. Bildfragen werden nicht gespeichert.
- Speichern braucht ein aktives Abo (Option «Premium-Funktionen nur mit Lizenz» = Ja), Laden und Löschen immer. Fünf Sprachen.
- Bestehende Umfragen, Links, Schlüssel und die API sind unverändert; das Umfrage-Format ändert sich nicht.

## 2.30.0
- Neu bei Terminumfragen: «Termin festlegen» im Admin-Bereich (Premium-Funktion, klar gekennzeichnet). Der gewählte Termin wird verschlüsselt in der Umfrage gespeichert (optionales Feld `final`; der Server sieht ihn nicht) und lässt sich zurücknehmen oder ändern.
- Alle Teilnehmenden sehen oben «Termin festgelegt: …» und können den Termin als Kalenderdatei (.ics) herunterladen (Titel, Beschreibung, Uhrzeit; ohne Uhrzeit ganztägig, Dauer ohne Endzeit 1 Stunde). Die Datei erzeugt der Browser, die .ics-Datei ist für alle frei.
- Ohne aktives Abo (Option «Premium-Funktionen nur mit Lizenz» = Ja) wird nichts festgelegt, ein Hinweis erklärt es. Fünf Sprachen.
- Bestehende Umfragen, Links, Schlüssel und die API sind unverändert (nutzt die bestehende Aktion update_poll).

## 2.29.0
- Neu: «PDF / Drucken» in der Admin-Ansicht von Terminumfragen und Umfragen. Der Browser-Druckdialog öffnet nur die Auswertungstabelle (Titel, Datum, Tabelle); dort «Als PDF speichern» wählen. Terminumfragen respektieren die aktiven Filter. Läuft komplett im Browser, ohne Bibliothek und ohne Server; fünf Sprachen. Für alle verfügbar.
- Bestehende Umfragen, Links, Schlüssel und die API sind unverändert.

## 2.28.0
- Premium: längere Aufbewahrung (3, 5 und 10 Jahre) für Terminumfragen und Umfragen. Der Server prüft beim Erstellen den Lizenzschlüssel (wird nicht gespeichert und nicht mit der Umfrage verknüpft); ohne aktive Lizenz erscheint ein Hinweis und es wird nichts erstellt (Fehler `license_required`, 402). Gemeinsamer Lizenz-Bereich für Aufbewahrung und Branding im Formular.
- Option «Premium-Funktionen nur mit Lizenz erstellen» = Nein öffnet auch die lange Aufbewahrung für alle (Testphase).
- Bisherige Aufbewahrungswerte der API, bestehende Umfragen und Links sind unverändert.

## 2.27.0
- Premium-Branding (Logo und Farbe) mit Live-Vorschau: Auf dem Desktop erscheint rechts neben den Einstellungen eine Vorschau (Logo, Titel, Farbe, Buttons), die sich sofort ändert; auf dem Handy steht sie darunter. Titel und Farbe werden live übernommen.
- Klar als «Premium-Funktion» gekennzeichnet: Ausprobieren ist für alle möglich, Erstellen mit Logo/Farbe aber nur mit aktivem Premium-Abo. Ohne Abo erklärt ein Hinweis das vorab; beim Erstellen erscheint eine deutliche Meldung, es wird nichts erstellt, und «Branding entfernen» erlaubt das normale Erstellen. Bereich auf dem Desktop standardmässig offen. Gilt für Terminumfragen und Umfragen, fünf Sprachen.
- Die Option «Premium-Funktionen nur mit Lizenz erstellen» steht neu standardmässig auf «Ja» (Nein = für alle offen, z. B. zum Testen).
- Bestehende Umfragen, Links, Schlüssel und die API sind unverändert.

## 2.26.0
- Pro: eigenes Logo und eigene Akzentfarbe jetzt auch für Umfragen (Fragebogen): Bereich «Pro: Eigenes Logo und Farbe» im Editor, sichtbar auf der Ausfüllseite und in der Vorschau. Wie bei Terminumfragen verschlüsselt im Formular-Inhalt (optionales Feld `branding`); bestehende Umfragen und die nachträgliche Beschreibungsänderung bleiben unverändert.
- Gleiche Option «Pro-Funktionen nur mit Lizenz» (Standard: Nein).

## 2.25.0
- Pro: eigenes Logo und eigene Akzentfarbe für Terminumfragen (Erstellen-Formular, Bereich «Pro: Eigenes Logo und Farbe», fünf Sprachen). Logo (PNG/JPG/WebP/SVG, wird im Browser auf höchstens 240 px verkleinert) und Farbe stehen verschlüsselt im Umfrage-Inhalt (neues optionales Feld `branding`); Teilnehmende sehen sie auf der Umfrageseite, der Server nicht. Umfragen ohne Branding verhalten sich unverändert; es wird nur ein Rasterbild (kein SVG/Skript) akzeptiert.
- Neue Option «Pro-Funktionen nur mit Lizenz» (Standard: Nein = für alle offen, Testphase). Bei «Ja» braucht es einen aktiven Lizenzschlüssel; er wird einmal eingegeben, nur in diesem Browser gespeichert (localStorage, kein Cookie) und per Hash geprüft.
- Umfragen, Links, Schlüssel und API sind unverändert.

## 2.24.0
- Premium: Bestellung per Rechnung. Auf der Premium-Seite (alle fünf Sprachen) können Pro und Team bestellt werden: Jahres- oder Monatsabo (Monatsabo = Jahrespreis ÷ 11, also auf ein Jahr gerechnet einen Monat teurer), Teampreis mit Pauschale bis 10 Personen. Die Rechnung kommt als PDF mit Swiss QR-Zahlteil (QR-Rechnung, QR-IBAN mit QR-Referenz oder normale IBAN mit Creditor Reference) und per E-Mail.
- Lizenzschlüssel (nur als Hash gespeichert) und «Mein Abo» auf der Premium-Seite: Status, Laufzeit, automatische Verlängerung beenden/wieder aktivieren. Verlängerungsrechnungen werden automatisch erstellt (14 Tage vor Ablauf), Kulanzfrist nach Ablauf einstellbar.
- Backend: neue Ansichten «Bestellungen» (Zahlung erfassen, stornieren, Rechnung als PDF, Rechnungslauf) und «Lizenzen» (sperren/entsperren). Neue Optionen «Rechnung» (Absender, IBAN, UID/MWST, Zahlungsfrist).
- Vorbereitet für Online-Zahlung (Anbieter-Schnittstelle, Webhook-Eintrag); heute ist nur «Rechnung» aktiv.
- Neue Tabellen `#__terminsuche_licenses` und `#__terminsuche_orders` (Update-Skript 2.24.0). Umfragen, Links, Schlüssel und bestehende Daten sind unverändert; Lizenz- und Rechnungsdaten sind von Umfragen getrennt.
- Bestellungen sind erst möglich, wenn «Premium aktivierbar» = Ja und die Rechnungsangaben (gültige IBAN, Adresse) erfasst sind.

## 2.23.1
- Korrektur: Die Übersetzungsdateien (media/com_terminsuche/i18n) wurden in 2.23.0 nicht mitinstalliert; Terminsuche und Umfragen zeigten dadurch auf /fr, /it und /en noch Deutsch. Jetzt Teil des Pakets.

## 2.23.0
- Fünf Sprachen: Deutsch, Schweizerdeutsch, Französisch, Italienisch, Englisch. Die Sprache steht sauber in der Adresse (`/de`, `/ch`, `/fr`, `/it`, `/en`); ohne Zusatz gilt wie bisher Deutsch. Bestehende Umfragelinks (`/?p=…#…`, `/u/…#…`) funktionieren unverändert mit und ohne Sprachzusatz.
- Neuer Sprachumschalter als Dropdown mit Globus-Symbol (Reihenfolge DE / CH-DE / FR / IT / EN), tastaturbedienbar, in Terminsuche, Umfragen und Kopfzeile.
- System-Plugin (2.3.0): Sprach-Routing, hreflang, html-lang/Titel, übersetzte Seiten (Titel «<DE-Titel> [fr|it|en|ch]»).
- Mails, Premium-Seite und Tools in fr/it/en übersetzt; rechtliche Texte mit Hinweis «Massgebend ist die deutsche Fassung».
- API, Datenformat, Schlüssel und bestehende Umfragen sind unverändert (rein additiv).

## 2.22.0
- System-Plugin (2.2.0): Neue Option «SP-Page-Builder-Zeitzonen-Cookie entfernen» (Standard: Ja). Der Page Builder setzt per Skript im Seitenkopf das Cookie `sppb_user_timezone` (12 Stunden); es dient nur der Zeitzone dynamischer Datumsinhalte. Bei «Ja» wird das Skript aus den Seiten entfernt und ein vorhandenes Cookie gelöscht – die Website setzt damit auch mit Page Builder keine Cookies. Abschaltbar im Plugin («Nein»), falls Zeitangaben in der Besucher-Zeitzone nötig sind. Es werden keine Cookies gesetzt und nichts gespeichert.
- Mitgeliefert: Screenshots der Umfragen mit Fragebogen (fragebogen-*.webp) für Info- und Anleitungsseiten.
- Umfragen, Links, Schlüssel und Tools sind unverändert.

## 2.21.0
- Neue Optionen «Link FAQ» und «Link Feedback» (Komponente → Optionen → Seiten): Sind sie ausgefüllt, erscheinen «FAQ» und «Feedback» in der Fusszeile von Terminsuche und Umfragen (Deutsch und Schweizerdeutsch). Leer = kein Link. Nur relative oder https-Adressen werden ausgegeben.
- Mitgeliefert: Screenshots der Funktionen (Ordner media/com_terminsuche/images, WebP) für Info-, Anleitungs- und FAQ-Seiten im Page Builder.
- Umfragen, Links, Schlüssel und Tools sind unverändert.

## 2.20.0
- Neue Seite «Premium» (Menüeintragstyp «Premium»): Pläne Gratis, Pro, Team und Organisation, Preise, Fragen und Kontakt, Deutsch und Schweizerdeutsch mit DE/CH-Umschalter, mobil und auf Desktop optimiert.
- Solange das Zahlsystem nicht angebunden ist, zeigt die Seite den Hinweis «Premium ist im Aufbau» und deaktivierte Bestell-Buttons. Die Seite ist damit bereits live schaltbar.
- Neue Optionen unter «Premium»: Schalter «Premium aktivierbar», Bestelladresse (mit {plan}), Kontakt-Adresse und Richtpreise. Aktiv wird die Bestellung erst mit Schalter UND gültiger Bestelladresse; unsichere Adressen (z. B. javascript:) werden nie ausgegeben.
- Texte bearbeitbar über Sprach-Overrides (COM_TERMINSUCHE_P_DE_* / _P_CH_*). Keine Cookies, keine Speicherung von Adressen.
- Umfragen, Links, Schlüssel und Tools sind unverändert.

## 2.19.1
- Umfrageseite passt ihre Breite dem Inhalt an: wächst bei vielen Terminen/Spalten bis ca. 90 % des Bildschirms, bleibt bei wenigen kompakt und zentriert. Die Namensspalte wird nicht mehr künstlich verbreitert.
- Nur Darstellung – Daten, Links und Schlüssel unverändert.

## 2.19.0
- Umfrageseite für Teilnehmende nutzt den Bildschirm deutlich besser: auf Desktop und breiten Monitoren bis ca. 90 % der Breite (mit Randabstand), auf Smartphone und Tablet fast Vollbild mit kleineren Rändern.
- Terminspalten wachsen auf breiten Bildschirmen mit (bis 200 px), die Namensspalte bleibt kompakt; Eintragsfelder von Listen werden mehrspaltig; gedrehte Ansicht mit breiteren Spalten ab 1200 px.
- Nur Darstellung – Daten, Links und Schlüssel unverändert.

## 2.18.0
- «Zeilen und Spalten tauschen» gibt es jetzt bei **allen** Abstimmungstypen: Terminumfrage, Freitext-Auswahl, Freitext-/Zahlen-Antworten und alle vier Eintragungslisten – auch bei bestehenden Umfragen (reine Darstellung, Daten und Links unverändert).
- Neue Klick-Animation: Symbol dreht sich, Ring-Impuls, Tabelle kippt weg und die neue Ansicht klappt Zelle für Zelle herein (bei «Bewegung reduzieren» ohne Animation).
- Gedrehte Ansicht bleibt beim Eintragen, Bearbeiten und Löschen erhalten.

## 2.17.0 – 2026-10-03

### Neu
- Terminumfrage: Jede Person kann die Ansicht selbst drehen («⇄ Zeilen und Spalten tauschen»): Normal sind Teilnehmende die Zeilen und Termine die Spalten (unverändert); gedreht sind Termine die Zeilen und Teilnehmende die Spalten (Reihenfolge der Spalten: Termin, eigene Eintragung, Summe, Teilnehmende). Funktioniert für Eintragen, Summen/Best-Hervorhebung und im Admin-Bereich (Bearbeiten/Löschen je Spalte).
- Reine Darstellung: Datenformat, API, Links und Verschlüsselung unverändert (BACKWARD COMPATIBILITY). Die Wahl wird nur im aktuellen Browser-Tab gemerkt (sessionStorage, keine Cookies); Standard bleibt die bisherige Ansicht.
- Feste Spaltenbreiten, Termin-Spalte bleibt beim Scrollen stehen, Tippflächen ≥ 44 px, Schrift ≥ 16 px (Desktop, Tablet, Handy); Texte DE/CH.

## 2.16.0 – 2026-10-03

### Neu
- Animierte grafische Auswertung bei Umfragen: Donut (Einfachauswahl/Dropdown), Balken (Mehrfachauswahl, Bilder, Datum), Säulen (Skala, Sterne, Zahlen als Histogramm) – reines SVG/CSS ohne Bibliothek, startet beim Sichtbarwerden, zählt Zahlen hoch, respektiert «Bewegung reduzieren». Im Admin-Bereich ersetzt sie die bisherigen Balken (Anzahl · Prozent bleiben sichtbar).
- Neuer Haken beim Erstellen: «Teilnehmende sehen nach dem Ausfüllen die grafische Auswertung» (Standard: aus). Dann sehen Teilnehmende nach dem Absenden nur Fragen und Diagramme (keine Namen, keine Freitexte, keine Zahlenkarten).
- Technik (additiv): Bei aktivierter Option legt der Browser pro Antwort zusätzlich eine anonyme Kopie der auswertbaren Angaben ab, mit dem Formularschlüssel verschlüsselt (Server kann sie nicht lesen). Sie steht im selben Datenfeld hinter einem «.» (kein Schema-Wechsel). Neue API-Aktion `pubresults` (GET); `respond` akzeptiert optional `pub`; die Admin-Auswertung (`results`) liefert unverändert nur den bisherigen Teil.
- BACKWARD COMPATIBILITY: Bestehende Umfragen und Antworten bleiben unverändert; fehlt das Feld `showResults`, ist die Option aus.

## 2.15.1 – 2026-10-03

### Geändert
- Schieberegler: Animation in beide Richtungen – zu «Ultra-sicher» wächst das Schild (Schockwelle und Funken nach aussen), zu «Super-sicher» schrumpft es (Welle und Funken ziehen sich nach innen).
- Beim Ziehen wechseln Anzeige (Titel, Symbol, Farben, Text) und Animation, sobald der Griff die 50-%-Marke über- bzw. unterschreitet, bei jedem Überschreiten erneut. Der Wert wird weiterhin erst beim Loslassen übernommen (Regel: mehr als 20 % Bewegung = Wechsel, sonst Rückfederung).

## 2.15.0 – 2026-10-03

### Neu
- Sicherheits-Schieberegler ist jetzt ziehbar (Maus, Finger, Stift – Desktop, Smartphone, Tablet): Der Griff folgt dem Zeiger frei entlang der Linie. Beim Loslassen wechselt der Zustand, wenn er um mehr als 20 % der Linienlänge in eine Richtung bewegt wurde, sonst federt er zurück. Antippen der Linie wechselt ebenfalls; Tastatur-Bedienung bleibt erhalten.

### Geändert
- Kein Layout-Sprung mehr beim Wechsel (Platz der Zusatzzeile bleibt reserviert).

## 2.14.1 – 2026-10-03

### Geändert
- Schieberegler: «Super-sicher» (Komfort) ist jetzt die Vorauswahl; «Ultra-sicher» (Maximaler Datenschutz) bleibt jederzeit wählbar. Unter «Super-sicher» neue Zusatzzeile «Wie gewohnt – mit erhöhtem Schweizer Datenschutz» (DE/CH). Bestehende Konten bleiben unverändert.

## 2.14.0 – 2026-10-03

### Geändert
- Sicherheits-Schieberegler bei der Kontoerstellung neu gestaltet: grosses Schild-Symbol, Wechsel «Super-sicher» (Komfort) ↔ «Ultra-sicher» (Maximaler Datenschutz, Standard) mit Animation (Schild-Pop, Schockwelle, Funken, Farbwechsel hell ↔ dunkel). Bedienung per Maus, Touch und Tastatur; bei «Bewegung reduzieren» ohne Animation. Logik und Werte unverändert (Wert 0 = Maximaler Datenschutz, 1 = Komfort).

## 2.13.2 – 2026-10-03

### Geändert
- Branding der Kontoseite und der Schlüssel-Mails: «Du entscheidest – du hast die Kontrolle»: Maximaler Datenschutz mit Zero-Trust oder erhöhter Schweizer Datenschutz mit Rundum-sorglos-Komfort. Anpassung von Badge, Einleitung, Schieberegler-Beschriftung («Maximaler Datenschutz» ↔ «Rundum-Komfort») und Schlusszeilen der Mails (DE/CH). Die Aussage zur Verschlüsselung der Umfragen selbst bleibt unverändert.

## 2.13.1 – 2026-10-03

### Geändert
- Texte technisch präzisiert: Der Schlüssel wird im Browser erzeugt; bei Konten mit E-Mail läuft er einmal kurz über den Server (für den Mailversand) – in diesem Moment könnte der Betreiber ihn theoretisch einsehen; beim Komfort-Konto wird er zusätzlich verschlüsselt auf dem Server hinterlegt, der Betreiber kann ihn technisch jederzeit entschlüsseln. Nur Konten ohne E-Mail halten den Schlüssel ausschliesslich im Browser. Angepasst in Auswahltexten, Schieberegler, Konto-Infos und Mails (DE/CH); Schlusszeile der Komfort-Mail ohne «Nicht uns».

## 2.13.0 – 2026-10-03

### Neu
- Komfort-Konto (opt-in): Beim Erstellen eines Kontos mit E-Mail erscheint ein Hinweis mit Schieberegler «Maximale Sicherheit ↔ Komfort». Standard bleibt «Maximale Sicherheit» (Schlüssel allein beim Nutzer, wie bisher). Mit «Komfort» hinterlegt der Server den Wiederherstellungscode verschlüsselt (AES-256-GCM, Schlüssel aus dem Joomla-Geheimnis, nicht aus der Datenbank), sodass unter «Passwort vergessen» ein Reset-Link per E-Mail gesendet werden kann.
- Konto-Einstellungen: Sicherheitsstufe jederzeit umstellbar (neue Schlüssel-Mail, der alte Schlüssel wird ungültig; beim Wechsel auf «Maximale Sicherheit» wird die hinterlegte Kopie gelöscht).
- API (additiv): `acc_reset_mail` (antwortet immer gleich, keine Auskunft über bestehende Konten); `acc_register`/`acc_key_mail` akzeptieren `comfort`; `acc_features` meldet `comfort`; `acc_recover` liefert zusätzlich `type`.
- Komponenten-Option «Komfort-Konto anbieten» (Standard: Ja).
- Bestehende Konten (ohne E-Mail und mit E-Mail) bleiben unverändert im Modus «Maximale Sicherheit».

## 2.12.0 – 2026-09-30

### Behoben
- Uhrzeit-Eingabefeld: Die unsichtbare Uhr-Auswahl war so breit wie das ganze Feld und fing Klicks ab, sodass man nicht per Tastatur tippen konnte. Sie deckt jetzt nur noch den Uhr-Button ab.

### Neu
- Zeit-Eingabe per Tastatur: Ziffern werden automatisch zu HH:MM ergänzt (1030 → 10:30, 930 → 09:30, 9 → 09:00) – auch mit Zahlentastatur ohne Doppelpunkt.

## 2.11.0 – 2026-09-30

### Geändert
- Uhrzeit bei Terminen und Veranstaltungszeiten: Die Eingabe per Tastatur (HH:MM) bleibt minutengenau. Beim Auswählen über den Uhr-Button startet die Auswahl bei einer ganzen Stunde (nächste volle Stunde, z. B. 21:00) statt bei der aktuellen Minute und läuft im Viertelstunden-Raster. Gespeicherte Umfragen bleiben unverändert.

## 2.10.0 – 2026-09-29

### Geändert
- Kontoansicht: «Neue Terminsuche» und «Neue Umfrage» sind beide violett, die Terminsuche steht zuerst. Beide Schaltflächen öffnen direkt die Erstellung (Adresse mit `mode=create`) statt der Startansicht; «Neue Umfrage» bleibt eine interne Navigation, sodass die Anmeldung im Konto erhalten bleibt.

## 2.9.0 – 2026-09-29

### Neu
- Admin-Ansicht (Terminsuche und Umfragen): Der Teilnehmer-Link zum Teilen ist jederzeit sichtbar, klar als Teilnehmer-Link gekennzeichnet (ohne Admin-Token) und mit einem Button kopierbar.

## 2.8.0 – 2026-09-29

### Neu
- Beschreibung nachträglich ändern: Mit dem Admin-Link (und damit auch aus dem Konto) lässt sich die Beschreibung von Terminsuchen und Umfragen bearbeiten. Der verschlüsselte Block wird im Browser neu verschlüsselt (gleicher Schlüssel); Stimmen, Antworten, Links und Schlüssel bleiben unverändert.
- API (additiv): `update_poll` (Terminsuche) und `update` (Umfragen), nur mit Admin-Token. Bestehende Aktionen unverändert.

## 2.7.0 – 2026-09-29

### Neu / geändert
- Terminumfrage: Alle Optionen der Eintragszeile sind mit «Nein» vorbelegt; Antippen wechselt auf «Ja» (danach «Vielleicht», sofern erlaubt). Wer nur den Namen einträgt, gibt eine vollständige Nein-Stimme ab. Bestehende Umfragen und Stimmen bleiben unverändert.

## 2.6.0 – 2026-09-27

### Neu / geändert

* **Umfragen-Startansicht im selben Design wie die Terminsuche:** Einleitung,
  Schritte-Karten, neu drei Funktionskarten mit Symbolen und Erklärungen
  («Zehn Fragetypen», «Nur du liest die Antworten», «Auswerten & nach Excel»)
  und Server-Hinweis; Beta-Hinweis wie in der Terminsuche auf der Startansicht;
  Seitenhintergrund wie in der Terminsuche (ohne «fixed»). Texte DE/CH als
  Sprachstrings.
* **«Anmelden» überall neben DE/CH:** Die Terminsuche beschriftet die
  Schaltfläche jetzt wie die Umfragen («Anmelden» / «Aamälde»).
* **Direkteinstieg «Konto eröffnen»:** `…?mode=account#registrieren` öffnet
  die Kontoseite direkt im Reiter «Konto erstellen» (für die Startseite).

### Kompatibilität

* Reine Darstellung und Texte; Daten, Verschlüsselung, Links und API
  unverändert.

## 2.5.0 – 2026-09-27

### Neu / geändert

* **Einheitliche Hinweisboxen** in Terminsuche, Umfragen und Konto: gleicher
  Aufbau wie der Beta-Hinweis (Symbol links, Text daneben, Schaltflächen
  rechts bzw. darunter auf dem Handy), Farben nach Bedeutung – Beta (gelb),
  Info/Datenschutz (grün), Wichtig/vertraulich (orange), Angebot (violett).
  Terminsuche: «Links jetzt sichern» als Warnbox, «Im Konto speichern» als
  Angebotsbox und – neu – der Hinweis «Admin-Link vertraulich» in der
  Verwaltung (wie bei den Umfragen; Texte DE/CH als Sprachstrings).
* **Gemeinsame Effekte für alle Seiten** (`media/css|js/common.*`, Asset
  `com_terminsuche.common`): Hintergrundpunkte, Einblenden beim Scrollen,
  Karten-Animation beim Scrollen auf Touch-Geräten und Tipp-Feedback.
  Bisher nur in der Terminsuche, jetzt identisch in Umfragen und Konto; die
  Startseite erhält sie über das Systemplugin (Option «Hintergrundanimation
  auf allen Seiten», Standard: ja).
* Auf Touch-Geräten bleiben Hover-Effekte nach dem Antippen nicht mehr hängen;
  Karten und Schaltflächen reagieren sichtbar auf Antippen (auch iOS).
* «Bewegung reduzieren» des Geräts schaltet Punkte und Bewegungen überall ab.

### Kompatibilität

* Reine Darstellung; Daten, Verschlüsselung, Links und API unverändert.
  Die Effekte wurden aus `termin.js` nach `common.js` verschoben (gleiche
  Logik). Ohne JavaScript bleiben alle Inhalte sichtbar.

## 2.4.2 – 2026-09-27

### Behoben

* Gleich breite Optionsspalten auch dann, wenn die Tabelle breiter als der
  Bildschirm ist (Handy, Adminansicht mit Aktionen-Spalte). Vorher stauchte
  der Browser die Spalten unterschiedlich stark (z. B. 90/61/61 px). Die
  gemessene Breite gilt jetzt zusätzlich als Mindestbreite jeder Zelle; die
  Tabelle scrollt dann seitlich, die Namensspalte bleibt stehen und schmal.

## 2.4.1 – 2026-09-27

### Behoben (dringend, mobil)

* **Terminsuche und Umfragen erschienen auf Smartphones als verkleinerte
  Desktop-Seite.** In der eigenständigen Darstellung (Joomla-Template
  «system») fehlte das Viewport-Meta-Tag; Smartphones renderten die Seiten
  daher 980 px breit. Jetzt wird `width=device-width, initial-scale=1`
  gesetzt. Im lokalen Testaufbau war das Tag vorhanden, deshalb fiel der
  Fehler dort nicht auf.
* Gleich breite Spalten wurden bei grossen Umfragen nicht immer angewendet,
  wenn das Entschlüsseln vieler Stimmen länger dauerte. Der Ausgleich läuft
  jetzt direkt nach dem Anzeigen und fasst bis zu 10 s nach.

## 2.4.0 – 2026-09-27

### Geändert – Smartphone-Optimierung (Responsive-Audit aller Ansichten)

* **Namensspalte bleibt stehen** beim seitlichen Scrollen der Tabelle
  (`overflow:clip` statt `hidden` an der Tabelle; vorher war die fixierte
  Spalte wirkungslos). Auf dem Handy 118 px breit statt 150 px, damit mehr
  Optionen sichtbar sind.
* **Kein automatisches Hineinzoomen auf iOS:** Namens-, Antwort- und
  Bearbeitungsfelder der Terminsuche sowie das Admin-Link-Feld im Konto mit
  16 px Schrift.
* **Konto-Zugang in der Terminsuche:** Schaltfläche «Konto» oben rechts,
  damit Terminsuchen auch vom Handy aus im Konto verwaltet werden können.
* Antwortart-Auswahl (Ja/Vielleicht/Nein – Freitext) auf dem Handy
  untereinander statt eng nebeneinander.
* Baukasten der Umfragen: «Frage hinzufügen» auf dem Handy zweispaltig.
* Admin-Link-Feld im Konto wie die übrigen Eingabefelder gestaltet;
  «Konto-Einstellungen» und Beta-Mail-Link mit grösserer Tippfläche.

### Geprüft

* Automatisches Audit aller 18 Ansichten bei 375 px und 1280 px: kein
  Seitenüberlauf, keine Elemente über dem Rand, Tippflächen ≥ 44 px,
  Eingabefelder ≥ 16 px. Einzige Ausnahme: der Mail-Link im Fliesstext des
  Beta-Hinweises (WCAG-Ausnahme für Links im Fliesstext).

## 2.3.1 – 2026-09-27

### Geändert

* **Beste Option nur auf der Summenzelle** hervorgehoben (UX-Vorgabe der
  Projektbeschreibung), nicht mehr über Kopf und ganze Spalte.
* **Alle Optionsspalten gleich breit und so schmal wie möglich.** Die Tabelle
  ist nur noch so breit wie nötig; Datumsköpfe stehen kompakt untereinander
  (Wochentag / Tag.Monat. / Jahr / Uhrzeit).

### Behoben

* In der zweiten Kopfzeile (Uhrzeiten) wurde die erste Uhrzeit wie die
  Namensspalte behandelt (fixiert, links ausgerichtet, mindestens 110 px).

## 2.3.0 – 2026-09-27

### Neu

* **Eintragung zuoberst.** Bei Termin- und Freitext-Abstimmungen steht die
  Zeile zum Eintragen (Name, Auswahl bzw. Antwortfelder) jetzt direkt unter
  dem Tabellenkopf, mit eigener Schaltfläche «Abstimmen» gleich unter dem
  Namen – niemand muss mehr ans Ende einer langen Liste scrollen. Bei
  Eintragungslisten steht das Formular oberhalb der Liste.
* **Mehrere Uhrzeiten am selben Tag** werden zusammengefasst: ein gemeinsamer
  Kopf mit Wochentag und Datum, darunter die Uhrzeiten, und ein gemeinsamer
  Rahmen über die ganze Spaltengruppe (Kopf bis Summen).

### Kompatibilität

* Reine Anzeige. Reihenfolge, Spaltenindizes, gespeicherte Daten,
  Verschlüsselung, API und Excel-Export sind unverändert.
* Umfragen ohne mehrere Uhrzeiten am selben Tag behalten den bisherigen
  einzeiligen Tabellenkopf. Gruppiert werden nur direkt aufeinanderfolgende
  Optionen desselben Tages; ältere Datumsangaben mit «T» (2026-12-01T09:00)
  werden erkannt.

## 2.2.1 – 2026-09-27

### Behoben

* «Alle jetzt übernehmen» brach auf Hostings mit deaktiviertem
  `set_time_limit()` (u. a. Infomaniak) mit «Call to undefined function» ab.
  Die Funktion wird nur noch aufgerufen, wenn sie verfügbar ist. Es wurden
  dabei keine Daten verändert (Abbruch vor der Übernahme).

## 2.2.0 – 2026-09-27

### Neu

* **Konto verwaltet Umfragen und Terminsuchen.** Die Kontoseite (Umfragen →
  Konto) zeigt beide Arten mit Kennzeichnung («Umfrage» / «Terminsuche»),
  «Auswertung öffnen» bzw. «Verwalten», und bietet «Neue Terminsuche» an.
* **Per Admin-Link hinzufügen.** Bestehende Umfragen und Terminsuchen lassen
  sich über ihren Admin-Link ins Konto übernehmen. Der Link wird im Browser
  geprüft (der Schlüssel muss den Titel entschlüsseln; bei Umfragen zusätzlich
  der Token) und ausschliesslich im verschlüsselten Tresor abgelegt – der
  Server sieht ihn nie. Teilnehmer-Links werden abgewiesen.
* **Brücke von der Terminsuche:** Nach dem Erstellen gibt es «Im Konto
  speichern». Der Admin-Link wandert nur im URL-Fragment zur Kontoseite;
  angemeldet wird er sofort gespeichert, sonst nach der Anmeldung.
* Neuer Konfigurationswert `apiTermin` im Block `tsu-config` (additiv).

### Kompatibilität

* BACKWARD COMPATIBILITY (Tresor-Schema): Einträge ohne `kind` bleiben
  Umfragen; Terminsuchen tragen `kind:"termin"` und ein leeres `d`. Bestehende
  Tresore werden unverändert gelesen und beim nächsten Speichern im gleichen
  Format fortgeschrieben.
* Neue Texte in DE/CH (`COM_TERMINSUCHE_F_*_ADDLINK*`, `…_KINDTERMIN`,
  `…_KINDSURVEY`, `…_OPENTERMIN`, `…_NEWTERMIN`, `…_ADDEDON`, `…_ADDEDACC`,
  `…_ADDLINKAFTERLOGIN`, `COM_TERMINSUCHE_T_*_SAVETOACC*`); «Meine Umfragen»
  heisst jetzt «Meine Umfragen und Terminsuchen».

## 2.1.1 – 2026-09-27

### Behoben

* **Systemplugin 2.0.1:** Alte Teilnehmer- und Adminlinks (`/?p=…`, `/?s=…`,
  `/u/…`) landeten auf der Startseite, sobald die Startseite einer anderen
  Komponente gehört (Joomla trägt deren `option` schon vor `onAfterRoute` ein;
  die Weiche prüfte auf «option ist leer»). Jetzt greift die Weiche an der
  Wurzel der Website unabhängig davon und setzt zusätzlich den passenden
  Menüpunkt aktiv. Erst auf einer echten Installation mit Startseite
  sichtbar – im lokalen Testaufbau nicht reproduzierbar.

## 2.1.0 – 2026-09-27

### Neu

* **Eigener Site-Router** (`site/src/Service/Router.php`, auf Basis von
  `RouterView`). Die Komponente nutzt jetzt eine eigene Komponentenklasse
  (`Administrator\Extension\TerminsucheComponent`) mit `RouterServiceTrait`;
  der Service-Provider registriert die `RouterFactory`. Damit sind die
  Adressen der Ansichten berechenbar: Menüpunkt «Umfragen» → `/umfragen`
  (ohne `?view=…`), Kontoansicht → `/umfragen?mode=account`, ohne Menüpunkt
  → `/component/terminsuche/termin` bzw. `…/survey`.
  Teilnehmer- und Adminlinks (`/?p=…`, `/?s=…`, `/u/…`) laufen unverändert
  über das Systemplugin und sind vom Router nicht betroffen.

## 2.0.4 – 2026-09-24

### Behoben

* Ergänzung zu 2.0.3: Die Adresse enthielt weiterhin `?view=…`
  (`/umfragen?view=survey`), weil Joomla ohne eigenen Router nicht weiss, welche
  Variablen der Menüpunkt bereits abdeckt. Gibt es einen Menüpunkt, wird jetzt
  ausschliesslich über dessen `Itemid` adressiert; Joomla liefert dann die
  Adresse des Menüpunkts. Ohne Menüpunkt bleibt es bei der bisherigen
  Komponenten-Adresse.

### Hinweis

* Ob die Adresse als `/umfragen` oder `/index.php/umfragen` erscheint, entscheidet
  die Website-Einstellung «URL-Rewriting» (System → Konfiguration → Website → SEO),
  nicht die Erweiterung.

## 2.0.3 – 2026-09-24

### Behoben

* Nach jedem Schritt innerhalb der Anwendung wechselte die Adresszeile vom
  Menüpunkt (`/umfragen`, `/terminsuche`) auf die interne Komponenten-Adresse
  `/index.php/component/terminsuche?view=…`. Grund: Die Komponente bringt
  bewusst keinen eigenen Router mit; ohne Router hängt Joomla beim Bauen einer
  Adresse keine `Itemid` an und fällt auf die allgemeine Komponenten-Adresse
  zurück. `AppConfig::links()` sucht den passenden Menüpunkt jetzt selbst und
  gibt seine `Itemid` mit. Gibt es keinen Menüpunkt, bleibt das Verhalten wie
  bisher. Rein kosmetisch – Funktion, Links und Verschlüsselung waren nie
  betroffen.

## 2.0.2 – 2026-09-24

### Behoben

* Die Terminsuche-Oberfläche war hinter einer strengen Content-Security-Policy
  (`script-src 'self'` ohne `'unsafe-inline'`) vollständig funktionslos: Sämtliche
  Schaltflächen und Auswahlfelder waren über Inline-Handler (`onclick="…"`,
  `onchange="…"`) angebunden, die der Browser in diesem Fall blockiert – ohne
  sichtbare Fehlermeldung. Die 21 Stellen im Template und 13 Stellen im
  erzeugten Markup sind jetzt über `data-act` / `data-change` und zentrale
  Event-Delegation angebunden (CSP-KOMPATIBILITÄT im Code kommentiert).
  Verhalten, Reihenfolge und Beschriftungen sind unverändert. Die
  Umfragen-Oberfläche war davon nicht betroffen, sie arbeitete bereits so.
* Damit benötigt die Terminsuche kein `'unsafe-inline'` mehr für JavaScript.

## 2.0.1 – 2026-09-24

### Behoben
* Stylesheet und JavaScript der beiden Oberflächen wurden auf einer echten
  Joomla-Installation nicht eingebunden: Die Pfade in `joomla.asset.json`
  enthielten den Ordner `css/` bzw. `js/`. Joomla ergänzt diesen Ordner selbst
  (`media/<extension>/<css|js>/<datei>`), fand die Dateien deshalb nicht und
  liess die Assets stillschweigend weg – die Seiten erschienen ohne Layout.
  Die Pfade lauten jetzt `com_terminsuche/termin.css` bzw.
  `com_terminsuche/termin.js` (analog für `survey`).

## 2.0.0 – 2026-09-23

Umbau zu einer eigenständigen, veröffentlichungsfähigen Joomla-Erweiterung.
Funktionen, Verschlüsselung, Links und API-Vertrag bleiben unverändert.

### Hinzugefügt
* Frontend-Ansichten `termin` und `survey` als reguläre Joomla-Views mit
  eigenen Menüeintragstypen und dem Parameter «Einstiegsansicht»
  (Startseite / direkt erstellen / Konto).
* CSS, JavaScript und Schriften liegen als Medien-Assets unter
  `media/com_terminsuche` und werden über `joomla.asset.json` eingebunden.
* Konfigurationsblock `tsu-config` (JSON) übergibt der Oberfläche
  API-Endpunkt, Adressen, Texte und Designvariablen.
* Neue Optionen: «Eigenständige Seite», Ziele der Fusszeilen-Links
  «Impressum» und «Datenschutz».
* Neue Plugin-Optionen: «Alte Links weiterleiten» und
  «Sicherheits-Header senden».
* Englische Sprachdateien für Komponente und Plugin, `LICENSE.txt`,
  `README.md` und dieses Änderungsprotokoll.

### Geändert
* Lizenz auf GNU General Public License Version 2 oder später; alle Dateien
  tragen einen entsprechenden Kopf.
* Das System-Plugin hält alte Links (`/?p=…`, `/?s=…`, `/u/…`) lesbar und
  sendet die Sicherheits-Header der beiden Oberflächen.
* Die beiden Oberflächen sind nicht mehr monolithische HTML-Dateien, sondern
  Vorlage, Stylesheet und Skript. Markup, IDs, Klassen und die gesamte
  Verschlüsselungslogik sind unverändert übernommen.

### Kompatibilität
* Bestehende Teilnehmer- und Admin-Links funktionieren unverändert.
* Bestehende Umfragen, Antworten und Konten bleiben lesbar und bearbeitbar.
* Der API-Vertrag (Aktionen, Feldnamen, Grenzwerte) ist unverändert.

## 1.3.1 – 2026-09-22

### Geändert
* Der Pfad zu den Altdaten darf absolut sein, solange er auf demselben Hosting
  liegt. Damit lassen sich Daten einer früheren Installation auch dann
  übernehmen, wenn sie ausserhalb des Joomla-Verzeichnisses liegen.

## 1.3.0 – 2026-09-22

### Hinzugefügt
* Alle Texte der beiden Oberflächen als Sprachstrings (Deutsch und
  Schweizerdeutsch), bearbeitbar über Sprach-Overrides.
* Farben und Schriftart der Oberflächen in den Komponenten-Optionen.
* Endpunkt `assets.boot` liefert Texte und Designvariablen an die Oberflächen.

## 1.2.0 – 2026-09-21

### Hinzugefügt
* Umfragen (Formulare) inklusive Konten in der Komponente; Import bestehender
  Umfragen aus der dateibasierten Installation.

## 1.1.0 – 2026-09-21

### Hinzugefügt
* Backend-Ansichten Übersicht, Terminumfragen und Umfragen.
* System-Plugin gegen Cookies für nicht angemeldete Besucher.

## 1.0.0 – 2026-09-21

* Erste Fassung: Terminsuche als Joomla-Komponente mit Datenbankspeicherung
  und automatischer Übernahme bestehender, dateibasierter Umfragen.
