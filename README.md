# AI Interview Coach

Practice interviews with AI scoring and feedback, built for freshers preparing for their first job.

Built by [Santhosh S](https://github.com/Santhoshsrm) · [LinkedIn](https://www.linkedin.com/in/santhosh-s-b23a40298)

## Features

- **Five tracks** — AI/ML, LLM/GenAI, Python, Data Analyst and HR Round
- **Levels** — Fresher, Intermediate and Advanced, with a 40-question bank, hints and AI-generated fresh questions
- **Practice timer** with voice or typed answers
- **AI scoring** — score out of 100 with Clarity / Depth / Structure breakdowns, strengths, fixes, a model answer and a follow-up question
- **Progress tracking** — attempts, average/best scores, per-track progress and history
- **Ask Coach chatbot** — explains tracks, scoring and concepts without writing your scored answers for you
- Starts empty — your attempts are your own

## Practice guide

New here? Start with the [7-day Practice Guide](docs/PRACTICE_GUIDE.md) — a
day-by-day plan across the five tracks, how the Clarity / Depth / Structure
scoring works, the STAR template for HR and project questions, and a
cheat-sheet of the topics each track covers.

## Answer review checklist

After each scored attempt, run the
[Answer Review Checklist](docs/ANSWER_REVIEW_CHECKLIST.md) — a 5-minute
review loop that turns the Clarity / Depth / Structure breakdown into one
fix, per-track checks, honest-answer rules for metrics you can defend, and
a weekly progress check.

## Tech stack

TypeScript · React · Tailwind CSS · Bun runtime · Drizzle ORM (server/database)

## How to run

```bash
bun install
bun run typecheck
bun run build
```

> Note: this is the clean source export of the app, built for the Muse Spaces runtime (`@hatch/space-sdk` is provided by that runtime). Database files, dependencies, build output and secrets are intentionally not included, and the app starts empty with no fake data.

## Author

Santhosh S — B.Tech Artificial Intelligence, SRM '25, building AI apps and products.
GitHub: https://github.com/Santhoshsrm · LinkedIn: https://www.linkedin.com/in/santhosh-s-b23a40298
