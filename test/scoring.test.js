import test from "node:test";
import assert from "node:assert/strict";
import {
  scoreBloodPressure,
  scoreTemperature,
  scoreAge,
  evaluatePatients,
} from "../src/scoring.js";
import { fetchAllPatients } from "../src/client.js";

test("BP boundaries and mixed stages", () => {
  assert.deepEqual(scoreBloodPressure("119/79"), { score: 0, invalid: false });
  assert.deepEqual(scoreBloodPressure("120/79"), { score: 1, invalid: false });
  assert.deepEqual(scoreBloodPressure("129/79"), { score: 1, invalid: false });
  assert.deepEqual(scoreBloodPressure("130/79"), { score: 2, invalid: false });
  assert.deepEqual(scoreBloodPressure("139/89"), { score: 2, invalid: false });
  assert.deepEqual(scoreBloodPressure("140/70"), { score: 3, invalid: false });
  assert.deepEqual(scoreBloodPressure("125/92"), { score: 3, invalid: false });
});

test("Temperature boundaries", () => {
  assert.deepEqual(scoreTemperature(99.5), { score: 0, fever: false, invalid: false });
  assert.deepEqual(scoreTemperature(99.6), { score: 1, fever: true, invalid: false });
  assert.deepEqual(scoreTemperature(100.9), { score: 1, fever: true, invalid: false });
  assert.deepEqual(scoreTemperature(101.0), { score: 2, fever: true, invalid: false });
});

test("Age boundaries", () => {
  assert.deepEqual(scoreAge(39), { score: 0, invalid: false });
  assert.deepEqual(scoreAge(40), { score: 1, invalid: false });
  assert.deepEqual(scoreAge(65), { score: 1, invalid: false });
  assert.deepEqual(scoreAge(66), { score: 2, invalid: false });
});

test("Invalid and missing fields score 0 and flag data quality", () => {
  for (const badBp of ["150/", "/90", "INVALID", "N/A", null, "", undefined]) {
    assert.deepEqual(scoreBloodPressure(badBp), { score: 0, invalid: true });
  }
  for (const badTemp of ["TEMP_ERROR", "invalid", null, "", undefined]) {
    assert.deepEqual(scoreTemperature(badTemp), { score: 0, fever: false, invalid: true });
  }
  for (const badAge of ["fifty-three", "unknown", null, "", undefined]) {
    assert.deepEqual(scoreAge(badAge), { score: 0, invalid: true });
  }

  const out = evaluatePatients([
    { patient_id: "P1", blood_pressure: "150/", temperature: 101.5, age: 70 },
    { patient_id: "P2", blood_pressure: "110/70", temperature: "TEMP_ERROR", age: 30 },
  ]);
  assert.deepEqual(out.high_risk_patients, ["P1"]);
  assert.deepEqual(out.fever_patients, ["P1"]);
  assert.deepEqual(out.data_quality_issues, ["P1", "P2"]);
});

test("fetchAllPatients retries 429 and paginates", async () => {
  let calls = 0;
  const mockFetch = async (url) => {
    calls += 1;
    if (calls === 1) {
      return new Response("rate limited", { status: 429, headers: { "retry-after": "0" } });
    }
    if (url.includes("page=1")) {
      return new Response(
        JSON.stringify({
          data: [{ patient_id: "DEMO001", blood_pressure: "120/80", temperature: 98.6, age: 45 }],
          pagination: { hasNext: true },
        }),
        { status: 200 }
      );
    }
    return new Response(
      JSON.stringify({
        data: [{ patient_id: "DEMO002", blood_pressure: "145/95", temperature: 101.2, age: 70 }],
        pagination: { hasNext: false },
      }),
      { status: 200 }
    );
  };

  const rows = await fetchAllPatients("https://example.test/api", "key", mockFetch);
  assert.equal(rows.length, 2);
});
