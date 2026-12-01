import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { NavigationBridge } from "@/app/router";
import { ToastProvider } from "@/app/components/ui";
import { Start } from "@/components/landing/Start";
import AuthLayout from "@/layouts/AuthLayout";
import LoginPage from "@/pages/Auth/LoginPage";
import RegisterPage from "@/pages/Auth/RegisterPage";
import { YandexMetrika } from "@/components/YandexMetrika";
import { useAuthStore } from "@/store/authStore";
import { LanguageToggle, ThemeProvider, ThemeToggle } from "@/theme";
import { tr } from "@/i18n";
import { installAdminApiMock } from "@/dev/mockAdminApi";
import { api } from "@/app/api/client";
import { JourneyTracking } from "@/lib/JourneyTracking";
import { captureCampaign, campaignAttribution } from "@/lib/attribution";
import { DEV_AUTH_BYPASS } from "@/config/devAuth";

const BlogListPage = lazy(() => import("@/app/components/blog/BlogListPage"));
const BlogPostPage = lazy(() => import("@/app/components/blog/BlogPostPage"));
const BlogAdmin = lazy(() => import("@/pages/Admin/BlogAdmin"));

const AppRoutes = lazy(() => import("@/app/AppRoutes"));
const TermsOfUsePage = lazy(() => import("@/pages/Documents/TermsOfUsePage"));
const PersonalDataConsentPage = lazy(() => import("@/pages/Documents/PersonalDataConsentPage"));
const AdminDashboard = lazy(() => import("@/pages/Admin/AdminDashboard"));
const AdminJourneys = lazy(() => import("@/pages/Admin/AdminJourneys"));
const AdminAnalytics = lazy(() => import("@/pages/Admin/AdminAnalytics"));
const ProactivityAdmin = lazy(() => import("@/pages/Admin/ProactivityAdmin"));
const ResearchAdmin = lazy(() => import("@/pages/Admin/ResearchAdmin"));
const BroadcastAdmin = lazy(() => import("@/pages/Admin/BroadcastAdmin"));

/* ──────────────────────────────────────────────────────────────────
   Dev auth bypass — VITE_DEV_AUTH_BYPASS=true
   ──────────────────────────────────────────────────────────────────
   Инжектит мок-админа в auth-store, чтобы /dashboard/* (admin-only)
   открывались без реального логина.

   • Вызывается на уровне модуля — ДО первого рендера, поэтому даже
     страницы, читающие useAuthStore при монтировании, сразу видят
     админа и не успевают редиректнуть на /login.
   • loadUser() пропускается в этом режиме — иначе он перезатрёт мок
     тем, что реально лежит в localStorage (обычно ничего).
   • DEV-only: не включается, если переменная не задана при сборке.

   ⚠ Если у тебя в auth-store другие имена полей (например
     user.role === "superadmin" или user.is_superuser), поправь
     DEV_MOCK_ADMIN_USER — см. комментарий к объекту.
   ────────────────────────────────────────────────────────────────── */

/**
 * Поля, которые обычно проверяют админские страницы:
 *   user.is_admin | user.isAdmin | user.role === "admin"
 * Если в проекте используются другие — добавь/замени здесь.
 */
const DEV_MOCK_ADMIN_USER = {
  id: 0,
  email: "dev-admin@local",
  name: "Dev Admin",
  first_name: "Dev",
  last_name: "Admin",
  is_admin: true,
  isAdmin: true,
  role: "admin",
} as const;

function applyDevAuthBypass() {
  if (!DEV_AUTH_BYPASS) return;
  useAuthStore.setState({
    user: DEV_MOCK_ADMIN_USER,
    isAuthenticated: true,
    isLoading: false,
  } as any);
  installAdminApiMock(api);
}

// Синхронно, до первого рендера:
applyDevAuthBypass();

function FullScreenLoader() {
  return (
    <div className="flex h-dvh items-center justify-center bg-white dark:bg-gray-950" role="status" aria-label={tr("Загрузка", "Loading")}>
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
    </div>
  );
}

function RootRoute() {
  const { isAuthenticated, isLoading } = useAuthStore();
  const { search } = useLocation();
  if (isLoading) return <FullScreenLoader />;
  return isAuthenticated ? <Navigate to={`/app${search}`} replace /> : <Start />;
}

// Old signup links still reach registration; existing accounts go straight to the app.
function LegacySignupRedirect() {
  const { isAuthenticated, isLoading } = useAuthStore();
  if (isLoading) return <FullScreenLoader />;
  return <Navigate to={isAuthenticated ? "/app" : "/register"} replace />;
}

// /privacy-policy is a static page served by nginx; here only when the app itself navigates to it (or in `vite dev`)
function PrivacyPolicyRedirect() {
  useEffect(() => {
    window.location.replace("/privacy-policy.html");
  }, []);
  return <FullScreenLoader />;
}

/* ──────────────────────────────────────────────────────────────────
   Layout для /dashboard/* — переприменяет мок на каждом монтировании
   на случай, если стор был сброшен (logout, loadUser и т.п.). В
   production-режиме (без VITE_DEV_AUTH_BYPASS) — no-op.
   ────────────────────────────────────────────────────────────────── */
function AdminBypassLayout() {
  useLayoutEffect(() => {
    if (DEV_AUTH_BYPASS) applyDevAuthBypass();
  }, []);
  return <Outlet />;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-white px-4 text-center dark:bg-gray-950">
      <p className="text-7xl font-semibold tracking-tight text-gray-900 dark:text-white">404</p>
      <p className="text-lg text-gray-600 dark:text-gray-400">{tr("Страница не найдена", "Page not found")}</p>
      <Link to="/" className="rounded-full bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 font-medium text-white hover:opacity-90">
        {tr("На главную", "Go home")}
      </Link>
      <div className="fixed right-4 top-4 flex items-center gap-1">
        <LanguageToggle />
        <ThemeToggle />
      </div>
    </div>
  );
}

function CampaignTracking() {
  const location = useLocation();
  const userId = useAuthStore((state) => state.user?.id);
  useLayoutEffect(() => { captureCampaign(); }, [location.search]);
  useEffect(() => {
    if (!userId || DEV_AUTH_BYPASS) return;
    const attribution = campaignAttribution();
    if (attribution) api.me.saveAttribution(attribution).catch(() => undefined);
  }, [userId, location.search]);
  return null;
}

function Routing() {
  const loadUser = useAuthStore((state) => state.loadUser);
  useEffect(() => {
    if (DEV_AUTH_BYPASS) {
      // Не даём loadUser() перезаписать мок — заодно обновляем его на случай
      // сброса (например, если какая-то страница сделала setState(null)).
      applyDevAuthBypass();
      return;
    }
    loadUser();
  }, [loadUser]);

  return (
    <Suspense fallback={<FullScreenLoader />}>
      <CampaignTracking />
      <JourneyTracking />
      <NavigationBridge />
      <Routes>
        <Route path="/" element={<RootRoute />} />

        <Route path="/onboarding/*" element={<LegacySignupRedirect />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route path="/terms-of-use" element={<TermsOfUsePage />} />
        <Route path="/personal-data-consent" element={<PersonalDataConsentPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyRedirect />} />
        <Route path="/blog" element={<BlogListPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />

        <Route path="/app/*" element={<AppRoutes />} />

        {/* Admins only (users.is_admin): the backend refuses everyone else.
            Обёрнуто в AdminBypassLayout — при VITE_DEV_AUTH_BYPASS=true мок
            переустанавливается на каждом заходе, чтобы страницы открывались. */}
        <Route element={<AdminBypassLayout />}>
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="/dashboard/analytics" element={<AdminAnalytics />} />
          <Route path="/dashboard/analytics/journeys" element={<AdminJourneys />} />
          <Route path="/dashboard/*" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard/proactivity" element={<ProactivityAdmin />} />
          <Route path="/dashboard/research" element={<ResearchAdmin />} />
          <Route path="/dashboard/broadcast" element={<BroadcastAdmin />} />
          <Route path="/dashboard/blog" element={<BlogAdmin />} />
          <Route path="/dashboard/blog/:id" element={<BlogAdmin />} />
          <Route path="/dashboard/blog/:id/stats" element={<BlogAdmin view="stats" />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <YandexMetrika />
          <Routing />
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
