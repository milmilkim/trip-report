import type {ReactNode} from 'react'
import {BottomSheet} from '@astryxdesign/core/BottomSheet'
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog'
import {Heading} from '@astryxdesign/core/Heading'
import {VStack} from '@astryxdesign/core/VStack'
import {useIsWide} from '../lib/useIsWide'

// PC 너비에서는 가운데 창, 폰 너비에서는 바텀시트
export function Modal({title, onClose, children}: {title: string; onClose(): void; children: ReactNode}) {
  const isWide = useIsWide()
  const onOpenChange = (isOpen: boolean) => !isOpen && onClose()

  return isWide ? (
    <Dialog isOpen onOpenChange={onOpenChange} purpose="form" width={420} padding={5}>
      <VStack gap={4}>
        <DialogHeader title={title} onOpenChange={onOpenChange} />
        {children}
      </VStack>
    </Dialog>
  ) : (
    <BottomSheet isOpen onOpenChange={onOpenChange} purpose="form" label={title} height="hug" padding={4}>
      <VStack gap={4}>
        <Heading level={2}>{title}</Heading>
        {children}
      </VStack>
    </BottomSheet>
  )
}
