// Player-side deduction for the tests. No access to landing data or game state.
import assert from 'node:assert/strict'
export function solve(texts) {
  const numbers = [Array(4).fill(null), Array(3).fill(null), Array(4).fill(null)]
  for (const text of texts) {
    const m = text.match(/COORDINATE (\d), DIGIT (\d): (\d)/)
    if (m) numbers[+m[1] - 1][+m[2] - 1] = m[3]
  }
  assert.equal(numbers.flat().filter((v) => v === null).length, 3)
  assert.ok(texts.some((t) => t.includes('Statues come and statues go')))
  for (const fragment of [
    'Both they are the same',
    'Differenced, they are one',
    'Added, they are three',
    'Lower one is one',
  ])
    assert.ok(
      texts.some((t) => t.includes(fragment)),
      fragment,
    )
  const possible = []
  for (let a = 0; a <= 9; a++)
    for (let b = 0; b <= 9; b++)
      for (let c = 0; c <= 9; c++) {
        if (a === c && Math.abs(c - b) === 1 && a + b === 3 && Math.min(a, b, c) === 1 && b < a)
          possible.push([a, b, c])
      }
  assert.equal(possible.length, 1)
  const missing = possible[0]
  return numbers.map((row) => row.map((d) => d ?? missing.shift()).join('')).join(' ')
}
