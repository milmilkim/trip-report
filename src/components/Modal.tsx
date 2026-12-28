import type {ReactNode} from 'react'
import {BottomSheet} from '@astryxdesign/core/BottomSheet'
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog'
import {Heading} from '@astryxdesign/core/Heading'
import {VStack} from '@astryxdesign/core/VStack'
import {useIsWide} from '../lib/useIsWide'
import './timetable.css'

// PC 너비에서는 가운데 창, 폰 너비에서는 바텀시트
export function Modal({title, onClose, children}: {title: string; onClose(): void; children: ReactNode}) {
  const isWide = useIsWide()
  const onOpenChange = (isOpen: boolean) => !isOpen && onClose()

  return isWide ? (
    // Dialog는 높이를 75dvh로 자르기만 하고 넘친 내용을 굴려주지 않는다. 머리는 고정하고 본문만 스크롤한다
    <Dialog isOpen onOpenChange={onOpenChange} purpose="form" width={420} padding={0}>
      <div className="modal">
        <div className="modal-head">
          <DialogHeader title={title} onOpenChange={onOpenChange} />
        </div>
        <div className="modal-scroll">{children}</div>
      </div>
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
