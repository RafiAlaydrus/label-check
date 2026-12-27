import { btn, primary, back } from './common'
export const camera = `<div class="camera"><video autoplay muted playsinline></video><div id="guide"></div>${btn('close', 'Close')}<p>Include the column headings.</p><button disabled id="shutter" aria-label="Capture label"></button>${btn('photo', 'Photos')}</div>`
export const reading = `<section class="center"><div id="preview"></div><h1 role="status">Preparing scanner…</h1>${btn('close', 'Cancel')}</section>`
export const adjust = `<header>${back()}${btn('resetCrop', 'Reset')}</header><h1>Adjust crop</h1><p>Drag the corners to include the table and headings.</p><div class="crop"><div id="box"><i data-corner="start"></i><i data-corner="end"></i></div></div><footer>${primary('retry', 'Read label')}</footer>`
