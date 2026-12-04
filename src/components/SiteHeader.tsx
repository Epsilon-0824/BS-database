import Link from "next/link";
import { Layers, Search, Sparkles } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-800/80 bg-[#0b101b]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 text-sm font-bold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-gradient-to-br from-amber-500/25 via-red-500/20 to-sky-500/25 shadow-inner">
              <Sparkles className="h-4 w-4 text-amber-300 transition-transform group-hover:scale-110" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-extrabold tracking-wide text-slate-100">
                BS<span className="text-amber-400">META</span> DB
              </span>
              <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                Brave Era Archive
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800/80 hover:text-white"
            >
              <Search className="h-3.5 w-3.5 text-amber-400" />
              Card Search
            </Link>
            <Link
              href="/sets"
              className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800/80 hover:text-white"
            >
              <Layers className="h-3.5 w-3.5 text-sky-400" />
              Sets (BS01–BS13 & SD01–SD08)
            </Link>
          </nav>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="rounded-full border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-300">
            English • Classic &amp; Brave Era
          </span>
        </div>
      </div>
    </header>
  );
}
