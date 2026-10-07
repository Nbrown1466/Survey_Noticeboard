import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type SiteHeaderProps = {
  current?: "board" | "review";
};

export function SiteHeader({ current = "board" }: SiteHeaderProps) {
  return (
    <header className="border-b-2 border-black bg-black text-white">
      <div className="mx-auto flex min-h-20 max-w-[1240px] items-center justify-between gap-6 px-4 sm:px-7 lg:px-10">
        <Link href="/" aria-label="CSMV Notice Board, inicio" className="group flex items-center gap-3">
          <span className="text-xl font-black uppercase leading-none tracking-[-0.05em] sm:text-2xl">
            CSMV Notice Board
          </span>
          <span className="hidden border-l border-white/25 pl-3 text-[0.65rem] font-bold uppercase leading-[1.35] tracking-[0.16em] text-[#f5bd24] sm:block">
            València<br />hecho por estudiantes
          </span>
        </Link>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-7 text-xs font-bold uppercase tracking-[0.1em] md:flex"
        >
          <Link
            className={current === "board" ? "border-b-2 border-[#f5bd24] py-2" : "py-2 text-white/65 hover:text-white"}
            href="/#actuaciones"
          >
            Actuaciones
          </Link>
          <Link className="py-2 text-white/65 hover:text-white" href="/#tablon-musicos">
            Tablón de músicos
          </Link>
          {current === "review" ? (
            <Link className="border-b-2 border-[#f5bd24] py-2" href="/revision">Revisión</Link>
          ) : null}
        </nav>

        {current === "review" ? (
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 border-2 border-black bg-[#f5bd24] px-4 text-xs font-black uppercase tracking-[0.06em] text-black transition-transform hover:-translate-y-0.5"
          >
            <ArrowLeft aria-hidden="true" className="size-4" /> Volver
          </Link>
        ) : (
          <Link className="text-xs font-black uppercase tracking-[0.08em] text-[#f5bd24] md:hidden" href="/#tablon-musicos">
            Tablón
          </Link>
        )}
      </div>
    </header>
  );
}
