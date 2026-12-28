import {useEffect, useState} from 'react'
import {Avatar} from '@astryxdesign/core/Avatar'
import {AvatarGroup} from '@astryxdesign/core/AvatarGroup'
import {Button} from '@astryxdesign/core/Button'
import {Card} from '@astryxdesign/core/Card'
import {HStack} from '@astryxdesign/core/HStack'
import {Icon} from '@astryxdesign/core/Icon'
import {IconButton} from '@astryxdesign/core/IconButton'
import {Text} from '@astryxdesign/core/Text'
import {TextInput} from '@astryxdesign/core/TextInput'
import {VStack} from '@astryxdesign/core/VStack'
import thumbsDown from '../assets/icons/thumbs-down.svg'
import thumbsUp from '../assets/icons/thumbs-up.svg'
import {copy} from '../copy'
import {useAuth} from '../lib/auth'
import {addPoll, deletePoll, subscribePolls, votePoll, type Poll, type Trip} from '../lib/trips'
import {tally, type Choice} from '../lib/votes'
import {youtubeId} from '../lib/youtube'
import './timetable.css'

function Video({id}: {id: string}) {
  const [playing, setPlaying] = useState(false)

  // 썸네일을 누르기 전에는 유튜브 플레이어를 불러오지 않는다
  return playing ? (
    <iframe
      className="poll-video"
      src={`https://www.youtube.com/embed/${id}?autoplay=1`}
      title="YouTube"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowFullScreen
    />
  ) : (
    <button type="button" className="poll-video poll-video-thumb" onClick={() => setPlaying(true)}>
      <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" />
    </button>
  )
}

function VoteButton({
  trip,
  label,
  icon,
  voters,
  isMine,
  onClick,
}: {
  trip: Trip
  label: string
  icon: string
  voters: string[]
  isMine: boolean
  onClick(): void
}) {
  return (
    <HStack gap={1} vAlign="center">
      <Button
        label={label}
        variant={isMine ? 'primary' : 'secondary'}
        size="sm"
        icon={<img className="poll-icon" src={icon} alt="" />}
        onClick={onClick}
      >
        {voters.length}
      </Button>
      {voters.length > 0 && (
        <AvatarGroup size="xsm">
          {voters.map(uid => {
            const profile = trip.profiles?.[uid]
            return <Avatar key={uid} src={profile?.photo || undefined} name={profile?.name || undefined} />
          })}
        </AvatarGroup>
      )}
    </HStack>
  )
}

function PollCard({trip, poll, uid}: {trip: Trip; poll: Poll; uid: string}) {
  const {up, down} = tally(poll.votes)
  const video = youtubeId(poll.youtube)
  const vote = (choice: Choice) => votePoll(trip.id, poll, uid, choice).catch(console.error)

  return (
    <div className="poll-card">
      <Card padding={0}>
        {video && <Video id={video} />}
        <VStack gap={3} padding={4}>
          <Text type="large">{poll.text}</Text>
          <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
            <HStack gap={3} vAlign="center" wrap="wrap">
              <VoteButton
                trip={trip}
                label={copy.poll.up}
                icon={thumbsUp}
                voters={up}
                isMine={up.includes(uid)}
                onClick={() => vote('up')}
              />
              <VoteButton
                trip={trip}
                label={copy.poll.down}
                icon={thumbsDown}
                voters={down}
                isMine={down.includes(uid)}
                onClick={() => vote('down')}
              />
            </HStack>
            <IconButton
              label={copy.block.remove}
              variant="ghost"
              size="sm"
              icon={<Icon icon="close" />}
              onClick={() => deletePoll(trip.id, poll.id).catch(console.error)}
            />
          </HStack>
        </VStack>
      </Card>
    </div>
  )
}

export function Polls({trip}: {trip: Trip}) {
  const {user} = useAuth()
  const uid = user?.uid ?? ''
  const [polls, setPolls] = useState<Poll[]>([])
  const [text, setText] = useState('')
  const [youtube, setYoutube] = useState('')

  useEffect(() => subscribePolls(trip.id, setPolls), [trip.id])

  // 유튜브 주소 칸은 비우거나 유튜브 주소여야 한다
  const isYoutubeOk = youtube.trim() === '' || youtubeId(youtube) !== null
  const canAdd = text.trim() !== '' && isYoutubeOk && uid !== ''

  function add() {
    if (!canAdd) return
    addPoll(trip.id, {text: text.trim(), youtube: youtube.trim(), createdBy: uid}).catch(console.error)
    setText('')
    setYoutube('')
  }

  return (
    <VStack gap={4}>
      <Card padding={4}>
        <VStack gap={3}>
          <TextInput label={copy.poll.text} value={text} onChange={setText} onEnter={add} width="100%" />
          <TextInput
            label={copy.poll.youtube}
            value={youtube}
            onChange={setYoutube}
            onEnter={add}
            status={isYoutubeOk ? undefined : {type: 'error'}}
            width="100%"
          />
          <HStack hAlign="end">
            <Button variant="primary" label={copy.poll.add} isDisabled={!canAdd} onClick={add} />
          </HStack>
        </VStack>
      </Card>
      <div className="polls">
        {polls.map(poll => (
          <PollCard key={poll.id} trip={trip} poll={poll} uid={uid} />
        ))}
      </div>
    </VStack>
  )
}
