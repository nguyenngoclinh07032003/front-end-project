import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Clean up globals by removing entries with whitespace
const cleanGlobals = Object.fromEntries(
  Object.entries(globals.browser).map(([key, value]) => [key.trim(), value]),
);

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: cleanGlobals,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    // Architecture guard: UI components must not call HTTP directly.
    // Use the feature's `api/` layer (queries/mutations hooks) instead.
    files: ['src/pages/**/*.{ts,tsx}'],
    ignores: ['src/pages/**/api/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@/lib/axios.config',
              importNames: ['api', 'apiClient'],
              message:
                'Không gọi API trực tiếp trong component. Dùng hook trong thư mục api/ của feature (vd: useCreateViolation).',
            },
          ],
        },
      ],
    },
  },
);
