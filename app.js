'use strict'
const $ = id => document.getElementById(id)
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}

// ---- What is kept, on this iPhone only

const start = { settings: { key: '', model: 'gemini-3.5-flash-lite', address: 'sir', language: '', voice: '', speak: true, keep: true, name: false }, notes: [], tasks: [], chats: [] }
let saved = start
try {
  const old = JSON.parse(localStorage.getItem('jarvis') ?? 'null')
  if (old) saved = { ...start, ...old, settings: { ...start.settings, ...old.settings } }
} catch { /* unreadable: start fresh, the old text stays until the first change */ }

function save() {
  saved.chats = saved.chats.slice(0, 60)
  for (;;) {
    try { localStorage.setItem('jarvis', JSON.stringify(saved)); return } catch {
      if (saved.chats.length < 2) return fail("This iPhone has no room left for JARVIS's memory.")
      saved.chats.pop() // the oldest conversation makes room
    }
  }
}
navigator.storage?.persist?.()
const settings = saved.settings
const nextId = list => Math.max(0, ...list.map(item => item.id)) + 1
let chat = null

// ---- The core

const MOODS = { idle: ['#4fd8f5', .35], listening: ['#5cffc9', .8], thinking: ['#f2b45a', 2.2], speaking: ['#7cb8ff', 1.1] }
let mood = 'idle', excitement = 0
const ball = Array.from({ length: 130 }, (_, i) => {
  const y = 1 - 2 * (i + .5) / 130, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5))
  return [Math.cos(a) * r, y, Math.sin(a) * r]
})
let turn = 0, swell = 0, last = 0
const calm = matchMedia('(prefers-reduced-motion: reduce)')

function frame(now) {
  requestAnimationFrame(frame)
  const passed = now - last
  if (passed < (mood === 'idle' ? 32 : 15)) return
  last = now
  const step = Math.min(.1, passed / 1000), t = now / 1000
  if (!calm.matches || !turn) turn += step * MOODS[mood][1]
  excitement *= Math.pow(.05, step)
  const target = mood === 'listening' ? .12 + excitement : mood === 'speaking' ? Math.min(1, Math.max(0, .45 + .3 * Math.sin(t * 9) + .25 * Math.sin(t * 23 + 1))) : .12 + .08 * Math.sin(t * 1.1)
  swell += (target - swell) * Math.min(1, step * 14)
  for (const id of ['orb', 'orb2']) if ($(id).offsetParent) draw($(id))
}

function draw(canvas) {
  const size = canvas.clientWidth, dpr = Math.min(3, devicePixelRatio || 1)
  if (canvas.width !== size * dpr) canvas.width = canvas.height = size * dpr
  const c = canvas.getContext('2d'), R = size / 2, color = MOODS[mood][0], TAU = Math.PI * 2
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, size, size)
  c.translate(R, R)
  c.lineCap = 'round'
  const glow = (r, stops) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([at, tint]) => g.addColorStop(at, tint)); return g }
  const disc = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
  c.globalAlpha = .3 + .3 * swell; c.fillStyle = glow(R, [[0, color], [1, color + '00']]); disc(0, 0, R)
  const spoke = (a, from, to, alpha, width) => { c.globalAlpha = alpha; c.lineWidth = R * width; c.strokeStyle = color; c.beginPath(); c.moveTo(Math.cos(a) * R * from, Math.sin(a) * R * from); c.lineTo(Math.cos(a) * R * to, Math.sin(a) * R * to); c.stroke() }
  const arc = (r, a, sweep, tint, alpha, width) => { c.globalAlpha = alpha; c.lineWidth = R * width; c.strokeStyle = tint; c.beginPath(); c.arc(0, 0, R * r, a, a + sweep); c.stroke() }
  for (let i = 0; i < 72; i++) spoke(i * TAU / 72 + turn * .1, i % 6 ? .94 : .91, .97, i % 6 ? .35 : .8, .008)
  arc(.86, turn * .5, 1.05, '#f2b45a', .85, .018); arc(.86, turn * .5 + Math.PI, .42, '#f2b45a', .6, .018)
  for (let i = 0; i < 60; i++) { const w = Math.abs(Math.sin(i * .9 + turn * 5) * .6 + Math.sin(i * 2.3 - turn * 7) * .4); spoke(i * TAU / 60, .64, .655 + .16 * swell * w, .35 + .6 * swell * w, .014) }
  arc(.6, -turn, 1.75, color, .8, .02); arc(.6, Math.PI - turn, 1.75, color, .8, .02)
  const a = turn * .9, reach = R * (.47 + .07 * swell)
  c.fillStyle = color
  for (const [x0, y0, z0] of ball) {
    const x = x0 * Math.cos(a) + z0 * Math.sin(a), z = z0 * Math.cos(a) - x0 * Math.sin(a)
    const y = y0 * .913 - z * .408, depth = (z * .913 + y0 * .408 + 1) / 2
    c.globalAlpha = .2 + .8 * depth; disc(x * reach, y * reach, R * .013 * (.6 + depth))
  }
  const heart = R * (.1 + .11 * swell) * 1.5
  c.globalAlpha = 1; c.fillStyle = glow(heart, [[0, '#fff'], [.5, color], [1, color + '00']]); disc(0, 0, heart)
}

// ---- Screen

const icon = path => { const box = document.createElement('template'); box.innerHTML = `<svg viewBox="0 0 24 24">${path}</svg>`; return box.content.firstChild }
const MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.500V21"/>'
const UP = '<path d="M12 19V5M6 11l6-6 6 6"/>'
const SQUARE = '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>'

function fail(message) { $('error').textContent = message; $('error').hidden = !message }

function tick() {
  const now = new Date()
  $('clock').textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  $('date').textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })
}
setInterval(tick, 5000)

function paint() {
  const lines = chat?.lines ?? []
  $('home').hidden = lines.length > 0 || busy || talking
  $('chat').hidden = !$('home').hidden ? true : false
  $('hello').textContent = `At your service, ${settings.address}.`
  $('hint').textContent = settings.key ? 'Tap the core and talk to me.' : 'Open Settings at the top right and add your free Gemini key.'
  $('talk').hidden = !talking
  const typed = $('input').value.trim() || attached
  $('go').replaceChildren(icon(busy ? SQUARE : typed ? UP : MIC))
  $('go').setAttribute('aria-label', busy ? 'Stop' : typed ? 'Send' : 'Talk to JARVIS')
}

function show(line) {
  const box = $('chat')
  if (line.picture) box.append(el('img', { src: line.picture, alt: 'Your picture' }))
  for (const did of line.did ?? []) box.append(el('p', { className: 'did', textContent: did }))
  const node = el('p', { className: line.me ? 'me' : 'it', textContent: line.text })
  box.append(node)
  for (const button of line.buttons ?? []) box.append(link(button))
  $('main').scrollTop = 1e9
  return node
}

function link(button) { return el('a', { className: 'act', href: button.href, textContent: button.label, rel: 'noreferrer', target: button.href.startsWith('https:') ? '_blank' : '' }) }

function openChat(which) {
  stop()
  chat = which
  $('chat').replaceChildren()
  chat?.lines.forEach(show)
  fail('')
  paint()
}

// ---- Tools

const field = (description, options) => ({ type: 'string', description, ...(options && { enum: options }) })
const tool = (name, description, fields, optional, run) => ({ spec: { name, description, parameters: { type: 'object', properties: fields, required: Object.keys(fields).filter(key => !optional.includes(key)) } }, run })
let buttons = []
const LABELS = { call: v => 'Call ' + v, sms: v => 'Open SMS to ' + v, whatsapp: v => v ? 'Open WhatsApp to ' + v : 'Open WhatsApp', email: v => 'Open email to ' + v, web: v => 'Search: ' + v, youtube: v => 'YouTube: ' + v, maps: v => 'Maps: ' + v, shortcut: v => 'Run shortcut ' + v, app: v => 'Open ' + v }

const tools = [
  tool('make_button', "Puts a button in the chat that does one thing on the user's iPhone when they tap it.", {
    kind: field('call: phone someone. sms, whatsapp, email: a message ready to send. web, youtube, maps: a search. app: open an app. shortcut: run one of the user\'s own Apple shortcuts by its exact name.', Object.keys(LABELS)),
    value: field('The phone number with country code, email address, search words, app name or shortcut name.'),
    name: field("The person's name, for the button.") , text: field("The exact message in the user's name, or text for the shortcut."),
  }, ['name', 'text'], ({ kind, value = '', name, text }) => {
    const href = safeLink(kind, String(value), text)
    buttons.push({ href, label: LABELS[kind](String(name || value).slice(0, 40)) })
    return 'The button is ready to tap.'
  }),
  tool('set_timer', 'Rings after some time, but only while JARVIS stays open on the screen. Tell the user that.', { seconds: { type: 'integer', description: '1 to 7200' }, label: field('A short name.') }, ['label'], ({ seconds, label }) => {
    if (!(seconds >= 1 && seconds <= 7200)) throw new Error('A timer must last between one second and two hours.')
    navigator.wakeLock?.request('screen').catch(() => {})
    setTimeout(() => { fail(`Time's up${label ? ': ' + label : ''}.`); say([`Time's up${label ? ', ' + label : ''}.`], {}) }, seconds * 1000)
    return `The timer runs for ${seconds} seconds while JARVIS stays open.`
  }),
  tool('remember', 'Saves one lasting fact about the user, when they ask for it or state a lasting preference. Never save passwords, card numbers or codes.', { fact: field('One short sentence.') }, [], ({ fact }) => {
    if (!fact || fact.length > 300) throw new Error('The fact is missing or too long.')
    if (!saved.notes.some(note => note.text.toLowerCase() === fact.toLowerCase())) saved.notes.unshift({ id: nextId(saved.notes), text: fact })
    save()
    return 'Remembered: ' + fact
  }),
  tool('forget', 'Deletes one of your notes. Only when the user asks.', { id: { type: 'integer', description: 'Its number.' } }, [], ({ id }) => {
    const note = saved.notes.find(each => each.id === id)
    if (!note) throw new Error('There is no note with that number.')
    saved.notes = saved.notes.filter(each => each !== note); save()
    return 'Forgotten: ' + note.text
  }),
  tool('learn_task', 'Keeps the way to do a task. Only when the user asks you to remember or learn how to do something. Never include passwords or codes.', { name: field('A short name.'), steps: field('Numbered short steps.') }, [], ({ name, steps }) => {
    if (!name || !steps || steps.length > 1500) throw new Error('The name or the steps are missing or too long.')
    const old = saved.tasks.find(task => task.name.toLowerCase() === name.toLowerCase())
    if (old) old.steps = steps; else saved.tasks.push({ id: nextId(saved.tasks), name: name.slice(0, 60), steps })
    save()
    return 'Learned: ' + name
  }),
  tool('close_camera', 'Closes the camera when the user asks you to stop looking.', {}, [], () => { closeCamera(); return 'The camera is closed.' }),
]

// ---- Conversation

let busy = false, talking = false, control = null, attached = null

async function send(text, picture = attached) {
  if (busy) return null
  attach(null)
  fail('')
  if (!settings.key) { fail('I need a Gemini key first. Open Settings at the top right.'); return null }
  if (!chat) { chat = { id: Date.now(), title: text.slice(0, 48), lines: [] }; saved.chats.unshift(chat) }
  const history = [...chat.lines], shown = { me: true, text }
  busy = true
  buttons = []
  control = new AbortController()
  mood = 'thinking'
  if (picture) $('chat').append(el('img', { src: picture, alt: 'Your picture' }))
  chat.lines.push(shown); show(shown); paint()
  const node = show({ text: 'Thinking…' }), did = [], sentences = new Sentences()
  let written = ''
  const mouth = talking && settings.speak ? new Mouth() : null
  try {
    const pictures = []
    if (picture) pictures.push({ url: picture, note: 'A picture that the user attached:' })
    const seen = look()
    if (seen) pictures.push({ url: seen, note: facing === 'user' ? 'The user, seen by the camera right now:' : 'What the camera sees right now:' })
    const reply = await think({
      text, pictures, history, settings, notes: saved.notes, tasks: saved.tasks, tools, signal: control.signal,
      onText(piece) { written += piece; if (written.trim()) node.textContent = written.trim(); $('main').scrollTop = 1e9; sentences.feed(piece).forEach(s => mouth?.add(s)) },
      onAction(result) { did.push((result.ok ? '✓ ' : '✕ ') + result.text); node.before(el('p', { className: 'did', textContent: did.at(-1) })) },
    })
    if (!written.trim()) sentences.feed(reply).forEach(s => mouth?.add(s))
    sentences.rest().forEach(s => mouth?.add(s))
    node.textContent = reply
    const line = { text: reply, did, buttons }
    chat.lines.push(line)
    buttons.forEach(button => $('chat').append(link(button)))
    $('main').scrollTop = 1e9
    save()
    busy = false; paint()
    await mouth?.finish()
    return reply
  } catch (error) {
    node.remove()
    mouth?.stop()
    save()
    if (error.name !== 'AbortError') fail(error instanceof AiError ? error.message : 'Something went wrong: ' + error.message)
    return null
  } finally {
    busy = false
    if (!talking) mood = 'idle'
    paint()
  }
}

function stop() {
  control?.abort()
  talking = false
  waiting = false
  hearing?.abort()
  speechSynthesis?.cancel()
  mood = 'idle'
  paint()
}

// ---- Speaking

const language = () => settings.language || navigator.language || 'en-GB'

function pickVoice() {
  const all = speechSynthesis.getVoices(), tag = language().replace('_', '-').toLowerCase(), base = tag.slice(0, 2)
  const same = all.filter(voice => voice.lang.toLowerCase().startsWith(base))
  return same.find(voice => voice.voiceURI === settings.voice)
    ?? (base === 'en' ? same.find(voice => /en[-_]gb/i.test(voice.lang) && /daniel|arthur|oliver/i.test(voice.name)) : null)
    ?? same.find(voice => voice.lang.replace('_', '-').toLowerCase() === tag) ?? same[0] ?? null
}

class Mouth {
  queue = []; working = null; stopped = false
  add(sentence) { this.queue.push(sentence); this.working ??= this.run() }
  async run() {
    while (this.queue.length && !this.stopped) {
      mood = 'speaking'; $('status').textContent = 'Speaking. Tap the core to interrupt.'
      await utter(this.queue.shift())
    }
    this.working = null
  }
  async finish() { while (this.working) await this.working }
  stop() { this.stopped = true; speechSynthesis?.cancel() }
}

function utter(text) {
  return new Promise(done => {
    if (!window.speechSynthesis) return done()
    const speech = new SpeechSynthesisUtterance(text), voice = pickVoice()
    if (voice) speech.voice = voice
    speech.lang = voice?.lang ?? language()
    speech.pitch = .92
    // Safari sometimes forgets to say that it has finished.
    const limit = setTimeout(done, 4000 + text.length * 130)
    speech.onend = speech.onerror = () => { clearTimeout(limit); done() }
    window.lastSpeech = speech // keeps it alive until it has been said
    speechSynthesis.speak(speech)
  })
}

async function say(sentences) { const mouth = new Mouth(); sentences.forEach(s => mouth.add(s)); await mouth.finish(); if (!talking) mood = 'idle' }

// ---- Hearing

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
let hearing = null, waiting = false

/** Listens for one sentence. Returns null when nobody speaks. */
function listen(onPartial, long = false) {
  return new Promise((done, broken) => {
    if (!Recognition) return broken(new Error('none'))
    const ear = hearing = new Recognition()
    ear.lang = language()
    ear.interimResults = true
    ear.continuous = long
    let text = '', quiet = 0, problem = null
    const settle = () => { clearTimeout(quiet); if (hearing === ear) hearing = null; problem ? broken(problem) : done(text.trim() || null) }
    ear.onresult = event => {
      text = Array.from(event.results, result => result[0].transcript).join(' ')
      excitement = Math.min(1, excitement + .5)
      if (onPartial(text) === true) { ear.stop(); return }
      clearTimeout(quiet)
      quiet = setTimeout(() => ear.stop(), long ? 4000 : 1300)
    }
    ear.onerror = event => { if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported', 'network'].includes(event.error)) problem = new Error(event.error) }
    ear.onend = settle
    try { ear.start() } catch (error) { problem = error; settle() }
  })
}

function explainHearing(error) {
  if (error.message === 'not-allowed') return 'I need the microphone and speech recognition. Tap the microphone again and choose Allow. You can also use the microphone on the keyboard.'
  if (error.message === 'network') return 'Speech recognition needs an internet connection.'
  return "Safari doesn't let me listen here. Tap the text box and use the microphone on the iPhone's keyboard, or open JARVIS in Safari instead of from the Home Screen."
}

const unlock = () => { if (window.speechSynthesis && !speechSynthesis.speaking) speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(' '), { volume: 0 })) }

/** A spoken conversation. It ends after a silence. */
async function talk(first = null) {
  if (talking) {
    if (mood === 'speaking') { speechSynthesis.cancel(); return } // the next round listens
    return stop()
  }
  waiting = false
  hearing?.abort()
  unlock()
  talking = true
  mood = 'listening'
  fail('')
  $('status').textContent = 'Listening…'
  paint()
  const mine = talking
  try {
    let heard = first
    while (talking && mine) {
      if (!heard) {
        mood = 'listening'; $('status').textContent = 'Listening…'
        heard = await listen(text => { $('status').textContent = text })
      }
      if (!heard || !talking) break
      $('status').textContent = 'Thinking…'
      const reply = await send(heard)
      heard = null
      if (reply == null || !settings.keep) break
      await new Promise(next => setTimeout(next, 250))
    }
  } catch (error) {
    fail(explainHearing(error))
    if (!['not-allowed', 'network'].includes(error.message)) $('input').focus()
  } finally {
    talking = false
    mood = 'idle'
    paint()
    waitForName()
  }
}

/** While JARVIS is open, its name starts a conversation. */
async function waitForName() {
  if (!settings.name || waiting || talking || busy || document.hidden || !Recognition) return
  waiting = true
  let failures = 0
  while (waiting && settings.name && !talking && !document.hidden) {
    let rest = null
    const began = Date.now()
    try { await listen(text => { rest = afterName(text); return rest === '' }, true) } catch (error) {
      if (error.message !== 'network' || ++failures > 3) { waiting = false; fail(explainHearing(error)); return }
    }
    if (!waiting) return
    if (rest !== null) { waiting = false; if (!rest) unlock(); return talk(rest || null) }
    if (Date.now() - began < 1000) await new Promise(next => setTimeout(next, 1500))
  }
  waiting = false
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stop(); closeCamera() } else waitForName()
})

// ---- Pictures

let stream = null, facing = 'environment'

function shrink(source, width, height) {
  const scale = Math.min(1, 1280 / Math.max(width, height)), canvas = el('canvas', { width: Math.round(width * scale), height: Math.round(height * scale) })
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', .75)
}
function look() { const video = $('video'); return stream && video.videoWidth ? shrink(video, video.videoWidth, video.videoHeight) : null }

async function openCamera(which = facing) {
  closeCamera()
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: which, width: { ideal: 1280 } } })
    facing = which
    $('video').srcObject = stream
    $('live').hidden = false
  } catch { fail("I can't use the camera. Allow it for this page in the iPhone's Safari settings.") }
}
function closeCamera() { stream?.getTracks().forEach(track => track.stop()); stream = null; $('video').srcObject = null; $('live').hidden = true }

function attach(url) { attached = url; $('attached').hidden = !url; $('attached').querySelector('img').src = url ?? 'data:,'; paint() }
$('file').onchange = async () => {
  const file = $('file').files[0]
  $('file').value = ''
  if (!file) return
  const address = URL.createObjectURL(file), image = new Image()
  image.src = address
  try { await image.decode(); attach(shrink(image, image.naturalWidth, image.naturalHeight)) } catch { fail("That picture can't be opened.") }
  URL.revokeObjectURL(address)
}

// ---- Sheets

function sheet(title, ...content) { $('sheet').querySelector('h2').textContent = title; $('sheet-body').replaceChildren(...content); if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0 }
const close = () => $('sheet').close()
const heading = text => el('h3', { textContent: text })
const note = text => el('p', { textContent: text })
const press = (text, action, className = '') => el('button', { textContent: text, onclick: action, className, type: 'button' })
const row = (text, action, name = 'Delete') => el('div', { className: 'row' }, el('span', { textContent: text }), press(name, action, 'bad'))

function cameraSheet() {
  sheet('Show me something',
    press('Open the camera', () => { close(); openCamera('environment') }, 'main'),
    press('Show me with the front camera', () => { close(); openCamera('user') }),
    press('Choose a photo or screenshot', () => { close(); $('file').click() }),
    note('While the camera is open, one picture goes to Gemini with each question. On the free plan Google may use it to improve its products.'))
}

function historySheet() {
  sheet('Conversations', ...(saved.chats.length ? saved.chats.map(each => el('div', { className: 'row' },
    press(each.title || 'Conversation', () => { close(); openChat(each) }),
    press('Delete', () => { saved.chats = saved.chats.filter(other => other !== each); save(); if (chat === each) openChat(null); historySheet() }, 'bad'))) : [note('No conversations yet.')]))
}

function notesSheet() {
  const input = el('input', { placeholder: 'Something to remember', maxLength: 300, ariaLabel: 'Something to remember' })
  sheet('What I remember', input, press('Add', () => { const text = input.value.trim(); if (text) { saved.notes.unshift({ id: nextId(saved.notes), text }); save(); notesSheet() } }, 'main'),
    note('Kept on this iPhone. JARVIS sends these notes to Gemini with each question so that it can use them.'),
    ...saved.notes.map(each => row(each.text, () => { saved.notes = saved.notes.filter(other => other !== each); save(); notesSheet() })),
    heading('Learned tasks'),
    ...(saved.tasks.length ? saved.tasks.map(each => row(each.name + '\n' + each.steps, () => { saved.tasks = saved.tasks.filter(other => other !== each); save(); notesSheet() })) : [note('None yet. After a task, say "Remember how to do this".')]))
}

function settingsSheet() {
  const key = el('input', { type: 'password', placeholder: settings.key ? 'A key is saved. Paste a new one to replace it' : 'Paste your Gemini key', autocomplete: 'off', ariaLabel: 'Gemini key' })
  const result = note('')
  const test = async () => {
    if (key.value.trim()) { settings.key = key.value.trim(); key.value = ''; save(); paint() }
    result.textContent = 'Testing…'
    try {
      await complete({ key: settings.key || 'none', model: settings.model, messages: [{ role: 'user', content: 'Reply with the single word: ready' }], tools: [], onText() {} })
      result.textContent = 'Connected. JARVIS is ready.'
    } catch (error) { result.textContent = !settings.key && error.kind === 'key' ? 'I can reach Google. Now paste your key above and test again.' : error.message }
  }
  const text = (name, label) => el('input', { value: settings[name], ariaLabel: label, autocapitalize: 'none', autocomplete: 'off', onchange() { settings[name] = this.value.trim() || start.settings[name]; save(); paint() } })
  const choice = (name, options, label) => {
    const list = el('select', { ariaLabel: label, onchange() { settings[name] = this.value; save(); if (name === 'language') settingsSheet() } }, ...options.map(([value, title]) => el('option', { value, textContent: title })))
    list.value = settings[name]
    return list
  }
  const toggle = (name, label) => el('label', { className: 'row' }, el('span', { textContent: label }), el('input', { type: 'checkbox', checked: settings[name], onchange() { settings[name] = this.checked; save(); if (name === 'name') this.checked ? waitForName() : (waiting = false, hearing?.abort()) } }))
  const voices = window.speechSynthesis ? speechSynthesis.getVoices().filter(voice => voice.lang.slice(0, 2).toLowerCase() === language().slice(0, 2).toLowerCase()) : []
  sheet('Settings',
    heading('Gemini key'), key, press('Save and test', test, 'main'), result,
    note('Free keys come from aistudio.google.com. The key stays on this iPhone and goes only to Google. Never share it.'),
    ...(settings.key ? [press('Delete the key', () => { settings.key = ''; save(); paint(); settingsSheet() }, 'bad')] : []),
    heading('Model'), text('model', 'Model'),
    heading('Talking'), toggle('speak', 'Say answers out loud'), toggle('keep', 'Keep listening after each answer'), toggle('name', 'Answer to "Jarvis" while JARVIS is open'),
    heading('Language'), choice('language', [['', 'Same as the iPhone'], ['en-GB', 'English'], ['fr-FR', 'Français'], ['es-ES', 'Español'], ['ar-SA', 'العربية']], 'Language'),
    heading('Voice'), choice('voice', [['', 'JARVIS chooses'], ...voices.map(voice => [voice.voiceURI, `${voice.name} (${voice.lang})`])], 'Voice'),
    press('Hear it', () => { speechSynthesis?.cancel(); say([`At your service, ${settings.address}.`]) }),
    heading('How I address you'), text('address', 'How I address you'),
    heading('Everything'), press('Delete all data on this iPhone', () => { if (confirm('Delete the key, notes, tasks and conversations?')) { localStorage.removeItem('jarvis'); location.reload() } }, 'bad'))
}

// ---- Buttons

const TILES = [
  ['Look', '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="3.5"/>', cameraSheet],
  ['WhatsApp', '<path d="M4 20l1.3-4A8 8 0 1 1 8.3 18.800z"/>', () => begin('Write a WhatsApp message to ')],
  ['YouTube', '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M10 9.500v5l4.5-2.500z" fill="currentColor"/>', () => begin('Find on YouTube: ')],
  ['Maps', '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', () => begin('Show me on the map: ')],
  ['Timer', '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>', () => begin('Set a timer for 5 minutes')],
  ['My notes', '<path d="M6 3h9l4 4v14H6zM9 11h7M9 15h7"/>', notesSheet],
]
function begin(text) { $('input').value = text; $('input').focus(); paint() }
$('tiles').append(...TILES.map(([name, path, action]) => { const button = el('button', { onclick: action }, icon(path), name); return button }))

$('orb-button').onclick = $('orb2').onclick = () => talk()
$('stop').onclick = stop
$('new').onclick = () => openChat(null)
$('history').onclick = historySheet
$('notes').onclick = notesSheet
$('settings').onclick = settingsSheet
$('close').onclick = close
$('camera').onclick = cameraSheet
$('flip').onclick = () => openCamera(facing === 'user' ? 'environment' : 'user')
$('live-off').onclick = closeCamera
$('detach').onclick = () => attach(null)
$('sheet').onclick = event => { if (event.target === $('sheet')) close() }
$('input').oninput = () => { $('input').style.height = 'auto'; $('input').style.height = $('input').scrollHeight + 2 + 'px'; paint() }
$('input').onkeydown = event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); $('form').requestSubmit() } }
$('form').onsubmit = event => {
  event.preventDefault()
  if (busy) return stop()
  const text = $('input').value.trim() || (attached ? 'What is this?' : '')
  if (!text) return talk()
  if (talking) stop()
  $('input').value = ''
  $('input').style.height = 'auto'
  send(text)
}
window.speechSynthesis?.getVoices()
tick()
paint()
requestAnimationFrame(frame)
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js')
