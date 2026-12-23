import { Button } from "@/components/ui/button";

export function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex items-center justify-center min-h-dvh">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent" />
    </div>
  );
}

export function Problem({ title, message, onRetry }) {
  return (
    <div className="flex-1 flex flex-col items-start justify-center gap-4 max-w-xl mx-auto py-20">
      <h1 className="font-display font-extrabold text-5xl leading-none tracking-[-0.045em]">{title}</h1>
      <p className="text-lg text-muted-foreground">{message}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </div>
  );
}
