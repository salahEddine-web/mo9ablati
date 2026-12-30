import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// Langue et redirections uniquement : les contrôles d'accès sont faits côté serveur.
export default createMiddleware(routing);

export const config = { matcher: "/((?!api|_next|_vercel|.*\\..*).*)" };
