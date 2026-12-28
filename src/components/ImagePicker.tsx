import {useEffect, useRef, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Lightbox} from '@astryxdesign/core/Lightbox'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Text} from '@astryxdesign/core/Text'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {deleteImage, holdUpload, type Trip} from '../lib/trips'
import {canUpload, uploadImage} from '../lib/upload'
import './timetable.css'

type Props = {
  trip: Trip
  images: string[]
  onChange(images: string[]): void
  onBusy?(busy: boolean): void
  alt: string
}

// 블록, 항공편, 숙소 창의 "이미지" 항목. 그 일정에 붙은 이미지만 보인다.
// 창이 열려 있는 동안에는 어디에서든 붙여넣기로 올릴 수 있고, 썸네일을 누르면 크게 보인다
export function ImagePicker({trip, images, onChange, onBusy, alt}: Props) {
  const [uploading, setUploading] = useState(0)
  const [zoomed, setZoomed] = useState<number | null>(null)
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
          holdUpload(image)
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

  function remove(url: string) {
    onChange(images.filter(image => image !== url))
    const recorded = trip.images?.find(image => image.url === url)
    if (recorded) deleteImage(trip.id, recorded).catch(console.error)
  }

  if (!canUpload()) return null

  return (
    <VStack gap={1}>
      <Text type="label">{copy.image.label}</Text>
      <div className="block-images">
        {images.map((url, index) => (
          <div key={url} className="block-image">
            <button type="button" className="block-image-open" onClick={() => setZoomed(index)}>
              <img src={url} alt={alt} />
            </button>
            <IconButton label={copy.block.remove} size="sm" icon={<Icon icon="close" />} onClick={() => remove(url)} />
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
      {zoomed !== null && (
        <Lightbox
          isOpen
          onOpenChange={isOpen => !isOpen && setZoomed(null)}
          media={images.map(src => ({src, alt}))}
          defaultIndex={zoomed}
          hasZoom
        />
      )}
    </VStack>
  )
}
