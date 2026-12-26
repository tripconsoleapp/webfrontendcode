"use client";

import { getInboxRequest } from "./demo-inbox";

/**
 * Operator onboarding — frontend-only, demo-mode state.
 *
 * There is no real Operator backend yet (see this session's architecture
 * audit: no `/operator/*` endpoint is referenced anywhere in this codebase,
 * and the real `POST /auth/register` has no demo-mode mock at all — see
 * lib/demo-backend.ts). Rather than dead-end Operator signup on that 501
 * the way the Organizer/Field Coordinator path still does today, this
 * module gives Operator its own self-contained, sessionStorage-backed
 * record — the same "frontend-only mock, swap later" pattern already used
 * throughout this app (lib/listing-draft.ts, lib/demo-backend.ts,
 * lib/user-trips.ts).
 *
 * TODO(backend): once a real Operator registration/profile endpoint
 * exists, replace the read/write functions below with real `apiFetch`
 * calls — every component importing from this module keeps working
 * unchanged, only these internals would change.
 */

export type BusinessType = "vehicle_provider" | "hotel" | "restaurant";

export const BUSINESS_TYPE_OPTIONS: { id: BusinessType; label: string; description: string }[] = [
  { id: "vehicle_provider", label: "Vehicle Provider", description: "Buses, vans, and other group transport" },
  { id: "hotel", label: "Hotel", description: "Rooms and group accommodation" },
  { id: "restaurant", label: "Restaurant", description: "Group meals and catering" },
];

export interface OperatorBusinessInfo {
  businessName: string;
  businessTypes: BusinessType[];
  businessPhone: string;
  businessEmail: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  // Phase 6 (Profile) additions — all optional so every onboarding record
  // persisted by Phases 1-5 (which predate these fields) still parses
  // unchanged; `JSON.parse` simply yields `undefined` for a missing key,
  // and nothing here requires these to exist.
  businessDescription?: string;
  yearOfEstablishment?: string;
  websiteUrl?: string;
  /** No onboarding step ever collected a contact person's name — this is
   *  purely an optional Profile-page field, never backfilled or guessed
   *  (see components/operator/profile-content.tsx: left blank rather than
   *  invented when absent). */
  contactPersonName?: string;
}

export const EMPTY_BUSINESS_INFO: OperatorBusinessInfo = {
  businessName: "",
  businessTypes: [],
  businessPhone: "",
  businessEmail: "",
  address: "",
  city: "",
  state: "",
  pinCode: "",
};

export type OperatorOnboardingStep = "business" | "phone" | "complete";

/** Matches the status vocabulary already used by this app's real
 *  verification flows (TripVerification.status in lib/listing-draft.ts
 *  uses "pending" as its initial state) rather than inventing a new term.
 *  "unverified" is this app's existing name for "not yet submitted for
 *  review" (see the Operator verification-levels audit); once the demo
 *  business+phone steps are both complete, the honest state is "submitted,
 *  awaiting a review that doesn't exist yet in this demo" — "pending_review". */
export type OperatorVerificationStatus = "unverified" | "pending_review";

/** Demo-only OTP challenge. The code is generated client-side and shown
 *  directly in the UI — no SMS is ever sent, there's nothing to hide it
 *  from, and hiding it would just make the demo untestable. */
export interface DemoOtpChallenge {
  code: string;
  sentTo: string;
  sentAt: string;
  attempts: number;
}

export interface OperatorOnboardingState {
  step: OperatorOnboardingStep;
  business: OperatorBusinessInfo;
  otp: DemoOtpChallenge | null;
  phoneVerified: boolean;
  verificationStatus: OperatorVerificationStatus;
  /** Phase 7 addition — optional so every onboarding record persisted by
   *  Phases 1-6 (which predate this field) still parses unchanged and
   *  defaults to "unverified" via `getFormalVerificationLevel` below. Only
   *  ever written by `setFormalVerificationLevel`, called exclusively from
   *  the isolated demo "Simulate Admin Review" controls on the
   *  Verification page — never by document submission itself. */
  formalVerificationLevel?: OperatorFormalVerificationLevel;
  /** Account fields reused from the signup step (never re-asked) — see
   *  lib/pending-signup.ts. Snapshotted here once onboarding starts so the
   *  completion screen still has them even after pending-signup is cleared. */
  accountEmail: string;
  accountPhone?: string;
  completedAt: string | null;
}

const STORAGE_KEY = "tripconsole:operator-onboarding";

function readState(): OperatorOnboardingState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OperatorOnboardingState) : null;
  } catch {
    return null;
  }
}

function writeState(state: OperatorOnboardingState) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // sessionStorage unavailable (private browsing / quota) — the flow
    // still works for this render, it just won't survive a reload.
  }
}

/** Starts (or resumes, if already in progress) the Operator onboarding
 *  record for this signup. `accountEmail`/`accountPhone` come from
 *  lib/pending-signup.ts — collected once, never re-asked here. */
export function getOrCreateOperatorOnboarding(accountEmail: string, accountPhone?: string): OperatorOnboardingState {
  const existing = readState();
  if (existing) return existing;
  const fresh: OperatorOnboardingState = {
    step: "business",
    business: EMPTY_BUSINESS_INFO,
    otp: null,
    phoneVerified: false,
    verificationStatus: "unverified",
    accountEmail,
    accountPhone,
    completedAt: null,
  };
  writeState(fresh);
  return fresh;
}

export function getOperatorOnboarding(): OperatorOnboardingState | null {
  return readState();
}

export function saveOperatorOnboarding(state: OperatorOnboardingState) {
  writeState(state);
}

export function clearOperatorOnboarding() {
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

/** Issues a new demo OTP for the given phone number — "sending" it is
 *  simulated with a short delay by the caller; the code itself is
 *  returned/stored immediately so the UI can display it (see this
 *  module's header comment on why: there is no real SMS to hide it
 *  behind). */
export function issueDemoOtp(state: OperatorOnboardingState, phone: string): OperatorOnboardingState {
  const next: OperatorOnboardingState = {
    ...state,
    otp: { code: generateDemoCode(), sentTo: phone, sentAt: new Date().toISOString(), attempts: 0 },
  };
  saveOperatorOnboarding(next);
  return next;
}

export type OtpVerifyResult = "verified" | "incorrect" | "expired";

/** Demo codes are valid for 10 minutes — long enough for a real test
 *  session, short enough that "expired" is still a reachable, testable
 *  state rather than a purely theoretical one. */
const OTP_TTL_MS = 10 * 60 * 1000;

export function verifyDemoOtp(state: OperatorOnboardingState, input: string): { state: OperatorOnboardingState; result: OtpVerifyResult } {
  if (!state.otp) return { state, result: "incorrect" };
  const age = Date.now() - new Date(state.otp.sentAt).getTime();
  if (age > OTP_TTL_MS) return { state, result: "expired" };

  const attempted: OperatorOnboardingState = { ...state, otp: { ...state.otp, attempts: state.otp.attempts + 1 } };
  if (input.trim() !== state.otp.code) {
    saveOperatorOnboarding(attempted);
    return { state: attempted, result: "incorrect" };
  }

  const verified: OperatorOnboardingState = { ...attempted, phoneVerified: true, step: "phone" };
  saveOperatorOnboarding(verified);
  return { state: verified, result: "verified" };
}

export function isBusinessInfoComplete(info: OperatorBusinessInfo): boolean {
  return Boolean(
    info.businessName.trim() &&
      info.businessTypes.length > 0 &&
      info.businessPhone.trim() &&
      info.businessEmail.trim() &&
      info.address.trim() &&
      info.city.trim() &&
      info.state.trim() &&
      info.pinCode.trim()
  );
}

/** Marks onboarding complete — the final, persisted "Operator profile" for
 *  this demo account. Called once, from the phone-verification step's
 *  success action. */
export function completeOperatorOnboarding(state: OperatorOnboardingState): OperatorOnboardingState {
  const next: OperatorOnboardingState = {
    ...state,
    step: "complete",
    verificationStatus: "pending_review",
    completedAt: new Date().toISOString(),
  };
  saveOperatorOnboarding(next);
  return next;
}

// ---------------------------------------------------------------------
// Formal verification level — Dashboard Phase 2.
//
// This is a DIFFERENT concept from `OperatorVerificationStatus` above and
// the two must never be conflated (see the Operator dashboard's design
// brief). `OperatorVerificationStatus` ("unverified" | "pending_review")
// answers "has this registration been submitted/looked at yet?". The
// formal level below answers "what tier is this operator's account at,
// for listing-visibility purposes?" — per the original MVP spec this is a
// 3-tier admin-assigned ladder (Unverified → Verified → Trusted),
// completely separate from the review-queue status.
//
// There is no real Admin/backend to grant Verified or Trusted (see the
// architecture audit's Section D — no admin surface exists anywhere in
// this codebase). Phase 7 adds a clearly-labeled, isolated demo "Simulate
// Admin Review" control (components/operator/verification/*) as the ONLY
// path that can ever change this — document submission itself never does,
// by construction (see lib/operator-verification-mock.ts's submitDocument,
// which never touches this field). Every operator still starts, and stays,
// at "unverified" unless that explicit simulation action is used.
// ---------------------------------------------------------------------

export type OperatorFormalVerificationLevel = "unverified" | "verified" | "trusted";

export const VERIFICATION_LEVEL_INFO: Record<OperatorFormalVerificationLevel, { label: string; description: string }> = {
  unverified: {
    label: "Unverified",
    description: "Your listings stay hidden from organizers until an admin verifies your account.",
  },
  verified: {
    label: "Verified",
    description: "Your listings are visible to organizers searching for services.",
  },
  trusted: {
    label: "Trusted",
    description: "Preferred placement — organizers see your listings first for school and institutional trips.",
  },
};

export function getFormalVerificationLevel(state: OperatorOnboardingState): OperatorFormalVerificationLevel {
  const stored = state.formalVerificationLevel ?? "unverified";
  // An approval in the Admin Panel (demo inbox) makes the account Verified.
  if (stored === "unverified" && getInboxRequest("operator")?.status === "approved") return "verified";
  return stored;
}

/** The Phase 3 shared `VerificationLadder` step list for the Operator's
 *  formal tier — one source of truth so the Verification page's ladder and
 *  the Profile page's verification summary can never show the tier
 *  progression differently. Order matches `OperatorFormalVerificationLevel`. */
export const OPERATOR_LADDER_STEPS = [
  { key: "unverified", label: "Unverified", description: "Listings hidden from organizers" },
  { key: "verified", label: "Verified", description: "Listings visible to organizers" },
  { key: "trusted", label: "Trusted", description: "Featured for school & institutional trips" },
];
export const OPERATOR_LADDER_INDEX: Record<OperatorFormalVerificationLevel, number> = { unverified: 0, verified: 1, trusted: 2 };

/** The ONLY function that writes `formalVerificationLevel` — called
 *  exclusively from the Verification page's isolated, clearly-labeled
 *  "Simulate Admin Review" controls (never from the Operator's own
 *  document-submission flow, and never silently). Mirrors
 *  `updateOperatorBusinessInfo`'s pattern: read the current record, patch
 *  one field, write it back through the same single persisted record. */
export function setFormalVerificationLevel(level: OperatorFormalVerificationLevel): OperatorOnboardingState | null {
  const current = getOperatorOnboarding();
  if (!current) return null;
  const next: OperatorOnboardingState = { ...current, formalVerificationLevel: level };
  saveOperatorOnboarding(next);
  return next;
}

// ---------------------------------------------------------------------
// Profile (Phase 6) — editing business info, and completion tracking.
//
// This is demo persistence only: `updateOperatorBusinessInfo` writes
// straight back to the same sessionStorage record every other Operator
// page already reads (`tripconsole:operator-onboarding`), the same way
// lib/operator-listings-mock.ts#updateListing patches one field of an
// existing record rather than keeping a second copy. It only ever
// replaces the `business` field — step/otp/phoneVerified/verificationStatus
// are untouched, so saving a profile edit can never (even accidentally)
// change review status or verification level. There is no real backend
// here: once a real Operator profile endpoint exists, this is the one
// function that would become a PATCH call.
// ---------------------------------------------------------------------

/** Returns null if called before onboarding exists at all — the Profile
 *  page's own "No Operator account found" gate means this should never
 *  actually happen in practice, but the type is honest about it rather
 *  than throwing or silently fabricating a record. */
export function updateOperatorBusinessInfo(business: OperatorBusinessInfo): OperatorOnboardingState | null {
  const current = getOperatorOnboarding();
  if (!current) return null;
  const next: OperatorOnboardingState = { ...current, business };
  saveOperatorOnboarding(next);
  return next;
}

export interface ProfileCompletion {
  percent: number;
  /** Human-readable labels for every still-incomplete MANDATORY field —
   *  the 4 optional Phase 6 fields (description, year established,
   *  website, contact person) never appear here, since leaving an
   *  optional field blank isn't incompleteness. */
  missing: string[];
}

/** Same 8 fields `isBusinessInfoComplete` already treats as mandatory —
 *  reusing that exact list rather than defining a second, possibly
 *  different one, so "100% complete" here always means the same thing as
 *  "onboarding's business step is complete" everywhere else in this app. */
export function getProfileCompletion(info: OperatorBusinessInfo): ProfileCompletion {
  const checks: { label: string; complete: boolean }[] = [
    { label: "Business name", complete: Boolean(info.businessName.trim()) },
    { label: "Business category", complete: info.businessTypes.length > 0 },
    { label: "Business phone", complete: Boolean(info.businessPhone.trim()) },
    { label: "Business email", complete: Boolean(info.businessEmail.trim()) },
    { label: "Business address", complete: Boolean(info.address.trim()) },
    { label: "City", complete: Boolean(info.city.trim()) },
    { label: "State", complete: Boolean(info.state.trim()) },
    { label: "PIN code", complete: Boolean(info.pinCode.trim()) },
  ];
  const completedCount = checks.filter((c) => c.complete).length;
  return {
    percent: Math.round((completedCount / checks.length) * 100),
    missing: checks.filter((c) => !c.complete).map((c) => c.label),
  };
}
