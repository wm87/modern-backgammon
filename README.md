![HTML5](https://img.shields.io/badge/HTML5-Semantik-E34F26?logo=html5\&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Animationen-1572B6?logo=css3\&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript\&logoColor=000)
![Responsive](https://img.shields.io/badge/Responsive-Design-0d1824)
![License](https://img.shields.io/badge/License-MIT-green)

# 🎲 Backgammon – Modernes Brettspiel

Eine vollständige, browserbasierte Implementierung des klassischen **Backgammon**-Spiels mit modernem UI-Design, 3D-Würfeln und sauber modellierter Spielmechanik.
Das Projekt dient als **professionelles Frontend-Demo**, das fortgeschrittene Kenntnisse in **Vanilla JavaScript**, **CSS3** und **performanter DOM-Manipulation** demonstriert – komplett ohne Frameworks.

---

## ✨ Hauptmerkmale

### 🎮 Vollständige Spielmechanik

* Umsetzung der offiziellen Backgammon-Regeln
* Korrekte Bewegung, Schlagen und Auswürfeln
* Automatische Zugvalidierung und Regelprüfung
* Pasch-Logik (Doppelwürfel = 4 Züge)
* Bar-Handling für geschlagene Steine
* Heimfeld-Erkennung mit exakten Augenzahlen
* Spielende-Erkennung inklusive Gewinner-Animation

### 🎨 Modernes UI/UX-Design

* Responsives Layout (Desktop, Tablet, Mobile)
* Animierte Würfel
* Klare visuelle Zug-Hinweise und Auswahlindikatoren
* Live-Spielerinformationen und Statistiken
* Dark Mode mit konsistentem Farb- und Kontrastkonzept
* Weiche Übergänge und Micro-Animationen

### 📊 Erweiterte Features

* Detaillierter Spielverlauf mit Zugprotokoll
* Echtzeit-Statistiken (Züge, Würfe, Schläge, Spielzeit)
* Interaktive Spielregeln (Accordion-Komponente)
* Tastatursteuerung (Leertaste zum Würfeln)
* Automatisches Scrollen im Spielverlauf
* UI-Updates mit Throttling zur Performance-Optimierung

---

## 🛠️ Technologien

* **HTML5** – Semantische Struktur und Accessibility-Basis
* **CSS3** – Flexbox, Grid, 3D-Transforms, Animationen, Responsive Design
* **Vanilla JavaScript (ES6+)** – Komplette Spiel- und Zustandslogik ohne Frameworks
* **Font Awesome** – UI-Icons
* **CSS Custom Properties** – Zentrales Theming und Farbmanagement

---

## 📁 Projektstruktur

```text
.
├── README.md             # Projektdokumentation
├── assets
│   └── screenshot.png    # Projekt-Screenshot
├── index.html            # Anwendung - Markup
├── script.js             # Anwendung - Logik
└── style.css             # Anwendung - Styles
```

---

## ⚙️ Installation & Nutzung

### Lokale Ausführung

```bash
# Repository klonen
git clone https://github.com/wm87/modern-backgammon.git

# In das Projektverzeichnis wechseln
cd modern-backgammon

# Datei index.html im Browser öffnen
```

Alternativ kann die `index.html` direkt in jedem modernen Browser geöffnet werden.

---

## 🎯 Spielanleitung (Kurzfassung)

### Grundregeln

* **Ziel:** Alle 15 eigenen Steine ins Heimfeld bringen und auswürfeln
* **Bewegung:** Vorwärts gemäß gewürfelter Augenzahlen
* **Schlagen:** Wenn ein einzelner gegnerischer Stein auf einem Punkt steht
* **Bar:** Geschlagene Steine müssen zuerst wieder eingesetzt werden
* **Auswürfeln:** Erst möglich, wenn alle Steine im Heimfeld sind

### Steuerung

* **Würfeln-Button:** Würfelt für den aktiven Spieler
* **Stein anklicken:** Stein auswählen
* **Zielpunkt anklicken:** Zug ausführen
* **Leertaste:** Alternative zum Würfeln
* **Taste `N`:** Neues Spiel starten

---

## 🧠 Technische Highlights

### Architektur

* Modulare Klassen-Struktur (`BackgammonGame`, `Dice3D`)
* Klares Zustandsmanagement ohne externe Libraries
* Event-Delegation für effizientes Handling vieler UI-Elemente
* Getaktete UI-Updates zur Reduktion unnötiger Repaints

### Performance

* Minimierte DOM-Zugriffe (`DocumentFragment`)
* Einsatz von `requestAnimationFrame` für Animationen
* CSS-Optimierungen mit `will-change`
* Debounced & throttled Event-Listener

### Code-Qualität

* Moderne ES6+ Syntax (Classes, Arrow Functions, Template Literals)
* Saubere Trennung von Spiel- und UI-Logik
* Robuste Fehlerbehandlung und Edge-Case-Abdeckung
* Mobile-First-Ansatz im Responsive Design

---

## 📈 Lernziele & Kompetenznachweis

Dieses Projekt demonstriert insbesondere:

* **Vanilla JavaScript Mastery** – komplexe Logik ohne Frameworks
* **Objektorientierte Architektur** – wartbare Klassen- und Zustandsmodelle
* **DOM-Manipulation & Rendering** – effiziente UI-Updates
* **CSS3-Expertise** – 3D-Animationen, Layouts, Transitions
* **Responsive Design** – konsistente UX auf allen Geräten
* **Performance-Optimierung** – saubere, skalierbare Frontend-Patterns

---

## 🔮 Erweiterungsideen

* KI-Gegner mit mehreren Schwierigkeitsgraden
* Online-Multiplayer (WebSockets)
* Persistente Spielstände (LocalStorage)
* Soundeffekte und Hintergrundmusik
* Mehrsprachige Oberfläche (i18n)
* Turnier- oder Match-System
* Erweiterte Statistik- und Analysefunktionen

---

## 💻 Screenshot

![Dame-Spiel](assets/screenshot.png)

## 📄 Lizenz

Dieses Projekt steht unter der **MIT-Lizenz**.
Freie Nutzung, Anpassung und Erweiterung ausdrücklich erlaubt.

---

## 🙌 Feedback & Beiträge

Feedback, Issues oder Ideen sind jederzeit willkommen.
Pull Requests gerne gesehen

---

**🎲 Viel Spaß beim Spielen – und beim Lesen des Codes. 🎲** 
