import { order } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { SpinningLogo } from "./star";

// Exécuté avant le premier affichage : une ouverture par onglet, qu'un clic ou une touche écourte.
const SCRIPT = `try{if(!sessionStorage.getItem("splash")){sessionStorage.setItem("splash","1");let d=document.documentElement,off=()=>{delete d.dataset.splash};d.dataset.splash="";d.addEventListener("click",off,{once:true});d.addEventListener("keydown",off,{once:true});d.addEventListener("animationend",e=>{if(e.animationName==="splash-out")off()})}}catch{}`;

/** Écran d'ouverture : le logo tourne, le nom se compose lettre par lettre, puis la page apparaît. */
export function Splash({ tagline }: { tagline: string }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <div className="splash zellige no-print inset-0 z-100 place-items-center bg-ink px-6 text-ink-foreground" aria-hidden>
        <div className="flex flex-col items-center text-center">
          <SpinningLogo className="splash-logo size-28 sm:size-36" />
          <p className="mt-12 flex overflow-hidden font-display text-4xl font-semibold tracking-tight sm:text-6xl" dir="ltr">
            {[..."Mo9ablati"].map((letter, i) => <span key={i} className={cn("splash-letter", letter === "9" && "text-star")} style={order(i)}>{letter}</span>)}
          </p>
          <span className="splash-line mt-4 h-0.5 w-16 rounded-full bg-star" />
          <p className="splash-tagline mt-4 text-base text-ink-muted sm:text-lg">{tagline}</p>
        </div>
      </div>
    </>
  );
}
