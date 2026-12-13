import type { GiftSpin } from './gifts';

type SpeechRound = Pick<GiftSpin, 'giver' | 'start' | 'duration'> & { recipient?: string };

function spokenName(name: string) {
  const trimmed = name.trim();
  return trimmed.startsWith('คุณ') ? trimmed : `คุณ${trimmed}`;
}

export function drawSpeechCues(spin: SpeechRound, now: number) {
  const cues: { at: number; text: string }[] = [];
  const finish = spin.start + spin.duration;
  const { recipient } = spin;
  if (now < Math.min(spin.start + 1000, finish)) {
    cues.push({ at: spin.start, text: 'กำลังสุ่มผู้รับของขวัญ…' });
  }
  if (now < finish + 1000 && recipient?.trim() && spin.giver.trim()) {
    cues.push({
      at: finish,
      text: `ขอแสดงความยินดีด้วยค่ะ! ${spokenName(recipient)}ได้รับของขวัญจาก${spokenName(spin.giver)}`,
    });
  }
  return cues;
}
