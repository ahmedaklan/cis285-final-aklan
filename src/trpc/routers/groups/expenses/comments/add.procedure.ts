import { addExpenseComment } from '@/lib/api'
import { expenseCommentSchema } from '@/lib/schemas'
import { baseProcedure } from '@/trpc/init'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

export const addExpenseCommentProcedure = baseProcedure
  .input(
    z.object({
      groupId: z.string().min(1).max(64),
      expenseId: z.string().min(1).max(64),
      authorId: z.string().min(1).max(64),
      body: expenseCommentSchema.shape.body,
    }),
  )
  .mutation(async ({ input: { groupId, expenseId, authorId, body } }) => {
    const parsed = expenseCommentSchema.safeParse({ body })
    if (!parsed.success) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'The comment must contain 1 to 500 characters.',
      })
    }

    const result = await addExpenseComment(
      groupId,
      expenseId,
      authorId,
      parsed.data.body,
    )
    if (!result.ok && result.reason === 'expense') {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Expense not found in this group.',
      })
    }
    if (!result.ok) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'The selected participant does not belong to this group.',
      })
    }

    return { comment: result.comment }
  })
