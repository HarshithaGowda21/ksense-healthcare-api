# Ksense DemoMed Healthcare API Assessment

## How I verified this
- Ran unit tests with `npm test` covering BP/temperature/age boundaries, mixed-stage BP readings, invalid/missing values, and mocked `429` retry + pagination behavior.
- Inspected fetched patient counts and `submission.json` before submitting to `/api/submit-assessment`.
- With more time, I would add schema validation per page and property-based tests for malformed strings.

## AI usage
- Used Gemini to scaffold the Node.js client, scoring logic, and test suite.
- Verified the actual response field names and pagination flags against live API output and kept API keys in `.env` (git-ignored).
