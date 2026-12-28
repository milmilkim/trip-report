import {useEffect, useState} from 'react'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Text} from '@astryxdesign/core/Text'
import {TextInput} from '@astryxdesign/core/TextInput'
import {ToggleButton} from '@astryxdesign/core/ToggleButton'
import {VStack} from '@astryxdesign/core/VStack'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {nextVote, tally, type Poll, type Vote} from '../lib/polls'
import {addPoll, castVote, deletePoll, subscribePolls} from '../lib/pollStore'
import type {Trip} from '../lib/trips'
import {youtubeEmbed, youtubeId, youtubeThumb} from '../lib/youtube'
import {Members} from './Members'
import {Replies} from './Replies'
import {ThumbDown, ThumbUp} from './ThumbIcons'
import {useConfirmDelete, type ConfirmDelete} from './useConfirmDelete'
import './polls.css'

const ICONS = {up: ThumbUp, down: ThumbDown}

type CardProps = {trip: Trip; poll: Poll; uid: string; confirmDelete: ConfirmDelete}

function PollCard({trip, poll, uid, confirmDelete}: CardProps) {
  const [playing, setPlaying] = useState(false)
  const videoId = youtubeId(poll.youtube)
  const voters = tally(poll.votes)
  const mine = poll.votes?.[uid]

  const side = (vote: Vote) => (
    <HStack gap={1} vAlign="center">
      <ToggleButton
        label={copy.poll[vote]}
        size="sm"
        icon={<Icon icon={ICONS[vote]} />}
        isPressed={mine === vote}
        onPressedChange={() => castVote(trip.id, poll.id, uid, nextVote(mine, vote)).catch(console.error)}
      >
        {voters[vote].length}
      </ToggleButton>
      {voters[vote].length > 0 && (
        <Members
          preview={{
            people: voters[vote].map(voter => trip.profiles?.[voter] ?? {name: '', photo: ''}),
            memberCount: voters[vote].length,
          }}
        />
      )}
    </HStack>
  )

  return (
    <div className="poll">
      <Card padding={0}>
        {videoId &&
          (playing ? (
            <iframe
              className="poll-video"
              src={youtubeEmbed(videoId)}
              title={poll.text}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button type="button" className="poll-video poll-thumb" onClick={() => setPlaying(true)}>
              <img src={youtubeThumb(videoId)} alt={poll.text} loading="lazy" />
            </button>
          ))}
        <VStack gap={3} padding={4}>
          <div className="poll-text">
            <Text weight="semibold">{poll.text}</Text>
          </div>
          <HStack gap={2} vAlign="start" hAlign="between">
            <div className="poll-votes">
              {side('up')}
              {side('down')}
            </div>
            <IconButton
              label={copy.block.remove}
              size="sm"
              variant="ghost"
              icon={<Icon icon="close" />}
              onClick={() => confirmDelete(() => deletePoll(trip.id, poll.id).catch(console.error))}
            />
          </HStack>
          <Replies
            trip={trip}
            target={{tripId: trip.id, sub: 'polls', id: poll.id}}
            replies={poll.replies ?? []}
            uid={uid}
            confirmDelete={confirmDelete}
          />
        </VStack>
      </Card>
    </div>
  )
}

export function Polls({trip}: {trip: Trip}) {
  const {user} = useAuth()
  const [polls, setPolls] = useState<Poll[]>([])
  const [text, setText] = useState('')
  const [youtube, setYoutube] = useState('')
  const {confirmDelete, confirmElement} = useConfirmDelete()

  useEffect(() => subscribePolls(trip.id, setPolls), [trip.id])

  const uid = user?.uid
  if (!uid) return null

  const isBadAddress = youtube.trim() !== '' && youtubeId(youtube) === null
  const canAdd = text.trim() !== '' && !isBadAddress

  function add() {
    if (!canAdd || !uid) return
    // 오프라인에서는 서버 응답이 올 때까지 끝나지 않으므로 기다리지 않고 입력칸을 비운다
    addPoll(trip.id, {text: text.trim(), youtube: youtube.trim(), createdBy: uid}).catch(console.error)
    setText('')
    setYoutube('')
  }

  return (
    <VStack gap={4}>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <TextInput label={copy.poll.text} value={text} onChange={setText} onEnter={add} width={280} />
        <TextInput
          label={copy.poll.youtube}
          type="url"
          value={youtube}
          onChange={setYoutube}
          onEnter={add}
          status={isBadAddress ? {type: 'error'} : undefined}
          width={280}
        />
        <Button variant="primary" label={copy.poll.add} isDisabled={!canAdd} onClick={add} />
      </HStack>
      <div className="polls">
        {polls.map(poll => (
          <PollCard key={poll.id} trip={trip} poll={poll} uid={uid} confirmDelete={confirmDelete} />
        ))}
      </div>
      {confirmElement}
    </VStack>
  )
}
