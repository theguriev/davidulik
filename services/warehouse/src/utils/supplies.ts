import { and, asc, desc, eq, isNotNull, sql } from 'drizzle-orm'
import { positions, supplies, supplyItems } from '../schema'
import { db } from './db'
import { fail } from './errors'
import { sameGoods, supplyStatus, warehouseToday } from './supply-state'

const iso = (date: Date | null): string | null => (date ? date.toISOString() : null)

/// «Прийом товару» (Скрін 4): every supply, latest arrival first, with how far
/// its check has gone.
export const listSupplies = async () => {
  const rows = await db()
    .select({
      id: supplies.id,
      arrivesOn: supplies.arrivesOn,
      acceptedAt: supplies.acceptedAt,
      linkedAt: supplies.linkedAt,
      expected: sql<number>`coalesce(sum(${supplyItems.quantity}), 0)::int`,
      /// Surplus on one line does not make up for a shortage on another.
      received: sql<number>`coalesce(sum(least(${supplyItems.received}, ${supplyItems.quantity})), 0)::int`,
      surplus: sql<number>`coalesce(sum(greatest(${supplyItems.received} - ${supplyItems.quantity}, 0)), 0)::int`,
    })
    .from(supplies)
    .leftJoin(supplyItems, eq(supplyItems.supplyId, supplies.id))
    .groupBy(supplies.id)
    .orderBy(desc(supplies.arrivesOn), desc(supplies.createdAt))

  const today = warehouseToday()
  return rows.map((row) => ({
    id: row.id,
    arrivesOn: row.arrivesOn,
    status: supplyStatus({ ...row, received: row.received + row.surplus }, today),
    acceptedAt: iso(row.acceptedAt),
    linked: row.linkedAt !== null,
    expected: row.expected,
    received: row.received,
    surplus: row.surplus,
  }))
}

/// «Постачання за (дата)» (Скрін 4.1): the supply and its lines. Each line
/// also says how many of its goods have already left through «Позиція з
/// нового» on invoices.
export const loadSupply = async (supplyId: string) => {
  const database = db()
  const [supply] = await database.select().from(supplies).where(eq(supplies.id, supplyId))
  if (!supply) throw fail(404, 'not_found', 'Supply not found')

  const items = await database
    .select()
    .from(supplyItems)
    .where(eq(supplyItems.supplyId, supplyId))
    .orderBy(asc(supplyItems.sort), asc(supplyItems.name))

  const taken = await database
    .select({ name: positions.name, newQuantity: positions.newQuantity })
    .from(positions)
    .where(and(eq(positions.supplyId, supplyId), sql`${positions.newQuantity} > 0`))

  const received = items.reduce((sum, item) => sum + item.received, 0)
  return {
    id: supply.id,
    arrivesOn: supply.arrivesOn,
    status: supplyStatus({ ...supply, received }, warehouseToday()),
    acceptedAt: iso(supply.acceptedAt),
    linked: supply.linkedAt !== null,
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      color: item.color,
      number: item.number,
      quantity: item.quantity,
      received: item.received,
      issuedFromNew: taken
        .filter((position) => sameGoods(position.name, item.name))
        .reduce((sum, position) => sum + position.newQuantity, 0),
    })),
  }
}

export type SupplyDetail = Awaited<ReturnType<typeof loadSupply>>

/// The supply linked to the issue, if any.
export const linkedSupply = async () => {
  const [row] = await db()
    .select({ id: supplies.id, arrivesOn: supplies.arrivesOn })
    .from(supplies)
    .where(isNotNull(supplies.linkedAt))
    .orderBy(desc(supplies.linkedAt))
    .limit(1)
  return row ?? null
}

/// Lines are marked only while the supply is not accepted yet.
export const requireOpenSupply = async (supplyId: string): Promise<void> => {
  const [supply] = await db()
    .select({ acceptedAt: supplies.acceptedAt })
    .from(supplies)
    .where(eq(supplies.id, supplyId))
  if (!supply) throw fail(404, 'not_found', 'Supply not found')
  if (supply.acceptedAt) throw fail(409, 'supply_accepted', 'The supply is already accepted')
}
