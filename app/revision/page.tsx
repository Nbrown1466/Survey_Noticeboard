import { SiteHeader } from "@/components/site-header";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { ReviewClient } from "./review-client";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const user = await requireChatGPTUser("/revision");
  return (
    <div className="min-h-screen bg-white text-[#151515]">
      <SiteHeader current="review" />
      <div className="bg-black text-white">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-2 px-5 py-5 sm:px-8 lg:px-10">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-[#f7a812]">Sesión de revisión</span>
          <span className="text-sm text-white/65">{user.displayName}</span>
        </div>
      </div>
      <ReviewClient />
    </div>
  );
}
