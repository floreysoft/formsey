/**
 * Built-in texts of the fields. Look them up with
 * `translate("formsey.<key>")`. Applications override single texts or add
 * languages with `registerMessages(locale, { formsey: { ... } })`. The errors of
 * inputs are texts of the browser, in its own language. `formsey.validity` with the
 * names of `ValidityState`, e.g. `patternMismatch`, replaces them.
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
      closeSearch: "Close search",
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
      imageUpload: {
        prompt: "Click to pick or drop a picture",
        replace: "Replace",
        remove: "Remove",
        broken: "The picture cannot be displayed"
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
      closeSearch: "Suche schließen",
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
      imageUpload: {
        prompt: "Klicken oder Bild hierher ziehen",
        replace: "Ersetzen",
        remove: "Entfernen",
        broken: "Das Bild kann nicht angezeigt werden"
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
  },
  es: {
    formsey: {
      required: "Rellene este campo",
      requiredCheck: "Marque esta casilla para continuar",
      requiredSelection: "Seleccione una opción",
      requiredRows: "Seleccione una opción en cada fila",
      invalidValue: "Introduzca un valor válido",
      other: "Otro",
      otherText: "Otro: especifique cuál",
      selectAll: "Seleccionar todo",
      search: "Buscar",
      closeSearch: "Cerrar la búsqueda",
      noResults: "Sin resultados",
      open: "Abrir",
      confirm: "Confirmar",
      cancel: "Cancelar",
      confirmQuestion: "¿Está seguro?",
      confirmAgain: "Haga clic de nuevo para confirmar",
      failed: "Algo ha salido mal. Inténtelo de nuevo",
      pickColor: "Elegir un color",
      unit: "Unidad",
      video: "Vídeo",
      iframe: "Página incrustada",
      resizeColumns: "Cambiar el ancho de las columnas",
      fullscreen: "Pantalla completa",
      exitFullscreen: "Salir de la pantalla completa",
      duration: {
        hours: "Horas",
        minutes: "Minutos",
        seconds: "Segundos"
      },
      timer: {
        start: "Iniciar el temporizador",
        pause: "Pausar el temporizador",
        rounded: "Tiempo redondeado"
      },
      upload: {
        prompt: "Haga clic para elegir un archivo o arrástrelo aquí",
        promptMultiple: "Haga clic para elegir archivos o arrástrelos aquí",
        remove: "Quitar {name}",
        wrongType: "{name}: este tipo de archivo no está permitido",
        tooLarge: "{name}: el archivo es mayor que {limit}",
        tooMany: "Se permiten como máximo {limit} archivos",
        failed: "{name}: no se ha podido leer el archivo",
        notUploaded: "{name}: no se ha podido subir el archivo",
        uploading: "Espere hasta que se hayan subido todos los archivos",
        progress: "Subiendo {name}",
        cancel: "Cancelar la subida de {name}"
      },
      imageUpload: {
        prompt: "Haga clic para elegir una imagen o arrástrela aquí",
        replace: "Reemplazar",
        remove: "Quitar",
        broken: "No se puede mostrar la imagen"
      },
      signature: {
        canvas: "Firma: dibuje con el ratón, un lápiz o el dedo",
        clear: "Borrar la firma"
      },
      repeating: {
        add: "Añadir entrada",
        remove: "Quitar la entrada {number}",
        move: "Mover la entrada {number}. Use las teclas de flecha arriba y abajo",
        entry: "Entrada {number}"
      },
      table: {
        add: "Añadir fila",
        remove: "Quitar la fila {number}",
        move: "Mover la fila {number}. Use las teclas de flecha arriba y abajo",
        selected: "Seleccionados: {count}",
        yes: "Sí",
        required: "Añada al menos una fila",
        selectAll: "Seleccionar todas las filas",
        selectRow: "Seleccionar la fila {number}",
        search: "Buscar en {column}",
        start: "Primera página",
        previous: "Página anterior",
        next: "Página siguiente",
        end: "Última página",
        confirm: "¿Realmente quiere ejecutar la acción *{action}* en *{count} registros*?"
      },
      icon: {
        choose: "Elegir un icono",
        remove: "Quitar el icono",
        failed: "No se han podido cargar los iconos",
        groups: "Grupos",
        recent: "Usados recientemente",
        general: "General",
        people: "Personas y comunicación",
        documents: "Documentos y texto",
        arrows: "Flechas",
        media: "Diseño y medios",
        technology: "Tecnología",
        business: "Compras, dinero y gráficos",
        travel: "Lugares, viajes y ocio",
        nature: "Naturaleza, tiempo y comida",
        symbols: "Letras, números y símbolos",
        brands: "Marcas"
      },
      records: {
        loading: "Cargando…",
        empty: "No hay entradas",
        failed: "No se han podido cargar las entradas",
        retry: "Reintentar"
      },
      tabs: {
        invalid: "contiene errores"
      },
      picker: {
        choose: "Elegir…",
        accept: "Seleccionar",
        folders: "Carpetas",
        remove: "Quitar {name}"
      },
      pages: {
        back: "Atrás",
        next: "Siguiente",
        done: "Listo",
        position: "Página {number} de {total}"
      },
      progress: {
        count: "{value} de {max}"
      },
      navigator: {
        fields: "{filled} de {total} campos rellenados",
        required: "{filled} de {total} campos obligatorios rellenados",
        errors: "Errores: {count}",
        noErrors: "Sin errores",
        previousRequired: "Campo obligatorio anterior",
        nextRequired: "Campo obligatorio siguiente",
        previousError: "Error anterior",
        nextError: "Error siguiente"
      },
      name: {
        prefix: "Tratamiento",
        givenName: "Nombre",
        additionalName: "Segundo nombre",
        familyName: "Apellidos",
        suffix: "Sufijo"
      },
      address: {
        addressLine1: "Dirección",
        addressLine2: "Dirección, línea 2",
        city: "Ciudad",
        postalCode: "Código postal",
        state: "Provincia",
        country: "País"
      }
    }
  },
  fr: {
    formsey: {
      required: "Veuillez remplir ce champ",
      requiredCheck: "Veuillez cocher cette case pour continuer",
      requiredSelection: "Veuillez sélectionner une option",
      requiredRows: "Veuillez sélectionner une option dans chaque ligne",
      invalidValue: "Veuillez saisir une valeur valide",
      other: "Autre",
      otherText: "Autre : veuillez préciser",
      selectAll: "Tout sélectionner",
      search: "Rechercher",
      closeSearch: "Fermer la recherche",
      noResults: "Aucun résultat",
      open: "Ouvrir",
      confirm: "Confirmer",
      cancel: "Annuler",
      confirmQuestion: "Êtes-vous sûr ?",
      confirmAgain: "Cliquez de nouveau pour confirmer",
      failed: "Une erreur s’est produite. Veuillez réessayer",
      pickColor: "Choisir une couleur",
      unit: "Unité",
      video: "Vidéo",
      iframe: "Page intégrée",
      resizeColumns: "Modifier la largeur des colonnes",
      fullscreen: "Plein écran",
      exitFullscreen: "Quitter le plein écran",
      duration: {
        hours: "Heures",
        minutes: "Minutes",
        seconds: "Secondes"
      },
      timer: {
        start: "Démarrer le minuteur",
        pause: "Mettre le minuteur en pause",
        rounded: "Temps arrondi"
      },
      upload: {
        prompt: "Cliquez pour choisir un fichier ou déposez-le ici",
        promptMultiple: "Cliquez pour choisir des fichiers ou déposez-les ici",
        remove: "Retirer {name}",
        wrongType: "{name} : ce type de fichier n’est pas accepté",
        tooLarge: "{name} : le fichier dépasse {limit}",
        tooMany: "{limit} fichiers au maximum sont autorisés",
        failed: "{name} : le fichier n’a pas pu être lu",
        notUploaded: "{name} : le fichier n’a pas pu être envoyé",
        uploading: "Veuillez attendre que tous les fichiers aient été envoyés",
        progress: "Envoi de {name}",
        cancel: "Annuler l’envoi de {name}"
      },
      imageUpload: {
        prompt: "Cliquez pour choisir une image ou déposez-la ici",
        replace: "Remplacer",
        remove: "Retirer",
        broken: "L’image ne peut pas être affichée"
      },
      signature: {
        canvas: "Signature : dessinez avec la souris, un stylet ou le doigt",
        clear: "Effacer la signature"
      },
      repeating: {
        add: "Ajouter une entrée",
        remove: "Supprimer l’entrée {number}",
        move: "Déplacer l’entrée {number}. Utilisez les flèches vers le haut et vers le bas",
        entry: "Entrée {number}"
      },
      table: {
        add: "Ajouter une ligne",
        remove: "Supprimer la ligne {number}",
        move: "Déplacer la ligne {number}. Utilisez les flèches vers le haut et vers le bas",
        selected: "Sélection : {count}",
        yes: "Oui",
        required: "Veuillez ajouter au moins une ligne",
        selectAll: "Sélectionner toutes les lignes",
        selectRow: "Sélectionner la ligne {number}",
        search: "Rechercher dans {column}",
        start: "Première page",
        previous: "Page précédente",
        next: "Page suivante",
        end: "Dernière page",
        confirm: "Voulez-vous vraiment exécuter l’action *{action}* sur *{count} enregistrements* ?"
      },
      icon: {
        choose: "Choisir une icône",
        remove: "Retirer l’icône",
        failed: "Les icônes n’ont pas pu être chargées",
        groups: "Groupes",
        recent: "Utilisées récemment",
        general: "Général",
        people: "Personnes et communication",
        documents: "Documents et texte",
        arrows: "Flèches",
        media: "Design et médias",
        technology: "Technologie",
        business: "Achats, argent et graphiques",
        travel: "Lieux, voyages et loisirs",
        nature: "Nature, météo et cuisine",
        symbols: "Lettres, chiffres et symboles",
        brands: "Marques"
      },
      records: {
        loading: "Chargement…",
        empty: "Aucune entrée",
        failed: "Les entrées n’ont pas pu être chargées",
        retry: "Réessayer"
      },
      tabs: {
        invalid: "contient des erreurs"
      },
      picker: {
        choose: "Choisir…",
        accept: "Sélectionner",
        folders: "Dossiers",
        remove: "Retirer {name}"
      },
      pages: {
        back: "Retour",
        next: "Suivant",
        done: "Terminé",
        position: "Page {number} sur {total}"
      },
      progress: {
        count: "{value} sur {max}"
      },
      navigator: {
        fields: "{filled} champs remplis sur {total}",
        required: "{filled} champs obligatoires remplis sur {total}",
        errors: "Erreurs : {count}",
        noErrors: "Aucune erreur",
        previousRequired: "Champ obligatoire précédent",
        nextRequired: "Champ obligatoire suivant",
        previousError: "Erreur précédente",
        nextError: "Erreur suivante"
      },
      name: {
        prefix: "Civilité",
        givenName: "Prénom",
        additionalName: "Deuxième prénom",
        familyName: "Nom de famille",
        suffix: "Suffixe"
      },
      address: {
        addressLine1: "Adresse",
        addressLine2: "Complément d’adresse",
        city: "Ville",
        postalCode: "Code postal",
        state: "Région",
        country: "Pays"
      }
    }
  },
  pt: {
    formsey: {
      required: "Preencha este campo",
      requiredCheck: "Marque esta caixa para continuar",
      requiredSelection: "Selecione uma opção",
      requiredRows: "Selecione uma opção em cada linha",
      invalidValue: "Insira um valor válido",
      other: "Outro",
      otherText: "Outro: especifique",
      selectAll: "Selecionar tudo",
      search: "Pesquisar",
      closeSearch: "Fechar a pesquisa",
      noResults: "Nenhum resultado",
      open: "Abrir",
      confirm: "Confirmar",
      cancel: "Cancelar",
      confirmQuestion: "Tem certeza?",
      confirmAgain: "Clique novamente para confirmar",
      failed: "Algo deu errado. Tente novamente",
      pickColor: "Escolher uma cor",
      unit: "Unidade",
      video: "Vídeo",
      iframe: "Página incorporada",
      resizeColumns: "Alterar a largura das colunas",
      fullscreen: "Tela cheia",
      exitFullscreen: "Sair da tela cheia",
      duration: {
        hours: "Horas",
        minutes: "Minutos",
        seconds: "Segundos"
      },
      timer: {
        start: "Iniciar o cronômetro",
        pause: "Pausar o cronômetro",
        rounded: "Tempo arredondado"
      },
      upload: {
        prompt: "Clique para escolher um arquivo ou arraste-o para cá",
        promptMultiple: "Clique para escolher arquivos ou arraste-os para cá",
        remove: "Remover {name}",
        wrongType: "{name}: este tipo de arquivo não é aceito",
        tooLarge: "{name}: o arquivo é maior que {limit}",
        tooMany: "São permitidos no máximo {limit} arquivos",
        failed: "{name}: não foi possível ler o arquivo",
        notUploaded: "{name}: não foi possível enviar o arquivo",
        uploading: "Aguarde até que todos os arquivos tenham sido enviados",
        progress: "Enviando {name}",
        cancel: "Cancelar o envio de {name}"
      },
      imageUpload: {
        prompt: "Clique para escolher uma imagem ou arraste-a para cá",
        replace: "Substituir",
        remove: "Remover",
        broken: "Não é possível exibir a imagem"
      },
      signature: {
        canvas: "Assinatura: desenhe com o mouse, uma caneta ou o dedo",
        clear: "Apagar a assinatura"
      },
      repeating: {
        add: "Adicionar entrada",
        remove: "Remover a entrada {number}",
        move: "Mover a entrada {number}. Use as setas para cima e para baixo",
        entry: "Entrada {number}"
      },
      table: {
        add: "Adicionar linha",
        remove: "Remover a linha {number}",
        move: "Mover a linha {number}. Use as setas para cima e para baixo",
        selected: "Selecionados: {count}",
        yes: "Sim",
        required: "Adicione pelo menos uma linha",
        selectAll: "Selecionar todas as linhas",
        selectRow: "Selecionar a linha {number}",
        search: "Pesquisar em {column}",
        start: "Primeira página",
        previous: "Página anterior",
        next: "Próxima página",
        end: "Última página",
        confirm: "Deseja realmente executar a ação *{action}* em *{count} registros*?"
      },
      icon: {
        choose: "Escolher um ícone",
        remove: "Remover o ícone",
        failed: "Não foi possível carregar os ícones",
        groups: "Grupos",
        recent: "Usados recentemente",
        general: "Geral",
        people: "Pessoas e comunicação",
        documents: "Documentos e texto",
        arrows: "Setas",
        media: "Design e mídia",
        technology: "Tecnologia",
        business: "Compras, dinheiro e gráficos",
        travel: "Lugares, viagens e lazer",
        nature: "Natureza, clima e comida",
        symbols: "Letras, números e símbolos",
        brands: "Marcas"
      },
      records: {
        loading: "Carregando…",
        empty: "Nenhuma entrada",
        failed: "Não foi possível carregar as entradas",
        retry: "Tentar novamente"
      },
      tabs: {
        invalid: "contém erros"
      },
      picker: {
        choose: "Escolher…",
        accept: "Selecionar",
        folders: "Pastas",
        remove: "Remover {name}"
      },
      pages: {
        back: "Voltar",
        next: "Próximo",
        done: "Concluir",
        position: "Página {number} de {total}"
      },
      progress: {
        count: "{value} de {max}"
      },
      navigator: {
        fields: "{filled} de {total} campos preenchidos",
        required: "{filled} de {total} campos obrigatórios preenchidos",
        errors: "Erros: {count}",
        noErrors: "Nenhum erro",
        previousRequired: "Campo obrigatório anterior",
        nextRequired: "Próximo campo obrigatório",
        previousError: "Erro anterior",
        nextError: "Próximo erro"
      },
      name: {
        prefix: "Tratamento",
        givenName: "Nome",
        additionalName: "Nome do meio",
        familyName: "Sobrenome",
        suffix: "Sufixo"
      },
      address: {
        addressLine1: "Endereço",
        addressLine2: "Complemento",
        city: "Cidade",
        postalCode: "CEP",
        state: "Estado",
        country: "País"
      }
    }
  }
}
