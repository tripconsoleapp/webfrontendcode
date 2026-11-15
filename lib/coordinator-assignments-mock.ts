"use client";

/**
 * Field Coordinator assignments — Phase 12. Same sessionStorage-backed,
 * "frontend-only mock" convention as every other Coordinator module
 * (lib/coordinator-verification-mock.ts, lib/coordinator-onboarding.ts),
 * with its own separate storage key — accept/decline *actions* are
 * persisted here, the underlying sample assignment catalogue (SAMPLE_ASSIGNMENTS)
 * never is and never changes at runtime.
 *
 * Eligibility is NEVER decided in this file — every eligibility check a
 * component needs goes through lib/coordinator-verification-mock.ts's
 * `getAssignmentEligibility` (Phase 11's centralized rule). The two helpers
 * below (`isAssignmentAcceptable` / `getAssignmentLockReason`) only MAP an
 * already-computed `AssignmentEligibility` result onto a specific
 * assignment's trip type — they don't re-derive or duplicate the
 * verification-level logic itself.
 *
 * These are clearly fictional demonstration assignments — every detail
 * view and card states this explicitly; nothing here connects to a real
 * backend or claims to be an actual booking.
 *
 * TODO(backend): once a real assignment/booking endpoint exists, this
 * module (SAMPLE_ASSIGNMENTS plus the accept/decline persistence below)
 * is what would be replaced with real API calls.
 */

import { AssignmentEligibility } from "./coordinator-verification-mock";

export type TripType = "ordinary" | "school";

/** Phase 13 addition. Clearly fictional per-trip transport details — no
 *  real transport business, driver, or phone number is represented here;
 *  every one of these is demo data for this assignment's detail view. */
export interface TransportInfo {
  vehicleType: string;
  registrationNumber: string;
  driverName: string;
  driverContact: string;
}

/** Phase 13 addition. Clearly fictional per-trip accommodation details. */
export interface AccommodationInfo {
  hotelName: string;
  hotelAddress: string;
  checkInTime: string;
  checkOutTime: string;
  contactNumber: string;
}

/** Phase 13 addition. Clearly fictional per-trip coordination details. */
export interface CoordinationInfo {
  emergencyContactName: string;
  emergencyContactPhone: string;
  importantInstructions: string[];
}

export interface CoordinatorAssignment {
  id: string;
  title: string;
  tripType: TripType;
  destination: string;
  departureDate: string;
  returnDate: string;
  meetingPoint: string;
  durationLabel: string;
  groupSize: number;
  description: string;
  itinerarySummary: string[];
  transport: TransportInfo;
  accommodation: AccommodationInfo;
  coordination: CoordinationInfo;
}

export const SAMPLE_ASSIGNMENTS: CoordinatorAssignment[] = [
  {
    id: "assign-1",
    title: "Alleppey Backwaters Family Retreat",
    tripType: "ordinary",
    destination: "Alleppey, Kerala",
    departureDate: "2026-12-05",
    returnDate: "2026-12-07",
    meetingPoint: "Kochi Central Bus Stand, Gate 3",
    durationLabel: "3 days / 2 nights",
    groupSize: 18,
    description: "A relaxed houseboat and backwaters getaway for a mixed-age family group, with a focus on comfort and a slow pace.",
    itinerarySummary: [
      "Day 1: Pickup at meeting point, drive to Alleppey, houseboat check-in and backwater cruise.",
      "Day 2: Village walk, canoe ride through narrow canals, evening cultural performance.",
      "Day 3: Morning leisure time, checkout, return drive to Kochi.",
    ],
    transport: {
      vehicleType: "AC Mini Coach — 20 Seater",
      registrationNumber: "KL-07-BZ-4521",
      driverName: "Suresh Kumar (Demo)",
      driverContact: "+91 98470 11223 (Demo)",
    },
    accommodation: {
      hotelName: "Punnamada Lake Resort (Demo)",
      hotelAddress: "Punnamada, Alleppey, Kerala 688006",
      checkInTime: "2:00 PM",
      checkOutTime: "11:00 AM",
      contactNumber: "+91 477 2251234 (Demo)",
    },
    coordination: {
      emergencyContactName: "TripConsole Coordination Desk (Demo)",
      emergencyContactPhone: "+91 484 2345678 (Demo)",
      importantInstructions: [
        "Confirm headcount before departure.",
        "Keep the group together during the houseboat transfer.",
        "Report any delays to the coordination desk immediately.",
      ],
    },
  },
  {
    id: "assign-2",
    title: "Wayanad Wildlife School Expedition",
    tripType: "school",
    destination: "Wayanad, Kerala",
    departureDate: "2026-12-12",
    returnDate: "2026-12-15",
    meetingPoint: "School Campus Main Gate, Kozhikode",
    durationLabel: "4 days / 3 nights",
    groupSize: 42,
    description: "An educational nature-study trip for a secondary-school science batch, covering wildlife sanctuaries and a tribal heritage museum.",
    itinerarySummary: [
      "Day 1: Departure from school, travel to Wayanad, nature orientation session.",
      "Day 2: Guided wildlife sanctuary safari and forest ecology workshop.",
      "Day 3: Tribal heritage museum visit and waterfall trek.",
      "Day 4: Morning reflection session, departure back to school.",
    ],
    transport: {
      vehicleType: "Non-AC Pushback Coach — 45 Seater",
      registrationNumber: "KL-11-AX-7788",
      driverName: "Ravi Menon (Demo)",
      driverContact: "+91 94470 55667 (Demo)",
    },
    accommodation: {
      hotelName: "Wayanad Nature Camp Dormitories (Demo)",
      hotelAddress: "Near Muthanga Wildlife Sanctuary, Wayanad, Kerala 673122",
      checkInTime: "1:00 PM",
      checkOutTime: "10:00 AM",
      contactNumber: "+91 493 6221199 (Demo)",
    },
    coordination: {
      emergencyContactName: "School Transport Office (Demo)",
      emergencyContactPhone: "+91 495 2301122 (Demo)",
      importantInstructions: [
        "Maintain a headcount at every stop.",
        "Ensure all students wear ID bands at all times.",
        "No student may leave the group without coordinator approval.",
      ],
    },
  },
  {
    id: "assign-3",
    title: "Munnar Tea Gardens Corporate Offsite",
    tripType: "ordinary",
    destination: "Munnar, Kerala",
    departureDate: "2026-12-20",
    returnDate: "2026-12-22",
    meetingPoint: "Aluva Railway Station, North Exit",
    durationLabel: "3 days / 2 nights",
    groupSize: 25,
    description: "A team-offsite trip for a mid-size company, combining tea-garden visits with light team-building activities.",
    itinerarySummary: [
      "Day 1: Pickup and drive to Munnar, tea museum visit, hotel check-in.",
      "Day 2: Tea garden walk, team-building games, viewpoint sunset visit.",
      "Day 3: Leisure morning, checkout, return drive.",
    ],
    transport: {
      vehicleType: "AC Luxury Coach — 30 Seater",
      registrationNumber: "KL-07-CX-3344",
      driverName: "Anil Joseph (Demo)",
      driverContact: "+91 98950 44556 (Demo)",
    },
    accommodation: {
      hotelName: "Tea County Residency (Demo)",
      hotelAddress: "Munnar Town, Idukki, Kerala 685612",
      checkInTime: "2:00 PM",
      checkOutTime: "11:00 AM",
      contactNumber: "+91 486 5230456 (Demo)",
    },
    coordination: {
      emergencyContactName: "Corporate Travel Desk (Demo)",
      emergencyContactPhone: "+91 484 4012345 (Demo)",
      importantInstructions: [
        "Confirm conference room setup with hotel staff on arrival.",
        "Keep a list of all team-building activity participants.",
      ],
    },
  },
  {
    id: "assign-4",
    title: "Thekkady Nature Camp — Grade 9 Field Trip",
    tripType: "school",
    destination: "Thekkady, Kerala",
    departureDate: "2027-01-10",
    returnDate: "2027-01-12",
    meetingPoint: "School Campus Main Gate, Thrissur",
    durationLabel: "3 days / 2 nights",
    groupSize: 36,
    description: "A Grade 9 environmental science field trip to Periyar Wildlife Sanctuary, including a guided bamboo rafting session.",
    itinerarySummary: [
      "Day 1: Departure from school, arrival and nature camp orientation.",
      "Day 2: Guided bamboo rafting and forest nature walk with a ranger.",
      "Day 3: Morning wrap-up session and departure back to school.",
    ],
    transport: {
      vehicleType: "Non-AC Coach — 40 Seater",
      registrationNumber: "KL-08-BY-9981",
      driverName: "Joseph Mathew (Demo)",
      driverContact: "+91 97460 22334 (Demo)",
    },
    accommodation: {
      hotelName: "Periyar Nature Camp (Demo)",
      hotelAddress: "Thekkady, Idukki, Kerala 685536",
      checkInTime: "1:30 PM",
      checkOutTime: "10:30 AM",
      contactNumber: "+91 486 9224411 (Demo)",
    },
    coordination: {
      emergencyContactName: "School Field Trip Office (Demo)",
      emergencyContactPhone: "+91 487 2309988 (Demo)",
      importantInstructions: [
        "Verify life jackets before the rafting session.",
        "Keep a buddy-system headcount throughout.",
      ],
    },
  },
  {
    id: "assign-5",
    title: "Kovalam Beach Weekend Getaway",
    tripType: "ordinary",
    destination: "Kovalam, Kerala",
    departureDate: "2026-11-21",
    returnDate: "2026-11-23",
    meetingPoint: "Thiruvananthapuram Central, Platform 1 Entrance",
    durationLabel: "2 days / 1 night",
    groupSize: 14,
    description: "A short weekend beach trip for a friend group, with free time and one guided sunset cruise.",
    itinerarySummary: [
      "Day 1: Pickup, hotel check-in, beach leisure time, evening sunset cruise.",
      "Day 2: Morning leisure, checkout, drop-off at meeting point.",
    ],
    transport: {
      vehicleType: "AC Tempo Traveller — 14 Seater",
      registrationNumber: "KL-01-DX-5567",
      driverName: "Biju Thomas (Demo)",
      driverContact: "+91 96330 11998 (Demo)",
    },
    accommodation: {
      hotelName: "Kovalam Beach View Residency (Demo)",
      hotelAddress: "Lighthouse Beach Road, Kovalam, Kerala 695527",
      checkInTime: "2:00 PM",
      checkOutTime: "11:00 AM",
      contactNumber: "+91 471 2480123 (Demo)",
    },
    coordination: {
      emergencyContactName: "TripConsole Coordination Desk (Demo)",
      emergencyContactPhone: "+91 484 2345678 (Demo)",
      importantInstructions: [
        "Confirm sunset cruise boarding time with the operator.",
        "Remind guests about beach safety flags.",
      ],
    },
  },
  {
    id: "assign-6",
    title: "Guruvayur Heritage School Pilgrimage",
    tripType: "school",
    destination: "Guruvayur, Kerala",
    departureDate: "2026-11-28",
    returnDate: "2026-11-29",
    meetingPoint: "School Campus Main Gate, Palakkad",
    durationLabel: "2 days / 1 night",
    groupSize: 50,
    description: "A short heritage and cultural-studies trip for a school group, covering temple architecture and local history.",
    itinerarySummary: [
      "Day 1: Departure from school, temple heritage walk, local history talk.",
      "Day 2: Morning cultural session, departure back to school.",
    ],
    transport: {
      vehicleType: "Non-AC Coach — 50 Seater",
      registrationNumber: "KL-10-AZ-2210",
      driverName: "Prakash Nair (Demo)",
      driverContact: "+91 94950 33221 (Demo)",
    },
    accommodation: {
      hotelName: "Guruvayur Guest House — Day Stay (Demo)",
      hotelAddress: "Near Guruvayur Temple East Nada, Thrissur, Kerala 680101",
      checkInTime: "12:00 PM",
      checkOutTime: "6:00 PM",
      contactNumber: "+91 487 2556677 (Demo)",
    },
    coordination: {
      emergencyContactName: "School Transport Office (Demo)",
      emergencyContactPhone: "+91 495 2301122 (Demo)",
      importantInstructions: [
        "Maintain modest dress code reminders before temple entry.",
        "Confirm headcount after temple darshan.",
      ],
    },
  },
];

export type AssignmentActionStatus = "accepted" | "declined";

export interface AssignmentActionRecord {
  assignmentId: string;
  status: AssignmentActionStatus;
  actedAt: string;
}

const STORAGE_KEY = "tripconsole:coordinator-assignments";

function isValidActionRecords(value: unknown): value is AssignmentActionRecord[] {
  return (
    Array.isArray(value) &&
    value.every(
      (r) =>
        typeof r === "object" &&
        r !== null &&
        typeof (r as Record<string, unknown>).assignmentId === "string" &&
        typeof (r as Record<string, unknown>).status === "string"
    )
  );
}

function readActionRecords(): AssignmentActionRecord[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidActionRecords(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeActionRecords(records: AssignmentActionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // sessionStorage unavailable — actions just won't survive a reload;
    // in-memory state for this render still works.
  }
}

/** Gracefully falls back to "no actions yet" for missing OR corrupted
 *  stored data — Task 6/12: "Validate stored data before using it.
 *  Handle missing or corrupted sessionStorage gracefully." */
export function getAssignmentActionRecords(): AssignmentActionRecord[] {
  return readActionRecords() ?? [];
}

/** The fixed sample catalogue minus anything already accepted or
 *  declined this session — SAMPLE_ASSIGNMENTS itself is never mutated. */
export function getAvailableAssignments(): CoordinatorAssignment[] {
  const actedIds = new Set(getAssignmentActionRecords().map((r) => r.assignmentId));
  return SAMPLE_ASSIGNMENTS.filter((a) => !actedIds.has(a.id));
}

export function getAcceptedAssignments(): CoordinatorAssignment[] {
  const acceptedIds = new Set(getAssignmentActionRecords().filter((r) => r.status === "accepted").map((r) => r.assignmentId));
  return SAMPLE_ASSIGNMENTS.filter((a) => acceptedIds.has(a.id));
}

export function hasActedOnAssignment(assignmentId: string): boolean {
  return getAssignmentActionRecords().some((r) => r.assignmentId === assignmentId);
}

/** Refuses silently (returns the array unchanged) if this assignment was
 *  already accepted or declined — Task 6/10: "Prevent duplicate
 *  acceptance." There is exactly one action record per assignment ever;
 *  once set, it's never overwritten by a second accept/decline. */
export function acceptAssignment(assignmentId: string): AssignmentActionRecord[] {
  const current = getAssignmentActionRecords();
  if (current.some((r) => r.assignmentId === assignmentId)) return current;
  const next = [...current, { assignmentId, status: "accepted" as const, actedAt: new Date().toISOString() }];
  writeActionRecords(next);
  return next;
}

export function declineAssignment(assignmentId: string): AssignmentActionRecord[] {
  const current = getAssignmentActionRecords();
  if (current.some((r) => r.assignmentId === assignmentId)) return current;
  const next = [...current, { assignmentId, status: "declined" as const, actedAt: new Date().toISOString() }];
  writeActionRecords(next);
  return next;
}

/** Maps an already-computed `AssignmentEligibility` (from
 *  lib/coordinator-verification-mock.ts#getAssignmentEligibility) onto one
 *  specific assignment's trip type — never re-derives the verification
 *  rule itself. */
export function isAssignmentAcceptable(assignment: CoordinatorAssignment, eligibility: AssignmentEligibility): boolean {
  return assignment.tripType === "school" ? eligibility.canAcceptSchoolTripAssignments : eligibility.canAcceptOrdinaryAssignments;
}

/** The one place the per-assignment lock explanation text is written, so
 *  the list cards and the detail dialog can never show two different
 *  explanations for the same assignment. */
export function getAssignmentLockReason(assignment: CoordinatorAssignment, eligibility: AssignmentEligibility): string | null {
  if (isAssignmentAcceptable(assignment, eligibility)) return null;

  if (assignment.tripType === "ordinary") {
    return "Complete Level 1 verification (Basic Verified) to accept ordinary assignments.";
  }

  switch (eligibility.schoolTripBlockedReason) {
    case "unverified":
      return "Complete verification to accept school-trip assignments.";
    case "level1_only":
      return "Fully Verified status with a valid Level 2 document is required for school-trip assignments.";
    case "level2_document_expired":
      return "Your Level 2 document has expired. A valid replacement must be approved before you can accept school-trip assignments.";
    default:
      return "Not currently eligible for this assignment.";
  }
}
