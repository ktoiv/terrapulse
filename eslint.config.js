import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import globals from 'globals';
import prettierConfig from 'eslint-config-prettier';
import prettierPlugin from 'eslint-plugin-prettier';

export default [
    js.configs.recommended,
    prettierConfig,
    {
        files: ['**/*.ts', '**/*.tsx'],
        languageOptions: {
            parser: tsparser,
            parserOptions: {
                ecmaVersion: 2020,
                sourceType: 'module',
            },
            globals: {
                ...globals.browser,
                ...globals.es2020,
            },
        },
        plugins: {
            '@typescript-eslint': tseslint,
            prettier: prettierPlugin,
        },
        rules: {
            ...tseslint.configs.recommended.rules,
            // Disable no-unsafe-assignment to allow safe parsing with Zod (e.g., JSON.parse -> unknown -> Zod validation)
            '@typescript-eslint/no-unsafe-assignment': 'off',
            '@typescript-eslint/no-inferrable-types': 'off',

            // Enforce web standards compliance
            'no-process-env': 'error',
            'no-process-exit': 'error',
            '@typescript-eslint/no-var-requires': 'error',
            '@typescript-eslint/no-require-imports': 'error',
            'prettier/prettier': 'error',
            '@typescript-eslint/explicit-function-return-type': 'error',
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/explicit-module-boundary-types': 'error',
            '@typescript-eslint/typedef': [
                'error',
                {
                    variableDeclaration: true,
                    parameter: true,
                    propertyDeclaration: true,
                },
            ],
        },
    },
];
