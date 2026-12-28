import {Heading} from '@astryxdesign/core/Heading'
import {copy} from './copy'

export function App() {
  return <Heading level={1}>{copy.appName}</Heading>
}
