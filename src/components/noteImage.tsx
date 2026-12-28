import {useEffect, type JSX} from 'react'
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext'
import {
  $insertNodes,
  COMMAND_PRIORITY_HIGH,
  DecoratorNode,
  PASTE_COMMAND,
  type NodeKey,
  type SerializedLexicalNode,
} from 'lexical'
import {canUpload, uploadImage} from '../lib/upload'
import './timetable.css'

type SerializedImageNode = SerializedLexicalNode & {src: string}

// richtext 에디터에는 이미지가 기본으로 없어서 nodes 확장 지점에 넣는 노드
// oxlint-disable-next-line react/only-export-components
export class ImageNode extends DecoratorNode<JSX.Element> {
  __src: string

  static getType() {
    return 'image'
  }

  static clone(node: ImageNode) {
    return new ImageNode(node.__src, node.__key)
  }

  static importJSON(json: SerializedImageNode) {
    return new ImageNode(json.src)
  }

  constructor(src: string, key?: NodeKey) {
    super(key)
    this.__src = src
  }

  exportJSON(): SerializedImageNode {
    return {...super.exportJSON(), src: this.__src}
  }

  createDOM() {
    return document.createElement('div')
  }

  updateDOM() {
    return false
  }

  decorate() {
    return <img src={this.__src} alt="" className="note-image" />
  }
}

export function ImagePastePlugin() {
  const [editor] = useLexicalComposerContext()

  useEffect(
    () =>
      editor.registerCommand(
        PASTE_COMMAND,
        event => {
          const files = event instanceof ClipboardEvent ? [...(event.clipboardData?.files ?? [])] : []
          const images = files.filter(file => file.type.startsWith('image/'))
          if (images.length === 0 || !canUpload()) return false
          event.preventDefault()
          for (const image of images) {
            uploadImage(image)
              .then(src => editor.update(() => $insertNodes([new ImageNode(src)])))
              .catch(console.error)
          }
          return true
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor],
  )

  return null
}
