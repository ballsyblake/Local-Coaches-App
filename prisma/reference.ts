/**
 * Reference data the app ships with. Football only for now; another sport is
 * another entry in SPORTS, not a code change.
 *
 * Synced on every boot by scripts/sync-reference.ts, additively: rows are
 * matched on slug, a name edited by an admin is left alone, and nothing is
 * deleted — a level a coach already holds can't vanish from under them.
 */

export type SportSeed = {
  slug: string;
  name: string;
  accreditations: {
    slug: string;
    name: string;
    levels: { slug: string; name: string; rank: number }[];
  }[];
  ageGroups: { slug: string; name: string }[];
  competitionLevels: { slug: string; name: string; rank: number }[];
};

export const SPORTS: SportSeed[] = [
  {
    slug: "football",
    name: "Football",
    accreditations: [
      {
        // One ladder from the first community certificate to the top diploma,
        // so a higher award satisfies a lower requirement.
        slug: "outfield",
        name: "Coaching pathway",
        levels: [
          { slug: "grassroots-certificate", name: "Grassroots Certificate", rank: 1 },
          { slug: "skill-training-certificate", name: "Skill Training Certificate", rank: 2 },
          { slug: "game-training-certificate", name: "Game Training Certificate", rank: 3 },
          { slug: "c-diploma", name: "C Diploma", rank: 4 },
          { slug: "b-diploma", name: "B Diploma", rank: 5 },
          { slug: "a-diploma", name: "A Diploma", rank: 6 },
          { slug: "pro-diploma", name: "Pro Diploma", rank: 7 },
        ],
      },
      {
        slug: "goalkeeping",
        name: "Goalkeeping",
        levels: [
          { slug: "gk-certificate", name: "Goalkeeping Certificate", rank: 1 },
          { slug: "gk-diploma", name: "Goalkeeping Diploma", rank: 2 },
        ],
      },
    ],
    ageGroups: [
      { slug: "u6-u8", name: "Under 6–8" },
      { slug: "u9-u11", name: "Under 9–11" },
      { slug: "u12-u13", name: "Under 12–13" },
      { slug: "u14-u16", name: "Under 14–16" },
      { slug: "u17-u18", name: "Under 17–18" },
      { slug: "senior", name: "Senior" },
      { slug: "masters", name: "Masters (35+)" },
    ],
    competitionLevels: [
      { slug: "social", name: "Social / recreational", rank: 1 },
      { slug: "community", name: "Community competitive", rank: 2 },
      { slug: "development", name: "Development / representative", rank: 3 },
      { slug: "state-league", name: "State league", rank: 4 },
      { slug: "top-state-tier", name: "Top state tier", rank: 5 },
    ],
  },
];
