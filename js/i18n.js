// Internacionalización ES / EN (EE.UU.) para Proyecto Glaucostegus
// Mantiene los valores canónicos en español al guardar/exportar Excel para consistencia científica.

const LANG_KEY = 'glaucostegus_lang_v1';

const DICT = {
  es: {
    regionTag: 'Cádiz · Huelva · Portugal',
    navForm: 'Reportar',
    navMap: 'Mapa',
    navAdmin: 'Admin',
    heroIucn: 'En Peligro Crítico · UICN',
    heroCitizen: 'Ciencia Ciudadana · Sin registro',
    heroTitle: 'PROYECTO GLAUCOSTEGUS',
    heroSub: 'Registra tu avistamiento de Pez Guitarra Gigante en menos de 1 minuto',
    heroDesc:
      'Tu observación de <em>Glaucostegus cemiculus</em> ayuda a mapear zonas de cría y supervivencia en el Golfo de Cádiz. <strong>La telemetría de viento y marea se calcula automáticamente</strong> desde tu ubicación y hora.',
    statRecords: 'REGISTROS',
    statRecordsSub: 'en base de datos',
    statSpecimens: 'EJEMPLARES',
    statSpecimensSub: 'documentados',
    statSurvival: 'SUPERVIVENCIA',
    statSurvivalSub: 'devueltos / vivos',
    statCoast: 'LITORAL',
    statCoastSub: 'municipios CA · HU · PT',

    p0Kicker: 'PROTOCOLO 01 · DATOS DEL OBSERVADOR',
    p0Title: 'Tus datos de contacto',
    btnSwitchUser: '👤 Cambiar usuario',
    btnDoneObserver: '✓ Listo',
    p0Sub: 'Necesarios para poder validar el avistamiento o contactar contigo si hace falta algún detalle científico.',
    lblNombreReq: 'Nombre',
    lblTelefonoReq: 'Teléfono de contacto',
    lblEmailReq: 'Correo electrónico',
    phEmail: 'tu@correo.com',
    privacyDisclaimer:
      '<strong>Uso exclusivamente científico:</strong> tus datos de contacto solo se utilizarán para verificar o ampliar este registro dentro del estudio de conservación de <em>Glaucostegus cemiculus</em>. Nunca se compartirán con terceros ni se usarán con ningún otro fin.',

    p1Kicker: 'PROTOCOLO 02 · GEOLOCALIZACIÓN Y FECHA',
    p1Title: '¿Cuándo y dónde ocurrió el avistamiento?',
    p1Sub: 'Pulsa GPS para capturar coordenadas exactas y hora del móvil, o selecciona la localidad costera.',
    gpsBtn: 'Usar mi ubicación GPS y hora actual',
    lblFecha: 'Fecha',
    lblHora: 'Hora aprox.',
    lblProvincia: 'Provincia / País',
    lblLocalidad: 'Localidad',
    lblPlaya: 'Nombre de la playa',
    phPlayaCustom: 'Escribe el nombre de la playa o zona...',

    p2Kicker: 'PROTOCOLO 03 · TELEMETRÍA METEO-OCEANOGRÁFICA',
    p2Title: 'Condiciones de Viento y Marea',
    p2Sub: 'Calculado automáticamente con Open-Meteo y síntesis armónica del Golfo de Cádiz (editable).',
    btnRecalc: '⚡ Recalcular',
    teleWind: 'VIENTO',
    teleTide: 'MAREA',
    teleCoef: 'COEFICIENTE',
    lblClaridad: 'Claridad del agua',
    meteoOverrideSummary: '✏️ Ajustar manualmente viento y marea (opcional)',
    lblDirViento: 'Dirección del viento',
    lblIntViento: 'Intensidad del viento',
    lblMarea: 'Momento de la marea',
    lblCoef: 'Coeficiente (20–120)',

    p3Kicker: 'PROTOCOLO 04 · BIOMETRÍA Y CONSERVACIÓN',
    p3Title: 'Datos del ejemplar',
    p3Sub: 'Toca las opciones rápidas para registrar talla, sexo, marcaje y devolución al medio.',
    lblEjemplares: 'Número de ejemplares',
    lblTamano: 'Tamaño aproximado',
    lblSexo: 'Sexo',
    btnHowToId: '¿Cómo identificar el sexo?',
    sexModalKicker: 'GUÍA DE IDENTIFICACIÓN VENTRAL',
    sexModalTitle: '¿Cómo diferenciar Macho y Hembra?',
    sexModalIntro: 'Observa la parte inferior (ventral) junto a las aletas pélvicas, en la base de la cola:',
    sexMaleTitle: '♂ MACHO',
    sexMaleDesc: 'Presenta dos órganos alargados y cilíndricos llamados pterigópodos (claspers) que sobresalen entre las aletas pélvicas.',
    sexFemaleTitle: '♀ HEMBRA',
    sexFemaleDesc: 'Las aletas pélvicas son lisas y redondeadas, sin prolongaciones alargadas (solo se observa la cloaca central).',
    pickMale: 'Elegir MACHO',
    pickFemale: 'Elegir HEMBRA',
    btnClose: 'Cerrar',
    lblMarca: '¿Tiene marca visual?',
    lblDevuelto: 'Devuelto al medio',
    conservationTip:
      '<strong>Recomendación científica:</strong> si lo liberas, mantén el ejemplar en la orilla húmeda, evita cogerlo por las branquias y devuélvelo en menos de 2 minutos.',

    p4Kicker: 'PROTOCOLO 05 · EVIDENCIA FOTOGRÁFICA',
    p4Title: 'Fotos o vídeos',
    p4Sub: 'Una foto dorsal o ventral permite confirmar especie, sexo y marcas científicas.',
    dropTitle: 'Toca para hacer foto/vídeo o seleccionar archivos',
    dropSub: 'JPG, PNG, HEIC, MP4, MOV · Múltiples archivos',
    btnTakePhoto: 'Hacer foto',
    btnRecordVideo: 'Grabar vídeo',
    btnChooseGallery: 'Galería / archivos',
    mediaConsentText:
      '<strong>Cesión de uso científico y divulgativo:</strong> Confirmo que soy autor/a (o tengo permiso) de las fotos/vídeos enviados y autorizo a <strong>Proyecto Glaucostegus</strong> a incluirlos en su archivo, galería pública, informes científicos y divulgación sin ánimo de lucro (licencia <strong>CC BY-NC</strong>, manteniendo tu autoría y tus datos de contacto privados).',

    p5Kicker: 'PROTOCOLO 06 · ARTE DE PESCA Y OBSERVACIONES',
    p5Title: 'Pesca y comentarios',
    p5Sub: 'Opcional si ha sido un avistamiento sin pesca.',
    lblTecnica: 'Técnica o arte empleado',
    lblCebo: 'Cebo usado',
    lblLinea: 'Diámetro/tipo de línea y gameta usado',
    phLinea: 'Ej. Trenzado 0.20 + fluoro 0.40 mm',
    lblAnzuelo: 'Número y tipo de anzuelo usado',
    phAnzuelo: 'Ej. Nº 2/0 pico loro',
    lblComentarios: 'Comentarios',
    phComentarios: 'Estado del animal, profundidad, número de marca si la tenía, observaciones...',
    lblNombre: 'Nombre (opcional)',
    phNombre: 'Tu nombre o alias',
    lblTelefono: 'Teléfono de contacto (opcional)',
    btnSubmit: 'Enviar avistamiento',

    successVerified: '✓ REGISTRO CIENTÍFICO VALIDADO',
    successTitle: '¡Gracias por tu contribución a la conservación de <em>Glaucostegus cemiculus</em>!',
    btnNewReport: 'Registrar otro avistamiento',

    mapTitle: 'Mapa de Avistamientos — Cádiz y Huelva',
    mapSub: 'Distribución ciudadana de <em>Glaucostegus cemiculus</em> en el Golfo de Cádiz. Los datos personales de los observadores permanecen privados.',
    btnMapReport: '📝 Reportar nuevo avistamiento',
    mapCardTitle: 'Litoral del Golfo de Cádiz',
    legendGreen: 'Devuelto / Vivo',
    legendAmber: 'No devuelto / Sin dato',
    legendRed: 'Encontrado muerto',

    authKicker: 'ACCESO RESTRINGIDO · EQUIPO INVESTIGADOR',
    authTitle: '🔒 Panel Científico',
    authSub: 'Solo disponible para administradores de Proyecto Glaucostegus.',
    lblAdminUser: 'Correo electrónico',
    lblAdminPass: 'Contraseña',
    btnAdminEnter: 'Entrar al Panel Científico',
    adminTitle: 'Panel Científico y Backfill Histórico',
    adminSub: 'Importa tu Excel histórico, completa automáticamente Viento y Mareas, explora el mapa de Cádiz y Huelva y exporta el archivo enriquecido.',
    btnSyncCloud: '☁️ Subir a la nube',
    btnExport: '📥 Exportar Excel (.xlsx)',
    btnLogout: '🔒 Cerrar sesión',
    kpiTotal: 'Registros totales',
    kpiSpecimens: 'Ejemplares estimados',
    kpiReleased: 'Devueltos / Vivos',
    kpiMeteo: 'Cobertura Meteo y Mar',
    bf1Title: '1. Subir Excel histórico (~200 registros)',
    bf1Desc: 'Compatible con <code>.xlsx</code>, <code>.xls</code> y <code>.csv</code> exportados desde Google Forms. Reconoce automáticamente tus columnas.',
    bfChooseExcel: '📂 Seleccionar archivo Excel',
    bfReplace: 'Reemplazar registros actuales',
    btnDeleteAllReports: '🗑️ Eliminar todos los registros',
    bf2Title: '2. Auto-rellenar Meteo y Mar',
    bf2Desc: 'Completa <strong>Dirección y fuerza del viento</strong> (Open-Meteo histórico) + <strong>Marea y coeficiente</strong> a partir de Fecha, Hora y Localidad.',
    bfFillMissing: '⚡ Rellenar campos vacíos',
    bfOverwrite: 'Recalcular también los ya rellenos',
    phAdminSearch: 'Buscar playa, localidad, cebo, comentarios...',
    btnClearFilters: 'Limpiar',
    adminMapTitle: 'Mapa de avistamientos — Cádiz, Huelva y Portugal',
    accKpis: '📈 Datos de avistamientos',
    accFiles: '📂 Archivos',
    accGallery: '🖼️ Galería Pública',
    accMap: '🗺️ Mapa de avistamientos',
    accCharts: '📊 Gráficos',
    chartsTitle: '📊 Gráficos y comparativa científica',
    chartLblField1: 'Campo principal (Eje)',
    chartLblField2: 'Comparar con 2º campo (opcional)',
    chartLblType: 'Tipo de gráfico',
    chartLblMetric: 'Métrica',
    btnChartDownload: '📸 Guardar PNG',
    tableRecordsTitle: 'Registros',
    btnScanPhotoDups: '🖼️ Buscar fotos duplicadas',
    btnReviewDups: '🔍 Revisar duplicados',
    btnDedup: '🧹 Eliminar duplicados',
    dupModalTitle: '🔍 Revisar posibles duplicados',
    dupDiffLegend: 'Los campos resaltados en dorado difieren entre los registros.',
    btnClearDemo: 'Quitar ejemplos demo',
    thDateTime: 'Fecha / Hora',
    thLocBeach: 'Localidad / Playa',
    thSpecimen: 'Ejemplar',
    thReleased: 'Devuelto',
    thWind: 'Viento',
    thTideCoef: 'Marea / Coef.',
    thFishing: 'Pesca',
    thActions: 'Acciones',
    btnDeleteRec: 'Eliminar registro',
    btnEditRec: '✏️ Editar',
    btnSaveChanges: '💾 Guardar cambios',
    btnCancel: 'Cancelar',

    learnCtaTitle: '🌊 ¿Quieres saber más sobre el pez guitarra?',
    pubGalleryTitle: '📸 Galería del Proyecto',
    pubGallerySub: 'Explora las fotos de cada sección',
    galCatSpecies: 'La especie',
    galCatTagging: 'Campañas de marcaje',
    galCatTeam: 'El equipo',
    galCatCatches: 'Reportes',
    galCatSightings: 'Avistamientos',
    galCatVideos: 'Vídeos',
    adminGalTitle: '🖼️ Galería Pública — Subir fotos, vídeos y portada',
    adminGalSub: 'Elige una carpeta para subir fotos, añadir enlaces de vídeo (YouTube/Google Drive) o elegir ★ Portada.',
    adminGalCatLbl: 'Sección',
    adminGalVideoUrlLbl: 'Enlace del vídeo (YouTube, Google Drive, MP4...)',
    adminGalCapLbl: 'Pie / título (opcional)',
    adminGalCapPh: 'Ej. Marcaje en Doñana, junio 2026...',
    adminGalUploadBtn: '📤 Subir fotos',
    adminGalPasteBtn: '📋 Pegar',
    adminGalAddVideoBtn: '➕ Añadir vídeo',
    learnCtaSub: 'Descubre por qué es una especie en peligro crítico de extinción y cómo puedes ayudar a protegerla.',
    learnCtaBtn: '📖 Conoce la especie',
    spKicker: 'FICHA DIVULGATIVA · GLAUCOSTEGUS CEMICULUS',
    spTitle: 'El Pez Guitarra Común (Guitarra barbanegra)',
    spCard1Title: '🐟 ¿Qué animal es?',
    spCard1Body: 'Es una raya inofensiva emparentada con los tiburones, con cuerpo aplanado en forma de guitarra y hocico largo en punta. Puede alcanzar más de 2 metros y vive descansando en fondos de arena cerca de la orilla.',
    spCard2Title: '⚠️ ¿Por qué está en peligro?',
    spCard2Body: 'Sus poblaciones han caído más de un 80% por capturas accidentales y pérdida de hábitat. Crece despacio, tarda años en reproducirse y tiene muy pocas crías por camada, por lo que cada ejemplar cuenta.',
    spCard3Title: '🌊 ¿Por qué Cádiz y Huelva son clave?',
    spCard3Body: 'Las playas arenosas y aguas poco profundas del Golfo de Cádiz son uno de los últimos refugios y zonas de cría de Europa donde acuden hembras y juveniles durante los meses templados.',
    spCard4Title: '🛡️ ¿Cómo puedes ayudar?',
    spCard4Body: 'Si pescas o ves uno: mantenlo húmedo en la orilla, no lo cojas por las branquias, desanzuela con cuidado, devuélvelo al mar en menos de 2 minutos y registra tu avistamiento en esta app.',
    spHistoryTitle: '🧭 Historia del Proyecto Glaucostegus',
    spHistoryBody1: '<strong>Proyecto Glaucostegus</strong> nació en <strong>2018</strong> de la mano de <strong>Ángel Benítez</strong>, pescador recreativo y defensor del medio marino, tras recibir un vídeo grabado en la orilla de <strong>Doñana</strong> donde aparecían decenas de peces guitarra (<em>Glaucostegus cemiculus</em>). Consciente de que la especie se encuentra en <strong>Peligro Crítico de Extinción</strong>, comenzó a recopilar avistamientos y capturas accidentales junto a pescadores de <strong>Cádiz y Huelva</strong>.',
    spHistoryBody2: 'Gracias a esa red de <strong>ciencia ciudadana</strong>, se documentó la presencia de crías y juveniles que confirmó al Golfo de Cádiz como el <strong>último refugio estable de la especie en Europa</strong> — un impulso que dio origen a campañas científicas de marcaje junto a instituciones y acuarios de referencia, y al reconocimiento internacional del área como <strong>ISRA</strong> (<em>Área de Importancia para Tiburones y Rayas</em>) por la UICN.',
    spHistoryBody3: 'Durante los primeros años, Ángel recopiló toda esta información a mano en distintos archivos y hojas de cálculo, hasta dar el salto a Google Forms para facilitar que los pescadores enviaran sus registros. Con el tiempo, al crecer el volumen de datos repartidos en múltiples ficheros, vio la necesidad de unificar todo el archivo histórico para analizarlo con mayor claridad. Así contactó con su primo hermano <strong>Gene Witsman</strong> en diciembre de 2026 para desarrollar esta aplicación: una plataforma única donde conviven los registros históricos y los nuevos avistamientos, haciendo que colaborar desde cualquier lugar sea más rápido y sencillo que nunca.',
    spLinksTitle: 'MÁS INFORMACIÓN CIENTÍFICA',
    spLinkIucn: 'Lista Roja UICN (Estado de conservación)',
    spLinkFishbase: 'FishBase (Biología y distribución)',
    spLinkWiki: 'Wikipedia — Glaucostegus cemiculus',
    spLinkMiteco: 'MITECO — Especies protegidas en España',
    spFootNote: 'Cada avistamiento ayuda a proteger esta especie.',

    sizeStages: [
      'Neonato / Cría',
      'Juvenil pequeño',
      'Juvenil',
      'Subadulto',
      'Adulto',
      'Adulto grande',
      'Adulto muy grande',
      'Ejemplar gigante (> 2,60 m)',
    ],
  },

  en: {
    regionTag: 'Cádiz · Huelva · Portugal',
    navForm: 'Report',
    navMap: 'Map',
    navAdmin: 'Admin',
    heroIucn: 'Critically Endangered · IUCN',
    heroCitizen: 'Citizen Science · No sign-in',
    heroTitle: 'PROYECTO GLAUCOSTEGUS',
    heroSub: 'Log a Giant Guitarfish sighting in under 1 minute',
    heroDesc:
      'Your sighting of <em>Glaucostegus cemiculus</em> (blackchin guitarfish) helps map nursery zones and survival across the Gulf of Cádiz. <strong>Wind and tide telemetry are auto-calculated</strong> from your location and time.',
    statRecords: 'RECORDS',
    statRecordsSub: 'in database',
    statSpecimens: 'SPECIMENS',
    statSpecimensSub: 'documented',
    statSurvival: 'SURVIVAL',
    statSurvivalSub: 'released / alive',
    statCoast: 'COASTLINE',
    statCoastSub: 'towns CA · HU · PT',

    p0Kicker: 'PROTOCOL 01 · OBSERVER DETAILS',
    p0Title: 'Your contact information',
    btnSwitchUser: '👤 Switch user',
    btnDoneObserver: '✓ Done',
    p0Sub: 'Required so our research team can verify the sighting or follow up if any scientific detail is needed.',
    lblNombreReq: 'Name',
    lblTelefonoReq: 'Contact phone',
    lblEmailReq: 'Email address',
    phEmail: 'you@email.com',
    privacyDisclaimer:
      '<strong>For scientific research only:</strong> your contact information will only be used to verify or follow up on this record for the <em>Glaucostegus cemiculus</em> conservation study. It will never be shared with third parties or used for any other purpose.',

    p1Kicker: 'PROTOCOL 02 · GEOLOCATION & DATE',
    p1Title: 'When and where was the sighting?',
    p1Sub: 'Tap GPS to capture exact coordinates and phone time, or pick the coastal town below.',
    gpsBtn: 'Use my exact GPS & current time',
    lblFecha: 'Date',
    lblHora: 'Approx. time',
    lblProvincia: 'Province / Country',
    lblLocalidad: 'Town / Locality',
    lblPlaya: 'Beach name',
    phPlayaCustom: 'Type the beach or spot name...',

    p2Kicker: 'PROTOCOL 03 · METEO & OCEAN TELEMETRY',
    p2Title: 'Wind & Tide Conditions',
    p2Sub: 'Auto-calculated via Open-Meteo and Gulf of Cádiz harmonic tide model (editable).',
    btnRecalc: '⚡ Recalculate',
    teleWind: 'WIND',
    teleTide: 'TIDE',
    teleCoef: 'COEFFICIENT',
    lblClaridad: 'Water clarity',
    meteoOverrideSummary: '✏️ Manually adjust wind & tide (optional)',
    lblDirViento: 'Wind direction',
    lblIntViento: 'Wind strength',
    lblMarea: 'Tide state',
    lblCoef: 'Tide coefficient (20–120)',

    p3Kicker: 'PROTOCOL 04 · BIOMETRY & CONSERVATION',
    p3Title: 'Specimen Details',
    p3Sub: 'Quick-tap options to log count, approximate length, sex, tagging, and release status.',
    lblEjemplares: 'Number of specimens',
    lblTamano: 'Approximate length',
    lblSexo: 'Sex',
    btnHowToId: 'How to identify sex',
    sexModalKicker: 'VENTRAL IDENTIFICATION GUIDE',
    sexModalTitle: 'How to tell Male vs. Female?',
    sexModalIntro: 'Look at the underside (ventral view) around the pelvic fins at the base of the tail:',
    sexMaleTitle: '♂ MALE',
    sexMaleDesc: 'Has two elongated, cylindrical organs called claspers (pterygopods) extending backward along the inner pelvic fins.',
    sexFemaleTitle: '♀ FEMALE',
    sexFemaleDesc: 'Pelvic fins are smooth and rounded with no elongated claspers — only the small central cloacal opening is visible.',
    pickMale: 'Select MALE',
    pickFemale: 'Select FEMALE',
    btnClose: 'Close',
    lblMarca: 'Visual tag present?',
    lblDevuelto: 'Returned to sea',
    conservationTip:
      '<strong>Scientific guidance:</strong> if releasing, keep the fish in wet shallows, avoid holding by the gills, and return it to the water in under 2 minutes.',

    p4Kicker: 'PROTOCOL 05 · PHOTO EVIDENCE',
    p4Title: 'Photos or videos',
    p4Sub: 'A dorsal or ventral photo helps confirm species, sex, and scientific tags.',
    dropTitle: 'Tap to take a photo/video or choose files',
    dropSub: 'JPG, PNG, HEIC, MP4, MOV · Multiple files',
    btnTakePhoto: 'Take photo',
    btnRecordVideo: 'Record video',
    btnChooseGallery: 'Gallery / files',
    mediaConsentText:
      '<strong>Scientific &amp; public gallery permission:</strong> I confirm I am the author (or have permission) of the uploaded photos/videos and authorize <strong>Proyecto Glaucostegus</strong> to include them in its archive, public gallery, scientific reports, and non-commercial conservation outreach (<strong>CC BY-NC</strong> license — you keep ownership and your contact details remain private).',

    p5Kicker: 'PROTOCOL 06 · FISHING GEAR & NOTES',
    p5Title: 'Fishing gear & notes',
    p5Sub: 'Optional for non-fishing sightings.',
    lblTecnica: 'Fishing technique / gear',
    lblCebo: 'Bait used',
    lblLinea: 'Line & leader diameter/type',
    phLinea: 'e.g. 0.20mm braid + 0.40mm fluorocarbon',
    lblAnzuelo: 'Hook size & type',
    phAnzuelo: 'e.g. #2/0 circle hook',
    lblComentarios: 'Comments',
    phComentarios: 'Animal condition, depth, tag number if present, observations...',
    lblNombre: 'Name (optional)',
    phNombre: 'Your name or alias',
    lblTelefono: 'Contact phone (optional)',
    btnSubmit: 'Submit sighting',

    successVerified: '✓ SCIENTIFIC RECORD LOGGED',
    successTitle: 'Thank you for helping protect <em>Glaucostegus cemiculus</em>!',
    btnNewReport: 'Log another sighting',

    mapTitle: 'Sightings Map — Cádiz & Huelva',
    mapSub: 'Citizen-science distribution of <em>Glaucostegus cemiculus</em> in the Gulf of Cádiz. Observer contact details remain private.',
    btnMapReport: '📝 Log new sighting',
    mapCardTitle: 'Gulf of Cádiz Coastline',
    legendGreen: 'Released / Alive',
    legendAmber: 'Not released / Unknown',
    legendRed: 'Found dead',

    authKicker: 'RESTRICTED ACCESS · RESEARCH TEAM',
    authTitle: '🔒 Scientific Panel',
    authSub: 'Available only to Proyecto Glaucostegus administrators.',
    lblAdminUser: 'Email',
    lblAdminPass: 'Password',
    btnAdminEnter: 'Sign in to Scientific Panel',
    adminTitle: 'Scientific Panel & Historical Excel Backfill',
    adminSub: 'Upload your historical Excel file, auto-fill missing Wind & Tide fields, explore the map, and export enriched data.',
    btnSyncCloud: '☁️ Sync to cloud',
    btnExport: '📥 Export Excel (.xlsx)',
    btnLogout: '🔒 Sign out',
    kpiTotal: 'Total records',
    kpiSpecimens: 'Estimated specimens',
    kpiReleased: 'Released / Alive',
    kpiMeteo: 'Weather & Tide coverage',
    bf1Title: '1. Upload historical Excel (~200 records)',
    bf1Desc: 'Compatible with <code>.xlsx</code>, <code>.xls</code>, and <code>.csv</code> exported from Google Forms. Auto-detects columns.',
    bfChooseExcel: '📂 Choose Excel file',
    bfReplace: 'Replace existing records',
    btnDeleteAllReports: '🗑️ Delete all records',
    bf2Title: '2. Auto-fill Weather & Tide',
    bf2Desc: 'Completes <strong>Wind direction & strength</strong> (Open-Meteo archive) + <strong>Tide state & coefficient</strong> from Date, Time, and Town.',
    bfFillMissing: '⚡ Fill missing fields',
    bfOverwrite: 'Recalculate already filled rows too',
    phAdminSearch: 'Search beach, town, bait, notes...',
    btnClearFilters: 'Clear',
    adminMapTitle: 'Sightings Map — Cádiz, Huelva & Portugal',
    accKpis: '📈 Sightings Data',
    accFiles: '📂 Files',
    accGallery: '🖼️ Public Gallery',
    accMap: '🗺️ Sightings Map',
    accCharts: '📊 Charts',
    chartsTitle: '📊 Scientific Charts & Comparison',
    chartLblField1: 'Primary field (Axis)',
    chartLblField2: 'Compare with 2nd field (optional)',
    chartLblType: 'Chart type',
    chartLblMetric: 'Metric',
    btnChartDownload: '📸 Save PNG',
    tableRecordsTitle: 'Records',
    btnScanPhotoDups: '🖼️ Scan duplicate photos',
    btnReviewDups: '🔍 Review duplicates',
    btnDedup: '🧹 Remove duplicates',
    dupModalTitle: '🔍 Review potential duplicates',
    dupDiffLegend: 'Fields highlighted in gold differ between the records.',
    btnClearDemo: 'Remove demo rows',
    thDateTime: 'Date / Time',
    thLocBeach: 'Town / Beach',
    thSpecimen: 'Specimen',
    thReleased: 'Released',
    thWind: 'Wind',
    thTideCoef: 'Tide / Coef.',
    thFishing: 'Fishing',
    thActions: 'Actions',
    btnDeleteRec: 'Delete record',
    btnEditRec: '✏️ Edit',
    btnSaveChanges: '💾 Save changes',
    btnCancel: 'Cancel',

    learnCtaTitle: '🌊 Want to learn more about the blackchin guitarfish?',
    pubGalleryTitle: '📸 Project Gallery',
    pubGallerySub: 'Browse photos from each section',
    galCatSpecies: 'The species',
    galCatTagging: 'Tagging campaigns',
    galCatTeam: 'The team',
    galCatCatches: 'Reports',
    galCatSightings: 'Sightings',
    galCatVideos: 'Videos',
    adminGalTitle: '🖼️ Public Gallery — Upload photos, videos & cover',
    adminGalSub: 'Pick a folder to upload photos, add video links (YouTube/Google Drive), or set ★ Cover.',
    adminGalCatLbl: 'Section',
    adminGalVideoUrlLbl: 'Video link (YouTube, Google Drive, MP4...)',
    adminGalCapLbl: 'Caption / title (optional)',
    adminGalCapPh: 'e.g. Tagging in Doñana, June 2026...',
    adminGalUploadBtn: '📤 Upload photos',
    adminGalPasteBtn: '📋 Paste',
    adminGalAddVideoBtn: '➕ Add video',
    learnCtaSub: 'Discover why this species is critically endangered and how you can help protect it.',
    learnCtaBtn: '📖 Species guide',
    spKicker: 'SPECIES FACT SHEET · GLAUCOSTEGUS CEMICULUS',
    spTitle: 'Blackchin Guitarfish (Pez Guitarra)',
    spCard1Title: '🐟 What kind of fish is it?',
    spCard1Body: 'A completely harmless ray closely related to sharks, with a flat guitar-shaped body and long pointed snout. It can grow over 2 meters long and rests on shallow sandy bottoms near beaches.',
    spCard2Title: '⚠️ Why is it endangered?',
    spCard2Body: 'Populations have declined by over 80% due to accidental fishing bycatch and habitat pressure. It grows slowly, takes years to mature, and produces very few pups — so every individual matters.',
    spCard3Title: '🌊 Why Cádiz & Huelva are vital',
    spCard3Body: 'The shallow sandy beaches of the Gulf of Cádiz are one of the last key nursery and breeding refuges in Europe for pregnant females and young guitarfish during warmer months.',
    spCard4Title: '🛡️ How you can help',
    spCard4Body: 'If you catch or spot one: keep it wet in the shallows, never lift it by the gills, unhook gently, release it in under 2 minutes, and log the sighting in this app.',
    spHistoryTitle: '🧭 History of Proyecto Glaucostegus',
    spHistoryBody1: '<strong>Proyecto Glaucostegus</strong> began in <strong>2018</strong> when <strong>Ángel Benítez</strong>, a recreational angler and marine conservation advocate, received a video filmed on <strong>Doñana</strong> beach showing dozens of blackchin guitarfish (<em>Glaucostegus cemiculus</em>) gathered in the shallows. Knowing the species is <strong>Critically Endangered</strong>, he began systematically collecting sightings and accidental catch reports with local anglers across <strong>Cádiz and Huelva</strong>.',
    spHistoryBody2: 'That grassroots <strong>citizen-science</strong> effort documented newborns and juveniles, proving the Gulf of Cádiz is <strong>Europe\'s last stable stronghold</strong> for the species — sparking scientific tagging campaigns with leading marine institutions and contributing to the region\'s international <strong>IUCN ISRA</strong> (<em>Important Shark and Ray Area</em>) recognition.',
    spHistoryBody3: 'In the early years, Ángel carefully logged every sighting by hand across separate files and spreadsheets before moving to Google Forms to make reporting easier for local anglers. As the archive grew across multiple files, he realized it was time to bring everything under one roof to truly see the bigger picture. He reached out to his first cousin <strong>Gene Witsman</strong> in December of 2026 to team up—and together they built this app to unify years of historical records with live new sightings in one place, making it faster and easier than ever to contribute from anywhere.',
    spLinksTitle: 'LEARN MORE (SCIENTIFIC RESOURCES)',
    spLinkIucn: 'IUCN Red List (Conservation status)',
    spLinkFishbase: 'FishBase (Biology & distribution)',
    spLinkWiki: 'Wikipedia — Blackchin guitarfish',
    spLinkMiteco: 'MITECO — Protected marine species in Spain',
    spFootNote: 'Every sighting helps protect this species.',

    sizeStages: [
      'Neonate / Pup',
      'Small juvenile',
      'Juvenile',
      'Subadult',
      'Adult',
      'Large adult',
      'Very large adult',
      'Giant adult (> 2.60 m)',
    ],
  },
};

export function getLang() {
  const saved = localStorage.getItem(LANG_KEY);
  return saved === 'en' ? 'en' : 'es';
}

export function t(key) {
  const lang = getLang();
  return DICT[lang]?.[key] ?? DICT.es[key] ?? key;
}

export function setLang(lang) {
  const next = lang === 'en' ? 'en' : 'es';
  localStorage.setItem(LANG_KEY, next);
  document.documentElement.lang = next;
  applyTranslations();
  window.dispatchEvent(new CustomEvent('glaucostegus:langchange', { detail: { lang: next } }));
}

const OPTION_LABELS_EN = {
  // Pill buttons
  '4 o +': '4+',
  MACHO: 'MALE',
  HEMBRA: 'FEMALE',
  'SIN DETERMINAR': 'UNKNOWN',
  SI: 'YES',
  NO: 'NO',
  'ENCONTRADO MUERTO': 'FOUND DEAD',
  'OBSERVADO VIVO': 'OBSERVED ALIVE',

  // Placeholders / opciones por defecto
  'Sin especificar': 'Not specified',
  'Selecciona una localidad...': 'Select a town...',
  'Selecciona primero una localidad...': 'Select a town first...',
  'Selecciona una playa...': 'Select a beach...',
  '✏️ Otra playa / escribir manualmente...': '✏️ Other beach / type manually...',

  // Claridad del agua
  'MUY CLARA / CRISTALINA': 'VERY CLEAR / CRYSTAL',
  CLARA: 'CLEAR',
  'ALGO TURBIA': 'SLIGHTLY MURKY',
  TURBIA: 'MURKY',
  'MUY TURBIA / CHOCOLATE': 'VERY MURKY / MUDDY',

  // Dirección del viento
  'NORTE (N)': 'NORTH (N)',
  'NORESTE (NE)': 'NORTHEAST (NE)',
  'ESTE (E)': 'EAST (E)',
  'SURESTE (SE)': 'SOUTHEAST (SE)',
  'SUR (S)': 'SOUTH (S)',
  'SUROESTE (SO)': 'SOUTHWEST (SW)',
  'OESTE (O)': 'WEST (W)',
  'NOROESTE (NO)': 'NORTHWEST (NW)',

  // Intensidad del viento
  'CALMA (0-2 Km/h)': 'CALM (0-2 km/h)',
  'VENTOLINA (2-5 Km/h)': 'LIGHT AIR (2-5 km/h)',
  'FLOJITO (6-11 Km/h)': 'LIGHT BREEZE (6-11 km/h)',
  'FLOJO (12-19 Km/h)': 'GENTLE BREEZE (12-19 km/h)',
  'BONANCIBLE (20-28 Km/h)': 'MODERATE BREEZE (20-28 km/h)',
  'FRESQUITO (29-38 Km/h)': 'FRESH BREEZE (29-38 km/h)',
  'FRESCO (39-49 Km/h)': 'STRONG BREEZE (39-49 km/h)',
  'FRESCACHÓN (50-61 Km/h)': 'NEAR GALE (50-61 km/h)',
  'TEMPORAL (62-74 Km/h)': 'GALE (62-74 km/h)',

  // Momento de la marea
  PLEAMAR: 'HIGH TIDE',
  'REPUNTE DE PLEAMAR': 'SLACK HIGH TIDE',
  BAJANDO: 'EBBING (FALLING)',
  BAJAMAR: 'LOW TIDE',
  'REPUNTE DE BAJAMAR': 'SLACK LOW TIDE',
  SUBIENDO: 'FLOODING (RISING)',

  // Técnicas de pesca
  SURFCASTING: 'SURFCASTING',
  SPINNING: 'SPINNING',
  'EMBARCACIÓN FONDEADA': 'ANCHORED BOAT',
  CURRICÁN: 'TROLLING',
  KAYAK: 'KAYAK',
  'PESCA SUBMARINA': 'SPEARFISHING',
  'CORCHEO / BOYA': 'FLOAT FISHING',
  'ARTE PROFESIONAL / RED / PALANGRE': 'COMMERCIAL GEAR / NET / LONGLINE',
  'OBSERVACIÓN / SIN PESCA': 'OBSERVATION / NO FISHING',

  // Cebos
  'CHOCO / SEPIA': 'CUTTLEFISH',
  CALAMAR: 'SQUID',
  CHIPIRÓN: 'BABY SQUID',
  SARDINA: 'SARDINE',
  CABALLA: 'MACKEREL',
  BOQUERÓN: 'ANCHOVY',
  'MUERGO / NAVAJA': 'RAZOR CLAM',
  'NAVAJA / MUERGO': 'RAZOR CLAM',
  'GUSANA DE PLAYA / CATALANA': 'SANDWORM',
  TITA: 'PEANUT WORM (TITA)',
  AMERICANO: 'BLOODWORM',
  COREANO: 'RAGWORM (COREANO)',
  CANGREJO: 'CRAB',
  'LANGOSTINO / GAMBA': 'PRAWN / SHRIMP',
  PULPO: 'OCTOPUS',
  'CONCHA FINA / ALMEJA': 'CLAM',
  ERIZO: 'SEA URCHIN',
  'SEÑUELO ARTIFICIAL': 'ARTIFICIAL LURE',
  'NINGUNO (AVISTAMIENTO)': 'NONE (SIGHTING ONLY)',
  OTRO: 'OTHER',

  // Filtros Admin
  'Todas las provincias': 'All provinces',
  'Todas las localidades': 'All towns',
  'Todos los estados': 'All statuses',
  'Meteo: todos': 'Weather: all',
  'Solo sin Meteo/Mar': 'Missing Weather/Tide only',
  'Solo con Meteo/Mar completo': 'Complete Weather/Tide only',
};

export function translateOptionLabel(esText, lang = getLang()) {
  if (lang !== 'en') return esText;
  return OPTION_LABELS_EN[esText] ?? esText;
}

export function applyTranslations() {
  const lang = getLang();
  const strings = DICT[lang] || DICT.es;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (strings[key] !== undefined) {
      el.textContent = strings[key];
    }
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.dataset.i18nHtml;
    if (strings[key] !== undefined) {
      el.innerHTML = strings[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (strings[key] !== undefined) {
      el.placeholder = strings[key];
    }
  });

  // Traducir texto visible de botones píldora (.pill-btn) manteniendo data-value en español
  document.querySelectorAll('.pill-btn').forEach((btn) => {
    if (!btn.dataset.esLabel) {
      btn.dataset.esLabel = btn.dataset.value || btn.textContent.trim();
    }
    btn.textContent = translateOptionLabel(btn.dataset.esLabel, lang);
  });

  // Traducir texto visible de opciones <select> manteniendo option.value en español
  document.querySelectorAll('select option').forEach((opt) => {
    if (!opt.dataset.esLabel) {
      opt.dataset.esLabel = opt.textContent.trim();
    }
    opt.textContent = translateOptionLabel(opt.dataset.esLabel, lang);
  });

  // Actualizar enlace de Wikipedia según idioma (ES / EN)
  const wikiLink = document.getElementById('sp-link-wiki');
  if (wikiLink) {
    wikiLink.href =
      lang === 'en'
        ? 'https://en.wikipedia.org/wiki/Blackchin_guitarfish'
        : 'https://es.wikipedia.org/wiki/Glaucostegus_cemiculus';
  }

  // Mostrar solo la bandera del idioma seleccionado (España por defecto, EE.UU. en inglés)
  const toggleBtn = document.getElementById('lang-toggle');
  if (toggleBtn) {
    const isEn = lang === 'en';
    toggleBtn.querySelector('.flag-es')?.classList.toggle('hidden', isEn);
    toggleBtn.querySelector('.flag-us')?.classList.toggle('hidden', !isEn);
    toggleBtn.setAttribute(
      'aria-label',
      isEn
        ? 'Current language: English (US). Click to switch to Español'
        : 'Idioma actual: Español. Pulsa para cambiar a English (US)'
    );
    toggleBtn.title = isEn ? 'English (US) — Click for Español' : 'Español — Pulsa para English (US)';
  }
}
