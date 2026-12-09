# Feature plan: Expense comments

## Section 1: Existing system

The [architecture diagram](../../design/final/architecture.puml) shows how a request moves through Splitit. A user works in the browser, where Next.js pages and React components use the tRPC React client to call `/api/trpc`. The tRPC endpoint sends the request to the application routers, such as the groups and categories routers. Routers use shared code in `src/lib` for data access and calculations, and the Prisma client sends SQL through the PostgreSQL adapter to the database.

The [data model diagram](../../design/final/data-model.puml) shows the database models and how they are related. It includes `Group`, `Participant`, `Category`, `Expense`, `ExpenseDocument`, `RecurringExpenseLink`, `ExpensePaidFor`, and `Activity`, as well as the `SplitMode`, `RecurrenceRule`, and `ActivityType` enums. The key split example is Lunch for $30. Ahmed is stored as the payer by setting `Expense.paidById` to Ahmed's participant ID, while Ahmed, Jane, and Jack are stored as three `ExpensePaidFor` rows. For an even split, the expense amount is stored as 3000 cents and each participant receives a $10 share. The `ExpensePaidFor` table uses the expense ID and participant ID as a composite key, so each person has one share row for that expense.

When I enter Lunch and click **Create**, the browser starts in `src/app/groups/[groupId]/expenses/expense-form.tsx`. The form is wrapped by `ExpenseForm`, which uses `zodResolver(expenseFormSchema)` to validate values with `expenseFormSchema` from `src/lib/schemas.ts`. Clicking the submit button runs the form's `onSubmit={form.handleSubmit(submit)}` handler, and the `submit` function converts dollar amounts to minor units, converts by-amount shares to cents, and removes unnecessary currency-conversion fields. It then calls the `onSubmit` callback passed to `ExpenseForm`.

For create pages, that callback is defined in `src/app/groups/[groupId]/expenses/create-expense-form.tsx`, inside `CreateExpenseForm`. It calls `createExpenseMutateAsync` on `trpc.groups.expenses.create.useMutation()` with the group ID, form values, active participant ID, and the pre-minted expense ID. The tRPC HTTP endpoint in `src/app/api/trpc/[trpc]/route.ts` receives the call and dispatches it through `appRouter` in `src/trpc/routers/_app.ts` to `createGroupExpenseProcedure` in `src/trpc/routers/groups/expenses/create.procedure.ts`.

`createGroupExpenseProcedure` performs server-side tRPC input validation again. Its input schema checks the group ID and expense ID and includes `expenseFormSchema`, which checks required fields, title and note lengths, amount limits, split shares, and percentage or amount totals. If validation fails, the procedure does not write to the database. If it passes, the procedure calls `createExpense` from `src/lib/api.ts`.

Inside `createExpense` in `src/lib/api.ts`, the code loads the group with `getGroup`, verifies that the payer and all selected participants belong to that group, logs a `CREATE_EXPENSE` activity, and prepares any recurring expense link. It then calls `prisma.expense.create` to write the expense. The nested `paidFor.createMany` data creates one `ExpensePaidFor` row for Ahmed, Jane, and Jack, and optional document data creates `ExpenseDocument` rows. `src/lib/prisma.ts` provides the shared Prisma client, using `PrismaPg` and `POSTGRES_PRISMA_URL`, and the write is sent to PostgreSQL according to `prisma/schema.prisma`. After success, `CreateExpenseForm` invalidates expense and statistics queries and redirects to `/groups/${group.id}`.

## Section 2: Files to change or add

- `prisma/schema.prisma` - Add the `ExpenseComment` model and relations to `Expense` and `Participant`.
- `prisma/migrations/20261209000000_add_expense_comments/migration.sql` - Create the comment table, foreign keys, and a useful lookup index.
- `src/lib/schemas.ts` - Add a shared comment input schema. The text will be trimmed, reject blank text, and allow at most 500 characters.
- `src/lib/api.ts` - Add server helpers to list comments and create a comment. These helpers will use the existing Prisma client and keep database work in one place.
- `src/trpc/routers/groups/expenses/index.ts` - Add a nested `comments` router to the existing expense router.
- `src/trpc/routers/groups/expenses/comments/index.ts` - New router that exposes `list` and `add` comment procedures.
- `src/trpc/routers/groups/expenses/comments/list.procedure.ts` - New query. It accepts a group and expense ID and returns saved comments in oldest-first order.
- `src/trpc/routers/groups/expenses/comments/add.procedure.ts` - New mutation. It validates input, checks group membership, and creates the comment.
- `src/app/groups/[groupId]/expenses/expense-comments.tsx` - New client component that loads comments, shows the author and time, and submits a new comment.
- `src/app/groups/[groupId]/expenses/expense-form.tsx` - Render `<ExpenseComments>` below the expense fields when an existing expense is open for editing. It will not appear while creating an expense.
- `src/app/groups/[groupId]/expenses/edit-expense-form.tsx` - Provide the group ID, expense ID, and active participant ID to the comment component where needed.
- `src/lib/api.test.ts` - Add focused tests for comment database helpers and comment ordering.
- `src/lib/schemas.test.ts` - Add validation tests for blank comments and comments longer than 500 characters.

## Section 3: Functional requirements

**FR-1: Add a comment**

- **Given** Ahmed is a participant in a group that contains the Lunch expense
- **When** Ahmed enters a valid comment and submits it
- **Then** the system saves Ahmed as the author, adds the comment to Lunch, and displays it in the expense comment list
- **Given** Ahmed is not a participant in Lunch's group
- **When** Ahmed tries to add a comment
- **Then** the server rejects the request and does not create a comment

**FR-2: Show author and time**

- **Given** Lunch has one or more saved comments
- **When** a participant opens the expense edit page
- **Then** each comment shows the author's participant name and the date and time it was created
- **Given** two comments have different authors or times
- **When** the comment list is displayed
- **Then** the comments remain in creation order, oldest first

**FR-3: Keep comments after refresh**

- **Given** Ahmed has added a comment to Lunch
- **When** the participant refreshes the browser or leaves and returns to the edit page
- **Then** the comment is still shown in the comment list

**FR-4: Reject blank or long comments on the server**

- **Given** a participant submits a comment
- **When** the text is empty or contains only spaces
- **Then** the server rejects it and creates no row
- **Given** a participant submits comment text longer than **500 characters**
- **When** the tRPC mutation receives the request
- **Then** the server rejects it and creates no row
- The 500-character limit includes spaces. Leading and trailing spaces may be trimmed before saving.

**NFR-1: Response time**

- When a valid comment is submitted on a normal local or hosted connection, the comment should appear in the UI within 2 seconds after the server accepts it. The comment query should not load expense data or unrelated groups.

**Out of scope**

- Editing or deleting comments
- Replies, reactions, attachments, and rich text
- Email or push notifications
- Hiding comments by role or private-comment permissions
- Anonymous comments

## Section 4: Design

### Data model and migration

The Prisma model is `ExpenseComment`:

- `id: String` is the primary key.
- `expenseId: String` is a foreign key to `Expense`.
- `authorId: String` is a foreign key to `Participant`.
- `body: String` is stored as text.
- `createdAt: DateTime` defaults to the current time.

`Expense` gains a `comments` relation, and `Participant` gains an `expenseComments` relation. Prisma generated the SQL migration as `20261209055432_add_expense_comments`. It creates the `ExpenseComment` table, adds cascade foreign keys to `Expense` and `Participant`, and adds an index on `(expenseId, createdAt)` for loading one expense's comments in time order.

Deleting an expense or participant will cascade-delete that comment. The server also verifies that the author belongs to the expense's group, so a database ID cannot bypass this feature rule.

### tRPC procedures and validation

The expense router gains `comments` and exposes `comments.list` and `comments.add`.

- `comments.list` accepts `groupId` and `expenseId`. It checks the expense belongs to the group and returns comments with the author's `id` and `name`, ordered by `createdAt` ascending.
- `comments.add` accepts `groupId`, `expenseId`, `authorId`, and `body`. Before any database write, Zod trims the body and requires 1 to 500 characters. It also checks that the expense exists in the group and that `authorId` belongs to that same group. If a check fails, it returns a clear `BAD_REQUEST`, `FORBIDDEN`, or `NOT_FOUND` tRPC error.

The app will use a shared `ExpenseCommentInput` type derived from the Zod schema in `src/lib/schemas.ts`. The procedure will call helper functions in `src/lib/api.ts`. `addExpenseComment` creates the row with Prisma, while `getExpenseComments` reads it. The UI should also disable an empty submit button and show a character count near the text box.

### Expense edit page

The existing edit route is `src/app/groups/[groupId]/expenses/[expenseId]/edit/page.tsx`. It renders `EditExpenseForm`, which already loads the group and expense through tRPC. The edit form is `src/app/groups/[groupId]/expenses/edit-expense-form.tsx`, and it will pass the expense and active participant context to `ExpenseForm`.

`ExpenseForm` in `src/app/groups/[groupId]/expenses/expense-form.tsx` already separates create and edit behavior with `expense === undefined`. The comment section should be rendered only in edit mode, outside the main expense save form or as a separate card inside the page. This keeps comment submission separate from changing the expense itself.

**Small UI sketch**

```text
+------------------------------------------------------+
| Lunch                                    [Save] [Delete]|
+------------------------------------------------------+
| Title: Lunch       Amount: $30                       |
| Paid by: Ahmed     Split: Evenly                     |
+------------------------------------------------------+
| Comments                                             |
| Ahmed  -  Dec 9, 2026 5:30 PM                        |
| Lunch cost $30 for all three of us.                  |
|                                                      |
| Jane   -  Dec 9, 2026 5:35 PM                        |
| I will pay Ahmed back later.                         |
|                                                      |
| [Write a comment...]                         0/500   |
|                                      [Add comment]  |
+------------------------------------------------------+
```

The comment component will use tRPC React hooks, invalidate the comment list after a successful mutation, and keep the existing expense save and delete behavior unchanged. The sequence for the request is shown in [sequence.puml](../../design/final/sequence.puml).

## Test results

| Requirement | How it was tested | Actual result |
|---|---|---|
| FR-1: Add a comment | On Lunch, Jane posted “Lunch refresh test.” | Passed: the comment was added and appeared once in the list. |
| FR-2: Show author and time | On Lunch, verified that “Lunch refresh test” showed Jane as the author and Dec 9, 2026, 1:33 AM as the timestamp. | Passed: the comment displayed the correct author and timestamp. |
| FR-3: Keep comments after refresh | Jane refreshed the Lunch expense after posting “Lunch refresh test.” | Passed: the comment still appeared once after refresh. |
| FR-4: Reject blank or long comments | Jane entered three spaces on Lunch; Add stayed disabled and the three existing comments remained. Jest tests also cover whitespace-only input and the 500/501-character boundary. | Passed: the blank submission was disabled and no comments were lost; Jest validation tests passed. |
| NFR-1: Comment response time | Manually tested adding a comment on Lunch; it appeared in under 1 second after clicking Add comment. | Passed for this attempt: the measured response was under the 2-second target. |
