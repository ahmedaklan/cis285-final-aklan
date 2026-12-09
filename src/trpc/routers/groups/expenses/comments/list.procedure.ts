import { getExpenseComments } from '@/lib/api'
import { baseProcedure } from '@/trpc/init'
import { TRPCError } from '@trpc/server'
import { z } from 'zod'

export const listExpenseCommentsProcedure = baseProcedure
  .input(
    z.object({
      groupId: z.string().min(1).max(64),
      expenseId: z.string().min(1).max(64),
    }),
  )
  .query(async ({ input: { groupId, expenseId } }) => {
    const comments = await getExpenseComments(groupId, expenseId)
    if (!comments) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Expense not found in this group.',
      })
    }
    return { comments }
  })
