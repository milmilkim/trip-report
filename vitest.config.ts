import {defineConfig} from 'vitest/config'

export default defineConfig({
  test: {
    include: [process.env.RULES ? 'tests/**/*.test.ts' : 'src/**/*.test.ts'],
    testTimeout: 20000,
    fileParallelism: false,
  },
})
