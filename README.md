# MarcusArmedFT
Marcus Armed - Firearms Training

## My Matches (homepage ticker and matches.html)

The match ticker on the homepage and the My Matches page (matches.html) list only the
matches I'm registered for. Both read `my-matches.json`. To add a match, add an entry to
`matches`, change `updated` to today's date, and commit:

```json
{
  "updated": "2027-01-05",
  "matches": [
    {
      "name": "WNYPPL Monthly Match",
      "date": "2027-01-10",
      "club": "WNYPPL",
      "city": "Buffalo",
      "state": "NY",
      "url": "https://practiscore.com/your-match-page/register",
      "squad": "Squad 3",
      "division": "Carry Optics"
    }
  ]
}
```

Only `name` and `date` (YYYY-MM-DD) are required. For a match over more than one day, add
`"endDate": "2027-03-14"`. `club`, `city`, `state`, `url`, `squad` and `division` are optional. `linkLabel` sets the link's words (default "Match page"), and `"pending": true` shows the match as pending confirmation.
A match drops off the list by itself after its last day, so old entries can stay or be deleted.
