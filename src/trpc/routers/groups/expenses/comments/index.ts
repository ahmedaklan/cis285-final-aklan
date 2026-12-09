import { createTRPCRouter } from '@/trpc/init'
import { addExpenseCommentProcedure } from './add.procedure'
import { listExpenseCommentsProcedure } from './list.procedure'

export const expenseCommentsRouter = createTRPCRouter({
  list: listExpenseCommentsProcedure,
  add: addExpenseCommentProcedure,
})
