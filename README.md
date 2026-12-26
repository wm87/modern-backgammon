<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Modern Backgammon

**Der Klassiker als 3D-Brett im Browser. Gegen den Computer oder zu zweit am selben Gerät.**

[![Testen und veröffentlichen](https://github.com/wm87/modern-backgammon/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wm87/modern-backgammon/actions/workflows/ci.yml)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL_2-000000?logo=threedotjs&logoColor=white)](src/scene/stage.ts)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](vite.config.ts)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-1F5FD0)](LICENSE)

### [▶ Jetzt spielen](https://wm87.github.io/modern-backgammon/)

Kostenlos · ohne Anmeldung · ohne Werbung

[![Schwarzes Steinbrett in 3D: Ein weißer Stein wartet auf der Bar, zwei Zielpunkte leuchten, daneben liegen die Würfel](assets/screenshot.png)](https://wm87.github.io/modern-backgammon/)

</div>

Ein Block aus poliertem schwarzem Stein schwebt nachts über dem Wasser. Perlmutt mit Goldkern spielt gegen schwarzen Stein mit Glut im Inneren, die Würfel rollen quer über das Brett, und wer geschlagen wird, fliegt unter Funken auf die Bar. Dahinter steckt ein vollständiges Regelwerk, das nur erlaubte Züge anbietet, und ein Computergegner in drei Stärken. Alles zusammen ist komprimiert rund 180 KB groß.

> [!NOTE]
> Den Verdopplungswürfel und Partien über das Internet gibt es nicht. Was sonst noch fehlt, steht unter [Grenzen](#grenzen).

**Inhalt:** [Schnellstart](#schnellstart) · [Bedienung](#bedienung) · [Funktionen](#funktionen) · [Computergegner](#computergegner) · [Regeln](#regeln) · [Architektur](#architektur) · [Entwicklung](#entwicklung) · [Veröffentlichen](#veröffentlichen) · [Datenschutz](#datenschutz) · [Grenzen](#grenzen) · [Lizenz](#lizenz)

## Schnellstart

Zum Spielen genügt der Browser: **<https://wm87.github.io/modern-backgammon/>**

Auf dem eigenen Rechner läuft es mit Docker, ohne lokales Node.js:

```bash
git clone https://github.com/wm87/modern-backgammon.git
cd modern-backgammon
docker compose up
```

Oder mit Node.js ab Version 24:

```bash
npm ci
npm run dev
```

Das Spiel läuft danach unter **<http://localhost:5173>**. Ein Doppelklick auf `index.html` genügt nicht, weil Vite den Code erst übersetzen muss.

## Bedienung

1. „Würfeln“ drücken. Der höhere Würfel beginnt und spielt beide Zahlen.
2. Einen Stein wählen, dann eines der leuchtenden Ziele.
3. „Zug beenden“ drücken. Bis dahin lässt sich jeder Schritt zurücknehmen.

| Eingabe  | Würfeln, Zug beenden | Stein ziehen                        | Zurücknehmen                                   | Kamera                           |
| -------- | -------------------- | ----------------------------------- | ---------------------------------------------- | -------------------------------- |
| Maus     | goldener Knopf       | Stein anklicken, dann das Ziel      | „Zurücknehmen“                                 | ziehen dreht, Mausrad zoomt      |
| Finger   | goldener Knopf       | Stein antippen, dann das Ziel       | „Zurücknehmen“                                 | ziehen dreht, zwei Finger zoomen |
| Tastatur | <kbd>Leertaste</kbd> | <kbd>Tab</kbd> und <kbd>Enter</kbd> | <kbd>U</kbd> oder <kbd>Strg</kbd>+<kbd>Z</kbd> | „Ansicht zurücksetzen“ im Kopf   |

<kbd>N</kbd> startet ein neues Spiel, <kbd>Esc</kbd> hebt die Auswahl auf.

## Funktionen

**Ein Brett zum Drehen**

Die Kamera fliegt zu Beginn vom Horizont heran und lässt sich danach frei bewegen. Beim Drehen hält sie so viel Abstand, dass das Brett nicht unter die Knöpfe rutscht.

**Würfel, die rollen**

Die Zahlen kommen aus dem kryptografischen Zufallsgenerator des Browsers, für beide Seiten aus derselben Quelle. Erst danach rollen die Würfel über das Brett und bleiben genau auf diesen Zahlen liegen.

**Nur erlaubte Züge**

Ziehbare Steine sind markiert, mögliche Ziele glühen von innen. Auch die Pflicht, möglichst alle Würfel zu nutzen, ist eingerechnet: Ein Zug, der den zweiten Würfel verbauen würde, steht gar nicht erst zur Wahl.

**Weiterspielen, wo du aufgehört hast**

Jeder Schritt wird im Browser gespeichert, mitsamt Verlauf, Statistik und Punktestand. Ein beschädigter Spielstand wird erkannt und verworfen, statt das Spiel lahmzulegen.

**Auch ohne 3D und ohne Maus**

Kann der Browser kein WebGL 2, erscheint ein flaches Brett mit denselben Regeln. Jedes Feld hat eine Beschreibung für Vorleseprogramme, etwa „Punkt 6: 5 schwarze Steine, ziehbar“. Wer im System weniger Bewegung einstellt, bekommt keine Animationen. Auf langsamen Geräten senkt das Spiel die Auflösung von selbst.

## Computergegner

| Stärke | So entscheidet er                                                                                               |
| ------ | --------------------------------------------------------------------------------------------------------------- |
| Leicht | bewertet alle Züge, aber mit einem kräftigen Zufallsanteil, und macht deshalb Fehler                            |
| Mittel | nimmt den Zug mit der besten Stellung                                                                           |
| Schwer | prüft die vier besten Züge genauer: Was wäre bei jedem der 21 möglichen Würfe die stärkste Antwort des Gegners? |

In die Bewertung fließen der Vorsprung im Rennen, die Trefferwahrscheinlichkeit einzelner Steine, Blockaden, besetzte Punkte im Heimfeld, Anker und Steine auf der Bar ein. Der Code dazu steht in [`src/core/ai.ts`](src/core/ai.ts).

## Regeln

Weiß zieht von Punkt 1 nach 24, Schwarz von 24 nach 1. Wer zuerst alle 15 Steine ausgespielt hat, gewinnt.

<details>
<summary><strong>Alle Regeln und wie das Spiel sie umsetzt</strong></summary>

<br>

| Regel                                                                                     | Im Spiel                                  |
| ----------------------------------------------------------------------------------------- | ----------------------------------------- |
| Startwurf: Der höhere Würfel beginnt und spielt beide Zahlen                              | bei Gleichstand wird neu gewürfelt        |
| Jeder Würfel ist ein eigener Zug, ein Pasch zählt vierfach                                | verbrauchte Würfel schrumpfen             |
| Punkte mit zwei oder mehr gegnerischen Steinen sind gesperrt                              | sie leuchten nicht als Ziel               |
| Ein einzelner gegnerischer Stein wird geschlagen                                          | er fliegt auf die Bar                     |
| Steine auf der Bar müssen zuerst zurück ins Spiel                                         | sie sind schon ausgewählt                 |
| So viele Würfel wie möglich nutzen; geht nur einer von beiden, dann den höheren           | nur diese Züge sind wählbar               |
| Ausspielen erst, wenn alle eigenen Steine in den letzten sechs Punkten stehen             | die Ablage am Rand leuchtet               |
| Eine zu hohe Zahl darf nur den hintersten Stein ausspielen                                | nur er bekommt dafür die Ablage als Ziel  |
| Einfacher Sieg: 1 Punkt                                                                   | der Punktestand zählt über mehrere Spiele |
| Gammon: 2 Punkte, wenn der Gegner noch keinen Stein ausgespielt hat                       | wird erkannt                              |
| Backgammon: 3 Punkte, wenn dazu noch einer auf der Bar oder im Heimfeld des Siegers steht | wird erkannt                              |

</details>

## Architektur

Die Spielregeln wissen nichts vom Browser, und die 3D-Szene entscheidet nichts: Sie zeigt eine Stellung und meldet, welches Feld angeklickt wurde.

```mermaid
flowchart LR
  ui["<b>src/ui</b><br>Eingaben, Anzeige, Ton"]
  app["<b>src/app</b><br>Ablauf, Statistik"]
  core["<b>src/core</b><br>Regeln, Computergegner"]
  scene["<b>src/scene</b><br>3D-Szene"]
  storage[("localStorage")]

  ui -->|"gewählter Zug"| app
  app -->|"Ereignis und Zustand"| ui
  ui -->|"erlaubte Züge abfragen"| core
  app -->|"prüfen und ausführen"| core
  core -->|"neuer Zustand"| app
  ui -->|"Stellung und Würfel"| scene
  scene -->|"angeklicktes Feld"| ui
  app <-->|"Spielstand"| storage
```

- **Unveränderlicher Zustand:** Jeder Zug liefert eine neue Stellung, statt die alte zu ändern. Zurücknehmen heißt deshalb nur, die vorige wieder einzusetzen.
- **Ein Zuggenerator für alle:** Die Markierungen auf dem Brett und der Computergegner nutzen [dieselbe Funktion](src/core/moves.ts). Der Computer kann also nicht schummeln.
- **Abgeschirmter Kern:** ESLint verbietet in `src/core` den Zugriff auf `document`, `window` und `localStorage` sowie Importe aus Oberfläche und Ablauf.
- **Austauschbare Szene:** Die Oberfläche kennt nur die [Schnittstelle `Stage`](src/ui/stage.ts). Das HTML-Brett läuft immer mit, als Ersatz ohne WebGL und für Tastatur und Vorleseprogramme.
- **Austauschbarer Zufall:** Tests geben feste Würfe vor und spielen dadurch immer dieselben Partien.

## Entwicklung

| Aufgabe                            | Befehl                  |
| ---------------------------------- | ----------------------- |
| Entwicklungsserver starten         | `npm run dev`           |
| Format, Lint, Tests und Build      | `npm run check`         |
| Tests                              | `npm test`              |
| Tests mit Abdeckung des Regelkerns | `npm run test:coverage` |
| Code prüfen                        | `npm run lint`          |
| Code formatieren                   | `npm run format`        |
| Fertige Seite nach `dist/` bauen   | `npm run build`         |

Mit Docker steht `docker compose run --rm app` davor, zum Beispiel `docker compose run --rm app npm run check`.

Die Tests prüfen die Regeln einzeln und lassen den Computer 20 komplette Partien gegen sich selbst spielen. Nach jedem Zug zählen sie nach, ob noch alle 15 Steine beider Seiten da sind. Weitere Tests bedienen die Oberfläche per Klick und Tastatur. Bei jedem Push auf `main` und jedem Pull Request laufen Format, Lint, Tests und Build in der [CI](.github/workflows/ci.yml).

Fehler gefunden oder eine Idee? [Schreib ein Issue.](https://github.com/wm87/modern-backgammon/issues)

## Veröffentlichen

Nach jedem Push auf `main` stellt derselbe Workflow das Spiel auf GitHub Pages online. Schlägt eine Prüfung fehl, bleibt die bisherige Version stehen.

Für eine eigene Kopie:

1. Repository forken und unter _Settings → Pages → Source_ „GitHub Actions“ wählen.
2. In `index.html` die Adressen bei `og:url` und `og:image` anpassen.
3. Auf `main` pushen.

Der Inhalt von `dist/` läuft auch auf jedem anderen Webserver, selbst in einem Unterordner.

## Datenschutz

- Spielstand, Statistik und Einstellungen bleiben im Speicher des Browsers und verlassen das Gerät nicht
- Keine Cookies, keine Analyse, keine Verbindung zu fremden Servern, auch nicht für Schriften
- Die veröffentlichte Seite liegt bei GitHub Pages; für den Abruf gilt die [Datenschutzerklärung von GitHub](https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement)

## Grenzen

- **Kein Verdopplungswürfel:** Gezählt werden einfacher Sieg, Gammon und Backgammon.
- **Ein Gerät für alle:** Partien über das Internet gibt es nicht, dafür wäre ein Server nötig.
- **Ein Browser, ein Gedächtnis:** Spielstände wandern nicht auf andere Geräte.
- **Handys:** Das Layout passt sich an Hoch- und Querformat an, auf echten Geräten ist es noch nicht getestet.
- **Eine Sprache:** Oberfläche und Regeln gibt es nur auf Deutsch.

## Lizenz

[MIT](LICENSE): Nutzen, ändern und weitergeben ist erlaubt, solange der Lizenztext dabeibleibt. Die 3D-Darstellung baut auf [Three.js](https://threejs.org) auf, das ebenfalls unter der MIT-Lizenz steht.
