export type PlanId = "developer" | "team";

export type User = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: number;
  workspaceId: string | null;
};

export type Role = "Owner" | "Admin" | "Member";

export type Member = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "active" | "invited";
  joinedAt: number;
};

export type IntegrationId = "github" | "greptile" | "slack" | "linear" | "jira" | "pagerduty";

export type Integration = { connected: boolean; account?: string; connectedAt?: number };

export type ApiKey = { id: string; name: string; prefix: string; createdAt: number; lastUsedAt?: number; revokedAt?: number };

export type Card = { brand: string; last4: string; exp: string; name: string };

export type Invoice = { id: string; date: number; amount: number; status: "paid" | "open"; period: string };

export type AuditEvent = { id: string; at: number; actor: string; action: string; target?: string };

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  plan: PlanId;
  createdAt: number;
  trialEndsAt: number;
  region: "eu-west-1" | "us-east-1";
  retentionDays: number;
  role?: string;
  teamSize?: string;
  members: Member[];
  integrations: Partial<Record<IntegrationId, Integration>>;
  apiKeys: ApiKey[];
  card?: Card;
  invoices: Invoice[];
  audit: AuditEvent[];
  notify: { email: boolean; slack: boolean; digest: boolean };
};

/* ——— Projects: one staging app under test ——— */

export type VerifyMethod = "meta" | "dns" | "file";

export type AuthMode = "none" | "form" | "basic" | "sso" | "magic";

export type TestAccount = {
  id: string;
  role: string;
  username: string;
  password: string;
  totp?: string;
};

export type Access = {
  mode: AuthMode;
  loginUrl: string;
  successCheck: string;
  accounts: TestAccount[];
  basicUser?: string;
  basicPass?: string;
  headers: { id: string; key: string; value: string }[];
  captchaBypass?: string;
  testedAt?: number;
  testOk?: boolean;
  allowlistConfirmed: boolean;
};

export type JourneyCategory = "auth" | "onboarding" | "team" | "billing" | "core" | "search" | "settings";

export type Journey = {
  id: string;
  templateId: string;
  name: string;
  goal: string;
  route: string;
  category: JourneyCategory;
  priority: "critical" | "high" | "normal";
  source: "scout" | "custom" | "greptile";
  selected: boolean;
  hint?: string;
};

export type Constraints = {
  environment: "staging" | "production";
  allowPaths: string[];
  blockPaths: string[];
  noDelete: boolean;
  noEmail: boolean;
  payments: "sandbox" | "block";
  protectOwner: boolean;
  cleanup: boolean;
  maxRps: number;
  maxMinutes: number;
  budgetMinutes: number;
  browsers: ("chromium" | "firefox" | "webkit")[];
  viewports: ("desktop" | "tablet" | "mobile")[];
  locales: string[];
  network: "none" | "fast-3g" | "slow-3g";
  window: "anytime" | "night";
};

export type Schedule = {
  id: string;
  kind: "cron" | "deploy" | "pr";
  label: string;
  enabled: boolean;
  cron?: string;
  createdAt: number;
};

export type DiscoveredPage = {
  route: string;
  title: string;
  page: TargetPage;
  links: number;
  forms: number;
  controls: number;
  loadMs: number;
};

export type Project = {
  id: string;
  workspaceId: string;
  name: string;
  url: string;
  host: string;
  brand: { name: string; color: string };
  createdAt: number;
  createdBy: string;
  verification: { method: VerifyMethod; token: string; verifiedAt?: number };
  access: Access;
  scout?: { at: number; pages: DiscoveredPage[]; goal?: string };
  journeys: Journey[];
  constraints: Constraints;
  schedules: Schedule[];
  agentCount: number;
  setupComplete: boolean;
};

/* ——— Runs ——— */

export type Trigger = "manual" | "schedule" | "deploy" | "pr";

export type Run = {
  id: string;
  number: number;
  projectId: string;
  host: string;
  createdAt: number;
  createdBy: string;
  trigger: Trigger;
  triggerLabel?: string;
  seed: string;
  agentCount: number;
  journeys: Journey[];
  constraints: Constraints;
  authMode: AuthMode;
  accounts: string[];
  captchaBypass: boolean;
  /* bug templates fixed before this run started never reproduce */
  fixed: string[];
  region: string;
  canceledAt?: number;
};

/* ——— Target app screens (the customer's app, rendered in evidence) ——— */

export type TargetPage =
  | "landing"
  | "login"
  | "signup"
  | "onboarding"
  | "dashboard"
  | "projects"
  | "issue"
  | "members"
  | "billing"
  | "settings"
  | "search"
  | "checkout";

export type ScreenSpec = {
  page: TargetPage;
  modal?: "invite" | "upgrade" | "new-project" | "downgrade" | "captcha";
  fields?: Record<string, string>;
  error?: string;
  toast?: { kind: "success" | "error"; text: string };
  loading?: boolean;
  bug?: string;
  query?: string;
  mobile?: boolean;
  locale?: string;
  highlight?: { x: number; y: number; w: number; h: number };
  cursor?: { x: number; y: number };
  click?: boolean;
};

/* ——— Plan (derived, never stored) ——— */

export type StepStatus = "ok" | "fail" | "blocked" | "warn";

export type Step = {
  i: number;
  at: number; // ms from agent start
  dur: number;
  action: string;
  detail?: string;
  status: StepStatus;
  screen: ScreenSpec;
  assertion?: string;
};

export type ConsoleLine = { at: number; level: "log" | "info" | "warn" | "error"; text: string; source?: string };

export type NetworkCall = {
  at: number;
  method: string;
  url: string;
  status: number;
  ms: number;
  size: string;
  type: "fetch" | "document" | "xhr" | "script";
  flagged?: boolean;
  note?: string;
};

export type PersonaId =
  | "happy"
  | "missing"
  | "impatient"
  | "back"
  | "keyboard"
  | "mobile"
  | "locale"
  | "slow";

export type AgentOutcome = "pass" | "fail" | "blocked";

export type AgentPlan = {
  id: string; // agent-07
  index: number;
  journey: Journey;
  persona: PersonaId;
  browser: string;
  viewport: string;
  locale: string;
  region: string;
  sessionId: string;
  startAt: number; // ms from run start
  endAt: number;
  steps: Step[];
  console: ConsoleLine[];
  network: NetworkCall[];
  outcome: AgentOutcome;
  bugId?: string;
  blockReason?: string;
  missingEvidence?: string;
  account?: string;
};

export type FindingPlan = {
  key: string; // runId:bugId
  bugId: string;
  runId: string;
  agentId: string;
  agents: string[];
  at: number; // ms from run start, discovered
  confirmedAt: number;
};

export type RunPlan = {
  runId: string;
  agents: AgentPlan[];
  provisionAt: number;
  exploreAt: number;
  confirmAt: number;
  doneAt: number;
  findings: FindingPlan[];
  system: { at: number; text: string; level?: "info" | "warn" | "error" }[];
};

export type RunPhase = "queued" | "provisioning" | "running" | "confirming" | "completed" | "canceled";

/* ——— Findings (derived from plans + user state) ——— */

export type FindingStatus = "needs_review" | "confirmed" | "dismissed" | "fixed";

export type Severity = "P0" | "P1" | "P2" | "P3";

export type FindingState = {
  status?: FindingStatus;
  severity?: Severity;
  dismissReason?: string;
  issue?: { provider: "linear" | "github" | "jira"; key: string; url: string };
  testId?: string;
  assignee?: string;
  comments: { id: string; at: number; author: string; text: string }[];
  history: { at: number; actor: string; text: string }[];
  fixedAt?: number;
};

export type RegressionTest = {
  id: string;
  projectId: string;
  findingId: string;
  bugId: string;
  name: string;
  file: string;
  createdAt: number;
  createdBy: string;
  runs: { at: number; result: "pass" | "fail"; ms: number }[];
};

export type Notification = {
  id: string;
  at: number;
  kind: "run" | "finding" | "test" | "member" | "billing";
  title: string;
  body?: string;
  href?: string;
  read?: boolean;
};

export type DB = {
  version: 1;
  users: User[];
  session: { userId: string } | null;
  workspaces: Workspace[];
  projects: Project[];
  runs: Run[];
  findingState: Record<string, FindingState>;
  tests: RegressionTest[];
  notifications: Notification[];
  /* runs whose completion was already announced */
  announced: string[];
};
