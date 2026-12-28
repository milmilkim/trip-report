import {useState} from 'react'
import {Lightbox} from '@astryxdesign/core/Lightbox'
import './timetable.css'

// 카드 안에 있어도 썸네일을 누르면 카드의 상세 창이 아니라 이미지가 바로 크게 열린다
export function ImageThumbs({urls}: {urls: string[]}) {
  const [zoomed, setZoomed] = useState<number | null>(null)

  if (urls.length === 0) return null

  return (
    <div className="block-images">
      {urls.map((url, index) => (
        <button
          key={url}
          type="button"
          className="block-image-open"
          onClick={event => {
            event.stopPropagation()
            setZoomed(index)
          }}
        >
          <img src={url} alt="" />
        </button>
      ))}
      {zoomed !== null && (
        <Lightbox
          isOpen
          onOpenChange={isOpen => !isOpen && setZoomed(null)}
          media={urls.map(src => ({src, alt: ''}))}
          defaultIndex={zoomed}
          hasZoom
        />
      )}
    </div>
  )
}
