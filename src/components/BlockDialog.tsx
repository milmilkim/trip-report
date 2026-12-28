import {useState} from 'react'
import {BottomSheet} from '@astryxdesign/core/BottomSheet'
import {Button} from '@astryxdesign/core/Button'
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {TextArea} from '@astryxdesign/core/TextArea'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {BLOCK_COLORS, formatDay, formatTime, type Block, type BlockColor} from '../lib/time'
import {useIsWide} from '../lib/useIsWide'
import './timetable.css'

type Props = {
  block: Omit<Block, 'id'> & {id?: string}
  onSave(patch: {text: string; memo: string; color: BlockColor | ''}): void
  onDelete?(): void
  onClose(): void
}

export function BlockDialog({block, onSave, onDelete, onClose}: Props) {
  const isWide = useIsWide()
  const [text, setText] = useState(block.text)
  const [memo, setMemo] = useState(block.memo)
  const [color, setColor] = useState(block.color)

  const title = `${formatDay(block.start.slice(0, 10))} ${formatTime(block.start.slice(11))} ~ ${formatTime(block.end.slice(11))}`
  const canSave = text.trim() !== ''

  const body = (
    <VStack gap={4}>
      <TextArea label={copy.block.text} value={text} onChange={setText} rows={2} hasAutoFocus width="100%" />
      <TextArea label={copy.block.memo} value={memo} onChange={setMemo} rows={3} width="100%" />
      {/* Astryx에 색 견본 선택 컴포넌트가 없어 직접 그린다. 색 이름 문구가 확정되지 않아 접근성 이름은 토큰 이름이다 */}
      <div className="block-colors" role="radiogroup">
        <button
          type="button"
          role="radio"
          aria-checked={color === ''}
          className="block-color block-color-none"
          onClick={() => setColor('')}
        >
          {copy.block.noColor}
        </button>
        {BLOCK_COLORS.map(name => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={color === name}
            aria-label={name}
            className="block-color"
            style={{background: `var(--color-background-${name})`}}
            onClick={() => setColor(name)}
          />
        ))}
      </div>
      <HStack hAlign="between" vAlign="center">
        {onDelete ? <Button variant="destructive" label={copy.block.remove} onClick={onDelete} /> : <span />}
        <HStack gap={2}>
          <Button label={copy.block.cancel} onClick={onClose} />
          <Button
            variant="primary"
            label={copy.block.save}
            isDisabled={!canSave}
            onClick={() => canSave && onSave({text: text.trim(), memo: memo.trim(), color})}
          />
        </HStack>
      </HStack>
    </VStack>
  )

  const onOpenChange = (isOpen: boolean) => !isOpen && onClose()

  return isWide ? (
    <Dialog isOpen onOpenChange={onOpenChange} purpose="form" width={420} padding={5}>
      <VStack gap={4}>
        <DialogHeader title={title} onOpenChange={onOpenChange} />
        {body}
      </VStack>
    </Dialog>
  ) : (
    <BottomSheet isOpen onOpenChange={onOpenChange} purpose="form" label={title} height="hug" padding={4}>
      <VStack gap={4}>
        <Heading level={2}>{title}</Heading>
        {body}
      </VStack>
    </BottomSheet>
  )
}
