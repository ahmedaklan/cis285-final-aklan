# AI Log

## Prompt

> Inspect the existing Splitit code and create the two PlantUML diagrams for my CIS 285 final project.
>
> 1. Create design/final/architecture.puml. Show the browser, Next.js pages and components, tRPC routers, shared logic in src/lib, Prisma, and PostgreSQL. Label the arrows to show which parts call each other.
>
> 2. Create design/final/data-model.puml from prisma/schema.prisma. Include every existing model and enum, the main fields and types, and the relationships with their multiplicities.
>
> Record this prompt and what you produced in AI_LOG.md. Only work on these documentation files. Leave the app code unchanged and let me review the diagrams before committing.

## Produced

- Added `design/final/architecture.puml` with a PlantUML system architecture view covering the browser, Next.js pages and components, tRPC client and routers, shared `src/lib` logic, Prisma, and PostgreSQL. The arrows are labeled with call and data-flow relationships.
- Added `design/final/data-model.puml` with every Prisma model (`Group`, `Participant`, `Category`, `Expense`, `ExpenseDocument`, `RecurringExpenseLink`, `ExpensePaidFor`, and `Activity`) and every enum (`SplitMode`, `RecurrenceRule`, and `ActivityType`). The diagram includes the main fields and types, foreign keys, defaults, and relationship multiplicities.
- Added this log entry to record the request and its outputs.

No application source code was changed.

## F2 planning prompt

> Plan F2, Expense comments, for my CIS 285 final. Read the existing code and preserve Section 1 of docs/final/feature-plan.md. Give the plan the title “Feature plan: Expense comments” and finish Sections 2–4 in simple English. Keep the whole plan about 2–3 pages.
>
> Section 2: List the actual files we will change or add and what each does.
>
> Section 3: Write four functional requirements with Given/When/Then acceptance criteria. Cover adding a comment as a participant in the expense’s group, showing each comment with the author and time, keeping comments after refresh, and rejecting blank or overly long comments on the server. Choose and state a specific character limit. Include one nonfunctional requirement and what is out of scope.
>
> Section 4: Describe the Prisma model and migration name, tRPC procedures and server validation, and the expense edit page changes. Include a small UI sketch. Create design/final/sequence.puml showing how a comment goes from the UI through tRPC to Prisma, including what happens when validation fails.
>
> Review the plan against the existing code. Record the prompt, review findings, and any corrections in AI_LOG.md. Only create or update planning documents. Stop before implementation, commits, or pushes.

## F2 review findings

- Preserved Section 1 unchanged and replaced the earlier generic feature-plan title with “Feature plan: Expense comments.”
- Confirmed comments do not already exist in the application code.
- Confirmed expense editing is handled by `src/app/groups/[groupId]/expenses/[expenseId]/edit/page.tsx`, `edit-expense-form.tsx`, and `expense-form.tsx`.
- Planned comments only for existing expenses, because `ExpenseForm` uses `expense === undefined` to distinguish create mode from edit mode.
- Confirmed tRPC procedures use nested routers and Zod input schemas, so the plan adds a nested `comments` router with `list` and `add`.
- Chose a 500-character limit and planned to enforce trimming and length on the server in Zod.
- Designed `ExpenseComment` with an expense foreign key, participant author foreign key, text, and creation time.
- Planned a named migration at `20261209000000_add_expense_comments`.
- Added validation-failure branches and membership checks to the sequence diagram.

No implementation, app source, migration, commit, or push was performed.

## F2 implementation prompt

> Implement F2, Expense comments, in my Splitit Codespace. I’m on feature/aklan-final. First read docs/final/feature-plan.md and inspect the files it lists. Stay on this branch. Leave commits and pushes to me.
>
> 1. Add comments to the expense edit page. A participant can post a comment and see it after refreshing, with the author’s name and the saved creation time.
> 2. Follow the existing tRPC, Zod, Prisma, and UI patterns. Put new UI text in messages/en-US.json. On the server, trim the comment and reject it if it is empty or longer than 500 characters. Verify that the expense and the selected author belong to the same group.
> 3. Update prisma/schema.prisma and generate one new migration using npx prisma migrate dev --name add_expense_comments. Preserve the existing migrations, .devcontainer, and my Lab Test group. If Prisma asks to reset the database, stop and report the message.
> 4. Write at least three Jest unit tests next to the new logic. Cover valid input, whitespace-only input, and the 500-character boundary. Also test the group membership check.
> 5. Add npm run seed:demo. It must create a group with ID final-demo, three participants, a few expenses, and sample comments. Run it twice and verify the second run creates no duplicates.
> 6. Run npm test and npm run check-types. Fix any problems introduced by these changes. Add a Test results table to docs/final/feature-plan.md with one row per functional requirement, how it was tested, and the actual result. Mark any unperformed browser checks as pending.
> 7. Update AI_LOG.md with this prompt, what you changed, and the checks you ran. Finish by listing the files I need to review and commit.

## F2 implementation summary

- Stayed on `feature/aklan-final`.
- Added `ExpenseComment` to Prisma with expense and participant relations, a 500-character Zod input schema, tRPC list/add procedures, and shared API helpers.
- Added the comment UI to existing expense edit pages. It loads comments, shows author names and saved timestamps, trims input, and displays server errors.
- Added `ExpenseComments` English text to `messages/en-US.json`.
- Generated and applied migration `20261209055432_add_expense_comments`; Prisma did not request a reset.
- Added Jest coverage for valid input, trimming, whitespace-only input, the 500-character boundary, and group membership.
- Added `npm run seed:demo` and ran it twice. Final counts were 1 demo group, 3 participants, 3 expenses, and 3 comments.
- Changed the comment submit control to a button inside the existing expense page, avoiding a nested HTML form.
- Ran `npm test -- --runInBand`: 44 suites and 520 tests passed.
- Ran `npm run check-types`: passed.
- Updated the feature plan with actual test results and marked browser-only checks as pending.

No commits or pushes were created.

## Follow-up prompt

> Create docs/final/feature-plan.md and write Section 1, “Existing system,” in simple English.
>
> 1. Explain design/final/architecture.puml in one short paragraph.
> 2. Explain design/final/data-model.puml in one short paragraph. Use the $30 Lunch example to explain how Ahmed can pay while Ahmed, Jane, and Jack each have a share.
> 3. Trace what happens when I click Create to save Lunch. Follow the actual code from the React form through the tRPC procedure, server-side validation, and Prisma database write. Name the real file paths and functions at each step.
>
> Add this prompt and a short summary of the work to AI_LOG.md. Only edit these two Markdown files. Leave the changes for me to review before committing.

## Follow-up work

- Added `docs/final/feature-plan.md` with Section 1, “Existing system.”
- Explained the architecture and data-model diagrams in short, simple paragraphs.
- Used the $30 Lunch example to describe Ahmed as payer and Ahmed, Jane, and Jack as share participants.
- Traced the actual Create flow from `ExpenseForm` through tRPC input validation and `createExpense` in Prisma.
- Appended this prompt and summary to `AI_LOG.md`.

No application source code was changed.
