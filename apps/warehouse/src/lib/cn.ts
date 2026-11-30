import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

/// tailwind-merge has to know the custom type scale (`text-body`, `text-title`
/// …), or it reads `text-body` as a colour and drops it next to `text-muted`.
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['display', 'title', 'heading', 'body', 'callout', 'caption', 'footnote'] },
      ],
    },
  },
})

export const cn = (...inputs: ClassValue[]): string => merge(clsx(inputs))
