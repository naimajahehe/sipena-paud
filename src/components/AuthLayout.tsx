import Link from "next/link";
import {
  SipenaHeroIllustration,
  SipenaHills,
  SipenaLogoMark,
} from "@/components/SipenaLogo";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative isolate flex flex-col overflow-hidden bg-sky px-5 pt-5 lg:px-10 lg:pt-8">
        <Link href="/" className="flex items-center gap-2.5 self-start">
          <SipenaLogoMark className="h-10 w-10" />
          <span className="font-display text-2xl">SIPENA</span>
        </Link>
        <SipenaHeroIllustration className="mx-auto -mb-px mt-2 w-56 sm:w-72 lg:mt-auto lg:w-full lg:max-w-[620px]" />
        <SipenaHills className="absolute inset-x-0 bottom-0 -z-10 h-10 w-full lg:h-32" />
      </div>
      <main className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
