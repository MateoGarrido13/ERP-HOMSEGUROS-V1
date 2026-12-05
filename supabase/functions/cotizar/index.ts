// Entry point de la Edge Function — cotizar
// Paso 01 de la cadena PLAN_ESTILO_ARQUITECTONICO
// Importa serve de Deno std y expone el handler de Deno.

// @ts-ignore — handler.ts aún no existe, se descomentará en el paso 03
import { handleCotizar } from "./handler.ts";

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);

  if (req.method === "POST" && url.pathname === "/cotizar") {
    return handleCotizar(req);
  }

  return new Response(JSON.stringify({ error: "not found" }), {
    status: 404,
    headers: { "content-type": "application/json" },
  });
}

// Deno.serve(handler) — descomentar cuando se despliegue en Supabase Edge Functions
// import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
// serve(handler);