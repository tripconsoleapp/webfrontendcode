#!/usr/bin/env node
/**
 * Reads CSV files from data-source/ (places, stays, vehicles, routes, rush,
 * partners), validates them, and writes the JSON files lib/plan/data/*
 * reads from. Lets the team edit trip data in Google Sheets without
 * touching code or a backend.
 *
 * destinations.json itself (name, region, bestMonths, typicalDays) is NOT
 * regenerated here — there's no destinations.csv. Only its rushPeriods
 * array is replaced, from rush.csv, keyed by destinationId.
 *
 * Usage: npm run plan:import
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SOURCE_DIR = join(ROOT, "data-source");
const DATA_DIR = join(ROOT, "lib", "plan", "data");

const errors = [];
function fail(msg) {
  errors.push(msg);
}

// ---------------------------------------------------------------------
// Minimal RFC4180-ish CSV parser: quoted fields, doubled "" escapes,
// \r\n or \n line endings. Good enough for a small, team-maintained sheet
// export — not meant to handle arbitrary CSV in the wild.
// ---------------------------------------------------------------------
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      pushField();
    } else if (c === "\r") {
      // skip, \n follows
    } else if (c === "\n") {
      pushRow();
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) pushRow();

  const nonEmpty = rows.filter((r) => !(r.length === 1 && r[0] === ""));
  if (nonEmpty.length === 0) return [];
  const header = nonEmpty[0].map((h) => h.trim());
  return nonEmpty.slice(1).map((r) => {
    const obj = {};
    header.forEach((h, idx) => {
      obj[h] = (r[idx] ?? "").trim();
    });
    return obj;
  });
}

function readCsv(filename) {
  const path = join(SOURCE_DIR, filename);
  if (!existsSync(path)) {
    fail(`Missing ${filename} in data-source/`);
    return [];
  }
  return parseCsv(readFileSync(path, "utf8"));
}

// ---------------------------------------------------------------------
// Field helpers
// ---------------------------------------------------------------------
function num(value, field, rowLabel) {
  if (value === "" || value === undefined) {
    fail(`${rowLabel}: ${field} is missing`);
    return 0;
  }
  const n = Number(value);
  if (Number.isNaN(n)) {
    fail(`${rowLabel}: ${field} is not a number ("${value}")`);
    return 0;
  }
  return n;
}
function optionalNum(value, field, rowLabel) {
  if (value === "" || value === undefined) return null;
  const n = Number(value);
  if (Number.isNaN(n)) {
    fail(`${rowLabel}: ${field} is not a number ("${value}")`);
    return null;
  }
  return n;
}
function bool(value) {
  return String(value).trim().toLowerCase() === "true";
}
function list(value) {
  return value ? value.split("|").map((s) => s.trim()).filter(Boolean) : [];
}
function checkNotNegative(value, field, rowLabel) {
  if (value < 0) fail(`${rowLabel}: ${field} is negative (${value})`);
}

// ---------------------------------------------------------------------
// Load destinations.json for id cross-checks (hand-maintained, not
// regenerated here except for rushPeriods).
// ---------------------------------------------------------------------
const destinationsPath = join(DATA_DIR, "destinations.json");
const destinations = JSON.parse(readFileSync(destinationsPath, "utf8"));
const destinationIds = new Set(destinations.map((d) => d.id));

function checkDuplicates(ids, filename) {
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) fail(`${filename}: duplicate id "${id}"`);
    seen.add(id);
  }
}

// ---------------------------------------------------------------------
// partners.csv -> partners.json
// ---------------------------------------------------------------------
function importPartners() {
  const rows = readCsv("partners.csv");
  checkDuplicates(rows.map((r) => r.id), "partners.csv");
  return rows.map((r) => {
    const id = r.id;
    if (!id) {
      fail("partners.csv: row with empty id");
      return null;
    }
    const commissionRate = num(r.commissionRate, "commissionRate", id);
    checkNotNegative(commissionRate, "commissionRate", id);
    const profitShareRate = optionalNum(r.profitShareRate, "profitShareRate", id);
    if (profitShareRate !== null) checkNotNegative(profitShareRate, "profitShareRate", id);
    return {
      id,
      name: r.name,
      type: r.type,
      commissionRate,
      profitShareRate,
      revenueShareNote: r.revenueShareNote || "",
      gstNote: r.gstNote || "",
      verified: bool(r.verified),
    };
  }).filter(Boolean);
}

// ---------------------------------------------------------------------
// places.csv -> places.json
// ---------------------------------------------------------------------
function importPlaces() {
  const rows = readCsv("places.csv");
  checkDuplicates(rows.map((r) => r.id), "places.csv");
  return rows.map((r) => {
    const id = r.id;
    if (!id) {
      fail("places.csv: row with empty id");
      return null;
    }
    if (!destinationIds.has(r.destinationId)) {
      fail(`places.csv: ${id} references unknown destinationId "${r.destinationId}"`);
    }
    if (!r.lat || !r.lng) {
      fail(`places.csv: ${id} is missing coordinates`);
    }
    const lat = num(r.lat, "lat", id);
    const lng = num(r.lng, "lng", id);
    const entryFee = optionalNum(r.entryFee, "entryFee", id);
    if (entryFee !== null) checkNotNegative(entryFee, "entryFee", id);
    return {
      id,
      name: r.name,
      nameMl: r.nameMl,
      destinationId: r.destinationId,
      themes: list(r.themes),
      lat,
      lng,
      visitHours: num(r.visitHours, "visitHours", id),
      bestMonths: list(r.bestMonths).map(Number),
      closedDays: list(r.closedDays),
      timings: r.timings || null,
      entryFee,
      studentFriendly: bool(r.studentFriendly),
      notes: r.notes || "",
      verified: bool(r.verified),
    };
  }).filter(Boolean);
}

// ---------------------------------------------------------------------
// stays.csv -> stays.json
// ---------------------------------------------------------------------
function importStays(partnerIds) {
  const rows = readCsv("stays.csv");
  checkDuplicates(rows.map((r) => r.id), "stays.csv");
  return rows.map((r) => {
    const id = r.id;
    if (!id) {
      fail("stays.csv: row with empty id");
      return null;
    }
    if (!destinationIds.has(r.destinationId)) {
      fail(`stays.csv: ${id} references unknown destinationId "${r.destinationId}"`);
    }
    const partnerId = r.partnerId || null;
    if (partnerId && !partnerIds.has(partnerId)) {
      fail(`stays.csv: ${id} references unknown partnerId "${partnerId}"`);
    }
    const double = num(r.rateDouble, "rateDouble", id);
    const triple = num(r.rateTriple, "rateTriple", id);
    const quad = num(r.rateQuad, "rateQuad", id);
    const extraBedRate = num(r.extraBedRate, "extraBedRate", id);
    for (const [field, value] of [["rateDouble", double], ["rateTriple", triple], ["rateQuad", quad], ["extraBedRate", extraBedRate]]) {
      checkNotNegative(value, field, id);
    }
    return {
      id,
      name: r.name,
      destinationId: r.destinationId,
      type: r.type,
      partnerId,
      roomRates: { double, triple, quad },
      extraBedRate,
      maxExtraBedsPerRoom: num(r.maxExtraBedsPerRoom, "maxExtraBedsPerRoom", id),
      checkInTime: r.checkInTime,
      checkOutTime: r.checkOutTime,
      studentFriendly: bool(r.studentFriendly),
      verified: bool(r.verified),
      fieldNote: r.fieldNote || "",
    };
  }).filter(Boolean);
}

// ---------------------------------------------------------------------
// vehicles.csv -> vehicles.json
// ---------------------------------------------------------------------
function importVehicles(partnerIds) {
  const rows = readCsv("vehicles.csv");
  checkDuplicates(rows.map((r) => r.id), "vehicles.csv");
  return rows.map((r) => {
    const id = r.id;
    if (!id) {
      fail("vehicles.csv: row with empty id");
      return null;
    }
    const partnerId = r.partnerId || null;
    if (partnerId && !partnerIds.has(partnerId)) {
      fail(`vehicles.csv: ${id} references unknown partnerId "${partnerId}"`);
    }
    const ratePerKm = num(r.ratePerKm, "ratePerKm", id);
    const driverBattaPerDay = num(r.driverBattaPerDay, "driverBattaPerDay", id);
    const nightHaltCharge = num(r.nightHaltCharge, "nightHaltCharge", id);
    const tollPer100Km = num(r.tollPer100Km, "tollPer100Km", id);
    for (const [field, value] of [["ratePerKm", ratePerKm], ["driverBattaPerDay", driverBattaPerDay], ["nightHaltCharge", nightHaltCharge], ["tollPer100Km", tollPer100Km]]) {
      checkNotNegative(value, field, id);
    }
    return {
      id,
      name: r.name,
      seats: num(r.seats, "seats", id),
      ratePerKm,
      minKmPerDay: num(r.minKmPerDay, "minKmPerDay", id),
      driverBattaPerDay,
      nightHaltCharge,
      tollPer100Km,
      largeBusRestricted: bool(r.largeBusRestricted),
      partnerId,
      verified: bool(r.verified),
      fieldNote: r.fieldNote || "",
    };
  }).filter(Boolean);
}

// ---------------------------------------------------------------------
// routes.csv -> routes.json
// ---------------------------------------------------------------------
function importRoutes(placeIds) {
  const rows = readCsv("routes.csv");
  checkDuplicates(rows.map((r) => r.id), "routes.csv");
  return rows.map((r) => {
    const id = r.id;
    if (!id) {
      fail("routes.csv: row with empty id");
      return null;
    }
    const ids = list(r.placeIds);
    for (const pid of ids) {
      if (!placeIds.has(pid)) fail(`routes.csv: ${id} references unknown place id "${pid}"`);
    }
    return {
      id,
      title: r.title,
      titleMl: r.titleMl,
      themes: list(r.themes),
      tripTypes: list(r.tripTypes),
      days: num(r.days, "days", id),
      placeIds: ids,
      notes: r.notes || "",
    };
  }).filter(Boolean);
}

// ---------------------------------------------------------------------
// rush.csv -> merged into destinations.json's rushPeriods
// ---------------------------------------------------------------------
function importRush() {
  const rows = readCsv("rush.csv");
  const byDest = new Map();
  for (const r of rows) {
    if (!destinationIds.has(r.destinationId)) {
      fail(`rush.csv: references unknown destinationId "${r.destinationId}"`);
      continue;
    }
    const rowLabel = `${r.destinationId}/${r.label}`;
    const period = {
      label: r.label,
      startMonth: num(r.startMonth, "startMonth", rowLabel),
      startDay: num(r.startDay, "startDay", rowLabel),
      endMonth: num(r.endMonth, "endMonth", rowLabel),
      endDay: num(r.endDay, "endDay", rowLabel),
      verified: bool(r.verified),
    };
    const list = byDest.get(r.destinationId) ?? [];
    list.push(period);
    byDest.set(r.destinationId, list);
  }
  return destinations.map((d) => ({ ...d, rushPeriods: byDest.get(d.id) ?? [] }));
}

// ---------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------
const partners = importPartners();
const partnerIds = new Set(partners.map((p) => p.id));
const places = importPlaces();
const placeIds = new Set(places.map((p) => p.id));
const stays = importStays(partnerIds);
const vehicles = importVehicles(partnerIds);
const routes = importRoutes(placeIds);
const destinationsWithRush = importRush();

if (errors.length > 0) {
  console.error(`\n${errors.length} error(s) — no files were written:`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

writeFileSync(join(DATA_DIR, "partners.json"), JSON.stringify(partners, null, 2) + "\n");
writeFileSync(join(DATA_DIR, "places.json"), JSON.stringify(places, null, 2) + "\n");
writeFileSync(join(DATA_DIR, "stays.json"), JSON.stringify(stays, null, 2) + "\n");
writeFileSync(join(DATA_DIR, "vehicles.json"), JSON.stringify(vehicles, null, 2) + "\n");
writeFileSync(join(DATA_DIR, "routes.json"), JSON.stringify(routes, null, 2) + "\n");
writeFileSync(destinationsPath, JSON.stringify(destinationsWithRush, null, 2) + "\n");

const unverifiedCount = (arr) => arr.filter((x) => x.verified === false).length;
const rushCount = destinationsWithRush.reduce((sum, d) => sum + d.rushPeriods.length, 0);
const rushDestCount = destinationsWithRush.filter((d) => d.rushPeriods.length > 0).length;

console.log("Import complete:");
console.log(`  partners:     ${partners.length} (${unverifiedCount(partners)} unverified)`);
console.log(`  places:       ${places.length} (${unverifiedCount(places)} unverified)`);
console.log(`  stays:        ${stays.length} (${unverifiedCount(stays)} unverified)`);
console.log(`  vehicles:     ${vehicles.length} (${unverifiedCount(vehicles)} unverified)`);
console.log(`  routes:       ${routes.length}`);
console.log(`  rush periods: ${rushCount} across ${rushDestCount} destinations (all unverified)`);
