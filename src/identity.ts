import { active, check, revoke, type State } from "./event.ts";

const idPattern = /^\d{16,21}$/;
const events = [
  "member_join",
  "member_leave",
  "member_update",
  "member_ban",
  "member_unban",
];

// The bot sends a small static copy. Never fetch arbitrary user-provided URLs.
function avatar(value: string | null) {
  if (value === null) return undefined;
  check(
    typeof value === "string" &&
      value.length <= 21900 &&
      /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
    "Se requiere un avatar PNG de hasta 16 KiB.",
  );
  const bytes = Buffer.from(value.slice(22), "base64");
  check(
    bytes.length >= 45 &&
      bytes.length <= 16384 &&
      bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
      bytes.toString("ascii", 12, 16) === "IHDR" &&
      bytes.toString("ascii", bytes.length - 8, bytes.length - 4) === "IEND",
  );
  const width = bytes.readUInt32BE(16);
  check(
    width > 0 && width <= 128 && width === bytes.readUInt32BE(20),
    "El avatar debe ser cuadrado y de hasta 128 px.",
  );
  return value;
}

export function syncMember(
  s: State,
  a: any,
  guild: string,
  adminRoles: string,
  now = Date.now(),
) {
  check(
    guild &&
      a.guild === guild &&
      typeof a.uid === "string" &&
      idPattern.test(a.uid),
  );
  const link = a.op === "link",
    uid = a.uid;
  check(link || events.includes(a.op), "Operación del bot no disponible");
  const stamp = link ? now : Date.parse(a.occurredAt);
  if (!link)
    check(
      typeof a.eventId === "string" &&
        a.eventId.length > 0 &&
        a.eventId.length <= 120 &&
        typeof a.occurredAt === "string" &&
        a.occurredAt.endsWith("Z") &&
        Number.isFinite(stamp) &&
        stamp <= now + 60000,
    );
  // Ignore unrelated server members, except bans requiring future review.
  if (!s.members[uid] && !link && a.op !== "member_ban") return;
  const member: State["members"][string] = s.members[uid] ?? {
    name: uid,
    admin: false,
    blocked: false,
  };
  if (!link && member.lastEvent === a.eventId) return;
  const identity = link || a.op === "member_join" || a.op === "member_update";
  if (identity && (link || stamp > (member.identityTime ?? -1))) {
    check(
      Array.isArray(a.roles) &&
        a.roles.every(
          (r: unknown) => typeof r === "string" && idPattern.test(r),
        ),
    );
    const name = [a.nick, a.globalName, a.username, a.name].find(
      (n) => typeof n === "string" && n.trim(),
    );
    if (name) member.name = name.trim().slice(0, 80);
    if (a.avatar !== undefined) member.avatar = avatar(a.avatar);
    member.admin = adminRoles
      .split(",")
      .some((r) => r.trim() && a.roles.includes(r.trim()));
    member.identityTime = stamp;
  }
  if (
    (a.op === "member_ban" || a.op === "member_unban") &&
    stamp > (member.banTime ?? -1)
  ) {
    member.banTime = stamp;
    member.banned = a.op === "member_ban";
    member.review = true;
  }
  if (
    a.op !== "member_update" &&
    a.op !== "member_unban" &&
    (link || stamp > (member.presenceTime ?? -1))
  ) {
    member.presenceTime = stamp;
    member.away = !(link || a.op === "member_join");
  }
  if (!link) member.lastEvent = a.eventId;
  s.members[uid] = member;
  if (!active(s, uid)) revoke(s, uid);
}

export const sessionSeconds = 7 * 24 * 3600;
export function sessionAction(s: State, key: string, op: string, now: number) {
  const ticket = s.tickets[key];
  if (
    !ticket ||
    ticket.kind !== "session" ||
    ticket.until <= now ||
    !active(s, ticket.uid)
  )
    return "invalid";
  if (op === "logoutAll" || op === "logout") {
    if (op === "logoutAll") revoke(s, ticket.uid);
    else delete s.tickets[key];
    return "closed";
  }
  ticket.until = now + sessionSeconds * 1000;
  return "renewed";
}
