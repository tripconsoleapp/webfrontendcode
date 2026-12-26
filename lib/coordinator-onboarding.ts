"use client";

import { getInboxRequest, submitInboxRequest } from "./demo-inbox";
import { ALL_SLOTS, getVerificationRecords, inboxCopyKey, isLevel1Complete, isLevel2Complete } from "./coordinator-verification-mock";

/**
 * Field Coordinator onboarding — Phase 9. Same self-contained,
 * sessionStorage-backed "frontend-only mock, swap later" pattern already
 * used for Operator onboarding (lib/operator-onboarding.ts) and every
 * other demo-data module in this app — a deliberately SEPARATE module and
 * SEPARATE storage key, not a branch inside the Operator one, because a
 * Coordinator's registration is phone-based only (no business info, no
 * email/password account creation) and its verification is an entirely
 * different process from the Operator's formal Unverified/Verified/
 * Trusted ladder (see CoordinatorVerificationStatus below — intentionally
 * NOT that type).
 *
 * There is no real Coordinator backend yet (same situation as Operator —
 * see that module's header comment). `POST /auth/register` is never
 * called for a Coordinator in this demo, exactly like Operator: role
 * selection branches straight into this module's own flow instead (see
 * components/onboarding/role-selector.tsx).
 *
 * TODO(backend): once a real Coordinator registration/profile endpoint
 * exists, replace the read/write functions below with real `apiFetch`
 * calls — every component importing from this module keeps working
 * unchanged.
 */

export type CoordinatorOnboardingStep = "personal" | "phone" | "preferences" | "review" | "complete";

export interface CoordinatorPersonalInfo {
  fullName: string;
  phone: string;
  city: string;
}

export const EMPTY_PERSONAL_INFO: CoordinatorPersonalInfo = { fullName: "", phone: "", city: "" };

/** The 6 languages the brief names explicitly, in that order. "Other" is
 *  offered as a 7th pill in the UI that reveals a free-text field — see
 *  components/onboarding/coordinator/work-preferences-form.tsx — rather
 *  than being a fixed option here, since it's free text, not a fixed
 *  language name. */
export const LANGUAGE_OPTIONS = ["Malayalam", "English", "Hindi", "Tamil", "Kannada", "Telugu"] as const;

export interface CoordinatorWorkPreferences {
  languages: string[];
  /** Free text from the "Other" pill — kept separate from `languages` so
   *  the fixed-option list and free-text entry never collide on the same
   *  field. */
  otherLanguage?: string;
  /** `null` = not yet answered — Task 2 explicitly wants a clear Yes/No
   *  choice, not a default. The work-preferences step won't let the
   *  operator continue while this is still null. */
  willingForSchoolTrips: boolean | null;
}

export const EMPTY_WORK_PREFERENCES: CoordinatorWorkPreferences = {
  languages: [],
  otherLanguage: "",
  willingForSchoolTrips: null,
};

/** Demo-only OTP challenge — same shape and same reasoning as
 *  lib/operator-onboarding.ts#DemoOtpChallenge (duplicated rather than
 *  imported, keeping this module fully self-contained like every other
 *  domain module in this app): the code is generated client-side and
 *  shown directly in the UI, since there is no real SMS provider to hide
 *  it behind. */
export interface DemoOtpChallenge {
  code: string;
  sentTo: string;
  sentAt: string;
  attempts: number;
}

/**
 * Deliberately NOT the Operator's three-tier Unverified/Verified/Trusted
 * ladder (lib/operator-onboarding.ts#OperatorFormalVerificationLevel) —
 * Phase 11 gives the Coordinator its own named levels per that phase's
 * brief: Unverified -> Basic Verified -> Fully Verified, each requiring
 * genuinely different things (Operator's ladder has no document
 * requirements baked into the level names at all). Phase 9 only ever
 * produced "unverified"; this is that anticipated extension, not a
 * replacement of the field.
 *
 * Only ever advanced by `setCoordinatorVerificationLevel` below, which
 * itself is called exclusively from the Verification page's isolated,
 * explicitly-gated "Simulated Admin Review" panel
 * (components/coordinator/verification/admin-simulation-panel.tsx) — see
 * lib/coordinator-verification-mock.ts for the document/requirement
 * records this is checked against.
 */
export type CoordinatorVerificationStatus = "unverified" | "basic_verified" | "fully_verified";

export interface CoordinatorOnboardingState {
  step: CoordinatorOnboardingStep;
  personal: CoordinatorPersonalInfo;
  otp: DemoOtpChallenge | null;
  phoneVerified: boolean;
  preferences: CoordinatorWorkPreferences;
  verificationStatus: CoordinatorVerificationStatus;
  /** From lib/pending-signup.ts, snapshotted once onboarding starts —
   *  reused for the "Your account" summary only, never re-asked. Optional
   *  because a Coordinator's identity here is their phone, not their
   *  email; this is just a convenience reference when it happens to
   *  exist. */
  accountEmail?: string;
  completedAt: string | null;
}

const STORAGE_KEY = "tripconsole:coordinator-onboarding";

/** Validates the parsed shape before trusting it — Task 6 explicitly asks
 *  to "validate stored data before using it" rather than casting blindly,
 *  the way lib/operator-listings-mock.ts checks `Array.isArray(parsed)`
 *  for its own persisted shape. */
function isValidState(value: unknown): value is CoordinatorOnboardingState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.step === "string" && typeof v.personal === "object" && v.personal !== null && typeof v.preferences === "object";
}

function readState(): CoordinatorOnboardingState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeState(state: CoordinatorOnboardingState) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // sessionStorage unavailable (private browsing / quota) — the flow
    // still works for this render, it just won't survive a reload.
  }
}

/** Starts (or resumes, if already in progress) the Coordinator onboarding
 *  record. `accountEmail`/`accountPhone` come from lib/pending-signup.ts
 *  when present — `accountPhone` seeds the personal-info step's phone
 *  field so it isn't re-typed if the signup screen already collected it,
 *  but remains a normal editable field there (it is not read-only). */
export function getOrCreateCoordinatorOnboarding(accountEmail?: string, accountPhone?: string): CoordinatorOnboardingState {
  const existing = readState();
  if (existing) return existing;
  const fresh: CoordinatorOnboardingState = {
    step: "personal",
    personal: { ...EMPTY_PERSONAL_INFO, phone: accountPhone ?? "" },
    otp: null,
    phoneVerified: false,
    preferences: EMPTY_WORK_PREFERENCES,
    verificationStatus: "unverified",
    accountEmail,
    completedAt: null,
  };
  writeState(fresh);
  return fresh;
}

export function getCoordinatorOnboarding(): CoordinatorOnboardingState | null {
  return applyAdminLevel(readState());
}

// ─── Demo inbox (lib/demo-inbox.ts) ─────────────────────────────────────
// The Admin Panel decides this Coordinator's registration and documents.

/** Sends (or refreshes) this browser's Coordinator registration in the
 *  admin's verification queue. Does nothing before onboarding is done. */
export function sendCoordinatorInboxRequest() {
  const state = readState();
  if (!state || state.step !== "complete") return;
  const records = getVerificationRecords();
  const languages = [...state.preferences.languages, state.preferences.otherLanguage].filter(Boolean);
  submitInboxRequest({
    id: "coordinator",
    kind: "coordinator",
    title: state.personal.fullName,
    subtitle: ["Field Coordinator", state.personal.city].filter(Boolean).join(" · "),
    submittedAt: state.completedAt ?? undefined,
    details: [
      ["Contact person", state.personal.fullName],
      ["City", state.personal.city],
      ["Phone", state.personal.phone],
      ["Email", state.accountEmail ?? "—"],
      ["Languages", languages.join(", ") || "—"],
      ["School trips", state.preferences.willingForSchoolTrips === null ? "—" : state.preferences.willingForSchoolTrips ? "Yes" : "No"],
    ],
    documents: ALL_SLOTS.filter((slot) => slot.level === 1 || records.some((r) => r.slotId === slot.id)).map((slot) => {
      const r = records.find((x) => x.slotId === slot.id);
      if (!r || r.status === "not_submitted") return { key: slot.id, name: slot.name, required: slot.level === 1, submittedAt: "", status: "missing" as const };
      const status = r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : "submitted";
      return { key: slot.id, name: slot.name, required: slot.level === 1, submittedAt: inboxCopyKey(r), status, reason: r.rejectionReason };
    }),
  });
}

/** An admin approval raises the level the documents support: Basic once
 *  every Level 1 requirement is approved, Full once Level 2 is too. */
function applyAdminLevel(state: CoordinatorOnboardingState | null): CoordinatorOnboardingState | null {
  if (!state || state.verificationStatus === "fully_verified") return state;
  if (getInboxRequest("coordinator")?.status !== "approved") return state;
  const records = getVerificationRecords();
  if (!isLevel1Complete(records)) return state;
  const level = isLevel2Complete(records) ? "fully_verified" : "basic_verified";
  if (level === state.verificationStatus) return state;
  const next = { ...state, verificationStatus: level } as CoordinatorOnboardingState;
  writeState(next);
  return next;
}

export function saveCoordinatorOnboarding(state: CoordinatorOnboardingState) {
  writeState(state);
}

export function clearCoordinatorOnboarding() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to do — worst case the next attempt overwrites this key.
  }
}

function generateDemoCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function issueDemoOtp(state: CoordinatorOnboardingState, phone: string): CoordinatorOnboardingState {
  const next: CoordinatorOnboardingState = {
    ...state,
    otp: { code: generateDemoCode(), sentTo: phone, sentAt: new Date().toISOString(), attempts: 0 },
  };
  saveCoordinatorOnboarding(next);
  return next;
}

export type OtpVerifyResult = "verified" | "incorrect" | "expired";

const OTP_TTL_MS = 10 * 60 * 1000;

export function verifyDemoOtp(state: CoordinatorOnboardingState, input: string): { state: CoordinatorOnboardingState; result: OtpVerifyResult } {
  if (!state.otp) return { state, result: "incorrect" };
  const age = Date.now() - new Date(state.otp.sentAt).getTime();
  if (age > OTP_TTL_MS) return { state, result: "expired" };

  const attempted: CoordinatorOnboardingState = { ...state, otp: { ...state.otp, attempts: state.otp.attempts + 1 } };
  if (input.trim() !== state.otp.code) {
    saveCoordinatorOnboarding(attempted);
    return { state: attempted, result: "incorrect" };
  }

  // Stays on "phone" (same as lib/operator-onboarding.ts#verifyDemoOtp) —
  // the step only advances once the user clicks "Continue" on the
  // just-verified confirmation screen (see
  // components/onboarding/coordinator/coordinator-onboarding-flow.tsx's
  // handlePhoneVerified), not the instant the code is accepted. Changing
  // `step` here too would re-render straight past that confirmation UI.
  const verified: CoordinatorOnboardingState = { ...attempted, phoneVerified: true };
  saveCoordinatorOnboarding(verified);
  return { state: verified, result: "verified" };
}

export function isPersonalInfoComplete(info: CoordinatorPersonalInfo): boolean {
  return Boolean(info.fullName.trim() && info.phone.trim() && info.city.trim());
}

export function isWorkPreferencesComplete(prefs: CoordinatorWorkPreferences): boolean {
  return prefs.languages.length > 0 && prefs.willingForSchoolTrips !== null;
}

/** Marks onboarding complete. `verificationStatus` is set (not merely
 *  left at its initial value) so this is explicit, not incidental — Task
 *  5: "Set Coordinator verification status to Unverified" on successful
 *  onboarding, never anything higher. */
export function completeCoordinatorOnboarding(state: CoordinatorOnboardingState): CoordinatorOnboardingState {
  const next: CoordinatorOnboardingState = {
    ...state,
    step: "complete",
    verificationStatus: "unverified",
    completedAt: new Date().toISOString(),
  };
  saveCoordinatorOnboarding(next);
  return next;
}

/** The ONLY function that advances `verificationStatus` past "unverified"
 *  — see this field's doc comment. Mirrors
 *  lib/operator-onboarding.ts#setFormalVerificationLevel's pattern: read
 *  the current record, patch one field, write it back through the same
 *  single persisted record (never a second, competing store). */
export function setCoordinatorVerificationLevel(level: CoordinatorVerificationStatus): CoordinatorOnboardingState | null {
  const current = getCoordinatorOnboarding();
  if (!current) return null;
  const next: CoordinatorOnboardingState = { ...current, verificationStatus: level };
  saveCoordinatorOnboarding(next);
  return next;
}

/** Phase 4 (Field Ops redesign) shared `VerificationLadder` step list —
 *  one source of truth so the Verification page's ladder and the
 *  Dashboard's verification summary can never show the tier progression
 *  differently. Order matches `CoordinatorVerificationStatus`. */
export const COORDINATOR_LADDER_STEPS = [
  { key: "unverified", label: "Unverified", description: "Cannot accept assignments yet" },
  { key: "basic_verified", label: "Basic Verified", description: "Eligible for ordinary assignments" },
  { key: "fully_verified", label: "Fully Verified", description: "Eligible for school-trip assignments" },
];
export const COORDINATOR_LADDER_INDEX: Record<CoordinatorVerificationStatus, number> = {
  unverified: 0,
  basic_verified: 1,
  fully_verified: 2,
};
