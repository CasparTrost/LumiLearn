# Tolubi – Google Play: Store-Eintrag, Datensicherheit, Einstufung

Alles, was in der Play Console für **de.brozilla.tolubi** einzutragen ist, passend zum Code auf
`feature/android` (Stand 3. Dezember 2026). Die Schritte dazu: `store/RELEASE.md`.

## Store-Eintrag (Deutsch, Standardsprache de-DE)

**App-Name** (max. 30 Zeichen)

    Tolubi – Lernspiele für Kinder

**Kurzbeschreibung** (max. 80 Zeichen)

    Zahlen, Buchstaben, Formen und Gefühle: Lernspiele für Kinder bis 8 Jahre.

**Vollständige Beschreibung** (max. 4000 Zeichen)

    Tolubi ist ein kleines Küken, das mit deinem Kind lernt und spielt. In fünf Welten warten
    Lernspiele für Kinder bis 8 Jahre: Zahlen und Rechnen, Buchstaben und Laute, Formen und
    Knobeleien, Gefühle und ein Mal-Atelier.

    Was Tolubi ausmacht
    • Gesprochene Anleitungen: Tolubi erklärt jedes Spiel mit eigener Stimme, auch für Kinder,
      die noch nicht lesen können.
    • Spielen ohne Internet: Die ganze App steckt schon im Download.
    • Für mehrere Kinder: jedes Kind mit eigenem Tolubi, eigenen Sternen und eigenem Fortschritt.
    • Tolubis Kleiderschrank, Sticker und eine Tagesserie belohnen das Dranbleiben.
    • Mal-Atelier: Bilder ausmalen, an die Wand hängen, speichern oder drucken.

    Für Eltern
    • Keine Werbung, kein Tracking, keine Analyse-Dienste, kein Konto.
    • Alles, was Tolubi über dein Kind speichert, bleibt auf dem Gerät.
    • Elternbereich hinter einem Elterntor (Rechenaufgabe oder eigene PIN): Spielzeit-Grenze,
      Lautstärke, Spiele ausblenden, Lernbericht und Sicherung.

    Kostenlos und Vollversion
    Fünf Spiele sind dauerhaft kostenlos, eins aus jeder Welt. Die Vollversion öffnet alle
    Spiele für alle Kinder auf dem Gerät: ein einmaliger Kauf im Elternbereich über Google Play,
    kein Abo. Mit „Kauf wiederherstellen“ wird sie auf weiteren Android-Geräten mit demselben
    Google-Konto freigeschaltet, mit dem angezeigten Code auf bis zu drei Geräten.

    Datenschutz: https://tolubi.com/datenschutz.html

(Zeichen geprüft: Titel 30, Kurzbeschreibung 74, Beschreibung unter 1400.)

**Kategorie:** Lernen (Education). **Tags:** Lernspiele, Kinder.
**Kontakt-E-Mail:** info@brozillattv.de. **Website:** https://tolubi.com
**Datenschutzerklärung (URL):** https://tolubi.com/datenschutz.html

**Grafiken**
- App-Symbol 512 × 512: `store/play-icon-512.png` (das Küken aus `public/icons/icon-512.png`).
- Vorzeigegrafik 1024 × 500 und mindestens zwei Telefon-Screenshots (und für „Für Tablets
  geeignet“ je zwei 7"- und 10"-Screenshots): fehlen noch, siehe RELEASE.md. Die Bilder im
  Ordner `work/tolubi-android-screenshots` sind Arbeitsbilder aus dem Browser, keine
  Store-Screenshots.

## Preis und In-App-Produkt

- App: **kostenlos**.
- In-App-Produkt (Einmalkauf, „nicht verbrauchbar“): ID **`tolubi_vollversion`**,
  Name „Tolubi Vollversion“, Beschreibung „Alle Spiele für alle Kinder auf diesem Gerät“,
  Preis **9,99 €** (Deutschland, inkl. MwSt.; die anderen Länder rechnet Play um).
  Die ID steht in `src/lib/fullVersionConfig.js` (`playProductId`) und im Lizenzdienst
  (training-optimizer `functions/lib/tolubiLicense.js`, `PLAY_PRODUCT_ID`); beide müssen gleich
  bleiben.

## Zielgruppe und Inhalte (Families-Richtlinie)

- **Zielgruppe:** 5 und jünger, 6–8. (Nur Kinder: Tolubi wird nicht für Ältere beworben.)
  Damit gilt die Families-Richtlinie, und die App muss den Anforderungen für Kinder entsprechen.
- **Werbung:** Nein, die App enthält keine Werbung. Kein Werbe-SDK im Build.
- **Anzeige-ID (Advertising ID):** Nein. Kein Code und keine Bibliothek fragt sie ab; der
  zusammengeführte Manifest enthält keine `AD_ID`-Berechtigung.
- **SDKs:** Capacitor 9 (Laufzeit der App), `@capgo/native-purchases` 9.0.0 (Google Play
  Billing Library 9.1.0), AndroidX. Keine Analyse-, Absturz- oder Werbe-SDKs, kein Firebase in
  der App. Die Play Billing Library ist ein Google-SDK für Käufe.
- **Käufe:** nur im Elternbereich, hinter dem Elterntor (`ParentGate.jsx`). Das Kind sieht
  keine Preise. Keine Käufe auf Kinderbildschirmen, keine Kaufaufforderungen in Spielen.
- **Links nach draußen:** Impressum, Datenschutz und AGB sind Seiten in der App. „Vertrag
  widerrufen“ steht nur im Elternbereich (nicht in den USA) und öffnet das Formular auf
  tolubi.com im Browser. Es gibt keinen Link zu sozialen Netzen und keine Teilen-Funktion.
- **Lehrer-geprüft („Teacher Approved“):** optional, wird von Google vergeben, nicht beantragbar.

## Inhaltseinstufung (IARC-Fragebogen)

Kategorie „Spiel“ bzw. „Bildung“ je nach Fragebogenversion; alle Fragen mit **Nein**:
keine Gewalt, keine Angst-Inhalte, keine Sexualität, keine Schimpfwörter, keine Drogen, kein
Glücksspiel und keine simulierten Glücksspiele, keine Nutzerinteraktion (kein Chat, keine
geteilten Inhalte), kein Teilen des Standorts, keine digitalen Käufe für Kinder (der Kauf liegt
hinter dem Elterntor; die Frage „Bietet die App digitale Käufe an?“ trotzdem mit **Ja**
beantworten). Erwartet: USK 0 / PEGI 3 / „Everyone“.

## Datensicherheit (Data safety)

Grundlage: was die App wirklich sendet (`src/lib/fullVersion.js`, `src/lib/playBilling.js`) und
was der Lizenzdienst speichert (training-optimizer `functions/lib/tolubiLicense.js`).

**Erhebt oder teilt die App Daten der Nutzer?** Ja (nur beim Kauf und bei der Code-Prüfung
der Vollversion).

**Werden alle Daten bei der Übertragung verschlüsselt?** Ja (nur HTTPS zu
`https://tolubi.com/api/licenses`, Klartext-Verkehr ist ab Android 9 gesperrt und die App
spricht keine andere Adresse an).

**Können Nutzer das Löschen ihrer Daten beantragen?** Ja: per E-Mail an info@brozillattv.de;
die Daten auf dem Gerät löschen Eltern selbst („Alle Daten auf diesem Gerät löschen“,
Deinstallieren).

**Konten:** Die App hat keine Konten. Play-Frage „Kann man in der App ein Konto erstellen?“ →
**Nein**. Daher ist keine URL zum Löschen eines Kontos nötig.

| Datentyp (Play) | Erhoben | Geteilt | Zweck | Optional? | Woher im Code |
| --- | --- | --- | --- | --- | --- |
| Finanzinformationen → Kaufverlauf | Ja | Nein | App-Funktionalität (Vollversion freischalten) | Ja (nur wer kauft) | `/play`: Googles Bestellnummer, Kaufzeit, Status, ob Testkauf, Prüfwert des Kauf-Tokens |
| App-Aktivitäten / Sonstige Aktionen | Nein | – | – | – | – |
| Geräte- oder andere IDs | Ja | Nein | App-Funktionalität | Ja (nur mit Vollversion) | eine vom Lizenzdienst zufällig vergebene Freischalt-Kennung je Gerät (kein Android- oder Werbe-ID); dazu Hersteller und Modell des Geräts beim Play-Kauf, damit eine Neuinstallation ihren Platz behält |
| Persönliche Daten (Name, E-Mail, Adresse) | Nein (Android) | – | – | – | Beim Play-Kauf erhalten wir keine E-Mail-Adresse |
| Standort, Kontakte, Fotos/Videos, Audio, Nachrichten, Kalender, Gesundheit, Web-Verlauf | Nein | – | – | – | Ein eigenes Foto im Mal-Atelier wird auf dem Gerät umgerechnet und nicht übertragen |
| Absturzberichte / Diagnose | Nein | – | – | – | kein Crash-SDK |

Hinweise zum Formular:
- „Geteilt“ = an Dritte weitergegeben. Google Cloud (Lizenzdienst) und Hetzner (Proxy) sind
  Auftragsverarbeiter, das zählt laut Play nicht als Teilen.
- Die Zahlungsdaten verarbeitet Google selbst; sie erreichen die App nicht.
- Ohne Kauf sendet die App nichts (auch keine Code-Prüfung).
- Der Freischaltcode selbst liegt auf dem Gerät; der Dienst speichert ihn nur als Prüfwert und
  für Play-Käufe verschlüsselt mit dem Kauf-Token (Datenschutzerklärung Abschnitt 7 und 8).

## Berechtigungen (aus dem gebauten Manifest)

`INTERNET` (Kauf und Code-Prüfung), `com.android.vending.BILLING` und `ACCESS_NETWORK_STATE`
(beide aus der Play Billing Library), `de.brozilla.tolubi.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`
(AndroidX, nur innerhalb der App). Keine Kamera, kein Mikrofon, kein Standort, kein Speicher,
keine Anzeige-ID. `allowBackup="false"`.
