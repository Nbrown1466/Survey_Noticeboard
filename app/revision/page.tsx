import { SiteHeader } from "@/components/site-header";
import { isReviewer } from "@/lib/review-auth";
import { ReviewLoginForm, ReviewLogoutButton } from "./login-form";
import { ReviewClient } from "./review-client";
import { SurveyResponses } from "./survey-responses";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  if (!(await isReviewer())) {
    return (
      <div className="min-h-screen bg-[#fff8e8] text-[#0a0a0a]">
        <SiteHeader current="review" />
        <ReviewLoginForm />
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-[#fff8e8] text-[#0a0a0a]">
      <SiteHeader current="review" />
      <div className="bg-black text-white">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-2 px-4 py-5 sm:px-7 lg:px-10">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-[#f5bd24]">Sesión de revisión</span>
          <ReviewLogoutButton />
        </div>
      </div>
      <nav aria-label="Secciones de adjudicación" className="border-b-2 border-black bg-white">
        <div className="mx-auto flex max-w-[1240px] gap-3 overflow-x-auto px-4 py-3 sm:px-7 lg:px-10">
          <a className="min-h-10 shrink-0 border-2 border-black bg-[#f5bd24] px-4 py-2 text-xs font-black uppercase" href="#event-review">
            Actuaciones
          </a>
          <a className="min-h-10 shrink-0 border-2 border-black bg-[#9a69ff] px-4 py-2 text-xs font-black uppercase" href="#opportunity-review">
            Tablón de músicos
          </a>
          <a className="min-h-10 shrink-0 border-2 border-black bg-[#b9f227] px-4 py-2 text-xs font-black uppercase" href="#survey-responses">
            Datos de la encuesta
          </a>
        </div>
      </nav>
      <ReviewClient />
      <SurveyResponses />
    </div>
  );
}
