import {useState} from 'react'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Lightbox} from '@astryxdesign/core/Lightbox'
import {copy} from '../copy'
import {deleteImage, type Trip, type TripImage} from '../lib/trips'
import './timetable.css'

// 이 메모에서 올린 이미지. 본문에서 뺀 이미지도 여기 남아 있어 지울 수 있다
export function ImageShelf({trip, urls, onDeleted}: {trip: Trip; urls: string[]; onDeleted?(image: TripImage): void}) {
  const [zoomed, setZoomed] = useState<number | null>(null)
  const images = (trip.images ?? []).filter(image => urls.includes(image.url)).reverse()

  if (images.length === 0) return null

  return (
    <div className="block-images">
      {images.map((image, index) => (
        <div key={image.url} className="block-image">
          <button type="button" className="block-image-open" onClick={() => setZoomed(index)}>
            <img src={image.url} alt="" />
          </button>
          <IconButton
            label={copy.block.remove}
            size="sm"
            icon={<Icon icon="close" />}
            onClick={() => {
              deleteImage(trip.id, image).catch(console.error)
              onDeleted?.(image)
            }}
          />
        </div>
      ))}
      {zoomed !== null && (
        <Lightbox
          isOpen
          onOpenChange={isOpen => !isOpen && setZoomed(null)}
          media={images.map(image => ({src: image.url, alt: ''}))}
          defaultIndex={zoomed}
          hasZoom
        />
      )}
    </div>
  )
}
