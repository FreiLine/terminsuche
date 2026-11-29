/* terminsuche – 14-tägiges Widerrufsrecht (seit 2.136.0). Gemeinsam für «Mein Konto» (survey.js) und «Mein Abo» auf /preise (premium.js).
   Vertragliches Widerrufsrecht gemäss AGB: nur der Erstkauf, 14 Tage nach Zahlung, einmal je E-Mail-Adresse bzw. Zahlungsmittel, nur Privatkunden.
   Der Server entscheidet alles (Berechtigung, Frist, früherer Widerruf, Rückerstattung); dieses Skript zeigt nur an und sendet «withdraw_info» / «withdraw».
   Der Lizenzschlüssel und der Verwaltungscode gehen nur im POST-Body an den Server (Anbindung per ctx.post). Keine Cookies, keine externen Quellen,
   Texte nur per textContent (keine HTML-Einschleusung).
   BACKWARD COMPATIBILITY: fehlt die Server-Aktion (älterer Server) oder die Datenbank-Tabelle, bleibt der Bereich verborgen – nichts anderes ändert sich.
   BROWSER-KOMPATIBILITAET: <dialog>.showModal() mit Rückfall auf window.confirm (nur ohne Häkchen-Abfrage nicht möglich → dann wird der Bereich verborgen),
   echte Checkboxen und Schaltflächen, keine Overlays/Transforms (Chromium, Firefox, Safari inkl. iOS). Bedienung per Tastatur: Fokus startet auf «Abbrechen»,
   Esc und Klick auf den Hintergrund brechen ab, Fokus kehrt zum Auslöser zurück. */
(function () {
  'use strict';
  var TX = {
    de: {
      h: '14-tägiges Widerrufsrecht', btn: '14-tägiges Widerrufsrecht nutzen',
      intro: 'Du kannst deinen Kauf (CHF {a}) noch bis {d} widerrufen: Du erhältst den Betrag zurück, deine Lizenz endet sofort.',
      needCode: 'Du kannst deinen Kauf noch bis {d} widerrufen. Gib dafür oben den Verwaltungscode ein und prüfe das Abo erneut.',
      pending: 'Dein Widerruf vom {d} wird von uns geprüft. Das kann 2–3 Werktage dauern; bis zu unserem Entscheid läuft deine Lizenz weiter. Wir melden uns per E-Mail.',
      refunded: 'Du hast am {d} widerrufen. Der Betrag wird auf dein Zahlungsmittel zurückerstattet, die Lizenz ist beendet.',
      manual: 'Du hast am {d} widerrufen. Wir veranlassen die Rückerstattung von Hand (2–3 Werktage), die Lizenz ist beendet.',
      rejected: 'Dein Widerruf vom {d} wurde nicht angenommen. Deine Lizenz läuft weiter. Fragen: kontakt@terminsuche.ch',
      dh: 'Widerruf bestätigen', dlead: 'Du widerrufst deinen Kauf über CHF {a}. Das hat folgende Folgen:',
      l1: 'Deine Lizenz endet sofort, auch die Kulanzfrist. Premium-Funktionen (z. B. die längere Aufbewahrung) stehen danach nicht mehr zur Verfügung.',
      l2: 'Der Betrag von CHF {a} geht auf dein ursprüngliches Zahlungsmittel zurück: automatisch, wenn für deine E-Mail-Adresse und dein Zahlungsmittel noch kein Widerruf vorliegt. Die Gutschrift kann je nach Bank einige Tage dauern.',
      l3: 'Du kannst nur ein einziges Mal widerrufen – je E-Mail-Adresse bzw. Zahlungsmittel. Der Widerruf kann nicht rückgängig gemacht werden.',
      l4: 'Liegt schon ein Widerruf vor, prüfen wir von Hand (2–3 Werktage). Deine Lizenz läuft dann bis zu unserem Entscheid weiter.',
      l5: 'Bei Verdacht auf Missbrauch kann die Betreiberin den Widerruf verweigern.',
      c1: 'Ich bin Privatkunde und kaufe nicht für eine Firma, einen Verein oder eine Organisation.', c2: 'Ich habe die Folgen gelesen und widerrufe verbindlich.',
      go: 'Jetzt widerrufen', cancel: 'Abbrechen', busy: 'Wird gesendet …',
      e1: 'Bitte bestätige, dass du Privatkunde bist.', e2: 'Bitte bestätige, dass du die Folgen gelesen hast.',
      xExpired: 'Die Frist von 14 Tagen ist abgelaufen.', xDone: 'Für diesen Kauf wurde bereits widerrufen.', xPending: 'Dein Widerruf wird bereits geprüft.',
      xNo: 'Für diese Lizenz ist kein Widerruf möglich (Verein bzw. kostenlos ausgestellt).', xBlocked: 'Diese Lizenz ist gesperrt. Bitte schreibe an kontakt@terminsuche.ch.',
      xAdmin: 'Der Verwaltungscode fehlt oder ist falsch.', xRate: 'Zu viele Anfragen. Versuche es in einer Minute erneut.',
      xUnavail: 'Der Widerruf ist gerade nicht möglich. Versuche es später erneut oder schreibe an kontakt@terminsuche.ch.', xGeneric: 'Das hat nicht geklappt. Bitte versuche es erneut.',
      rRefunded: 'Dein Widerruf ist eingegangen. CHF {a} werden auf dein Zahlungsmittel zurückerstattet; die Lizenz ist beendet. Eine Bestätigung kommt per E-Mail.',
      rManual: 'Dein Widerruf ist eingegangen. Wir veranlassen die Rückerstattung von CHF {a} von Hand – das kann 2–3 Werktage dauern. Die Lizenz ist beendet. Eine Bestätigung kommt per E-Mail.',
      rReview: 'Dein Widerruf ist eingegangen. Weil für diese E-Mail-Adresse oder dieses Zahlungsmittel schon ein Widerruf vorliegt, prüfen wir ihn von Hand. Die Freigabe kann 2–3 Werktage dauern; deine Lizenz läuft bis zu unserem Entscheid weiter.'
    },
    ch: {
      h: '14-tägigs Widerruefsrächt', btn: '14-tägigs Widerruefsrächt nutze',
      intro: 'Du chasch dis Chaufe (CHF {a}) no bis {d} widerruefe: Du überchunsch de Betrag zrugg, dini Lizänz isch sofort fertig.',
      needCode: 'Du chasch dis Chaufe no bis {d} widerruefe. Gib dezue obe de Verwaltigscode ii und prüef s Abo nomal.',
      pending: 'Din Widerruef vom {d} wird vo eus prüeft. Das cha 2–3 Werktäg düre; bis zu üsem Entscheid louft dini Lizänz wiiter. Mir mäldid eus per E-Mail.',
      refunded: 'Du hesch am {d} widerruefe. De Betrag wird uf dis Zahligsmittel zrugggstattet, d Lizänz isch fertig.',
      manual: 'Du hesch am {d} widerruefe. Mir veranlasset d Rückerstattig vo Hand (2–3 Werktäg), d Lizänz isch fertig.',
      rejected: 'Din Widerruef vom {d} isch nöd agno worde. Dini Lizänz louft wiiter. Frage: kontakt@terminsuche.ch',
      dh: 'Widerruef bestätige', dlead: 'Du widerrüefsch dis Chaufe über CHF {a}. Das het die Folge:',
      l1: 'Dini Lizänz isch sofort fertig, au d Kulanzfrist. Premium-Funktione (z. B. d längeri Ufbewahrig) stönd nachher nüme zur Verfüegig.',
      l2: 'De Betrag vo CHF {a} goht uf dis ursprüngliche Zahligsmittel zrugg: automatisch, wänn für dini E-Mail-Adrässe und dis Zahligsmittel no kein Widerruef vorligt. D Gutschrift cha je nach Bank es paar Täg düre.',
      l3: 'Du chasch nume ein einzigs Mal widerruefe – je E-Mail-Adrässe bzw. Zahligsmittel. De Widerruef cha nöd rückgängig gmacht werde.',
      l4: 'Wänn scho en Widerruef vorligt, prüefed mir vo Hand (2–3 Werktäg). Dini Lizänz louft denn bis zu üsem Entscheid wiiter.',
      l5: 'Bi Verdacht uf Missbruuch cha d Betreiberin de Widerruef verweigere.',
      c1: 'Ich bin Privatchund und chauf nöd für e Firma, en Verein oder e Organisation.', c2: 'Ich han d Folge gläse und widerruef verbindlich.',
      go: 'Jetzt widerruefe', cancel: 'Abbräche', busy: 'Wird gsendet …',
      e1: 'Bitte bestätig, dass du Privatchund bisch.', e2: 'Bitte bestätig, dass du d Folge gläse hesch.',
      xExpired: 'D Frischt vo 14 Täg isch abgloffe.', xDone: 'Für dä Chauf isch scho widerruefe worde.', xPending: 'Din Widerruef wird scho prüeft.',
      xNo: 'Für die Lizänz isch kein Widerruef möglich (Verein bzw. gratis usgstellt).', xBlocked: 'Die Lizänz isch gsperrt. Bitte schrib a kontakt@terminsuche.ch.',
      xAdmin: 'De Verwaltigscode fählt oder isch falsch.', xRate: 'Zviel Aafrage. Probier s i einere Minute nomal.',
      xUnavail: 'De Widerruef isch grad nöd möglich. Probier s spöter nomal oder schrib a kontakt@terminsuche.ch.', xGeneric: 'Das het nöd klappt. Bitte probier s nomal.',
      rRefunded: 'Din Widerruef isch ihgange. CHF {a} werded uf dis Zahligsmittel zrugggstattet; d Lizänz isch fertig. E Bestätigung chunnt per E-Mail.',
      rManual: 'Din Widerruef isch ihgange. Mir veranlasset d Rückerstattig vo CHF {a} vo Hand – das cha 2–3 Werktäg düre. D Lizänz isch fertig. E Bestätigung chunnt per E-Mail.',
      rReview: 'Din Widerruef isch ihgange. Will für die E-Mail-Adrässe oder das Zahligsmittel scho en Widerruef vorligt, prüefed mir en vo Hand. D Freigab cha 2–3 Werktäg düre; dini Lizänz louft bis zu üsem Entscheid wiiter.'
    },
    fr: {
      h: 'Droit de rétractation de 14 jours', btn: 'Utiliser le droit de rétractation de 14 jours',
      intro: 'Tu peux te rétracter de ton achat (CHF {a}) jusqu’au {d} : tu récupères le montant et ta licence prend fin immédiatement.',
      needCode: 'Tu peux te rétracter de ton achat jusqu’au {d}. Saisis pour cela le code de gestion ci-dessus et vérifie à nouveau l’abonnement.',
      pending: 'Ta rétractation du {d} est en cours d’examen. Cela peut prendre 2 à 3 jours ouvrables ; jusqu’à notre décision, ta licence continue. Nous te répondrons par e-mail.',
      refunded: 'Tu t’es rétracté·e le {d}. Le montant est remboursé sur ton moyen de paiement, la licence est terminée.',
      manual: 'Tu t’es rétracté·e le {d}. Nous déclenchons le remboursement à la main (2 à 3 jours ouvrables), la licence est terminée.',
      rejected: 'Ta rétractation du {d} n’a pas été acceptée. Ta licence continue. Questions : kontakt@terminsuche.ch',
      dh: 'Confirmer la rétractation', dlead: 'Tu te rétractes de ton achat de CHF {a}. Voici les conséquences :',
      l1: 'Ta licence prend fin immédiatement, y compris le délai de grâce. Les fonctions Premium (p. ex. la conservation plus longue) ne sont ensuite plus disponibles.',
      l2: 'Le montant de CHF {a} est remboursé sur ton moyen de paiement d’origine : automatiquement si aucune rétractation n’existe encore pour ton adresse e-mail et ton moyen de paiement. Selon ta banque, le crédit peut prendre quelques jours.',
      l3: 'Tu ne peux te rétracter qu’une seule fois – par adresse e-mail ou moyen de paiement. La rétractation ne peut pas être annulée.',
      l4: 'Si une rétractation existe déjà, nous l’examinons à la main (2 à 3 jours ouvrables). Ta licence continue alors jusqu’à notre décision.',
      l5: 'En cas de soupçon d’abus, l’exploitante peut refuser la rétractation.',
      c1: 'Je suis un particulier et je n’achète pas pour une entreprise, une association ou une organisation.', c2: 'J’ai lu les conséquences et je me rétracte de manière définitive.',
      go: 'Me rétracter maintenant', cancel: 'Annuler', busy: 'Envoi en cours …',
      e1: 'Confirme que tu es un particulier.', e2: 'Confirme que tu as lu les conséquences.',
      xExpired: 'Le délai de 14 jours est écoulé.', xDone: 'Une rétractation a déjà été faite pour cet achat.', xPending: 'Ta rétractation est déjà en cours d’examen.',
      xNo: 'Aucune rétractation n’est possible pour cette licence (association ou délivrée gratuitement).', xBlocked: 'Cette licence est bloquée. Écris à kontakt@terminsuche.ch.',
      xAdmin: 'Le code de gestion manque ou est incorrect.', xRate: 'Trop de demandes. Réessaie dans une minute.',
      xUnavail: 'La rétractation est momentanément impossible. Réessaie plus tard ou écris à kontakt@terminsuche.ch.', xGeneric: 'Cela n’a pas fonctionné. Réessaie, s’il te plaît.',
      rRefunded: 'Ta rétractation nous est parvenue. CHF {a} sont remboursés sur ton moyen de paiement ; la licence est terminée. Une confirmation arrive par e-mail.',
      rManual: 'Ta rétractation nous est parvenue. Nous déclenchons à la main le remboursement de CHF {a} – cela peut prendre 2 à 3 jours ouvrables. La licence est terminée. Une confirmation arrive par e-mail.',
      rReview: 'Ta rétractation nous est parvenue. Comme une rétractation existe déjà pour cette adresse e-mail ou ce moyen de paiement, nous l’examinons à la main. La validation peut prendre 2 à 3 jours ouvrables ; ta licence continue jusqu’à notre décision.'
    },
    it: {
      h: 'Diritto di revoca di 14 giorni', btn: 'Esercitare il diritto di revoca di 14 giorni',
      intro: 'Puoi revocare il tuo acquisto (CHF {a}) fino al {d}: ricevi l’importo e la tua licenza termina subito.',
      needCode: 'Puoi revocare il tuo acquisto fino al {d}. Inserisci qui sopra il codice di gestione e controlla di nuovo l’abbonamento.',
      pending: 'La tua revoca del {d} è in esame. Può richiedere 2–3 giorni lavorativi; fino alla nostra decisione la tua licenza continua. Ti risponderemo via e-mail.',
      refunded: 'Hai revocato il {d}. L’importo viene rimborsato sul tuo mezzo di pagamento, la licenza è terminata.',
      manual: 'Hai revocato il {d}. Avviamo il rimborso a mano (2–3 giorni lavorativi), la licenza è terminata.',
      rejected: 'La tua revoca del {d} non è stata accettata. La tua licenza continua. Domande: kontakt@terminsuche.ch',
      dh: 'Conferma la revoca', dlead: 'Revochi il tuo acquisto di CHF {a}. Ecco le conseguenze:',
      l1: 'La tua licenza termina subito, anche il periodo di tolleranza. Le funzioni Premium (p. es. la conservazione più lunga) non sono poi più disponibili.',
      l2: 'L’importo di CHF {a} viene rimborsato sul tuo mezzo di pagamento originale: automaticamente se per il tuo indirizzo e-mail e il tuo mezzo di pagamento non esiste ancora una revoca. A seconda della banca, l’accredito può richiedere alcuni giorni.',
      l3: 'Puoi revocare una sola volta – per indirizzo e-mail o mezzo di pagamento. La revoca non può essere annullata.',
      l4: 'Se esiste già una revoca, la esaminiamo a mano (2–3 giorni lavorativi). La tua licenza continua fino alla nostra decisione.',
      l5: 'In caso di sospetto di abuso, la gestrice può rifiutare la revoca.',
      c1: 'Sono un consumatore privato e non acquisto per un’azienda, un’associazione o un’organizzazione.', c2: 'Ho letto le conseguenze e revoco in modo vincolante.',
      go: 'Revoca ora', cancel: 'Annulla', busy: 'Invio in corso …',
      e1: 'Conferma di essere un consumatore privato.', e2: 'Conferma di aver letto le conseguenze.',
      xExpired: 'Il termine di 14 giorni è scaduto.', xDone: 'Per questo acquisto è già stata fatta una revoca.', xPending: 'La tua revoca è già in esame.',
      xNo: 'Per questa licenza non è possibile la revoca (associazione o emessa gratuitamente).', xBlocked: 'Questa licenza è bloccata. Scrivi a kontakt@terminsuche.ch.',
      xAdmin: 'Il codice di gestione manca o è errato.', xRate: 'Troppe richieste. Riprova tra un minuto.',
      xUnavail: 'La revoca al momento non è possibile. Riprova più tardi o scrivi a kontakt@terminsuche.ch.', xGeneric: 'Non ha funzionato. Riprova, per favore.',
      rRefunded: 'La tua revoca ci è arrivata. CHF {a} vengono rimborsati sul tuo mezzo di pagamento; la licenza è terminata. Una conferma arriva via e-mail.',
      rManual: 'La tua revoca ci è arrivata. Avviamo a mano il rimborso di CHF {a} – può richiedere 2–3 giorni lavorativi. La licenza è terminata. Una conferma arriva via e-mail.',
      rReview: 'La tua revoca ci è arrivata. Poiché per questo indirizzo e-mail o mezzo di pagamento esiste già una revoca, la esaminiamo a mano. L’approvazione può richiedere 2–3 giorni lavorativi; la tua licenza continua fino alla nostra decisione.'
    },
    en: {
      h: '14-day right of withdrawal', btn: 'Use the 14-day right of withdrawal',
      intro: 'You can withdraw your purchase (CHF {a}) until {d}: you get the amount back and your licence ends immediately.',
      needCode: 'You can withdraw your purchase until {d}. Enter the management code above and check the subscription again.',
      pending: 'Your withdrawal of {d} is being reviewed. This can take 2–3 working days; your licence keeps running until we decide. We will email you.',
      refunded: 'You withdrew on {d}. The amount is being refunded to your payment method; the licence has ended.',
      manual: 'You withdrew on {d}. We are arranging the refund by hand (2–3 working days); the licence has ended.',
      rejected: 'Your withdrawal of {d} was not accepted. Your licence keeps running. Questions: kontakt@terminsuche.ch',
      dh: 'Confirm withdrawal', dlead: 'You are withdrawing your purchase of CHF {a}. This has the following consequences:',
      l1: 'Your licence ends immediately, including the grace period. Premium features (e.g. longer retention) are no longer available afterwards.',
      l2: 'The amount of CHF {a} goes back to your original payment method: automatically if no withdrawal exists yet for your e-mail address and payment method. Depending on your bank, the credit can take a few days.',
      l3: 'You can withdraw only once – per e-mail address or payment method. A withdrawal cannot be undone.',
      l4: 'If a withdrawal already exists, we review it by hand (2–3 working days). Your licence then keeps running until we decide.',
      l5: 'If abuse is suspected, the operator can refuse the withdrawal.',
      c1: 'I am a private customer and not buying for a company, club or organisation.', c2: 'I have read the consequences and withdraw bindingly.',
      go: 'Withdraw now', cancel: 'Cancel', busy: 'Sending …',
      e1: 'Please confirm that you are a private customer.', e2: 'Please confirm that you have read the consequences.',
      xExpired: 'The 14-day period has expired.', xDone: 'A withdrawal has already been made for this purchase.', xPending: 'Your withdrawal is already being reviewed.',
      xNo: 'No withdrawal is possible for this licence (club or issued free of charge).', xBlocked: 'This licence is blocked. Please write to kontakt@terminsuche.ch.',
      xAdmin: 'The management code is missing or wrong.', xRate: 'Too many requests. Try again in a minute.',
      xUnavail: 'Withdrawal is not possible right now. Try again later or write to kontakt@terminsuche.ch.', xGeneric: 'That did not work. Please try again.',
      rRefunded: 'Your withdrawal has been received. CHF {a} is being refunded to your payment method; the licence has ended. A confirmation follows by e-mail.',
      rManual: 'Your withdrawal has been received. We are arranging the refund of CHF {a} by hand – this can take 2–3 working days. The licence has ended. A confirmation follows by e-mail.',
      rReview: 'Your withdrawal has been received. Because a withdrawal already exists for this e-mail address or payment method, we are reviewing it by hand. Approval can take 2–3 working days; your licence keeps running until we decide.'
    }
  };
  function tr(lang, k, v) {
    var s = (TX[lang] && TX[lang][k]) || TX.de[k] || k;
    if (v) for (var a in v) if (Object.prototype.hasOwnProperty.call(v, a)) s = s.split('{' + a + '}').join(String(v[a]));
    return s;
  }
  function chf(c) { return (Number(c) / 100).toFixed(2); }
  function dmy(ts) { var x = new Date(Number(ts) * 1000); return ('0' + x.getDate()).slice(-2) + '.' + ('0' + (x.getMonth() + 1)).slice(-2) + '.' + x.getFullYear(); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
  function errKey(res) {
    var c = (res && res.data && res.data.error) || '';
    if (res && res.status === 429) return 'xRate';
    if (c === 'wd_expired') return 'xExpired';
    if (c === 'wd_done') return 'xDone';
    if (c === 'wd_pending') return 'xPending';
    if (c === 'wd_club' || c === 'wd_manual' || c === 'wd_no_purchase') return 'xNo';
    if (c === 'wd_blocked') return 'xBlocked';
    if (/^admin_/.test(c)) return 'xAdmin';
    if (c === 'wd_unavailable' || c === 'unknown_action') return 'xUnavail';
    if (c === 'consumer_required') return 'e1';
    if (c === 'accept_required') return 'e2';
    return 'xGeneric';
  }

  /** Dialog mit den Folgen und zwei Pflicht-Häkchen. ctx: {lang, post, onResult}. Rückgabe: Promise<void> (nach Schliessen). */
  function openDialog(ctx, info, opener) {
    var L = ctx.lang();
    var d = document.createElement('dialog');
    if (typeof d.showModal !== 'function') return; // sehr alte Browser: Bereich bleibt ohne Dialog unbenutzbar (siehe BROWSER-KOMPATIBILITAET)
    var uid = 'tsuWdr' + Date.now();
    d.className = 'tsu-cfm tsu-wdr'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', uid + 'H'); d.setAttribute('aria-describedby', uid + 'D');
    var h = el('h2', 'tsu-wdr-h', tr(L, 'dh')); h.id = uid + 'H';
    var lead = el('p', 'tsu-wdr-lead', tr(L, 'dlead', { a: chf(info.amount) })); lead.id = uid + 'D';
    var ul = el('ul', 'tsu-wdr-list');
    ['l1', 'l2', 'l3', 'l4', 'l5'].forEach(function (k) { ul.appendChild(el('li', '', tr(L, k, { a: chf(info.amount) }))); });
    function chk(id, key) { var lab = el('label', 'tsu-wdr-check'), cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = uid + id; cb.setAttribute('aria-required', 'true'); lab.appendChild(cb); lab.appendChild(el('span', '', tr(L, key))); return { lab: lab, cb: cb }; }
    var c1 = chk('C1', 'c1'), c2 = chk('C2', 'c2');
    var err = el('p', 'tsu-wdr-err', ''); err.id = uid + 'E'; err.setAttribute('role', 'alert'); err.hidden = true;
    var row = el('div', 'tsu-cfm-actions');
    var no = el('button', 'btn', tr(L, 'cancel')); no.type = 'button';
    var go = el('button', 'btn btn-danger-solid', tr(L, 'go')); go.type = 'button';
    row.appendChild(no); row.appendChild(go);
    [h, lead, ul, c1.lab, c2.lab, err, row].forEach(function (n) { d.appendChild(n); });
    document.body.appendChild(d);
    var done = false, busy = false;
    function flag(cb, on) { if (on) { cb.setAttribute('aria-invalid', 'true'); cb.setAttribute('aria-describedby', err.id); } else { cb.removeAttribute('aria-invalid'); cb.removeAttribute('aria-describedby'); } }
    function showErr(k) { err.textContent = tr(L, k); err.hidden = false; }
    function end() { if (done) return; done = true; try { d.close(); } catch (e) { /* ignorieren */ } if (d.parentNode) d.parentNode.removeChild(d); try { if (opener && opener.isConnected && opener.focus) opener.focus(); } catch (e) { /* ignorieren */ } }
    c1.cb.addEventListener('change', function () { flag(c1.cb, false); if (!err.hidden && c2.cb.getAttribute('aria-invalid') !== 'true') err.hidden = true; });
    c2.cb.addEventListener('change', function () { flag(c2.cb, false); if (!err.hidden && c1.cb.getAttribute('aria-invalid') !== 'true') err.hidden = true; });
    no.addEventListener('click', function () { if (!busy) end(); });
    d.addEventListener('cancel', function (e) { e.preventDefault(); if (!busy) end(); });
    d.addEventListener('click', function (e) { if (busy || e.target !== d) return; var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(); });
    go.addEventListener('click', function () {
      if (busy) return; err.hidden = true; flag(c1.cb, false); flag(c2.cb, false);
      if (!c1.cb.checked) { flag(c1.cb, true); showErr('e1'); c1.cb.focus(); return; }
      if (!c2.cb.checked) { flag(c2.cb, true); showErr('e2'); c2.cb.focus(); return; }
      busy = true; go.disabled = true; no.disabled = true; var lbl = go.textContent; go.textContent = tr(L, 'busy'); go.setAttribute('aria-busy', 'true');
      ctx.post('withdraw', { consumer: true, accept: true }).then(function (res) {
        busy = false;
        if (res.status === 200 && res.data && res.data.ok) { end(); ctx.onResult(res.data); return; }
        go.disabled = false; no.disabled = false; go.textContent = lbl; go.removeAttribute('aria-busy');
        var k = errKey(res); showErr(k);
        if (k === 'e1') { flag(c1.cb, true); c1.cb.focus(); } else if (k === 'e2') { flag(c2.cb, true); c2.cb.focus(); } else no.focus();
        if (k === 'xExpired' || k === 'xDone' || k === 'xPending' || k === 'xNo' || k === 'xBlocked') ctx.onStale();
      }, function () { busy = false; go.disabled = false; no.disabled = false; go.textContent = lbl; go.removeAttribute('aria-busy'); showErr('xGeneric'); no.focus(); });
    });
    d.showModal(); try { no.focus({ preventScroll: true }); } catch (e) { no.focus(); } d.scrollTop = 0; // Fokus auf «Abbrechen», der Dialog bleibt oben (mobil beginnt man bei den Folgen, nicht bei den Knöpfen)
  }

  /**
   * Bereich einhängen. opts: { box, lang(): 'de'|'ch'|'fr'|'it'|'en', post(action, body): Promise<{status,data}>, canAdmin(): boolean, btnClass, noteClass,
   * hintUntil(): optional Frist (Sekunden) – ohne Verwaltungscode nur ein Hinweis (Mein Abo) }. Rückgabe: { refresh(force), hide() }
   */
  function mount(opts) {
    var box = opts.box, cache = null, msgText = '', busy = false;
    var ctx = {
      lang: function () { var l = opts.lang && opts.lang(); return TX[l] ? l : 'de'; },
      post: function (a, b) { return opts.post(a, b); },
      onResult: function (r) { var L = ctx.lang(); msgText = tr(L, r.result === 'refunded' ? 'rRefunded' : (r.result === 'manual' ? 'rManual' : 'rReview'), { a: chf(r.amount) }); cache = null; render(null, true); if (opts.onDone) opts.onDone(r); },
      onStale: function () { cache = null; setTimeout(function () { refresh(true); }, 0); }
    };
    function hide() { box.textContent = ''; box.hidden = true; }
    function note(txt, extra) { var p = el('p', (opts.noteClass || 'hint') + ' wdr-note', txt); p.style.margin = '0 0 12px'; if (extra) { p.setAttribute('role', 'status'); p.tabIndex = -1; } return p; }
    function render(info, focusMsg) {
      var L = ctx.lang(); box.textContent = '';
      if (msgText) { // Ergebnis nach dem Widerruf (bleibt sichtbar, bis neu geladen wird)
        box.hidden = false; box.appendChild(el('p', 'wdr-h', tr(L, 'h'))); var m = note(msgText, true); box.appendChild(m); if (focusMsg) m.focus(); return;
      }
      if (!info || info.available === false) { hide(); return; }
      if (info.eligible) {
        box.hidden = false; box.appendChild(el('p', 'wdr-h', tr(L, 'h')));
        box.appendChild(note(tr(L, 'intro', { a: chf(info.amount), d: dmy(info.until) })));
        var b = el('button', opts.btnClass || 'btn btn-danger btn-sm', tr(L, 'btn')); b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog');
        b.addEventListener('click', function () { openDialog(ctx, info, b); });
        box.appendChild(b); return;
      }
      if (info.code === 'pending' || info.code === 'done') {
        var st = info.status, k = st === 'review' || st === 'processing' ? 'pending' : (st === 'refunded' ? 'refunded' : (st === 'manual' ? 'manual' : (st === 'rejected' ? 'rejected' : '')));
        if (!k) { hide(); return; }
        box.hidden = false; box.appendChild(el('p', 'wdr-h', tr(L, 'h'))); box.appendChild(note(tr(L, k, { d: dmy(info.at) }))); return;
      }
      hide(); // abgelaufen, Verein, kostenlos, gesperrt, kein Kauf: nichts anzeigen
    }
    function refresh(force) {
      if (busy) return Promise.resolve();
      if (!opts.canAdmin()) {
        var u = opts.hintUntil && opts.hintUntil();
        if (u) { box.textContent = ''; box.hidden = false; box.appendChild(el('p', 'wdr-h', tr(ctx.lang(), 'h'))); box.appendChild(note(tr(ctx.lang(), 'needCode', { d: dmy(u) }))); } else hide();
        return Promise.resolve();
      }
      if (msgText) { render(null); return Promise.resolve(); } // das Ergebnis nach dem Widerruf bleibt stehen (auch wenn das Konto danach neu lädt)
      if (cache && !force) { render(cache); return Promise.resolve(); }
      busy = true;
      return ctx.post('withdraw_info', {}).then(function (res) {
        busy = false;
        if (res.status === 200 && res.data && res.data.ok) { cache = res.data; render(cache); } else hide();
      }, function () { busy = false; hide(); });
    }
    return { refresh: refresh, hide: hide };
  }
  window.TSU_WITHDRAW = { mount: mount, _tr: tr };
})();
