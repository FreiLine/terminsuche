<?php
/**
 * Texte der Konto-Mails in Französisch, Italienisch und Englisch (seit 2.23.0).
 * Deutsch und Schweizerdeutsch stehen weiterhin in FormApi.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

final class MailTexts
{
    public const T = ['fr'=>['keyMail'=>['subject'=>'Ta clé pour terminsuche.ch – à conserver','body'=>'Bonjour

Ton compte sur terminsuche.ch est prêt. Confirme ton adresse e-mail en un clic :

{link}

CONSERVE CET E-MAIL.
Le lien ci-dessus est en même temps ta clé de secours personnelle. Si tu oublies ton mot de passe, rouvre-le simplement et définis un nouveau mot de passe.

Code de récupération (si le lien ne fonctionne pas) :
{code}

{storeNote}

Tu n\'as pas créé de compte ? Ignore alors ce message. Sans confirmation, l\'adresse est libérée après 7 jours.

terminsuche.ch – {tagline}','storeNote'=>'Nous ne stockons pas cette clé. Elle n\'a transité brièvement qu\'une fois par notre serveur pour t\'envoyer cet e-mail. Qui possède cet e-mail peut définir un nouveau mot de passe. Ne le transfère donc pas.','storeNoteComfort'=>'Tu as choisi le compte confort (« Super-sûr ») : la clé transite une fois par notre serveur et y est conservée chiffrée. Tu peux ainsi réinitialiser ton mot de passe sous « Mot de passe oublié » par un lien envoyé à cette adresse. L\'exploitante pourrait ainsi techniquement lire tes données. Qui possède cet e-mail peut définir un nouveau mot de passe. Ne le transfère donc pas.','tagline'=>'Tu décides. Tu gardes le contrôle.','taglineComfort'=>'Tu décides : compte confort avec protection suisse renforcée des données. Modifiable à tout moment.'],'resetMail'=>['subject'=>'Réinitialiser le mot de passe – terminsuche.ch','body'=>'Bonjour

Un lien de réinitialisation du mot de passe a été demandé pour ton compte sur terminsuche.ch. Ouvre-le et choisis un nouveau mot de passe :

{link}

Tu n\'as pas fait cette demande ? Ignore alors ce message – ton mot de passe reste inchangé. Ne transfère pas cet e-mail : qui le possède peut définir un nouveau mot de passe.

terminsuche.ch']],'it'=>['keyMail'=>['subject'=>'La tua chiave per terminsuche.ch – da conservare','body'=>'Ciao

Il tuo account su terminsuche.ch è pronto. Conferma il tuo indirizzo e-mail con un clic:

{link}

CONSERVA QUESTA E-MAIL.
Il link qui sopra è anche la tua chiave di ripristino personale. Se dimentichi la password, ti basta riaprirlo e impostarne una nuova.

Codice di ripristino (se il link non funziona):
{code}

{storeNote}

Non hai creato un account? Allora ignora questo messaggio. Senza conferma l\'indirizzo viene liberato dopo 7 giorni.

terminsuche.ch – {tagline}','storeNote'=>'Non memorizziamo questa chiave. È passata solo una volta, brevemente, dal nostro server per inviarti questa e-mail. Chi possiede questa e-mail può impostare una nuova password. Non inoltrarla quindi a nessuno.','storeNoteComfort'=>'Hai scelto l\'account comfort («Super-sicuro»): la chiave passa una volta dal nostro server e vi viene conservata cifrata. Così puoi reimpostare la password alla voce «Password dimenticata» tramite un link inviato a questo indirizzo. Tecnicamente il gestore potrebbe quindi leggere i tuoi dati. Chi possiede questa e-mail può impostare una nuova password. Non inoltrarla quindi a nessuno.','tagline'=>'Decidi tu. Hai il controllo.','taglineComfort'=>'Decidi tu: account comfort con maggiore protezione dei dati svizzera. Modificabile in qualsiasi momento.'],'resetMail'=>['subject'=>'Reimposta la password – terminsuche.ch','body'=>'Ciao

Per il tuo account su terminsuche.ch è stato richiesto un link per reimpostare la password. Aprilo e scegli una nuova password:

{link}

Non l\'hai richiesto tu? Allora ignora questo messaggio – la tua password resta invariata. Non inoltrare questa e-mail: chi la possiede può impostare una nuova password.

terminsuche.ch']],'en'=>['keyMail'=>['subject'=>'Your key for terminsuche.ch – please keep it safe','body'=>'Hello

Your account on terminsuche.ch is ready. Please confirm your email address with one click:

{link}

KEEP THIS EMAIL.
The link above is also your personal recovery key. If you forget your password, simply open it again and set a new password.

Recovery code (if the link does not work):
{code}

{storeNote}

Didn\'t create an account? Then please ignore this message. Without confirmation, the address is released again after 7 days.

terminsuche.ch – {tagline}','storeNote'=>'We do not store this key. It passed through our server only once, briefly, to send you this email. Anyone who has this email can set a new password, so please do not forward it.','storeNoteComfort'=>'You chose the comfort account (“Super-secure”): the key passes through our server once and is stored there in encrypted form. This lets you reset your password via a link sent to this address under “Forgot password”. As a result, the operator could technically read your data. Anyone who has this email can set a new password, so please do not forward it.','tagline'=>'You decide. You are in control.','taglineComfort'=>'You decide: comfort account with enhanced Swiss data protection. Switchable at any time.'],'resetMail'=>['subject'=>'Reset password – terminsuche.ch','body'=>'Hello

A link to reset the password for your account on terminsuche.ch has been requested. Open it and choose a new password:

{link}

Didn\'t request this? Then please ignore this message – your password remains unchanged. Do not forward this email: anyone who has it can set a new password.

terminsuche.ch']]];

    /** Seit 2.61.0: Einladung zu einer Organisation (FR/IT/EN). */
    public const ORG = [
        'fr' => ['Invitation à une organisation – terminsuche.ch', 'Bonjour

Tu as été invité(e) à rejoindre une organisation sur terminsuche.ch.

Pour la rejoindre : connecte-toi avec ton compte (ou crées-en un gratuitement), puis ouvre ce lien :

{link}

Des questions ? Voici le guide pour la première connexion :

{help}

Le lien est valable 14 jours et n\'est destiné qu\'à toi. Ne le transfère pas : quiconque le possède peut rejoindre l\'organisation.

Après l\'adhésion, les responsables de l\'organisation voient que ton compte en fait partie. Tes autres sondages et données restent privés ; les membres de l\'équipe ne voient que ce que tu déposes volontairement dans l\'espace d\'équipe.

Nous ne conservons pas ton adresse e-mail ; elle n\'a servi qu\'à envoyer ce message. Tu n\'attends pas d\'invitation ? Ignore alors ce message.

terminsuche.ch'],
        'it' => ['Invito a un\'organizzazione – terminsuche.ch', 'Ciao

Sei stato/a invitato/a a un\'organizzazione su terminsuche.ch.

Per unirti: accedi con il tuo account (oppure creane uno gratuitamente) e poi apri questo link:

{link}

Domande? Qui trovi la guida per il primo accesso:

{help}

Il link è valido 14 giorni ed è destinato solo a te. Non inoltrarlo: chi lo possiede può unirsi all\'organizzazione.

Dopo l\'adesione i responsabili dell\'organizzazione vedono che il tuo account ne fa parte. I tuoi altri sondaggi e dati restano privati; i membri del team vedono solo ciò che depositate volutamente nell\'area del team.

Non conserviamo il tuo indirizzo e-mail; è stato usato solo per inviare questo messaggio. Non aspetti un invito? Allora ignora questo messaggio.

terminsuche.ch'],
        'en' => ['Invitation to an organisation – terminsuche.ch', 'Hello

You have been invited to join an organisation on terminsuche.ch.

To join: sign in with your account (or create one for free), then open this link:

{link}

Questions? Here is the guide for your first login:

{help}

The link is valid for 14 days and is meant for you only. Please do not forward it: anyone who has it can join the organisation.

Once you have joined, the organisation\'s administrators can see that your account is a member. Your other surveys and data stay private; team members only see what you deliberately place in the team space.

We do not store your email address; it was only used to send this message. Not expecting an invitation? Then please ignore this message.

terminsuche.ch'],
    ];

    /** Seit 2.64.0: Bestätigung einer neuen E-Mail-Adresse (FR/IT/EN); {link} und {code} werden ersetzt. */
    public const EMAIL_CHANGE = [
        'fr' => ['Confirme ta nouvelle adresse e-mail – terminsuche.ch', 'Bonjour

Quelqu\'un a demandé de changer l\'adresse e-mail de ton compte terminsuche.ch pour celle-ci. Pour confirmer le changement, ouvre ce lien :

{link}

Tant que tu ne l\'as pas ouvert, rien ne change : tu te connectes encore avec l\'ancienne adresse. Après confirmation, tu te connectes avec cette nouvelle adresse ; le mot de passe, tes sondages et ton organisation restent inchangés. Le lien est valable 24 heures.

CONSERVE CET E-MAIL. Le lien ci-dessus est aussi ta clé de secours personnelle pour cette adresse. Code de récupération (si le lien ne fonctionne pas) :
{code}

Tu n\'as pas demandé ce changement ? Alors ignore ce message : rien n\'est modifié. Ne transmets pas cet e-mail : quiconque l\'a peut s\'en servir pour réinitialiser le mot de passe.

terminsuche.ch'],
        'it' => ['Conferma il tuo nuovo indirizzo e-mail – terminsuche.ch', 'Ciao

Qualcuno ha richiesto di cambiare l\'indirizzo e-mail del tuo account terminsuche.ch con questo. Per confermare il cambio, apri questo link:

{link}

Finché non lo apri non cambia nulla: accedi ancora con il vecchio indirizzo. Dopo la conferma accedi con questo nuovo indirizzo; password, sondaggi e organizzazione restano invariati. Il link è valido 24 ore.

CONSERVA QUESTA E-MAIL. Il link qui sopra è anche la tua chiave di riserva personale per questo indirizzo. Codice di ripristino (se il link non funziona):
{code}

Non hai richiesto questa modifica? Allora ignora il messaggio: non cambia nulla. Non inoltrare questa e-mail: chi la possiede può reimpostare la password.

terminsuche.ch'],
        'en' => ['Confirm your new email address – terminsuche.ch', 'Hello

Someone asked to change the email address of your terminsuche.ch account to this one. To confirm the change, open this link:

{link}

Until you open it, nothing changes: you still sign in with the old address. Once confirmed, you sign in with this new address; your password, surveys and organisation stay unchanged. The link is valid for 24 hours.

KEEP THIS EMAIL. The link above is also your personal recovery key for this address. Recovery code (if the link does not work):
{code}

Did not request this change? Then please ignore this message: nothing is changed. Do not forward this email: anyone who has it can reset the password.

terminsuche.ch'],
    ];

    /** E-Mail-Änderung: [Betreff, Text] ohne ersetzte {link}/{code} */
    public static function emailChange(string $lang): ?array
    {
        return self::EMAIL_CHANGE[$lang] ?? null;
    }

    /** Einladungs-Mail: [Betreff, Text] ohne ersetzten {link} */
    public static function orgInvite(string $lang): ?array
    {
        return self::ORG[$lang] ?? null;
    }

    /** Schlüssel-Mail: [Betreff, Text] ohne ersetzte {link}/{code} */
    public static function key(string $lang, bool $comfort): ?array
    {
        $m = self::T[$lang]['keyMail'] ?? null;
        if (!$m) return null;
        $note = $comfort ? $m['storeNoteComfort'] : $m['storeNote'];
        $tag  = $comfort ? $m['taglineComfort'] : $m['tagline'];
        return [$m['subject'], str_replace(['{storeNote}', '{tagline}'], [$note, $tag], $m['body'])];
    }

    /** Seit 2.140.0: Mail «Konto löschen bestätigen» in fr/it/en. [Betreff, Text] mit Platzhalter {link}. DE/CH stehen in FormApi::deleteMailText(). */
    public const DELETE = [
        'fr' => ['Confirmer la suppression du compte · terminsuche.ch',
            "Bonjour\n\nLa suppression du compte lié à cette adresse e-mail a été demandée sur terminsuche.ch. Si c’est bien toi, ouvre ce lien et confirme la suppression :\n\n{link}\n\nAvec la confirmation, ton compte et toutes tes clés d’accès (passkeys) sont supprimés définitivement. Ensuite, tu peux créer un nouveau compte avec la même adresse. Tes sondages et tes recherches de dates restent disponibles jusqu’à leur expiration. Tu ne pourras plus les gérer, car les liens admin enregistrés disparaissent avec le compte.\n\nLe lien est valable une heure et ne fonctionne qu’une seule fois.\n\nTu n’as pas demandé cela ? Ignore ce message. Ton compte reste inchangé. Ne transfère pas cet e-mail. Quiconque l’a peut supprimer ton compte.\n\nterminsuche.ch"],
        'it' => ['Conferma l’eliminazione dell’account · terminsuche.ch',
            "Ciao\n\nSu terminsuche.ch è stata richiesta l’eliminazione dell’account collegato a questo indirizzo e-mail. Se sei stato tu, apri questo link e conferma l’eliminazione:\n\n{link}\n\nCon la conferma, il tuo account e tutte le tue passkey vengono eliminati definitivamente. Dopo puoi creare un nuovo account con lo stesso indirizzo. I tuoi sondaggi e le tue ricerche di date restano disponibili fino alla scadenza. Non potrai più gestirli, perché i link amministratore salvati scompaiono con l’account.\n\nIl link è valido per un’ora e funziona una sola volta.\n\nNon l’hai richiesto tu? Ignora questo messaggio. Il tuo account resta invariato. Non inoltrare questa e-mail. Chiunque la riceva può eliminare il tuo account.\n\nterminsuche.ch"],
        'en' => ['Confirm account deletion · terminsuche.ch',
            "Hello\n\nDeletion of the account linked to this email address was requested on terminsuche.ch. If that was you, open this link and confirm the deletion:\n\n{link}\n\nOnce you confirm, your account and all your passkeys are deleted permanently. After that, you can create a new account with the same address. Your surveys and date polls stay available until they expire. You will no longer be able to manage them, because the saved admin links disappear with the account.\n\nThe link is valid for one hour and works only once.\n\nDid not request this? Ignore this message. Your account stays unchanged. Do not forward this email. Anyone who has it can delete your account.\n\nterminsuche.ch"],
    ];

    /** Mail «Konto löschen bestätigen»: [Betreff, Text] ohne ersetzten {link} */
    public static function delete(string $lang): ?array
    {
        return self::DELETE[$lang] ?? null;
    }

    /** Mail «Passwort zurücksetzen»: [Betreff, Text] ohne ersetzte {link} */
    public static function reset(string $lang): ?array
    {
        $m = self::T[$lang]['resetMail'] ?? null;
        return $m ? [$m['subject'], $m['body']] : null;
    }
}
