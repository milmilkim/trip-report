export type Choice = 'up' | 'down'
export type Votes = Record<string, Choice>

// 한 사람이 안건마다 한 표. 같은 것을 다시 누르면 취소되고 반대쪽을 누르면 바뀐다
export function castVote(votes: Votes, uid: string, choice: Choice): Votes {
  const {[uid]: current, ...others} = votes
  return current === choice ? others : {...others, [uid]: choice}
}

export function tally(votes: Votes | undefined): {up: string[]; down: string[]} {
  const entries = Object.entries(votes ?? {})
  const pick = (choice: Choice) => entries.filter(([, vote]) => vote === choice).map(([uid]) => uid)
  return {up: pick('up'), down: pick('down')}
}
