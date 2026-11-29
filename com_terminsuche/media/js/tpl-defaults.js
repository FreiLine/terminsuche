/* terminsuche – Standardvorlagen für Premium (seit 2.47.0).
 *
 * Geschäftliche Beispielvorlagen für jeden Umfragetyp, in DE / CH / FR / IT / EN. Sie werden beim ersten Premium-Start
 * einmalig in die lokalen Vorlagen des Browsers kopiert (siehe tplSeedDefaults in termin.js und survey.js) und lassen sich
 * danach wie eigene Vorlagen laden, ändern (neu speichern) und löschen. Gelöschte Vorlagen kommen NICHT zurück.
 * BACKWARD COMPATIBILITY: Das Vorlagenformat ist unverändert (gleiche Felder wie beim manuellen Speichern).
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
(function () {
  'use strict';
  var LANGS = ['de', 'ch', 'fr', 'it', 'en'];
  /** Wählt den Text der Sprache (Rückfall: Deutsch). v = [de, ch, fr, it, en] */
  function pick(v, lang) { var i = LANGS.indexOf(lang); return v[i < 0 ? 0 : i]; }
  function pickAll(vs, lang) { return vs.map(function (v) { return pick(v, lang); }); }

  /* ---------------------------------------------------------------------------------------------------------------
     Terminsuche (kind «termin»): Terminvorschläge, Freitext-Abstimmung, Eintragungslisten
     --------------------------------------------------------------------------------------------------------------- */
  var TERMIN = [
    { // Terminvorschläge
      n: ['Teamsitzung', 'Teamsitzig', 'Séance d’équipe', 'Riunione di team', 'Team meeting'],
      title: ['Teamsitzung', 'Teamsitzig', 'Séance d’équipe', 'Riunione di team', 'Team meeting'],
      desc: [
        'Bitte markiere alle Termine, an denen du teilnehmen kannst. Die Sitzung dauert ca. 1 Stunde; die Traktanden senden wir nach der Terminfestlegung.',
        'Bitte markier alli Termin, a dene du chasch cho. D Sitzig duuret öppe 1 Stund; d Traktande schicke mir nach de Terminfeschtleggig.',
        'Merci de cocher toutes les dates auxquelles tu peux participer. La séance dure environ 1 heure ; l’ordre du jour sera envoyé une fois la date fixée.',
        'Segna tutte le date in cui puoi partecipare. La riunione dura circa 1 ora; l’ordine del giorno verrà inviato dopo aver fissato la data.',
        'Please mark all dates you can attend. The meeting takes about 1 hour; the agenda will follow once the date is set.'],
      type: 'date', required: true, duration: 60,
      location: ['Sitzungszimmer oder online (Link folgt)', 'Sitzigszimmer oder online (Link folgt)', 'Salle de réunion ou en ligne (lien à suivre)', 'Sala riunioni o online (link in arrivo)', 'Meeting room or online (link to follow)'],
      extra: [[['Abteilung / Funktion', 'Abteilig / Funktion', 'Service / fonction', 'Reparto / funzione', 'Department / role'], false]]
    },
    { // Freitext-Abstimmung (Ja / Nein je Option, «Vielleicht» optional)
      n: ['Entscheid im Team', 'Entscheid im Team', 'Décision en équipe', 'Decisione in team', 'Team decision'],
      title: ['Entscheidung: Welche Variante setzen wir um?', 'Entscheid: Weli Variante setzed mir um?', 'Décision : quelle variante retenons-nous ?', 'Decisione: quale variante realizziamo?', 'Decision: which option do we go for?'],
      desc: [
        'Bitte beurteile jede Variante mit Ja, Nein oder Vielleicht. Die Auswertung zeigt, welche Variante die breiteste Zustimmung hat; der Entscheid wird anschliessend kommuniziert.',
        'Bitte beurteil jedi Variante mit Ja, Nein oder Villicht. D Uswertig zeigt, weli Variante am meischte Zueschtimmig het; de Entscheid wird nachher kommuniziert.',
        'Merci d’évaluer chaque variante par oui, non ou peut-être. Le résultat montre quelle variante recueille le plus large soutien ; la décision sera communiquée ensuite.',
        'Valuta ogni variante con sì, no o forse. Il risultato mostra quale variante raccoglie il maggior consenso; la decisione verrà comunicata in seguito.',
        'Please rate each option with yes, no or maybe. The result shows which option has the broadest support; the decision will be communicated afterwards.'],
      type: 'text', mode: 'choice', required: true,
      options: [
        ['Variante A: Standardlösung', 'Variante A: Standardlösig', 'Variante A : solution standard', 'Variante A: soluzione standard', 'Option A: standard solution'],
        ['Variante B: Erweiterte Lösung', 'Variante B: Erwiiterti Lösig', 'Variante B : solution étendue', 'Variante B: soluzione ampliata', 'Option B: extended solution'],
        ['Variante C: Individuelle Lösung', 'Variante C: Individuelli Lösig', 'Variante C : solution sur mesure', 'Variante C: soluzione personalizzata', 'Option C: custom solution']]
    },
    { // Freitext-Abstimmung (Eingabefelder, mit Zahlenfeld)
      n: ['Bedarfsabfrage Arbeitskleidung', 'Bedarfsabfrag Arbeitschleidig', 'Besoins en vêtements de travail', 'Fabbisogno abbigliamento da lavoro', 'Workwear needs'],
      title: ['Bedarfsabfrage: Arbeitskleidung', 'Bedarfsabfrag: Arbeitschleidig', 'Besoins : vêtements de travail', 'Fabbisogno: abbigliamento da lavoro', 'Needs survey: workwear'],
      desc: [
        'Bitte gib für jede Position deinen Bedarf an. Die Sammelbestellung wird nach Ablauf der Umfrage ausgelöst.',
        'Bitte gib für jedi Position dä Bedarf aa. D Sammelbstellig wird nach em Abluf vo de Umfrag usglöst.',
        'Merci d’indiquer tes besoins pour chaque position. La commande groupée sera passée à la clôture du sondage.',
        'Indica il tuo fabbisogno per ogni voce. L’ordinazione collettiva verrà effettuata alla chiusura del sondaggio.',
        'Please enter your needs for each item. The collective order will be placed once the poll has closed.'],
      type: 'text', mode: 'text', required: false,
      options: [
        ['Grösse (z. B. M oder 42)', 'Grössi (z. B. M oder 42)', 'Taille (p. ex. M ou 42)', 'Taglia (ad es. M o 42)', 'Size (e.g. M or 42)'],
        ['Wunschfarbe', 'Wunschfarb', 'Couleur souhaitée', 'Colore desiderato', 'Preferred colour'],
        ['Anzahl Teile', 'Aazahl Teil', 'Nombre de pièces', 'Numero di capi', 'Number of items']],
      numbers: [false, false, true]
    },
    { // Eintragungsliste «rsvp»
      n: ['Anmeldung Firmenanlass', 'Aamäldig Firmeaalass', 'Inscription événement d’entreprise', 'Iscrizione evento aziendale', 'Company event sign-up'],
      title: ['Anmeldung Firmenanlass', 'Aamäldig Firmeaalass', 'Inscription à l’événement d’entreprise', 'Iscrizione all’evento aziendale', 'Company event sign-up'],
      desc: [
        'Bitte melde dich bis zum Anmeldeschluss an oder ab. Bei Allergien oder Unverträglichkeiten hinterlasse bitte eine Bemerkung.',
        'Bitte meld di bis zum Aameldeschluss aa oder ab. Bi Allergie oder Unverträglichkeite hinterlah bitte e Bemerkig.',
        'Merci de t’inscrire ou de te désinscrire avant la date limite. En cas d’allergies ou d’intolérances, laisse une remarque.',
        'Iscriviti o annulla l’iscrizione entro il termine. In caso di allergie o intolleranze, lascia un’osservazione.',
        'Please confirm or decline before the registration deadline. In case of allergies or intolerances, please leave a note.'],
      type: 'list', format: 'rsvp', note: true, required: false,
      eventLocation: ['Veranstaltungsort (bitte anpassen)', 'Veranstaltigsort (bitte aapasse)', 'Lieu de l’événement (à adapter)', 'Luogo dell’evento (da adattare)', 'Venue (please adapt)'],
      extra: [[['Begleitperson (Name)', 'Begleitperson (Name)', 'Personne accompagnante (nom)', 'Persona accompagnatrice (nome)', 'Accompanying person (name)'], false]]
    },
    { // Eintragungsliste «textOnly»
      n: ['Helfereinsätze Veranstaltung', 'Helfereinsätz Veranstaltig', 'Engagements d’aide à l’événement', 'Turni di aiuto per l’evento', 'Event helper roster'],
      title: ['Helfereinsätze Veranstaltung', 'Helfereinsätz Veranstaltig', 'Engagements d’aide à l’événement', 'Turni di aiuto per l’evento', 'Event helper roster'],
      desc: [
        'Trage dich bei der Aufgabe ein, die du übernehmen möchtest. Mehrere Einträge sind möglich.',
        'Trag di bi dere Ufgab ii, wo du wotsch übernäh. Mehreri Iiträg sind möglich.',
        'Inscris-toi à la tâche que tu souhaites assumer. Plusieurs inscriptions sont possibles.',
        'Iscriviti al compito che desideri assumere. Sono possibili più iscrizioni.',
        'Sign up for the task you would like to take on. Multiple entries are possible.'],
      type: 'list', format: 'textOnly', note: true, required: false,
      primary: [
        ['Aufbau', 'Ufbau', 'Montage', 'Allestimento', 'Set-up'],
        ['Empfang und Registration', 'Empfang und Registrierig', 'Accueil et enregistrement', 'Accoglienza e registrazione', 'Reception and registration'],
        ['Catering und Service', 'Catering und Service', 'Traiteur et service', 'Catering e servizio', 'Catering and service'],
        ['Technik', 'Technik', 'Technique', 'Tecnica', 'Technical support'],
        ['Abbau', 'Abbau', 'Démontage', 'Smontaggio', 'Dismantling']]
    }
  ];

  /* ---------------------------------------------------------------------------------------------------------------
     Umfragen / Fragebögen (Format: Titel, Beschreibung, Dankestext, Fragen)
     --------------------------------------------------------------------------------------------------------------- */
  var SURVEY = [
    {
      n: ['Kundenfeedback', 'Chundefeedback', 'Retour clientèle', 'Feedback clienti', 'Customer feedback'],
      title: ['Kundenfeedback', 'Chundefeedback', 'Retour de nos clients', 'Feedback dei clienti', 'Customer feedback'],
      desc: [
        'Deine Meinung hilft uns, unseren Service zu verbessern. Die Umfrage dauert rund 2 Minuten und ist anonym.',
        'Dini Meinig hilft eus, eusen Service z verbessere. D Umfrag duuret öppe 2 Minute und isch anonym.',
        'Ton avis nous aide à améliorer notre service. Le sondage dure environ 2 minutes et est anonyme.',
        'La tua opinione ci aiuta a migliorare il nostro servizio. Il sondaggio dura circa 2 minuti ed è anonimo.',
        'Your opinion helps us improve our service. The survey takes about 2 minutes and is anonymous.'],
      thanks: ['Herzlichen Dank für dein Feedback!', 'Härzlechä Dank für dis Feedback!', 'Merci beaucoup pour ton retour !', 'Grazie mille per il tuo feedback!', 'Thank you very much for your feedback!'],
      questions: [
        { type: 'rating', max: 5, required: true, title: ['Wie zufrieden bist du insgesamt mit unserem Angebot?', 'Wie zfride bisch du insgesamt mit eusem Aagebot?', 'Dans l’ensemble, es-tu satisfait(e) de notre offre ?', 'Nel complesso, quanto sei soddisfatto/a della nostra offerta?', 'Overall, how satisfied are you with our offer?'] },
        { type: 'scale', min: 0, max: 10, required: true,
          minLabel: ['Sehr unwahrscheinlich', 'Sehr unwahrschiinlich', 'Très improbable', 'Molto improbabile', 'Very unlikely'],
          maxLabel: ['Sehr wahrscheinlich', 'Sehr wahrschiinlich', 'Très probable', 'Molto probabile', 'Very likely'],
          title: ['Wie wahrscheinlich ist es, dass du uns weiterempfiehlst?', 'Wie wahrschiinlich isch es, dass du eus wiiterempfehlisch?', 'Quelle est la probabilité que tu nous recommandes ?', 'Quanto è probabile che ci raccomandi?', 'How likely are you to recommend us?'] },
        { type: 'multi', required: false,
          title: ['Was hat dir besonders gut gefallen?', 'Was hät dir bsunders guet gfalle?', 'Qu’as-tu particulièrement apprécié ?', 'Che cosa ti è piaciuto in modo particolare?', 'What did you particularly like?'],
          options: [['Beratung', 'Beratig', 'Le conseil', 'La consulenza', 'Advice'], ['Qualität', 'Qualität', 'La qualité', 'La qualità', 'Quality'], ['Preis-Leistung', 'Priis-Leischtig', 'Le rapport qualité-prix', 'Il rapporto qualità-prezzo', 'Value for money'], ['Erreichbarkeit', 'Erreichbarkeit', 'L’accessibilité', 'La raggiungibilità', 'Availability'], ['Schnelligkeit', 'Schnelligkeit', 'La rapidité', 'La rapidità', 'Speed']] },
        { type: 'single', required: false,
          title: ['Wie bist du auf uns aufmerksam geworden?', 'Wie bisch du uf eus ufmerksam worde?', 'Comment as-tu entendu parler de nous ?', 'Come sei venuto/a a conoscenza di noi?', 'How did you hear about us?'],
          options: [['Empfehlung', 'Empfehlig', 'Recommandation', 'Raccomandazione', 'Recommendation'], ['Internet', 'Internet', 'Internet', 'Internet', 'Internet'], ['Social Media', 'Social Media', 'Réseaux sociaux', 'Social media', 'Social media'], ['Veranstaltung', 'Veranstaltig', 'Événement', 'Evento', 'Event'], ['Anderes', 'Anders', 'Autre', 'Altro', 'Other']] },
        { type: 'long', required: false, title: ['Was können wir besser machen?', 'Was chöi mir besser mache?', 'Que pouvons-nous améliorer ?', 'Che cosa possiamo migliorare?', 'What can we do better?'] }
      ]
    },
    {
      n: ['Mitarbeiterbefragung Kurzcheck', 'Mitarbeiterbefragig Churzcheck', 'Sondage collaborateurs (bilan rapide)', 'Sondaggio collaboratori (check rapido)', 'Employee pulse check'],
      title: ['Mitarbeiterbefragung: Kurzcheck', 'Mitarbeiterbefragig: Churzcheck', 'Sondage collaborateurs : bilan rapide', 'Sondaggio collaboratori: check rapido', 'Employee survey: pulse check'],
      desc: [
        'Dein ehrliches Feedback hilft uns, die Zusammenarbeit zu verbessern. Die Auswertung erfolgt anonym und gesamthaft.',
        'Dis ehrliche Feedback hilft eus, d Zämmenarbeit z verbessere. D Uswertig gscheht anonym und gsamthaft.',
        'Tes retours sincères nous aident à améliorer la collaboration. L’évaluation est anonyme et globale.',
        'Il tuo feedback sincero ci aiuta a migliorare la collaborazione. La valutazione è anonima e complessiva.',
        'Your honest feedback helps us improve how we work together. The results are evaluated anonymously and as a whole.'],
      thanks: ['Danke für deine Teilnahme!', 'Merci für dini Teilnahm!', 'Merci pour ta participation !', 'Grazie per la tua partecipazione!', 'Thank you for taking part!'],
      questions: [
        { type: 'scale', min: 1, max: 5, required: true,
          minLabel: ['Trifft nicht zu', 'Trifft nöd zue', 'Pas du tout d’accord', 'Non concordo affatto', 'Strongly disagree'],
          maxLabel: ['Trifft voll zu', 'Trifft voll zue', 'Tout à fait d’accord', 'Concordo pienamente', 'Strongly agree'],
          title: ['Ich fühle mich in meinem Team gut aufgehoben.', 'Ich fühl mi i mim Team guet ufghobe.', 'Je me sens bien intégré(e) dans mon équipe.', 'Mi sento ben inserito/a nel mio team.', 'I feel well supported in my team.'] },
        { type: 'scale', min: 1, max: 5, required: true,
          minLabel: ['Trifft nicht zu', 'Trifft nöd zue', 'Pas du tout d’accord', 'Non concordo affatto', 'Strongly disagree'],
          maxLabel: ['Trifft voll zu', 'Trifft voll zue', 'Tout à fait d’accord', 'Concordo pienamente', 'Strongly agree'],
          title: ['Meine Arbeitsbelastung ist angemessen.', 'Mini Arbeitsbelastig isch aagmässe.', 'Ma charge de travail est appropriée.', 'Il mio carico di lavoro è adeguato.', 'My workload is appropriate.'] },
        { type: 'scale', min: 1, max: 5, required: true,
          minLabel: ['Trifft nicht zu', 'Trifft nöd zue', 'Pas du tout d’accord', 'Non concordo affatto', 'Strongly disagree'],
          maxLabel: ['Trifft voll zu', 'Trifft voll zue', 'Tout à fait d’accord', 'Concordo pienamente', 'Strongly agree'],
          title: ['Ich erhalte genügend Informationen für meine Arbeit.', 'Ich überchum gnueg Informatione für mini Arbeit.', 'Je reçois suffisamment d’informations pour mon travail.', 'Ricevo informazioni sufficienti per il mio lavoro.', 'I receive enough information to do my job.'] },
        { type: 'single', required: false,
          title: ['Wie bewertest du die interne Kommunikation?', 'Wie bewertisch du d interni Kommunikation?', 'Comment évalues-tu la communication interne ?', 'Come valuti la comunicazione interna?', 'How do you rate internal communication?'],
          options: [['Sehr gut', 'Sehr guet', 'Très bonne', 'Molto buona', 'Very good'], ['Gut', 'Guet', 'Bonne', 'Buona', 'Good'], ['Genügend', 'Gnüegend', 'Suffisante', 'Sufficiente', 'Sufficient'], ['Ungenügend', 'Ungnüegend', 'Insuffisante', 'Insufficiente', 'Insufficient']] },
        { type: 'multi', required: false,
          title: ['Wo siehst du Verbesserungspotenzial?', 'Wo gsehsch du Verbesserigspotenzial?', 'Où vois-tu un potentiel d’amélioration ?', 'Dove vedi un potenziale di miglioramento?', 'Where do you see room for improvement?'],
          options: [['Kommunikation', 'Kommunikation', 'Communication', 'Comunicazione', 'Communication'], ['Weiterbildung', 'Wiiterbildig', 'Formation continue', 'Formazione continua', 'Further training'], ['Arbeitsmittel', 'Arbeitsmittel', 'Outils de travail', 'Strumenti di lavoro', 'Work equipment'], ['Führung', 'Füehrig', 'Direction', 'Conduzione', 'Leadership'], ['Arbeitszeiten und Flexibilität', 'Arbeitsziite und Flexibilität', 'Horaires et flexibilité', 'Orari e flessibilità', 'Working hours and flexibility']] },
        { type: 'long', required: false, title: ['Was sollen wir unbedingt beibehalten oder ändern?', 'Was sötted mir unbedingt bhalte oder ändere?', 'Que devrions-nous absolument conserver ou changer ?', 'Che cosa dovremmo assolutamente mantenere o cambiare?', 'What should we definitely keep or change?'] }
      ]
    }
  ];

  /* ---------------------------------------------------------------------------------------------------------------
     Umfragen mit persönlicher Auswertung (seit 2.62.0, Premium): Quiz, Punkte mit Gewichtung, Stufen, Profil.
     Felder je Frage: w = Gewichtung, p = Punkte je Option, ok = Indizes der richtigen Optionen, oc = Kategorie je Option,
     rev = umgekehrt werten, pm = max. Punkte (Skala/Sterne). sc = globale Regeln (Modus, Stufen, Kategorien).
     --------------------------------------------------------------------------------------------------------------- */
  var SURVEY_SC = [
    { // Quiz
      n: ['Quiz: Wissen Schweiz', 'Quiz: Wüsse Schwiiz', 'Quiz : connaissances sur la Suisse', 'Quiz: conoscenze sulla Svizzera', 'Quiz: Swiss knowledge'],
      title: ['Quiz: Wie gut kennst du die Schweiz?', 'Quiz: Wie guet kennsch du d Schwiiz?', 'Quiz : connais-tu bien la Suisse ?', 'Quiz: quanto conosci la Svizzera?', 'Quiz: how well do you know Switzerland?'],
      desc: ['Fünf Fragen, ein Ergebnis. Viel Erfolg!', 'Föif Frage, es Ergäbnis. Viel Erfolg!', 'Cinq questions, un résultat. Bonne chance !', 'Cinque domande, un risultato. Buona fortuna!', 'Five questions, one result. Good luck!'],
      thanks: ['Danke fürs Mitmachen!', 'Merci fürs Mitmache!', 'Merci d’avoir participé !', 'Grazie per aver partecipato!', 'Thanks for taking part!'],
      sc: { mode: 'quiz', breakdown: true, reveal: true,
        title: ['Dein Quiz-Ergebnis', 'Dis Quiz-Ergäbnis', 'Ton résultat au quiz', 'Il tuo risultato del quiz', 'Your quiz result'],
        bands: [
          { min: 0, title: ['Noch Luft nach oben', 'No Luft nach obe', 'Encore une marge de progression', 'C’è ancora margine', 'Room to improve'], text: ['Mit etwas Übung wird das noch besser.', 'Mit echli Übig wird das no besser.', 'Avec un peu d’entraînement, ce sera encore mieux.', 'Con un po’ di pratica andrà ancora meglio.', 'With a little practice you will do even better.'] },
          { min: 40, title: ['Solide Kenntnisse', 'Solidi Chenntnis', 'De solides connaissances', 'Buone conoscenze', 'Solid knowledge'], text: ['Du kennst dich schon gut aus.', 'Du kennsch di scho guet us.', 'Tu t’y connais déjà bien.', 'Te la cavi già bene.', 'You already know your way around.'] },
          { min: 80, title: ['Schweiz-Profi', 'Schwiiz-Profi', 'Pro de la Suisse', 'Esperto di Svizzera', 'Switzerland pro'], text: ['Hervorragend, fast alles richtig!', 'Hervorragend, fascht alles richtig!', 'Excellent, presque tout est juste !', 'Eccellente, quasi tutto giusto!', 'Excellent, almost everything right!'] }
        ] },
      questions: [
        { type: 'single', required: true, w: 1, ok: [1],
          title: ['Wie heisst die Bundesstadt der Schweiz?', 'Wie heisst d Bundesstadt vo de Schwiiz?', 'Comment s’appelle la ville fédérale de la Suisse ?', 'Come si chiama la città federale della Svizzera?', 'What is the federal city of Switzerland called?'],
          options: [['Zürich', 'Züri', 'Zurich', 'Zurigo', 'Zurich'], ['Bern', 'Bern', 'Berne', 'Berna', 'Bern'], ['Genf', 'Genf', 'Genève', 'Ginevra', 'Geneva'], ['Basel', 'Basel', 'Bâle', 'Basilea', 'Basel']] },
        { type: 'single', required: true, w: 1, ok: [2],
          title: ['Wie viele Kantone hat die Schweiz?', 'Wie viel Kantön het d Schwiiz?', 'Combien de cantons compte la Suisse ?', 'Quanti cantoni ha la Svizzera?', 'How many cantons does Switzerland have?'],
          options: [['20', '20', '20', '20', '20'], ['23', '23', '23', '23', '23'], ['26', '26', '26', '26', '26'], ['28', '28', '28', '28', '28']] },
        { type: 'single', required: true, w: 1, ok: [1],
          title: ['Welches ist der höchste Berg der Schweiz?', 'Welles isch de höchscht Berg vo de Schwiiz?', 'Quelle est la plus haute montagne de Suisse ?', 'Qual è la montagna più alta della Svizzera?', 'Which is the highest mountain in Switzerland?'],
          options: [['Matterhorn', 'Matterhorn', 'Cervin', 'Cervino', 'Matterhorn'], ['Dufourspitze', 'Dufourspitz', 'Pointe Dufour', 'Punta Dufour', 'Dufourspitze'], ['Finsteraarhorn', 'Finsteraarhorn', 'Finsteraarhorn', 'Finsteraarhorn', 'Finsteraarhorn'], ['Eiger', 'Eiger', 'Eiger', 'Eiger', 'Eiger']] },
        { type: 'single', required: true, w: 1, ok: [1],
          title: ['Wann ist der Schweizer Bundesfeiertag?', 'Wänn isch de Schwiizer Bundesfiiertag?', 'Quand a lieu la fête nationale suisse ?', 'Quando cade la festa nazionale svizzera?', 'When is the Swiss national day?'],
          options: [['1. Mai', '1. Mai', '1er mai', '1° maggio', '1 May'], ['1. August', '1. Auguscht', '1er août', '1° agosto', '1 August'], ['11. November', '11. November', '11 novembre', '11 novembre', '11 November'], ['26. Dezember', '26. Dezämber', '26 décembre', '26 dicembre', '26 December']] },
        { type: 'multi', required: true, w: 2, ok: [0, 1, 2, 3],
          title: ['Welche dieser Sprachen sind Landessprachen der Schweiz?', 'Wele vo dene Sprache sind Landessprache vo de Schwiiz?', 'Lesquelles de ces langues sont des langues nationales de la Suisse ?', 'Quali di queste lingue sono lingue nazionali della Svizzera?', 'Which of these languages are national languages of Switzerland?'],
          options: [['Deutsch', 'Dütsch', 'Allemand', 'Tedesco', 'German'], ['Französisch', 'Französisch', 'Français', 'Francese', 'French'], ['Italienisch', 'Italienisch', 'Italien', 'Italiano', 'Italian'], ['Rätoromanisch', 'Rätoromanisch', 'Romanche', 'Romancio', 'Romansh'], ['Englisch', 'Änglisch', 'Anglais', 'Inglese', 'English']] }
      ]
    },
    { // Punkte mit Gewichtung: IT-Sicherheits-Check
      n: ['IT-Sicherheits-Check', 'IT-Sicherheits-Check', 'Check de sécurité informatique', 'Check di sicurezza informatica', 'IT security check'],
      title: ['IT-Sicherheits-Check: Wie gut bist du geschützt?', 'IT-Sicherheits-Check: Wie guet bisch du gschützt?', 'Check de sécurité informatique : es-tu bien protégé(e) ?', 'Check di sicurezza informatica: quanto sei protetto/a?', 'IT security check: how well are you protected?'],
      desc: ['Fünf kurze Fragen zu deinem digitalen Alltag. Am Ende siehst du sofort deinen Score. Deine Antworten bleiben anonym.', 'Föif churzi Frage zu dim digitale Alltag. Am Schluss gsehsch du sofort din Score. Dini Antworte bliibed anonym.', 'Cinq courtes questions sur ton quotidien numérique. À la fin, tu vois immédiatement ton score. Tes réponses restent anonymes.', 'Cinque brevi domande sulla tua quotidianità digitale. Alla fine vedi subito il tuo punteggio. Le tue risposte restano anonime.', 'Five short questions about your digital everyday life. At the end you instantly see your score. Your answers stay anonymous.'],
      thanks: ['Danke! Mit kleinen Schritten wirst du sicherer.', 'Merci! Mit chline Schritt wirsch du sicherer.', 'Merci ! Avec de petits pas, tu gagnes en sécurité.', 'Grazie! Con piccoli passi diventerai più sicuro/a.', 'Thanks! Small steps make you more secure.'],
      sc: { mode: 'points', breakdown: true, reveal: false,
        title: ['Dein Sicherheits-Score', 'Din Sicherheits-Score', 'Ton score de sécurité', 'Il tuo punteggio di sicurezza', 'Your security score'],
        bands: [
          { min: 0, title: ['Hoher Handlungsbedarf', 'Hööchi Handlungsbedarf', 'Besoin d’agir urgent', 'Alta necessità di intervento', 'Action needed'], text: ['Wichtige Schutzmassnahmen fehlen. Starte mit einem Passwortmanager und Backups.', 'Wichtigi Schutzmassnahme fehled. Fang mit eme Passwortmanager und Backups aa.', 'Des mesures de protection importantes manquent. Commence par un gestionnaire de mots de passe et des sauvegardes.', 'Mancano misure di protezione importanti. Inizia con un gestore di password e dei backup.', 'Important safeguards are missing. Start with a password manager and backups.'] },
          { min: 50, title: ['Solide Basis', 'Solidi Basis', 'Base solide', 'Base solida', 'Solid foundation'], text: ['Du hast schon viel richtig gemacht. Schliesse die verbleibenden Lücken.', 'Du hesch scho viel richtig gmacht. Schlüss die verbliibende Lücke.', 'Tu as déjà fait beaucoup de choses justes. Comble les lacunes restantes.', 'Hai già fatto molto bene. Colma le lacune rimanenti.', 'You have already done a lot right. Close the remaining gaps.'] },
          { min: 80, title: ['Gut aufgestellt', 'Guet ufgstellt', 'Bien protégé(e)', 'Ben protetto/a', 'Well protected'], text: ['Sehr gut! Prüfe deine Massnahmen weiterhin regelmässig.', 'Sehr guet! Prüef dini Massnahme wiiterhin regelmässig.', 'Très bien ! Continue de vérifier régulièrement tes mesures.', 'Molto bene! Continua a verificare regolarmente le tue misure.', 'Very good! Keep reviewing your measures regularly.'] }
        ] },
      questions: [
        { type: 'single', required: true, w: 2, p: [0, 5, 10],
          title: ['Wie sicher sind deine Passwörter?', 'Wie sicher sind dini Passwörter?', 'Quelle est la sécurité de tes mots de passe ?', 'Quanto sono sicure le tue password?', 'How secure are your passwords?'],
          options: [['Ich verwende überall dasselbe Passwort.', 'Ich bruuche überall s gliiche Passwort.', 'J’utilise partout le même mot de passe.', 'Uso la stessa password ovunque.', 'I use the same password everywhere.'], ['Verschiedene Passwörter, aber selbst gemerkt oder notiert.', 'Verschideni Passwörter, aber selber gmerkt oder notiert.', 'Des mots de passe différents, mais retenus ou notés moi-même.', 'Password diverse, ma memorizzate o annotate da me.', 'Different passwords, but remembered or written down by myself.'], ['Passwortmanager mit einzigartigen Passwörtern.', 'Passwortmanager mit einzigartige Passwörter.', 'Gestionnaire de mots de passe avec des mots de passe uniques.', 'Gestore di password con password uniche.', 'Password manager with unique passwords.']] },
        { type: 'single', required: true, w: 2, p: [0, 6, 10],
          title: ['Nutzt du Zwei-Faktor-Authentifizierung (2FA)?', 'Nutzisch du Zwei-Faktor-Authentifizierig (2FA)?', 'Utilises-tu l’authentification à deux facteurs (2FA) ?', 'Usi l’autenticazione a due fattori (2FA)?', 'Do you use two-factor authentication (2FA)?'],
          options: [['Nein.', 'Nei.', 'Non.', 'No.', 'No.'], ['Bei einigen wichtigen Konten.', 'Bi einige wichtige Konti.', 'Pour quelques comptes importants.', 'Per alcuni account importanti.', 'On a few important accounts.'], ['Bei allen Konten, die es anbieten.', 'Bi allne Konti, wo’s aabieted.', 'Pour tous les comptes qui la proposent.', 'Su tutti gli account che la offrono.', 'On every account that offers it.']] },
        { type: 'single', required: true, w: 2, p: [0, 4, 10],
          title: ['Wie oft sicherst du deine Daten (Backup)?', 'Wie oft sicherisch du dini Date (Backup)?', 'À quelle fréquence sauvegardes-tu tes données ?', 'Con quale frequenza fai il backup dei tuoi dati?', 'How often do you back up your data?'],
          options: [['Nie.', 'Nie.', 'Jamais.', 'Mai.', 'Never.'], ['Unregelmässig.', 'Unregelmässig.', 'De façon irrégulière.', 'In modo irregolare.', 'Irregularly.'], ['Automatisch und regelmässig, die Wiederherstellung habe ich getestet.', 'Automatisch und regelmässig, d Wiederherstellig han ich testet.', 'Automatiquement et régulièrement, j’ai testé la restauration.', 'In automatico e regolarmente, ho testato il ripristino.', 'Automatically and regularly, and I have tested the restore.']] },
        { type: 'single', required: true, w: 1, p: [0, 5, 10],
          title: ['Wie schnell installierst du Updates?', 'Wie schnell installiersch du Updates?', 'Avec quelle rapidité installes-tu les mises à jour ?', 'Con quale rapidità installi gli aggiornamenti?', 'How quickly do you install updates?'],
          options: [['Gar nicht oder sehr selten.', 'Gar nöd oder sehr selte.', 'Pas du tout ou très rarement.', 'Per niente o molto raramente.', 'Not at all or very rarely.'], ['Wenn ich daran denke.', 'Wänn ich dra dänke.', 'Quand j’y pense.', 'Quando mi viene in mente.', 'When I remember.'], ['Automatisch oder sofort.', 'Automatisch oder sofort.', 'Automatiquement ou immédiatement.', 'In automatico o subito.', 'Automatically or right away.']] },
        { type: 'multi', required: false, w: 1, p: [3, 3, 2, 2],
          title: ['Welche Schutzmassnahmen setzt du ein?', 'Wele Schutzmassnahme setzisch du ii?', 'Quelles mesures de protection utilises-tu ?', 'Quali misure di protezione adotti?', 'Which safeguards do you use?'],
          options: [['Virenschutz und Firewall', 'Virenschutz und Firewall', 'Antivirus et pare-feu', 'Antivirus e firewall', 'Antivirus and firewall'], ['Verschlüsselte Geräte', 'Verschlüsslet Gräte', 'Appareils chiffrés', 'Dispositivi cifrati', 'Encrypted devices'], ['Bildschirmsperre mit PIN oder Biometrie', 'Bildschirmsperre mit PIN oder Biometrie', 'Verrouillage d’écran avec code PIN ou biométrie', 'Blocco schermo con PIN o biometria', 'Screen lock with PIN or biometrics'], ['Regelmässige Schulung zu Phishing', 'Regelmässigi Schulig zu Phishing', 'Formation régulière sur le phishing', 'Formazione regolare sul phishing', 'Regular phishing awareness training']] }
      ]
    },
    { // Punkte mit Stufen: Zufriedenheits-Score (Skalen, umgekehrte Wertung)
      n: ['Zufriedenheits-Score', 'Zfriedeheits-Score', 'Score de satisfaction', 'Punteggio di soddisfazione', 'Satisfaction score'],
      title: ['Wie zufrieden bist du mit uns?', 'Wie zfride bisch du mit eus?', 'Dans quelle mesure es-tu satisfait(e) de nous ?', 'Quanto sei soddisfatto/a di noi?', 'How satisfied are you with us?'],
      desc: ['Dein Feedback dauert 2 Minuten. Danach siehst du, wie dein persönlicher Zufriedenheits-Score ausfällt.', 'Din Feedback duuret 2 Minute. Nachher gsehsch du, wie din persönlich Zfriedeheits-Score usfallt.', 'Ton avis prend 2 minutes. Ensuite, tu vois ton score de satisfaction personnel.', 'Il tuo feedback richiede 2 minuti. Poi vedi il tuo punteggio di soddisfazione personale.', 'Your feedback takes 2 minutes. Afterwards you see your personal satisfaction score.'],
      thanks: ['Herzlichen Dank für dein Feedback!', 'Härzlechä Dank für dis Feedback!', 'Merci beaucoup pour ton retour !', 'Grazie mille per il tuo feedback!', 'Thank you very much for your feedback!'],
      sc: { mode: 'points', breakdown: false, reveal: false,
        title: ['Dein Zufriedenheits-Score', 'Din Zfriedeheits-Score', 'Ton score de satisfaction', 'Il tuo punteggio di soddisfazione', 'Your satisfaction score'],
        bands: [
          { min: 0, title: ['Verbesserungsbedarf', 'Verbesserigsbedarf', 'À améliorer', 'Da migliorare', 'Needs improvement'], text: ['Schade, das tut uns leid. Wir melden uns gerne bei dir.', 'Schad, das tuet eus leid. Mir meldet eus gärn bi dir.', 'Dommage, nous en sommes désolés. Nous reviendrons volontiers vers toi.', 'Peccato, ci dispiace. Ti contatteremo volentieri.', 'We are sorry to hear that. We would be happy to get back to you.'] },
          { min: 60, title: ['Zufrieden', 'Zfriede', 'Satisfait(e)', 'Soddisfatto/a', 'Satisfied'], text: ['Schön, dass es dir bei uns gefällt.', 'Schön, dass es dir bi eus gfallt.', 'Ravis que cela te plaise chez nous.', 'Siamo contenti che ti trovi bene da noi.', 'Glad you like it with us.'] },
          { min: 85, title: ['Begeistert', 'Begeischteret', 'Enthousiaste', 'Entusiasta', 'Delighted'], text: ['Wow, vielen Dank! Das motiviert uns sehr.', 'Wow, merci vielmal! Das motiviert eus sehr.', 'Waouh, merci beaucoup ! Cela nous motive énormément.', 'Wow, grazie mille! Ci motiva moltissimo.', 'Wow, thank you so much! That really motivates us.'] }
        ] },
      questions: [
        { type: 'rating', max: 5, required: true, w: 2, pm: 10,
          title: ['Wie zufrieden bist du insgesamt?', 'Wie zfride bisch du insgesamt?', 'Dans l’ensemble, quel est ton niveau de satisfaction ?', 'Nel complesso, quanto sei soddisfatto/a?', 'How satisfied are you overall?'] },
        { type: 'scale', min: 0, max: 10, required: true, w: 2, pm: 10,
          minLabel: ['Sehr unwahrscheinlich', 'Sehr unwahrschiinlich', 'Très improbable', 'Molto improbabile', 'Very unlikely'],
          maxLabel: ['Sehr wahrscheinlich', 'Sehr wahrschiinlich', 'Très probable', 'Molto probabile', 'Very likely'],
          title: ['Wie wahrscheinlich ist es, dass du uns weiterempfiehlst?', 'Wie wahrschiinlich isch es, dass du eus wiiterempfehlisch?', 'Quelle est la probabilité que tu nous recommandes ?', 'Quanto è probabile che ci raccomandi?', 'How likely are you to recommend us?'] },
        { type: 'scale', min: 1, max: 5, required: true, w: 1, pm: 10,
          minLabel: ['Trifft nicht zu', 'Trifft nöd zue', 'Pas du tout d’accord', 'Non concordo affatto', 'Strongly disagree'],
          maxLabel: ['Trifft voll zu', 'Trifft voll zue', 'Tout à fait d’accord', 'Concordo pienamente', 'Strongly agree'],
          title: ['Der Service war freundlich und kompetent.', 'De Service isch fründlich und kompetänt gsi.', 'Le service était aimable et compétent.', 'Il servizio è stato cordiale e competente.', 'The service was friendly and competent.'] },
        { type: 'scale', min: 1, max: 5, required: true, w: 1, pm: 10,
          minLabel: ['Trifft nicht zu', 'Trifft nöd zue', 'Pas du tout d’accord', 'Non concordo affatto', 'Strongly disagree'],
          maxLabel: ['Trifft voll zu', 'Trifft voll zue', 'Tout à fait d’accord', 'Concordo pienamente', 'Strongly agree'],
          title: ['Das Preis-Leistungs-Verhältnis stimmt für mich.', 'S Priis-Leischtigs-Verhältnis stimmt für mich.', 'Le rapport qualité-prix me convient.', 'Il rapporto qualità-prezzo per me è giusto.', 'The value for money is right for me.'] },
        { type: 'scale', min: 1, max: 5, required: true, w: 1, pm: 10, rev: true,
          minLabel: ['Trifft nicht zu', 'Trifft nöd zue', 'Pas du tout d’accord', 'Non concordo affatto', 'Strongly disagree'],
          maxLabel: ['Trifft voll zu', 'Trifft voll zue', 'Tout à fait d’accord', 'Concordo pienamente', 'Strongly agree'],
          title: ['Ich musste lange auf eine Antwort warten.', 'Ich han lang uf e Antwort müesse warte.', 'J’ai dû attendre longtemps une réponse.', 'Ho dovuto aspettare a lungo una risposta.', 'I had to wait a long time for an answer.'] },
        { type: 'long', required: false, title: ['Was können wir besser machen?', 'Was chöi mir besser mache?', 'Que pouvons-nous améliorer ?', 'Che cosa possiamo migliorare?', 'What can we do better?'] }
      ]
    },
    { // Profil mit Kategorien
      n: ['Profil: Lerntyp', 'Profil: Lerntyp', 'Profil : type d’apprentissage', 'Profilo: tipo di apprendimento', 'Profile: learning style'],
      title: ['Welcher Lerntyp bist du?', 'Welle Lerntyp bisch du?', 'Quel est ton type d’apprentissage ?', 'Che tipo di apprendimento sei?', 'What is your learning style?'],
      desc: ['Fünf Fragen zeigen dir, wie du am liebsten lernst. Wähle jeweils, was am besten zu dir passt.', 'Föif Frage zeiged dir, wie du am liebschte lärnsch. Wähl jewiils, was am beschte zu dir passt.', 'Cinq questions te montrent comment tu aimes apprendre. Choisis à chaque fois ce qui te correspond le mieux.', 'Cinque domande ti mostrano come preferisci imparare. Scegli ogni volta ciò che ti si addice di più.', 'Five questions show you how you like to learn best. Pick whatever suits you most each time.'],
      thanks: ['Danke fürs Mitmachen!', 'Merci fürs Mitmache!', 'Merci d’avoir participé !', 'Grazie per aver partecipato!', 'Thanks for taking part!'],
      sc: { mode: 'profile', breakdown: false, reveal: false,
        title: ['Dein Lerntyp', 'Din Lerntyp', 'Ton type d’apprentissage', 'Il tuo tipo di apprendimento', 'Your learning style'],
        cats: [
          { id: 'visual', label: ['Visuell', 'Visuell', 'Visuel', 'Visivo', 'Visual'], text: ['Du lernst am besten mit Bildern, Skizzen und Farben. Mindmaps, Diagramme und Videos helfen dir.', 'Du lärnsch am beschte mit Bilder, Skizze und Farbe. Mindmaps, Diagramm und Videos hälfed dir.', 'Tu apprends mieux avec des images, des schémas et des couleurs. Les cartes mentales, diagrammes et vidéos t’aident.', 'Impari meglio con immagini, schizzi e colori. Mappe mentali, diagrammi e video ti aiutano.', 'You learn best with pictures, sketches and colours. Mind maps, diagrams and videos help you.'] },
          { id: 'auditory', label: ['Auditiv', 'Auditiv', 'Auditif', 'Uditivo', 'Auditory'], text: ['Du lernst am besten durch Hören und Sprechen. Erklären, Diskutieren und Podcasts helfen dir.', 'Du lärnsch am beschte dur Lose und Rede. Erkläre, Diskutiere und Podcasts hälfed dir.', 'Tu apprends mieux en écoutant et en parlant. Expliquer, discuter et les podcasts t’aident.', 'Impari meglio ascoltando e parlando. Spiegare, discutere e i podcast ti aiutano.', 'You learn best by listening and talking. Explaining, discussing and podcasts help you.'] },
          { id: 'hands', label: ['Praktisch', 'Praktisch', 'Pratique', 'Pratico', 'Hands-on'], text: ['Du lernst am besten durch Ausprobieren und Tun. Übungen, Experimente und Projekte helfen dir.', 'Du lärnsch am beschte dur Uusprobiere und Tue. Übige, Experiment und Projekt hälfed dir.', 'Tu apprends mieux en essayant et en faisant. Exercices, expériences et projets t’aident.', 'Impari meglio provando e facendo. Esercizi, esperimenti e progetti ti aiutano.', 'You learn best by trying things out. Exercises, experiments and projects help you.'] }
        ] },
      questions: [
        { type: 'single', required: true, w: 1, oc: ['visual', 'auditory', 'hands'],
          title: ['Wie merkst du dir am besten einen neuen Weg?', 'Wie merksch du dir am beschte en neue Wäg?', 'Comment retiens-tu le mieux un nouveau trajet ?', 'Come ricordi meglio un nuovo percorso?', 'How do you best remember a new route?'],
          options: [['Ich schaue mir die Karte an.', 'Ich lueg mir d Charte aa.', 'Je regarde la carte.', 'Guardo la mappa.', 'I look at the map.'], ['Jemand erklärt ihn mir.', 'Öpper erklärt en mir.', 'Quelqu’un me l’explique.', 'Qualcuno me lo spiega.', 'Someone explains it to me.'], ['Ich gehe ihn einmal selbst.', 'Ich gang en einisch säuber.', 'Je le parcours une fois moi-même.', 'Lo percorro una volta io stesso/a.', 'I walk it once myself.']] },
        { type: 'single', required: true, w: 1, oc: ['visual', 'auditory', 'hands'],
          title: ['Wie lernst du ein neues Programm kennen?', 'Wie lernsch du es neus Programm kenne?', 'Comment découvres-tu un nouveau programme ?', 'Come impari a conoscere un nuovo programma?', 'How do you get to know a new program?'],
          options: [['Mit Screenshots oder Videos.', 'Mit Screenshots oder Videos.', 'Avec des captures d’écran ou des vidéos.', 'Con screenshot o video.', 'With screenshots or videos.'], ['Mit einer Erklärung im Gespräch.', 'Mit ere Erklärig im Gspröch.', 'Avec une explication lors d’une discussion.', 'Con una spiegazione a voce.', 'With a verbal explanation.'], ['Ich probiere es einfach aus.', 'Ich probier s eifach uus.', 'Je l’essaie tout simplement.', 'Lo provo e basta.', 'I simply try it out.']] },
        { type: 'single', required: true, w: 1, oc: ['visual', 'auditory', 'hands'],
          title: ['Was hilft dir beim Lernen für eine Prüfung?', 'Was hilft dir bim Lärne für e Prüefig?', 'Qu’est-ce qui t’aide à préparer un examen ?', 'Che cosa ti aiuta a studiare per un esame?', 'What helps you when studying for an exam?'],
          options: [['Skizzen, Farben und Mindmaps.', 'Skizze, Farbe und Mindmaps.', 'Des schémas, des couleurs et des cartes mentales.', 'Schizzi, colori e mappe mentali.', 'Sketches, colours and mind maps.'], ['Laut wiederholen oder erklären.', 'Luut widerhole oder erkläre.', 'Répéter ou expliquer à voix haute.', 'Ripetere o spiegare ad alta voce.', 'Repeating or explaining out loud.'], ['Beispiele durchrechnen oder nachbauen.', 'Bispiil durerächne oder nachebaue.', 'Refaire des exemples ou les reconstruire.', 'Risolvere o rifare degli esempi.', 'Working through or rebuilding examples.']] },
        { type: 'single', required: true, w: 1, oc: ['visual', 'auditory', 'hands'],
          title: ['Woran erinnerst du dich bei Menschen zuerst?', 'Dra erinnersch du di bi Mönsche zerscht?', 'De quoi te souviens-tu d’abord chez les gens ?', 'Di che cosa ti ricordi per prima cosa delle persone?', 'What do you remember about people first?'],
          options: [['An ihr Gesicht.', 'A ihres Gsicht.', 'De leur visage.', 'Del loro volto.', 'Their face.'], ['An ihre Stimme.', 'A ihri Stimm.', 'De leur voix.', 'Della loro voce.', 'Their voice.'], ['An das, was wir zusammen gemacht haben.', 'A das, was mir zämme gmacht händ.', 'De ce que nous avons fait ensemble.', 'Di ciò che abbiamo fatto insieme.', 'What we did together.']] },
        { type: 'single', required: true, w: 1, oc: ['visual', 'auditory', 'hands'],
          title: ['Wie verbringst du Wartezeiten am liebsten?', 'Wie verbringsch du Wartziite am liebschte?', 'Comment passes-tu de préférence les temps d’attente ?', 'Come trascorri volentieri i tempi di attesa?', 'How do you prefer to spend waiting time?'],
          options: [['Beobachten oder Zeichnen.', 'Beobachte oder Zeichne.', 'Observer ou dessiner.', 'Osservare o disegnare.', 'Watching or drawing.'], ['Musik oder Podcast hören.', 'Musig oder Podcast lose.', 'Écouter de la musique ou un podcast.', 'Ascoltare musica o un podcast.', 'Listening to music or a podcast.'], ['Herumgehen oder etwas basteln.', 'Umegah oder öppis bastle.', 'Me promener ou bricoler quelque chose.', 'Camminare o armeggiare con qualcosa.', 'Walking around or tinkering with something.']] }
      ]
    }
  ];

  /** Terminsuche-Vorlagen im Speicherformat von termin.js: [{n, d:{kind:'termin', …}}] */
  function terminList(lang) {
    return TERMIN.map(function (x) {
      var d = { kind: 'termin', title: pick(x.title, lang), desc: pick(x.desc, lang), type: x.type, requiredDecision: !!x.required, allowMaybe: false, extra: [] }; /* seit 2.86.0: Standardvorlagen nur Ja/Nein */
      if (x.type === 'text') {
        d.textOptions = pickAll(x.options, lang); d.textAnswerMode = x.mode;
        d.textOptionNumbers = x.numbers ? x.numbers.slice() : x.options.map(function () { return false; });
      }
      if (x.type === 'list') {
        d.listFormat = x.format; d.listPrimary = x.primary ? pickAll(x.primary, lang) : []; d.listSecondary = [];
        d.includeNote = !!x.note; d.eventStart = ''; d.eventEnd = ''; d.eventLocation = x.eventLocation ? pick(x.eventLocation, lang) : '';
      }
      if (x.type === 'date') { d.location = pick(x.location, lang); d.duration = x.duration; }
      (x.extra || []).forEach(function (e) { d.extra.push({ label: pick(e[0], lang), required: !!e[1] }); });
      return { n: pick(x.n, lang), d: d };
    });
  }

  /** Umfragen-Vorlagen im Speicherformat von survey.js: [{n, d:{title, desc, thanks, questions}}] (IDs vergibt «Laden») */
  function surveyList(lang) {
    return SURVEY.map(function (x) {
      return {
        n: pick(x.n, lang),
        d: {
          title: pick(x.title, lang), desc: pick(x.desc, lang), thanks: pick(x.thanks, lang),
          questions: x.questions.map(function (q) {
            var o = { id: '', type: q.type, title: pick(q.title, lang), help: '', required: !!q.required };
            if (q.options) o.options = q.options.map(function (op) { return { id: '', label: pick(op, lang) }; });
            if (q.type === 'scale') { o.min = q.min; o.max = q.max; o.minLabel = pick(q.minLabel, lang); o.maxLabel = pick(q.maxLabel, lang); }
            if (q.type === 'rating') o.max = q.max;
            return o;
          })
        }
      };
    });
  }

  /** Umfragen-Vorlagen mit persönlicher Auswertung (seit 2.62.0): wie surveyList, zusätzlich d.sc und Punkte/Kategorien an Fragen und Optionen */
  function scList(lang) {
    return SURVEY_SC.map(function (x) {
      var qs = x.questions.map(function (q) {
        var o = { id: '', type: q.type, title: pick(q.title, lang), help: '', required: !!q.required, w: String(q.w === undefined ? 1 : q.w) };
        if (q.options) o.options = q.options.map(function (op, j) {
          var r = { id: '', label: pick(op, lang) };
          if (q.p) r.p = q.p[j];
          if (q.ok) r.ok = q.ok.indexOf(j) >= 0;
          if (q.oc) r.c = q.oc[j];
          return r;
        });
        if (q.type === 'scale') { o.min = q.min; o.max = q.max; o.minLabel = pick(q.minLabel, lang); o.maxLabel = pick(q.maxLabel, lang); }
        if (q.type === 'rating') o.max = q.max;
        if (q.pm !== undefined) o.pm = String(q.pm);
        if (q.rev) o.rev = true;
        return o;
      });
      var s = x.sc;
      return {
        n: pick(x.n, lang),
        d: {
          title: pick(x.title, lang), desc: pick(x.desc, lang), thanks: pick(x.thanks, lang), questions: qs,
          sc: {
            on: true, mode: s.mode, title: pick(s.title, lang), breakdown: !!s.breakdown, reveal: !!s.reveal,
            bands: (s.bands || []).map(function (b) { return { min: String(b.min), title: pick(b.title, lang), text: pick(b.text, lang) }; }),
            cats: (s.cats || []).map(function (c) { return { id: c.id, label: pick(c.label, lang), text: pick(c.text, lang) }; })
          }
        }
      };
    });
  }

  /** kind: 'termin' | 'survey' */
  window.TSU_TPL = {
    list: function (kind, lang) { return kind === 'survey' ? surveyList(lang) : terminList(lang); },
    listScoring: function (lang) { return scList(lang); } // seit 2.62.0
  };
})();
