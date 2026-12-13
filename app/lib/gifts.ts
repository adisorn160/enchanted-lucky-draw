export type GiftPair = { giver: string; recipient: string; at: number };
export type GiftSpin = { id: string; giver: string; names: string[]; winner: number; start: number; duration: number };
export type GiftRoom = {
  kind: 'gift';
  title: string;
  host: boolean;
  participants: string[];
  drawMode: 'wheel' | 'scroll';
  nextGiver: string | null;
  spin: GiftSpin | null;
  pairs: GiftPair[];
  now: number;
};

// Hold a steady initial speed, then ease to zero without jumping at the transition.
export const GIFT_SLOWDOWN_START = .52;

export function giftSpinProgress(progress: number) {
  const time = Math.max(0,Math.min(1,progress));
  if (time === 1) return 1;
  const finalSpan = 1-GIFT_SLOWDOWN_START;
  const distance = GIFT_SLOWDOWN_START+finalSpan/3;
  if (time <= GIFT_SLOWDOWN_START) return time/distance;
  const tail = (time-GIFT_SLOWDOWN_START)/finalSpan;
  return (GIFT_SLOWDOWN_START+finalSpan*(tail-tail*tail+tail*tail*tail/3))/distance;
}

export function recipientStatus(participants: string[], pairs: GiftPair[]) {
  const picked = new Set(pairs.map(pair=>pair.recipient));
  return {
    received:participants.filter(name=>picked.has(name)),
    waiting:participants.filter(name=>!picked.has(name)),
  };
}

export const GIFT_COUNTDOWN_SECONDS = 3;
export const GIFT_START_LEAD_MS = GIFT_COUNTDOWN_SECONDS*1000+1800;

export function giftCountdown(start: number, now: number) {
  const remaining=start-now;
  if (remaining<=0 || remaining>GIFT_COUNTDOWN_SECONDS*1000) return null;
  return Math.ceil(remaining/1000);
}

type SpeechRound = Pick<GiftSpin, 'giver' | 'start' | 'duration'> & { recipient?: string };

function spokenName(name: string) {
  const trimmed = name.trim();
  return trimmed.startsWith('คุณ') ? trimmed : `คุณ${trimmed}`;
}

export function drawSpeechCues(spin: SpeechRound, now: number) {
  const { start, duration, recipient } = spin;
  const giver = spokenName(spin.giver);
  const finish = start + duration;
  const countdownStart = start - GIFT_COUNTDOWN_SECONDS * 1000;
  const cues: { at: number; text: string }[] = [];
  if (now < countdownStart) {
    cues.push({ at: Math.max(now, start - GIFT_START_LEAD_MS), text: 'เตรียมลุ้นกันค่ะ!' });
  }

  ['สาม', 'สอง', 'หนึ่ง'].forEach((text, index)=>{
    cues.push({ at: countdownStart + index * 1000, text });
  });
  cues.push(
    { at: start, text: `กำลังสุ่มค่ะ ใครจะได้รับของขวัญจาก${giver}?` },
    { at: start + duration * GIFT_SLOWDOWN_START, text: 'กำลังชะลอ… ใกล้รู้ผลแล้วค่ะ!' },
  );
  if (recipient?.trim() && spin.giver.trim()) {
    cues.push({
      at: finish,
      text: `เปิดกล่องเจอคู่แล้ว! ขอแสดงความยินดีด้วยค่ะ ${spokenName(recipient)}ได้รับของขวัญจาก${giver}`,
    });
  }
  return cues.filter(({ at })=>now < at + 1000);
}
