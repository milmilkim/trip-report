import {afterEach, describe, expect, it, vi} from 'vitest'
import {canUpload, uploadImage} from './upload'

const png = (size = 10) => new File([new Uint8Array(size)], 'a.png', {type: 'image/png'})

function stub(response: {ok: boolean; status?: number; body: unknown}) {
  vi.stubEnv('VITE_CLOUDINARY_CLOUD_NAME', 'demo')
  vi.stubEnv('VITE_CLOUDINARY_UPLOAD_PRESET', 'unsigned_1')
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => ({
    ok: response.ok,
    status: response.status ?? 200,
    json: async () => response.body,
  }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('uploadImage', () => {
  it('프리셋과 파일을 Cloudinary 업로드 주소로 보내고 주소와 public_id를 돌려준다', async () => {
    const fetchMock = stub({
      ok: true,
      body: {secure_url: 'https://res.cloudinary.com/demo/image/upload/x.png', public_id: 'x', bytes: 10},
    })
    await expect(uploadImage(png())).resolves.toEqual({
      url: 'https://res.cloudinary.com/demo/image/upload/x.png',
      publicId: 'x',
    })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.cloudinary.com/v1_1/demo/image/upload')
    expect(init.method).toBe('POST')
    const body = init.body as FormData
    expect(body.get('upload_preset')).toBe('unsigned_1')
    expect(body.get('file')).toBeInstanceOf(File)
  })
  it('오류 응답이면 Cloudinary가 준 메시지로 실패한다', async () => {
    stub({ok: false, status: 400, body: {error: {message: 'Upload preset not found'}}})
    await expect(uploadImage(png())).rejects.toThrow('Upload preset not found')
  })
  it('이미지가 아니거나 10MB를 넘으면 보내지 않는다', async () => {
    const fetchMock = stub({ok: true, body: {}})
    await expect(uploadImage(new File(['x'], 'a.txt', {type: 'text/plain'}))).rejects.toThrow()
    await expect(uploadImage(png(10 * 1024 * 1024 + 1))).rejects.toThrow()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('canUpload', () => {
  it('env 값이 둘 다 있어야 true', () => {
    // 개발 기기의 .env에 실제 값이 있어도 결과가 같도록 비우고 시작한다
    vi.stubEnv('VITE_CLOUDINARY_CLOUD_NAME', '')
    vi.stubEnv('VITE_CLOUDINARY_UPLOAD_PRESET', '')
    expect(canUpload()).toBe(false)
    vi.stubEnv('VITE_CLOUDINARY_CLOUD_NAME', 'demo')
    expect(canUpload()).toBe(false)
    vi.stubEnv('VITE_CLOUDINARY_UPLOAD_PRESET', 'unsigned_1')
    expect(canUpload()).toBe(true)
  })
})
