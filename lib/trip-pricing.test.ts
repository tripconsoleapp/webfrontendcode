/** Plain script, like the other lib/*.test.ts files: compile with tsc, run with node. */
import { DEFAULT_SERVICES_DRAFT, type ServicesDraft } from "./listing-draft";
import { computeTripPricing, createCostSnapshot, facilitationCharge, pricingDelta, snapshotFacilitationPercent } from "./trip-operations";

let passed = 0;
let failed = 0;
function check(label: string, condition: boolean, detail?: unknown) {
  if (condition) passed++;
  else {
    failed++;
    console.log(`  FAIL: ${label}`, detail ?? "");
  }
}

const withVehicle = (price: number) =>
  ({ ...DEFAULT_SERVICES_DRAFT, vehicle: { enabled: true, configured: true, pending: [], vehicles: [{ price }] } }) as unknown as ServicesDraft;
const people = { passengerCount: 4, participantBreakdown: [] };

const pricing = computeTripPricing(withVehicle(1350), people, 5);
check("5% on the services, rounded like the backend", pricing.facilitationCharge === 68, pricing);
check("the total includes it, as the backend's does", pricing.total === 1418, pricing);
check("per participant uses the total", pricing.perParticipantCost === 355, pricing);
check("the services total leaves it out", pricing.serviceTotals.total === 1350 && pricing.subtotal === 1350);
check("no services, no charge", computeTripPricing(DEFAULT_SERVICES_DRAFT, people, 5).total === 0 && facilitationCharge(0, 5) === 0);

const snapshot = createCostSnapshot(pricing, []);
check("a snapshot keeps the charge", snapshot.facilitationCharge === 68 && snapshot.total === 1418);
check("an unchanged trip has no delta", pricingDelta(pricing, snapshot) === 0);
check("a changed service does", pricingDelta(computeTripPricing(withVehicle(2000), people, 5), snapshot) === 650);
const { facilitationCharge: _charge, ...old } = { ...snapshot, total: 1350 };
void _charge;
check("an older snapshot without the charge isn't seen as changed", pricingDelta(pricing, old) === 0);

const higher = computeTripPricing(withVehicle(1350), people, 7);
check("an admin's 7% is used", higher.facilitationCharge === 95 && higher.total === 1445, higher);
check("a changed percentage alone isn't a changed trip", pricingDelta(higher, snapshot) === 0);
check("a snapshot keeps its own percentage", snapshotFacilitationPercent(createCostSnapshot(higher, [])) === 7);
check("a snapshot without one was at 5%", snapshotFacilitationPercent(old) === 5);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
