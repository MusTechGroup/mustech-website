import type { Metadata } from "next";
import JumpstartNav from "@/components/JumpstartNav";
import Footer from "@/components/Footer";
import Image from "next/image";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import JumpstartRegisterForm from "@/components/JumpstartRegisterForm";
import AnimatedJumpstartLogo from "@/components/AnimatedJumpstartLogo";
import JumpstartDemo from "@/components/JumpstartDemo";
import JumpstartFlow from "@/components/JumpstartFlow";
import JumpstartDevices from "@/components/JumpstartDevices";
import JumpstartSafety from "@/components/JumpstartSafety";
import JumpstartResearch from "@/components/JumpstartResearch";
import JumpstartParts from "@/components/JumpstartParts";
import JumpstartHowItWorksPlayer from "@/components/JumpstartHowItWorksPlayer";
import JumpstartTrainerCarousel from "@/components/JumpstartTrainerCarousel";
import BrandLogo from "@/components/BrandLogo";
import Scene from "@/components/Scene";
import DeckRail from "@/components/DeckRail";
import Starfield from "@/components/Starfield";
import { ExampleProvider, ExampleToggle, ExampleText, ExampleDepartments, Rebuild } from "@/components/JumpstartExamples";

export const metadata: Metadata = {
  title: "MusTech Jumpstart | Run Your Business with AI, Checked by You",
  description:
    "A hands-on course for solo founders, taught by Taufiq Rashid. a whole organisation built around your business on your own computer, a Desk that shows it on one screen, and safety rules that cannot be got round. Works with Antigravity, Codex, and Claude Code.",
  alternates: {
    canonical: "/jumpstart",
  },
  openGraph: {
    type: "website",
    locale: "en_SG",
    url: "https://www.mustechgroup.com/jumpstart",
    siteName: "MusTech Group",
    title: "MusTech Jumpstart | Run Your Business with AI, Checked by You",
    description:
      "A hands-on course for solo founders: a whole organisation built around your business on your own computer, a Desk that shows it on one screen, and safety rules that cannot be got round. Works with Antigravity, Codex, and Claude Code.",
    images: [
      {
        url: "/jumpstart/logo-trim.png",
        width: 988,
        height: 426,
        alt: "MusTech Jumpstart Official Identity",
      },
    ],
  },
};

const courseSchema = {
  "@context": "https://schema.org",
  "@type": "Course",
  name: "MusTech Jumpstart: Run Your Business with AI, Checked by You",
  description:
    "A hands-on course for solo founders: a whole organisation built around your business on your own computer, a Desk that shows it on one screen, and safety rules that cannot be got round. Works with Antigravity, Codex, and Claude Code.",
  provider: {
    "@type": "Organization",
    name: "MusTech Group",
    url: "https://www.mustechgroup.com",
    logo: "https://www.mustechgroup.com/brand/Logo_Large_ClearBg.png",
  },
  instructor: {
    "@type": "Person",
    name: "Taufiq Rashid",
    jobTitle: "Founder & Data Analytics Lead",
    image: "https://www.mustechgroup.com/jumpstart/founder.jpg",
  },
};

export default function JumpstartPage() {
  return (
    <div className="relative isolate flex flex-col min-h-screen bg-[#050504]">
      <JsonLd schema={courseSchema} />
      <JumpstartNav />
      <Starfield />
      <DeckRail />

      <main id="main-content" className="relative z-10 flex-grow">
        {/* Hero */}
        <Scene deck="Launch" className="relative pt-24 sm:pt-36 pb-10 sm:pb-24 text-[#efe9d8]">
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center text-center">

              {/* The logo has a black box, so a hairline light edge keeps it readable on the dark page. */}
              <div className="w-[min(66vw,30rem,62vh)] mb-8 sm:mb-12 [filter:drop-shadow(0_0_1.5px_rgba(239,233,216,0.75))]">
                <AnimatedJumpstartLogo priority />
              </div>

              <h1 className="font-brand font-bold tracking-[-0.03em] leading-[1.02] text-[#efe9d8] text-[clamp(2.25rem,6.5vw,5.5rem)] max-w-5xl text-balance">
                AI does the work.{" "}
                <span className="bg-[#f5cb1d] px-[0.14em] text-[#111] [-webkit-box-decoration-break:clone] [box-decoration-break:clone]">
                  You make the calls.
                </span>
              </h1>

              <p className="mt-5 sm:mt-8 text-base sm:text-lg md:text-xl text-[#efe9d8]/80 font-sans leading-relaxed max-w-2xl">
                Jumpstart is a hands-on course for solo founders. You leave with MusTech OS: a whole organisation built around your business, with departments that know your prices, your customers, and your deadlines. Your Desk shows it all on one screen, and nothing reaches a customer until you sign it off.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[#efe9d8]">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#efe9d8]/60">Works with</span>
                <BrandLogo name="Antigravity" src="/jumpstart/logos/antigravity.png" className="text-lg" />
                <BrandLogo name="Codex" src="/jumpstart/logos/codex.svg" className="text-lg" />
                <BrandLogo name="Claude Code" src="/jumpstart/logos/claude-code.webp" className="text-lg" />
              </div>

              <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                <a
                  href="#register"
                  className="w-full sm:w-auto px-8 py-4 min-h-[48px] flex items-center justify-center bg-[#f5cb1d] text-[#111] hover:bg-[#ffd93b] text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Register early interest
                </a>
                <a
                  href="#see-it-work"
                  className="w-full sm:w-auto px-8 py-4 min-h-[48px] flex items-center justify-center border border-white/30 text-[#efe9d8] hover:border-white/70 text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  See it work
                </a>
              </div>
            </div>
          </div>
        </Scene>

        {/* The film: one request, start to finish (founder, 2026-11-10: a better opener than the desk demo) */}
        <Scene id="see-it-work" deck="Film" className="text-[#efe9d8] py-10 sm:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.02] text-[clamp(2rem,6vw,4.5rem)] text-balance max-w-4xl">
              &ldquo;Make me a website.&rdquo; Watch it go live.
            </h2>
            <p className="mt-3 mb-6 sm:mb-10 text-sm sm:text-lg text-[#efe9d8]/75 leading-relaxed max-w-2xl">
              One line starts a proper project: a plan, a checkpoint at every stage, and a real site on her own address. She approves each step and presses Publish herself.
            </p>
            <JumpstartHowItWorksPlayer />
          </div>
        </Scene>

        {/* The three parts of MusTech OS, with the real screens (founder, 2026-12-08) */}
        <Scene id="parts" deck="Parts" className="text-[#efe9d8] py-10 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-6 sm:mb-10">
              <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(1.75rem,5vw,3.5rem)] text-balance">
                See the business. Plan the work. Write down how it runs.
              </h2>
              <p className="mt-3 text-sm sm:text-lg text-[#efe9d8]/80 leading-relaxed max-w-2xl">
                Mention what is happening in a chat, a note from your phone, or an email you forward once you switch that on. The right departments pick it up, check each other&rsquo;s work, and bring it to you before anything goes out.
              </p>
            </div>
            <JumpstartParts />
          </div>
        </Scene>

        <ExampleProvider>
          {/* A real capture, worked through */}
          <Scene id="demo" deck="Demo" className="text-[#efe9d8] py-10 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl mb-4 sm:mb-8">
                <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(1.75rem,5vw,3.25rem)] text-balance">
                  Ask at your desk. It works from your own records.
                </h2>
                <p className="mt-3 text-sm sm:text-lg text-[#efe9d8]/75 leading-relaxed max-w-2xl">
                  <ExampleText field="blurb" /> Each department brings its own skills, such as reading contracts, chasing payments, and handling scope changes. Pick a business and press the buttons.
                </p>
              </div>
              <div className="mb-4">
                <ExampleToggle />
              </div>
              <Rebuild>
                <JumpstartDemo />
              </Rebuild>
            </div>
          </Scene>

          {/* What you leave with */}
          <Scene id="overview" deck="Stack" className="text-[#efe9d8] py-10 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl mb-4 sm:mb-8">
                <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(1.75rem,5vw,3.5rem)] text-balance">
                  An organisation built around you, not a template.
                </h2>
                <p className="mt-3 text-sm sm:text-lg text-[#efe9d8]/80 leading-relaxed max-w-2xl">
                  MusTech OS is built to your needs, with departments that each have their own ways of working. Here is how one job moves through them.
                </p>
              </div>
              <div className="mb-4">
                <ExampleToggle label="Pick an example business for the diagram" />
              </div>
              <Rebuild>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start">
                  <div className="lg:col-span-5">
                    <p className="text-base sm:text-lg text-[#efe9d8]/85 leading-relaxed">
                      <ExampleDepartments />
                    </p>
                    <p className="mt-4 border-l-2 border-[#f5cb1d] pl-4 text-sm sm:text-base text-[#efe9d8]/85 leading-relaxed">
                      <ExampleText field="story" />
                    </p>
                    <p className="mt-4 text-sm text-[#efe9d8]/70 leading-relaxed">
                      On day one, a guided intake puts every open job, unpaid invoice, quote, and deadline into one ledger. The files stay on your computer, and customer data stays with you.
                    </p>
                  </div>
                  <div className="lg:col-span-7 min-w-0">
                    <JumpstartFlow />
                  </div>
                </div>
              </Rebuild>
            </div>
          </Scene>

          {/* The daily stand-up, as it looks on a working day. The id stays "standup" so existing links keep working. */}
          <Scene id="standup" deck="Stand-up" className="text-[#efe9d8] py-10 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl mb-4 sm:mb-8">
                <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(2rem,5vw,3.75rem)] text-balance">
                  Every morning, the business reports in.
                </h2>
                <p className="mt-3 text-sm sm:text-lg text-[#efe9d8]/75 leading-relaxed max-w-2xl">
                  Same business, a day later. Your Desk opens on what needs your yes, Red first, and that is where you answer. The same stand-up arrives by email, for when you are away from your computer.
                </p>
              </div>
              <div className="mb-4">
                <ExampleToggle label="Pick an example business for the stand-up" />
              </div>
              <Rebuild>
                <JumpstartDevices />
              </Rebuild>
            </div>
          </Scene>
        </ExampleProvider>

        {/* The harness: what the AI cannot do, and what it does instead */}
        <Scene id="safety" deck="Safety" className="text-[#efe9d8] py-10 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-4 sm:mb-8">
              <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(1.75rem,5vw,3.5rem)] text-balance">
                You stay in charge.
              </h2>
              <p className="mt-3 text-sm sm:text-lg text-[#efe9d8]/80 leading-relaxed max-w-2xl">
                Your departments do the work. The calls that matter stay yours.
              </p>
            </div>
            <JumpstartSafety />
          </div>
        </Scene>

        {/* Research: where we looked, the need, and our fix */}
        <Scene id="research" deck="Research" className="text-[#efe9d8] py-10 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-6 sm:mb-10">
              <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(1.75rem,5vw,3.5rem)] text-balance">
                Built on what owners told us they need.
              </h2>
              <p className="mt-3 text-sm sm:text-lg text-[#efe9d8]/80 leading-relaxed max-w-2xl">
                We studied what small business owners need help with, and what makes them stop trusting the software that offers it.
              </p>
            </div>
            <JumpstartResearch />
          </div>
        </Scene>

        {/* Instructor: why this course is credible */}
        <Scene deck="Crew" className="text-[#efe9d8] py-10 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
              <div className="lg:col-span-4">
                <JumpstartTrainerCarousel />
              </div>
              <div className="lg:col-span-8 max-w-2xl">
                <h2 className="font-brand font-bold tracking-[-0.02em] leading-[1.05] text-[clamp(1.75rem,5vw,3.25rem)] text-balance">
                  Your instructor: Taufiq Rashid
                </h2>
                <p className="mt-4 text-base sm:text-lg text-[#efe9d8]/85 leading-relaxed">
                  Jumpstart teaches the system Taufiq uses to run MusTech Group. One founder and his own organisation run Saalihat, jenazah.sg, and TaraBase. Every workflow in this course comes from that operation: how the departments are organised, how their work is checked, and how decisions still reach the founder.
                </p>
                <p className="mt-4 text-sm sm:text-base text-[#efe9d8]/80 leading-relaxed">
                  He has taught technical work to people who are not technical:
                </p>
                <ul className="mt-3 space-y-2 text-sm sm:text-base text-[#efe9d8]/80 leading-relaxed">
                  <li className="border-l-2 border-[#f5cb1d] pl-4"><strong className="text-[#efe9d8]">WPP Media:</strong> trained analysts in Singapore, Australia, India, Japan, and Korea to use AI and build their own agents.</li>
                  <li className="border-l-2 border-[#f5cb1d] pl-4"><strong className="text-[#efe9d8]">Sephora:</strong> led Sephora SAID, a community for technical sharing.</li>
                  <li className="border-l-2 border-[#f5cb1d] pl-4"><strong className="text-[#efe9d8]">Google:</strong> ran SQL training for marketers.</li>
                </ul>
                <p className="mt-4 text-sm sm:text-base text-[#efe9d8]/80 leading-relaxed">
                  He speaks business, outcomes, and plain language, never technical for the sake of technical. That is how Jumpstart is taught. He has led enterprise data analytics across APAC for over a decade, and has been engaged as an academic consultant by SMU, ESSEC, HKU, and City University of Hong Kong for lectures, panels, and mentorship.{" "}
                  <Link href="/about" className="inline-block py-2 -my-2 font-semibold underline hover:text-[#f5cb1d]">
                    Full profile
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </Scene>

        {/* Early interest */}
        <Scene id="register" deck="Dock" className="py-10 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-xl mx-auto mb-10">
              <h2 className="font-brand font-bold tracking-[-0.02em] text-[#efe9d8] text-[clamp(2rem,5vw,3.5rem)] leading-[1.05]">
                Register your interest
              </h2>
            </div>

            <dl className="max-w-3xl mx-auto mb-10 grid gap-6 sm:grid-cols-3 text-[#efe9d8]">
              <div>
                <dt className="text-xs font-bold uppercase tracking-[0.2em] text-[#f5cb1d] mb-2">Your time</dt>
                <dd className="text-sm leading-relaxed text-[#efe9d8]/80">
                  Two days, three hours a day. You build your own organisation as you go.
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-[0.2em] text-[#f5cb1d] mb-2">What you need</dt>
                <dd className="text-sm leading-relaxed text-[#efe9d8]/80">
                  A Mac (macOS 13 or later) or a Windows 11 PC, and a paid Claude, ChatGPT, or Google AI plan. Linux is not supported yet.
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-[0.2em] text-[#f5cb1d] mb-2">After you register</dt>
                <dd className="text-sm leading-relaxed text-[#efe9d8]/80">
                  We email you once the cohort schedule is set. Registering costs nothing and commits you to nothing.
                </dd>
              </div>
            </dl>

            <JumpstartRegisterForm />
          </div>
        </Scene>

      </main>

      <div className="js-snap-end relative z-10">
        <Footer />
      </div>
    </div>
  );
}
