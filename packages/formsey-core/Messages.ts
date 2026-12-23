/**
 * Built-in texts of the fields. Look them up with
 * `translate("formsey.<key>")`. Applications override single texts or add
 * languages with `registerMessages(locale, { formsey: { ... } })`.
 */
export const MESSAGES: { [locale: string]: { formsey: { [key: string]: any } } } = {
  en: {
    formsey: {
      required: "Please fill out this field",
      requiredCheck: "Please check this box to continue",
      requiredSelection: "Please select an option",
      requiredRows: "Please select an option in each row",
      invalidValue: "Please enter a valid value",
      other: "Other",
      otherText: "Other: please specify",
      selectAll: "Select all",
      search: "Search",
      noResults: "No matches",
      open: "Open",
      confirm: "Confirm",
      cancel: "Cancel",
      confirmQuestion: "Are you sure?",
      confirmAgain: "Click again to confirm",
      failed: "Something went wrong. Please try again",
      pickColor: "Pick a color",
      unit: "Unit",
      video: "Video",
      iframe: "Embedded page",
      resizeColumns: "Change the width of the columns",
      fullscreen: "Full screen",
      exitFullscreen: "Exit full screen",
      duration: {
        hours: "Hours",
        minutes: "Minutes",
        seconds: "Seconds"
      },
      timer: {
        start: "Start timer",
        pause: "Pause timer",
        rounded: "Rounded time"
      },
      upload: {
        prompt: "Click to pick or drop a file",
        promptMultiple: "Click to pick or drop files",
        remove: "Remove {name}",
        wrongType: "{name}: this file type is not accepted",
        tooLarge: "{name}: the file is larger than {limit}",
        tooMany: "No more than {limit} files are allowed",
        failed: "{name}: the file could not be read",
        notUploaded: "{name}: the file could not be uploaded",
        uploading: "Please wait until all files have been uploaded",
        progress: "Uploading {name}",
        cancel: "Cancel the upload of {name}"
      },
      signature: {
        canvas: "Signature: draw with the mouse, a pen or a finger",
        clear: "Clear signature"
      },
      repeating: {
        add: "Add entry",
        remove: "Remove entry {number}",
        move: "Move entry {number}. Use the up and down arrow keys",
        entry: "Entry {number}"
      },
      table: {
        add: "Add row",
        remove: "Remove row {number}",
        move: "Move row {number}. Use the up and down arrow keys",
        selected: "{count} selected",
        yes: "Yes",
        required: "Please add at least one row",
        selectAll: "Select all rows",
        selectRow: "Select row {number}",
        search: "Search in {column}",
        start: "First page",
        previous: "Previous page",
        next: "Next page",
        end: "Last page",
        confirm: "Do you really want to perform the selected action *{action}* on *{count} records*?"
      },
      icon: {
        choose: "Choose an icon",
        remove: "Remove the icon",
        failed: "The icons could not be loaded",
        groups: "Groups",
        recent: "Recently used",
        general: "General",
        people: "People and communication",
        documents: "Documents and text",
        arrows: "Arrows",
        media: "Design and media",
        technology: "Technology",
        business: "Shopping, money and charts",
        travel: "Places, travel and leisure",
        nature: "Nature, weather and food",
        symbols: "Letters, numbers and symbols",
        brands: "Brands"
      },
      records: {
        loading: "Loading…",
        empty: "No entries",
        failed: "The entries could not be loaded",
        retry: "Try again"
      },
      tabs: {
        invalid: "contains errors"
      },
      picker: {
        choose: "Choose…",
        accept: "Select",
        folders: "Folders",
        remove: "Remove {name}"
      },
      pages: {
        back: "Back",
        next: "Next",
        done: "Done",
        position: "Page {number} of {total}"
      },
      progress: {
        count: "{value} of {max}"
      },
      navigator: {
        fields: "{filled} of {total} fields filled",
        required: "{filled} of {total} required fields filled",
        errors: "Errors: {count}",
        noErrors: "No errors",
        previousRequired: "Previous required field",
        nextRequired: "Next required field",
        previousError: "Previous error",
        nextError: "Next error"
      },
      name: {
        prefix: "Prefix",
        givenName: "Given name",
        additionalName: "Additional name",
        familyName: "Family name",
        suffix: "Suffix"
      },
      address: {
        addressLine1: "Address",
        addressLine2: "Address line 2",
        city: "City",
        postalCode: "Postal code",
        state: "State",
        country: "Country"
      }
    }
  },
  de: {
    formsey: {
      required: "Bitte füllen Sie dieses Feld aus",
      requiredCheck: "Bitte setzen Sie das Häkchen, um fortzufahren",
      requiredSelection: "Bitte wählen Sie eine Option aus",
      requiredRows: "Bitte wählen Sie in jeder Zeile eine Option aus",
      invalidValue: "Bitte geben Sie einen gültigen Wert ein",
      other: "Andere",
      otherText: "Andere: bitte angeben",
      selectAll: "Alle auswählen",
      search: "Suchen",
      noResults: "Keine Treffer",
      open: "Öffnen",
      confirm: "Bestätigen",
      cancel: "Abbrechen",
      confirmQuestion: "Sind Sie sicher?",
      confirmAgain: "Zum Bestätigen noch einmal klicken",
      failed: "Das hat nicht funktioniert. Bitte versuchen Sie es noch einmal",
      pickColor: "Farbe auswählen",
      unit: "Einheit",
      video: "Video",
      iframe: "Eingebettete Seite",
      resizeColumns: "Breite der Spalten ändern",
      fullscreen: "Vollbild",
      exitFullscreen: "Vollbild beenden",
      duration: {
        hours: "Stunden",
        minutes: "Minuten",
        seconds: "Sekunden"
      },
      timer: {
        start: "Timer starten",
        pause: "Timer anhalten",
        rounded: "Gerundete Zeit"
      },
      upload: {
        prompt: "Klicken oder Datei hierher ziehen",
        promptMultiple: "Klicken oder Dateien hierher ziehen",
        remove: "{name} entfernen",
        wrongType: "{name}: Dieser Dateityp ist nicht erlaubt",
        tooLarge: "{name}: Die Datei ist größer als {limit}",
        tooMany: "Es sind höchstens {limit} Dateien erlaubt",
        failed: "{name}: Die Datei konnte nicht gelesen werden",
        notUploaded: "{name}: Die Datei konnte nicht hochgeladen werden",
        uploading: "Bitte warten, bis alle Dateien hochgeladen sind",
        progress: "{name} wird hochgeladen",
        cancel: "Hochladen von {name} abbrechen"
      },
      signature: {
        canvas: "Unterschrift: mit Maus, Stift oder Finger zeichnen",
        clear: "Unterschrift löschen"
      },
      repeating: {
        add: "Eintrag hinzufügen",
        remove: "Eintrag {number} entfernen",
        move: "Eintrag {number} verschieben. Verwenden Sie die Pfeiltasten nach oben und unten",
        entry: "Eintrag {number}"
      },
      table: {
        add: "Zeile hinzufügen",
        remove: "Zeile {number} entfernen",
        move: "Zeile {number} verschieben. Verwenden Sie die Pfeiltasten nach oben und unten",
        selected: "{count} ausgewählt",
        yes: "Ja",
        required: "Bitte fügen Sie mindestens eine Zeile hinzu",
        selectAll: "Alle Zeilen auswählen",
        selectRow: "Zeile {number} auswählen",
        search: "In {column} suchen",
        start: "Erste Seite",
        previous: "Vorherige Seite",
        next: "Nächste Seite",
        end: "Letzte Seite",
        confirm: "Möchten Sie die Aktion *{action}* wirklich für *{count} Datensätze* ausführen?"
      },
      icon: {
        choose: "Symbol auswählen",
        remove: "Symbol entfernen",
        failed: "Die Symbole konnten nicht geladen werden",
        groups: "Gruppen",
        recent: "Zuletzt verwendet",
        general: "Allgemein",
        people: "Menschen und Kommunikation",
        documents: "Dokumente und Text",
        arrows: "Pfeile",
        media: "Gestaltung und Medien",
        technology: "Technik",
        business: "Einkaufen, Geld und Diagramme",
        travel: "Orte, Reisen und Freizeit",
        nature: "Natur, Wetter und Essen",
        symbols: "Buchstaben, Zahlen und Zeichen",
        brands: "Marken"
      },
      records: {
        loading: "Wird geladen…",
        empty: "Keine Einträge",
        failed: "Die Einträge konnten nicht geladen werden",
        retry: "Erneut versuchen"
      },
      tabs: {
        invalid: "enthält Fehler"
      },
      picker: {
        choose: "Auswählen…",
        accept: "Auswählen",
        folders: "Ordner",
        remove: "{name} entfernen"
      },
      pages: {
        back: "Zurück",
        next: "Weiter",
        done: "Fertig",
        position: "Seite {number} von {total}"
      },
      progress: {
        count: "{value} von {max}"
      },
      navigator: {
        fields: "{filled} von {total} Feldern ausgefüllt",
        required: "{filled} von {total} Pflichtfeldern ausgefüllt",
        errors: "Fehler: {count}",
        noErrors: "Keine Fehler",
        previousRequired: "Vorheriges Pflichtfeld",
        nextRequired: "Nächstes Pflichtfeld",
        previousError: "Vorheriger Fehler",
        nextError: "Nächster Fehler"
      },
      name: {
        prefix: "Titel",
        givenName: "Vorname",
        additionalName: "Weiterer Vorname",
        familyName: "Nachname",
        suffix: "Namenszusatz"
      },
      address: {
        addressLine1: "Adresse",
        addressLine2: "Adresszusatz",
        city: "Ort",
        postalCode: "Postleitzahl",
        state: "Bundesland",
        country: "Land"
      }
    }
  }
}
