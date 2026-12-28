import { prepareBotAvatar } from "../../firebase-avatar";
import { rehearsalEnabled, rehearse, type Root } from "../../rehearsal";
import { syncMember, sessionAction, sessionSeconds } from "../../identity";
import type { APIRoute } from "astro";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import {
  active,
  advance,
  initial,
  apply,
  view,
  check,
  Rule,
} from "../../event";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const env = (k: string) => process.env[k] || import.meta.env[k];
const local = import.meta.env.DEV && !env("SUPABASE_URL");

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
    const input = await request.json();
    const avatarWarning = bot
      ? await prepareBotAvatar(input, env("GUILD_ID"))
      : undefined;
    const practice = local && url.searchParams.get("practice") === "1";
    const file = practice ? "practice.local.json" : "rounds.local.json";
    if (!local && (!env("SUPABASE_URL") || !env("SUPABASE_SERVICE_ROLE_KEY")))
      return reply({ error: "El servidor aún no está configurado." }, 503);
    const db = local
      ? null
      : createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
          auth: { persistSession: false },
        });
    for (let i = 0; i < 6; i++) {
      const a = { ...input };
      let version = 0,
        s: Root;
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
          : practice
            ? {
                ...initial(),
                members: {
                  "100000000000000001": {
                    name: "Andrea",
                    admin: true,
                    blocked: false,
                  },
                  "100000000000000002": {
                    name: "Luna",
                    admin: false,
                    blocked: false,
                  },
                },
              }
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
      const logout = a.op === "logout" || a.op === "logoutAll";
      if (bot) {
        if (!rehearsalEnabled) advance(s, now);
        syncMember(s, a, env("GUILD_ID"), env("ADMIN_ROLES") || "");
        if (a.op === "link") {
          check(active(s, a.uid), "Acceso restringido. Contacta con el staff.");
          out = {
            link: env("SITE_ORIGIN") + "/#login=" + token(a.uid, "login", 300),
          };
        } else out = { ok: true };
        if (avatarWarning) out.avatarWarning = avatarWarning;
      } else {
        let u = practice
          ? a.asMember
            ? "100000000000000002"
            : "100000000000000001"
          : "1";
        if (!local) {
          const login = a.op === "login",
            raw = cookies.get("anilist")?.value || "",
            key = hash(login ? String(a.token) : raw),
            ticket = s.tickets[key];
          if (
            !ticket ||
            !active(s, ticket.uid) ||
            (login
              ? ticket.kind !== "login"
              : sessionAction(s, key, a.op, Date.now()) === "invalid")
          ) {
            return reply(
              {
                error:
                  "Para iniciar sesión, escribe /aniversario en el servidor de Discord de Añilist y pulsa «Participar» en la respuesta del bot.",
              },
              401,
            );
          }
          u = ticket.uid;
          if (login) {
            delete s.tickets[key];
            session = token(u, "session", sessionSeconds);
            a.op = "read";
          } else if (!logout) session = raw;
        }
        if (logout) out = { signedOut: true };
        else if ((!local && rehearsalEnabled) || practice)
          out = rehearse(s, u, a);
        else {
          if (local && a.op === "simulate") {
            check(
              [1, 22, 29, 182, 183, 184, 185, 188].includes(a.day) &&
                a.day >= s.day,
            );
            s.day = a.day;
            now = new Date(Date.UTC(2027, 0, a.day, 12));
          } else if (local && a.op === "reset") {
            s = { ...initial(true), home: s.home };
            now = new Date(Date.UTC(2027, 0, 1, 12));
          } else apply(s, u, a, now);
          out = { ...view(s, u, now), local, day: local ? s.day : undefined };
        }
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
      if (out.signedOut && !local) cookies.delete("anilist", { path: "/" });
      if (session)
        cookies.set("anilist", session, {
          httpOnly: true,
          secure: true,
          path: "/",
          sameSite: "lax",
          maxAge: sessionSeconds,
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
