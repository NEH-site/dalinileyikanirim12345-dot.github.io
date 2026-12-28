import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Router as WouterRouter, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import AuthGate from "./components/AuthGate";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";

function Router() {
  const configuredBase = import.meta.env.VITE_ROUTER_BASE ?? import.meta.env.BASE_URL;
  const routeBase = typeof window !== "undefined" && window.location.pathname.startsWith("/dalinileyikanirim12345-dot.github.io") ? "/dalinileyikanirim12345-dot.github.io" : (configuredBase.startsWith("/") ? configuredBase.replace(/\/$/, "") : "");
  return (
    <WouterRouter base={routeBase}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/404">{() => <Home />}</Route>
        <Route>{() => <Home />}</Route>
      </Switch>
    </WouterRouter>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <AuthProvider>
            <AuthGate><Router /></AuthGate>
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
