import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FlightFields } from "@/components/FlightModal";
import { SearchField } from "@/components/SearchField";
import { countries } from "@/utils/countries";
import { flightProblem } from "@/utils/flightProblem";

/** Adds or edits a trip. Render it only while open, so each opening starts fresh. */
export function TripModal({ trip, onClose, onSave }) {
  const [form, setForm] = useState({
    country_code: trip?.country_code ?? "",
    start_date: trip?.start ?? "",
    end_date: trip?.end ?? "",
    places: trip?.places ?? "",
    stay_type: trip?.stay_type ?? "trip",
  });
  const [flights, setFlights] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
  const editing = Boolean(trip?.id);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.country_code) return setError("Choose a country from the list.");
    if (!form.start_date || !form.end_date) return setError("Add the first and last day.");
    if (form.end_date < form.start_date) return setError("The last day is before the first day.");
    const problem = flights.map(flightProblem).find(Boolean);
    if (problem) return setError(problem);

    setSaving(true);
    try {
      await onSave({ ...form, id: trip?.id }, flights);
      onClose();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px] max-h-[92dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit trip" : "Add a trip"}</DialogTitle>
          <DialogDescription className="sr-only">Country, dates and optional flights</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="grid gap-5 pt-2">
          <SearchField label="Country" placeholder="Start typing a country" options={countries} value={form.country_code} onChange={set("country_code")} />
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="start_date">First day</Label>
              <Input id="start_date" type="date" min="1900-01-01" max="2199-12-31" value={form.start_date} onChange={(e) => set("start_date")(e.target.value)} />
            </div>
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="end_date">Last day</Label>
              <Input id="end_date" type="date" min={form.start_date || "1900-01-01"} max="2199-12-31" value={form.end_date} onChange={(e) => set("end_date")(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="places">Places (optional)</Label>
            <Input id="places" maxLength={200} placeholder="Tbilisi, Mestia" value={form.places} onChange={(e) => set("places")(e.target.value)} />
          </div>
          <label className="flex items-center gap-3 text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              className="h-5 w-5 accent-primary"
              checked={form.stay_type === "stay"}
              onChange={(e) => set("stay_type")(e.target.checked ? "stay" : "trip")}
            />
            I lived here
          </label>

          {!editing && (
            <div className="grid gap-4">
              {flights.map((flight, index) => (
                <fieldset key={index} className="border-t border-foreground pt-4 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <legend className="contents font-semibold">Flight {flights.length > 1 ? index + 1 : ""}</legend>
                    <button
                      type="button"
                      aria-label={`Remove flight ${index + 1}`}
                      className="h-11 w-11 -my-2 flex items-center justify-center"
                      onClick={() => setFlights(flights.filter((_, i) => i !== index))}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <FlightFields flight={flight} onChange={(next) => setFlights(flights.map((item, i) => (i === index ? next : item)))} />
                </fieldset>
              ))}
              <Button
                type="button"
                variant="outline"
                className="justify-self-start"
                onClick={() =>
                  setFlights([
                    ...flights,
                    { from_airport: "", to_airport: "", flight_date: (flights.length ? form.end_date : form.start_date) || "", flight_number: "" },
                  ])
                }
              >
                <Plus /> {flights.length ? "Add another flight" : "Add a flight (optional)"}
              </Button>
            </div>
          )}

          <p role="alert" className="text-sm font-semibold text-primary empty:hidden">{error}</p>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving" : "Save trip"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
