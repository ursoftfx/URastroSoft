import { useEffect, useState } from "react";
import { BirthForm } from "@/components/BirthForm";
import { JathagamReport } from "@/components/JathagamReport";
import { BirthInput, computeJathagam, JathagamResult } from "@/lib/jathagam";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer, FileText, LayoutList, Shield, ScrollText, Baby, BookOpen, Heart, Sun, Sparkles, Flame, Phone, MessageCircle, Star, CalendarDays, Clock, Settings, CircleHelp, MapPin, UserRound, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { SEO } from "@/components/SEO";
import { DownloadReport } from "@/components/DownloadReport";
import { OnePageReport } from "@/components/OnePageReport";
import { FitToWidth } from "@/components/FitToWidth";
import { ProfessionalReport } from "@/components/ProfessionalReport";
import { JenanaKurippu } from "@/components/JenanaKurippu";
import { BabyNamesPage } from "@/components/BabyNamesPage";
import { TharaPalanPage } from "@/components/TharaPalanPage";
import { DhanishtaPanchamiPage } from "@/components/DhanishtaPanchamiPage";
import { RuthuJathagamPage } from "@/components/RuthuJathagamPage";
import { supabase } from "@/integrations/supabase/client";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { SiteFooter } from "@/components/SiteFooter";
import { AstrologyContentSections } from "@/components/AstrologyContentSections";
import { AnnouncementsBanner } from "@/components/AnnouncementsBanner";
import { GocharaSummary } from "@/components/GocharaSummary";
import { TodayPanchangam } from "@/components/TodayPanchangam";
import { TharaQuickTable } from "@/components/TharaQuickTable";
import { JamakkolChart } from "@/components/JamakkolChart";
import { DashaTreeList } from "@/components/DashaTreeList";
import { useAuth } from "@/hooks/useAuth";
import homeDeity from "@/assets/amman-home-deity.png";

const REPORT_TABS = [
  { key: "pro", label: "Professional PDF" },
  { key: "onepage", label: "ஒரு பக்கம் (A4)" },
  { key: "kurippu", label: "ஜெனன குறிப்பு" },
  { key: "babynames", label: "குழந்தை பெயர்கள்" },
  { key: "thara", label: "தாரா அட்டவணை" },
  { key: "dasa", label: "தசா / புத்தி / அந்தரம்" },
  { key: "dhanishta", label: "தனிஷ்ட பஞ்சமி" },
  { key: "ruthu", label: "ருது ஜாதகம் & பரிகாரம்" },
  { key: "detailed", label: "முழு அறிக்கை" },
] as const;

type ReportView = (typeof REPORT_TABS)[number]["key"];

const TAB_ICONS = [FileText, LayoutList, ScrollText, Baby, Star, CalendarDays, Sparkles, Flame, BookOpen];

type HomeTool = { to: string; label: string; en: string; icon: LucideIcon; anchor?: boolean };

const HOME_PRIMARY_TOOLS: HomeTool[] = [
  { to: "/jathagam", label: "ஜாதகம் உருவாக்கம்", en: "Create Horoscope", icon: FileText },
  { to: "/jathagam?tab=detailed", label: "ஜாதக பலன்", en: "Horoscope Prediction", icon: LayoutList },
  { to: "/jathagam?tab=dasa", label: "தசா பலன்", en: "Dasa Results", icon: CalendarDays },
  { to: "/gochara", label: "கோச்சார பலன்", en: "Transit Results", icon: Sun },
  { to: "/porutham", label: "திருமண பொருத்தம்", en: "Marriage Compatibility", icon: Heart },
  { to: "/panchangam", label: "தினசரி பஞ்சாங்கம்", en: "Daily Panchangam", icon: CalendarDays },
  { to: "/bhrigu-nandi-nadi", label: "பிருகு நந்தி நாடி", en: "Bhrigu Nandi Nadi", icon: ScrollText },
  { to: "/nakshatra-karma", label: "108 நட்சத்திர கர்மம்", en: "Nakshatra Karma", icon: Sparkles },
  { to: "/panchanga-deities", label: "பஞ்சாங்க அதிதேவதைகள்", en: "Panchanga Deities", icon: Flame },
];

const HOME_MORE_TOOLS: HomeTool[] = [
  { to: "#jamakkol", label: "ஜாமக்கோள் பிரசன்னம்", en: "Jamakkol Prasannam", icon: Clock, anchor: true },
  { to: "/jathagam?tab=thara", label: "தாரா அட்டவணை", en: "Thara Palan", icon: Star },
  { to: "/jathagam?tab=dhanishta", label: "தனிஷ்ட பஞ்சமி", en: "Dhanishta Panchami", icon: Sparkles },
  { to: "/jathagam?tab=ruthu", label: "ருது ஜாதகம்", en: "Ruthu Horoscope", icon: Flame },
  { to: "/jathagam?tab=pro", label: "தொழில்முறை PDF", en: "Professional Report", icon: FileText },
  { to: "/jathagam?tab=onepage", label: "ஒரு பக்க அறிக்கை", en: "One-page Report", icon: Printer },
  { to: "/jathagam?tab=babynames", label: "குழந்தை பெயர்கள்", en: "Baby Names", icon: Baby },
  { to: "/articles", label: "ஜோதிடக் கட்டுரைகள்", en: "Astrology Articles", icon: BookOpen },
  { to: "/about", label: "எங்களைப் பற்றி", en: "About AMMAN SOFTWARES", icon: Star },
];

const Index = () => {
  const { isAdmin, user } = useAuth();
  const isForm = useLocation().pathname === "/jathagam";
  const navigate = useNavigate();
  const searchParams = useSearchParams()[0];
  const [result, setResult] = useState<JathagamResult | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState<ReportView>("pro");
  const [compactDashboard, setCompactDashboard] = useState(false);
  const [dashboardNow, setDashboardNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setDashboardNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const [interpretation, setInterpretation] = useState("");
  const [interpretationLoading, setInterpretationLoading] = useState(false);

  const streamInterpretation = async (jathagam: JathagamResult) => {
    setInterpretation("");
    setInterpretationLoading(true);

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
    const ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/jathagam-interpretation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ANON}`,
        },
        body: JSON.stringify({ jathagam }),
      });
      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          toast.error("அதிக கோரிக்கைகள். சிறிது நேரம் கழித்து முயற்சிக்கவும்.");
        } else if (resp.status === 402) {
          toast.error("கிரெடிட் தீர்ந்துவிட்டது. தயவுசெய்து கணக்கில் சேர்க்கவும்.");
        } else {
          toast.error("பலன் தரவில்லை. மீண்டும் முயற்சிக்கவும்.");
        }
        setInterpretationLoading(false);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;

      while (!done) {
        const { done: d, value } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(json);
            const c = parsed.choices?.[0]?.delta?.content;
            if (c) setInterpretation((prev) => prev + c);
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }
    } catch (e) {
      console.error(e);
      toast.error("தொடர்பு கொள்ள முடியவில்லை");
    } finally {
      setInterpretationLoading(false);
    }
  };

  const handleSubmit = async (input: BirthInput) => {
    try {
      const r = computeJathagam(input);
      setResult(r);
      const generatedLeadId = crypto.randomUUID();
      setLeadId(generatedLeadId);
      window.scrollTo({ top: 0, behavior: "smooth" });
      streamInterpretation(r);
      // Share with other pages (Bhrigu Nandi Nadi, Gochara) so users don't re-enter data
      try {
        sessionStorage.setItem("lastBirthInput", JSON.stringify(input));
        sessionStorage.setItem("lastJathagamResult", JSON.stringify(r));
      } catch {}

      // Save lead (fire-and-forget; never block the user)
      const pad = (n: number) => String(n).padStart(2, "0");
      supabase
        .from("jathagam_leads")
        .insert({
          id: generatedLeadId,
          name: input.name,
          phone: input.phone || "",
          gender: input.gender ?? null,
          birth_date: `${input.year}-${pad(input.month)}-${pad(input.day)}`,
          birth_time: `${pad(input.hour)}:${pad(input.minute)}:00`,
          place_name: input.placeName,
          latitude: input.latitude,
          longitude: input.longitude,
          tz_offset_hours: input.tzOffsetHours,
          rasi: r.rasiTamil,
          nakshatra: r.nakshatraTamil,
          lagna: r.lagnaTamil,
          user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 255) : null,
        })
        .then(({ error }) => {
          if (error) console.error("lead save failed", error);
        });
    } catch (e) {
      console.error(e);
      toast.error("ஜாதகம் கணக்கிட முடியவில்லை");
    }
  };

  const handleReset = () => {
    setResult(null);
    setLeadId(null);
    setInterpretation("");
  };

  const renderHomeTool = (tool: HomeTool, index: number, compact = false) => {
    const Icon = tool.icon;
    const content = (
      <>
        <span className={compact ? "dashboard-more-icon" : "dashboard-tool-icon"}>
          <Icon aria-hidden="true" />
        </span>
        <span className="dashboard-tool-copy">
          <span className="dashboard-tool-title font-tamil">{tool.label}</span>
          <span className="dashboard-tool-subtitle">{tool.en}</span>
        </span>
      </>
    );
    const className = compact ? "dashboard-more-link" : `dashboard-tool dashboard-tool-tone-${(index % 9) + 1}`;

    return (
      <li key={tool.label}>
        <Button asChild variant="ghost" className={className}>
          {tool.anchor ? <a href={tool.to}>{content}</a> : <Link to={tool.to}>{content}</Link>}
        </Button>
      </li>
    );
  };

  const guestNameValue = user?.user_metadata?.full_name;
  const accountNameValue = user?.user_metadata?.name;
  const dashboardUserName =
    (typeof guestNameValue === "string" && guestNameValue) ||
    (typeof accountNameValue === "string" && accountNameValue) ||
    "Guest";
  const dashboardDate = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(dashboardNow);
  const dashboardTime = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(dashboardNow);

  return (
    <>
    <main className={!result && !isForm ? "dashboard-shell" : "min-h-screen relative"}>
      <SEO
        title="AMMAN SOFTWARES — Free Tamil Horoscope Generator & Astrologer Chat"
        description="Generate free Tamil horoscope (jathagam) online instantly — rasi, nakshatra, lagna, navamsa, dasha, panchangam. Free astrologer chat & predictions. தமிழ் ஜோதிடம்."
        keywords="free horoscope, tamil horoscope, free jathagam, horoscope generator, free astrology chat, astrologer chat free, tamil astrology, online jathagam, rasi palan, nakshatra, lagna, navamsa, dasha bhukti, panchangam, thirumana porutham, bhrigu nandi nadi, gochara palan, free kundli tamil, ammansoftwares, AMMAN SOFTWARES, இலவச ஜாதகம், தமிழ் ஜோதிடம், ஜாதக பலன், ஜோசியர் chat"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "AMMAN SOFTWARES — Free Tamil Horoscope Generator",
            alternateName: ["AMMAN SOFTWARES", "ammansoftwares", "Tamil Astrology Software", "Free Jathagam Generator"],
            applicationCategory: "LifestyleApplication",
            applicationSubCategory: "Astrology Software",
            operatingSystem: "Web, Android, iOS, Windows",
            inLanguage: ["ta", "en"],
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
            featureList: [
              "Free Tamil horoscope generation",
              "Rasi, Nakshatra, Lagna, Navamsa charts",
              "Vimshottari Dasha & Bhukti",
              "Panchangam (Tithi, Yoga, Karana, Nakshatra)",
              "Bhrigu Nandi Nadi predictions",
              "Thirumana Porutham (marriage matching)",
              "Free astrologer chat & consultation",
              "A4 / A5 printable PDF reports",
            ],
            sameAs: ["https://astroup.netlify.app/", "https://kanagadara.lovable.app/"],
            url: typeof window !== "undefined" ? window.location.origin : "",
          },
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: "Free Tamil Horoscope Generation",
            serviceType: "Vedic Astrology / Jathagam",
            areaServed: ["IN", "Worldwide"],
            audience: { "@type": "Audience", audienceType: "Tamil speakers, astrology seekers" },
            provider: { "@type": "Organization", name: "AMMAN SOFTWARES", url: "https://kanagadara.lovable.app/" },
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR", availability: "https://schema.org/InStock" },
            description: "Generate an accurate Tamil horoscope (jathagam) free online using birth date, time and place — rasi, nakshatra, lagna, navamsa, dasha-bhukti and AI predictions.",
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              { "@type": "Question", name: "Is the Tamil horoscope generator really free?", acceptedAnswer: { "@type": "Answer", text: "Yes. AMMAN SOFTWARES generates complete Tamil horoscope reports — rasi, nakshatra, lagna, navamsa, dasha, panchangam — 100% free." } },
              { "@type": "Question", name: "What details are needed to generate a horoscope?", acceptedAnswer: { "@type": "Answer", text: "Date of birth, exact time of birth and place of birth (city) are required. Approximate time still gives accurate rasi and nakshatra." } },
              { "@type": "Question", name: "Can I download the horoscope as PDF?", acceptedAnswer: { "@type": "Answer", text: "Yes. Reports can be downloaded as A4 or A5 (portrait/landscape) PDFs and printed." } },
              { "@type": "Question", name: "Does it support Bhrigu Nandi Nadi predictions?", acceptedAnswer: { "@type": "Answer", text: "Yes — the BNN page shows step-by-step rules, neecham/ucham tables and a plus-shape planet layout for prediction." } },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "AMMAN SOFTWARES",
            url: "https://kanagadara.lovable.app/",
            potentialAction: {
              "@type": "SearchAction",
              target: "https://kanagadara.lovable.app/?q={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          },
        ]}
      />
      {/* Decorative background */}
      <div className={!result && !isForm ? "dashboard-page" : "relative max-w-[1440px] mx-auto px-3 sm:px-5 py-5 md:py-8"}>
        {/* Header */}
        {!result && !isForm && (
          <>
            <section className={`dashboard-app ${compactDashboard ? "dashboard-app-compact" : ""}`}>
              <header className="dashboard-titlebar">
                <div className="dashboard-brand">
                  <span className="dashboard-om font-tamil">ॐ</span>
                  <div>
                    <p className="dashboard-brand-name">AMMAN SOFTWARES</p>
                    <p className="dashboard-brand-subtitle font-tamil">தமிழ் ஜோதிட மென்பொருள்</p>
                  </div>
                </div>
                <p className="dashboard-titlebar-tagline font-tamil">அறிவும் நம்பிக்கையும் இணையும் ஜோதிட மேடை</p>
              </header>

              <div className="dashboard-grid">
                <nav aria-label="Astrology tools" className="dashboard-left-rail">
                  <div className="dashboard-rail-heading">
                    <h2 className="font-tamil">ஜோதிட கருவிகள்</h2>
                    <span>ASTROLOGY TOOLS</span>
                  </div>
                  <ul className="dashboard-tool-list">
                    {HOME_PRIMARY_TOOLS.map((tool, index) => renderHomeTool(tool, index))}
                  </ul>
                  <details className="dashboard-more-tools">
                    <summary>
                      <span className="font-tamil">மேலும் கருவிகள்</span>
                      <ChevronDown aria-hidden="true" />
                    </summary>
                    <ul className="dashboard-more-list">
                      {HOME_MORE_TOOLS.map((tool, index) => renderHomeTool(tool, index, true))}
                      {isAdmin && renderHomeTool({ to: "/admin", label: "நிர்வாகம்", en: "Admin", icon: Shield }, 0, true)}
                    </ul>
                  </details>
                </nav>

                <section className="dashboard-stage" aria-label="AMMAN SOFTWARES astrology home">
                  <img
                    src={homeDeity}
                    alt="தாமரை மலரில் அமர்ந்திருக்கும் அம்பாள் மற்றும் ராசி மண்டலம்"
                    width={1024}
                    height={1024}
                    className="dashboard-deity"
                  />
                  <div className="dashboard-hero-copy">
                    <p>ASTROLOGY FOR A HAPPIER LIFE</p>
                    <h1 className="font-display">AMMAN SOFTWARES</h1>
                    <strong>Tamil Astrology Pro 2026</strong>
                    <span>Know Your Destiny · Live a Better Life</span>
                  </div>
                  <div className="dashboard-toolbar" aria-label="Quick actions">
                    <Button asChild variant="ghost" className="dashboard-toolbar-button">
                      <Link to="/panchangam"><CalendarDays aria-hidden="true" /><span className="font-tamil">பஞ்சாங்கம்</span></Link>
                    </Button>
                    <Button asChild variant="ghost" className="dashboard-toolbar-button">
                      <Link to="/panchangam"><Clock aria-hidden="true" /><span className="font-tamil">முகூர்த்தம்</span></Link>
                    </Button>
                    <Button asChild variant="ghost" className="dashboard-toolbar-button">
                      <Link to="/jathagam?tab=detailed"><FileText aria-hidden="true" /><span>Reports</span></Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className="dashboard-toolbar-button"
                      aria-label="Toggle compact view"
                      aria-pressed={compactDashboard}
                      title="Toggle compact view"
                      onClick={() => setCompactDashboard((value) => !value)}
                    >
                      <Settings aria-hidden="true" /><span>Settings</span>
                    </Button>
                    <Button asChild variant="ghost" className="dashboard-toolbar-button">
                      <Link to="/about"><CircleHelp aria-hidden="true" /><span>Help</span></Link>
                    </Button>
                    <DownloadReport
                      compact
                      targetId="home-dashboard-panchangam"
                      fileName={`amman-panchangam-${dashboardDate.replaceAll("/", "-")}.pdf`}
                      paperSize="a4"
                      orientation="p"
                      productLabel="Daily Panchangam"
                      reportType="daily_panchangam"
                    />
                    <Button variant="ghost" className="dashboard-toolbar-button" onClick={() => window.print()}>
                      <Printer aria-hidden="true" /><span>Print</span>
                    </Button>
                  </div>
                </section>

                <aside className="dashboard-right-rail" aria-label="Today’s astrology">
                  <TodayPanchangam mode="dashboard" />
                </aside>
              </div>

              <footer className="dashboard-statusbar">
                <div><UserRound aria-hidden="true" /><span>User: {dashboardUserName}</span></div>
                <div><CalendarDays aria-hidden="true" /><span>Date: {dashboardDate}</span></div>
                <div><Clock aria-hidden="true" /><span>Time: {dashboardTime}</span></div>
                <div><MapPin aria-hidden="true" /><span>Location: Tamil Nadu, India</span></div>
                <strong className="font-tamil">நல்லதே நடக்கும்...!</strong>
              </footer>
            </section>

            <div className="dashboard-details">
              <AnnouncementsBanner />
              <TharaQuickTable />
              <div id="jamakkol" className="scroll-mt-24">
                <JamakkolChart />
              </div>
              <GocharaSummary />
            </div>
          </>
        )}

        {!result ? (
          isForm ? (
          <div className="max-w-xl mx-auto">
            <div className="mb-4 no-print">
              <Link to="/" className="font-tamil text-sm text-maroon-deep hover:text-gold">← முதன்மை பட்டி</Link>
            </div>
            <BirthForm onSubmit={handleSubmit} />

            <div className="mt-8 grid grid-cols-3 gap-4 text-center">
              {[
                { t: "ராசி & நட்சத்திரம்", s: "துல்லியமான கணிப்பு" },
                { t: "தசா புத்தி", s: "விம்சோத்தரி தசை" },
                { t: "AI பலன்", s: "தமிழில் விரிவான பலன்" },
              ].map((f, i) => (
                <div key={i} className="parchment p-4 rounded-xl">
                  <div className="font-tamil font-bold text-maroon-deep text-sm">{f.t}</div>
                  <div className="font-tamil text-xs text-muted-foreground mt-1">{f.s}</div>
                </div>
              ))}
            </div>
          </div>
          ) : null
        ) : (

          <ResultView
            result={result}
            leadId={leadId}
            initialView={searchParams.get("tab") as ReportView | null}
            interpretation={interpretation}
            interpretationLoading={interpretationLoading}
            onReset={handleReset}
          />
        )}
      </div>
      {result && (
        <div className="fixed bottom-24 right-4 left-4 sm:left-auto sm:max-w-sm z-50 parchment rounded-2xl p-4 shadow-royal border border-gold/40">
          <div className="font-tamil text-sm text-maroon-deep font-bold mb-2">
            Welcome To AMMAN SOFTWARES
          </div>
          <div className="font-tamil text-sm mb-3">
            உங்கள் ஜாதகம் தொடர்பான தகவல்களுக்கு தொடர்புக்கு 9600543617
          </div>
          <a
            href={`https://wa.me/919600543617?text=${encodeURIComponent(
              `Welcome To AMMAN SOFTWARES\nஉங்கள் ஜாதகம் தொடர்பான தகவல்களுக்கு தொடர்புக்கு 9600543617\n\nபெயர்: ${result.input.name}${result.input.phone ? `\nதொலைபேசி: ${result.input.phone}` : ""}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center bg-whatsapp hover:bg-whatsapp-deep text-primary-foreground font-tamil font-semibold py-2 rounded-full"
          >
            WhatsApp-ல் அனுப்பவும்
          </a>
        </div>
      )}
      <WhatsAppButton message="வணக்கம்! எனக்கு ஜாதக ஆலோசனை வேண்டும்." />
    </main>
    {(!result && !isForm) ? null : <SiteFooter />}
    </>
  );
};

const ResultView = ({
  result,
  leadId,
  initialView,
  interpretation,
  interpretationLoading,
  onReset,
}: {
  result: JathagamResult;
  leadId: string | null;
  initialView?: ReportView | null;
  interpretation: string;
  interpretationLoading: boolean;
  onReset: () => void;
}) => {
  const [view, setView] = useState<ReportView>(initialView ?? "pro");
  const [proOrient, setProOrient] = useState<"p" | "l">("p");
  const handlePrint = () => window.print();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <Button variant="ghost" onClick={onReset} className="font-tamil text-maroon-deep hover:bg-cream">
          <ArrowLeft className="w-4 h-4 mr-2" /> புதிய ஜாதகம்
        </Button>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex flex-wrap max-w-full rounded-md border border-gold/40 bg-cream/50 p-1">
            <button
              onClick={() => setView("pro")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "pro" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1" /> Professional PDF
            </button>
            <button
              onClick={() => setView("onepage")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "onepage" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1" /> ஒரு பக்கம் (A4)
            </button>
            <button
              onClick={() => setView("kurippu")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "kurippu" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1" /> ஜெனன குறிப்பு
            </button>
            <button
              onClick={() => setView("babynames")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "babynames" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1" /> குழந்தை பெயர்கள்
            </button>
            <button
              onClick={() => setView("thara")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "thara" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <Star className="w-3.5 h-3.5 inline mr-1" /> தாரா அட்டவணை
            </button>
            <button
              onClick={() => setView("dhanishta")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "dhanishta" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <Sparkles className="w-3.5 h-3.5 inline mr-1" /> தனிஷ்ட பஞ்சமி
            </button>
            <button
              onClick={() => setView("ruthu")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "ruthu" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <Flame className="w-3.5 h-3.5 inline mr-1" /> ருது ஜாதகம்
            </button>
            <button
              onClick={() => setView("dasa")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "dasa" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <CalendarDays className="w-3.5 h-3.5 inline mr-1" /> தசா அட்டவணை
            </button>
            <button
              onClick={() => setView("detailed")}
              className={`px-3 py-1.5 text-xs font-tamil rounded ${view === "detailed" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
            >
              <LayoutList className="w-3.5 h-3.5 inline mr-1" /> முழு அறிக்கை
            </button>
          </div>
          {view === "pro" && (
            <div className="inline-flex flex-wrap max-w-full rounded-md border border-gold/40 bg-cream/50 p-1">
              <button
                onClick={() => setProOrient("p")}
                className={`px-2 py-1 text-xs font-tamil rounded ${proOrient === "p" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
              >A5 செங்குத்து</button>
              <button
                onClick={() => setProOrient("l")}
                className={`px-2 py-1 text-xs font-tamil rounded ${proOrient === "l" ? "bg-gradient-royal text-primary-foreground" : "text-maroon-deep"}`}
              >A5 கிடைமட்டம்</button>
            </div>
          )}
          <Button onClick={handlePrint} className="bg-gradient-royal text-primary-foreground font-tamil" size="sm">
            <Printer className="w-4 h-4 mr-1" /> அச்சிடு
          </Button>
          <DownloadReport
            targetId={view === "pro" ? "professional-report-root" : view === "onepage" ? "onepage-report-root" : view === "kurippu" ? "kurippu-report-root" : view === "babynames" ? "babynames-report-root" : view === "thara" ? "thara-report-root" : view === "dhanishta" ? "dhanishta-report-root" : view === "ruthu" ? "ruthu-report-root" : view === "dasa" ? "dasa-report-root" : "jathagam-report-root"}
            fileName={`jathagam-${result.input.name.replace(/\s+/g, "-")}.pdf`}
            paperSize={view === "pro" ? "a5" : "a4"}
            orientation={view === "pro" ? proOrient : "p"}
            priceInRupees={view === "pro" ? 99 : view === "onepage" ? 9 : undefined}
            productLabel={view === "pro" ? "Professional Report" : view === "onepage" ? "One Page Report" : "Report"}
            leadId={leadId}
            reportType={view === "pro" ? "professional" : view === "onepage" ? "onepage" : "birth_report"}
          />
        </div>
      </div>

      {view === "pro" ? (
        <div className="overflow-x-auto">
          <ProfessionalReport result={result} orientation={proOrient} />
        </div>
      ) : view === "onepage" ? (
        <FitToWidth>
          <div id="onepage-report-root" className="overflow-x-auto">
            <OnePageReport result={result} />
          </div>
        </FitToWidth>
      ) : view === "kurippu" ? (
        <div id="kurippu-report-root" className="overflow-x-auto">
          <JenanaKurippu result={result} />
        </div>
      ) : view === "babynames" ? (
        <div id="babynames-report-root" className="overflow-x-auto">
          <BabyNamesPage result={result} />
        </div>
      ) : view === "thara" ? (
        <div id="thara-report-root" className="overflow-x-auto">
          <TharaPalanPage result={result} />
        </div>
      ) : view === "dhanishta" ? (
        <div id="dhanishta-report-root" className="overflow-x-auto">
          <DhanishtaPanchamiPage result={result} />
        </div>
      ) : view === "dasa" ? (
        <div id="dasa-report-root">
          <DashaTreeList result={result} />
        </div>
      ) : view === "ruthu" ? (
        <div id="ruthu-report-root" className="overflow-x-auto">
          <RuthuJathagamPage result={result} />
        </div>
      ) : (
        <div id="jathagam-report-root">
          <JathagamReport result={result} interpretation={interpretation} interpretationLoading={interpretationLoading} />
        </div>
      )}
    </div>
  );
};

export default Index;
