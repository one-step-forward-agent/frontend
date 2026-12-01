export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_group", "utm_content", "utm_term"] as const;
export type UtmKey = (typeof UTM_KEYS)[number];
export type JourneyUtm = Partial<Record<UtmKey, string>>;

export const JOURNEY_PAGES = [
  ["/", "Start", "Главная", "Home"],
  ["/login", "LoginPage", "Вход", "Sign in"],
  ["/register", "RegisterPage", "Регистрация", "Register"],
  ["/terms-of-use", "TermsOfUsePage", "Пользовательское соглашение", "Terms of use"],
  ["/personal-data-consent", "PersonalDataConsentPage", "Согласие на обработку данных", "Data processing consent"],
  ["/blog", "BlogListPage", "Блог", "Blog"],
  ["/blog/:slug", "BlogPostPage", "Статья", "Blog post"],
  ["/app", "TodayPage", "Сегодня", "Today"],
  ["/app/calendar", "CalendarPage", "Календарь", "Calendar"],
  ["/app/tasks", "TasksPage", "Задачи", "Tasks"],
  ["/app/events/new", "NewEventPage", "Новая задача", "New task"],
  ["/app/events/:id", "EventPage", "Открыть задачу", "Open task"],
  ["/app/assistant", "AssistantPage", "Ассистент", "Assistant"],
  ["/app/integrations", "IntegrationsPage", "Интеграции", "Integrations"],
  ["/app/friends", "FriendsPage", "Друзья", "Friends"],
  ["/app/friends/:id", "FriendPage", "Открыть профиль друга", "Open friend's profile"],
  ["/app/teams", "TeamsPage", "Команды", "Teams"],
  ["/app/teams/:id", "TeamPage", "Открыть команду", "Open team"],
  ["/app/join/:token", "JoinTeamPage", "Приглашение в команду", "Team invitation"],
  ["/app/account", "AccountPage", "Профиль", "Profile"],
  ["/app/settings", "AccountPage", "Настройки", "Settings"],
  ["/app/desktop-login", "DesktopLoginPage", "Вход в приложение", "Desktop sign-in"],
] as const;

export function journeyPage(pathname: string) {
  const segments = pathname.replace(/\/+$/, "").split("/");
  for (const [route, page, ru, en] of JOURNEY_PAGES) {
    const parts = (route === "/" ? "" : route).split("/");
    if (parts.length !== segments.length) continue;
    if (parts.every((part, index) => {
      const segment = segments[index];
      if (part === ":id") return /^\d+$/.test(segment);
      if (part.startsWith(":")) return Boolean(segment);
      return part === segment;
    })) return { route, page, label: { ru, en } };
  }
  return null;
}

export function landingUtm(search: string): JourneyUtm {
  const searchParams = new URLSearchParams(search);
  const tags: JourneyUtm = {};
  for (const key of UTM_KEYS) {
    const value = searchParams.get(key)?.replace(/\s+/g, " ").trim().slice(0, key === "utm_term" ? 500 : 200);
    if (value) tags[key] = value;
  }
  return tags;
}
