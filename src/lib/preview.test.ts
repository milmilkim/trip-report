import {describe, expect, it} from 'vitest'
import {previewOf} from './preview'

const trip = {
  id: 't1',
  title: '삿포로',
  startDate: '2027-02-13',
  endDate: '2027-02-16',
  slotMinTime: '07:00',
  slotMaxTime: '24:00',
  members: ['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com', 'e@x.com'],
  cover: 'blue',
  profiles: {u1: {email: 'a@x.com', name: 'Alice', photo: 'https://p/a.png'}},
}

describe('previewOf', () => {
  it('이름, 기간, 커버, 동행 수를 담는다', () =>
    expect(previewOf(trip)).toMatchObject({
      title: '삿포로',
      startDate: '2027-02-13',
      endDate: '2027-02-16',
      cover: 'blue',
      memberCount: 5,
    }))
  it('동행은 4명까지 이름과 사진만 담고 이메일은 담지 않는다', () => {
    const {people} = previewOf(trip)
    expect(people).toHaveLength(4)
    expect(people[0]).toEqual({name: 'Alice', photo: 'https://p/a.png'})
    expect(people[1]).toEqual({name: '', photo: ''})
    expect(JSON.stringify(previewOf(trip))).not.toContain('@x.com')
  })
  it('커버가 없으면 빈 문자열', () => expect(previewOf({...trip, cover: undefined}).cover).toBe(''))
})
