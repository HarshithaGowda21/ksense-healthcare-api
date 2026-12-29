const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchWithRetry(url, options, maxRetries = 5, fetcher = fetch) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await fetcher(url, options);
    if (res.ok) return res.json();

    if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
      const retryAfter = res.headers.get("retry-after");
      const baseDelay = retryAfter ? Number(retryAfter) * 1000 : 500 * 2 ** attempt;
      const jitter = Math.floor(Math.random() * 150);
      await sleep((Number.isFinite(baseDelay) ? baseDelay : 500) + jitter);
      continue;
    }

    const text = await res.text();
    throw new Error(`Request failed (${res.status}): ${text}`);
  }
}

export async function fetchAllPatients(baseUrl, apiKey, fetcher = fetch) {
  const patients = [];
  let page = 1;
  let hasNext = true;

  while (hasNext) {
    const url = `${baseUrl}/patients?page=${page}&limit=20`;
    const body = await fetchWithRetry(
      url,
      { headers: { "x-api-key": apiKey } },
      5,
      fetcher
    );

    const rows = Array.isArray(body.data)
      ? body.data
      : Array.isArray(body.patients)
        ? body.patients
        : [];
    patients.push(...rows);

    if (body.pagination && typeof body.pagination.hasNext === "boolean") {
      hasNext = body.pagination.hasNext;
    } else {
      hasNext = rows.length > 0;
    }

    page += 1;
    if (hasNext) await sleep(250);
  }

  return patients;
}
