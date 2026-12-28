import {useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {HStack} from '@astryxdesign/core/HStack'
import {Text} from '@astryxdesign/core/Text'
import {TextArea} from '@astryxdesign/core/TextArea'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {STICKERS, stickerUrl} from '../lib/stickers'
import {BLOCK_COLORS, formatDay, formatTime, type Block, type BlockColor} from '../lib/time'
import type {Trip} from '../lib/trips'
import {ImagePicker} from './ImagePicker'
import {Modal} from './Modal'
import {PlaceField} from './PlaceField'
import './timetable.css'

type Props = {
  trip: Trip
  block: Omit<Block, 'id'> & {id?: string}
  onSave(patch: {text: string; memo: string; color: BlockColor | ''; sticker: string; images: string[]; place: string}): void
  onDelete?(): void
  onClose(): void
}

export function BlockDialog({trip, block, onSave, onDelete, onClose}: Props) {
  const [text, setText] = useState(block.text)
  const [memo, setMemo] = useState(block.memo)
  const [color, setColor] = useState(block.color)
  const [sticker, setSticker] = useState(block.sticker ?? '')
  const [place, setPlace] = useState(block.place ?? '')
  const [images, setImages] = useState(block.images ?? [])
  const [busy, setBusy] = useState(false)

  const title = `${formatDay(block.start.slice(0, 10))} ${formatTime(block.start.slice(11))} ~ ${formatTime(block.end.slice(11))}`
  const canSave = text.trim() !== '' && !busy

  const body = (
    <VStack gap={4}>
      <TextArea label={copy.block.text} value={text} onChange={setText} rows={2} hasAutoFocus width="100%" />
      <TextArea label={copy.block.memo} value={memo} onChange={setMemo} rows={3} width="100%" />
      <PlaceField value={place} onChange={setPlace} />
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
      <VStack gap={1}>
        <Text type="label">{copy.sticker.label}</Text>
        <div className="block-colors" role="radiogroup" aria-label={copy.sticker.label}>
          <button
            type="button"
            role="radio"
            aria-checked={sticker === ''}
            className="block-color block-color-none"
            onClick={() => setSticker('')}
          >
            {copy.sticker.none}
          </button>
          {/* 스티커 이름 문구가 없어 접근성 이름은 파일 이름이다 */}
          {STICKERS.map(key => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={sticker === key}
              aria-label={key}
              className="block-sticker"
              onClick={() => setSticker(key)}
            >
              <img src={stickerUrl(key)} alt="" />
            </button>
          ))}
        </div>
      </VStack>
      <ImagePicker trip={trip} images={images} onChange={setImages} onBusy={setBusy} alt={text} />
      <HStack hAlign="between" vAlign="center">
        {onDelete ? <Button variant="destructive" label={copy.block.remove} onClick={onDelete} /> : <span />}
        <HStack gap={2}>
          <Button label={copy.block.cancel} onClick={onClose} />
          <Button
            variant="primary"
            label={copy.block.save}
            isDisabled={!canSave}
            onClick={() => canSave && onSave({text: text.trim(), memo: memo.trim(), color, sticker, images, place: place.trim()})}
          />
        </HStack>
      </HStack>
    </VStack>
  )

  return (
    <Modal title={title} onClose={onClose}>
      {body}
    </Modal>
  )
}
