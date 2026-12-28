import {useEffect, useState} from 'react'
import {Avatar} from '@astryxdesign/core/Avatar'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {Center} from '@astryxdesign/core/Center'
import {EmptyState} from '@astryxdesign/core/EmptyState'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Text} from '@astryxdesign/core/Text'
import {TextArea} from '@astryxdesign/core/TextArea'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {formatStamp} from '../lib/time'
import {addPost, commitImages, deletePost, subscribePosts, type Post, type Trip} from '../lib/trips'
import {ImagePicker} from './ImagePicker'
import {ImageThumbs} from './ImageThumbs'

function PostCard({trip, post}: {trip: Trip; post: Post}) {
  const author = trip.profiles?.[post.createdBy]

  return (
    <Card padding={4}>
      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center">
          <HStack gap={2} vAlign="center">
            <Avatar size="sm" src={author?.photo || undefined} name={author?.name || undefined} tooltip={false} />
            <Text weight="semibold">{author?.name}</Text>
            <Text color="secondary" type="supporting">
              {post.createdAt ? formatStamp(post.createdAt.toDate().toISOString()) : ''}
            </Text>
          </HStack>
          <IconButton
            label={copy.block.remove}
            variant="ghost"
            size="sm"
            icon={<Icon icon="close" />}
            onClick={() => deletePost(trip.id, post.id).catch(console.error)}
          />
        </HStack>
        <div className="post-text">
          <Text>{post.text}</Text>
        </div>
        <ImageThumbs urls={post.images ?? []} />
      </VStack>
    </Card>
  )
}

// 여행 후기나 수다를 올리는 곳. 댓글은 없다
export function Board({trip}: {trip: Trip}) {
  const {user} = useAuth()
  const uid = user?.uid ?? ''
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [text, setText] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => subscribePosts(trip.id, setPosts), [trip.id])

  const canPost = text.trim() !== '' && !busy && uid !== ''

  function post() {
    if (!canPost) return
    addPost(trip.id, {text: text.trim(), images, createdBy: uid}).catch(console.error)
    commitImages(trip.id, images)
    setText('')
    setImages([])
  }

  return (
    <VStack gap={4}>
      <Card padding={4}>
        <VStack gap={3}>
          <TextArea label={copy.block.text} value={text} onChange={setText} rows={3} width="100%" />
          <ImagePicker trip={trip} images={images} onChange={setImages} onBusy={setBusy} alt="" />
          <HStack hAlign="end">
            <Button variant="primary" label={copy.board.post} isDisabled={!canPost} onClick={post} />
          </HStack>
        </VStack>
      </Card>
      {posts?.length === 0 && (
        <Center minHeight={160}>
          <EmptyState title={copy.board.empty} />
        </Center>
      )}
      {posts?.map(item => <PostCard key={item.id} trip={trip} post={item} />)}
    </VStack>
  )
}
