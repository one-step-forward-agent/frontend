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
  utm: JourneyUtm;
  expect_authenticated: boolean;
};

export type JourneyMode = "individual" | "cohorts";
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
};

type PageVisit = { page: string; route: string; active_ms: number };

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
  users: number;
  share: number;
  first_seen_at: string;
  last_seen_at: string;
  visits: (PageVisit & { first_seen_at: string; last_seen_at: string; transition_actions: { action: string; count: number }[] })[];
};

export type JourneyReport = { journeys: Journey[]; patterns: JourneyPattern[]; patterns_truncated?: boolean };
