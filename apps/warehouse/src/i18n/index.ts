import { uk, type Strings } from './uk'

/// The app's strings. Ukrainian only for now; another language would be a
/// second `Strings` object chosen here.
export const t: Strings = uk

export { plural } from './uk'

const dateFormat = new Intl.DateTimeFormat('uk-UA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const timeFormat = new Intl.DateTimeFormat('uk-UA', { hour: '2-digit', minute: '2-digit' })

/// «01.12.2026»
export const formatDate = (iso: string): string => dateFormat.format(new Date(iso))

/// «12:34»
export const formatTime = (iso: string): string => timeFormat.format(new Date(iso))

/// «01.12.2026, 12:34»
export const formatDateTime = (iso: string): string => `${formatDate(iso)}, ${formatTime(iso)}`
