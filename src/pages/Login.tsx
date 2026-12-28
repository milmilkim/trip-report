import {Navigate, useLocation} from 'react-router-dom'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {Center} from '@astryxdesign/core/Center'
import {Heading} from '@astryxdesign/core/Heading'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'

export function Login() {
  const {user, loading, signIn} = useAuth()
  const from = (useLocation().state as {from?: string} | null)?.from ?? '/'

  if (user) return <Navigate to={from} replace />

  return (
    <Center minHeight="100dvh" padding={4}>
      <Card padding={8}>
      <VStack gap={6} hAlign="center">
        <Heading level={1}>{copy.appName}</Heading>
        <Button
          variant="primary"
          size="lg"
          label={copy.login.google}
          isDisabled={loading}
          // 팝업을 닫은 경우 등은 화면에 그대로 머문다. 띄울 안내 문구가 확정되지 않았다
          clickAction={() => signIn().catch(console.error)}
        />
      </VStack>
      </Card>
    </Center>
  )
}
