/**
 * streamStore — Streaming connection state management
 * Exported as a Behavior for Page/Component mixin.
 */

import type { StreamChunk, StreamDone, StreamError } from '../types/api'
import type { StreamState } from '../types/store'

const defaultState: StreamState = {
  status: 'idle',
  error: null,
  lastRequestId: null,
  elapsedMs: 0,
  thinkingEnabled: false,
}

let _startTimestamp = 0

function startTimer(): void {
  _startTimestamp = Date.now()
}

function getElapsed(): number {
  return Date.now() - _startTimestamp
}

export function createStreamBehavior(): Behavior.BehaviorInstance {
  return Behavior({
    data: { ...defaultState },

    /** Start a stream connection */
    onConnectStart(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior, requestId: string): void {
      startTimer()
      this.setData({
        status: 'connecting',
        lastRequestId: requestId,
        error: null,
        elapsedMs: 0,
      })
    },

    /** A chunk arrived */
    onChunk(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      chunk: StreamChunk,
    ): void {
      this.setData({
        status: 'streaming',
        elapsedMs: getElapsed(),
      })
    },

    /** Stream finished normally */
    onDone(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      this.setData({
        status: 'idle',
        elapsedMs: getElapsed(),
      })
    },

    /** Stream stopped by user */
    onStop(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      this.setData({
        status: 'stopped',
        elapsedMs: getElapsed(),
      })
    },

    /** Error occurred */
    onError(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      error: StreamError | null,
    ): void {
      this.setData({
        status: 'error',
        error,
        elapsedMs: getElapsed(),
      })
    },

    /** Reset to idle */
    reset(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      this.setData({
        status: 'idle',
        error: null,
        lastRequestId: null,
        elapsedMs: 0,
      })
    },

    /** Toggle thinking mode preference */
    toggleThinking(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      this.setData({
        thinkingEnabled: !this.data.thinkingEnabled,
      })
    },

    setThinkingEnabled(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      enabled: boolean,
    ): void {
      this.setData({ thinkingEnabled: enabled })
    },

    /** Get current full state */
    getState(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): StreamState {
      return { ...this.data } as StreamState
    },
  })
}
