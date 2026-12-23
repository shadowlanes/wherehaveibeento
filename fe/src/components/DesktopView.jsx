import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountryIcon } from "@/components/CountryIcon";
import { Globe } from "@/components/Globe";
import { Landmark } from "@/components/Landmark";
import { Timeline } from "@/components/Timeline";
import { CountryTrips, TravelList } from "@/components/TravelRows";
import { landmarks } from "@/data/landmarks";

/** The list beside the map, with the timeline below both. */
export function DesktopView({ travels, canShowFlights, actions }) {
  const { title, summary, visited, picked, setSelected, years, year, changeYear, flat, showFlights, arcs } = travels;
  return (
    <main className="max-w-[1500px] mx-auto w-full flex-1 min-h-0 grid grid-cols-[340px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-x-8">
      <div className="pt-6 flex flex-col min-h-0">
        <h1 className="font-display font-extrabold text-5xl leading-[0.95] tracking-[-0.045em] text-balance">{title}</h1>
        <p className="mt-3 text-muted-foreground">{summary}</p>
        <div className="mt-5 flex-1 min-h-0 overflow-y-auto border-b border-foreground">
          <TravelList travels={travels} actions={actions} />
        </div>
        {showFlights && actions && (
          <Button variant="outline" className="mt-4 self-start" onClick={() => actions.addFlight()}>
            <Plus /> Add flight
          </Button>
        )}
      </div>

      <div className="relative min-h-0">
        <Globe
          visited={visited}
          selected={picked?.country.code}
          flights={arcs}
          flat={flat}
          inset={picked ? 360 : 0}
          onPick={setSelected}
          zoomable
          zoomClassName="left-0 bottom-0"
          className="absolute inset-0 h-full w-full"
        />
        {picked && <CountryPanel key={picked.country.code} entry={picked} actions={actions} onClose={() => setSelected(null)} />}
      </div>

      <div className="col-span-2 py-5 flex flex-wrap items-end gap-x-8 gap-y-4">
        <Timeline years={years} year={year} onYearChange={changeYear} />
        <div className="flex gap-2">
          <Button variant="outline" onClick={travels.toggleFlat}>
            {flat ? "Globe" : "Flat map"}
          </Button>
          {canShowFlights && (
            <Button
              variant="outline"
              aria-pressed={showFlights}
              className={showFlights ? "bg-foreground text-background" : ""}
              onClick={travels.toggleFlights}
            >
              {showFlights ? "Hide flights" : "Show flights"}
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}

function CountryPanel({ entry, actions, onClose }) {
  const { country, stay } = entry;
  return (
    <aside
      aria-label={country.name}
      className="absolute z-10 right-0 top-6 w-[340px] max-h-[calc(100%-2rem)] overflow-y-auto bg-background border-2 border-foreground border-t-[6px] border-t-primary p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display font-extrabold text-3xl leading-none tracking-tight pt-1">{country.name}</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="shrink-0 h-11 w-11 -mt-2 -mr-2 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {landmarks[country.code] ? (
        // The landmark stands on the line above the first trip.
        <div className="mt-4 -mb-3 flex items-end justify-between gap-3">
          <CountryIcon code={country.code} stay={stay} className="h-24 w-24 mb-3" />
          <Landmark code={country.code} className="w-[180px]" />
        </div>
      ) : (
        <CountryIcon code={country.code} stay={stay} className="h-36 w-36 mx-auto my-4" />
      )}
      <CountryTrips entry={entry} actions={actions} />
    </aside>
  );
}
