import {useCallback, useEffect, useRef, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {Center} from '@astryxdesign/core/Center'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {HStack} from '@astryxdesign/core/HStack'
import {Tab, TabList} from '@astryxdesign/core/TabList'
import {Text} from '@astryxdesign/core/Text'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import {RichTextEditor, RichTextEditorToolbar, type RichTextEditorRef} from '@astryxdesign/richtext'
import {copy} from '../copy'
import {canUpload, type UploadedImage} from '../lib/upload'
import {ImageShelf} from './ImageShelf'
import {ImageNode, ImagePastePlugin, removeImageNodes} from './noteImage'
import {addNote, deleteNote, recordImage, subscribeNotes, updateNote, type Note, type Trip} from '../lib/trips'

const SAVE_DELAY_MS = 800

function NoteEditor({trip, note}: {trip: Trip; note: Note}) {
  const tripId = trip.id
  const editorRef = useRef<RichTextEditorRef>(null)
  const onUploaded = useCallback(
    (image: UploadedImage) => void recordImage(tripId, image).catch(console.error),
    [tripId],
  )
  const [title, setTitle] = useState(note.title)
  const pending = useRef<{title?: string; content?: string} | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function flush() {
    clearTimeout(timer.current)
    if (pending.current) updateNote(tripId, note.id, pending.current).catch(console.error)
    pending.current = null
  }

  // 입력이 멈추면 저장한다
  function schedule(patch: {title?: string; content?: string}) {
    pending.current = {...pending.current, ...patch}
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, SAVE_DELAY_MS)
  }

  // 다른 메모로 넘어가거나 탭을 떠날 때 아직 저장하지 않은 입력을 마저 쓴다
  const flushRef = useRef(flush)
  useEffect(() => {
    flushRef.current = flush
  })
  useEffect(() => () => flushRef.current(), [])

  return (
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
            <ImageShelf
              trip={trip}
              onDeleted={image => {
                const editor = editorRef.current?.getEditor()
                if (editor) removeImageNodes(editor, image.url)
              }}
            />
          </VStack>
        )}
        <HStack>
          <Button
            variant="destructive"
            label={copy.block.remove}
            onClick={() => {
              pending.current = null
              deleteNote(tripId, note.id).catch(console.error)
            }}
          />
        </HStack>
      </VStack>
    </Card>
  )
}

export function Notes({trip}: {trip: Trip}) {
  const [notes, setNotes] = useState<Note[] | null>(null)
  const [selectedId, setSelectedId] = useState('')

  useEffect(() => subscribeNotes(trip.id, setNotes), [trip.id])

  if (notes === null) return null
  const selected = notes.find(note => note.id === selectedId) ?? notes[0]
  const addButton = <Button label={copy.notes.add} onClick={() => setSelectedId(addNote(trip.id))} />

  if (!selected) {
    return (
      <Center minHeight={240}>
        <EmptyState title={copy.notes.empty} actions={addButton} />
      </Center>
    )
  }

  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center" hAlign="between">
        <TabList value={selected.id} onChange={setSelectedId} size="sm">
          {notes.map(note => (
            <Tab key={note.id} value={note.id} label={note.title || copy.notes.untitled} />
          ))}
        </TabList>
        {addButton}
      </HStack>
      <NoteEditor key={selected.id} trip={trip} note={selected} />
    </VStack>
  )
}
