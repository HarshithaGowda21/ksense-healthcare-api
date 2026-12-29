export function scoreBloodPressure(raw) {
  if (typeof raw !== "string" || !raw.includes("/")) {
    return { score: 0, invalid: true };
  }
  const parts = raw.trim().split("/");
  if (parts.length !== 2 || parts[0].trim() === "" || parts[1].trim() === "") {
    return { score: 0, invalid: true };
  }

  const sys = Number(parts[0].trim());
  const dia = Number(parts[1].trim());
  if (!Number.isFinite(sys) || !Number.isFinite(dia) || sys <= 0 || dia <= 0) {
    return { score: 0, invalid: true };
  }

  let sysStage = 0;
  if (sys >= 140) sysStage = 3;
  else if (sys >= 130) sysStage = 2;
  else if (sys >= 120) sysStage = 1;

  let diaStage = 0;
  if (dia >= 90) diaStage = 3;
  else if (dia >= 80) diaStage = 2;

  return { score: Math.max(sysStage, diaStage), invalid: false };
}

export function scoreTemperature(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return { score: 0, fever: false, invalid: true };
  }
  const temp = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(temp)) {
    return { score: 0, fever: false, invalid: true };
  }
  if (temp >= 101.0) return { score: 2, fever: true, invalid: false };
  if (temp >= 99.6) return { score: 1, fever: true, invalid: false };
  return { score: 0, fever: false, invalid: false };
}

export function scoreAge(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return { score: 0, invalid: true };
  }
  const age = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(age) || age < 0) {
    return { score: 0, invalid: true };
  }
  if (age > 65) return { score: 2, invalid: false };
  if (age >= 40) return { score: 1, invalid: false };
  return { score: 0, invalid: false };
}

export function evaluatePatients(patients) {
  const highRisk = new Set();
  const fever = new Set();
  const dataQuality = new Set();

  for (const p of patients) {
    const id = p.patient_id ?? p.id;
    const bpRaw = p.blood_pressure ?? p.bp;
    const tempRaw = p.temperature ?? p.temp;
    const ageRaw = p.age;

    const bp = scoreBloodPressure(bpRaw);
    const temp = scoreTemperature(tempRaw);
    const age = scoreAge(ageRaw);

    const totalScore = bp.score + temp.score + age.score;
    if (totalScore >= 4 && id) highRisk.add(id);
    if (temp.fever && id) fever.add(id);
    if ((bp.invalid || temp.invalid || age.invalid) && id) dataQuality.add(id);
  }

  return {
    high_risk_patients: [...highRisk],
    fever_patients: [...fever],
    data_quality_issues: [...dataQuality],
  };
}
