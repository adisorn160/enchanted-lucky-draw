import assert from 'node:assert/strict';
import test from 'node:test';
import { drawSpeechCues } from '../app/lib/draw-speech.ts';

const spin = { giver: 'เอ', recipient: 'คุณบี', start: 10000, duration: 6000 };

test('announces the actual recipient and giver at the reveal', () => {
  assert.deepEqual(drawSpeechCues(spin, 9000), [
    { at: 10000, text: 'กำลังสุ่มผู้รับของขวัญ…' },
    { at: 16000, text: 'ขอแสดงความยินดีด้วยค่ะ! คุณบีได้รับของขวัญจากคุณเอ' },
  ]);
});

test('joining mid-spin or arriving late does not replay old speech', () => {
  assert.deepEqual(drawSpeechCues(spin, 14000).map(cue => cue.at), [16000]);
  assert.deepEqual(drawSpeechCues(spin, 16500).map(cue => cue.at), [16000]);
  assert.deepEqual(drawSpeechCues(spin, 20000), []);
});

test('omits the result announcement if the recipient is unavailable', () => {
  assert.deepEqual(drawSpeechCues({ ...spin, recipient: undefined }, 9000).map(cue => cue.at), [10000]);
});
