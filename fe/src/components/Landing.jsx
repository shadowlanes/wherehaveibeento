import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountryIcon } from "@/components/CountryIcon";
import { Globe } from "@/components/Globe";
import { CodeBox } from "@/components/SearchField";
import { Timeline } from "@/components/Timeline";
import { Wordmark } from "@/components/Wordmark";
import { SAMPLE_FLIGHTS, SAMPLE_TRIPS } from "@/data/sampleTrips";
import { signIn } from "@/lib/auth-client";
import { countryByCode } from "@/utils/countries";

const START = 150; // Longitude the globe starts from, just east of Japan
const LEAD = 20; // A country rises this many degrees before it reaches the middle

const toVisited = (trips) => new Map(trips.map(({ code, type }) => [code, type]));
const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const YEARS = [...new Set(SAMPLE_TRIPS.map(({ year }) => year))].map((year) => ({
  year,
  added: SAMPLE_TRIPS.filter((trip) => trip.year === year).length,
}));

const TRIP_ROWS = [
  ["GE", "Georgia", "24 Jul to 1 Aug 2024", "Tbilisi, Mestia"],
  ["EG", "Egypt", "17 to 25 Nov 2023", "Cairo, Aswan, Luxor"],
  ["LK", "Sri Lanka", "3 to 12 Feb 2023", "Ella, Galle"],
];

const SHARING_ROWS = [
  ["A past trip", "24 Jul to 1 Aug 2024", "Jul to Aug 2024"],
  ["An upcoming trip", "Dates and places", "Nothing"],
  ["Your email", "In your account", "Nothing"],
  ["Changes", "Add, edit and delete", "None"],
];

const H2 = "font-display font-extrabold text-4xl sm:text-5xl leading-[0.98] tracking-[-0.04em] text-balance";
const LEDE = "text-lg leading-relaxed text-muted-foreground max-w-[52ch]";
const SECTION = "max-w-6xl w-full mx-auto border-t-4 border-foreground pt-10 sm:pt-14 mt-16 sm:mt-28";

export function Landing() {
  return (
    <div className="px-5 sm:px-12 pb-8">
      <header className="max-w-6xl w-full mx-auto py-5 border-b-4 border-foreground">
        <Wordmark />
      </header>
      <main>
        <Hero />
        <Replay />

        <section className={`${SECTION} grid md:grid-cols-2 gap-x-16 gap-y-8`}>
          <div className="flex flex-col gap-5">
            <h2 className={H2}>All it needs is a country and two dates</h2>
            <p className={LEDE}>
              Pick a country, then your first and last day. Add the places you stopped at if you want to remember them, or mark
              a country as somewhere you’ve lived and it turns black instead of red.
            </p>
            <p className={LEDE}>Flights are optional. Add them by city or airport code, and show or hide them on the map.</p>
          </div>
          <ul className="border-b border-foreground self-start">
            {TRIP_ROWS.map(([code, name, dates, places]) => (
              <li key={code} className="border-t border-foreground flex items-center gap-4 py-4 px-2">
                <CountryIcon code={code} className="h-14 w-14" />
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-lg">{name}</span>
                  <span className="block text-muted-foreground">{dates}</span>
                  <span className="block text-muted-foreground">{places}</span>
                </span>
                <CodeBox>{code}</CodeBox>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${SECTION} grid md:grid-cols-2 gap-x-16 gap-y-8`}>
          <div className="flex flex-col gap-5">
            <h2 className={H2}>Show off the map, keep the details</h2>
            <p className={LEDE}>
              Your map is private until you make it public. Then it gets its own link, and anyone who has it can spin your globe
              and replay your travels. They see months, never exact dates.
            </p>
            <p className="font-semibold break-all">{window.location.host}/u/your-name</p>
          </div>
          <table className="w-full text-left self-start border-b border-foreground">
            <thead>
              <tr className="align-bottom">
                <td className="w-[30%]" />
                <th scope="col" className="py-3 pr-3 font-semibold">You see</th>
                <th scope="col" className="py-3 font-semibold">Visitors see</th>
              </tr>
            </thead>
            <tbody>
              {SHARING_ROWS.map(([what, you, visitors]) => (
                <tr key={what} className="border-t border-foreground align-top">
                  <th scope="row" className="py-4 pr-3 font-semibold">{what}</th>
                  <td className="py-4 pr-3 text-muted-foreground">{you}</td>
                  <td className="py-4 text-muted-foreground">{visitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className={`${SECTION} flex flex-col items-start gap-7 pb-10`}>
          <h2 className="font-display font-extrabold text-5xl sm:text-7xl leading-[0.94] tracking-[-0.045em]">
            Where have you been?
          </h2>
          <GoogleButton />
        </section>
      </main>
    </div>
  );
}

/** A turning globe. Each example country rises the first time it comes round. */
function Hero() {
  const [still] = useState(prefersStill);
  const [spinning, setSpinning] = useState(!still);
  const [reached, setReached] = useState(still ? -Infinity : START);

  const visited = useMemo(
    () => toVisited(SAMPLE_TRIPS.filter(({ code }) => turnsUntil(code) >= reached)),
    [reached]
  );
  // Only re-render when the next country is due.
  const handleSpin = useCallback((lng) => {
    setReached((last) => (SAMPLE_TRIPS.some(({ code }) => turnsUntil(code) < last && turnsUntil(code) >= lng) ? lng : last));
  }, []);

  return (
    <div className="max-w-6xl w-full mx-auto grid md:grid-cols-2 items-center gap-x-8 gap-y-4 pt-8 md:min-h-[calc(100dvh-90px)]">
      <section className="flex flex-col gap-7 items-start">
        <h1 className="font-display font-extrabold text-5xl sm:text-7xl leading-[0.94] tracking-[-0.045em] text-balance">
          Put every country you’ve visited on the map<span className="text-primary">.</span>
        </h1>
        <p className="text-lg sm:text-xl leading-relaxed text-muted-foreground max-w-[460px]">
          travelog is a record of everywhere you’ve been. Add a trip and its country rises in red on your own globe, ready to
          replay year by year or share with a link.
        </p>
        <GoogleButton />
      </section>
      <div>
        <Globe
          visited={visited}
          spin={spinning}
          from={still ? undefined : START}
          onSpin={handleSpin}
          className="w-full h-[360px] md:h-[560px]"
        />
        <div className="flex items-center justify-center gap-3 min-h-11 text-sm text-muted-foreground">
          <p className="tabular-nums">
            Example map, {visited.size} {visited.size === 1 ? "country" : "countries"}
          </p>
          {!still && (
            <Button variant="ghost" size="icon" aria-label={spinning ? "Stop the globe" : "Spin the globe"} onClick={() => setSpinning(!spinning)}>
              {spinning ? <Pause /> : <Play />}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The longitude the globe has turned to when this country is due to rise. */
function turnsUntil(code) {
  const lng = countryByCode.get(code).center[0] + LEAD;
  return lng > START + LEAD ? lng - 360 : lng;
}

/** The app's own timeline and flat map. Plays once when scrolled into view. */
function Replay() {
  const sectionRef = useRef(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const [year, setYear] = useState(null);
  const [showFlights, setShowFlights] = useState(false);

  useEffect(() => {
    if (prefersStill()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setYear(YEARS[0].year);
        setAutoPlay(true);
      },
      { threshold: 0.5 }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const upTo = year ?? Infinity;
  const visited = useMemo(() => toVisited(SAMPLE_TRIPS.filter((trip) => trip.year <= upTo)), [upTo]);
  const flights = useMemo(
    () => (showFlights ? SAMPLE_FLIGHTS.filter((flight) => flight.year <= upTo).map(({ route }) => route) : []),
    [showFlights, upTo]
  );

  return (
    <section className={SECTION}>
      <div className="grid md:grid-cols-2 gap-x-16 gap-y-5">
        <h2 className={H2}>Watch your map fill in, year by year</h2>
        <p className={LEDE}>
          Every trip lands on a timeline. Press play to replay your travels from the first one, or pick a year to see how far
          you’d got by then.
        </p>
      </div>
      <div ref={sectionRef}>
        <Globe flat visited={visited} flights={flights} className="w-full aspect-[2/1] mt-6" />
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 mt-4">
          <Timeline key={autoPlay} autoPlay={autoPlay} years={YEARS} year={year} onYearChange={setYear} />
          <Button
            variant="outline"
            aria-pressed={showFlights}
            className={showFlights ? "bg-foreground text-background" : ""}
            onClick={() => setShowFlights(!showFlights)}
          >
            {showFlights ? "Hide flights" : "Show flights"}
          </Button>
        </div>
      </div>
    </section>
  );
}

function GoogleButton() {
  return (
    <button
      type="button"
      onClick={() => signIn.social({ provider: "google", callbackURL: window.location.origin })}
      className="h-14 px-7 bg-primary text-primary-foreground font-semibold text-base flex items-center gap-3 hover:bg-[#A3000B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
    >
      <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      Continue with Google
    </button>
  );
}
