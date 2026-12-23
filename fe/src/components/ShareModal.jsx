import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const suggestHandle = (name) =>
  name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "");

export function ShareModal({ profile, userName, onClose, onSave }) {
  const [form, setForm] = useState({ ...profile, handle: profile.handle ?? suggestHandle(userName) });
  const [saved, setSaved] = useState(profile);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/u/${saved.handle}`;
  const changed = ["handle", "is_public", "show_flights"].some((key) => form[key] !== saved[key]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const next = await onSave({ ...form, handle: form.handle || null });
      setSaved(next);
      setForm({ ...next, handle: next.handle ?? "" });
    } catch (failure) {
      setError(failure.message);
    }
    setSaving(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError("Couldn't copy. Select the link and copy it yourself.");
    }
  };

  const check = (key, title, note) => (
    <label className="flex items-start gap-3 cursor-pointer">
      <input
        type="checkbox"
        className="h-5 w-5 mt-0.5 accent-primary"
        checked={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
      />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </span>
    </label>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Share your map</DialogTitle>
          <DialogDescription>Visitors can look but not change anything. They see months, not exact dates.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="grid gap-5 pt-2">
          {check("is_public", "Public profile", "Anyone with the link can see your countries.")}
          {check("show_flights", "Include my flights", "Visitors can switch flights on.")}
          <div className="grid gap-2">
            <Label htmlFor="handle">Your link</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground shrink-0">{window.location.host}/u/</span>
              <Input
                id="handle"
                maxLength={30}
                autoCapitalize="none"
                spellCheck={false}
                value={form.handle}
                onChange={(e) => setForm({ ...form, handle: e.target.value.toLowerCase() })}
              />
            </div>
          </div>
          <p role="alert" className="text-sm font-semibold text-primary empty:hidden">{error}</p>
          {saved.is_public && !changed ? (
            <div className="grid gap-3">
              <p className="bg-muted p-3 font-semibold break-all select-all">{link}</p>
              <DialogFooter className="gap-2">
                <Button asChild variant="outline">
                  <a href={link} target="_blank" rel="noreferrer">See it as a visitor</a>
                </Button>
                <Button type="button" onClick={copy}>{copied ? "Link copied" : "Copy link"}</Button>
              </DialogFooter>
            </div>
          ) : (
            <DialogFooter>
              <Button type="submit" disabled={saving || !changed}>{saving ? "Saving" : "Save"}</Button>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
