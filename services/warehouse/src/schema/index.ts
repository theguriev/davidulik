import { relations } from 'drizzle-orm'
import { date, integer, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'

/// The warehouse's data, top to bottom:
///
///   invoice   «Накладна №2345» — one client's order, issued as a whole
///   part      «Накладна: 1 · 2 · 3» — the invoice's sheets, finished one by one
///   position  a line of a sheet: «Тумба пончик», 1 шт
///   pack      a physical box of a position; the position leaves the warehouse
///             when every one of its packs has been closed (scanned or
///             photographed)
///
///   supply    «Постачання за 24.11.2026» — goods arriving from the factory,
///             checked line by line on «Прийом товару»
///   supply item  a line of a supply: name (+ colour, number), how many are
///             expected and how many the storekeeper has marked as arrived
///
/// One supply at a time may be «прив'язане» to the issue: «Позиція з нового»
/// then records how much of a position leaves straight from that supply.
///
/// Timestamps are `timestamptz`; an absent one means «has not happened yet».

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  /// Stored lower-case: «Komirnyk» and «komirnyk» are one person.
  login: text('login').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const INVOICE_STATUSES = ['waiting', 'active', 'done'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  number: integer('number').notNull().unique(),
  clientName: text('client_name').notNull(),
  city: text('city').notNull(),
  /// «Виписано» — when the invoice was written out.
  issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
  status: text('status', { enum: INVOICE_STATUSES }).notNull().default('waiting'),
  startedAt: timestamp('started_at', { withTimezone: true }),
  startedBy: uuid('started_by').references(() => users.id),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
})

export const invoiceParts = pgTable(
  'invoice_parts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    invoiceId: uuid('invoice_id')
      .notNull()
      .references(() => invoices.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => ({ perInvoice: unique().on(table.invoiceId, table.number) }),
)

export const positions = pgTable('positions', {
  id: uuid('id').primaryKey().defaultRandom(),
  partId: uuid('part_id')
    .notNull()
    .references(() => invoiceParts.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  quantity: integer('quantity').notNull(),
  /// How many of `quantity` come from the new supply rather than the shelf:
  /// 0…quantity. Set by «Позиція з нового» or the quantity cell.
  newQuantity: integer('new_quantity').notNull().default(0),
  /// The supply `newQuantity` was taken from — the one linked at the time.
  supplyId: uuid('supply_id').references(() => supplies.id, { onDelete: 'set null' }),
  sort: integer('sort').notNull().default(0),
})

export const CLOSE_METHODS = ['scan', 'photo'] as const
export type CloseMethod = (typeof CLOSE_METHODS)[number]

export const packs = pgTable(
  'packs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    positionId: uuid('position_id')
      .notNull()
      .references(() => positions.id, { onDelete: 'cascade' }),
    /// The pack's number within its position: 1…N.
    number: integer('number').notNull(),
    /// The barcode base: one code is one physical pack.
    barcode: text('barcode').notNull().unique(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    closedBy: uuid('closed_by').references(() => users.id),
    closedVia: text('closed_via', { enum: CLOSE_METHODS }),
    /// The proof for a pack closed without a scan: a JPEG data URL. Never
    /// selected by the list and detail reads.
    photo: text('photo'),
  },
  (table) => ({ perPosition: unique().on(table.positionId, table.number) }),
)

export const supplies = pgTable('supplies', {
  id: uuid('id').primaryKey().defaultRandom(),
  /// «Дата постачання товару»: the day the goods are due at the warehouse.
  arrivesOn: date('arrives_on', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid('created_by').references(() => users.id),
  /// «Прийнята»: the check is over.
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  /// Set on the one supply linked to the issue; null on every other.
  linkedAt: timestamp('linked_at', { withTimezone: true }),
})

export const supplyItems = pgTable('supply_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  supplyId: uuid('supply_id')
    .notNull()
    .references(() => supplies.id, { onDelete: 'cascade' }),
  /// Name, colour and number are kept apart so each can be filtered on; only
  /// the name is always there.
  name: text('name').notNull(),
  color: text('color'),
  number: text('number'),
  /// How many the supply should bring.
  quantity: integer('quantity').notNull(),
  /// How many the storekeeper has marked as arrived; may exceed `quantity`.
  received: integer('received').notNull().default(0),
  sort: integer('sort').notNull().default(0),
})

export const invoicesRelations = relations(invoices, ({ many }) => ({ parts: many(invoiceParts) }))

export const invoicePartsRelations = relations(invoiceParts, ({ one, many }) => ({
  invoice: one(invoices, { fields: [invoiceParts.invoiceId], references: [invoices.id] }),
  positions: many(positions),
}))

export const positionsRelations = relations(positions, ({ one, many }) => ({
  part: one(invoiceParts, { fields: [positions.partId], references: [invoiceParts.id] }),
  packs: many(packs),
}))

export const packsRelations = relations(packs, ({ one }) => ({
  position: one(positions, { fields: [packs.positionId], references: [positions.id] }),
}))
