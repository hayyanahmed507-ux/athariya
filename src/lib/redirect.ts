// يقبل مسارًا داخليًا فقط حتى لا يُستغل رابط الدخول للتحويل لموقع آخر
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/(?![/\\])[\w\-/]*$/.test(next) ? next : "/passport";
}
