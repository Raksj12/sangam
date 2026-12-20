import assert from 'node:assert/strict'
import { test } from 'node:test'
import { estimatePasswordStrength } from '../src/utils/passwordStrength.ts'

test('password strength estimate improves for longer varied passphrases', () => {
  const short = estimatePasswordStrength('short')
  const long = estimatePasswordStrength('a-long-unique-passphrase')

  assert.ok(short.score <= 1)
  assert.ok(long.score > short.score)
})

test('repeated characters do not receive a strong score based on length alone', () => {
  const repeated = estimatePasswordStrength('aaaaaaaaaaaaaaaaaaaa')

  assert.ok(repeated.score <= 2)
})

test('empty password has no strength score', () => {
  assert.deepEqual(estimatePasswordStrength(''), { score: 0, label: 'Not entered' })
})
