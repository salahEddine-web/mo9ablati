import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { AppError, type ErrorCode } from "@/server/errors";

export type State = { error?: ErrorCode; ok?: boolean };

export async function run(fn: () => Promise<void>): Promise<State> {
  try {
    await fn();
    return { ok: true };
  } catch (error) {
    unstable_rethrow(error); // redirections Next.js
    if (error instanceof AppError) return { error: error.code };
    if (error instanceof ZodError) return { error: "invalid" };
    console.error(error);
    return { error: "generic" };
  }
}
