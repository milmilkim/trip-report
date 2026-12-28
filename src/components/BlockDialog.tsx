import {useRef, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Text} from '@astryxdesign/core/Text'
import {TextArea} from '@astryxdesign/core/TextArea'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {STICKERS, stickerUrl} from '../lib/stickers'
import {BLOCK_COLORS, formatDay, formatTime, type Block, type BlockColor} from '../lib/time'
import {deleteImage, recordImage, type Trip} from '../lib/trips'
import {canUpload, uploadImage} from '../lib/upload'
import {Modal} from './Modal'
import './timetable.css'

type Props = {
  trip: Trip
  block: Omit<Block, 'id'> & {id?: string}
  onSave(patch: {text: string; memo: string; color: BlockColor | ''; sticker: string; images: string[]}): void
  onDelete?(): void
  onClose(): void
}

export function BlockDialog({trip, block, onSave, onDelete, onClose}: Props) {
  const [text, setText] = useState(block.text)
  const [memo, setMemo] = useState(block.memo)
  const [color, setColor] = useState(block.color)
  const [sticker, setSticker] = useState(block.sticker ?? '')
  const [images, setImages] = useState(block.images ?? [])
  const [uploading, setUploading] = useState(0)
  const fileInput = useRef<HTMLInputElement>(null)

  function attach(files: Iterable<File>) {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      setUploading(count => count + 1)
      uploadImage(file)
        .then(image => {
          recordImage(trip.id, image).catch(console.error)
          setImages(current => [...current, image.url])
        })
        .catch(console.error)
        .finally(() => setUploading(count => count - 1))
    }
  }

  const title = `${formatDay(block.start.slice(0, 10))} ${formatTime(block.start.slice(11))} ~ ${formatTime(block.end.slice(11))}`
  const canSave = text.trim() !== '' && uploading === 0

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
      {canUpload() && (
        <VStack gap={1}>
          <Text type="label">{copy.image.label}</Text>
          <div className="block-images">
            {[...(trip.images ?? [])].reverse().map(image => (
              <div key={image.url} className="block-image">
                {/* 누르면 이 블록에 붙이거나 뗀다. 붙은 이미지는 테두리로 표시한다 */}
                <button
                  type="button"
                  className="block-image-open"
                  aria-pressed={images.includes(image.url)}
                  onClick={() =>
                    setImages(
                      images.includes(image.url) ? images.filter(url => url !== image.url) : [...images, image.url],
                    )
                  }
                >
                  <img src={image.url} alt={text} />
                </button>
                <IconButton
                  label={copy.block.remove}
                  size="sm"
                  icon={<Icon icon="close" />}
                  onClick={() => {
                    deleteImage(trip.id, image).catch(console.error)
                    setImages(images.filter(url => url !== image.url))
                  }}
                />
              </div>
            ))}
            {uploading > 0 && <Spinner />}
            <Button label={copy.image.add} size="sm" onClick={() => fileInput.current?.click()} />
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={event => {
                attach(event.target.files ?? [])
                event.target.value = ''
              }}
            />
          </div>
        </VStack>
      )}
      <HStack hAlign="between" vAlign="center">
        {onDelete ? <Button variant="destructive" label={copy.block.remove} onClick={onDelete} /> : <span />}
        <HStack gap={2}>
          <Button label={copy.block.cancel} onClick={onClose} />
          <Button
            variant="primary"
            label={copy.block.save}
            isDisabled={!canSave}
            onClick={() => canSave && onSave({text: text.trim(), memo: memo.trim(), color, sticker, images})}
          />
        </HStack>
      </HStack>
    </VStack>
  )

  return (
    <Modal title={title} onClose={onClose}>
      {/* 이미지는 창 어디에서든 붙여넣기로 첨부한다. 업로드 설정(env)이 없으면 받지 않는다 */}
      <div onPaste={event => canUpload() && attach(event.clipboardData.files)}>{body}</div>
    </Modal>
  )
}
