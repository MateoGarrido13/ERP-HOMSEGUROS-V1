import "server-only";

import { createClient } from "../supabase/server";

// Wrapper fino sobre el cliente de Supabase: la cookie de sesión la gestiona
// @supabase/ssr (httpOnly, sameSite=lax, secure en producción), no hay una
// cookie propia. `dal.ts` construye `verifySession`/`getSessionOptional`
// sobre esto, cruzando con la tabla `usuario` (rol, estado).
export async function getAuthUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

// Access token (JWT) de la sesión actual, para llamar al hub de cotización
// con `Authorization: Bearer` (ERP-330). Solo se lee de servidor: no sale en
// ninguna respuesta al navegador. `getSession()` no valida la cookie, así que
// primero se pregunta al proveedor (`getUser()`) y el token solo se devuelve
// si la sesión leída es del mismo usuario. Ante cualquier duda, null.
export async function getAccessToken(): Promise<string | null> {
  const supabase = await createClient();
  const { data: validado, error: errorUsuario } = await supabase.auth.getUser();
  if (errorUsuario || !validado.user) return null;

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) return null;
  if (data.session.user?.id !== validado.user.id) return null;
  return data.session.access_token || null;
}

// Borra la cookie de sesión de este dispositivo. Es idempotente: sin cookie
// también termina bien. No escribe auditoría.
export async function clearSession() {
  const supabase = await createClient();
  // Solo este dispositivo (ERP-8 PA-1): el alcance global cerraría los demás.
  await supabase.auth.signOut({ scope: "local" });
}
