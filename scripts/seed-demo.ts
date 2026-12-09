import 'dotenv/config'

import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({
  connectionString: process.env.POSTGRES_PRISMA_URL,
})
const prisma = new PrismaClient({ adapter })

async function main() {
  await prisma.group.upsert({
    where: { id: 'final-demo' },
    create: {
      id: 'final-demo',
      name: 'Final Demo',
      information: 'Demo group for Expense comments.',
      currency: '$',
      currencyCode: 'USD',
    },
    update: {
      name: 'Final Demo',
      information: 'Demo group for Expense comments.',
      currency: '$',
      currencyCode: 'USD',
    },
  })

  const participants = [
    { id: 'final-demo-ahmed', name: 'Ahmed' },
    { id: 'final-demo-jane', name: 'Jane' },
    { id: 'final-demo-jack', name: 'Jack' },
  ]
  for (const participant of participants) {
    await prisma.participant.upsert({
      where: { id: participant.id },
      create: { ...participant, groupId: 'final-demo' },
      update: { ...participant, groupId: 'final-demo' },
    })
  }

  const expenses = [
    {
      id: 'final-demo-lunch',
      title: 'Lunch',
      amount: 3000,
      expenseDate: new Date('2026-12-09T00:00:00.000Z'),
      paidById: 'final-demo-ahmed',
    },
    {
      id: 'final-demo-dinner',
      title: 'Dinner',
      amount: 6000,
      expenseDate: new Date('2026-12-08T00:00:00.000Z'),
      paidById: 'final-demo-jane',
    },
    {
      id: 'final-demo-groceries',
      title: 'Groceries',
      amount: 4500,
      expenseDate: new Date('2026-12-07T00:00:00.000Z'),
      paidById: 'final-demo-jack',
    },
  ]

  for (const expense of expenses) {
    await prisma.expense.upsert({
      where: { id: expense.id },
      create: {
        ...expense,
        groupId: 'final-demo',
        categoryId: 0,
        splitMode: 'EVENLY',
        isReimbursement: false,
        recurrenceRule: 'NONE',
      },
      update: {
        title: expense.title,
        amount: expense.amount,
        expenseDate: expense.expenseDate,
        paidById: expense.paidById,
        groupId: 'final-demo',
        categoryId: 0,
        splitMode: 'EVENLY',
      },
    })

    for (const participant of participants) {
      await prisma.expensePaidFor.upsert({
        where: {
          expenseId_participantId: {
            expenseId: expense.id,
            participantId: participant.id,
          },
        },
        create: {
          expenseId: expense.id,
          participantId: participant.id,
          shares: 100,
        },
        update: { shares: 100 },
      })
    }
  }

  const comments = [
    {
      id: 'final-demo-comment-lunch-ahmed',
      expenseId: 'final-demo-lunch',
      authorId: 'final-demo-ahmed',
      body: 'I paid $30 for lunch.',
    },
    {
      id: 'final-demo-comment-lunch-jane',
      expenseId: 'final-demo-lunch',
      authorId: 'final-demo-jane',
      body: 'Thanks Ahmed, I owe $10.',
    },
    {
      id: 'final-demo-comment-dinner-jack',
      expenseId: 'final-demo-dinner',
      authorId: 'final-demo-jack',
      body: 'Dinner split evenly among all three of us.',
    },
  ]

  for (const comment of comments) {
    await prisma.expenseComment.upsert({
      where: { id: comment.id },
      create: comment,
      update: comment,
    })
  }

  console.log('Seeded final-demo group with idempotent demo data.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
