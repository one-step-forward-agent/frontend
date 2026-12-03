export interface ProactivityQuestionSave {
  text: string;
  text_en: string | null;
  prompts: string[];
  prompts_en: string[];
  group_id: string | null;
  scenario: "study" | "work" | "personal" | "day" | null;
  active: boolean;
  position: number;
}
export interface ProactivityQuestion extends ProactivityQuestionSave { id: number; asked: number }

export interface User {
  id: number;
  email: string;
  name: string | null;
  timezone: string | null;
  telegram_username: string | null;
  telegram_linked_at: string | null;
  profile?: Record<string, unknown>;
  /** Opens the admin dashboard at /dashboard */
  is_admin?: boolean;
  /** Points, levels and badges; off hides them here and in the evening summary */
  rewards_enabled?: boolean;
}

/** The note all admins share on the dashboard; one admin at a time edits it after locking it */
export interface ResearchQuestionAdmin {
  id: number;
  text: string;
  text_en: string | null;
  options: string[];
  options_en: string[];
  active: boolean;
  position: number;
  created_at: string | null;
}

export interface ResearchAnswerRow {
  user_id: number | null;
  answer: string | null;
  source: "option" | "text" | "chat" | "skip";
  channel: "web" | "telegram";
  created_at: string;
}

export interface ResearchSummary {
  questions: (ResearchQuestionAdmin & { asked: number; answered: number; counts: Record<string, number>; answers: ResearchAnswerRow[] })[];
  wishes: { user_id: number | null; wish: string; message: string | null; channel: "web" | "telegram"; created_at: string }[];
}

export type ResearchQuestionSave = Omit<ResearchQuestionAdmin, "id" | "created_at">;

/** A Telegram message from the team to every user with the bot linked */
export interface BroadcastSave {
  text: string;
  text_en: string | null;
  /** Only to the admin's own Telegram, to see how it looks */
  test: boolean;
}

export interface BroadcastRow {
  batch: string;
  created_at: string;
  text: string | null;
  text_en: string | null;
  by: string | null;
  total: number;
  sent: number;
  queued: number;
  failed: number;
}

export interface Broadcasts {
  recipients: { ru: number; en: number };
  me_linked: boolean;
  history: BroadcastRow[];
}

export interface AdminNote {
  text: string;
  version: number;
  updated_at: string | null;
  updated_by: string | null;
  locked: boolean;
  locked_by: string | null;
  locked_by_me: boolean;
  lock_expires_at: string | null;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
}

export type Priority = "low" | "medium" | "high" | "urgent";
export interface CompletionReport {
  tools: string;
  conclusions: string;
  note: string;
  can_edit: boolean;
  updated_at: string | null;
  files: { id: number; filename: string; size: number }[];
}
export type Source = "local" | "ai" | "ics" | "google" | "apple" | "jira" | "notion";

/** What an .ics import added: `skipped` were already in the calendar (imported before) */
export interface IcsImportResult {
  created: number;
  skipped: number;
  found: number;
  event_ids: number[];
  text: string;
}

export interface Calendar {
  id: number;
  user_id: number;
  name: string;
  provider: string;
  integration_id: number | null;
  description: string | null;
  timezone: string;
  external_id: string | null;
  is_active: boolean;
}

export interface CalendarEvent {
  step_support?: StepSupport | null;
  itinerary_detail?: ItineraryDetail | null;
  visibility?: TaskVisibility;
  shared_friend_ids?: number[];
  id: number;
  calendar_id: number;
  user_id: number;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string;
  timezone: string;
  priority: Priority;
  location: string | null;
  all_day: boolean;
  assignment?: { kind: "friend" | "team"; task_id: number; team_id?: number | null; team_name?: string | null; project_id?: number | null; project_name?: string | null; friend_id?: number | null; friend_name?: string | null } | null;
  reminder_minutes: number | null;
  status: string;
  source: Source | string;
  sync_status: string;
  external_id: string | null;
  series_id: string | null;
  recurrence_rule?: string | null;
  /** The repeat in words: «каждый день», «по будням» */
  recurrence?: string | null;
  completed_at: string | null;
  team_task?: { task_id: number; status: TeamTaskStatus } | null;
  deadline_at: string | null;
  /** Нельзя переносить: подсказки и автоперенос планируют вокруг такой задачи. */
  is_fixed: boolean;
  tag_ids: number[];
  /** The colour the user chose for the task; null: the usual one (or its tag's) */
  color?: TagColor | null;
}

export type TagColor = "indigo" | "blue" | "green" | "amber" | "red" | "pink" | "violet" | "slate";
export type TaskVisibility = "private" | "friends" | "selected";

export interface FriendSchedule {
  timezone: string;
  truncated: boolean;
  events: {
    id: number;
    title: string;
    start_at: string;
    end_at: string;
    first_day: string;
    last_day: string;
    all_day: boolean;
    completed: boolean;
    deadline_at: string | null;
  }[];
}

export interface SharedFriendSchedule extends Omit<FriendSchedule, "events"> {
  events: (FriendSchedule["events"][number] & { role: "sender" | "performer"; owned: boolean })[];
}

export interface Tag {
  id: number;
  name: string;
  color: TagColor;
  /** false: its tasks are left out of the progress and the streak («прогулка» is not progress, «спортзал» is) */
  counts_progress?: boolean;
}

export interface EventCreate {
  visibility?: TaskVisibility;
  shared_friend_ids?: number[];
  title: string;
  start_at: string;
  end_at: string;
  calendar_id?: number;
  description?: string | null;
  timezone?: string;
  priority?: Priority;
  location?: string | null;
  all_day?: boolean;
  reminder_minutes?: number | null;
  recurrence_rule?: string | null;
  deadline_at?: string | null;
  is_fixed?: boolean;
  tag_ids?: number[];
  color?: TagColor | null;
}

export interface EventFile {
  id: number;
  filename: string;
  size: number;
  mime_type: string;
}

export interface EventLink {
  id: number;
  event_id: number;
  integration_id: number;
  external_id: string;
  url: string | null;
  provider: string;
}

export type ItineraryStop = {
  kind: "arrival" | "departure" | "visit" | "event" | "meal" | "transit" | "rest";
  timing: "scheduled" | "suggested";
  place?: string | null;
  address?: string | null;
  guidance?: string | null;
  destination_timezone?: string | null;
  destination_date?: string | null;
  destination_time?: string | null;
  source_date?: string | null;
  source_time?: string | null;
  source_timezone?: string | null;
  source_url?: string | null;
  route_url?: string | null;
  booking_url?: string | null;
};

export type ItineraryDetail = ItineraryStop & {
  stops?: (ItineraryStop & { title: string; time: string | null; end_time: string | null; minutes?: number })[];
};

type StepSupportLink = { label: string; url: string };

export type StepSupport = {
  text?: string | null;
  links: StepSupportLink[];
  restaurant_options?: (StepSupportLink & { tier: string })[];
};

/** A task the assistant proposes; it is saved only after the user confirms the draft.
 * With event_id it is a change of an existing task, and `before` is how that task looks now. */
export interface DraftItem {
  goal_step_id?: number;
  explanation?: string;
  benefit?: string;
  step_support?: StepSupport | null;
  itinerary_detail?: ItineraryDetail | null;
  index: number;
  title: string;
  date: string;
  time: string | null;
  end_time: string | null;
  end_date: string | null;
  deadline: string | null;
  fixed: boolean;
  tag_ids?: number[];
  event_id?: number;
  before?: { title: string; date: string; time: string | null; end_time: string | null; end_date: string | null };
  rrule: string | null;
  recurrence: string | null;
  location: string | null;
  description: string | null;
  reminder_minutes: number | null;
  start: string;
  end: string;
  all_day: boolean;
}

export interface CalendarTarget {
  slug: string;
  title: string;
}

/** A task as the assistant shows it in answers. */
export interface AssistantEvent {
  step_support?: StepSupport | null;
  itinerary_detail?: ItineraryDetail | null;
  id: number;
  title: string;
  start: string;
  end: string;
  time: string | null;
  all_day: boolean;
  completed: boolean;
  location: string | null;
  recurrence: string | null;
  priority: Priority;
  end_date?: string | null;
  deadline?: string | null;
  fixed?: boolean;
  tag_ids?: number[];
}

export type AgendaScope = "today" | "tomorrow" | "week";

/** A question the team asks to learn where to take Deyla; it comes with a reply. `answer` / `skipped` after it. */
export interface ChatQuestion {
  id: number;
  text: string;
  options: string[];
  answer?: string | null;
  skipped?: boolean;
}

/** What the assistant answers; any kind may carry a team question and ready answers to send with one tap. */
export type AssistantForm =
  | { kind: "calendar"; provider: "google" | "yandex" | "apple" }
  | { kind: "deadline"; title: string; date: string; time?: string | null; description?: string | null };

export type AssistantPlanningInput = {
  kind: "month" | "date";
  purpose?: "travel_month" | "travel_start" | "travel_end";
  min: string;
  max?: string;
  value?: string;
};

export interface TravelSelection {
  tier: "economy" | "standard" | "premium";
  accommodation: "hostel" | "hotel" | "apartment" | "none";
  flights: "unspecified" | "economy" | "business" | "none";
}

export interface TravelOptions extends TravelSelection {
  nights: number;
  origin: string | null;
  destination: string;
  tiers: {
    id: TravelSelection["tier"];
    accommodation: TravelSelection["accommodation"];
    flights: TravelSelection["flights"];
    multiplier: number;
  }[];
}

export type AssistantReply = AssistantReplyBody & { step_support?: StepSupport | null; planning_input?: AssistantPlanningInput; trusted_quick_replies?: boolean; assignment_choices?: { kind: "friend" | "team" | "new_team"; label: string; team_id?: number; team_tag?: string; team_name?: string }[]; assistant_form?: AssistantForm; onboarding_planning?: boolean; message_id?: number; question?: ChatQuestion; replies?: string[]; proactivity?: { status: "offered" | "proposed" | "dismissed" } };

type AssistantReplyBody =
  | {
      kind: "proposal";
      goal_plan?: boolean;
      travel_options?: TravelOptions;
      goal_reference?: { text: string; url: string };
      draft_id: number;
      events: DraftItem[];
      answer: string | null;
      note: string | null;
      /** Connected calendars the new tasks can also go to, and the ticked ones (empty: Deyla only) */
      targets?: CalendarTarget[];
      calendars?: string[];
    }
  | {
      kind: "created" | "updated";
      goal_plan?: boolean;
      travel_options?: TravelOptions;
      events: AssistantEvent[];
      event_ids: number[];
      /** "Перенесла «…» на …" after the move buttons */
      text?: string;
      /** "Добавлено в Яндекс Календарь" or why it was not */
      note?: string | null;
      /** A task moved with the buttons: "Вернуть" moves it back to `from` */
      moved?: { event_id: number; from: string; to: string; from_label: string };
    }
  | { kind: "topic"; title: string; text: string; details?: string }
  | { kind: "delete_proposal"; draft_id: number; count: number; title: string; events: AssistantEvent[]; series?: boolean; answer: string | null }
  | { kind: "deleted"; count: number; text: string }
  | { kind: "completed"; events: AssistantEvent[]; event_ids: number[]; text: string }
  | {
      kind: "agenda";
      title: string;
      scope?: AgendaScope;
      mark?: boolean;
      days: { date: string; label: string; events: AssistantEvent[] }[];
      /** The assistant's comment on the found tasks */
      answer?: string | null;
    }
  | ({ kind: "stats"; previous_percent?: number | null; habits?: StatsHabits } & Stats)
  | { kind: "help"; sections: { title: string; examples: string[] }[] }
  | { kind: "advice"; items: Recommendation[] }
  | { kind: "reminders"; settings: ReminderSettings }
  /** Reminders the assistant set ("напомни через 10 минут …"); the bot sends them to Telegram */
  | {
      kind: "reminder";
      text: string;
      /** repeat: "каждый день в 09:00", "каждые 2 часа"; label: when the (first) one comes */
      /** file: the name of the file the bot sends with it ("пришли этот файл в 21:00") */
      reminders: { id: number; text: string; at: string; label: string; repeat?: string | null; file?: string | null }[];
    }
  | { kind: "answer" | "not_found" | "edit_error" | "cancelled"; text: string }
  | { kind: "nothing" }
  | FriendTaskCard
  | FriendInviteCard
  | TeamTaskCard
  | { kind: "team_setup"; team_id: number; project_id: number; task_id: number; text: string }
  | { kind: "team_invite"; team_id: number; join_url: string; text: string }
  | SendDraftCard
  | { kind: "send_drafts"; text: string; drafts: AssistantReply[] };

/** A task or reminder for a friend, or a team member's task, waiting for «Отправить» (backend app/services/send_drafts.py) */
export interface SendDraftCard {
  kind: "send_draft";
  draft_id: number;
  type: "friend_task" | "friend_reminder" | "team_task" | "schedule_share" | "team_setup";
  operation?: "create" | "edit" | "cancel" | "share";
  to: string;
  title: string;
  /** YYYY-MM-DD and HH:MM in the user's time; time is null for a task without a time */
  date: string | null;
  time: string | null;
  when: string;
  status: "open" | "sent" | "cancelled";
  actions: ("send" | "edit" | "cancel")[];
  text: string;
}

/* ─── Teams (backend app/services/teams.py) ─── */

export type TeamTaskAction = "accept" | "reject" | "start" | "done" | "check_on" | "check_off";
export type TeamTaskStatus = "todo" | "in_progress" | "done";
export interface TaskReassignment {
  id: number;
  task_id: number;
  requester_id: number;
  proposed_id: number;
  requester: string;
  proposed: string;
  can_respond: boolean;
  can_cancel: boolean;
}

export interface TeamTaskCard {
  calendar_event_id?: number | null;
  kind: "team_task";
  task_id: number;
  team_id: number;
  team: string;
  event: string;
  role: "assignee" | "creator";
  other: string;
  assignee: string | null;
  title: string;
  status: TeamTaskStatus;
  confirm: "pending" | "accepted" | "rejected" | null;
  start_at?: string | null;
  deadline_at?: string | null;
  scheduled_day?: string | null;
  needs_schedule?: boolean;
  check: boolean;
  check_state: string | null;
  actions: TeamTaskAction[];
  text: string;
}

export interface TeamSummary {
  id: number;
  name: string;
  tag: string;
  role: "admin" | "member";
  my_name: string;
  members: number;
  my_open_tasks: number;
}

export interface TeamMemberInfo {
  id: number;
  name: string;
  role: "admin" | "member";
  me: boolean;
  /** Tags of the other teams you share with them */
  tags: string[];
  joined_at: string | null;
}

export interface TeamDetail {
  id: number;
  name: string;
  tag: string;
  task_confirm: "required" | "auto";
  check_default: boolean;
  me: { id: number; name: string; role: "admin" | "member" };
  members: TeamMemberInfo[];
}

export interface TeamInviteLink {
  id: number;
  note: string | null;
  url: string;
  token: string;
  expires_at: string;
  state: "active" | "used" | "expired" | "revoked";
}

export interface TeamProject {
  id: number;
  name: string;
  color: TagColor;
  description: string | null;
  status: "active" | "archived";
  deadline_at: string | null;
  tasks: number;
  done: number;
  progress: number;
}

export interface TeamTask {
  files_count?: number;
  calendar_event_id?: number | null;
  id: number;
  title: string;
  description: string | null;
  project_id: number | null;
  project: string | null;
  assignee_id: number | null;
  assignee: string | null;
  deadline_at: string | null;
  start_at: string | null;
  scheduled_day?: string | null;
  needs_schedule?: boolean;
  status: TeamTaskStatus;
  confirm: "pending" | "accepted" | "rejected" | null;
  check: boolean;
  check_state: string | null;
  overdue: boolean;
  created_at: string | null;
  can_manage?: boolean;
}

export interface TeamChatMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  reply: AssistantReply | null;
  created_at: string;
}

/* ─── Friends: tasks given in the chat (backend app/services/friends.py) ─── */

export type FriendTaskAction = "accept" | "reject" | "start" | "cancel" | "check_on" | "check_off";

export interface FriendTaskCard {
  calendar_event_id?: number | null;
  kind: "friend_task";
  task_id: number;
  /** What the card tells: sent, request, accepted, started, missed… */
  event: string;
  role: "sender" | "performer";
  friend: string;
  title: string;
  when: string;
  start: string;
  end?: string;
  can_edit?: boolean;
  all_day: boolean;
  shared: boolean;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  check: boolean;
  check_state: "asked" | "started" | "missed" | null;
  /** «Напомни Маше …»: in the friend's calendar with a reminder at that time; the sender can cancel it */
  reminder?: boolean;
  actions: FriendTaskAction[];
  /** The card in markdown, the same the bot shows */
  text: string;
}

export interface FriendInviteCard {
  kind: "friend_invite";
  friend_id: number;
  friend: string;
  status: string;
  event?: string;
  actions: ("accept_friend" | "decline_friend")[];
  text: string;
}

export interface Friend {
  id: number;
  name: string;
  nickname: string | null;
  own_name: string | null;
  email: string;
  /** requested: waiting for them; incoming: they asked you */
  status: "requested" | "incoming" | "accepted";
  auto_accept: boolean;
  check_default: boolean | null;
  blocked_until: string | null;
  telegram: boolean;
  since: string | null;
  /** Tags of the teams you are both in */
  teams?: string[];
}

export interface Friends {
  friends: Friend[];
  check_default: boolean;
}

export interface FriendTaskWrite {
  title: string;
  date: string;
  time: string | null;
  reminder?: boolean;
  shared?: boolean;
}

/** A file sent with a message: the chat shows its name, the server has read it. */
export interface ChatFile {
  name: string;
  size: number;
  mime?: string;
}

export interface HistoryMessage {
  id: number;
  role: "user" | "assistant";
  text: string;
  /** A user message with a file keeps { kind: "file", caption, file } here, a voice message { kind: "voice", voice } */
  reply:
    | AssistantReply
    | { kind: "file"; caption: string; file: ChatFile; files?: ChatFile[] }
    | { kind: "voice"; voice: { id: string; duration: number }; transcript: string; file?: ChatFile; files?: ChatFile[] }
    | null;
  rating: -1 | 1 | null;
  created_at: string;
}

export interface DayStats {
  date: string;
  total: number;
  done: number;
  percent: number;
}

export interface Stats {
  today: DayStats;
  days: DayStats[];
  total: number;
  done: number;
  percent: number;
  streak: number;
  best_streak: number;
}

/** Ticked tasks per day over the last 53 weeks, and each tag's count for the year */
export interface Activity {
  days: { date: string; done: number }[];
  total: number;
  tags: { id: number; done: number }[];
}

/** A challenge in a life area: `goal` ticked tasks with the area's tag. */
export interface RewardBadge {
  sphere: string;
  goal: number;
  name: string;
  name_en: string;
  done: number;
  earned: boolean;
}

/** Points, level and badges, counted by the server from the ticked tasks and completed days. */
export interface Rewards {
  points: number;
  today_points: number;
  level: number;
  level_start: number;
  next_level_at: number;
  badges: RewardBadge[];
  next_badge: (RewardBadge & { left: number }) | null;
}

/** What the last weeks say about the user, as plain sentences from the server. */
export interface StatsHabits {
  done_per_day?: number;
  planned_per_day?: number;
  spheres_done?: string[];
  most_done?: string;
  weak_weekday?: string;
  slipping?: string[];
}

export interface Recommendation {
  kind: "info" | "warning" | "success";
  title: string;
  text: string;
}

export interface IntegrationField {
  name: string;
  label: string;
  type: "text" | "password" | "url" | "checkbox" | "select";
  secret: boolean;
  required: boolean;
  placeholder: string;
  default: unknown;
  help: string;
}

export interface IntegrationConnection {
  id: number;
  provider: string;
  account_email: string | null;
  status: "connected" | "error" | string;
  last_sync_at: string | null;
  last_sync_error: string | null;
  config: Record<string, unknown>;
}

export interface Integration {
  slug: string;
  title: string;
  description: string;
  auth_type: "oauth" | "credentials";
  supports_push: boolean;
  fields: IntegrationField[];
  connection: IntegrationConnection | null;
}

/** How much of a repeated task a deletion takes: just the chosen day, it and the later ones, or the whole series. */
export type DeleteScope = "one" | "following" | "all";

export interface SyncResult {
  fetched: number;
  created: number;
  updated: number;
  deleted: number;
  skipped: number;
}

export interface ReminderSettings {
  enabled: boolean;
  lead_times: number[];
  daily_digest_enabled: boolean;
  daily_digest_time: string;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  sources: Source[];
  checkin_enabled: boolean;
  checkin_time: string;
  evening_enabled: boolean;
  evening_time: string;
  deadline_enabled: boolean;
}

export interface ReminderHistoryItem {
  id: number;
  kind: string;
  status: string;
  text: string;
  scheduled_for: string;
  sent_at: string | null;
  error: string | null;
}

export interface TelegramStatus {
  linked: boolean;
  username: string | null;
  linked_at: string | null;
  bot_username: string | null;
}

export interface TelegramLink {
  code: string;
  expires_at: string;
  deep_link: string | null;
}

export type AiChatSourceStatus =
  | "pending"     // только что добавлен, ждёт обработки
  | "parsing"     // идёт разбор
  | "ready"       // разбор завершён, данные применены
  | "error";      // не удалось распарсить

export type AiChatSource = {
  id: string;
  url: string;
  host: string;                 // chatgpt.com, claude.ai и т.д.
  spheres: string[];
  notes: string[];
  comment: string;
  status: AiChatSourceStatus;
  error: string | null;         // сообщение, если status === "error"
  added_at: string;             // ISO datetime
  parsed_at: string | null;     // ISO datetime
};
