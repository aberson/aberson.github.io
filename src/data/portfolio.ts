/**
 * portfolio.ts — the one reader of `src/data/portfolio.json`.
 *
 * `portfolio.json` is a HAND-KEPT list of the projects shown in the Work section
 * (it was a dev-observatory export until 2026-12-23). Edit it directly. This
 * module Zod-validates the file at build time, so a malformed row fails
 * `astro build` loudly instead of rendering a half-blank Work section.
 */
// `astro/zod` is the Zod instance Astro's content layer already bundles (the same
// import content.config.ts uses); using it keeps zod off the direct dependency list.
import { z } from "astro/zod";
import portfolioData from "./portfolio.json";

/** The Work-section groups, in display order. */
export const GROUPS = [
  "flagship",
  "utility",
  "tools",
  "fun",
  "professional",
  "third-party",
] as const;

export type Group = (typeof GROUPS)[number];

/**
 * One project row. Nullable fields (`card`, `repo_url`, `live_url`,
 * `contribution`) are written as null, never omitted: a private repo has
 * `repo_url: null` (the site renders a linkless name), a project with no long
 * text has `card: null`, and so on.
 */
const projectSchema = z.object({
  slug: z.string(),
  name: z.string(),
  group: z.enum(GROUPS),
  tag: z.string(),
  blurb: z.string(),
  card: z.string().nullable(),
  repo_url: z.string().nullable(),
  live_url: z.string().nullable(),
  contribution: z.string().nullable(),
});

export type PortfolioProject = z.infer<typeof projectSchema>;

const portfolioSchema = z.object({
  _comment: z.string().optional(),
  version: z.literal(2),
  /** ISO date the list was last edited by hand. */
  updated: z.string(),
  projects: z.array(projectSchema),
});

// `.parse` throws a ZodError at build time on any malformed row (missing field,
// wrong type, unknown `group`), so a bad edit turns the deploy red.
const portfolio = portfolioSchema.parse(portfolioData);

/** All listed projects, in file order. */
export const PROJECTS: PortfolioProject[] = portfolio.projects;

/** Projects in one group, in file order. */
export function byGroup(group: Group): PortfolioProject[] {
  return PROJECTS.filter((project) => project.group === group);
}

/**
 * Per-group counts, pinned. A mismatch means a project was added, removed or
 * moved to another group; the build fails here so that change is always made on
 * purpose. Update these in the same commit as the edit to `portfolio.json`.
 */
export const EXPECTED_GROUP_COUNTS: Record<Group, number> = {
  flagship: 4,
  utility: 4,
  tools: 5,
  fun: 4,
  professional: 1,
  "third-party": 2,
};

for (const group of GROUPS) {
  const actual = byGroup(group).length;
  const expected = EXPECTED_GROUP_COUNTS[group];
  if (actual !== expected) {
    throw new Error(
      `portfolio.json group "${group}" has ${actual} project(s), expected ${expected}. ` +
        `If the change is intended, update EXPECTED_GROUP_COUNTS in ` +
        `src/data/portfolio.ts in the same commit.`,
    );
  }
}
