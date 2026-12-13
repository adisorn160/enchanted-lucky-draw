import assert from 'node:assert/strict';
import test from 'node:test';
import { drawSpeechCues } from '../app/lib/gifts.ts';

const spin = { giver: 'เอ', recipient: 'คุณบี', start: 10000, duration: 7000 };

test('narrates each draw phase on the shared timeline', () => {
  assert.deepEqual(drawSpeechCues(spin, 5200), [
    { at: 5200, text: 'เตรียมลุ้นกันค่ะ!' },
    { at: 7000, text: 'สาม' },
    { at: 8000, text: 'สอง' },
    { at: 9000, text: 'หนึ่ง' },
    { at: 10000, text: 'กำลังสุ่มค่ะ ใครจะได้รับของขวัญจากคุณเอ?' },
    { at: 13640, text: 'กำลังชะลอ… ใกล้รู้ผลแล้วค่ะ!' },
    { at: 17000, text: 'เปิดกล่องเจอคู่แล้ว! ขอแสดงความยินดีด้วยค่ะ คุณบีได้รับของขวัญจากคุณเอ' },
  ]);
});

test('late viewers only hear current and upcoming phases', () => {
  assert.equal(drawSpeechCues(spin, 6600)[0].text, 'เตรียมลุ้นกันค่ะ!');
  assert.deepEqual(drawSpeechCues(spin, 8300).map(cue => cue.at), [8000, 9000, 10000, 13640, 17000]);
  assert.deepEqual(drawSpeechCues(spin, 15000).map(cue => cue.at), [17000]);
  assert.deepEqual(drawSpeechCues(spin, 20000), []);
});

test('omits the result announcement if the recipient is unavailable', () => {
  assert.deepEqual(drawSpeechCues({ ...spin, recipient: undefined }, 15000), []);
});
