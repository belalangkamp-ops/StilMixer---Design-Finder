# StilMixer – Design-Finder & Style-Mixer

Interaktive Single-Page-Web-App zum freien Kombinieren von über 160 Design-Bausteinen, 26 Themen-Sticker-Sets, optionaler Grundfarbe mit Fokus-Steuerung, Hell-/Dunkel-Umschalter sowie automatischem KI-Design-Prompt- & PNG-Export – vollständig ohne Backend lauffähig (z. B. direkt auf **GitHub Pages**).

## Lokal starten & testen

Voraussetzung: **Node.js 20+** (empfohlen: Node 22)

```bash
# 1. Abhängigkeiten installieren
npm install

# 2. Entwicklungsserver starten (http://localhost:3000)
npm run dev

# 3. Typprüfung & Unit-Tests ausführen
npm run lint
npm test

# 4. Produktions-Build erstellen (Ausgabe in ./dist)
npm run build

# 5. Fertigen Build lokal prüfen
npm run preview
```

## Umgebungsvariablen & Sicherheit

- StilMixer speichert Favoriten, Modus, Hell-/Dunkel-Zustand und eigene Referenzbilder ausschließlich lokal im Browser (`localStorage`) und benötigt **keine API-Keys, Logins oder Datenbanken**.
- Vorlagen für optionale Umgebungsvariablen stehen in `.env.example` (ohne echte Secrets).
- `.env*` (außer `.env.example`), `node_modules/` und `dist/` sind über `.gitignore` geschützt.

## Deployment auf GitHub Pages

1. In `vite.config.ts` ist standardmäßig `base: './'` (bzw. optional `VITE_BASE_PATH`) eingestellt, damit alle Skripte, Stylesheets und Assets unter `https://<benutzername>.github.io/<repository-name>/` fehlerfrei geladen werden.
2. Der Workflow unter `.github/workflows/deploy.yml` baut bei jedem Push auf `main` (oder manuell per **Run workflow**) automatisch `dist/` nach bestandener Typ- und Testprüfung und veröffentlicht die Seite auf GitHub Pages.
3. Stelle sicher, dass im GitHub-Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** ausgewählt ist.
