import {useEffect, type JSX} from 'react'
import {useLexicalComposerContext} from '@lexical/react/LexicalComposerContext'
import {
  $getRoot,
  $getSelection,
  $insertNodes,
  $nodesOfType,
  COMMAND_PRIORITY_HIGH,
  DecoratorNode,
  PASTE_COMMAND,
  type LexicalEditor,
  type NodeKey,
  type SerializedLexicalNode,
} from 'lexical'
import {canUpload, uploadImage, type UploadedImage} from '../lib/upload'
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

export function ImagePastePlugin({onUploaded}: {onUploaded(image: UploadedImage): void}) {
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
              .then(image => {
                onUploaded(image)
                editor.update(() => $insertNodes([new ImageNode(image.url)]))
              })
              .catch(console.error)
          }
          return true
        },
        COMMAND_PRIORITY_HIGH,
      ),
    [editor, onUploaded],
  )

  return null
}

// 목록에서 지운 이미지를 본문에서도 뺀다
// oxlint-disable-next-line react/only-export-components
export function removeImageNodes(editor: LexicalEditor, src: string) {
  editor.update(() => {
    for (const node of $nodesOfType(ImageNode)) if (node.__src === src) node.remove()
  })
}

// 파일 선택으로 올린 이미지를 넣는다. 커서가 본문에 없으면 맨 끝에 붙인다
// oxlint-disable-next-line react/only-export-components
export function insertImage(editor: LexicalEditor, src: string) {
  editor.update(() => {
    const node = new ImageNode(src)
    if ($getSelection()) $insertNodes([node])
    else $getRoot().append(node)
  })
}
