export type ErrorCode = "invalid" | "rate" | "quota" | "ai" | "notFound" | "paused" | "pdf" | "tooLarge" | "credentials" | "exists" | "updated" | "generic";

export class AppError extends Error {
  constructor(public code: ErrorCode, public status = 400) {
    super(code);
  }
}
