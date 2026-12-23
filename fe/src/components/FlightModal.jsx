import { useId, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchField } from "@/components/SearchField";
import { useAirports } from "@/utils/airports";
import { flightProblem } from "@/utils/flightProblem";

export function FlightFields({ flight, onChange }) {
  const id = useId();
  const airports = useAirports(true);
  const options = useMemo(
    () => [...(airports?.values() ?? [])].map(({ code, city, name }) => ({ code, name: city, detail: name, label: `${code} ${city}` })),
    [airports]
  );
  const set = (key) => (value) => onChange({ ...flight, [key]: value });
  const placeholder = airports ? "City or code" : "Loading airports";

  return (
    <div className="grid grid-cols-2 gap-3">
      <SearchField label="From" placeholder={placeholder} options={options} value={flight.from_airport} onChange={set("from_airport")} />
      <SearchField label="To" align="right" placeholder={placeholder} options={options} value={flight.to_airport} onChange={set("to_airport")} />
      <div className="grid gap-2 min-w-0">
        <Label htmlFor={`${id}-date`}>Date</Label>
        <Input id={`${id}-date`} type="date" min="1900-01-01" max="2199-12-31" value={flight.flight_date} onChange={(e) => set("flight_date")(e.target.value)} />
      </div>
      <div className="grid gap-2 min-w-0">
        <Label htmlFor={`${id}-number`}>Number (optional)</Label>
        <Input id={`${id}-number`} maxLength={10} placeholder="EK318" value={flight.flight_number} onChange={(e) => set("flight_number")(e.target.value)} />
      </div>
    </div>
  );
}

/** Adds or edits one flight. Render it only while open, so each opening starts fresh. */
export function FlightModal({ flight, onClose, onSave }) {
  const [form, setForm] = useState({
    id: flight?.id,
    tripId: flight?.tripId ?? null,
    from_airport: flight?.from_airport ?? "",
    to_airport: flight?.to_airport ?? "",
    flight_date: flight?.date ?? "",
    flight_number: flight?.flight_number ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = flightProblem(form);
    if (problem) return setError(problem);
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{flight?.id ? "Edit flight" : "Add a flight"}</DialogTitle>
          <DialogDescription className="sr-only">Airports, date and flight number</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="grid gap-5 pt-2">
          <FlightFields flight={form} onChange={setForm} />
          <p role="alert" className="text-sm font-semibold text-primary empty:hidden">{error}</p>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving" : "Save flight"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
