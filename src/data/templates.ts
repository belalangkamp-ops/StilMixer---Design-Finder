import { DemoTemplate, DemoTemplateId } from '../types/style';

/**
 * Vier realistische deutsche Demo-Webseiten für die Live-Vorschau.
 * So lässt sich sofort prüfen, wie ein Stil-Mix auf unterschiedlichen Seitentypen wirkt.
 */
export const DEMO_TEMPLATES: Record<DemoTemplateId, DemoTemplate> = {
  profile: {
    id: 'profile',
    label: 'Allgemein / Profil',
    brand: 'Mila Weber',
    navLinks: ['Über mich', 'Projekte', 'Notizen', 'Kontakt'],
    navCta: 'Nachricht',
    badge: 'Persönliche Seite · Ausgabe 2026',
    headline: 'Ideen, Projekte und Lieblingsthemen an einem Ort.',
    subline:
      'Eine klare, einladende Startseite für alles, was Spaß macht – von Sport und Musik bis zu eigenen Bastel- und Web-Projekten.',
    primaryBtn: 'Projekte ansehen',
    secondaryBtn: 'Mehr über mich',
    infoTitle: 'Aktueller Hinweis',
    infoBody:
      'Neu hochgeladen: Bildergalerie vom letzten Wochenende, eine kleine Link-Sammlung und meine aktuellen Favoriten für den Sommer.',
    cards: [
      {
        kicker: 'Projekt 01',
        title: 'Eigenes Fototagebuch',
        text: 'Unterwegs mit der Kamera: Lieblingsorte, Lichtstimmungen und kurze Geschichten aus der Nachbarschaft.',
        meta: 'Aktualisiert vor 2 Tagen',
      },
      {
        kicker: 'Projekt 02',
        title: 'Playlists & Sound',
        text: 'Handverlesene Musik für Fokus, Bewegung und entspannte Nachmittage – nach Stimmung sortiert.',
        meta: '14 Listen · 6 Std.',
      },
      {
        kicker: 'Projekt 03',
        title: 'Wochen-Planer',
        text: 'Eine schlichte Übersicht für Termine, Ziele und spontane Ideen ohne überladene Menüs.',
        meta: 'Kostenlose Vorlage',
      },
    ],
    stats: [
      { value: '24', label: 'Fertige Projekte' },
      { value: '8', label: 'Hobbys & Rubriken' },
      { value: '1,4k', label: 'Besuche im Monat' },
      { value: '100 %', label: 'Eigenbau' },
    ],
    formTitle: 'Kurze Nachricht senden',
    formSubtitle: 'Du hast eine Idee oder Frage? Schreib mir einfach direkt.',
    formFieldLabel: 'Dein Name',
    formPlaceholder: 'z. B. Lukas',
    formEmailLabel: 'E-Mail-Adresse',
    formSubmit: 'Absenden',
    formSuccess: 'Danke für deine Nachricht! Das Formular funktioniert in der Vorschau lokal.',
    footerNote: '© 2026 Mila Weber · Erstellt mit StilMixer',
    footerLinks: ['Impressum', 'Datenschutz', 'Archiv'],
  },
  club: {
    id: 'club',
    label: 'Verein / Sport',
    brand: 'TSV Hochsprung',
    navLinks: ['Training', 'Gruppen', 'Termine', 'Mitmachen'],
    navCta: 'Probetraining',
    badge: 'Sportverein · Saison 2026',
    headline: 'Gemeinsam springen, trainieren und über sich hinauswachsen.',
    subline:
      'Ob Anfänger oder Wettkampfgruppe: Bei uns stehen Teamgeist, saubere Technik und echte Freude an Bewegung im Mittelpunkt.',
    primaryBtn: 'Probetraining buchen',
    secondaryBtn: 'Trainingszeiten',
    infoTitle: 'Nächster Vereinstag',
    infoBody:
      'Am Samstag ab 10:00 Uhr öffnen wir die große Halle für Familien, Freunde und alle, die unverbindlich reinschnuppern möchten.',
    cards: [
      {
        kicker: 'Nachwuchs',
        title: 'Kinder- & Jugendtraining',
        text: 'Spielerischer Einstieg in Koordination, Körperspannung und erste sichere Sprungkombinationen.',
        meta: 'Di & Do · 16:30 Uhr',
      },
      {
        kicker: 'Leistung',
        title: 'Wettkampfgruppe',
        text: 'Gezieltes Technik- und Kürtraining mit Videofeedback und Teilnahme an regionalen Meisterschaften.',
        meta: 'Mo, Mi & Fr · 18:00 Uhr',
      },
      {
        kicker: 'Offene Halle',
        title: 'Erwachsene & Wiedereinstieg',
        text: 'Beweglichkeit, Kraft und Ausdauer in entspannter Runde – ganz ohne Leistungsdruck.',
        meta: 'Mittwoch · 20:00 Uhr',
      },
    ],
    stats: [
      { value: '185', label: 'Aktive Mitglieder' },
      { value: '12', label: 'Lizenzierte Trainer' },
      { value: '4', label: 'Gerätebahnen' },
      { value: '1998', label: 'Gegründet' },
    ],
    formTitle: 'Unverbindlich anmelden',
    formSubtitle: 'Sichere dir einen Platz für dein kostenloses Probetraining.',
    formFieldLabel: 'Vor- und Nachname',
    formPlaceholder: 'z. B. Jonas Berg',
    formEmailLabel: 'E-Mail für die Bestätigung',
    formSubmit: 'Platz anfragen',
    formSuccess: 'Anfrage vorgemerkt! In einer echten Seite ginge sie direkt an das Trainerteam.',
    footerNote: '© 2026 TSV Hochsprung e. V.',
    footerLinks: ['Hallenplan', 'Satzung', 'Kontakt'],
  },
  portfolio: {
    id: 'portfolio',
    label: 'Portfolio / Kreativ',
    brand: 'Studio Kante',
    navLinks: ['Arbeiten', 'Leistungen', 'Atelier', 'Anfragen'],
    navCta: 'Projekt starten',
    badge: 'Grafik & Webdesign · Auswahl',
    headline: 'Gestaltung mit Charakter, die im Gedächtnis bleibt.',
    subline:
      'Visuelle Identitäten, Illustrationen und maßgeschneiderte Webseiten für Menschen, Kulturschaffende und mutige Marken.',
    primaryBtn: 'Ausgewählte Arbeiten',
    secondaryBtn: 'Leistungen entdecken',
    infoTitle: 'Freie Kapazität',
    infoBody:
      'Für das kommende Quartal sind noch zwei Plätze für Erscheinungsbilder oder kompakte Web-Auftritte frei.',
    cards: [
      {
        kicker: 'Identität · 2026',
        title: 'Kaffeehaus Nordlicht',
        text: 'Neues Erscheinungsbild mit klaren Schriften, Verpackungssystem und verspielter Stempel-Serie.',
        meta: 'Print & Web',
      },
      {
        kicker: 'Web · 2026',
        title: 'Festival Klangraum',
        text: 'Übersichtlicher Spielplan, Ticket-Integration und auffälliges Plakatkonzept für drei Tage Live-Musik.',
        meta: 'Digital & Plakat',
      },
      {
        kicker: 'Editorial · 2025',
        title: 'Jahresband Architektur',
        text: 'Satz, Raster und Materialwahl für eine 160-seitige Publikation mit Fadenheftung.',
        meta: 'Buchgestaltung',
      },
    ],
    stats: [
      { value: '42', label: 'Abgeschlossene Aufträge' },
      { value: '9', label: 'Jahre Erfahrung' },
      { value: '6', label: 'Auszeichnungen' },
      { value: '14 Tg.', label: 'Erstes Konzept' },
    ],
    formTitle: 'Projekt kurz beschreiben',
    formSubtitle: 'Melde dich für ein unverbindliches Erstgespräch.',
    formFieldLabel: 'Name oder Studio',
    formPlaceholder: 'z. B. Clara Sommer',
    formEmailLabel: 'E-Mail-Adresse',
    formSubmit: 'Erstgespräch anfragen',
    formSuccess: 'Perfekt! Deine Demo-Anfrage wurde lokal bestätigt.',
    footerNote: '© 2026 Studio Kante · Hamburg',
    footerLinks: ['Arbeiten', 'Presse', 'Impressum'],
  },
  shop: {
    id: 'shop',
    label: 'Shop / Produktseite',
    brand: 'Form & Licht',
    navLinks: ['Neuheiten', 'Wohnen', 'Geschenke', 'Warenkorb'],
    navCta: 'Zum Shop',
    badge: 'Frühjahrs-Kollektion · Sofort lieferbar',
    headline: 'Lieblingsstücke für Schreibtisch, Alltag und Zuhause.',
    subline:
      'Langlebige Materialien, durchdachte Details und kleine Serien aus regionalen Werkstätten – fair produziert.',
    primaryBtn: 'Kollektion entdecken',
    secondaryBtn: 'Bestseller ansehen',
    infoTitle: 'Versand & Service',
    infoBody:
      'Kostenloser Versand ab 49 € innerhalb Deutschlands, 30 Tage Rückgaberecht und plastikfreie Verpackung bei jeder Bestellung.',
    cards: [
      {
        kicker: 'Bestseller',
        title: 'Tischlampe Opal 02',
        text: 'Blendfreies, warmes Licht mit stufenlosem Dimmer und massivem Sockel aus geölter Eiche.',
        meta: '89,00 € · Auf Lager',
      },
      {
        kicker: 'Neu',
        title: 'Notizbuch Punktraster',
        text: '180 Seiten stabiles Naturpapier, liegt komplett flach auf und eignet sich ideal für Skizzen.',
        meta: '19,50 € · 4 Farben',
      },
      {
        kicker: 'Set-Angebot',
        title: 'Keramik-Becher Duo',
        text: 'Zwei handglasierte Becher mit angenehmer Haptik – spülmaschinenfest und stapelbar.',
        meta: '34,00 € · Limitiert',
      },
    ],
    stats: [
      { value: '4,9/5', label: 'Kundenbewertung' },
      { value: '48 Std.', label: 'Lieferzeit' },
      { value: '30 Tg.', label: 'Rückgabe' },
      { value: '100 %', label: 'Plastikfrei' },
    ],
    formTitle: '10 % Willkommens-Gutschein',
    formSubtitle: 'Erhalte Neuheiten und kleine Rabattaktionen direkt per E-Mail.',
    formFieldLabel: 'Vorname',
    formPlaceholder: 'z. B. Hannah',
    formEmailLabel: 'Deine E-Mail',
    formSubmit: 'Gutschein sichern',
    formSuccess: 'Erledigt! In der Live-Vorschau wird natürlich keine echte E-Mail verschickt.',
    footerNote: '© 2026 Form & Licht Manufaktur',
    footerLinks: ['Versand', 'AGB', 'Widerruf'],
  },
};

export const DEMO_TEMPLATE_LIST: DemoTemplate[] = Object.values(DEMO_TEMPLATES);
