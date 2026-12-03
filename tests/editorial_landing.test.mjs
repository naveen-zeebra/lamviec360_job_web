import assert from "node:assert/strict";
import {
  EDITORIAL_COPY,
  EDITORIAL_SALARY_BANDS,
  OFFER_GUIDE,
  computeSkillMatch,
  fillTemplate,
  formatEditorialDate,
  jobDetailHref,
  matchJobsToSkills,
  monogramOf,
  numericSalaryHint,
  parseJobSalaryRange,
} from "../components/home/editorial/copy.js";

assert.equal(monogramOf("Tre Xanh Software"), "TX");
assert.equal(monogramOf("VNG"), "VN");
assert.equal(monogramOf(""), "LV");

assert.equal(
  jobDetailHref({ id: 42, title: "Senior Backend Engineer" }),
  "/job-detail/senior-backend-engineer-42"
);

assert.equal(
  fillTemplate("Showing {from}-{to} / {total} companies", {
    from: 1,
    to: 4,
    total: 8,
  }),
  "Showing 1-4 / 8 companies"
);

assert.equal(
  formatEditorialDate({ created_at: "2026-11-05T10:00:00Z" }, "EN"),
  "05/11/2026"
);
assert.equal(formatEditorialDate({ postedVi: "Hôm nay" }, "VN"), "Hôm nay");

assert.equal(numericSalaryHint({ salary_min: 15_000_000, salary_max: 25_000_000 }), 25_000_000);
assert.deepEqual(parseJobSalaryRange({ salary: "20M – 35M VND (Gross)" }), {
  min: 20_000_000,
  max: 35_000_000,
  isNegotiable: false,
});
assert.deepEqual(parseJobSalaryRange({ salary: "Thỏa thuận" }), {
  min: null,
  max: null,
  isNegotiable: true,
});

const matches = matchJobsToSkills(
  [
    { id: 1, title: "Frontend Engineer", skills: ["React", "TypeScript"], isLive: true },
    { id: 2, title: "Accountant", skills: ["Excel", "Tax"], isLive: true },
  ],
  ["React", "TypeScript"]
);
assert.equal(matches.length, 1);
assert.equal(matches[0].job.id, 1);
assert.ok(matches[0].percent >= 80);

assert.ok(EDITORIAL_COPY.en.heroTitle);
assert.ok(EDITORIAL_COPY.vi.heroTitle);
assert.ok(EDITORIAL_COPY.en.resultsTitle && EDITORIAL_COPY.vi.resultsTitle);
assert.ok(EDITORIAL_COPY.en.companiesTitle && EDITORIAL_COPY.vi.companiesTitle);
assert.equal(EDITORIAL_COPY.en.houseCards.length, 3);
assert.equal(EDITORIAL_COPY.vi.houseCards.length, 3);
assert.equal(EDITORIAL_COPY.en.platformTools.length, 3);
assert.equal(EDITORIAL_COPY.vi.platformTools.length, 3);
assert.equal(EDITORIAL_SALARY_BANDS.length, 5);
assert.equal(OFFER_GUIDE.en.checklist.length, 5);
assert.equal(OFFER_GUIDE.vi.checklist.length, 5);

assert.equal(computeSkillMatch([], ["React"]), null);
assert.deepEqual(
  computeSkillMatch(["React", "TypeScript", "Node.js", "PostgreSQL"], ["React", "node.js"]),
  {
    matched: ["React", "Node.js"],
    missing: ["TypeScript", "PostgreSQL"],
    percent: 50,
  }
);

console.log("ALL EDITORIAL LANDING HELPER TESTS PASSED.");
