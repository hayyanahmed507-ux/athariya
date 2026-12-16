// خطأ متوقع تُعرض رسالته العربية للمستخدم كما هي
export class AppError extends Error {
  constructor(
    public readonly code:
      | "UNAUTHENTICATED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "RATE_LIMITED"
      | "TOO_FAR"
      | "INVALID",
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
