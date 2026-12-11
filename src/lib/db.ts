//@ts-ignore
const pocketbase_url = import.meta.env?.VITE_POCKETBASE_URL as string
import PocketBase, { BaseAuthStore } from 'pocketbase'
import type { TypedPocketBase } from './db.types'


function resolvePocketBaseUrl(): string {
  if (!pocketbase_url) {
    throw new Error('VITE_POCKETBASE_URL is not defined')
  }
  return pocketbase_url.startsWith('http') ? pocketbase_url : `http://${pocketbase_url}`
}

// class PocketBaseSingleton {
//   private static instance: TypedPocketBase

//   private constructor() {} // prevent direct instantiation

//   static getInstance(): TypedPocketBase {
//     if (!PocketBaseSingleton.instance) {
//       PocketBaseSingleton.instance = new PocketBase(
//         pocketbase_url?.startsWith('http') ? pocketbase_url : `http://${pocketbase_url}`
//       ) as TypedPocketBase
//     }
//     return PocketBaseSingleton.instance
//   }
// }
class PocketBaseSingleton {
  private static instance: TypedPocketBase
  private static superuserInstance: TypedPocketBase

  private constructor() { } // prevent direct instantiation

  static getInstance(): TypedPocketBase {
    if (!PocketBaseSingleton.instance) {
      PocketBaseSingleton.instance = new PocketBase(resolvePocketBaseUrl()) as TypedPocketBase
    }
    return PocketBaseSingleton.instance
  }

  static getSuperuserInstance(): TypedPocketBase {
    if (!PocketBaseSingleton.superuserInstance) {
      // Isolated in-memory store so superuser auth does not overwrite the regular user's authStore
      PocketBaseSingleton.superuserInstance = new PocketBase(
        resolvePocketBaseUrl(),
        new BaseAuthStore()
      ) as TypedPocketBase
    }
    return PocketBaseSingleton.superuserInstance
  }
}

export default PocketBaseSingleton

const inflight = new Map<string, Promise<unknown>>()

export function fetchOnce<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key) as Promise<T> | undefined
  if (existing) return existing

  const promise = fn().finally(() => {
    inflight.delete(key)
  })

  inflight.set(key, promise)
  return promise
}
