import fs from "node:fs";
import { fetchAllPatients } from "./client.js";
import { evaluatePatients } from "./scoring.js";

const baseUrl = process.env.KSENSE_BASE_URL;
const apiKey = process.env.KSENSE_API_KEY;

if (!baseUrl || !apiKey) {
  throw new Error("Missing KSENSE_BASE_URL or KSENSE_API_KEY in environment.");
}

const patients = await fetchAllPatients(baseUrl, apiKey);
console.log(`Fetched ${patients.length} patient records.`);
if (patients.length > 0) {
  console.log("Sample keys:", Object.keys(patients[0]));
}

const payload = evaluatePatients(patients);
fs.writeFileSync("submission.json", JSON.stringify(payload, null, 2));
console.log("Wrote submission.json:", {
  high_risk_patients: payload.high_risk_patients.length,
  fever_patients: payload.fever_patients.length,
  data_quality_issues: payload.data_quality_issues.length,
});

if (process.argv.includes("--submit")) {
  const res = await fetch(`${baseUrl}/submit-assessment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  console.log("Submit status:", res.status);
  console.log(body);
}
