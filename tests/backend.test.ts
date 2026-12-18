import { SignJWT } from "jose";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// كوكيز في الذاكرة بدل كوكيز Next.js
const jar = new Map<string, { value: string; options?: Record<string, unknown> }>();
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
const gmailSend = vi.hoisted(() => vi.fn(async (message: Record<string, unknown>) => ({ message })));
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail: gmailSend }) } }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options: Record<string, unknown>) =>
      jar.set(name, { value, options }),
    delete: (name: string) => jar.delete(name),
  }),
}));

import { signIn, signOut, signUp } from "@/actions/auth";
import { requestPasswordReset, resendVerification, resetPassword, verifyEmail } from "@/actions/email";
import { deleteLandmark, reviewLandmark, saveLandmark, setArchived, submitLandmark } from "@/actions/landmarks";
import sharp from "sharp";
import { safeNext } from "@/lib/redirect";
import { GET as narrationRoute } from "@/app/landmarks/[id]/audio/route";
import { cluster } from "@/lib/cluster";
import { checkIn } from "@/actions/passport";
import { landmarks as seed } from "../prisma/data/landmarks";
import { deleteTaxonomy, saveEra, saveGovernorate } from "@/actions/taxonomy";
import { markBadgesSeen } from "@/actions/passport";
import { updateProfile } from "@/actions/account";
import { deleteBadge, deleteRank, saveBadge, saveRank } from "@/actions/badges";
import { distanceMeters, EGYPT_BOUNDS } from "@/lib/geo";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE } from "@/lib/session";
import { getCurrentUser } from "@/server/auth";
import { listApprovedLandmarks, listPendingLandmarks } from "@/server/landmarks";
import { getMyPassport } from "@/server/passport";

const PASSWORD = "correct-horse-battery";
const visitor = { name: "زائر", email: "visitor@example.test", password: PASSWORD };
const admin = { email: "admin@example.test", password: PASSWORD };

const suggestion = {
  title: "معلم تجريبي",
  governorate: "LUXOR",
  era: "PHARAONIC",
  description: "وصف تجريبي طويل بما يكفي للتحقق من صحته.",
  historicalStory: "قصة تاريخية تجريبية طويلة بما يكفي لتجاوز الحد الأدنى المطلوب في التحقق.",
  latitude: 25.7188,
  longitude: 32.6573,
  audioText: "نص صوتي تجريبي طويل بما يكفي.",
};

const toForm = (values: Record<string, unknown>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(values)) form.set(k, v instanceof Blob ? v : String(v));
  return form;
};

async function submitAsVisitor(overrides: Record<string, unknown> = {}) {
  await signIn(visitor);
  // الاختبارات تضيف أماكن أكثر مما يسمح به حد الساعة
  await prisma.rateLimit.deleteMany({ where: { key: { startsWith: "submit:" } } });
  const res = await submitLandmark(toForm({ ...suggestion, ...overrides }));
  if (!res.ok) throw new Error(res.error);
  return res.data.id;
}

async function approve(landmarkId: string) {
  await signIn(admin);
  return reviewLandmark({ landmarkId, decision: "APPROVED" });
}

beforeAll(async () => {
  await prisma.user.create({
    data: {
      name: "مشرف",
      email: admin.email,
      role: "ADMIN",
      password: await hashPassword(PASSWORD),
    },
  });
});

afterEach(() => {
  jar.clear();
  vi.unstubAllEnvs();
});

describe("authentication", () => {
  it("limits repeated sign-in attempts for one email", async () => {
    const attempt = () => signIn({ email: "nobody@example.test", password: PASSWORD });
    for (let i = 0; i < 5; i++) expect(await attempt()).toMatchObject({ code: "UNAUTHENTICATED" });
    expect(await attempt()).toMatchObject({ code: "RATE_LIMITED" });
  });

  it("signs up as USER even when a role is sent, and hides the password", async () => {
    const res = await signUp({ ...visitor, role: "ADMIN" });
    expect(res).toMatchObject({ ok: true, data: { role: "USER" } });
    expect(jar.get(SESSION_COOKIE)?.options).toMatchObject({ httpOnly: true, sameSite: "lax" });

    const current = await getCurrentUser();
    expect(current?.email).toBe(visitor.email);
    expect(current).not.toHaveProperty("password");

    const stored = await prisma.user.findUniqueOrThrow({
      where: { email: visitor.email },
      omit: { password: false },
    });
    expect(stored.password).toMatch(/^\$2[aby]\$12\$/);
  });

  it("rejects a duplicate email regardless of case", async () => {
    const res = await signUp({ ...visitor, email: "VISITOR@example.test" });
    expect(res).toMatchObject({ ok: false, code: "CONFLICT" });
  });

  it("gives the same error for a wrong password and an unknown email", async () => {
    const wrong = await signIn({ email: visitor.email, password: "nope-nope" });
    const unknown = await signIn({ email: "ghost@example.test", password: "nope-nope" });
    expect(wrong).toMatchObject({ ok: false, code: "UNAUTHENTICATED" });
    expect(unknown).toEqual(wrong);
    expect(jar.size).toBe(0);
  });

  it("limits repeated failed sign-ins", async () => {
    const attempt = () => signIn({ email: "brute@example.test", password: "nope-nope" });
    for (let i = 0; i < 5; i++) await attempt();
    expect(await attempt()).toMatchObject({ code: "RATE_LIMITED" });
  });

  it("signs out", async () => {
    await signIn(visitor);
    await signOut();
    expect(await getCurrentUser()).toBeNull();
  });

  it("ignores a session signed with another key", async () => {
    const user = await prisma.user.findUniqueOrThrow({ where: { email: admin.email } });
    const forged = await new SignJWT()
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode("an-attacker-key-that-is-long-enough-123"));
    jar.set(SESSION_COOKIE, { value: forged });
    expect(await getCurrentUser()).toBeNull();
  });
});

describe("roles and review", () => {
  it("requires sign-in to submit", async () => {
    expect(await submitLandmark(toForm(suggestion))).toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("stores submissions as PENDING with a derived region", async () => {
    const id = await submitAsVisitor({ status: "APPROVED", region: "SINAI" });
    const row = await prisma.landmark.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "PENDING", region: "UPPER_EGYPT" });
    expect((await listApprovedLandmarks()).map((l) => l.id)).not.toContain(id);
  });

  it("rejects invalid input", async () => {
    await signIn(visitor);
    for (const bad of [{ latitude: 51.5 }, { image: new File(["<svg/>"], "x.png", { type: "image/png" }) }]) {
      expect(await submitLandmark(toForm({ ...suggestion, ...bad }))).toMatchObject({ code: "INVALID" });
    }
  });

  it("blocks a USER from reviewing or listing pending items", async () => {
    const landmarkId = await submitAsVisitor();
    expect(await reviewLandmark({ landmarkId, decision: "APPROVED" })).toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(listPendingLandmarks()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("lets an ADMIN decide once", async () => {
    const landmarkId = await submitAsVisitor();
    await signIn(admin);
    expect(await reviewLandmark({ landmarkId, decision: "REJECTED" })).toMatchObject({
      data: { status: "REJECTED" },
    });
    expect(await reviewLandmark({ landmarkId, decision: "APPROVED" })).toMatchObject({
      code: "NOT_FOUND",
    });
  });
});

describe("passport GPS check-in", () => {
  const near = { latitude: 25.7189, longitude: 32.6574, accuracy: 20 };
  const far = { latitude: 30.05, longitude: 31.26, accuracy: 20 };

  it("refuses far or missing locations and awards one stamp when near", async () => {
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    await signIn(visitor);

    expect(await checkIn({ landmarkId, ...far })).toMatchObject({ code: "TOO_FAR" });
    expect(await checkIn({ landmarkId })).toMatchObject({ code: "INVALID" });
    expect(await checkIn({ landmarkId, ...near, accuracy: 5000 })).toMatchObject({ code: "INVALID" });
    expect(await checkIn({ landmarkId, ...near, accuracy: undefined })).toMatchObject({ code: "INVALID" });
    expect(await checkIn({ landmarkId, ...near })).toMatchObject({
      data: { verifiedByGps: true },
    });
    expect(await checkIn({ landmarkId, ...near })).toMatchObject({ code: "CONFLICT" });
    expect((await getMyPassport()).earned).toBe(1);
  });

  it("refuses a second stamp too far away to reach in time", async () => {
    const first = await submitAsVisitor();
    await approve(first);
    // أسوان: نحو 180 كم من الأقصر
    const aswan = { latitude: 24.0889, longitude: 32.8998 };
    const second = await submitAsVisitor({ governorate: "ASWAN", ...aswan });
    await approve(second);
    await signUp({ name: "مسافر", email: "traveller@example.test", password: PASSWORD });
    expect(await checkIn({ landmarkId: first, ...near })).toMatchObject({ ok: true });
    const jump = () => checkIn({ landmarkId: second, ...aswan, accuracy: 20 });
    expect(await jump()).toMatchObject({ code: "TOO_FAR" });
    // بعد وقت كافٍ للسفر يُقبل
    await prisma.stamp.updateMany({ where: { landmarkId: first }, data: { earnedAt: new Date(Date.now() - 2 * 3_600_000) } });
    expect(await jump()).toMatchObject({ ok: true });
  }, 30_000);

  it("skips the distance check only in demo mode, and marks the stamp", async () => {
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    await signIn(visitor);
    vi.stubEnv("DEMO_CHECKIN", "true");
    expect(await checkIn({ landmarkId, ...far })).toMatchObject({
      data: { verifiedByGps: false },
    });
  });

  it("does not stamp unapproved landmarks", async () => {
    const landmarkId = await submitAsVisitor();
    expect(await checkIn({ landmarkId, ...near })).toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("admin management", () => {
  const adminValues = { ...suggestion, checkInRadiusM: 500 };

  it("blocks a USER from creating, archiving and deleting", async () => {
    await signIn(visitor);
    expect(await saveLandmark(toForm(adminValues))).toMatchObject({ code: "FORBIDDEN" });
    expect(await setArchived({ landmarkId: "x", archived: true })).toMatchObject({ code: "FORBIDDEN" });
    expect(await deleteLandmark({ landmarkId: "x" })).toMatchObject({ code: "FORBIDDEN" });
  });

  it("re-encodes an uploaded image and keeps it on a later edit", async () => {
    const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#123456" } }).png().toBuffer();
    await signIn(admin);
    const res = await saveLandmark(toForm({ ...adminValues, image: new File([new Uint8Array(png)], "a.png") }));
    if (!res.ok) throw new Error(res.error);
    const created = await prisma.landmark.findUniqueOrThrow({ where: { id: res.data.id } });
    expect(created.imageUrl).toMatch(/^\/uploads\/[0-9a-f-]{36}\.webp$/);
    expect(created.status).toBe("APPROVED");

    await saveLandmark(toForm({ ...adminValues, id: created.id, title: "اسم معدل" }));
    const edited = await prisma.landmark.findUniqueOrThrow({ where: { id: created.id } });
    expect(edited).toMatchObject({ title: "اسم معدل", imageUrl: created.imageUrl });
    expect(await deleteLandmark({ landmarkId: created.id })).toMatchObject({ ok: true });
  });

  it("archives a stamped landmark, keeps the stamp and refuses to delete it", async () => {
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    await signIn(visitor);
    await checkIn({ landmarkId, latitude: suggestion.latitude, longitude: suggestion.longitude, accuracy: 20 });
    const before = (await getMyPassport()).stamps.length;

    await signIn(admin);
    expect(await deleteLandmark({ landmarkId })).toMatchObject({ code: "CONFLICT" });
    await setArchived({ landmarkId, archived: true });
    expect((await listApprovedLandmarks()).map((l) => l.id)).not.toContain(landmarkId);

    await signIn(visitor);
    expect((await getMyPassport()).stamps).toHaveLength(before);
  });

  it("only redirects to internal paths after sign-in", () => {
    expect(safeNext("/landmarks/lm-dahshur")).toBe("/landmarks/lm-dahshur");
    for (const bad of ["//evil.test", "/\\evil.test", "https://evil.test", undefined]) {
      expect(safeNext(bad)).toBe("/passport");
    }
  });
});

describe("reference data", () => {
  it("ships all 27 governorates and 5 eras", async () => {
    expect(await prisma.governorate.count()).toBe(27);
    expect(await prisma.era.count()).toBe(5);
  });

  it("measures Cairo to Alexandria at about 180 km", () => {
    const km = distanceMeters(30.0444, 31.2357, 31.2001, 29.9187) / 1000;
    expect(km).toBeGreaterThan(170);
    expect(km).toBeLessThan(190);
  });

  it("seeds 12 unique landmarks inside Egypt covering every region", async () => {
    expect(new Set(seed.map((l) => l.id)).size).toBe(12);
    const regions = new Map((await prisma.governorate.findMany()).map((g) => [g.code, g.region]));
    expect(new Set(seed.map((l) => regions.get(l.governorate))).size).toBe(5);
    for (const l of seed) {
      expect(l.latitude).toBeGreaterThan(EGYPT_BOUNDS.minLat);
      expect(l.latitude).toBeLessThan(EGYPT_BOUNDS.maxLat);
      expect(l.longitude).toBeGreaterThan(EGYPT_BOUNDS.minLng);
      expect(l.longitude).toBeLessThan(EGYPT_BOUNDS.maxLng);
    }
  });
});

describe("badges", () => {
  it("awards a badge with the stamp, reports it once and keeps it", async () => {
    await signUp({ name: "جامع", email: "collector@example.test", password: PASSWORD });
    const user = await getCurrentUser();
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    await signIn({ email: "collector@example.test", password: PASSWORD });

    const res = await checkIn({ landmarkId, latitude: suggestion.latitude, longitude: suggestion.longitude, accuracy: 20 });
    if (!res.ok) throw new Error(res.error);
    expect(res.data.badges.map((b) => b.id)).toContain("first");

    await markBadgesSeen(res.data.badges.map((b) => b.id));
    expect((await getMyPassport()).badges.filter((b) => b.unseen)).toEqual([]);

    // إزالة الختم لا تسحب الوسام
    await prisma.stamp.deleteMany({ where: { userId: user!.id } });
    expect((await getMyPassport()).badges.find((b) => b.id === "first")?.earnedAt).toBeInstanceOf(Date);
  });
});

describe("governorates and eras", () => {
  it("is closed to a USER", async () => {
    await signIn(visitor);
    expect(await saveEra(toForm({ name: "جديد", art: "COPTIC", sortOrder: 9 }))).toMatchObject({ code: "FORBIDDEN" });
    expect(await deleteTaxonomy({ kind: "governorate", code: "SUEZ" })).toMatchObject({ code: "FORBIDDEN" });
  });

  it("lets an ADMIN add, use, rename and delete", async () => {
    await signIn(admin);
    const added = await saveEra(toForm({ name: "العصر الحديث", art: "COPTIC", sortOrder: 9 }));
    if (!added.ok) throw new Error(added.error);
    expect(await saveEra(toForm({ name: "العصر الحديث", art: "COPTIC", sortOrder: 9 }))).toMatchObject({ code: "CONFLICT" });

    const made = await saveLandmark(toForm({ ...suggestion, era: added.data.code, checkInRadiusM: 500 }));
    if (!made.ok) throw new Error(made.error);
    expect(await deleteTaxonomy({ kind: "era", code: added.data.code })).toMatchObject({ code: "CONFLICT" });
    await deleteLandmark({ landmarkId: made.data.id });
    expect(await deleteTaxonomy({ kind: "era", code: added.data.code })).toMatchObject({ ok: true });
    expect(await saveLandmark(toForm({ ...suggestion, era: added.data.code, checkInRadiusM: 500 }))).toMatchObject({ code: "INVALID" });
  });

  it("moves places to the new region when a governorate changes", async () => {
    const landmarkId = await submitAsVisitor({ governorate: "ASWAN" });
    await signIn(admin);
    const aswan = await prisma.governorate.findUniqueOrThrow({ where: { code: "ASWAN" } });
    expect(await saveGovernorate(toForm({ ...aswan, region: "SINAI" }))).toMatchObject({ ok: true });
    expect((await prisma.landmark.findUniqueOrThrow({ where: { id: landmarkId } })).region).toBe("SINAI");
  });
});

describe("badges and titles management", () => {
  it("is closed to a USER", async () => {
    await signIn(visitor);
    expect(await saveRank(toForm({ name: "لقب", minStamps: 2 }))).toMatchObject({ code: "FORBIDDEN" });
    expect(await deleteBadge({ id: "first" })).toMatchObject({ code: "FORBIDDEN" });
  });

  it("awards a custom place badge, and deleting it takes it back", async () => {
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    const made = await saveBadge(toForm({ title: "وسام المكان", rule: "PLACE", targetPlace: landmarkId, motif: "pin", sortOrder: 1, active: "on" }));
    if (!made.ok) throw new Error(made.error);

    await signIn(visitor);
    const res = await checkIn({ landmarkId, latitude: suggestion.latitude, longitude: suggestion.longitude, accuracy: 20 });
    if (!res.ok) throw new Error(res.error);
    expect(res.data.badges.map((b) => b.id)).toContain(made.data.id);

    await signIn(admin);
    await deleteBadge({ id: made.data.id });
    expect(await prisma.award.count({ where: { badgeId: made.data.id } })).toBe(0);
  });

  it("keeps the starting title and rejects duplicates", async () => {
    await signIn(admin);
    expect(await deleteRank({ id: "rank-0" })).toMatchObject({ code: "CONFLICT" });
    expect(await saveRank(toForm({ id: "rank-0", name: "بداية", minStamps: 3 }))).toMatchObject({ code: "INVALID" });
    expect(await saveRank(toForm({ name: "جديد", minStamps: 4 }))).toMatchObject({ code: "CONFLICT" });
  });
});

describe("account", () => {
  it("changes only the signed-in user's name and photo", async () => {
    expect(await updateProfile(toForm({ name: "اسم" }))).toMatchObject({ code: "UNAUTHENTICATED" });
    await signIn(visitor);
    const png = await sharp({ create: { width: 50, height: 20, channels: 3, background: "#654321" } }).png().toBuffer();
    const res = await updateProfile(toForm({ name: "اسم جديد", role: "ADMIN", photo: new File([new Uint8Array(png)], "me.png") }));
    if (!res.ok) throw new Error(res.error);
    expect(res.data.avatarUrl).toMatch(/^\/uploads\//);
    expect(await prisma.user.findUniqueOrThrow({ where: { email: visitor.email } })).toMatchObject({ name: "اسم جديد", role: "USER" });
    expect(await updateProfile(toForm({ name: "اسم جديد", removePhoto: "on" }))).toMatchObject({ data: { avatarUrl: null } });
  });
});

describe("map clustering", () => {
  it("keeps every point exactly once and spaces the groups apart", () => {
    const points = Array.from({ length: 2000 }, (_, i) => ({ i, x: (i * 37) % 500, y: (i * 91) % 500 }));
    const groups = cluster(points, (p) => [p.x, p.y], 40);
    expect(groups.flatMap((g) => g.items.map((p) => p.i)).sort((a, b) => a - b)).toEqual(points.map((p) => p.i));
    expect(groups.length).toBeLessThan(200);
    for (const a of groups) for (const b of groups) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(40);
  });
});

describe("narration", () => {
  const listen = (id: string, range?: string) =>
    narrationRoute(new Request("http://localhost/audio", { headers: range ? { range } : {} }), { params: Promise.resolve({ id }) });

  it("is off without a key, and generates each story only once", async () => {
    const id = await submitAsVisitor();
    await approve(id);
    vi.stubEnv("ELEVENLABS_API_KEY", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    expect((await listen(id)).status).toBe(404);

    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID", `test-${Date.now()}`);
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1, 2, 3, 4])));
    vi.stubGlobal("fetch", fetchMock);
    const [a, b] = await Promise.all([listen(id), listen(id)]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const part = await listen(id, "bytes=1-2");
    expect([...new Uint8Array(await part.arrayBuffer())]).toEqual([2, 3]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((await listen("missing")).status).toBe(404);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("limits new recordings per visitor, never replays", async () => {
    const ids: string[] = [];
    for (let i = 0; i < 6; i++) {
      const id = await submitAsVisitor({ title: `معلم الحد ${i}` });
      await approve(id);
      ids.push(id);
    }
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID", `limit-${Date.now()}`);
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([1])));
    vi.stubGlobal("fetch", fetchMock);
    const from = (ip: string, id: string) =>
      narrationRoute(new Request("http://localhost/audio", { headers: { "x-forwarded-for": ip } }), { params: Promise.resolve({ id }) });

    for (const id of ids.slice(0, 5)) expect((await from("10.0.0.1", id)).status).toBe(200);
    expect((await from("10.0.0.1", ids[5])).status).toBe(429);
    expect((await from("10.0.0.1", ids[0])).status).toBe(200);
    expect((await from("10.0.0.2", ids[5])).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(6);
    vi.unstubAllGlobals();
  }, 30_000);

  it("switches to Gemini only when the ElevenLabs credits run out", async () => {
    const id = await submitAsVisitor();
    await approve(id);
    vi.stubEnv("ELEVENLABS_API_KEY", "test-key");
    vi.stubEnv("ELEVENLABS_VOICE_ID", `backup-${Date.now()}`);
    vi.stubEnv("GEMINI_API_KEY", "backup-key");
    let failure = { status: 500, body: "server error" };
    const fetchMock = vi.fn(async (url: string) =>
      url.startsWith("https://api.elevenlabs.io/")
        ? new Response(failure.body, { status: failure.status })
        : Response.json({ candidates: [{ content: { parts: [{ inlineData: { data: Buffer.from("RIFF").toString("base64") } }] } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect((await listen(id)).status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    failure = { status: 401, body: '{"detail":{"status":"quota_exceeded"}}' };
    const spoken = await listen(id);
    expect(spoken.headers.get("content-type")).toBe("audio/wav");
    expect(await spoken.text()).toBe("RIFF");
    await listen(id);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});

describe("email verification and password reset", () => {
  const person = { name: "صاحب بريد", email: "mailer@example.test", password: PASSWORD };

  // الرابط الذي طُبع بدل الإرسال الحقيقي
  const sentLinks = () => {
    const logged: string[] = [];
    vi.spyOn(console, "info").mockImplementation((message: string) => void logged.push(String(message)));
    return () => new URL(logged.at(-1)!.split("\n").at(-1)!);
  };
  const tokenOf = (url: URL) => url.searchParams.get("token")!;

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    await prisma.rateLimit.deleteMany();
    await prisma.user.deleteMany({ where: { email: person.email } });
  });

  it("sends a link at sign-up and verifies once", async () => {
    const lastLink = sentLinks();
    await signUp(person);
    const url = lastLink();
    expect(url.pathname).toBe("/verify-email");

    expect((await prisma.user.findUnique({ where: { email: person.email } }))!.emailVerifiedAt).toBeNull();
    expect(await verifyEmail({ token: "x".repeat(43) })).toMatchObject({ code: "INVALID" });
    expect(await verifyEmail({ token: tokenOf(url) })).toMatchObject({ ok: true });
    expect((await prisma.user.findUnique({ where: { email: person.email } }))!.emailVerifiedAt).not.toBeNull();
    expect(await verifyEmail({ token: tokenOf(url) })).toMatchObject({ code: "INVALID" });
  });

  it("stores only a hash and rejects an expired link", async () => {
    const lastLink = sentLinks();
    await signUp(person);
    const token = tokenOf(lastLink());
    const rows = await prisma.authToken.findMany();
    expect(rows.some((r) => r.tokenHash === token)).toBe(false);
    await prisma.authToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await verifyEmail({ token })).toMatchObject({ code: "INVALID" });
  });

  it("answers the same for unknown emails and resets the password once", async () => {
    await signUp(person);
    jar.clear();
    const lastLink = sentLinks();
    const info = vi.mocked(console.info);

    expect(await requestPasswordReset({ email: "nobody@example.test" })).toMatchObject({ ok: true });
    expect(info).not.toHaveBeenCalled();

    expect(await requestPasswordReset({ email: person.email })).toMatchObject({ ok: true });
    const url = lastLink();
    expect(url.pathname).toBe("/reset-password");

    const newPassword = "brand-new-password";
    expect(await resetPassword({ token: tokenOf(url), password: "short" })).toMatchObject({ ok: false });
    expect(await resetPassword({ token: tokenOf(url), password: newPassword })).toMatchObject({ ok: true });
    expect(await resetPassword({ token: tokenOf(url), password: newPassword })).toMatchObject({ code: "INVALID" });

    expect(await signIn({ email: person.email, password: PASSWORD })).toMatchObject({ code: "UNAUTHENTICATED" });
    expect(await signIn({ email: person.email, password: newPassword })).toMatchObject({ ok: true });
    // وصول الرابط إلى البريد يثبت ملكيته
    expect((await prisma.user.findUnique({ where: { email: person.email } }))!.emailVerifiedAt).not.toBeNull();
  });

  it("falls back to Gmail when Resend is missing or fails", async () => {
    vi.stubEnv("GMAIL_USER", "sender@example.test");
    vi.stubEnv("GMAIL_APP_PASSWORD", "abcd efgh ijkl mnop");
    gmailSend.mockClear();

    // Resend غير مضبوط: جيميل مباشرة
    await signUp(person);
    expect(gmailSend).toHaveBeenCalledTimes(1);
    expect(gmailSend.mock.calls[0][0]).toMatchObject({ to: person.email });

    // Resend يرفض: جيميل بعده
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("MAIL_FROM", "Test <no-reply@example.test>");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const refused = vi.fn(async () => new Response("{}", { status: 500 }));
    vi.stubGlobal("fetch", refused);
    jar.clear();
    expect(await requestPasswordReset({ email: person.email })).toMatchObject({ ok: true });
    expect(refused).toHaveBeenCalledTimes(1);
    expect(gmailSend).toHaveBeenCalledTimes(2);
  });

  it("limits reset requests per email", async () => {
    await signUp(person);
    sentLinks();
    for (let i = 0; i < 3; i++) await requestPasswordReset({ email: person.email });
    expect(await requestPasswordReset({ email: person.email })).toMatchObject({ code: "RATE_LIMITED" });
  });

  it("requires a verified email for stamps only when mail is configured", async () => {
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    sentLinks();
    await signUp(person);
    const here = { landmarkId, latitude: suggestion.latitude, longitude: suggestion.longitude, accuracy: 20 };

    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("MAIL_FROM", "Test <no-reply@example.test>");
    const sent = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", sent);
    expect(await checkIn(here)).toMatchObject({ code: "FORBIDDEN" });

    expect(await resendVerification()).toMatchObject({ ok: true });
    const body = JSON.parse((sent.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.to).toBe(person.email);
    expect(body.html).toContain("/verify-email?token=");

    const token = /token=([\w-]+)/.exec(body.text)![1];
    expect(await verifyEmail({ token })).toMatchObject({ ok: true });
    expect(await checkIn(here)).toMatchObject({ ok: true });
  });
});
