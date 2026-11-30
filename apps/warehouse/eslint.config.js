import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Flat config for the warehouse app (apps/warehouse).
//
// The rule worth reading before the rest: useMemo / useCallback are ERRORS
// here. This app compiles with React Compiler (see vite.config.ts), which
// memoizes every component and hook automatically. Hand-written memoization on
// top of it buys nothing and costs something real — a dependency array is state
// that can go stale, and the compiler bails out of optimizing code it cannot
// prove safe. If you think you have found the exception, measure it first and
// write down the measurement next to the disable comment.
export default tseslint.config(
  {
    ignores: ['dist', 'src/routeTree.gen.ts'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // ── the React Compiler makes these dead weight ──────────────────────
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              importNames: ['useCallback', 'useMemo'],
              message:
                'React Compiler memoizes this app automatically — useCallback/useMemo only add stale-dependency risk. Write the plain function or value.',
            },
          ],
        },
      ],
      // Catches the member-expression form the import ban cannot see:
      // `React.useMemo(...)` after `import * as React from 'react'`.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "MemberExpression[object.name='React'][property.name=/^(useCallback|useMemo)$/]",
          message:
            'React Compiler memoizes this app automatically — useCallback/useMemo only add stale-dependency risk. Write the plain function or value.',
        },
      ],

      // Fast Refresh keeps component state across edits only when a module
      // exports components and nothing else; route files legitimately export
      // `Route` alongside their component.
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true, allowExportNames: ['Route'] },
      ],

      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // A TanStack file route exports `Route` while keeping its component local,
    // and the design-system modules export a component next to its small
    // variant table. Both are correct as written, so the rule is off rather
    // than suppressed line by line.
    files: ['src/routes/**/*.tsx', 'src/ui/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // Config files run in Node, not the browser.
    files: ['*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
)
