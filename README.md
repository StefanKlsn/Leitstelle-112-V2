# Leitstelle 112 – Version 2.0 Alpha

Dies ist ein neuer Entwicklungs- und Teststand. Während der Entwicklungsphase beginnt jede neue Version mit einem frischen Spielstand. Nach dem offiziellen Release müssen Updates die Spielstände erhalten.

## Enthaltene Alpha-Grundfunktionen
- Modernes responsives Leitstellen-Dashboard
- Organisationsauswahl beim Wachenbau (Feuerwehr, Rettungsdienst, Polizei)
- Erstes Fahrzeug beim Wachenbau, Fahrzeugpreis zusätzlich zu Baukosten
- Personal einstellen und automatisch einer Wache zuordnen
- Manuelle und automatische Einsatzerzeugung mit Pause/Intervall
- Simulierte Notrufannahme mit Rückfragen
- Einsatzdetails, Alarmierung, Fortschrittsanzeige und FMS-ähnliche Statusmeldungen
- ELOS, Sirenen und Erfahrungspunkte
- Browser-Audiosignale mit Stummschaltung
- PWA-Grundgerüst

## Noch nicht fertig / ausdrücklich nicht als implementiert ansehen
- Echte OSM-Karte und echtes Straßenrouting (aktuell nur schematische Testkarte)
- Fahrzeuganimation entlang realer Straßen
- Echte BOS-Funk-Sprachaufnahmen
- Persistente Cloud-Spielstände und Konten
- Vollständige AAO/Kurzwahl und Personalqualifikationen
- Wetter-/Verkehrs- und Bevölkerungssimulation
- Vollständige Schicht-, Arbeitsplatz- und Einsatzleiterlogik
- Originale ELO- und Sirenen-Bilddateien; in dieser Alpha werden Platzhalter verwendet
- Vollständige Dienstgrad-/Aufgaben-/Erfolgssysteme

Die Web-Audio-Töne werden erst nach einer Nutzerinteraktion vom Browser freigegeben. Das ist eine Browser-Sicherheitsvorgabe.

## GitHub Pages Veröffentlichung
Alle Dateien aus diesem Ordner in das Stammverzeichnis des Repositorys hochladen. Danach unter Settings → Pages die Quelle `Deploy from a branch`, Branch `main`, Ordner `/(root)` auswählen.
