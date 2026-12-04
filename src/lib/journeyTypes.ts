import type { JourneyUtm, UtmKey } from "./journeyPages";

export type JourneySnapshot = {
  journey_id: string;
  visit_index: number;
  page: string;
  route: string;
  entered_at: string;
  observed_at: string;
  active_ms: number;
  transition_action?: string;
  start_actions?: Record<string, number>;
  utm: JourneyUtm;
  expect_authenticated: boolean;
};

export type JourneyMode = "all" | "individual" | "cohorts";
export type JourneyPatternMode = "exact" | "transition" | "fragment" | "similar";
export type JourneySort = "recent" | "duration_asc" | "duration_desc" | "steps_asc" | "steps_desc";
export type JourneyFilters = JourneyUtm & {
  start_date: string;
  end_date: string;
  timezone: string;
  user_id?: string;
  mode: JourneyMode;
  sort: JourneySort;
  limit: string;
  cohort: "all" | UtmKey;
  pattern_mode?: JourneyPatternMode;
  cursor?: string;
};

type PageVisit = { page: string; route: string; active_ms: number; start_actions?: { action: string; count: number }[] };

export type Journey = {
  id: string;
  user_id: number | null;
  started_at: string;
  ended_at: string;
  duration_ms: number;
  utm: JourneyUtm;
  visits: (PageVisit & { visit_index: number; entered_at: string; transition_action: string | null })[];
};

export type JourneyPattern = {
  cohort: string | null;
  count: number;
  cohort_journeys?: number;
  linked_users?: number;
  guest_journeys?: number;
  users: number;
  share: number;
  first_seen_at: string;
  last_seen_at: string;
  mean_deviation?: number | null;
  max_deviation?: number | null;
  deviations?: { deviation: number; count: number }[];
  visits: (PageVisit & { support?: number | null; first_seen_at: string; last_seen_at: string; transition_actions: { action: string; count: number }[] })[];
};

export type JourneyCoverage = {
  first_recorded_at: string | null;
  period_journeys: number;
  period_linked_journeys: number;
  period_guest_journeys: number;
  period_linked_users: number;
  matched_journeys: number;
  matched_linked_journeys: number;
  matched_guest_journeys: number;
  matched_linked_users: number;
  user_exists: boolean | null;
  user_total_journeys: number | null;
  user_period_journeys: number | null;
};

export type JourneyReport = {
  journeys: Journey[];
  patterns: JourneyPattern[];
  patterns_truncated?: boolean;
  next_cursor?: string | null;
  pattern_mode?: JourneyPatternMode;
  coverage?: JourneyCoverage;
};
