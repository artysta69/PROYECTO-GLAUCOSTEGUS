// Aviso por correo cuando entra un avistamiento nuevo.
// Se activa con un Database Webhook (INSERT en public.sightings)
// y envía el correo con Resend (plan gratuito).
// Secrets necesarios en Supabase: RESEND_API_KEY, NOTIFY_EMAIL
// (opcional NOTIFY_FROM; por defecto onboarding@resend.dev).

Deno.serve(async (req) => {
  try {
    const payload = await req.json().catch(() => ({}));
    const record = payload?.record ?? payload ?? {};

    // Ignorar la fila interna del manifiesto de la galería.
    if (record.source === "system_gallery" || String(record.id || "").startsWith("__")) {
      return new Response(JSON.stringify({ skipped: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("RESEND_API_KEY");
    const to = Deno.env.get("NOTIFY_EMAIL");
    const from = Deno.env.get("NOTIFY_FROM") || "Proyecto Glaucostegus <onboarding@resend.dev>";
    if (!apiKey || !to) {
      return new Response(JSON.stringify({ error: "Faltan RESEND_API_KEY o NOTIFY_EMAIL" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const lines = [
      ["Fecha", record.fecha],
      ["Hora", record.hora],
      ["Localidad", record.localidad],
      ["Playa", record.playa],
      ["Provincia", record.provincia],
      ["Ejemplares", record.ejemplares],
      ["Tamaño", record.tamano || record["tamaño"]],
      ["Devuelto al medio", record.devuelto],
      ["Observador", record.nombre],
      ["Teléfono", record.telefono],
      ["Email", record.email],
      ["Comentarios", record.comentarios],
    ]
      .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
      .map(([k, v]) => `${k}: ${v}`);

    const subject = `🐟 Nuevo avistamiento de pez guitarra${record.localidad ? ` en ${record.localidad}` : ""}`;
    const text = [
      "Ha entrado un nuevo avistamiento en la app del Proyecto Glaucostegus:",
      "",
      ...lines,
      "",
      "Entra en el panel de administración para ver la ficha completa y las fotos.",
    ].join("\n");

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text }),
    });

    const data = await resp.json().catch(() => ({}));
    return new Response(JSON.stringify(data), {
      status: resp.ok ? 200 : 502,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
