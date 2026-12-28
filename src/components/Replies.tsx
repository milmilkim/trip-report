import {useState} from 'react'
import {Avatar} from '@astryxdesign/core/Avatar'
import {Button} from '@astryxdesign/core/Button'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Text} from '@astryxdesign/core/Text'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {addReply, deleteReply, type Reply, type ReplyTarget} from '../lib/replyStore'
import {formatStamp} from '../lib/time'
import type {Trip} from '../lib/trips'
import type {ConfirmDelete} from './useConfirmDelete'
import './polls.css'

type Props = {
  trip: Trip
  target: ReplyTarget
  replies: Reply[]
  uid: string
  confirmDelete: ConfirmDelete
}

// 안건과 게시판 글 아래의 간단한 답글. 답글에 다시 답글을 달 수는 없다
export function Replies({trip, target, replies, uid, confirmDelete}: Props) {
  const [text, setText] = useState('')

  function add() {
    if (text.trim() === '') return
    addReply(target, {text: text.trim(), createdBy: uid}).catch(console.error)
    setText('')
  }

  return (
    <VStack gap={2}>
      {replies.map(reply => {
        const author = trip.profiles?.[reply.createdBy]
        return (
          <HStack key={`${reply.createdBy} ${reply.at}`} gap={2} vAlign="start">
            <Avatar size="xsm" src={author?.photo || undefined} name={author?.name || undefined} />
            <div className="reply-body">
              <HStack gap={1.5} vAlign="center">
                <Text type="supporting" weight="semibold">
                  {author?.name}
                </Text>
                <Text type="supporting" color="secondary">
                  {formatStamp(reply.at)}
                </Text>
              </HStack>
              <Text>{reply.text}</Text>
            </div>
            {reply.createdBy === uid && (
              <IconButton
                label={copy.block.remove}
                size="sm"
                variant="ghost"
                icon={<Icon icon="close" />}
                onClick={() => confirmDelete(() => deleteReply(target, reply).catch(console.error))}
              />
            )}
          </HStack>
        )
      })}
      <HStack gap={2} vAlign="center">
        <div className="reply-input">
          <TextInput
            label={copy.reply.text}
            isLabelHidden
            placeholder={copy.reply.text}
            size="sm"
            value={text}
            onChange={setText}
            onEnter={add}
            width="100%"
          />
        </div>
        <Button label={copy.reply.add} size="sm" isDisabled={text.trim() === ''} onClick={add} />
      </HStack>
    </VStack>
  )
}
