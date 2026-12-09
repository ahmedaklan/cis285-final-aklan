'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { shouldShowExpenseCommentsEmptyState } from '@/lib/expense-comments'
import { useActiveUser } from '@/lib/hooks'
import { EXPENSE_COMMENT_MAX } from '@/lib/schemas'
import { formatDate } from '@/lib/utils'
import { trpc } from '@/trpc/client'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'

export function ExpenseComments({
  groupId,
  expenseId,
}: {
  groupId: string
  expenseId: string
}) {
  const t = useTranslations('ExpenseComments')
  const locale = useLocale()
  const authorId = useActiveUser(groupId)
  const [body, setBody] = useState('')
  const utils = trpc.useUtils()

  const {
    data,
    isLoading,
    isError: listHasError,
    isSuccess: listSucceeded,
  } = trpc.groups.expenses.comments.list.useQuery({
    groupId,
    expenseId,
  })
  const addComment = trpc.groups.expenses.comments.add.useMutation({
    onSuccess: async () => {
      setBody('')
      await utils.groups.expenses.comments.list.invalidate({
        groupId,
        expenseId,
      })
    },
  })

  const normalizedBody = body.trim()

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t('loading')}</p>
        ) : listHasError ? (
          <p className="text-sm text-destructive" role="alert">
            {t('loadError')}
          </p>
        ) : shouldShowExpenseCommentsEmptyState(
            listSucceeded,
            data?.comments,
          ) ? (
          <p className="text-sm text-muted-foreground">{t('empty')}</p>
        ) : data?.comments.length ? (
          <div className="space-y-3">
            {data.comments.map((comment) => (
              <div key={comment.id} className="rounded-md border p-3">
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <strong className="text-sm">{comment.author.name}</strong>
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={comment.createdAt.toISOString()}
                  >
                    {formatDate(comment.createdAt, locale, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </time>
                </div>
                <p className="whitespace-pre-wrap text-sm">{comment.body}</p>
              </div>
            ))}
          </div>
        ) : null}

        {!authorId || authorId === 'None' ? (
          <p className="text-sm text-muted-foreground">{t('selectAuthor')}</p>
        ) : (
          <div className="space-y-2">
            <Textarea
              value={body}
              maxLength={EXPENSE_COMMENT_MAX}
              onChange={(event) => setBody(event.target.value)}
              placeholder={t('placeholder')}
              aria-label={t('inputLabel')}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {t('characterCount', { count: body.length })}
              </span>
              <Button
                type="button"
                disabled={
                  !normalizedBody ||
                  body.length > EXPENSE_COMMENT_MAX ||
                  addComment.isPending
                }
                onClick={() =>
                  addComment.mutate({
                    groupId,
                    expenseId,
                    authorId,
                    body,
                  })
                }
              >
                {addComment.isPending ? t('adding') : t('add')}
              </Button>
            </div>
            {addComment.error && (
              <p className="text-sm text-destructive" role="alert">
                {t('error')}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
