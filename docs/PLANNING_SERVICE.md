# Planning service

Other apps can ask Panjika to plan study or work time. Panjika gets times and
lengths only, never titles or names, and stores nothing.

The service is off until the server has `PANJIKA_SERVICE_KEY` (at least 32
characters). The caller sends the same key.

```
POST /api/v1/plan
Authorization: Bearer <PANJIKA_SERVICE_KEY>
```

```json
{
  "now": "2026-12-26T04:00:00Z",
  "utcOffsetMinutes": 360,
  "dayStart": 420,
  "dayEnd": 1320,
  "preferredFrom": 900,
  "horizonDays": 8,
  "maxBlockMinutes": 90,
  "skipDays": [],
  "busy": [{ "start": "2026-12-26T08:00:00Z", "end": "2026-12-26T09:30:00Z" }],
  "tasks": [{ "ref": "t1", "minutes": 180, "due": "2026-12-28T17:59:00Z" }]
}
```

`dayStart`, `dayEnd` and `preferredFrom` are minutes of the caller's local day.
The answer has `blocks` (`ref`, `start`, `end`) to show the person for a yes, and
`unplaced` (`ref`, `minutes`) for work that had no free time before it was due.

It follows fixed rules. No AI model is involved.
