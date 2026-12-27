import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier';
import importPlugin from 'eslint-plugin-import-x';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Mirrors pipework's eslint.config.js (itself a mirror of inkwell-oasis's
// eslint.base.config.mjs minus the Nx module-boundary layer). Keep them in step when
// one changes. (2026-12)

const namingConvention = [
    'error',
    {
        selector: 'interface',
        format: ['PascalCase'],
        prefix: ['I'],
        filter: { regex: '^(Window|Matchers|IntrinsicElements|WindowEventMap)$', match: false },
    },
    { selector: 'typeAlias', format: ['PascalCase'], prefix: ['T'] },
    { selector: 'enum', format: ['PascalCase'], prefix: ['E'] },
    { selector: 'variable', format: ['camelCase', 'UPPER_CASE', 'PascalCase'], leadingUnderscore: 'allowDouble' },
    { selector: 'function', format: ['camelCase', 'PascalCase'] },
    { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
];

const paddingLineBetweenStatements = [
    'error',
    { blankLine: 'always', prev: '*', next: 'return' },
    { blankLine: 'always', prev: '*', next: 'if' },
    { blankLine: 'always', prev: '*', next: 'break' },
    { blankLine: 'always', prev: '*', next: 'continue' },
    { blankLine: 'always', prev: '*', next: 'try' },
    { blankLine: 'any', prev: 'if', next: 'if' },
    { blankLine: 'always', prev: '*', next: ['const', 'let', 'var'] },
    { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },
    { blankLine: 'any', prev: ['multiline-const', 'multiline-let', 'multiline-var'], next: '*' },
    { blankLine: 'any', prev: '*', next: ['multiline-const', 'multiline-let', 'multiline-var'] },
    { blankLine: 'always', prev: '*', next: 'block-like' },
    { blankLine: 'always', prev: ['const', 'let', 'var'], next: 'expression' },
];

const importOrder = [
    'error',
    {
        groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
        pathGroups: [
            { pattern: '@custom-apps/**', group: 'internal', position: 'before' },
            { pattern: '../**', group: 'parent', position: 'before' },
            { pattern: './**', group: 'parent', position: 'after' },
        ],
        pathGroupsExcludedImportTypes: ['@custom-apps/**'],
        'newlines-between': 'always',
        alphabetize: { order: 'asc', caseInsensitive: true },
        distinctGroup: false,
    },
];

export default [
    {
        ignores: ['**/dist/**', '**/build/**', '**/node_modules/**', '**/.yarn/**', '**/coverage/**'],
    },

    // ── React recommended ───────────────────────────────────────────────
    {
        ...reactPlugin.configs.flat.recommended,
        // Pinned, not 'detect': eslint-plugin-react 7.37's detector still calls the ESLint 9
        // context.getFilename() API, which ESLint 10 removed — 'detect' crashes the run. Bump
        // this alongside the react dependency in apps/*. (pipework, 2026-09)
        settings: { react: { version: '19.3' } },
    },

    // ── All JS/TS files: import order, padding ─────────────────────────
    js.configs.recommended,
    {
        files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
        plugins: { import: importPlugin },
        linterOptions: { reportUnusedDisableDirectives: 'warn' },
        rules: {
            // `padding-line-between-statements` demands a blank line before a `case X: { ... }` block,
            // and ESLint 9+'s `no-fallthrough` default treats an EMPTY case label followed by a blank
            // line as a fall-through — stacked labels failed one rule or the other and --fix could
            // not converge. An empty label stacked on the next is never a bug. (inkwell, 2026-09-07)
            'no-fallthrough': ['error', { allowEmptyCase: true }],
            // Rules new in ESLint 9 — off for parity with inkwell; enable individually when the
            // violations are worth fixing.
            'preserve-caught-error': 'off',
            'no-useless-assignment': 'off',
            'no-constant-binary-expression': 'off',
            'padding-line-between-statements': paddingLineBetweenStatements,
            'import/order': importOrder,
        },
    },

    // ── TypeScript files ────────────────────────────────────────────────
    {
        files: ['**/*.{ts,tsx}'],
        languageOptions: {
            parser: tsParser,
            parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
        },
        plugins: { '@typescript-eslint': tseslint },
        rules: {
            ...tseslint.configs['eslint-recommended'].overrides[0].rules,
            ...tseslint.configs.recommended.rules,
            '@typescript-eslint/naming-convention': namingConvention,
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
            // Warn rather than off (inkwell): --max-warnings 0 turns each unjustified `any`
            // into a visible failure.
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/no-non-null-assertion': 'off',
            '@typescript-eslint/no-empty-function': 'off',
        },
    },

    // ── Declaration files: disable naming convention ────────────────────
    {
        files: ['**/*.d.ts'],
        rules: { '@typescript-eslint/naming-convention': 'off' },
    },

    // ── React/JSX files: component rules + hooks ───────────────────────
    {
        files: ['**/*.{tsx,jsx}'],
        plugins: { 'react-hooks': reactHooksPlugin },
        rules: {
            // rules-of-hooks only; exhaustive-deps is off as in inkwell and pipework.
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'off',
            'react/react-in-jsx-scope': 'off',
            'react/no-unescaped-entities': 'off',
            'react/no-unstable-nested-components': 'error',
            'react/prefer-stateless-function': 'error',
            'react/no-render-return-value': 'error',
            'react/no-deprecated': 'error',
            'react/function-component-definition': [
                'warn',
                { namedComponents: 'function-declaration', unnamedComponents: 'arrow-function' },
            ],
        },
    },

    // ── Globals: node for config files and scripts, browser for the apps ──
    {
        files: ['**/*.{js,mjs,cjs}', '*.ts'],
        languageOptions: { globals: { ...globals.node } },
    },
    {
        files: ['{apps,packages}/*/src/**'],
        languageOptions: { globals: { ...globals.browser } },
    },
    {
        // The media script passes callbacks into page.evaluate, which run in the page.
        files: ['scripts/**'],
        languageOptions: { globals: { ...globals.node, ...globals.browser } },
    },

    prettier,
];
