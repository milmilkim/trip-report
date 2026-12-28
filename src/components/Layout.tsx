import {useSyncExternalStore, type ReactNode} from 'react'
import {useLocation} from 'react-router-dom'
import {Avatar} from '@astryxdesign/core/Avatar'
import {Banner} from '@astryxdesign/core/Banner'
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu'
import {Text} from '@astryxdesign/core/Text'
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'

function subscribeOnline(notify: () => void) {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}

// 내용이 짧은 화면에서도 맨 아래에 붙도록 남는 높이를 위쪽 여백으로 가져간다. 부모는 화면 높이를 채우는 세로 스택이어야 한다
export function Footer() {
  return (
    <VStack as="footer" hAlign="center" padding={5} style={{marginBlockStart: 'auto'}}>
      <Text size="sm" color="secondary">
        {copy.footer}
      </Text>
    </VStack>
  )
}

export function Layout({children}: {children: ReactNode}) {
  const {user, email, signOut} = useAuth()
  const {pathname} = useLocation()
  const isOnline = useSyncExternalStore(subscribeOnline, () => navigator.onLine)
  const name = user?.displayName || email

  return (
    <VStack minHeight="100dvh">
      <TopNav
        label={copy.appName}
        heading={<TopNavHeading heading={copy.appName} headingHref="/" />}
        centerContent={<TopNavItem label={copy.nav.trips} href="/" isSelected={pathname === '/'} />}
        endContent={
          <DropdownMenu
            button={{
              label: name,
              isIconOnly: true,
              variant: 'ghost',
              icon: <Avatar src={user?.photoURL ?? undefined} name={name} size="sm" tooltip={false} />,
            }}
            hasChevron={false}
            alignment="end"
            items={[{label: copy.nav.signOut, onClick: () => void signOut()}]}
          />
        }
      />
      {!isOnline && <Banner status="warning" title={copy.offline} container="section" />}
      {children}
      <Footer />
    </VStack>
  )
}
