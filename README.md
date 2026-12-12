# Proyecto Glaucostegus

Aplicación web en español para el estudio de ciencia ciudadana del pez guitarra (*Glaucostegus cemiculus*) en las costas de **Cádiz y Huelva**.

## Funcionalidades principales

1. **Formulario Público Rápido (< 1 min en móvil)**
   - Diseñado para pescadores y bañistas desde la playa, con botones rápidos para el pulgar y **sin necesidad de iniciar sesión en Google**.
   - **Subida directa de fotos y vídeos** desde la cámara o galería, con compresión automática de imágenes para redes 4G lentas.
   - **Cálculo automático de Meteo y Mar** al introducir Fecha, Hora y Localidad:
     - **Dirección e intensidad del viento** (escala Beaufort de 9 rangos) vía [Open-Meteo](https://open-meteo.com/) (histórico + actual, sin API key).
     - **Momento de la marea** (6 estados) y **Coeficiente** (20–120) mediante síntesis armónica astronómica calibrada para el Golfo de Cádiz y Huelva, con curva de marea visual del día.
   - Incluye las **25 localidades costeras** de Cádiz y Huelva y todos los campos exactos del formulario oficial.

2. **Panel Científico y Backfill Histórico de Excel**
   - **Subida del Excel histórico** (`.xlsx`, `.xls`, `.csv`) con reconocimiento automático de columnas y formatos de fecha/hora de Google Forms.
   - **Auto-relleno masivo de Meteo y Mar**: completa los campos vacíos de viento y marea en lote con barra de progreso.
   - **Mapa interactivo** (Leaflet) del litoral de Cádiz y Huelva, filtros avanzados, estadísticas KPI, visor de fichas y multimedia.
   - **Exportación a Excel (`.xlsx`)** manteniendo todas las columnas oficiales listas para análisis.

## Cómo ejecutarlo localmente

No requiere Node.js ni paso de compilación. Desde la raíz del repositorio:

```bash
python3 -m http.server 8080
```

Abre [http://localhost:8080](http://localhost:8080) en el navegador.

## Despliegue gratuito

- **GitHub Pages**: activa *Settings → Pages → Deploy from branch (`main`, root `/`)*.
- **Netlify / Cloudflare Pages**: conecta el repositorio y despliega directamente sin comando de build.

## Almacenamiento en la nube (opcional)

Por defecto, la app guarda los registros en el navegador (`localStorage` + `IndexedDB` para fotos/vídeos), lo que permite probarla y hacer el backfill del Excel histórico al instante.

Para recibir reportes públicos de múltiples usuarios en la nube:
1. Crea un proyecto gratuito en [Supabase](https://supabase.com).
2. Ejecuta el SQL de [`supabase/schema.sql`](./supabase/schema.sql) y crea el bucket `sightings-media`.
3. Rellena `url` y `anonKey` en [`js/supabase-config.js`](./js/supabase-config.js).

## Contacto del proyecto

- Email: `glaucostegus@gmail.com`
- WhatsApp: `614 020 290`
