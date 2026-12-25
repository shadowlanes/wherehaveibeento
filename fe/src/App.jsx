import { useSession, signOut } from "./lib/auth-client";
import { Dashboard } from "./components/Dashboard";
import { Landing } from "./components/Landing";
import { PublicProfile } from "./components/PublicProfile";
import { Page } from "./components/Page";
import { Loading, Problem } from "./components/Status";
import { Wordmark } from "./components/Wordmark";

function App() {
  const handle = window.location.pathname.match(/^\/u\/([^/]+)\/?$/)?.[1];
  return handle ? <PublicProfile handle={safeDecode(handle)} /> : <Home />;
}

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function Home() {
  const { data: session, isPending, error, refetch } = useSession();
  if (isPending) return <Loading />;
  if (session) return <Dashboard user={session.user} onSignOut={() => signOut()} />;
  // Without an answer from the server, someone signed in would look signed out.
  if (error) return <Unreachable onRetry={() => refetch()} />;
  return <Landing />;
}

function Unreachable({ onRetry }) {
  return (
    <Page>
      <header className="py-5 border-b-4 border-foreground"><Wordmark /></header>
      {navigator.onLine ? (
        <Problem title="travelog didn’t load" message="Can’t reach the server. Try again in a moment." onRetry={onRetry} />
      ) : (
        <Problem title="You’re offline" message="Connect to the internet to see your map." onRetry={onRetry} />
      )}
    </Page>
  );
}

export default App;
