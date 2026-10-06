import { Plus } from "lucide-react";

type SiteHeaderProps = {
  current?: "agenda" | "review";
};

export function SiteHeader({ current = "agenda" }: SiteHeaderProps) {
  return (
    <header className="bg-[#050505] text-white">
      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-8 px-5 py-5 sm:px-8 lg:px-10">
        <a href="/" aria-label="Agenda CSMV, inicio" className="shrink-0">
          <img
            src="/logo-csmv.svg"
            alt="Conservatori Superior de Música Joaquín Rodrigo de València"
            className="h-[70px] w-auto sm:h-[82px]"
          />
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-8 text-[0.84rem] font-semibold uppercase tracking-[0.08em] md:flex"
        >
          <a
            className={
              current === "agenda"
                ? "border-b-2 border-[#f7a812] py-2"
                : "py-2 text-white/72 transition-colors hover:text-white"
            }
            href="/#agenda"
          >
            Agenda
          </a>
          <a className="py-2 text-white/72 transition-colors hover:text-white" href="/#proponer">
            Proponer evento
          </a>
          <a
            className={
              current === "review"
                ? "border-b-2 border-[#f7a812] py-2"
                : "py-2 text-white/72 transition-colors hover:text-white"
            }
            href="/revision"
          >
            Revisión
          </a>
        </nav>

        <a
          href={current === "review" ? "/" : "/#proponer"}
          className="inline-flex min-h-11 items-center gap-2 bg-[#f7a812] px-4 text-sm font-bold uppercase tracking-[0.04em] text-black transition-colors hover:bg-[#ffbe32] md:hidden"
        >
          <Plus aria-hidden="true" className="size-4" />
          {current === "review" ? "Agenda" : "Proponer"}
        </a>
      </div>
    </header>
  );
}
