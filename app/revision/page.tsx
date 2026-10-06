import { SiteHeader } from "@/components/site-header";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { ReviewClient } from "./review-client";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const user = await requireChatGPTUser("/revision");
  return (
    <div className="min-h-screen bg-[#fff8e8] text-[#0a0a0a]">
      <SiteHeader current="review" />
      <div className="bg-black text-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-5 sm:px-7 lg:px-10">
          <span className="text-xs font-bold uppercase tracking-[0.13em] text-[#f5bd24]">Sesión de revisión</span>
          <span className="text-sm text-white/65">{user.displayName}</span>
        </div>
      </div>
      <ReviewClient />
    </div>
  );
}
