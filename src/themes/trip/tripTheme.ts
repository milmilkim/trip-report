import {defineTheme} from '@astryxdesign/core/theme'
import {neutralTheme} from '@astryxdesign/theme-neutral'

const fallbacks = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'

export const tripTheme = defineTheme({
  name: 'trip',
  extends: neutralTheme,
  typography: {
    body: {family: 'NanumSquareNeo', fallbacks},
    heading: {family: 'NanumSquareNeo', fallbacks},
  },
})
