import { SignJWT } from "jose";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// كوكيز في الذاكرة بدل كوكيز Next.js
const jar = new Map<string, { value: string; options?: Record<string, unknown> }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options: Record<string, unknown>) =>
      jar.set(name, { value, options }),
    delete: (name: string) => jar.delete(name),
  }),
}));

import { signIn, signOut, signUp } from "@/actions/auth";
import { reviewLandmark, submitLandmark } from "@/actions/landmarks";
import { checkIn } from "@/actions/passport";
import { landmarks as seed } from "../prisma/data/landmarks";
import { Governorate } from "@/generated/prisma/enums";
import { distanceMeters, EGYPT_BOUNDS } from "@/lib/geo";
import { hashPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";
import { REGION_BY_GOVERNORATE } from "@/lib/regions";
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
  imageUrl: "/images/landmarks/pharaonic.svg",
  audioText: "نص صوتي تجريبي طويل بما يكفي.",
};

async function submitAsVisitor(overrides: Record<string, unknown> = {}) {
  await signIn(visitor);
  const res = await submitLandmark({ ...suggestion, ...overrides });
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
    expect(await submitLandmark(suggestion)).toMatchObject({ code: "UNAUTHENTICATED" });
  });

  it("stores submissions as PENDING with a derived region", async () => {
    const id = await submitAsVisitor({ status: "APPROVED", region: "SINAI" });
    const row = await prisma.landmark.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "PENDING", region: "UPPER_EGYPT" });
    expect((await listApprovedLandmarks()).map((l) => l.id)).not.toContain(id);
  });

  it("rejects invalid input", async () => {
    await signIn(visitor);
    for (const bad of [{ latitude: 51.5 }, { imageUrl: "javascript:alert(1)" }]) {
      expect(await submitLandmark({ ...suggestion, ...bad })).toMatchObject({ code: "INVALID" });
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
  const near = { latitude: 25.7189, longitude: 32.6574 };
  const far = { latitude: 30.05, longitude: 31.26 };

  it("refuses far or missing locations and awards one stamp when near", async () => {
    const landmarkId = await submitAsVisitor();
    await approve(landmarkId);
    await signIn(visitor);

    expect(await checkIn({ landmarkId, ...far })).toMatchObject({ code: "TOO_FAR" });
    expect(await checkIn({ landmarkId })).toMatchObject({ code: "INVALID" });
    expect(await checkIn({ landmarkId, ...near })).toMatchObject({
      data: { verifiedByGps: true },
    });
    expect(await checkIn({ landmarkId, ...near })).toMatchObject({ code: "CONFLICT" });
    expect((await getMyPassport()).earned).toBe(1);
  });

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

describe("reference data", () => {
  it("maps all 27 governorates", () => {
    expect(Object.keys(Governorate)).toHaveLength(27);
    expect(Object.keys(REGION_BY_GOVERNORATE)).toHaveLength(27);
  });

  it("measures Cairo to Alexandria at about 180 km", () => {
    const km = distanceMeters(30.0444, 31.2357, 31.2001, 29.9187) / 1000;
    expect(km).toBeGreaterThan(170);
    expect(km).toBeLessThan(190);
  });

  it("seeds 12 unique landmarks inside Egypt covering every region", () => {
    expect(new Set(seed.map((l) => l.id)).size).toBe(12);
    expect(new Set(seed.map((l) => REGION_BY_GOVERNORATE[l.governorate])).size).toBe(5);
    for (const l of seed) {
      expect(l.latitude).toBeGreaterThan(EGYPT_BOUNDS.minLat);
      expect(l.latitude).toBeLessThan(EGYPT_BOUNDS.maxLat);
      expect(l.longitude).toBeGreaterThan(EGYPT_BOUNDS.minLng);
      expect(l.longitude).toBeLessThan(EGYPT_BOUNDS.maxLng);
    }
  });
});
