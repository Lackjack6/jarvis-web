const { test } = require('node:test'), assert = require('node:assert')
const { Answer, Sentences, afterName, safeLink, think } = require('../brain.js')

test('name and sentences', () => {
  assert.equal(afterName('Hey Jarvis, turn it on'), 'turn it on')
  assert.equal(afterName('jarvis'), '')
  assert.equal(afterName('hey travis'), null)
  const s = new Sentences()
  assert.deepEqual(['Good eve', 'ning. It is 3', '.5 degrees. ', 'Shall I'].flatMap(p => s.feed(p)).concat(s.rest()), ['Good evening.', 'It is 3.5 degrees.', 'Shall I'])
})
test('calls keep their signatures', () => {
  const a = new Answer()
  for (const id of ['a', 'b']) a.accept({ choices: [{ delta: { tool_calls: [{ index: 0, id, extra_content: { s: id }, function: { name: 'x', arguments: '{}' } }] } }] })
  assert.throws(() => a.message())
  a.accept({ choices: [{ delta: {}, finish_reason: 'tool_calls' }] })
  assert.deepEqual(a.message().tool_calls.map(c => c.extra_content.s), ['a', 'b'])
})
test('buttons are only safe addresses', () => {
  assert.equal(safeLink('call', '+34 600 11'), 'tel:+3460011')
  assert.equal(safeLink('whatsapp', '+34600111222', 'hi & bye'), 'https://wa.me/34600111222?text=hi%20%26%20bye')
  assert.throws(() => safeLink('whatsapp', '600111222', 'x'))
  assert.throws(() => safeLink('app', 'javascript:alert(1)'))
  assert.throws(() => safeLink('javascript', 'x'))
  assert.equal(safeLink('shortcut', 'Wifi off'), 'shortcuts://run-shortcut?name=Wifi%20off')
})
test('tools run and errors reach the AI', async () => {
  const seen = [], turns = [
    { role: 'assistant', tool_calls: [{ id: '1', function: { name: 'x', arguments: '{"a":1}' } }, { id: '2', function: { name: 'nope', arguments: '' } }] },
    { role: 'assistant', content: 'Done, sir.' }]
  const reply = await think({
    text: 'go', pictures: [{ url: 'data:', note: 'n' }], history: [], settings: { address: 'sir' }, notes: [{ id: 1, text: 'likes tea' }], tasks: [], signal: new AbortController().signal,
    tools: [{ spec: { name: 'x' }, run: ({ a }) => 'got ' + a }], onText() {}, onAction() {}, ask: async ({ messages }) => { seen.push(structuredClone(messages)); return turns.shift() },
  })
  assert.equal(reply, 'Done, sir.')
  assert.match(seen[0][0].content, /likes tea/)
  assert.deepEqual(seen[1].slice(-2).map(m => m.content), ['got 1', 'ERROR: There is no such tool.'])
})
