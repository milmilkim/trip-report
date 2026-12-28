import {useEffect, useState} from 'react'
import {Avatar} from '@astryxdesign/core/Avatar'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Text} from '@astryxdesign/core/Text'
import {TextArea} from '@astryxdesign/core/TextArea'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {postStamp, type Post} from '../lib/posts'
import {addPost, deletePost, subscribePosts} from '../lib/postStore'
import {commitImages, type Trip} from '../lib/trips'
import {ImagePicker} from './ImagePicker'
import {ImageThumbs} from './ImageThumbs'
import {Replies} from './Replies'
import {useConfirmDelete} from './useConfirmDelete'
import './timetable.css'

// 여행 후기나 수다를 올리는 곳. 최신 글이 위에 온다
export function Board({trip}: {trip: Trip}) {
  const {user} = useAuth()
  const [posts, setPosts] = useState<Post[]>([])
  const [text, setText] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const {confirmDelete, confirmElement} = useConfirmDelete()

  useEffect(() => subscribePosts(trip.id, setPosts), [trip.id])

  const uid = user?.uid
  if (!uid) return null

  const canPost = (text.trim() !== '' || images.length > 0) && !busy

  function post() {
    if (!canPost || !uid) return
    // 오프라인에서는 서버 응답이 올 때까지 끝나지 않으므로 기다리지 않고 입력칸을 비운다
    addPost(trip.id, {text: text.trim(), images, createdBy: uid}).catch(console.error)
    commitImages(trip.id, images)
    setText('')
    setImages([])
  }

  return (
    <VStack gap={4} maxWidth={640}>
      <VStack gap={3}>
        <TextArea label={copy.block.text} value={text} onChange={setText} rows={3} width="100%" />
        <ImagePicker trip={trip} images={images} onChange={setImages} onBusy={setBusy} alt={text} />
        <HStack hAlign="end">
          <Button variant="primary" label={copy.board.post} isDisabled={!canPost} onClick={post} />
        </HStack>
      </VStack>
      {posts.length === 0 && <EmptyState title={copy.board.empty} headingLevel={2} />}
      {posts.map(item => {
        const author = trip.profiles?.[item.createdBy]
        return (
          <Card key={item.id}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <Avatar size="sm" src={author?.photo || undefined} name={author?.name || undefined} />
                <Text weight="semibold">{author?.name}</Text>
                <Text color="secondary">{postStamp(item.createdAt)}</Text>
                <span style={{flex: 1}} />
                {/* 규칙으로는 동행 누구나 지울 수 있지만 남의 후기를 실수로 지우지 않게 올린 사람에게만 보인다 */}
                {item.createdBy === uid && (
                  <IconButton
                    label={copy.block.remove}
                    size="sm"
                    variant="ghost"
                    icon={<Icon icon="close" />}
                    onClick={() => confirmDelete(() => deletePost(trip.id, item.id).catch(console.error))}
                  />
                )}
              </HStack>
              {item.text && (
                <div className="note-card-text">
                  <Text>{item.text}</Text>
                </div>
              )}
              <ImageThumbs urls={item.images ?? []} />
              <Replies
                trip={trip}
                target={{tripId: trip.id, sub: 'posts', id: item.id}}
                replies={item.replies ?? []}
                uid={uid}
                confirmDelete={confirmDelete}
              />
            </VStack>
          </Card>
        )
      })}
      {confirmElement}
    </VStack>
  )
}
