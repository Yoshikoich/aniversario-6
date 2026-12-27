import type { APIRoute } from "astro";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import {
  initial,
  apply,
  view,
  advance,
  check,
  Rule,
  type State,
} from "../../event";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const env = (k: string) => process.env[k] || import.meta.env[k];
const local = import.meta.env.DEV && !env("SUPABASE_URL");
const file = "event.local.json";
export const POST: APIRoute = async ({ request, cookies, url }) => {
  const reply = (v: any, status = 200) =>
    Response.json(v, {
      status,
      headers: { "Cache-Control": "private,no-store" },
    });
  try {
    check(request.headers.get("content-type") === "application/json");
    const bot =
      !!env("BOT_SECRET") &&
      request.headers.get("authorization") === "Bearer " + env("BOT_SECRET");
    if (!bot) check(request.headers.get("origin") === url.origin);
    const a = await request.json();
    if (!local && (!env("SUPABASE_URL") || !env("SUPABASE_SERVICE_ROLE_KEY")))
      return reply({ error: "El servidor aún no está configurado." }, 503);
    const db = local
      ? null
      : createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
          auth: { persistSession: false },
        });
    for (let i = 0; i < 6; i++) {
      let version = 0,
        s: State;
      if (db) {
        const { data, error } = await db
          .from("anniversary")
          .select("*")
          .eq("id", 1)
          .single();
        if (error) throw error;
        version = data.version;
        s = data.payload || initial();
      } else
        s = existsSync(file)
          ? JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""))
          : initial(true);
      const before = JSON.stringify(s);
      let session = "",
        out: any;
      for (const [k, t] of Object.entries(s.tickets))
        if (t.until <= Date.now()) delete s.tickets[k];
      const token = (uid: string, kind: string, seconds: number) => {
        let v = randomBytes(32).toString("base64url");
        s.tickets[hash(v)] = { uid, kind, until: Date.now() + seconds * 1000 };
        return v;
      };
      let now = local ? new Date(Date.UTC(2027, 0, s.day, 12)) : new Date();
      if (bot) {
        if (a.op === "link") {
          check(
            env("GUILD_ID") &&
              a.guild === env("GUILD_ID") &&
              typeof a.uid === "string" &&
              /^\d{16,21}$/.test(a.uid) &&
              Array.isArray(a.roles),
          );
          const admin = (env("ADMIN_ROLES") || "")
            .split(",")
            .some((r: string) => r && a.roles.includes(r));
          s.members[a.uid] = {
            name: String(a.name || a.uid).slice(0, 80),
            blocked: s.members[a.uid]?.blocked || false,
            admin,
          };
          out = {
            link: env("SITE_ORIGIN") + "/#login=" + token(a.uid, "login", 300),
          };
        } else {
          check(a.op === "finalists");
          const { m, p } = advance(s, now);
          out = {
            month: m,
            phase: p,
            items: (s.finals[m] || []).map(({ id, t, d }) => ({
              id,
              text: t,
              difficulty: ["Fácil", "Medio", "Difícil"][d],
            })),
          };
        }
      } else {
        let u = "1";
        if (!local) {
          const login = a.op === "login",
            key = hash(
              login ? String(a.token) : cookies.get("anilist")?.value || "",
            ),
            ticket = s.tickets[key];
          if (!ticket || ticket.kind !== (login ? "login" : "session"))
            return reply(
              {
                error: "Para iniciar sesión, escribe /aniversario en el servidor de Discord de Añilist y pulsa «Participar» en la respuesta del bot.",
              },
              401,
            );
          u = ticket.uid;
          if (login) {
            delete s.tickets[key];
            session = token(u, "session", 604800);
            a.op = "read";
          }
        }
        if (local && a.op === "simulate") {
          check([1, 18, 25, 26, 29].includes(a.day) && a.day >= s.day);
          s.day = a.day;
          now = new Date(Date.UTC(2027, 0, a.day, 12));
        } else if (local && a.op === "reset") {
          s = initial(true);
          now = new Date(Date.UTC(2027, 0, 1, 12));
        } else apply(s, u, a, now);
        out = { ...view(s, u, now), local, day: local ? s.day : undefined };
      }
      if (before !== JSON.stringify(s)) {
        if (db) {
          let { data, error } = await db
            .from("anniversary")
            .update({ payload: s, version: version + 1 })
            .eq("id", 1)
            .eq("version", version)
            .select("id");
          if (error) throw error;
          if (!data?.length) continue;
        } else {
          writeFileSync(file + ".tmp", JSON.stringify(s));
          renameSync(file + ".tmp", file);
        }
      }
      if (session)
        cookies.set("anilist", session, {
          httpOnly: true,
          secure: true,
          path: "/",
          sameSite: "lax",
          maxAge: 604800,
        });
      return reply(out);
    }
    return reply(
      { error: "Hay cambios simultáneos. Inténtalo de nuevo." },
      409,
    );
  } catch (e) {
    if (e instanceof Rule) return reply({ error: e.message }, 400);
    console.error("Error de almacenamiento", e instanceof Error ? e.name : "");
    return reply({ error: "No se pudo guardar. Vuelve a intentarlo." }, 500);
  }
};
