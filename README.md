# Vloerverwarming Instelhulp

Statische website in TypeScript. Een formulier vraagt om ketel, aantal groepen, type installatie en m² vloerverwarming, en laat direct de instellingen zien om mee te beginnen.

## Starten

```bash
npm install        # installeert alleen TypeScript
npm run build      # compileert src/ naar dist/
npm test           # bouwt en draait de tests
npm start          # lokale server op http://localhost:8080
```

Zonder npm kan het ook: `tsc` en daarna `python3 -m http.server 8080`.

De map `dist/` zit er al in, dus de site werkt direct na het uitpakken met een lokale server. Open `index.html` niet rechtstreeks (`file://`), want browsers blokkeren dan ES-modules.

## Opbouw

| Bestand | Inhoud |
| --- | --- |
| `src/types.ts` | Alle typen: invoer, ketel, resultaat |
| `src/boilers.ts` | Ketellijst met laagste en hoogste vermogen per model |
| `src/calc.ts` | Rekenlogica, pure functies zonder DOM |
| `src/ui.ts` | Formulier uitlezen en resultaat tekenen |
| `src/main.ts` | Startpunt |
| `test/calc.test.mjs` | Tests voor de rekenlogica |
| `index.html`, `styles.css` | Pagina en vormgeving |

## Een ketel toevoegen

Voeg in `src/boilers.ts` een regel toe aan de juiste groep:

```ts
{ id: 'va-plus-25', name: 'ecoTEC plus 25/32', brand: 'vaillant', minKw: 3.5, maxKw: 24.9 }
```

`minKw` en `maxKw` zijn het nominale cv-vermogen bij 80/60 °C uit de handleiding. Zet `estimated: true` als je de waarde niet zeker weet. Zet `percentScale: true` bij merken die het vermogen in procenten instellen (Intergas).

## Let op

De rekenregels zijn startwaarden, geen garantie. De warmtevraag per m² (40, 60 of 90 W) is een grove schatting. Ketelgegevens met `estimated: true` moeten nog worden gecontroleerd in de handleiding.
