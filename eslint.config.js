import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

/**
 * Lint + ARCHITECTURE GUARD. The `no-restricted-imports` blocks below enforce the layers:
 *   domain        -> nothing (pure JS)
 *   data          -> domain
 *   presentation  -> domain (models, policies) + use cases through React context
 *   di/main       -> everything (composition root)
 */
const restrict = (patterns, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
})

export default [
  { ignores: ['dist', 'node_modules', 'coverage'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...js.configs.recommended.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // Capitalized names are React components used in JSX.
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['src/domain/**/*.js'],
    rules: restrict(
      ['firebase', 'firebase/*', 'react', 'react-*', 'write-excel-file', 'write-excel-file/*', 'leaflet', 'recharts', '**/data/**', '**/presentation/**', '**/di/**', '**/config/**'],
      'domain es puro: no importa frameworks, Firebase ni otras capas',
    ),
  },
  {
    files: ['src/data/**/*.js'],
    rules: restrict(['react', 'react-*', '**/presentation/**', '**/di/**'], 'data no depende de la presentación'),
  },
  {
    files: ['src/presentation/**/*.{js,jsx}'],
    rules: restrict(
      ['firebase', 'firebase/*', 'write-excel-file', 'write-excel-file/*', '**/data/**', '**/di/**', '**/config/**', '**/domain/usecases/**', '**/domain/ports*'],
      'presentation solo usa casos de uso (vía contexto) y modelos/políticas del dominio',
    ),
  },
]
