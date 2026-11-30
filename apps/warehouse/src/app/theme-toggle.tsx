import { Monitor, Moon, Sun } from 'lucide-react'
import { t } from '@/i18n'
import { IconButton } from '@/ui/button'
import { nextTheme, useTheme } from './theme'

/// One button that cycles light → dark → system and shows where it stands.
export const ThemeToggle = () => {
  const { choice, set } = useTheme()
  const label =
    choice === 'light'
      ? t.shell.themeLight
      : choice === 'dark'
        ? t.shell.themeDark
        : t.shell.themeSystem
  return (
    <IconButton label={label} onClick={() => set(nextTheme(choice))}>
      {choice === 'light' ? (
        <Sun className="size-5" />
      ) : choice === 'dark' ? (
        <Moon className="size-5" />
      ) : (
        <Monitor className="size-5" />
      )}
    </IconButton>
  )
}
