import bcrypt from 'bcryptjs'
import { sql } from 'drizzle-orm'
import {
  invoiceParts,
  invoices,
  packs,
  positions,
  supplies,
  supplyItems,
  users,
  type InvoiceStatus,
} from '../src/schema'
import { db } from '../src/utils/db'
import { warehouseToday } from '../src/utils/supply-state'

/// Demo data for a local stand: one storekeeper and a few invoices in every
/// state. Wipes the tables first — never point it at a real base.
///
///   pnpm db:seed          login: komirnyk   password: sklad2026

const LOGIN = 'komirnyk'
const PASSWORD = 'sklad2026'

/// A valid EAN-13 (the scanner checks the control digit) from a running number.
const ean13 = (n: number): string => {
  const body = `482${String(n).padStart(9, '0')}`
  const sum = [...body].reduce((acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3), 0)
  return `${body}${(10 - (sum % 10)) % 10}`
}

type SeedPosition = Readonly<{ name: string; quantity: number; packs: number; closed?: number }>
type SeedInvoice = Readonly<{
  number: number
  clientName: string
  city: string
  issuedAt: string
  status: InvoiceStatus
  startedAt?: string
  finishedAt?: string
  parts: readonly (readonly SeedPosition[])[]
}>

const INVOICES: readonly SeedInvoice[] = [
  {
    number: 2345,
    clientName: 'Ібрагім Пупкін Іванович',
    city: 'Арханово',
    issuedAt: '2026-11-20T12:34:00+02:00',
    status: 'waiting',
    parts: [
      [{ name: 'Тумба пончик', quantity: 1, packs: 2 }],
      [{ name: 'Шафа-купе Комфорт', quantity: 1, packs: 3 }],
      [{ name: 'Комод Лайт', quantity: 2, packs: 2 }],
    ],
  },
  {
    number: 2351,
    clientName: 'Коваль Олена Петрівна',
    city: 'Дніпро',
    issuedAt: '2026-11-20T11:05:00+02:00',
    status: 'waiting',
    parts: [
      [
        { name: 'Ліжко Софія 160', quantity: 1, packs: 3 },
        { name: 'Тумба приліжкова Софія', quantity: 2, packs: 2 },
      ],
    ],
  },
  {
    number: 2358,
    clientName: 'Мельник Андрій Сергійович',
    city: 'Полтава',
    issuedAt: '2026-11-19T16:48:00+02:00',
    status: 'waiting',
    parts: [
      [{ name: 'Стіл письмовий Нео', quantity: 1, packs: 2 }],
      [{ name: 'Стелаж Нео', quantity: 1, packs: 1 }],
    ],
  },
  {
    number: 2348,
    clientName: 'Бондаренко Ірина Василівна',
    city: 'Запоріжжя',
    issuedAt: '2026-11-20T09:20:00+02:00',
    status: 'active',
    startedAt: '2026-11-20T13:10:00+02:00',
    parts: [
      [
        { name: 'Кухня Мілана, верх', quantity: 1, packs: 3, closed: 2 },
        { name: 'Кухня Мілана, низ', quantity: 1, packs: 2, closed: 1 },
      ],
      [{ name: 'Стільниця 3 м', quantity: 1, packs: 2 }],
    ],
  },
  {
    number: 2339,
    clientName: 'Шевченко Тарас Олегович',
    city: 'Харків',
    issuedAt: '2026-11-19T10:12:00+02:00',
    status: 'done',
    startedAt: '2026-11-19T10:50:00+02:00',
    finishedAt: '2026-11-19T11:26:00+02:00',
    parts: [
      [{ name: 'Диван Релакс', quantity: 1, packs: 2 }],
      [{ name: 'Крісло Релакс', quantity: 2, packs: 2 }],
    ],
  },
]

type SeedSupplyItem = Readonly<{
  name: string
  color?: string
  number?: string
  quantity: number
  received?: number
}>
type SeedSupply = Readonly<{
  /// Days from today: negative is in the past.
  inDays: number
  accepted?: boolean
  linked?: boolean
  items: readonly SeedSupplyItem[]
}>

/// One supply of every status; the one arriving today is linked to the issue.
const SUPPLIES: readonly SeedSupply[] = [
  {
    inDays: 3,
    items: [
      { name: 'Шафа-купе Комфорт', color: 'Дуб сонома', quantity: 2 },
      { name: 'Ліжко Софія 160', color: 'Білий', number: 'SF-160', quantity: 1 },
    ],
  },
  {
    inDays: 0,
    linked: true,
    items: [
      { name: 'Тумба пончик', color: 'Білий', quantity: 1 },
      { name: 'Комод Лайт', color: 'Венге', number: 'KL-4', quantity: 2, received: 3 },
      { name: 'Стільниця 3 м', quantity: 4, received: 1 },
    ],
  },
  {
    inDays: -6,
    accepted: true,
    items: [
      { name: 'Диван Релакс', color: 'Сірий', quantity: 1, received: 1 },
      { name: 'Крісло Релакс', color: 'Сірий', quantity: 2, received: 2 },
    ],
  },
]

/// «2026-11-24» shifted by whole days.
const shiftDay = (day: string, days: number): string => {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const run = async (): Promise<void> => {
  const database = db()
  await database.execute(
    sql`truncate table packs, positions, invoice_parts, invoices, supply_items, supplies, users restart identity cascade`,
  )

  const [user] = await database
    .insert(users)
    .values({ login: LOGIN, passwordHash: await bcrypt.hash(PASSWORD, 10), name: 'Комірник' })
    .returning({ id: users.id })
  if (!user) throw new Error('user was not created')

  const today = warehouseToday()
  for (const seed of SUPPLIES) {
    const [supply] = await database
      .insert(supplies)
      .values({
        arrivesOn: shiftDay(today, seed.inDays),
        createdBy: user.id,
        acceptedAt: seed.accepted ? new Date() : null,
        linkedAt: seed.linked ? new Date() : null,
      })
      .returning({ id: supplies.id })
    if (!supply) throw new Error('supply was not created')
    await database.insert(supplyItems).values(
      seed.items.map((item, sort) => ({
        supplyId: supply.id,
        name: item.name,
        color: item.color ?? null,
        number: item.number ?? null,
        quantity: item.quantity,
        received: item.received ?? 0,
        sort,
      })),
    )
  }

  let barcodeSeq = 1
  const sample: string[] = []

  for (const seed of INVOICES) {
    const done = seed.status === 'done'
    const [invoice] = await database
      .insert(invoices)
      .values({
        number: seed.number,
        clientName: seed.clientName,
        city: seed.city,
        issuedAt: new Date(seed.issuedAt),
        status: seed.status,
        startedAt: seed.startedAt ? new Date(seed.startedAt) : null,
        startedBy: seed.startedAt ? user.id : null,
        finishedAt: seed.finishedAt ? new Date(seed.finishedAt) : null,
      })
      .returning({ id: invoices.id })
    if (!invoice) throw new Error('invoice was not created')

    for (const [partIndex, seedPositions] of seed.parts.entries()) {
      const [part] = await database
        .insert(invoiceParts)
        .values({
          invoiceId: invoice.id,
          number: partIndex + 1,
          finishedAt: done && seed.finishedAt ? new Date(seed.finishedAt) : null,
        })
        .returning({ id: invoiceParts.id })
      if (!part) throw new Error('part was not created')

      for (const [sort, seedPosition] of seedPositions.entries()) {
        const [position] = await database
          .insert(positions)
          .values({
            partId: part.id,
            name: seedPosition.name,
            quantity: seedPosition.quantity,
            sort,
          })
          .returning({ id: positions.id })
        if (!position) throw new Error('position was not created')

        const closedCount = done ? seedPosition.packs : (seedPosition.closed ?? 0)
        const closedAt = new Date(seed.finishedAt ?? seed.startedAt ?? seed.issuedAt)
        const rows = Array.from({ length: seedPosition.packs }, (_, i) => {
          const barcode = ean13(barcodeSeq++)
          const closed = i < closedCount
          if (seed.status !== 'done' && !closed)
            sample.push(`  №${seed.number}  ${seedPosition.name}, пачка ${i + 1}: ${barcode}`)
          return {
            positionId: position.id,
            number: i + 1,
            barcode,
            closedAt: closed ? closedAt : null,
            closedBy: closed ? user.id : null,
            closedVia: closed ? ('scan' as const) : null,
          }
        })
        await database.insert(packs).values(rows)
      }
    }
  }

  console.log(
    `Seeded ${INVOICES.length} invoices, ${SUPPLIES.length} supplies. Sign in: ${LOGIN} / ${PASSWORD}`,
  )
  console.log('Open packs and their barcodes:')
  console.log(sample.join('\n'))
}

run()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
