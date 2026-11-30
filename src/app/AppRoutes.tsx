import type { ReactNode } from "react";
import { Navigate, useLocation as useRouterLocation } from "react-router-dom";
import { useAuth } from "./auth";
import { Layout } from "./components/Layout";
import { Empty, Loading } from "./components/ui";
import { AssistantPage } from "./pages/Assistant";
import { CalendarPage } from "./pages/CalendarPage";
import { CompletionReportProvider } from "./components/CompletionReport";
import { EventPage, NewEventPage } from "./pages/EventPage";
import { IntegrationsPage } from "./pages/Integrations";
import { FriendPage, FriendsPage } from "./pages/Friends";
import { JoinTeamPage, TeamPage, TeamsPage } from "./pages/Teams";
import { AccountPage } from "./pages/Account";
import { DesktopLoginPage } from "./pages/DesktopLogin";
import { TasksPage } from "./pages/Tasks";
import { TodayPage } from "./pages/Today";
import { Link, match, useLocation, useTitle } from "./router";
import "./app.css";
import { tr } from "@/i18n";

const ROUTES: [string, (params: Record<string, string>) => ReactNode][] = [
  ["/", () => <TodayPage />],
  ["/calendar", () => <CalendarPage />],
  ["/tasks", () => <TasksPage />],
  ["/events/new", () => <NewEventPage />],
  ["/events/:id", ({ id }) => (/^\d+$/.test(id) ? <EventPage key={id} id={Number(id)} /> : <NotFound />)],
  ["/assistant", () => <AssistantPage />],
  ["/integrations", () => <IntegrationsPage />],
  ["/friends", () => <FriendsPage />],
  ["/friends/:id", ({ id }) => (/^\d+$/.test(id) ? <FriendPage key={id} id={Number(id)} /> : <NotFound />)],
  ["/teams", () => <TeamsPage />],
  ["/teams/:id", ({ id }) => (/^\d+$/.test(id) ? <TeamPage key={id} id={Number(id)} /> : <NotFound />)],
  // A one-time invitation link: a guest signs in first and comes back here
  ["/join/:token", ({ token }) => <JoinTeamPage token={token} />],
  ["/account", () => <AccountPage />],
  // The Windows app signs in through the browser: a guest signs in first and comes back here
  ["/desktop-login", () => <DesktopLoginPage />],
  // Старые ссылки (бот, письма) ведут в настройки — теперь это аккаунт
  ["/settings", () => <AccountPage />],
];

export default function AppRoutes() {
  const { user } = useAuth();
  const { path } = useLocation();
  const routerLocation = useRouterLocation();

  if (user === undefined) {
    return (
      <div className="fd-app">
        <Loading label="Deyla" />
      </div>
    );
  }
  if (!user) {
    const next = routerLocation.pathname + routerLocation.search + routerLocation.hash;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }

  let page: ReactNode = <NotFound />;
  for (const [pattern, render] of ROUTES) {
    const params = match(pattern, path);
    if (params) {
      page = render(params);
      break;
    }
  }
  return (
    <div className="fd-app">
      <CompletionReportProvider><Layout>{page}</Layout></CompletionReportProvider>
    </div>
  );
}

function NotFound() {
  useTitle(tr("Не найдено", "Not found"));
  return (
    <div className="page">
      <Empty icon="search" title={tr("Страница не найдена", "Page not found")}>
        <Link to="/">{tr("На главную", "Go home")}</Link>
      </Empty>
    </div>
  );
}
