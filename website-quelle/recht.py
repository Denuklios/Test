"""Rechtstexte der Software-Website (Impressum, Kaufbedingungen, Datenschutz, Widerruf) in DE/EN/DA.
Anbieterdaten wie im Shop wunsch-fabrik.dk (Einzelunternehmen, CVR 46733428).
Aufbau: Liste von (Überschrift, [Absätze]). Stand bei Änderungen anpassen."""

STAND = {'de': 'Stand: Dezember 2026', 'en': 'Last updated: December 2026', 'da': 'Senest opdateret: december 2026'}

ANSCHRIFT = 'Wunsch-Fabrik.dk<br>Jeannine Fuhlbrügge<br>Teglgård 1, Vilsbæk<br>6330 Vilsbæk<br>{land}'
MAIL = '<a href="mailto:hej@wunsch-fabrik.dk">hej@wunsch-fabrik.dk</a>'

SEITEN = {
    # ------------------------------------------------------------------ Impressum
    'impressum': {
        'de': ('Impressum', [
            ('Anbieter', [ANSCHRIFT.format(land='Dänemark'), 'Inhaberin: Jeannine Fuhlbrügge (Einzelunternehmen)']),
            ('Kontakt', [f'E-Mail: {MAIL}']),
            ('Unternehmensregister', ['CVR-Nr.: 46733428 (Det Centrale Virksomhedsregister, Dänemark)']),
            ('Verantwortlich für den Inhalt', ['Jeannine Fuhlbrügge, Anschrift wie oben']),
            ('Verbraucherbeschwerden', ['Wenn wir uns einmal nicht einig werden, kannst du dich an die dänische Beschwerdestelle wenden: Nævnenes Hus, Center for Klageløsning, Toldboden 2, 8800 Viborg, naevneneshus.dk. Wohnst du in einem anderen EU-Land, hilft dir das Europäische Verbraucherzentrum (in Dänemark: forbrugereuropa.dk, in Deutschland: evz.de).']),
            ('Haftung für Links', ['Für den Inhalt verlinkter fremder Seiten sind ausschließlich deren Betreiber verantwortlich. Bei Bekanntwerden von Rechtsverletzungen entfernen wir solche Links umgehend.']),
            ('Urheberrecht', ['Die Programme StickStudio, FräsStudio und LaserStudio sowie Texte, Bilder und Videos auf dieser Seite gehören Wunsch-Fabrik.dk und dürfen nicht ohne Erlaubnis verwendet werden. Verwendete fremde Bibliotheken und Schriften stehen unter ihren eigenen Lizenzen (siehe Lizenzhinweise in den Programmen).']),
        ]),
        'en': ('Legal notice', [
            ('Provider', [ANSCHRIFT.format(land='Denmark'), 'Owner: Jeannine Fuhlbrügge (sole trader)']),
            ('Contact', [f'Email: {MAIL}']),
            ('Company register', ['CVR no.: 46733428 (Danish Central Business Register)']),
            ('Responsible for content', ['Jeannine Fuhlbrügge, address as above']),
            ('Consumer complaints', ['If we cannot agree, you can contact the Danish complaints body: Nævnenes Hus, Center for Klageløsning, Toldboden 2, 8800 Viborg, naevneneshus.dk. If you live in another EU country, the European Consumer Centre can help (in Denmark: forbrugereuropa.dk).']),
            ('Links', ['The operators of linked external websites are solely responsible for their content. We remove such links as soon as we become aware of any infringement.']),
            ('Copyright', ['The programs StickStudio, FräsStudio and LaserStudio as well as the texts, images and videos on this website belong to Wunsch-Fabrik.dk and may not be used without permission. Third-party libraries and fonts are subject to their own licences (see the licence notices in the programs).']),
        ]),
        'da': ('Kontaktoplysninger', [
            ('Virksomhed', [ANSCHRIFT.format(land='Danmark'), 'Indehaver: Jeannine Fuhlbrügge (enkeltmandsvirksomhed)']),
            ('Kontakt', [f'E-mail: {MAIL}']),
            ('CVR', ['CVR-nr.: 46733428']),
            ('Ansvarlig for indholdet', ['Jeannine Fuhlbrügge, adresse som ovenfor']),
            ('Klagemuligheder', ['Hvis vi ikke kan blive enige, kan du klage til Nævnenes Hus, Center for Klageløsning, Toldboden 2, 8800 Viborg, naevneneshus.dk. Bor du i et andet EU-land, kan du få hjælp hos Forbruger Europa (forbrugereuropa.dk).']),
            ('Links', ['Vi er ikke ansvarlige for indholdet på eksterne hjemmesider, som vi linker til. Hvis vi bliver opmærksomme på ulovligt indhold, fjerner vi linket med det samme.']),
            ('Ophavsret', ['Programmerne StickStudio, FräsStudio og LaserStudio samt tekster, billeder og videoer på siden tilhører Wunsch-Fabrik.dk og må ikke bruges uden tilladelse. Tredjeparts biblioteker og skrifttyper er underlagt deres egne licenser (se licensoplysningerne i programmerne).']),
        ]),
    },
    # ------------------------------------------------------------------ Kaufbedingungen
    'kaufbedingungen': {
        'de': ('Kauf- und Lizenzbedingungen', [
            ('1. Geltungsbereich', ['Diese Bedingungen gelten für den Kauf der Programme StickStudio, FräsStudio und LaserStudio (zusammen „Software“) bei Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Dänemark, CVR 46733428.']),
            ('2. Testversion', ['Jedes Programm kann vor dem Kauf 14 Tage kostenlos und ohne Einschränkung getestet werden. Für den Test sind keine Anmeldung und keine Zahlungsdaten nötig. Nach Ablauf des Tests ist für die weitere Nutzung eine Lizenz erforderlich.']),
            ('3. Vertragsschluss', ['Die Darstellung auf dieser Website ist noch kein verbindliches Angebot. Mit dem Klick auf den Bestellknopf im Bestellvorgang gibst du ein verbindliches Angebot ab. Der Vertrag kommt zustande, wenn wir die Bestellung per E-Mail bestätigen und dir den Lizenzschlüssel senden. Vertragssprachen sind Deutsch, Englisch und Dänisch.']),
            ('4. Preise und Zahlung', ['Alle Preise sind Endpreise einschließlich der gesetzlichen Mehrwertsteuer. Es fallen keine Versandkosten an. Bezahlt wird über den im Bestellvorgang angezeigten Zahlungsanbieter (z. B. Karte, PayPal, Apple Pay).']),
            ('5. Lizenz', ['Mit dem Kauf erhältst du ein zeitlich unbefristetes, nicht ausschließliches und nicht übertragbares Recht, die gekaufte Version des Programms auf bis zu zwei eigenen Geräten zu nutzen – privat oder gewerblich.', 'Im Kaufpreis sind Updates für ein Jahr ab Kauf enthalten. Danach läuft deine Version unverändert weiter. Eine Verlängerung der Updates für ein weiteres Jahr ist freiwillig und kostet den auf der Website genannten Preis. Es gibt kein Abo und keine automatische Verlängerung.', 'Nicht erlaubt sind das Weitergeben oder Weiterverkaufen des Lizenzschlüssels, das Umgehen der Lizenzprüfung sowie das Zurückentwickeln der Software, soweit dies nicht gesetzlich erlaubt ist.']),
            ('6. Lieferung', ['Die Software wird als Download bereitgestellt, der Lizenzschlüssel kommt per E-Mail – in der Regel sofort nach der Zahlung.']),
            ('7. Widerrufsrecht', ['Verbraucher haben ein Widerrufsrecht. Einzelheiten und das Muster-Widerrufsformular findest du in der <a href="widerruf-kauf.html">Widerrufsbelehrung</a>.']),
            ('8. Gewährleistung', ['Es gelten die gesetzlichen Mängelrechte. Bitte melde Fehler an hej@wunsch-fabrik.dk – wir beheben sie in der Regel mit einem Update. Wir empfehlen, die Software vor dem Kauf mit deiner Maschine zu testen.']),
            ('9. Haftung', ['Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit sowie bei Verletzung von Leben, Körper und Gesundheit. Bei leichter Fahrlässigkeit haften wir nur für die Verletzung wesentlicher Vertragspflichten und begrenzt auf den vorhersehbaren, typischen Schaden. Prüfe vor jedem Maschinenlauf die Vorschau, das Material und die Einstellungen deiner Maschine; für Schäden durch falsche Maschinen- oder Materialeinstellungen haften wir nicht, soweit gesetzlich zulässig. Zwingende Verbraucherschutzrechte bleiben unberührt.']),
            ('10. Recht und Streitbeilegung', ['Es gilt dänisches Recht. Bist du Verbraucher mit Wohnsitz in einem anderen EU-Land, behältst du den Schutz der zwingenden Vorschriften deines Landes. Beschwerden kannst du an Nævnenes Hus, Toldboden 2, 8800 Viborg, richten oder an das Europäische Verbraucherzentrum.']),
        ]),
        'en': ('Terms of sale and licence', [
            ('1. Scope', ['These terms apply to purchases of the programs StickStudio, FräsStudio and LaserStudio (together the "Software") from Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Denmark, CVR 46733428.']),
            ('2. Trial version', ['Each program can be tested free of charge and without limitations for 14 days before buying. No account and no payment details are needed for the trial. After the trial a licence is required for further use.']),
            ('3. Conclusion of contract', ['The presentation on this website is not yet a binding offer. By clicking the order button during checkout you make a binding offer. The contract is concluded when we confirm the order by email and send you the licence key. Contract languages are German, English and Danish.']),
            ('4. Prices and payment', ['All prices are final prices including VAT. There are no shipping costs. Payment is made via the payment provider shown during checkout (e.g. card, PayPal, Apple Pay).']),
            ('5. Licence', ['With your purchase you receive a perpetual, non-exclusive and non-transferable right to use the purchased version of the program on up to two of your own devices – privately or commercially.', 'Updates for one year from purchase are included. After that your version keeps working as it is. Extending updates for another year is optional and costs the price stated on the website. There is no subscription and no automatic renewal.', 'You may not pass on or resell the licence key, circumvent the licence check or reverse-engineer the Software unless permitted by law.']),
            ('6. Delivery', ['The Software is provided as a download; the licence key is sent by email – usually immediately after payment.']),
            ('7. Right of withdrawal', ['Consumers have a right of withdrawal. Details and the model withdrawal form can be found in the <a href="widerruf-kauf.html">withdrawal policy</a>.']),
            ('8. Warranty', ['Statutory warranty rights apply. Please report bugs to hej@wunsch-fabrik.dk – we usually fix them with an update. We recommend testing the Software with your machine before buying.']),
            ('9. Liability', ['We are liable without limitation for intent and gross negligence and for injury to life, body or health. In cases of slight negligence we are only liable for breach of essential contractual obligations, limited to the foreseeable, typical damage. Always check the preview, the material and your machine settings before running a job; to the extent permitted by law we are not liable for damage caused by incorrect machine or material settings. Mandatory consumer rights remain unaffected.']),
            ('10. Law and disputes', ['Danish law applies. If you are a consumer living in another EU country, you keep the protection of the mandatory provisions of your country. Complaints can be sent to Nævnenes Hus, Toldboden 2, 8800 Viborg, or to the European Consumer Centre.']),
        ]),
        'da': ('Købs- og licensbetingelser', [
            ('1. Anvendelse', ['Disse betingelser gælder for køb af programmerne StickStudio, FräsStudio og LaserStudio (samlet „softwaren“) hos Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Danmark, CVR 46733428.']),
            ('2. Prøveversion', ['Hvert program kan afprøves gratis og uden begrænsninger i 14 dage før køb. Der kræves hverken konto eller betalingsoplysninger. Efter prøveperioden kræves en licens for fortsat brug.']),
            ('3. Aftaleindgåelse', ['Visningen på hjemmesiden er ikke et bindende tilbud. Når du klikker på bestillingsknappen, afgiver du et bindende tilbud. Aftalen er indgået, når vi bekræfter ordren pr. e-mail og sender dig licensnøglen. Aftalesprog er tysk, engelsk og dansk.']),
            ('4. Priser og betaling', ['Alle priser er inkl. moms. Der er ingen fragtomkostninger. Betaling sker via den betalingsudbyder, der vises ved bestillingen (fx kort, MobilePay, PayPal, Apple Pay).']),
            ('5. Licens', ['Ved køb får du en tidsubegrænset, ikke-eksklusiv og ikke-overdragelig ret til at bruge den købte version af programmet på op til to af dine egne enheder – privat eller erhvervsmæssigt.', 'Opdateringer i et år fra købet er inkluderet. Derefter fortsætter din version uændret. Forlængelse af opdateringer for endnu et år er frivillig og koster den pris, der står på hjemmesiden. Der er intet abonnement og ingen automatisk fornyelse.', 'Det er ikke tilladt at videregive eller videresælge licensnøglen, omgå licenskontrollen eller foretage reverse engineering af softwaren, medmindre loven tillader det.']),
            ('6. Levering', ['Softwaren leveres som download, og licensnøglen sendes pr. e-mail – normalt straks efter betalingen.']),
            ('7. Fortrydelsesret', ['Forbrugere har fortrydelsesret. Detaljer og standardfortrydelsesformularen finder du under <a href="widerruf-kauf.html">fortrydelsesret</a>.']),
            ('8. Reklamation', ['Købelovens regler om reklamation gælder. Fejl kan meldes til hej@wunsch-fabrik.dk – vi retter dem som regel med en opdatering. Vi anbefaler at afprøve softwaren med din maskine før køb.']),
            ('9. Ansvar', ['Vi hæfter ubegrænset ved forsæt og grov uagtsomhed samt ved skade på liv, legeme og helbred. Ved simpel uagtsomhed hæfter vi kun for brud på væsentlige forpligtelser og begrænset til den forudsigelige, typiske skade. Kontrollér altid forhåndsvisning, materiale og maskinens indstillinger før en kørsel; vi hæfter ikke for skader som følge af forkerte maskin- eller materialeindstillinger, i det omfang loven tillader det. Ufravigelige forbrugerrettigheder berøres ikke.']),
            ('10. Lovvalg og klager', ['Dansk ret finder anvendelse. Er du forbruger med bopæl i et andet EU-land, bevarer du beskyttelsen efter de ufravigelige regler i dit land. Klager kan sendes til Nævnenes Hus, Toldboden 2, 8800 Viborg, eller til Forbruger Europa.']),
        ]),
    },
    # ------------------------------------------------------------------ Datenschutz
    'datenschutz': {
        'de': ('Datenschutzerklärung', [
            ('Kurz gesagt', ['Keine Cookies, kein Tracking, keine Werbung. Diese Seite lädt nichts von fremden Servern – Schriften, Bilder, Videos und Programmbibliotheken liegen auf unserem eigenen Webspace.']),
            ('Verantwortlich', [ANSCHRIFT.format(land='Dänemark'), f'E-Mail: {MAIL}']),
            ('Hosting', ['Die Website liegt bei one.com auf Servern in der EU. Beim Aufruf verarbeitet der Server technisch notwendige Daten (z. B. IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser), um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). one.com ist dafür unser Auftragsverarbeiter.']),
            ('Speicher im Browser', ['Im lokalen Speicher deines Browsers merken wir uns nur deine Sprachwahl und, für die Dauer des Besuchs, dass die Startanimation schon gelaufen ist. Diese Daten bleiben auf deinem Gerät und werden nicht an uns übertragen.']),
            ('Kauf und Lizenz', ['Beim Kauf verarbeiten wir Name, E-Mail-Adresse, gekauftes Programm und Lizenzschlüssel, um den Vertrag zu erfüllen und dir Lizenz und Rechnung zu senden (Art. 6 Abs. 1 lit. b und c DSGVO). Die Zahlung wickelt der im Bestellvorgang genannte Zahlungsanbieter ab; dabei gelten zusätzlich dessen Datenschutzhinweise. Buchhaltungsunterlagen bewahren wir nach dem dänischen Buchführungsgesetz (bogføringsloven) 5 Jahre auf.']),
            ('Lizenzprüfung im Programm', ['Zur Aktivierung prüft das Programm den Lizenzschlüssel. Dabei werden der Schlüssel und eine zufällige Gerätekennung übertragen, damit die Lizenz auf höchstens zwei Geräten läuft. Deine Entwürfe und Dateien bleiben auf deinem Rechner.']),
            ('E-Mail', ['Wenn du uns schreibst, verarbeiten wir deine Angaben, um zu antworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO).']),
            ('Deine Rechte', ['Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch. Schreib uns einfach an hej@wunsch-fabrik.dk.']),
            ('Beschwerde', ['Du kannst dich bei der dänischen Datenschutzbehörde beschweren: Datatilsynet, Carl Jacobsens Vej 35, 2500 Valby, datatilsynet.dk – oder bei der Aufsichtsbehörde in deinem Land.']),
        ]),
        'en': ('Privacy policy', [
            ('In short', ['No cookies, no tracking, no advertising. This website loads nothing from third-party servers – fonts, images, videos and program libraries are hosted on our own web space.']),
            ('Controller', [ANSCHRIFT.format(land='Denmark'), f'Email: {MAIL}']),
            ('Hosting', ['The website is hosted by one.com on servers in the EU. When you visit it, the server processes technically necessary data (e.g. IP address, time, page requested, browser) to deliver the page and protect it against attacks (Art. 6(1)(f) GDPR). one.com is our processor for this.']),
            ('Browser storage', ['In your browser\'s local storage we only remember your language choice and, for the current visit, that the intro animation has already played. This data stays on your device and is not sent to us.']),
            ('Purchase and licence', ['When you buy, we process your name, email address, the program purchased and the licence key to perform the contract and send you your licence and invoice (Art. 6(1)(b) and (c) GDPR). Payment is handled by the payment provider named during checkout, whose privacy notice also applies. Accounting records are kept for 5 years under the Danish Bookkeeping Act (bogføringsloven).']),
            ('Licence check in the program', ['To activate, the program checks the licence key. The key and a random device ID are transmitted so that the licence runs on no more than two devices. Your designs and files stay on your computer.']),
            ('Email', ['If you write to us, we process your details in order to reply (Art. 6(1)(b) or (f) GDPR).']),
            ('Your rights', ['You have the right of access, rectification, erasure, restriction of processing, data portability and objection. Just write to hej@wunsch-fabrik.dk.']),
            ('Complaints', ['You can complain to the Danish data protection authority: Datatilsynet, Carl Jacobsens Vej 35, 2500 Valby, datatilsynet.dk – or to the supervisory authority in your country.']),
        ]),
        'da': ('Privatlivspolitik', [
            ('Kort fortalt', ['Ingen cookies, ingen sporing, ingen reklamer. Siden henter intet fra fremmede servere – skrifttyper, billeder, videoer og programbiblioteker ligger på vores eget webhotel.']),
            ('Dataansvarlig', [ANSCHRIFT.format(land='Danmark'), f'E-mail: {MAIL}']),
            ('Hosting', ['Hjemmesiden ligger hos one.com på servere i EU. Når du besøger siden, behandler serveren teknisk nødvendige oplysninger (fx IP-adresse, tidspunkt, side og browser) for at vise siden og beskytte mod angreb (databeskyttelsesforordningens art. 6, stk. 1, litra f). one.com er vores databehandler.']),
            ('Lagring i browseren', ['I din browsers lokale lager husker vi kun dit sprogvalg og, under besøget, at startanimationen allerede er vist. Oplysningerne bliver på din enhed og sendes ikke til os.']),
            ('Køb og licens', ['Ved køb behandler vi navn, e-mailadresse, købt program og licensnøgle for at opfylde aftalen og sende dig licens og faktura (art. 6, stk. 1, litra b og c). Betalingen håndteres af den betalingsudbyder, der vises ved bestillingen; dennes privatlivspolitik gælder også. Regnskabsmateriale opbevares i 5 år efter bogføringsloven.']),
            ('Licenskontrol i programmet', ['Ved aktivering kontrollerer programmet licensnøglen. Nøglen og et tilfældigt enheds-id sendes, så licensen højst kører på to enheder. Dine designs og filer bliver på din computer.']),
            ('E-mail', ['Når du skriver til os, behandler vi dine oplysninger for at kunne svare (art. 6, stk. 1, litra b eller f).']),
            ('Dine rettigheder', ['Du har ret til indsigt, berigtigelse, sletning, begrænsning, dataportabilitet og indsigelse. Skriv blot til hej@wunsch-fabrik.dk.']),
            ('Klage', ['Du kan klage til Datatilsynet, Carl Jacobsens Vej 35, 2500 Valby, datatilsynet.dk.']),
        ]),
    },
    # ------------------------------------------------------------------ Widerruf
    'widerruf-kauf': {
        'de': ('Widerrufsbelehrung', [
            ('Widerrufsrecht', ['Als Verbraucher hast du das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsschlusses.', f'Um dein Widerrufsrecht auszuüben, musst du uns (Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Dänemark, E-Mail: {MAIL}) mittels einer eindeutigen Erklärung (z. B. eine E-Mail) über deinen Entschluss, diesen Vertrag zu widerrufen, informieren. Du kannst dafür das unten stehende Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Zur Wahrung der Widerrufsfrist reicht es aus, dass du die Mitteilung vor Ablauf der Frist absendest.']),
            ('Folgen des Widerrufs', ['Wenn du diesen Vertrag widerrufst, zahlen wir dir alle Zahlungen, die wir von dir erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurück, an dem die Mitteilung über deinen Widerruf bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das du bei der ursprünglichen Transaktion eingesetzt hast; dir werden wegen dieser Rückzahlung keine Entgelte berechnet. Der Lizenzschlüssel wird mit dem Widerruf gesperrt.']),
            ('Vorzeitiges Erlöschen', ['Das Widerrufsrecht erlischt bei digitalen Inhalten, wenn wir mit der Ausführung des Vertrags (Zusendung des Lizenzschlüssels) begonnen haben, nachdem du ausdrücklich zugestimmt hast, dass wir vor Ablauf der Widerrufsfrist damit beginnen, und du deine Kenntnis davon bestätigt hast, dass du durch deine Zustimmung dein Widerrufsrecht verlierst. Deshalb bieten wir die kostenlose 14-Tage-Testversion an: So kannst du alles vor dem Kauf ausprobieren.']),
            ('Muster-Widerrufsformular', ['(Wenn du den Vertrag widerrufen willst, fülle bitte dieses Formular aus und sende es zurück.)', 'An Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Dänemark, hej@wunsch-fabrik.dk:<br>Hiermit widerrufe(n) ich/wir den von mir/uns abgeschlossenen Vertrag über den Kauf der folgenden Software: ______<br>Bestellt am: ______<br>Name: ______<br>Anschrift: ______<br>Lizenzschlüssel / Bestellnummer: ______<br>Datum, Unterschrift (nur bei Mitteilung auf Papier): ______']),
        ]),
        'en': ('Withdrawal policy', [
            ('Right of withdrawal', ['As a consumer you have the right to withdraw from this contract within fourteen days without giving any reason. The withdrawal period expires fourteen days after the day the contract is concluded.', f'To exercise your right of withdrawal, you must inform us (Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Denmark, email: {MAIL}) of your decision by an unequivocal statement (e.g. an email). You may use the model withdrawal form below, but it is not obligatory. To meet the deadline it is sufficient to send your notice before the withdrawal period has expired.']),
            ('Effects of withdrawal', ['If you withdraw from this contract, we will reimburse all payments received from you without undue delay and at the latest within fourteen days from the day we receive your notice. We will use the same means of payment as you used for the original transaction; you will not incur any fees as a result. The licence key will be deactivated upon withdrawal.']),
            ('Early expiry', ['For digital content, the right of withdrawal expires once we have begun performance (sending the licence key) after you have expressly consented to us beginning before the end of the withdrawal period and acknowledged that you thereby lose your right of withdrawal. That is why we offer the free 14-day trial: you can try everything before buying.']),
            ('Model withdrawal form', ['(Complete and return this form only if you wish to withdraw from the contract.)', 'To Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Denmark, hej@wunsch-fabrik.dk:<br>I/We hereby give notice that I/we withdraw from my/our contract for the purchase of the following software: ______<br>Ordered on: ______<br>Name: ______<br>Address: ______<br>Licence key / order number: ______<br>Date, signature (only if this form is notified on paper): ______']),
        ]),
        'da': ('Fortrydelsesret', [
            ('Fortrydelsesret', ['Som forbruger har du ret til at fortryde aftalen inden for fjorten dage uden at angive en grund. Fristen udløber fjorten dage efter den dag, aftalen blev indgået.', f'For at udøve fortrydelsesretten skal du give os (Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Danmark, e-mail: {MAIL}) en utvetydig meddelelse (fx en e-mail). Du kan bruge standardformularen nedenfor, men det er ikke et krav. Det er nok, at du sender meddelelsen, før fristen er udløbet.']),
            ('Virkninger af fortrydelse', ['Hvis du fortryder aftalen, tilbagebetaler vi alle betalinger fra dig uden unødig forsinkelse og senest fjorten dage efter, at vi har modtaget din meddelelse. Vi bruger samme betalingsmiddel, som du brugte ved den oprindelige transaktion, og du skal ikke betale gebyrer. Licensnøglen spærres ved fortrydelse.']),
            ('Bortfald af fortrydelsesretten', ['For digitalt indhold bortfalder fortrydelsesretten, når vi er begyndt at levere (sendt licensnøglen), efter at du udtrykkeligt har givet samtykke til, at leveringen begynder før fortrydelsesfristens udløb, og har anerkendt, at du dermed mister din fortrydelsesret. Derfor tilbyder vi den gratis 14-dages prøveversion, så du kan afprøve alt før køb.']),
            ('Standardfortrydelsesformular', ['(Udfyld og returner kun denne formular, hvis du ønsker at fortryde aftalen.)', 'Til Wunsch-Fabrik.dk, Jeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk, Danmark, hej@wunsch-fabrik.dk:<br>Jeg/vi meddeler herved, at jeg/vi ønsker at fortryde min/vores aftale om køb af følgende software: ______<br>Bestilt den: ______<br>Navn: ______<br>Adresse: ______<br>Licensnøgle / ordrenummer: ______<br>Dato, underskrift (kun ved papirformular): ______']),
        ]),
    },
}
