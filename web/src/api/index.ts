import { demoApi } from './demo'
import { httpApi } from './http'
import type { Api } from './types'

/** Demo build (`npm run build:demo`) runs on fictional data in the browser; the normal build talks to FastAPI. */
export const IS_DEMO = import.meta.env.VITE_DEMO === '1'
export const api: Api = IS_DEMO ? demoApi : httpApi
export * from './types'
