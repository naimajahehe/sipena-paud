import Link from "next/link";
import { GrassEdge, LogoMark, PlaygroundIllustration } from "@/components/BrandArt";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] bg-white lg:grid-cols-[1fr_1.1fr] lg:grid-rows-1">
      <div className="flex flex-col overflow-hidden bg-sky lg:order-2">
        <div className="flex items-center justify-between gap-4 pl-5 lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-10 w-10" />
            <span className="text-2xl font-extrabold">Tilik</span>
          </Link>
          <PlaygroundIllustration className="w-52 max-w-[55%]" />
        </div>
        <div className="mt-auto hidden px-12 pt-16 lg:block">
          <p className="max-w-lg text-balance text-4xl font-extrabold leading-tight">
            Amati, nilai, lalu cetak laporannya
          </p>
          <p className="mt-3 max-w-md text-lg">
            Evaluasi pembelajaran PAUD dengan 38 indikator dalam empat dimensi.
          </p>
        </div>
        <PlaygroundIllustration className="mt-8 hidden w-full lg:block" />
      </div>
      <main className="relative isolate flex flex-col overflow-x-clip px-5 pb-8 sm:px-10 lg:pt-8">
        <GrassEdge className="lg:hidden" />
        <Link href="/" className="hidden items-center gap-2.5 self-start lg:flex">
          <LogoMark className="h-10 w-10" />
          <span className="text-2xl font-extrabold">Tilik</span>
        </Link>
        <div className="mx-auto mb-auto w-full max-w-md py-4 lg:mt-auto">{children}</div>
      </main>
    </div>
  );
}
