import { Ellipsis, Plus, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/Wordmark";

/** The dashboard's header on one line. Without `onShare` and `onAddTrip` it only offers signing out. */
export function MobileHeader({ onShare, onAddTrip, onSignOut }) {
  return (
    <header className="shrink-0 h-15 border-b-4 border-foreground flex items-center gap-1">
      <span className="mr-auto"><Wordmark /></span>
      {onShare && <Button variant="ghost" size="icon" aria-label="Share" onClick={onShare}><Share /></Button>}
      {onAddTrip && <Button size="icon" aria-label="Add trip" onClick={onAddTrip}><Plus /></Button>}
      <Button variant="ghost" size="icon" className="-mr-2" aria-label="More" popoverTarget="more"><Ellipsis /></Button>
      <div id="more" popover="auto" className="inset-auto top-14 right-5 m-0 border-2 border-foreground bg-background">
        <Button variant="ghost" onClick={onSignOut}>Sign out</Button>
      </div>
    </header>
  );
}
