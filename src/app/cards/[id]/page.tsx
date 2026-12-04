import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCardById } from "@/lib/queries";
import { CardDetailPanel } from "@/components/CardDetailPanel";

export const dynamic = "force-dynamic";

export default async function CardDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getCardById(id);

  if (!detail) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 lg:px-6">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Card Search
        </Link>

        <span className="font-mono text-xs text-slate-400">
          {detail.card.id}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-800/90 bg-[#0d1320] p-5 shadow-2xl sm:p-7">
        <CardDetailPanel detail={detail} />
      </div>
    </div>
  );
}
