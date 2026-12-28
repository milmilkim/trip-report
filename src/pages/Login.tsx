import {useEffect, useState} from 'react'
import {Navigate, useLocation} from 'react-router-dom'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {Center} from '@astryxdesign/core/Center'
import {Heading} from '@astryxdesign/core/Heading'
import {VStack} from '@astryxdesign/core/VStack'
import {Footer} from '../components/Layout'
import {TripCover} from '../components/TripCover'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import type {Preview} from '../lib/preview'
import {getPreview} from '../lib/trips'

const FROM_KEY = 'loginFrom'

export function Login() {
  const {user, loading, signIn} = useAuth()
  // 현재 창 로그인은 Google로 갔다가 새로 들어오므로 라우터 state가 사라진다. 돌아갈 주소를 탭에 적어 둔다
  const stateFrom = (useLocation().state as {from?: string} | null)?.from
  const from = stateFrom ?? sessionStorage.getItem(FROM_KEY) ?? '/'
  useEffect(() => {
    if (user) sessionStorage.removeItem(FROM_KEY)
  }, [user])

  // 초대 링크로 들어온 사람에게 어떤 여정인지 먼저 보인다
  const tripId = /^\/t\/([^/]+)/.exec(from)?.[1]
  const [preview, setPreview] = useState<Preview | null>(null)
  useEffect(() => {
    if (tripId) getPreview(tripId).then(setPreview)
  }, [tripId])

  if (user) return <Navigate to={from} replace />

  return (
    <VStack minHeight="100dvh">
    <Center padding={4} style={{flexGrow: 1}}>
      <Card padding={8}>
      <VStack gap={6} hAlign="center">
        <Heading level={1}>{copy.appName}</Heading>
        {preview && (
          <Card padding={0} width={300}>
            <TripCover preview={preview} />
          </Card>
        )}
        <Button
          variant="primary"
          size="lg"
          label={copy.login.google}
          isDisabled={loading}
          // 실패하면 화면에 그대로 머문다. 띄울 안내 문구가 확정되지 않았다
          clickAction={() => {
            sessionStorage.setItem(FROM_KEY, from)
            return signIn().catch(console.error)
          }}
        />
      </VStack>
      </Card>
    </Center>
    <Footer />
    </VStack>
  )
}
