<?php
/**
 * Info-Mails an den Org-Admin bei Beitrittsanfragen per Code (seit 2.149.0; Sofort-Mail seit 2.105.0, Texte hierher verschoben).
 * Die Mails nennen keine Personendaten: Name und Login der anfragenden Person liegen verschlüsselt vor und sind nur im Konto
 * des Admins lesbar (Entscheid des Inhabers 03.12.2026). Die Zusammenfassung nennt nur Anzahlen.
 *
 * @copyright  (C) 2026 FreiLine GmbH
 * @license    GNU Affero General Public License version 3 or later; see LICENSE.txt
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace FreiLine\Component\Terminsuche\Administrator\Core;

final class JoinMail
{
    /** Link zum Konto in der Sprache der Mail */
    public static function link(string $base, string $lang): string
    {
        return rtrim($base, '/') . (\in_array($lang, ['fr', 'it', 'en'], true) ? '/' . $lang : '') . '/konto';
    }

    /** Sofort-Mail (höchstens alle 10 Minuten je Organisation). @return array{0:string,1:string} Betreff, Text */
    public static function now(string $lang, string $link): array
    {
        $T = [
            'de' => ['Neue Beitrittsanfrage – terminsuche.ch', "Hallo\n\nEine Person hat den Beitritt zu deiner Organisation auf terminsuche.ch angefordert. Sie wartet auf deine Freigabe.\n\nPrüfe die Anfrage und gib sie frei oder lehne sie ab: Melde dich an und öffne Organisation › Mitglieder.\n\n{link}\n\nUm Spam zu vermeiden und Ressourcen zu sparen, senden wir höchstens alle 10 Minuten eine solche Mail. Weitere Anfragen aus dieser Zeit siehst du ebenfalls in deinem Konto.\n\nAus Datenschutzgründen nennt diese Mail keine Namen. Die Angaben sind verschlüsselt und nur in deinem Konto sichtbar.\n\nDu erhältst diese Nachricht, weil die Info-Mail für Beitrittsanfragen eingeschaltet ist. Ändern oder ausschalten kannst du sie unter Organisation › Einstellungen › Beitritt per Code.\n\nterminsuche.ch"],
            'ch' => ['Neui Biitrittsaafroog – terminsuche.ch', "Hoi\n\nÖpper het de Biitritt zu dinere Organisation uf terminsuche.ch aagfroget. Die Person wartet uf dini Freigoob.\n\nLueg d Aafroog aa und gib si frei oder lehn si ab: Mäld di aa und mach Organisation › Mitgliider uf.\n\n{link}\n\nDamit's kei Spam git und mir Ressource spared, schicked mir höchstens alli 10 Minute so e Mail. Wiiteri Aafrooge us dere Ziit gsehsch au i dim Konto.\n\nUs Dateschutzgründ staht i dere Mail kein Name. D Aagabe sind verschlüsslet und nur i dim Konto sichtbar.\n\nDu überchunsch die Nachricht, will d Info-Mail für Biitrittsaafrooge iigschalte isch. Ändere oder uusschalte chasch si under Organisation › Iistellige › Biitritt per Code.\n\nterminsuche.ch"],
            'fr' => ['Nouvelle demande d’adhésion – terminsuche.ch', "Bonjour\n\nUne personne a demandé à rejoindre ton organisation sur terminsuche.ch. Elle attend ton approbation.\n\nVérifie la demande puis accepte-la ou refuse-la : connecte-toi et ouvre Organisation › Membres.\n\n{link}\n\nPour éviter le spam et économiser des ressources, nous envoyons au plus un tel e-mail toutes les 10 minutes. Les autres demandes de cette période sont également visibles dans ton compte.\n\nPour protéger les données, cet e-mail ne contient aucun nom. Les informations sont chiffrées et visibles uniquement dans ton compte.\n\nTu reçois ce message parce que l’e-mail d’information pour les demandes d’adhésion est activé. Tu peux le modifier ou le désactiver sous Organisation › Paramètres › Adhésion par code.\n\nterminsuche.ch"],
            'it' => ['Nuova richiesta di adesione – terminsuche.ch', "Ciao\n\nUna persona ha chiesto di unirsi alla tua organizzazione su terminsuche.ch. Attende la tua approvazione.\n\nControlla la richiesta e approvala o rifiutala: accedi e apri Organizzazione › Membri.\n\n{link}\n\nPer evitare lo spam e risparmiare risorse, inviamo al massimo un’e-mail di questo tipo ogni 10 minuti. Le altre richieste di questo periodo sono visibili anche nel tuo account.\n\nPer proteggere i dati, questa e-mail non contiene nomi. Le informazioni sono cifrate e visibili solo nel tuo account.\n\nRicevi questo messaggio perché l’e-mail informativa per le richieste di adesione è attiva. Puoi modificarla o disattivarla in Organizzazione › Impostazioni › Adesione con codice.\n\nterminsuche.ch"],
            'en' => ['New join request – terminsuche.ch', "Hello\n\nSomeone has asked to join your organisation on terminsuche.ch. They are waiting for your approval.\n\nReview the request and approve or decline it: sign in and open Organisation › Members.\n\n{link}\n\nTo avoid spam and save resources, we send at most one such email every 10 minutes. Further requests from this period are also shown in your account.\n\nTo protect privacy, this email contains no names. The details are encrypted and only visible in your account.\n\nYou are receiving this message because the info email for join requests is turned on. You can change or turn it off under Organisation › Settings › Join by code.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace('{link}', $link, $text)];
    }

    /** Tägliche Zusammenfassung: nur Anzahlen. @return array{0:string,1:string} Betreff, Text */
    public static function digest(string $lang, string $link, int $new, int $open): array
    {
        $T = [
            'de' => ['Beitrittsanfragen: tägliche Zusammenfassung – terminsuche.ch', "Hallo\n\nPersonen haben den Beitritt zu deiner Organisation auf terminsuche.ch angefordert und warten auf deine Freigabe.\n\nNeue Anfragen seit der letzten Zusammenfassung: {new}\nOffene Anfragen insgesamt: {open}\n\nPrüfe die Anfragen und gib sie frei oder lehne sie ab: Melde dich an und öffne Organisation › Mitglieder.\n\n{link}\n\nAus Datenschutzgründen nennt diese Mail keine Namen. Die Angaben sind verschlüsselt und nur in deinem Konto sichtbar.\n\nDu erhältst diese Zusammenfassung einmal täglich, weil du sie für Beitrittsanfragen eingeschaltet hast. Ändern oder ausschalten kannst du sie unter Organisation › Einstellungen › Beitritt per Code.\n\nterminsuche.ch"],
            'ch' => ['Biitrittsaafrooge: täglichi Zämefassig – terminsuche.ch', "Hoi\n\nPersone händ de Biitritt zu dinere Organisation uf terminsuche.ch aagfroget und warted uf dini Freigoob.\n\nNeui Aafrooge sit de letschte Zämefassig: {new}\nOffeni Aafrooge insgesamt: {open}\n\nLueg d Aafrooge aa und gib si frei oder lehn si ab: Mäld di aa und mach Organisation › Mitgliider uf.\n\n{link}\n\nUs Dateschutzgründ staht i dere Mail kein Name. D Aagabe sind verschlüsslet und nur i dim Konto sichtbar.\n\nDu überchunsch die Zämefassig eimal am Tag, will du si für Biitrittsaafrooge iigschalte häsch. Ändere oder uusschalte chasch si under Organisation › Iistellige › Biitritt per Code.\n\nterminsuche.ch"],
            'fr' => ['Demandes d’adhésion : résumé quotidien – terminsuche.ch', "Bonjour\n\nDes personnes ont demandé à rejoindre ton organisation sur terminsuche.ch et attendent ton approbation.\n\nNouvelles demandes depuis le dernier résumé : {new}\nDemandes en attente au total : {open}\n\nVérifie les demandes puis accepte-les ou refuse-les : connecte-toi et ouvre Organisation › Membres.\n\n{link}\n\nPour protéger les données, cet e-mail ne contient aucun nom. Les informations sont chiffrées et visibles uniquement dans ton compte.\n\nTu reçois ce résumé une fois par jour parce que tu l’as activé pour les demandes d’adhésion. Tu peux le modifier ou le désactiver sous Organisation › Paramètres › Adhésion par code.\n\nterminsuche.ch"],
            'it' => ['Richieste di adesione: riepilogo giornaliero – terminsuche.ch', "Ciao\n\nAlcune persone hanno chiesto di unirsi alla tua organizzazione su terminsuche.ch e attendono la tua approvazione.\n\nNuove richieste dall’ultimo riepilogo: {new}\nRichieste aperte in totale: {open}\n\nControlla le richieste e approvale o rifiutale: accedi e apri Organizzazione › Membri.\n\n{link}\n\nPer proteggere i dati, questa e-mail non contiene nomi. Le informazioni sono cifrate e visibili solo nel tuo account.\n\nRicevi questo riepilogo una volta al giorno perché l’hai attivato per le richieste di adesione. Puoi modificarlo o disattivarlo in Organizzazione › Impostazioni › Adesione con codice.\n\nterminsuche.ch"],
            'en' => ['Join requests: daily summary – terminsuche.ch', "Hello\n\nPeople have asked to join your organisation on terminsuche.ch and are waiting for your approval.\n\nNew requests since the last summary: {new}\nOpen requests in total: {open}\n\nReview the requests and approve or decline them: sign in and open Organisation › Members.\n\n{link}\n\nTo protect privacy, this email contains no names. The details are encrypted and only visible in your account.\n\nYou receive this summary once a day because you turned it on for join requests. You can change or turn it off under Organisation › Settings › Join by code.\n\nterminsuche.ch"],
        ];
        [$subj, $text] = $T[$lang] ?? $T['de'];
        return [$subj, str_replace(['{link}', '{new}', '{open}'], [$link, (string) $new, (string) $open], $text)];
    }

    /**
     * Cron (stündlich): fällige Zusammenfassungen versenden. Gespeicherte Adresse hat die Form «sprache|adresse».
     * @return int Anzahl versendeter Mails
     */
    public static function runDigest(OrgStore $st, ?Mailer $mailer, string $base, int $now): int
    {
        if ($mailer === null) return 0;
        return $st->joinDigest($now, static function (string $to, int $new, int $open) use ($mailer, $base): bool {
            if (!str_contains($to, '|')) return false;
            [$lang, $addr] = explode('|', $to, 2);
            if (!filter_var($addr, FILTER_VALIDATE_EMAIL)) return false;
            [$subj, $text] = self::digest($lang, self::link($base, $lang), $new, $open);
            return MailHtml::send($mailer, $addr, $subj, $text, $lang, 'org_join');
        });
    }
}
