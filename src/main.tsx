import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/richtext/richtext.css'
import './app.css'
import {createRoot} from 'react-dom/client'
import {InternationalizationProvider} from '@astryxdesign/core/i18n'
import koKR from '@astryxdesign/core/locales/ko-KR.generated.js'
import {Theme} from '@astryxdesign/core/theme'
import {themes, defaultThemeSlug} from './astryx-themes'
import {App} from './App'

createRoot(document.getElementById('root')!).render(
  <Theme theme={themes[defaultThemeSlug]}>
    <InternationalizationProvider locale="ko-KR" messages={{'ko-KR': koKR}}>
      <App />
    </InternationalizationProvider>
  </Theme>,
)
