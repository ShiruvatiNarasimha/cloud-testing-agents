import type {
  Constraints,
  JourneyCategory,
  NetworkCall,
  PersonaId,
  PlanId,
  ScreenSpec,
  Severity,
  TargetPage,
} from "./types";

/* ——— Plans ——— */

export const PLANS: Record<
  PlanId,
  {
    id: PlanId;
    name: string;
    price: number;
    blurb: string;
    maxAgents: number;
    minutes: number;
    projects: number;
    scoutPages: number;
    retention: number;
    features: string[];
  }
> = {
  developer: {
    id: "developer",
    name: "Developer",
    price: 24,
    blurb: "For one engineer testing one app.",
    maxAgents: 10,
    minutes: 300,
    projects: 1,
    scoutPages: 6,
    retention: 7,
    features: [
      "1 staging app",
      "Up to 10 agents per run",
      "300 agent-minutes / month",
      "Steps, screenshots, recordings, logs",
      "Export Playwright tests",
      "7-day evidence retention",
    ],
  },
  team: {
    id: "team",
    name: "Team",
    price: 149,
    blurb: "For product teams shipping every day.",
    maxAgents: 100,
    minutes: 3000,
    projects: 10,
    scoutPages: 12,
    retention: 90,
    features: [
      "10 staging apps",
      "Up to 100 agents per run",
      "3,000 agent-minutes / month",
      "Greptile review hints",
      "CI triggers, schedules, release gates",
      "Unlimited seats, SSO, audit log",
      "90-day evidence retention",
    ],
  },
};

export const TRIAL_DAYS = 14;

/* ——— Infrastructure ——— */

export const REGIONS = {
  "eu-west-1": { label: "Frankfurt", pool: "fra-2", ips: ["18.192.44.101", "18.192.44.102", "3.71.208.17", "3.71.208.18"] },
  "us-east-1": { label: "N. Virginia", pool: "iad-4", ips: ["44.211.18.40", "44.211.18.41", "52.4.190.226", "52.4.190.227"] },
} as const;

export const BROWSERS = {
  chromium: { label: "Chromium", version: "131.0.6778", ua: "HeadlessChrome/131.0.6778.33" },
  firefox: { label: "Firefox", version: "132.0", ua: "Firefox/132.0" },
  webkit: { label: "WebKit", version: "18.2", ua: "Version/18.2 Safari/605.1.15" },
} as const;

export const VIEWPORTS = {
  desktop: { label: "Desktop", size: "1440 × 900" },
  tablet: { label: "Tablet", size: "834 × 1194" },
  mobile: { label: "Mobile", size: "390 × 844" },
} as const;

export const LOCALES = [
  { id: "en-US", label: "English (US)" },
  { id: "en-GB", label: "English (UK)" },
  { id: "de-DE", label: "Deutsch" },
  { id: "fr-FR", label: "Français" },
  { id: "ja-JP", label: "日本語" },
  { id: "pt-BR", label: "Português (BR)" },
  { id: "ar-SA", label: "العربية" },
];

export const DEFAULT_CONSTRAINTS: Constraints = {
  environment: "staging",
  allowPaths: ["/*"],
  blockPaths: ["/admin/*", "/logout", "/settings/danger"],
  noDelete: true,
  noEmail: true,
  payments: "sandbox",
  protectOwner: true,
  cleanup: true,
  maxRps: 10,
  maxMinutes: 15,
  budgetMinutes: 60,
  browsers: ["chromium", "webkit"],
  viewports: ["desktop", "mobile"],
  locales: ["en-US", "de-DE", "ja-JP"],
  network: "slow-3g",
  window: "anytime",
};

/* ——— Personas: how an agent behaves on its journey ——— */

export const PERSONAS: Record<PersonaId, { label: string; short: string; body: string }> = {
  happy: { label: "Main path", short: "main path", body: "Follows the journey the way it was designed." },
  missing: { label: "Missing inputs", short: "missing inputs", body: "Leaves required fields empty and submits anyway." },
  impatient: { label: "Impatient", short: "impatient", body: "Double-clicks, refreshes mid-request, doesn't wait." },
  back: { label: "Back button", short: "back button", body: "Navigates back and forward in the middle of flows." },
  mobile: { label: "Mobile", short: "mobile", body: "Small viewport, touch input, Safari." },
  keyboard: { label: "Keyboard only", short: "keyboard", body: "Tab, Enter and Escape. Never touches the mouse." },
  locale: { label: "Locale", short: "locale", body: "Non-English locale, IME input, local currency." },
  slow: { label: "Slow network", short: "slow 3G", body: "Throttled network, retries when nothing happens." },
};

export const PERSONA_ORDER: PersonaId[] = ["happy", "missing", "impatient", "back", "mobile", "keyboard", "locale", "slow"];

/* ——— Pages a scout can discover on the customer's app ——— */

export const SITE_PAGES: { route: string; title: string; page: TargetPage; links: number; forms: number; controls: number }[] = [
  { route: "/", title: "Home", page: "landing", links: 24, forms: 0, controls: 9 },
  { route: "/login", title: "Log in", page: "login", links: 4, forms: 1, controls: 5 },
  { route: "/signup", title: "Create your workspace", page: "signup", links: 3, forms: 1, controls: 6 },
  { route: "/acme", title: "Home · Acme", page: "dashboard", links: 31, forms: 0, controls: 22 },
  { route: "/settings/members", title: "Members", page: "members", links: 18, forms: 1, controls: 27 },
  { route: "/settings/billing", title: "Billing", page: "billing", links: 14, forms: 2, controls: 19 },
  { route: "/acme/projects", title: "Projects", page: "projects", links: 29, forms: 1, controls: 34 },
  { route: "/settings/workspace", title: "Workspace settings", page: "settings", links: 12, forms: 1, controls: 11 },
  { route: "/search", title: "Search", page: "search", links: 21, forms: 1, controls: 16 },
  { route: "/onboarding", title: "Welcome", page: "onboarding", links: 2, forms: 1, controls: 8 },
  { route: "/acme/issue/HLX-482", title: "HLX-482", page: "issue", links: 17, forms: 1, controls: 14 },
  { route: "/settings/billing/checkout", title: "Checkout", page: "checkout", links: 3, forms: 1, controls: 12 },
];

/* ——— Journeys ——— */

type StepT = {
  action: string;
  detail?: string;
  screen: ScreenSpec;
  assertion?: string;
  net?: Omit<NetworkCall, "at">[];
  log?: string;
};

export type JourneyTemplate = {
  id: string;
  name: string;
  goal: string;
  route: string;
  category: JourneyCategory;
  priority: "critical" | "high" | "normal";
  pages: TargetPage[]; // suggested when any of these pages were scouted
  needsAuth: boolean;
  steps: StepT[];
};

const doc = (url: string, ms = 180): Omit<NetworkCall, "at"> => ({ method: "GET", url, status: 200, ms, size: "18.4 kB", type: "document" });
const api = (method: string, url: string, status = 200, ms = 120, size = "1.2 kB"): Omit<NetworkCall, "at"> => ({ method, url, status, ms, size, type: "fetch" });

export const JOURNEYS: JourneyTemplate[] = [
  {
    id: "signup",
    name: "Sign up and create a workspace",
    goal: "A new visitor creates an account and lands in their first workspace.",
    route: "/signup",
    category: "auth",
    priority: "critical",
    pages: ["signup", "landing"],
    needsAuth: false,
    steps: [
      { action: "Open /signup", screen: { page: "signup", cursor: { x: 50, y: 30 } }, net: [doc("/signup")], assertion: "Page responds 200" },
      { action: "Type work email", detail: "qa+{agent}@inbox.feena.dev", screen: { page: "signup", fields: { email: "qa+{agent}@inbox.feena.dev" }, cursor: { x: 46, y: 37.5 } } },
      { action: "Type a 14-character password", screen: { page: "signup", fields: { email: "qa+{agent}@inbox.feena.dev", password: "••••••••••••••" }, cursor: { x: 46, y: 45.5 } } },
      { action: "Name the workspace", detail: "“Feena QA {agent}”", screen: { page: "signup", fields: { email: "qa+{agent}@inbox.feena.dev", password: "••••••••••••••", workspace: "Feena QA {agent}" }, cursor: { x: 46, y: 53.5 } } },
      { action: "Click “Continue”", screen: { page: "signup", fields: { email: "qa+{agent}@inbox.feena.dev", password: "••••••••••••••", workspace: "Feena QA {agent}" }, loading: true, cursor: { x: 50, y: 61.5 }, click: true }, net: [api("POST", "/api/auth/signup", 201, 412, "0.6 kB")] },
      { action: "Land on /onboarding", screen: { page: "onboarding", cursor: { x: 40, y: 50 } }, net: [doc("/onboarding")], assertion: "URL is /onboarding" },
      { action: "Pick “Bug tracking” and continue", screen: { page: "onboarding", fields: { choice: "1" }, cursor: { x: 61, y: 74 }, click: true }, net: [api("PATCH", "/api/workspaces/current", 200, 96)] },
      { action: "Workspace home renders", screen: { page: "dashboard", cursor: { x: 55, y: 40 } }, net: [doc("/acme"), api("GET", "/api/dashboard/summary", 200, 188, "4.8 kB")], assertion: "Heading “Good morning” visible" },
    ],
  },
  {
    id: "login",
    name: "Log in and reset a password",
    goal: "An existing user signs in, then recovers access with “Forgot password”.",
    route: "/login",
    category: "auth",
    priority: "high",
    pages: ["login"],
    needsAuth: true,
    steps: [
      { action: "Open /login", screen: { page: "login", cursor: { x: 50, y: 30 } }, net: [doc("/login")], assertion: "Page responds 200" },
      { action: "Type email for test account", detail: "{account}", screen: { page: "login", fields: { email: "{account}" }, cursor: { x: 46, y: 40.5 } } },
      { action: "Type password", screen: { page: "login", fields: { email: "{account}", password: "••••••••••••" }, cursor: { x: 46, y: 49 } } },
      { action: "Click “Sign in”", screen: { page: "login", fields: { email: "{account}", password: "••••••••••••" }, loading: true, cursor: { x: 50, y: 57.5 }, click: true }, net: [api("POST", "/api/auth/session", 200, 238, "0.4 kB")] },
      { action: "Land on workspace home", screen: { page: "dashboard", cursor: { x: 60, y: 35 } }, net: [doc("/acme")], assertion: "Session cookie set, dashboard visible" },
      { action: "Sign out and click “Forgot password?”", screen: { page: "login", fields: { email: "{account}" }, cursor: { x: 50, y: 65 }, click: true } },
      { action: "Request a reset link", screen: { page: "login", fields: { email: "{account}" }, toast: { kind: "success", text: "Check your inbox for a reset link" }, cursor: { x: 50, y: 57.5 } }, net: [api("POST", "/api/auth/password/reset", 202, 154)], log: "Reset email received in Feena inbox after 3.8s" },
      { action: "Open reset link and set a new password", screen: { page: "login", toast: { kind: "success", text: "Password updated. Signed in." }, cursor: { x: 50, y: 50 } }, net: [api("POST", "/api/auth/password", 200, 201)], assertion: "Signed in with new password" },
    ],
  },
  {
    id: "invite",
    name: "Invite a teammate",
    goal: "An admin invites a teammate by email and the seat count updates.",
    route: "/settings/members",
    category: "team",
    priority: "critical",
    pages: ["members"],
    needsAuth: true,
    steps: [
      { action: "Open Settings → Members", screen: { page: "members", cursor: { x: 40, y: 30 } }, net: [doc("/settings/members"), api("GET", "/api/members", 200, 142, "3.1 kB")], assertion: "12 of 15 seats used" },
      { action: "Click “Invite”", screen: { page: "members", modal: "invite", cursor: { x: 94, y: 13 }, click: true } },
      { action: "Type teammate email", detail: "sam+{agent}@inbox.feena.dev", screen: { page: "members", modal: "invite", fields: { email: "sam+{agent}@inbox.feena.dev" }, cursor: { x: 52, y: 44 } } },
      { action: "Choose role “Member”", screen: { page: "members", modal: "invite", fields: { email: "sam+{agent}@inbox.feena.dev", role: "Member" }, cursor: { x: 52, y: 54 }, click: true } },
      { action: "Click “Send invite”", screen: { page: "members", modal: "invite", fields: { email: "sam+{agent}@inbox.feena.dev", role: "Member" }, loading: true, cursor: { x: 61, y: 66 }, click: true }, net: [api("POST", "/api/invites", 201, 318, "0.5 kB")] },
      { action: "Invite appears in the list", screen: { page: "members", bug: "invited-row", toast: { kind: "success", text: "Invitation sent to sam@…" }, cursor: { x: 50, y: 70 } }, assertion: "Seat count 13 of 15", log: "Invite email received in Feena inbox after 2.1s" },
    ],
  },
  {
    id: "upgrade",
    name: "Upgrade to a paid plan",
    goal: "An owner upgrades from Team to Business and pays once.",
    route: "/settings/billing",
    category: "billing",
    priority: "critical",
    pages: ["billing", "checkout"],
    needsAuth: true,
    steps: [
      { action: "Open Settings → Billing", screen: { page: "billing", cursor: { x: 50, y: 30 } }, net: [doc("/settings/billing"), api("GET", "/api/billing/plans", 200, 84, "2.2 kB")], assertion: "Current plan: Team" },
      { action: "Click “Upgrade” on Business", screen: { page: "billing", cursor: { x: 85, y: 34 }, click: true } },
      { action: "Review proration", detail: "$192.00 due today", screen: { page: "billing", modal: "upgrade", cursor: { x: 50, y: 45 } }, net: [api("GET", "/api/billing/preview?plan=business", 200, 211)] },
      { action: "Pay with sandbox card 4242", detail: "Stripe test mode", screen: { page: "billing", modal: "upgrade", fields: { card: "4242" }, cursor: { x: 50, y: 50 } } },
      { action: "Click “Confirm upgrade”", screen: { page: "billing", modal: "upgrade", fields: { card: "4242" }, loading: true, cursor: { x: 61, y: 69 }, click: true }, net: [api("POST", "/api/billing/subscriptions", 201, 642, "1.8 kB")] },
      { action: "Plan shows Business", screen: { page: "billing", fields: { plan: "business" }, toast: { kind: "success", text: "You're on Business" }, cursor: { x: 84, y: 28 } }, net: [api("GET", "/api/billing/subscriptions", 200, 92)], assertion: "Exactly one active subscription" },
    ],
  },
  {
    id: "downgrade",
    name: "Downgrade to Starter",
    goal: "An owner downgrades and the next invoice reflects the new plan.",
    route: "/settings/billing",
    category: "billing",
    priority: "high",
    pages: ["billing"],
    needsAuth: true,
    steps: [
      { action: "Open Settings → Billing", screen: { page: "billing", cursor: { x: 50, y: 30 } }, net: [doc("/settings/billing"), api("GET", "/api/billing/plans", 200, 84, "2.2 kB")] },
      { action: "Select Starter plan", screen: { page: "billing", cursor: { x: 33, y: 34 }, click: true } },
      { action: "Read downgrade warning", detail: "“7 members will become read-only”", screen: { page: "billing", modal: "downgrade", cursor: { x: 50, y: 48 } } },
      { action: "Click “Confirm downgrade”", screen: { page: "billing", modal: "downgrade", loading: true, cursor: { x: 62, y: 68 }, click: true }, net: [api("POST", "/api/billing/plan", 200, 212)] },
      { action: "Check upcoming invoice", screen: { page: "billing", fields: { plan: "starter" }, cursor: { x: 50, y: 70 } }, net: [api("GET", "/api/invoice/upcoming", 200, 131)], assertion: "Upcoming invoice is $0.00" },
    ],
  },
  {
    id: "project",
    name: "Create a project",
    goal: "A member creates a project and sees it in the list.",
    route: "/acme/projects",
    category: "core",
    priority: "high",
    pages: ["projects", "dashboard"],
    needsAuth: true,
    steps: [
      { action: "Open Projects", screen: { page: "projects", cursor: { x: 50, y: 35 } }, net: [doc("/acme/projects"), api("GET", "/api/projects?archived=false", 200, 164, "6.4 kB")] },
      { action: "Click “New project”", screen: { page: "projects", modal: "new-project", cursor: { x: 93, y: 13 }, click: true } },
      { action: "Name it “Feena smoke {agent}”", screen: { page: "projects", modal: "new-project", fields: { name: "Feena smoke {agent}" }, cursor: { x: 50, y: 44 } } },
      { action: "Pick team “Platform”", screen: { page: "projects", modal: "new-project", fields: { name: "Feena smoke {agent}", team: "Platform" }, cursor: { x: 50, y: 54 }, click: true } },
      { action: "Click “Create project”", screen: { page: "projects", modal: "new-project", fields: { name: "Feena smoke {agent}", team: "Platform" }, loading: true, cursor: { x: 61, y: 66 }, click: true }, net: [api("POST", "/api/projects", 201, 274)] },
      { action: "Project appears first in the list", screen: { page: "projects", bug: "new-project-row", toast: { kind: "success", text: "Project created" }, cursor: { x: 40, y: 28 } }, assertion: "Row “Feena smoke {agent}” visible" },
    ],
  },
  {
    id: "search",
    name: "Search and filter issues",
    goal: "A user searches, filters by status, and opens a result.",
    route: "/search",
    category: "search",
    priority: "normal",
    pages: ["search", "dashboard"],
    needsAuth: true,
    steps: [
      { action: "Press ⌘K to open search", screen: { page: "search", cursor: { x: 50, y: 14 } }, net: [doc("/search")] },
      { action: "Type “calendar”", screen: { page: "search", query: "calendar", cursor: { x: 45, y: 14 } }, net: [api("GET", "/api/search?q=calendar", 200, 143, "3.9 kB")], assertion: "4 results" },
      { action: "Filter Status: Open", screen: { page: "search", query: "calendar", fields: { status: "Open" }, cursor: { x: 25, y: 19.5 }, click: true }, net: [api("GET", "/api/search?q=calendar&status=open", 200, 118, "2.7 kB")] },
      { action: "Clear the status filter", screen: { page: "search", query: "calendar", cursor: { x: 28.5, y: 19.5 }, click: true }, net: [api("GET", "/api/search?q=calendar", 200, 121, "3.9 kB")] },
      { action: "Open HLX-482", screen: { page: "issue", cursor: { x: 40, y: 20 } }, net: [doc("/acme/issue/HLX-482")], assertion: "Issue page renders" },
    ],
  },
  {
    id: "settings",
    name: "Edit workspace settings",
    goal: "An admin changes the timezone and it persists after reload.",
    route: "/settings/workspace",
    category: "settings",
    priority: "normal",
    pages: ["settings"],
    needsAuth: true,
    steps: [
      { action: "Open Settings → Workspace", screen: { page: "settings", cursor: { x: 40, y: 30 } }, net: [doc("/settings/workspace"), api("GET", "/api/workspaces/current", 200, 77)] },
      { action: "Change timezone to Europe/Berlin", screen: { page: "settings", fields: { tz: "Europe/Berlin" }, cursor: { x: 34, y: 45 }, click: true } },
      { action: "Click “Save changes”", screen: { page: "settings", fields: { tz: "Europe/Berlin" }, loading: true, cursor: { x: 25.5, y: 65 }, click: true }, net: [api("PATCH", "/api/workspaces/current", 200, 133)] },
      { action: "See “Saved” confirmation", screen: { page: "settings", fields: { tz: "Europe/Berlin" }, toast: { kind: "success", text: "Changes saved" }, cursor: { x: 40, y: 60 } } },
      { action: "Reload the page", screen: { page: "settings", fields: { tz: "Europe/Berlin" }, cursor: { x: 40, y: 47 } }, net: [doc("/settings/workspace"), api("GET", "/api/workspaces/current", 200, 81)], assertion: "Timezone still Europe/Berlin" },
    ],
  },
  {
    id: "onboarding",
    name: "Finish onboarding",
    goal: "A new user completes every onboarding step and reaches the app.",
    route: "/onboarding",
    category: "onboarding",
    priority: "high",
    pages: ["onboarding", "signup"],
    needsAuth: true,
    steps: [
      { action: "Open /onboarding", screen: { page: "onboarding", cursor: { x: 50, y: 30 } }, net: [doc("/onboarding")] },
      { action: "Pick “Sprint planning”", screen: { page: "onboarding", fields: { choice: "2" }, cursor: { x: 37, y: 51 }, click: true } },
      { action: "Click “Continue”", screen: { page: "onboarding", fields: { choice: "2", step: "3" }, cursor: { x: 61, y: 74 }, click: true }, net: [api("PATCH", "/api/onboarding", 200, 104)] },
      { action: "Skip “Invite your team”", screen: { page: "onboarding", fields: { choice: "2", step: "4" }, cursor: { x: 45, y: 74 }, click: true } },
      { action: "Reach workspace home", screen: { page: "dashboard", cursor: { x: 50, y: 40 } }, net: [doc("/acme")], assertion: "Onboarding marked complete" },
    ],
  },
  {
    id: "comment",
    name: "Comment on an issue",
    goal: "A member posts a comment on an issue and it shows once.",
    route: "/acme/issue/HLX-482",
    category: "core",
    priority: "normal",
    pages: ["issue", "projects"],
    needsAuth: true,
    steps: [
      { action: "Open HLX-482", screen: { page: "issue", cursor: { x: 40, y: 25 } }, net: [doc("/acme/issue/HLX-482"), api("GET", "/api/issues/HLX-482/comments", 200, 101, "2.0 kB")] },
      { action: "Type a comment", detail: "“Verified on staging by {agent}.”", screen: { page: "issue", fields: { comment: "Verified on staging by {agent}." }, cursor: { x: 40, y: 85 } } },
      { action: "Click “Comment”", screen: { page: "issue", fields: { comment: "Verified on staging by {agent}." }, loading: true, cursor: { x: 69, y: 92 }, click: true }, net: [api("POST", "/api/issues/HLX-482/comments", 201, 220)] },
      { action: "Comment appears in thread", screen: { page: "issue", bug: "comment-posted", cursor: { x: 40, y: 70 } }, assertion: "Exactly one new comment" },
    ],
  },
];

export const journeyById = (id: string) => JOURNEYS.find((j) => j.id === id);

/* ——— Persona variations (non-failing extra checks) ——— */

export const PERSONA_PROBES: Partial<Record<PersonaId, (page: TargetPage) => StepT>> = {
  missing: (page) => ({
    action: "Submit with a required field empty",
    screen: { page, error: "This field is required", cursor: { x: 50, y: 58 }, click: true },
    assertion: "Inline error shown",
  }),
  impatient: (page) => ({
    action: "Double-click the primary button",
    screen: { page, loading: true, cursor: { x: 50, y: 58 }, click: true },
    assertion: "Only one request sent",
  }),
  back: (page) => ({
    action: "Press Back mid-flow, then Forward",
    screen: { page, cursor: { x: 8, y: 6 }, click: true },
    assertion: "Form state restored",
  }),
  keyboard: (page) => ({
    action: "Complete the form with Tab and Enter",
    screen: { page, cursor: { x: 50, y: 50 } },
    assertion: "Focus order follows layout",
  }),
  mobile: (page) => ({
    action: "Scroll to the primary action at 390 × 844",
    screen: { page, mobile: true, cursor: { x: 50, y: 70 } },
    assertion: "Primary action reachable",
  }),
  locale: (page) => ({
    action: "Switch locale to de-DE",
    screen: { page, locale: "de-DE", cursor: { x: 50, y: 40 } },
    assertion: "Dates and numbers localized",
  }),
  slow: (page) => ({
    action: "Throttle to Slow 3G and wait for load",
    screen: { page, loading: true, cursor: { x: 50, y: 50 } },
    assertion: "Loading state visible within 1s",
  }),
};

/* ——— Bugs agents can find in the app under test ——— */

export type BugTemplate = {
  id: string;
  journey: string;
  personas: PersonaId[];
  chance: number;
  severity: Severity;
  kind: "Functional" | "Adversarial" | "Localization" | "Accessibility" | "Responsive" | "Data integrity" | "Security";
  title: string;
  summary: string;
  expected: string;
  actual: string;
  /* steps of the journey to keep before the failure */
  keep: number;
  fail: StepT[];
  console: string[];
  network: Omit<NetworkCall, "at">[];
  test: { name: string; body: string };
};

export const BUGS: BugTemplate[] = [
  {
    id: "double-sub",
    journey: "upgrade",
    personas: ["impatient"],
    chance: 0.95,
    severity: "P0",
    kind: "Adversarial",
    title: "Double-clicking “Confirm upgrade” creates two subscriptions",
    summary:
      "Two clicks on “Confirm upgrade” within 300ms send two POST /api/billing/subscriptions requests. Both return 201 and the workspace ends up with two active Business subscriptions, charged $192.00 twice.",
    expected: "The button disables after the first click and exactly one subscription is created.",
    actual: "Two subscriptions are created (sub_1Q8x…, sub_1Q8y…) and the card is charged twice.",
    keep: 4,
    fail: [
      { action: "Double-click “Confirm upgrade”", detail: "2 clicks, 140ms apart", screen: { page: "billing", modal: "upgrade", fields: { card: "4242" }, loading: true, cursor: { x: 61, y: 69 }, click: true } },
      { action: "Billing shows two active subscriptions", screen: { page: "billing", bug: "double-sub", fields: { plan: "business" }, highlight: { x: 19.5, y: 39.5, w: 78.5, h: 21 }, cursor: { x: 60, y: 52 } }, assertion: "Exactly one active subscription" },
    ],
    console: ["Warning: Each child in a list should have a unique \"key\" prop. Check the render method of `SubscriptionList`."],
    network: [
      { method: "POST", url: "/api/billing/subscriptions", status: 201, ms: 588, size: "1.8 kB", type: "fetch", flagged: true, note: "first click" },
      { method: "POST", url: "/api/billing/subscriptions", status: 201, ms: 604, size: "1.8 kB", type: "fetch", flagged: true, note: "second click, 140ms later" },
      { method: "GET", url: "/api/billing/subscriptions", status: 200, ms: 97, size: "3.4 kB", type: "fetch", flagged: true, note: "2 active" },
    ],
    test: {
      name: "upgrade creates exactly one subscription on double-click",
      body: `  await page.goto('/settings/billing');
  await page.getByRole('button', { name: 'Upgrade' }).nth(1).click();
  await page.getByLabel('Card number').fill('4242 4242 4242 4242');

  const confirm = page.getByRole('button', { name: 'Confirm upgrade' });
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/api/billing/subscriptions')) requests.push(r.url());
  });
  await confirm.dblclick();

  await expect(page.getByText("You're on Business")).toBeVisible();
  expect(requests).toHaveLength(1);
  await expect(page.getByTestId('active-subscription')).toHaveCount(1);`,
    },
  },
  {
    id: "currency",
    journey: "upgrade",
    personas: ["locale"],
    chance: 0.85,
    severity: "P2",
    kind: "Localization",
    title: "Prices stay in USD after switching to Deutsch",
    summary:
      "With the browser locale set to de-DE, plan prices on Billing still render as “$24” and the upgrade modal shows “$192.00”. Dates and labels are translated, so the currency formatter is ignoring the locale.",
    expected: "Prices render as “24 €” / “192,00 €” for a workspace billed in EUR with locale de-DE.",
    actual: "Prices render as “$24” and “$192.00”.",
    keep: 1,
    fail: [
      { action: "Switch locale to de-DE", screen: { page: "billing", locale: "de-DE", cursor: { x: 50, y: 30 } } },
      { action: "Read plan prices", screen: { page: "billing", locale: "de-DE", bug: "currency", highlight: { x: 19.5, y: 18, w: 78.5, h: 20 }, cursor: { x: 58, y: 27 } }, assertion: "Prices formatted for de-DE in EUR" },
    ],
    console: [],
    network: [{ method: "GET", url: "/api/billing/plans?locale=de-DE", status: 200, ms: 88, size: "2.2 kB", type: "fetch", flagged: true, note: "currency: \"usd\"" }],
    test: {
      name: "billing prices are localized for de-DE",
      body: `  await page.goto('/settings/billing');
  const plans = page.getByTestId('plan-card');
  await expect(plans.nth(1)).toContainText('24 €');
  await expect(plans.nth(1)).not.toContainText('$');`,
    },
  },
  {
    id: "seats-stuck",
    journey: "downgrade",
    personas: ["happy", "back"],
    chance: 0.9,
    severity: "P1",
    kind: "Data integrity",
    title: "Downgrading to Starter keeps billing 12 seats",
    summary:
      "After confirming the downgrade to Starter, the plan label updates but GET /api/invoice/upcoming still returns 28800 ($288.00) for 12 seats. The seat quantity on the subscription item is never reset.",
    expected: "Upcoming invoice is $0.00 after downgrading to Starter.",
    actual: "Upcoming invoice is $288.00 (12 seats × $24).",
    keep: 4,
    fail: [
      { action: "Check upcoming invoice", screen: { page: "billing", fields: { plan: "starter" }, bug: "seats-stuck", highlight: { x: 19.5, y: 12.5, w: 30, h: 4.5 }, cursor: { x: 36, y: 15 } }, assertion: "Upcoming invoice is $0.00" },
    ],
    console: [],
    network: [
      { method: "POST", url: "/api/billing/plan", status: 200, ms: 212, size: "0.8 kB", type: "fetch" },
      { method: "GET", url: "/api/invoice/upcoming", status: 200, ms: 131, size: "0.9 kB", type: "fetch", flagged: true, note: "amount_due: 28800, expected 0" },
    ],
    test: {
      name: "downgrading to Starter zeroes the upcoming invoice",
      body: `  await page.goto('/settings/billing');
  await page.getByTestId('plan-card').filter({ hasText: 'Starter' }).click();
  await page.getByRole('button', { name: 'Confirm downgrade' }).click();

  const res = await page.waitForResponse('**/api/invoice/upcoming');
  expect((await res.json()).amount_due).toBe(0);
  await expect(page.getByText('Next invoice $0.00')).toBeVisible();`,
    },
  },
  {
    id: "invite-blank",
    journey: "invite",
    personas: ["missing"],
    chance: 0.92,
    severity: "P1",
    kind: "Functional",
    title: "Invite form accepts an empty email and uses up a seat",
    summary:
      "Submitting the invite modal with the email field empty returns 201 from POST /api/invites. A member row with no name or email is added and the seat counter moves from 12 to 13 of 15.",
    expected: "Inline validation blocks the submit and no seat is consumed.",
    actual: "A blank member is created and counts against the seat limit.",
    keep: 2,
    fail: [
      { action: "Leave email empty and click “Send invite”", screen: { page: "members", modal: "invite", fields: { role: "Member" }, cursor: { x: 61, y: 66 }, click: true } },
      { action: "Blank member added to the list", screen: { page: "members", bug: "invite-blank", highlight: { x: 19.5, y: 66.5, w: 78.5, h: 7 }, cursor: { x: 45, y: 70 } }, assertion: "Submit blocked with a validation error" },
    ],
    console: ["TypeError: Cannot read properties of undefined (reading 'split')\n    at initials (members-table.tsx:41:22)"],
    network: [{ method: "POST", url: "/api/invites", status: 201, ms: 296, size: "0.5 kB", type: "fetch", flagged: true, note: "body: {\"email\":\"\",\"role\":\"member\"}" }],
    test: {
      name: "invite requires an email address",
      body: `  await page.goto('/settings/members');
  await expect(page.getByText('12 of 15 seats used')).toBeVisible();
  await page.getByRole('button', { name: 'Invite' }).click();
  await page.getByRole('button', { name: 'Send invite' }).click();

  await expect(page.getByText('Enter an email address')).toBeVisible();
  await expect(page.getByText('12 of 15 seats used')).toBeVisible();`,
    },
  },
  {
    id: "invite-dup",
    journey: "invite",
    personas: ["impatient", "slow"],
    chance: 0.8,
    severity: "P2",
    kind: "Adversarial",
    title: "Double-clicking “Send invite” invites the same person twice",
    summary:
      "Two quick clicks on “Send invite” create two pending invites for the same address and two seats are reserved. The teammate also receives two emails with different tokens.",
    expected: "One invite per address. Repeat submits are ignored or deduplicated server-side.",
    actual: "Two invite rows for sam@… and seat count jumps from 12 to 14.",
    keep: 4,
    fail: [
      { action: "Double-click “Send invite”", detail: "2 clicks, 90ms apart", screen: { page: "members", modal: "invite", fields: { email: "sam+{agent}@inbox.feena.dev", role: "Member" }, loading: true, cursor: { x: 61, y: 66 }, click: true } },
      { action: "Two identical invites listed", screen: { page: "members", bug: "invite-dup", highlight: { x: 19.5, y: 66.5, w: 78.5, h: 14 }, cursor: { x: 50, y: 73 } }, assertion: "One invite per address" },
    ],
    console: [],
    network: [
      { method: "POST", url: "/api/invites", status: 201, ms: 302, size: "0.5 kB", type: "fetch", flagged: true, note: "first click" },
      { method: "POST", url: "/api/invites", status: 201, ms: 311, size: "0.5 kB", type: "fetch", flagged: true, note: "second click, 90ms later" },
    ],
    test: {
      name: "double-clicking send invite creates one invite",
      body: `  await page.goto('/settings/members');
  await page.getByRole('button', { name: 'Invite' }).click();
  await page.getByLabel('Email').fill('sam@example.com');
  await page.getByRole('button', { name: 'Send invite' }).dblclick();

  await expect(page.getByRole('row', { name: /sam@example.com/ })).toHaveCount(1);
  await expect(page.getByText('13 of 15 seats used')).toBeVisible();`,
    },
  },
  {
    id: "signup-stuck",
    journey: "signup",
    personas: ["missing"],
    chance: 0.9,
    severity: "P1",
    kind: "Functional",
    title: "Signup spinner never stops when the password is empty",
    summary:
      "Submitting the signup form without a password returns 422 with a validation message, but the client never reads the error. “Continue” keeps spinning and no message is shown. Reloading is the only way out.",
    expected: "The 422 message “Password must be at least 12 characters” is shown under the field.",
    actual: "Infinite spinner, no message. The 422 response body is ignored.",
    keep: 2,
    fail: [
      { action: "Leave password empty and click “Continue”", screen: { page: "signup", fields: { email: "qa+{agent}@inbox.feena.dev", workspace: "Feena QA {agent}" }, loading: true, cursor: { x: 50, y: 61.5 }, click: true } },
      { action: "Wait 15s for a response", screen: { page: "signup", fields: { email: "qa+{agent}@inbox.feena.dev", workspace: "Feena QA {agent}" }, loading: true, highlight: { x: 33, y: 58.5, w: 34, h: 7.5 }, cursor: { x: 56, y: 70 } }, assertion: "Validation error visible within 5s" },
    ],
    console: ["Uncaught (in promise) SyntaxError: Unexpected token 'P', \"Password m\"... is not valid JSON\n    at signup-form.tsx:88:31"],
    network: [{ method: "POST", url: "/api/auth/signup", status: 422, ms: 188, size: "0.1 kB", type: "fetch", flagged: true, note: "text/plain: Password must be at least 12 characters" }],
    test: {
      name: "signup shows an error when the password is missing",
      body: `  await page.goto('/signup');
  await page.getByLabel('Work email').fill('qa@example.com');
  await page.getByLabel('Workspace name').fill('Feena QA');
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(page.getByText('Password must be at least 12 characters')).toBeVisible({ timeout: 5_000 });
  await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled();`,
    },
  },
  {
    id: "reset-reuse",
    journey: "login",
    personas: ["back"],
    chance: 0.75,
    severity: "P1",
    kind: "Security",
    title: "Password reset link still works after it has been used",
    summary:
      "After resetting the password, pressing Back returns to the reset page and submitting again succeeds with 200. The token is not invalidated on first use, so a leaked link stays valid for 24 hours.",
    expected: "A used reset token returns 410 and the page asks the user to request a new link.",
    actual: "The same token resets the password a second time.",
    keep: 8,
    fail: [
      { action: "Press Back to the reset page", screen: { page: "login", fields: { reset: "1" }, cursor: { x: 8, y: 6 }, click: true } },
      { action: "Submit a different password with the same link", screen: { page: "login", toast: { kind: "success", text: "Password updated. Signed in." }, highlight: { x: 32.5, y: 86, w: 35, h: 9 }, cursor: { x: 50, y: 58 }, click: true }, assertion: "Used token rejected with 410" },
    ],
    console: [],
    network: [
      { method: "POST", url: "/api/auth/password", status: 200, ms: 201, size: "0.2 kB", type: "fetch", note: "first use" },
      { method: "POST", url: "/api/auth/password", status: 200, ms: 194, size: "0.2 kB", type: "fetch", flagged: true, note: "same token, expected 410" },
    ],
    test: {
      name: "reset token cannot be used twice",
      body: `  const link = await inbox.latestLink({ to: account.email, subject: /reset/i });
  await page.goto(link);
  await page.getByLabel('New password').fill('first-new-password-1');
  await page.getByRole('button', { name: 'Set password' }).click();
  await expect(page).toHaveURL(/\\/acme/);

  await page.goto(link);
  await page.getByLabel('New password').fill('second-new-password-2');
  await page.getByRole('button', { name: 'Set password' }).click();
  await expect(page.getByText('This link has already been used')).toBeVisible();`,
    },
  },
  {
    id: "focus-trap",
    journey: "project",
    personas: ["keyboard"],
    chance: 0.85,
    severity: "P2",
    kind: "Accessibility",
    title: "Escape doesn't close “New project” and focus escapes the modal",
    summary:
      "With the “New project” modal open, Escape does nothing and Tab moves focus to the sidebar links behind the overlay. Keyboard and screen-reader users can't dismiss the dialog. WCAG 2.1.2 and 2.4.3.",
    expected: "Escape closes the modal and focus stays inside it while it is open.",
    actual: "Escape is ignored. After 4 Tabs focus lands on “Billing” in the sidebar behind the overlay.",
    keep: 2,
    fail: [
      { action: "Press Escape", screen: { page: "projects", modal: "new-project", cursor: { x: 50, y: 50 } } },
      { action: "Press Tab 4 times", detail: "focus lands on sidebar “Billing”", screen: { page: "projects", modal: "new-project", bug: "focus-trap", highlight: { x: 1, y: 37.5, w: 16, h: 5 }, cursor: { x: 9, y: 40 } }, assertion: "Focus stays inside the dialog" },
    ],
    console: [],
    network: [],
    test: {
      name: "new project modal traps focus and closes on Escape",
      body: `  await page.goto('/acme/projects');
  await page.getByRole('button', { name: 'New project' }).click();
  const dialog = page.getByRole('dialog', { name: 'New project' });
  await expect(dialog).toBeVisible();

  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  await expect(dialog.locator(':focus')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();`,
    },
  },
  {
    id: "search-500",
    journey: "search",
    personas: ["missing", "back"],
    chance: 0.8,
    severity: "P1",
    kind: "Functional",
    title: "Clearing the status filter returns a 500 and an empty list",
    summary:
      "Removing the “Status: Open” chip sends GET /api/search?q=calendar&status= with an empty status. The API returns 500 and the results list goes blank with no error state.",
    expected: "Clearing the filter shows all 4 results for “calendar”.",
    actual: "Empty list, no message. API responds 500 Internal Server Error.",
    keep: 3,
    fail: [
      { action: "Clear the status filter", screen: { page: "search", query: "calendar", bug: "search-500", highlight: { x: 19.5, y: 23, w: 78.5, h: 37 }, cursor: { x: 28.5, y: 19.5 }, click: true }, assertion: "4 results shown" },
    ],
    console: ["GET https://{host}/api/search?q=calendar&status= 500 (Internal Server Error)", "Error: invalid input value for enum issue_status: \"\""],
    network: [{ method: "GET", url: "/api/search?q=calendar&status=", status: 500, ms: 63, size: "0.2 kB", type: "fetch", flagged: true, note: "invalid input value for enum issue_status" }],
    test: {
      name: "clearing the status filter shows all results",
      body: `  await page.goto('/search?q=calendar');
  await page.getByRole('button', { name: 'Status: Open' }).click();
  await page.getByRole('button', { name: 'Clear filter' }).click();

  await expect(page.getByTestId('search-result')).toHaveCount(4);`,
    },
  },
  {
    id: "ime-search",
    journey: "search",
    personas: ["locale"],
    chance: 0.75,
    severity: "P2",
    kind: "Localization",
    title: "Japanese IME input submits mid-composition and finds nothing",
    summary:
      "Typing “カレンダー” with a Japanese IME fires a search on every keydown, including Enter used to confirm the composition. The query is sent half-composed (“かれ”) and returns 0 results.",
    expected: "Search waits for compositionend and searches for “カレンダー”.",
    actual: "Searches for “かれ”, shows “No results”.",
    keep: 1,
    fail: [
      { action: "Type “カレンダー” with ja-JP IME", screen: { page: "search", query: "かれ", locale: "ja-JP", bug: "ime-empty", highlight: { x: 19.5, y: 8.5, w: 78.5, h: 8 }, cursor: { x: 45, y: 12.5 } }, assertion: "Results for “カレンダー”" },
    ],
    console: [],
    network: [{ method: "GET", url: "/api/search?q=%E3%81%8B%E3%82%8C", status: 200, ms: 98, size: "0.1 kB", type: "fetch", flagged: true, note: "q=かれ, 0 results" }],
    test: {
      name: "search waits for IME composition to finish",
      body: `  await page.goto('/search');
  const input = page.getByRole('searchbox');
  await input.focus();
  await input.dispatchEvent('compositionstart');
  await input.fill('かれ');
  await input.fill('カレンダー');
  await input.dispatchEvent('compositionend');

  await expect(page.getByTestId('search-result').first()).toContainText('カレンダー');`,
    },
  },
  {
    id: "tz-revert",
    journey: "settings",
    personas: ["happy", "slow"],
    chance: 0.85,
    severity: "P2",
    kind: "Data integrity",
    title: "Workspace timezone reverts after reload",
    summary:
      "Changing the timezone to Europe/Berlin shows “Changes saved” and PATCH returns 200, but the response echoes the old value. After reload the field shows America/Los_Angeles again. Scheduled reports keep the old timezone.",
    expected: "Timezone persists as Europe/Berlin after reload.",
    actual: "Timezone is America/Los_Angeles after reload.",
    keep: 4,
    fail: [
      { action: "Reload the page", screen: { page: "settings", highlight: { x: 19.5, y: 39, w: 47, h: 11 }, cursor: { x: 34, y: 45 } }, assertion: "Timezone still Europe/Berlin" },
    ],
    console: [],
    network: [
      { method: "PATCH", url: "/api/workspaces/current", status: 200, ms: 133, size: "0.4 kB", type: "fetch", flagged: true, note: "response timezone: America/Los_Angeles" },
      { method: "GET", url: "/api/workspaces/current", status: 200, ms: 81, size: "0.4 kB", type: "fetch", flagged: true },
    ],
    test: {
      name: "workspace timezone persists after reload",
      body: `  await page.goto('/settings/workspace');
  await page.getByLabel('Timezone').selectOption('Europe/Berlin');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Changes saved')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Timezone')).toHaveValue('Europe/Berlin');`,
    },
  },
  {
    id: "mobile-hidden",
    journey: "onboarding",
    personas: ["mobile"],
    chance: 0.9,
    severity: "P1",
    kind: "Responsive",
    title: "“Continue” is off-screen at 390px, onboarding can't be finished",
    summary:
      "At 390 × 844 the onboarding card has a fixed height of 720px inside a container with overflow hidden. The “Continue” button sits 96px below the fold and the page can't scroll, so mobile users are stuck on step 2.",
    expected: "“Continue” is visible or reachable by scrolling on a 390px wide screen.",
    actual: "“Continue” is clipped. Page scroll height equals viewport height.",
    keep: 2,
    fail: [
      { action: "Try to scroll to “Continue”", screen: { page: "onboarding", mobile: true, fields: { choice: "2" }, bug: "mobile-hidden", highlight: { x: 30, y: 84, w: 40, h: 14 }, cursor: { x: 50, y: 80 } }, assertion: "Primary action reachable" },
    ],
    console: [],
    network: [],
    test: {
      name: "onboarding continue is reachable on mobile",
      body: `  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/onboarding');
  await page.getByRole('radio', { name: 'Sprint planning' }).click();

  const cont = page.getByRole('button', { name: 'Continue' });
  await cont.scrollIntoViewIfNeeded();
  await expect(cont).toBeInViewport();`,
    },
  },
  {
    id: "dup-comment",
    journey: "comment",
    personas: ["slow", "impatient"],
    chance: 0.85,
    severity: "P2",
    kind: "Adversarial",
    title: "On slow 3G, retrying “Comment” posts the comment twice",
    summary:
      "On Slow 3G the “Comment” button gives no feedback for 2.8s. Clicking again sends a second POST and both comments are stored. There is no idempotency key on the request.",
    expected: "The button shows a pending state and one comment is created.",
    actual: "Two identical comments from the same author, 2.9s apart.",
    keep: 2,
    fail: [
      { action: "Click “Comment”, wait 2s, click again", screen: { page: "issue", fields: { comment: "Verified on staging by {agent}." }, cursor: { x: 69, y: 92 }, click: true } },
      { action: "Two identical comments appear", screen: { page: "issue", bug: "dup-comment", highlight: { x: 19.5, y: 63.5, w: 56, h: 17 }, cursor: { x: 40, y: 72 } }, assertion: "Exactly one new comment" },
    ],
    console: [],
    network: [
      { method: "POST", url: "/api/issues/HLX-482/comments", status: 201, ms: 2840, size: "0.6 kB", type: "fetch", flagged: true, note: "slow 3G" },
      { method: "POST", url: "/api/issues/HLX-482/comments", status: 201, ms: 2710, size: "0.6 kB", type: "fetch", flagged: true, note: "retry, no idempotency key" },
    ],
    test: {
      name: "posting a comment twice on a slow network creates one comment",
      body: `  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 2000, downloadThroughput: 50_000, uploadThroughput: 50_000 });

  await page.goto('/acme/issue/HLX-482');
  const before = await page.getByTestId('comment').count();
  await page.getByPlaceholder('Leave a comment').fill('Verified on staging');
  const post = page.getByRole('button', { name: 'Comment' });
  await post.click();
  await post.click({ trial: false, force: true });

  await expect(page.getByTestId('comment')).toHaveCount(before + 1);`,
    },
  },
];

export const bugById = (id: string) => BUGS.find((b) => b.id === id);

/* Review hints a Greptile review can attach to journeys */
export const GREPTILE_HINTS: { journey: string; pr: string; text: string }[] = [
  { journey: "downgrade", pr: "#2291", text: "PR #2291 changes seat proration in billing/seats.ts. Check plan changes with existing seats." },
  { journey: "invite", pr: "#2288", text: "PR #2288 moves invite validation from the client to the API. Check empty and duplicate emails." },
  { journey: "settings", pr: "#2284", text: "PR #2284 adds a cache in front of GET /api/workspaces/current. Check values persist after save." },
];

export const CATEGORY_LABEL: Record<JourneyCategory, string> = {
  auth: "Auth",
  onboarding: "Onboarding",
  team: "Team",
  billing: "Billing",
  core: "Core",
  search: "Search",
  settings: "Settings",
};
