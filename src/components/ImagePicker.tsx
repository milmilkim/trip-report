import {useEffect, useRef, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Text} from '@astryxdesign/core/Text'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {deleteImage, recordImage, type Trip} from '../lib/trips'
import {canUpload, uploadImage} from '../lib/upload'
import './timetable.css'

type Props = {
  trip: Trip
  images: string[]
  onChange(images: string[]): void
  onBusy?(busy: boolean): void
  alt: string
}

// 블록 창과 항공편 창의 "이미지" 항목. 여정에 올린 이미지 전부를 보이고, 누르면 지금 창의 대상에 붙이거나 뗀다.
// 창이 열려 있는 동안에는 어디에서든 붙여넣기로 올릴 수 있다
export function ImagePicker({trip, images, onChange, onBusy, alt}: Props) {
  const [uploading, setUploading] = useState(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const latest = useRef(images)
  useEffect(() => {
    latest.current = images
  })
  useEffect(() => onBusy?.(uploading > 0), [uploading, onBusy])

  function attach(files: Iterable<File>) {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      setUploading(count => count + 1)
      uploadImage(file)
        .then(image => {
          recordImage(trip.id, image).catch(console.error)
          onChange([...latest.current, image.url])
        })
        .catch(console.error)
        .finally(() => setUploading(count => count - 1))
    }
  }

  const attachRef = useRef(attach)
  useEffect(() => {
    attachRef.current = attach
  })
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => attachRef.current(event.clipboardData?.files ?? [])
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [])

  if (!canUpload()) return null

  return (
    <VStack gap={1}>
      <Text type="label">{copy.image.label}</Text>
      <div className="block-images">
        {[...(trip.images ?? [])].reverse().map(image => (
          <div key={image.url} className="block-image">
            <button
              type="button"
              className="block-image-open"
              aria-pressed={images.includes(image.url)}
              onClick={() =>
                onChange(images.includes(image.url) ? images.filter(url => url !== image.url) : [...images, image.url])
              }
            >
              <img src={image.url} alt={alt} />
            </button>
            <IconButton
              label={copy.block.remove}
              size="sm"
              icon={<Icon icon="close" />}
              onClick={() => {
                deleteImage(trip.id, image).catch(console.error)
                onChange(images.filter(url => url !== image.url))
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
  )
}
