// @ts-check
// Types shared by the app screens. No runtime code.

/**
 * What a screen gets besides the state.
 * @typedef {object} Ctx
 * @property {string} today ISO date
 * @property {() => import('../../types.js').State} getState
 * @property {(type: string, payload: any) => void} dispatch
 * @property {(id: string) => void} navigate
 * @property {(message: string, question?: string) => void} notify
 * @property {(text: string) => void} runCommand
 * @property {Record<string, any>} ui this screen's own view state (form drafts, pending replies)
 * @property {() => void} rerender
 */

/**
 * @typedef {object} Screen
 * @property {string} id route id, as in #/today
 * @property {string} titleKey i18n key of the screen name
 * @property {(state: import('../../types.js').State, ctx: Ctx) => import('../dom.js').SafeHtml} view
 * @property {Record<string, (ctx: Ctx, element: HTMLElement, event: Event) => void>} [handlers] keyed by data-action
 */

export {};
