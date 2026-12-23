import { useSession, signOut } from "./lib/auth-client";
import { Dashboard } from "./components/Dashboard";
import { Landing } from "./components/Landing";
import { PublicProfile } from "./components/PublicProfile";
import { Loading } from "./components/Status";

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
  const { data: session, isPending } = useSession();
  if (isPending) return <Loading />;
  if (session) return <Dashboard user={session.user} onSignOut={() => signOut()} />;
  return <Landing />;
}

export default App;
