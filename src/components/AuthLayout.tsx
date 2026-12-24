import Link from "next/link";
import {
  BlocksIllustration,
  LogoMark,
} from "@/components/BrandArt";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <div className="relative isolate flex flex-col overflow-hidden bg-soft px-5 pt-5 lg:px-10 lg:pt-8">
        <Link href="/" className="flex items-center gap-2.5 self-start">
          <LogoMark className="h-10 w-10" />
          <span className="font-display text-2xl">Tilik</span>
        </Link>
        <BlocksIllustration className="mx-auto -mb-px mt-4 w-56 sm:w-72 lg:mt-auto lg:w-full lg:max-w-[620px]" />
      </div>
      <main className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
