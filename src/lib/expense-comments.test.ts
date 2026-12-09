import {
  isValidExpenseCommentBody,
  normalizeExpenseCommentBody,
  participantBelongsToExpenseGroup,
  shouldShowExpenseCommentsEmptyState,
} from './expense-comments'
import { expenseCommentSchema } from './schemas'

describe('expense comments', () => {
  it('accepts valid comment input and trims it', () => {
    const parsed = expenseCommentSchema.parse({ body: '  Lunch was great  ' })

    expect(parsed.body).toBe('Lunch was great')
    expect(isValidExpenseCommentBody(parsed.body)).toBe(true)
  })

  it('rejects whitespace-only input', () => {
    expect(expenseCommentSchema.safeParse({ body: '   \n\t  ' }).success).toBe(
      false,
    )
  })

  it('accepts exactly 500 characters and rejects 501', () => {
    const boundary = 'x'.repeat(500)
    expect(expenseCommentSchema.safeParse({ body: boundary }).success).toBe(
      true,
    )
    expect(
      expenseCommentSchema.safeParse({ body: boundary + 'x' }).success,
    ).toBe(false)
  })

  it('checks that the selected author belongs to the expense group', () => {
    expect(participantBelongsToExpenseGroup('group-a', 'group-a')).toBe(true)
    expect(participantBelongsToExpenseGroup('group-a', 'group-b')).toBe(false)
    expect(participantBelongsToExpenseGroup('group-a', undefined)).toBe(false)
  })

  it('shows the empty state only after a successful empty list response', () => {
    expect(shouldShowExpenseCommentsEmptyState(false, [])).toBe(false)
    expect(shouldShowExpenseCommentsEmptyState(false, undefined)).toBe(false)
    expect(shouldShowExpenseCommentsEmptyState(true, [])).toBe(true)
    expect(shouldShowExpenseCommentsEmptyState(true, [{}])).toBe(false)
  })

  it('normalizes leading and trailing whitespace', () => {
    expect(normalizeExpenseCommentBody('  remember this  ')).toBe(
      'remember this',
    )
  })
})
