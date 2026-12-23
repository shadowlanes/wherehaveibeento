import { useState } from "react";
import { Globe as GlobeIcon, Map as MapIcon, Plane, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountryIcon } from "@/components/CountryIcon";
import { Globe } from "@/components/Globe";
import { Landmark } from "@/components/Landmark";
import { Sheet, HALF } from "@/components/Sheet";
import { Timeline } from "@/components/Timeline";
import { CountryTrips, TravelList } from "@/components/TravelRows";

/** The map fills the screen, with the timeline and list on a sheet that can be dragged over it. */
export function MobileView({ travels, canShowFlights, actions }) {
  const { title, summary, visited, picked, setSelected, years, year, changeYear, flat, showFlights, arcs } = travels;
  const code = picked?.country.code;
  // The list and each country keep their own sheet height, so closing a country puts the list back as it was.
  const [listStop, setListStop] = useState(HALF);
  const [country, setCountry] = useState({ stop: HALF });
  const stop = !picked ? listStop : country.code === code ? country.stop : HALF;

  const map = (
    <>
      <Globe
        visited={visited}
        selected={code}
        flights={arcs}
        flat={flat}
        onPick={setSelected}
        zoomable
        zoomClassName="left-5 top-3"
        fillsScreen
        className="absolute inset-0 h-full w-full"
      />
      <div className="absolute right-5 top-3 flex flex-col">
        <Button variant="outline" size="icon" aria-label={flat ? "Globe" : "Flat map"} onClick={travels.toggleFlat}>
          {flat ? <GlobeIcon /> : <MapIcon />}
        </Button>
        {canShowFlights && (
          <Button
            variant="outline"
            size="icon"
            aria-label={showFlights ? "Hide flights" : "Show flights"}
            aria-pressed={showFlights}
            className={`-mt-0.5 ${showFlights ? "bg-foreground text-background" : ""}`}
            onClick={travels.toggleFlights}
          >
            <Plane />
          </Button>
        )}
      </div>
    </>
  );

  return (
    <Sheet
      map={map}
      stop={stop}
      onStopChange={(next) => (picked ? setCountry({ code, stop: next }) : setListStop(next))}
      accent={Boolean(picked)}
    >
      {/* Stays in place under an open country, so the list keeps its scroll position. */}
      <div inert={Boolean(picked)} className="h-full flex flex-col">
        <div className="shrink-0 px-5">
          <Timeline compact years={years} year={year} onYearChange={changeYear} />
        </div>
        <div data-testid="list" className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-5">
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <h1 className="font-display font-extrabold text-2xl leading-none tracking-[-0.035em] text-balance">{title}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">{summary}</p>
            </div>
            {showFlights && actions && (
              <Button variant="outline" className="shrink-0 px-3" onClick={() => actions.addFlight()}>
                <Plus /> Add flight
              </Button>
            )}
          </div>
          <TravelList travels={travels} actions={actions} />
        </div>
      </div>
      {picked && <CountryDetails key={code} entry={picked} actions={actions} onClose={() => setSelected(null)} />}
    </Sheet>
  );
}

function CountryDetails({ entry, actions, onClose }) {
  const { country, stay } = entry;
  return (
    <aside aria-label={country.name} className="[container-type:size] absolute inset-0 bg-background">
      {/* Stays behind the trips while they scroll. Hidden when the sheet is nearly closed. */}
      <Landmark
        code={country.code}
        className="hidden [@container(min-height:200px)]:block absolute inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] mx-auto w-[min(76%,320px)] h-[min(250px,100%-6.5rem)] border-b-2 border-current text-[#E9E9E9]"
      />
      <div className="relative h-full overflow-y-auto overscroll-contain px-5 pb-5">
        <div className="flex items-center gap-3">
          <CountryIcon code={country.code} stay={stay} />
          <h2 className="flex-1 min-w-0 font-display font-extrabold text-3xl leading-none tracking-tight">{country.name}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="shrink-0 h-11 w-11 -mr-3 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <CountryTrips seeThrough entry={entry} actions={actions} />
      </div>
    </aside>
  );
}
