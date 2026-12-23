import './release-data.js';

// The opening paragraph of each archived RoyaleAPI season report gives its start.
const archivedSeasons = [
  ['32', '2022-02-07'],
  ['33', '2022-03-07'],
  ['35', '2022-05-02'],
  ['36', '2022-06-06'],
  ['37', '2022-07-04'],
  ['38', '2022-08-01'],
  ['39', '2022-09-05'],
  ['40', '2022-10-03'],
  ['41', '2022-11-07'],
  ['42', '2022-12-05'],
  ['43', '2023-01-02'],
  ['44', '2023-02-06'],
  ['45', '2023-03-06'],
  ['46', '2023-04-03'],
  ['47', '2023-05-01'],
].map(([id, start]) => ({ id, start, sourceUrl: 'https://royaleapi.com/blog/season' + id }));

const supplementalSeasons = [
  {
    id: '29',
    start: '2021-11-01',
    sourceUrl: 'https://royaleapi.com/blog/champions-update-season-29-sneak-peek',
    quote: 'Season 29 starts on Monday, November 1, 2021.',
  },
  {
    id: '30',
    start: '2021-12-06',
    sourceUrl: 'https://note.com/kabutom/n/nf087b0b442df?hl=en',
    quote: 'Season Start: December 06, 2021',
  },
  {
    id: '31',
    start: '2022-01-03',
    sourceUrl: 'https://www.rakda3.net/clash-royale-season-202201/',
    quote: '〖シーズン開始〗2022/1/3（月）17:00',
  },
  {
    id: '34',
    start: '2022-04-04',
    sourceUrl: 'https://note.com/kabutom/n/n88c5b4384c91?hl=en',
    quote: 'Season start: April 4, 2022',
  },
  {
    id: '78',
    start: '2025-12-01',
    sourceUrl: 'https://note.com/kabutom/n/na7dbe01adb5f?hl=en',
    quote: 'Start/End: 2025/12/1 (Mon) - 2026/1/5 (Mon)',
  },
  {
    id: '87',
    start: '2026-09-07',
    sourceUrl: 'https://note.com/kabutom/n/nd817b8ef5aee?hl=en',
    quote: 'September 7 (Mon) New season begins',
  },
  {
    id: '89',
    start: '2026-11-02',
    endExclusive: '2026-12-07',
    sourceUrl: 'https://royaleapi.com/blog/season-89-november-2026-season-info',
    quote: 'Giant (November 2 - December 7, Full Season)',
  },
  {
    id: '90',
    start: '2026-12-07',
    endExclusive: '2027-01-04',
    sourceUrl: 'https://note.com/kabutom/n/n539d63307704',
    quote: '開始終了：12/7(月)～2027/1/4(月)',
  },
];

// Supplemental reports can add confirmed end dates to the release archive.
const seasonById = new Map(
  [...archivedSeasons, ...globalThis.RELEASE_DATA.seasons, ...supplementalSeasons].map(season => [season.id, season]),
);
const monthFormatter = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function previousDay(date) {
  const day = new Date(date + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
}

export const CLASSIC_SEASONS = [...seasonById.values()]
  .sort((first, second) => second.start.localeCompare(first.start))
  .map(({ id, start, endExclusive }) => {
    const nextSeason = seasonById.get(String(Number(id) + 1));
    const endBoundary = endExclusive ?? nextSeason?.start;
    const month = monthFormatter.format(new Date(start + 'T00:00:00Z'));
    return {
      id,
      label: `Season ${id} · ${month}`,
      start,
      end: endBoundary && endBoundary > start ? previousDay(endBoundary) : null,
    };
  });
