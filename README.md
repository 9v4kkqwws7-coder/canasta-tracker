# Canasta Tracker 2.0

Deutschsprachige Offline-Web-App für Familien. Start über GitHub Pages oder lokal mit
`python3 -m http.server 8000` unter http://localhost:8000. Kein Build erforderlich.
Für die Installation auf dem iPhone in Safari „Teilen“ und „Zum Home-Bildschirm“ wählen.

## Umstieg

Vor dem Update die JSON-Datei der bisherigen Version exportieren. Alle alten Tabs und
installierten App-Fenster schließen, dann erneut öffnen. Die Version steht oben rechts.
Auf demselben Ursprung und im selben Browserprofil nutzt die App den bisherigen
Speicherschlüssel. Bei einem Wechsel unter Optionen importieren. Alte Partien bleiben MU / AS.
Zum Testen eine separate Browserumgebung und eine Kopie des Exports verwenden.

## Spielen

Das Ziel liegt bei 5.000 Punkten. Die eingegebenen Punkte sind Endwerte pro Runde.
Rote Dreien werden separat gezählt. Vor Runde 1 können die Teams geändert werden.
Ein Plus trennt Namen, z. B. Anna + Tom. Für die persönliche Bilanz Namen einheitlich schreiben.
Die Reihenfolge innerhalb eines Teams ist für die Statistik egal. Frühere Kürzel zählen als eigene Profile.
Die Rundennummer öffnet die Korrektur. Ergebnisse lassen sich als PNG teilen oder herunterladen.

Für die Bilanz zählen nur beendete Spiele. Der lokale Abschlusstag bestimmt den Spielabend.
Die meisten Siege entscheiden den Tag, bei Gleichstand gibt es keinen Tagessieg.
Ein Remis zählt als Spiel ohne Sieg. Die Serie zählt aufeinanderfolgende Siege bei eigenen Einsätzen.

## Daten und Abgleich

Die zehn letzten lokalen Sicherungen liegen im selben Browser. Regelmäßig extern exportieren.
Import, Wiederherstellung und lokales Zurücksetzen trennen den Abgleich. Der Export enthält keine Zugangsdaten.
Ein geschützter HTTPS-Worker muss GET /state mit einem JSON-Objekt mit Feld state
(anfangs null) und PUT /state mit dem Spielstand als JSON unterstützen. Beide verwenden X-Canasta-Key.
Zugangsdaten liegen lokal im Browser. Keine Schlüssel oder Spielstände ins öffentliche Repository einchecken.

Die App vergleicht vor dem Schreiben mit dem letzten gemeinsamen Stand. Bei abweichenden Änderungen
auf beiden Seiten unter Optionen manuell entscheiden. Vorher beide Geräte exportieren.
Es gibt keine automatische Zusammenführung. Ein leerer Stand wird nie hochgeladen.
Zeitgleiche Schreibzugriffe zwischen Lesen und Schreiben kann nur ein Worker mit atomarer Versionsprüfung
vollständig verhindern. Daher jeweils auf einem Gerät erfassen und vor dem Wechsel abgleichen.

## Änderungen und Tests

2.0 vereint die mobile Eingabe und Statistik ohne patch.js, ergänzt Teamprofile, Verlauf,
Zeitraumfilter, Tagesbilanz, Rekorde, PNG, lokale Sicherungen und einen Cache nur für App-Dateien.
Bei Änderungen der App-Dateien die Cache-Version in sw.js erhöhen.
Tests mit Node ab 20 über `node --test test.js`.
