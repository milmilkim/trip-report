import {useCallback, useEffect, useRef, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {Center} from '@astryxdesign/core/Center'
import {ClickableCard} from '@astryxdesign/core/ClickableCard'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {Grid} from '@astryxdesign/core/Grid'
import {Heading} from '@astryxdesign/core/Heading'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Spinner} from '@astryxdesign/core/Spinner'
import {Text} from '@astryxdesign/core/Text'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import {RichTextEditor, RichTextEditorToolbar, RichTextView, type RichTextEditorRef} from '@astryxdesign/richtext'
import {copy} from '../copy'
import {notePreview} from '../lib/notePreview'
import {
  addNote,
  deleteNote,
  recordImage,
  subscribeNotes,
  updateNote,
  type Note,
  type Trip,
} from '../lib/trips'
import {canUpload, uploadImage, type UploadedImage} from '../lib/upload'
import {ImageShelf} from './ImageShelf'
import {PlaceField, PlaceLink} from './PlaceField'
import {ImageNode, ImagePastePlugin, insertImage, removeImageNodes} from './noteImage'
import {useConfirmDelete} from './useConfirmDelete'

const SAVE_DELAY_MS = 800

function NoteEditor({trip, note, onBack}: {trip: Trip; note: Note; onBack(): void}) {
  const tripId = trip.id
  const [title, setTitle] = useState(note.title)
  const [place, setPlace] = useState(note.place ?? '')
  const [uploading, setUploading] = useState(0)
  const editorRef = useRef<RichTextEditorRef>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const pending = useRef<{title?: string; content?: string; place?: string} | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const {confirmDelete, confirmElement} = useConfirmDelete()

  const noteImages = useRef(note.images ?? [])
  useEffect(() => {
    noteImages.current = note.images ?? []
  })
  const onUploaded = useCallback(
    (image: UploadedImage) => {
      recordImage(tripId, image).catch(console.error)
      updateNote(tripId, note.id, {images: [...noteImages.current, image.url]}).catch(console.error)
    },
    [tripId, note.id],
  )

  function flush() {
    clearTimeout(timer.current)
    if (pending.current) updateNote(tripId, note.id, pending.current).catch(console.error)
    pending.current = null
  }

  // 입력이 멈추면 저장한다
  function schedule(patch: {title?: string; content?: string; place?: string}) {
    pending.current = {...pending.current, ...patch}
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, SAVE_DELAY_MS)
  }

  // 목록으로 돌아가거나 탭을 떠날 때 아직 저장하지 않은 입력을 마저 쓴다
  const flushRef = useRef(flush)
  useEffect(() => {
    flushRef.current = flush
  })
  useEffect(() => () => flushRef.current(), [])

  function attach(files: Iterable<File>) {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      setUploading(count => count + 1)
      uploadImage(file)
        .then(image => {
          onUploaded(image)
          const editor = editorRef.current?.getEditor()
          if (editor) insertImage(editor, image.url)
        })
        .catch(console.error)
        .finally(() => setUploading(count => count - 1))
    }
  }

  return (
    <VStack gap={3}>
      <HStack hAlign="between" vAlign="center">
        <IconButton label={copy.trip.tabNotes} variant="ghost" icon={<Icon icon="chevronLeft" />} onClick={onBack} />
        <Button
          variant="destructive"
          label={copy.block.remove}
          onClick={() =>
            confirmDelete(() => {
              pending.current = null
              deleteNote(tripId, note.id).catch(console.error)
              onBack()
            })
          }
        />
      </HStack>
      {confirmElement}
      <Card padding={4}>
        <VStack gap={3}>
          <TextInput
            label={copy.notes.title}
            value={title}
            onChange={value => {
              setTitle(value)
              schedule({title: value})
            }}
            width="100%"
          />
          <PlaceField
            value={place}
            onChange={value => {
              setPlace(value)
              schedule({place: value.trim()})
            }}
          />
          <RichTextEditor
            ref={editorRef}
            label={copy.trip.tabNotes}
            isLabelHidden
            defaultValue={note.content || undefined}
            toolbar={<RichTextEditorToolbar />}
            nodes={[ImageNode]}
            plugins={{image: <ImagePastePlugin onUploaded={onUploaded} />}}
            minHeight={320}
            width="100%"
            onChange={state => schedule({content: JSON.stringify(state.toJSON())})}
          />
          {canUpload() && (
            <VStack gap={1}>
              <Text type="label">{copy.image.label}</Text>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <ImageShelf
                  trip={trip}
                  urls={note.images ?? []}
                  onDeleted={image => {
                    const editor = editorRef.current?.getEditor()
                    if (editor) removeImageNodes(editor, image.url)
                    updateNote(tripId, note.id, {images: noteImages.current.filter(url => url !== image.url)}).catch(
                      console.error,
                    )
                  }}
                />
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
              </HStack>
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  )
}

function NoteView({note, onBack, onEdit}: {note: Note; onBack(): void; onEdit(): void}) {
  return (
    <VStack gap={3}>
      <HStack hAlign="between" vAlign="center">
        <IconButton label={copy.trip.tabNotes} variant="ghost" icon={<Icon icon="chevronLeft" />} onClick={onBack} />
        <Button label={copy.notes.edit} onClick={onEdit} />
      </HStack>
      <Card padding={5}>
        <VStack gap={3}>
          <Heading level={2}>{note.title || copy.notes.untitled}</Heading>
          {note.place && <PlaceLink place={note.place} />}
          {note.content && <RichTextView value={note.content} nodes={[ImageNode]} />}
        </VStack>
      </Card>
    </VStack>
  )
}

function NoteCard({note, onOpen}: {note: Note; onOpen(): void}) {
  const {text, image} = notePreview(note.content)
  const title = note.title || copy.notes.untitled

  return (
    <ClickableCard label={title} onClick={onOpen} padding={0}>
      {image && <img className="note-card-image" src={image} alt="" />}
      <VStack gap={1} padding={4}>
        <Heading level={3} maxLines={1}>
          {title}
        </Heading>
        <div className="note-card-text">
          <Text color="secondary" maxLines={4}>
            {text}
          </Text>
        </div>
      </VStack>
    </ClickableCard>
  )
}

export function Notes({trip}: {trip: Trip}) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => subscribeNotes(trip.id, setNotes), [trip.id])

  if (notes === null) return null
  const open = notes.find(note => note.id === openId)
  // 카드를 누르면 보기 화면이 먼저 뜨고, 편집을 눌러야 에디터가 열린다
  if (open && editing) {
    return <NoteEditor key={open.id} trip={trip} note={open} onBack={() => setEditing(false)} />
  }
  if (open) return <NoteView note={open} onBack={() => setOpenId(null)} onEdit={() => setEditing(true)} />

  const addButton = (
    <Button
      variant="primary"
      label={copy.notes.add}
      onClick={() => {
        setOpenId(addNote(trip.id))
        setEditing(true)
      }}
    />
  )

  if (notes.length === 0) {
    return (
      <Center minHeight={240}>
        <EmptyState title={copy.notes.empty} actions={addButton} />
      </Center>
    )
  }

  return (
    <VStack gap={3}>
      <HStack hAlign="end">{addButton}</HStack>
      <Grid columns={{minWidth: 240}} gap={3}>
        {notes.map(note => (
          <NoteCard
            key={note.id}
            note={note}
            onOpen={() => {
              setOpenId(note.id)
              setEditing(false)
            }}
          />
        ))}
      </Grid>
    </VStack>
  )
}
