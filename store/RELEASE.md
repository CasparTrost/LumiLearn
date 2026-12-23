# Tolubi für Android – Checkliste für die Veröffentlichung auf Google Play

Für den Inhaber. Reihenfolge einhalten; jeder Schritt sagt, wo er passiert. Texte und
Formular-Antworten: `store/LISTING.md`.

## 0. Was es schon gibt

- Android-Projekt `android/` (Capacitor 9, App-ID **de.brozilla.tolubi**, Name „Tolubi“,
  minSdk 26 = Android 8, targetSdk 37). Die Web-App steckt gebaut in der App
  (`dist-android` → `android/app/src/main/assets/public`); es wird nichts von einem Server
  geladen.
- Upload-Schlüssel (nicht im Repository): `work\keys\tolubi-upload.p12`, Passwörter in
  `work\keys\tolubi-upload.properties` (beide außerhalb jedes Repos). SHA-256 des Zertifikats:
  `2D:BF:D6:23:AD:FA:0A:3C:E2:17:25:CF:D3:1F:AD:14:17:63:9A:5A:80:50:BD:BA:52:47:09:48:57:E0:B4:1A`.
  **Beide Dateien sofort offline sichern** (z. B. USB-Stick + Passwortmanager). Ohne sie kann
  kein Update hochgeladen werden (dann nur Schlüssel-Reset über den Play-Support).
- Der Lizenzdienst kann Play-Käufe prüfen: training-optimizer, Branch
  `feature/tolubi-play-billing` (Route `…/api/licenses/play`). **Noch nicht deployt.**

## 1. Bauen (jedes Release)

```powershell
# einmal: JDK 21 und Android SDK (ANDROID_HOME) vorhanden
npm ci
$env:TOLUBI_UPLOAD_PROPERTIES = "<Pfad>\work\keys\tolubi-upload.properties"
npm run android:bundle
```

`npm run android:bundle` baut die Web-App im Android-Modus (`vite build --mode android`),
kopiert sie ins Projekt (`cap sync android`), baut mit Gradle das signierte
`android/app/build/outputs/bundle/release/app-release.aab` und prüft: signiert mit dem
Upload-Schlüssel, Paket `de.brozilla.tolubi`, die App im Bundle ist der Android-Build (kein
Stripe). Vor jedem neuen Upload in `android/app/build.gradle` **versionCode um 1 erhöhen**
(und versionName anpassen).

Auf Windows mit langen Pfaden: das Repository über ein kurzes Laufwerk bauen
(`subst T: <Ordner>`), sonst scheitern Python/Gradle an der 260-Zeichen-Grenze.

## 2. Play Console: App anlegen

1. Entwicklerkonto (Organisation „Caspar Trost & Tim Josse GbR – Brozilla“; D-U-N-S-Nummer und
   Identitätsprüfung, falls noch nicht erledigt). Kostet einmalig 25 US-$ – nur falls noch kein
   Konto besteht (Brozlab nutzt vermutlich dasselbe).
2. „App erstellen“: Name „Tolubi – Lernspiele für Kinder“, Standardsprache Deutsch, **App**,
   **Kostenlos**, Erklärungen (Richtlinien, US-Exportgesetze) bestätigen.
3. **Play App Signing** aktiv lassen (Standard). Das erste hochgeladene AAB legt den
   Upload-Schlüssel fest (siehe 0.).

## 3. App-Inhalte (Richtlinien-Formulare)

Alle Antworten in `store/LISTING.md`:
1. Datenschutzerklärung: `https://tolubi.com/datenschutz.html` (Abschnitt 8 beschreibt die
   Android-App; **die Seite muss mit diesem Stand auf tolubi.com live sein**, bevor die App
   eingereicht wird).
2. App-Zugriff: „Alle Funktionen ohne besondere Zugangsdaten verfügbar“ (Elterntor ist eine
   Rechenaufgabe; für die Prüfer im Hinweis erwähnen: „Elternbereich: Zahnrad oben rechts,
   Rechenaufgabe lösen“).
3. Werbung: **Nein**.
4. Inhaltseinstufung: IARC-Fragebogen (LISTING.md).
5. Zielgruppe: **5 und jünger, 6–8**; Families-Richtlinie bestätigen; „Für Kinder ansprechend“ ja.
6. Datensicherheit: Tabelle aus LISTING.md.
7. Behördliche Apps / Finanzfunktionen / Gesundheit: Nein. Nachrichten-App: Nein.
8. Konto löschen: die App hat keine Konten (Frage „Konten erstellen?“ → Nein).

## 4. In-App-Produkt anlegen

Monetarisieren → Produkte → **In-App-Produkte** (Einmalkäufe):
- Produkt-ID **`tolubi_vollversion`** (exakt so; nicht änderbar),
- Name „Tolubi Vollversion“, Beschreibung „Alle Spiele für alle Kinder auf diesem Gerät“,
- Preis **9,99 €** (inkl. MwSt.) für Deutschland, andere Länder automatisch,
- aktivieren.
Ein Händlerkonto (Zahlungsprofil) muss dafür in der Play Console eingerichtet sein
(Bankverbindung, Steuerangaben) – macht der Inhaber selbst.

## 5. Lizenzdienst für Play freischalten (training-optimizer)

1. Branch `feature/tolubi-play-billing` prüfen und nach `main` mergen (Pull Request).
2. **Service-Konto:** Das Secret `GOOGLE_PLAY_SA_JSON` existiert schon (Brozlab). In der Play
   Console → Nutzer und Berechtigungen dem **selben Service-Konto** Zugriff auf die App
   **Tolubi** geben, mit „Finanzdaten ansehen“ und „Bestellungen und Abos verwalten“.
   (Liegt Tolubi in einem anderen Entwicklerkonto als Brozlab: dort einladen. Bis die
   Berechtigung greift, antwortet `/play` mit 503 und die App sagt „gerade nicht prüfbar“.)
3. Deployen (Inhaber): `firebase deploy --only functions:tolubiLicenses` (die Funktion nennt
   jetzt das Secret `GOOGLE_PLAY_SA_JSON`) und die Firestore-Regeln
   (`firebase deploy --only firestore:rules`, neue gesperrte Sammlung `tolubiPlayPurchases`).
4. nginx auf tolubi.com: der bestehende Block `location /api/licenses/` leitet `/play` schon
   mit weiter; nichts zu ändern. Die App ruft `https://tolubi.com/api/licenses/play` über
   Capacitors natives HTTP (kein CORS nötig).
5. Play-Erstattungen: Der Dienst sperrt den Code, sobald ein Gerät den Kauf neu prüft (etwa
   monatlich) oder „Kauf wiederherstellen“ wählt und Google „storniert“ meldet. Eine sofortige
   Sperre bei Erstattung bräuchte Echtzeit-Benachrichtigungen (RTDN) – optional, nicht gebaut.

## 6. Testen vor dem Release

1. AAB in den Track **Interner Test** hochladen, eigene Google-Konten als Tester eintragen.
2. Unter Einrichtung → Lizenztests dieselben Konten als **Lizenztester** eintragen (Testkäufe
   ohne Belastung).
3. Auf einem echten Android-Gerät aus dem Test-Link installieren und prüfen:
   - Start ohne Internet: alle freien Spiele, Ton und Sprache, Schlösser an den anderen.
   - Elternbereich → Elterntor → „Mit Google Play kaufen“ → Testkauf → alle Spiele offen,
     Code wird angezeigt.
   - In der Play Console unter Bestellungen: der Kauf ist **bestätigt** (acknowledged); sonst
     erstattet Google nach drei Tagen.
   - App deinstallieren, neu installieren → „Kauf wiederherstellen“ → wieder offen.
   - Testkauf in der Console erstatten → nach „Kauf wiederherstellen“ ist die Vollversion weg.
   - Mal-Atelier: Bild speichern (Android-Dialog „Speichern unter“), drucken (Android-Druckdienst).
   - Elternbereich: Sicherung speichern und laden.
4. Dann **Geschlossener Test** (für neue private Entwicklerkonten verlangt Google 12 Tester über
   14 Tage) und danach **Produktion**.

## 7. Store-Eintrag

Texte aus LISTING.md eintragen. Noch zu erstellen (nicht im Repository):
- Vorzeigegrafik 1024 × 500 px,
- mindestens 2 Telefon-Screenshots (z. B. 1080 × 1920) und, für Tablets, je 2 Screenshots 7"
  und 10" – am besten vom internen Testgerät (keine Kinderfotos, keine echten Namen).
- App-Symbol 512 × 512: `store/play-icon-512.png`.

## 8. Rechtliches vor dem ersten Verkauf (Anwalt)

- AGB § 1 „Kauf in der Android-App“: Google Commerce Limited als Verkäufer, Abschnitte 3, 4, 5
  und 7 gelten nicht für Play-Käufe. **Von einem Anwalt prüfen lassen**, insbesondere: ob
  Gewährleistung (§§ 327 ff. BGB) und Aktualisierungspflicht gegenüber Play-Käufern bei uns
  oder bei Google liegen, und ob der Hinweis zur Erstattung so genügt.
- Datenschutzerklärung Abschnitt 8 (neu): mit dem Anwalt durchgehen; bei der Gelegenheit die
  Angabe zu Googles Statistiken/Absturzberichten in der Play Console abgleichen.
- `functions/lib/tolubiTerms.js` (training-optimizer) ist die wortgleiche Kopie der AGB für die
  Bestätigungs-E-Mail der Web-Käufe und wurde mitgeändert. Jede weitere Änderung an
  `public/agb.html` dort ebenfalls nachziehen.
- Die Telefonnummer fehlt weiterhin in AGB, Impressum und Bestätigungs-E-Mail (bestehender
  offener Punkt).

## USA

In den USA (Land des Google-Play-Kontos, `src/lib/storeRegion.js`) verhält sich die App anders:

- Sie schickt nichts an unseren Server. Den Kauf prüft sie nur mit Google Play auf dem Gerät und
  bestätigt ihn dort selbst. Es gibt keinen Code und keine Zählung der Geräte.
- Vor dem Kauf fragt sie Google Play nach dem Alter des Kontos, wo ein Gesetz das verlangt
  (Play Age Signals, `src/lib/ageSignals.js`, `TolubiAgePlugin.java`). Die Antwort wird nicht
  gespeichert und nicht verschickt.
- Die Tagesserie wird nicht gezeigt (`src/lib/dayStreak.js`).
- „Vertrag widerrufen“ entfällt. In allen anderen Ländern öffnet der Link im Elternbereich das
  Formular auf tolubi.com im Browser.

Neue Version der Bibliothek `age-signals`: die Zahlenwerte in `ageSignals.js` gegen Googles Klassen
prüfen (`javap -constants`), sie stehen dort als Zahlen.
