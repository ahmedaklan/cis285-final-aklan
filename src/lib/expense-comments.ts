export const EXPENSE_COMMENT_MAX = 500

export function normalizeExpenseCommentBody(body: string): string {
  return body.trim()
}

export function isValidExpenseCommentBody(body: string): boolean {
  const normalized = normalizeExpenseCommentBody(body)
  return normalized.length > 0 && normalized.length <= EXPENSE_COMMENT_MAX
}

export function participantBelongsToExpenseGroup(
  expenseGroupId: string,
  authorGroupId: string | null | undefined,
): boolean {
  return (
    authorGroupId !== null &&
    authorGroupId !== undefined &&
    expenseGroupId === authorGroupId
  )
}

export function shouldShowExpenseCommentsEmptyState(
  isSuccess: boolean,
  comments: readonly unknown[] | undefined,
): boolean {
  return isSuccess && comments?.length === 0
}
