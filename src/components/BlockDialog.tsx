import {useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import type {ISODateString} from '@astryxdesign/core/Calendar'
import {DateInput} from '@astryxdesign/core/DateInput'
import {Grid} from '@astryxdesign/core/Grid'
import {HStack} from '@astryxdesign/core/HStack'
import {Text} from '@astryxdesign/core/Text'
import {TextArea} from '@astryxdesign/core/TextArea'
import {TimeInput, type ISOTimeString} from '@astryxdesign/core/TimeInput'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {STICKERS, stickerUrl} from '../lib/stickers'
import {BLOCK_COLORS, flightEnd, formatDay, formatTime, type Block, type BlockColor} from '../lib/time'
import type {Trip} from '../lib/trips'
import {ImagePicker} from './ImagePicker'
import {Modal} from './Modal'
import {PlaceField} from './PlaceField'
import './timetable.css'

type Props = {
  trip: Trip
  block: Omit<Block, 'id'> & {id?: string}
  onSave(patch: {
    start: string
    end: string
    text: string
    memo: string
    color: BlockColor | ''
    sticker: string
    images: string[]
    place: string
  }): void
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

  // 끌어서 만든 블록은 30분 단위지만 여기서 분 단위로 고칠 수 있다. 폰에서는 끌 수 없어 이 입력칸으로 정한다
  const [date, setDate] = useState(block.start.slice(0, 10))
  const [from, setFrom] = useState(block.start.slice(11))
  const [to, setTo] = useState(block.end.slice(11))
  const time = (value: ISOTimeString | undefined) => value?.slice(0, 5) ?? ''

  const title = `${formatDay(date)} ${formatTime(from)} ~ ${formatTime(to)}`
  const canSave = text.trim() !== '' && date !== '' && from !== '' && to !== '' && from !== to && !busy

  const body = (
    <VStack gap={4}>
      <TextArea label={copy.block.text} value={text} onChange={setText} rows={2} hasAutoFocus width="100%" />
      <Grid columns={3} gap={2}>
        <DateInput
          label={copy.flight.date}
          value={date as ISODateString}
          onChange={value => setDate(value ?? '')}
          format={formatDay}
          width="100%"
        />
        <TimeInput
          label={copy.block.start}
          value={(from || undefined) as ISOTimeString | undefined}
          onChange={value => setFrom(time(value))}
          hourFormat="24h"
          width="100%"
        />
        <TimeInput
          label={copy.block.end}
          value={(to || undefined) as ISOTimeString | undefined}
          onChange={value => setTo(time(value))}
          hourFormat="24h"
          width="100%"
        />
      </Grid>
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
            onClick={() => canSave && onSave({
                  start: `${date}T${from}`,
                  end: flightEnd(date, from, to),
                  text: text.trim(),
                  memo: memo.trim(),
                  color,
                  sticker,
                  images,
                  place: place.trim(),
                })}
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
