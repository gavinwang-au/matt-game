let ctx = null;
let currentMusicNodes = [];

function getCtx() {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

// Resume AudioContext on first user interaction (browser autoplay policy)
export function initAudio() {
  const resume = () => { if (ctx) ctx.resume(); };
  window.addEventListener('click', resume, { once: true });
  window.addEventListener('keydown', resume, { once: true });
}

function stopMusic() {
  for (const node of currentMusicNodes) {
    try { node.stop(); } catch {}
  }
  currentMusicNodes = [];
}

// Play world music — procedural, unique per world
export function playWorldMusic(worldNum) {
  const ac = getCtx();
  stopMusic();

  const masterGain = ac.createGain();
  masterGain.gain.value = 0.15;
  masterGain.connect(ac.destination);

  switch (worldNum) {
    case 1: playMajorArp(ac, masterGain); break;
    case 2: playOminousMinor(ac, masterGain); break;
    case 3: playFluteLike(ac, masterGain); break;
    case 4: playSlowPulse(ac, masterGain); break;
    case 5: playSynthwave(ac, masterGain); break;
    case 6: playEerie(ac, masterGain); break;
    case 7: playAmbientPads(ac, masterGain); break;
    case 8: playVoidAtmosphere(ac, masterGain); break;
  }
}

export function stopWorldMusic() { stopMusic(); }

function playMajorArp(ac, dest) {
  // World 1: bright major arpeggio
  const notes = [261.6, 329.6, 392.0, 523.3]; // C4 E4 G4 C5
  let i = 0;
  const interval = setInterval(() => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.value = notes[i % notes.length];
    g.gain.setValueAtTime(0.3, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.4);
    osc.connect(g); g.connect(dest);
    osc.start(); osc.stop(ac.currentTime + 0.4);
    currentMusicNodes.push(osc);
    i++;
  }, 300);
  currentMusicNodes.push({ stop: () => clearInterval(interval) });
}

function playOminousMinor(ac, dest) {
  // World 2: distorted minor, ominous
  const osc = ac.createOscillator();
  const distortion = ac.createWaveShaper();
  const g = ac.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 55; // A1
  const curve = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const x = (i * 2) / 256 - 1;
    curve[i] = (Math.PI + 400) * x / (Math.PI + 400 * Math.abs(x));
  }
  distortion.curve = curve;
  g.gain.value = 0.5;
  osc.connect(distortion); distortion.connect(g); g.connect(dest);
  osc.start();
  currentMusicNodes.push(osc);
}

function playFluteLike(ac, dest) {
  // World 3: high-freq flute-like, airy
  const notes = [523.3, 659.3, 783.9, 1046.5]; // C5 E5 G5 C6
  let i = 0;
  const interval = setInterval(() => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = notes[i % notes.length];
    g.gain.setValueAtTime(0.2, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.6);
    osc.connect(g); g.connect(dest);
    osc.start(); osc.stop(ac.currentTime + 0.6);
    currentMusicNodes.push(osc);
    i++;
  }, 400);
  currentMusicNodes.push({ stop: () => clearInterval(interval) });
}

function playSlowPulse(ac, dest) {
  // World 4: slow pulse, cold
  const osc = ac.createOscillator();
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = 110;
  lfo.type = 'sine';
  lfo.frequency.value = 0.5;
  lfoGain.gain.value = 0.15;
  g.gain.value = 0.3;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  osc.connect(g); g.connect(dest);
  osc.start(); lfo.start();
  currentMusicNodes.push(osc, lfo);
}

function playSynthwave(ac, dest) {
  // World 5: sawtooth, fast BPM, energetic
  const notes = [220, 261.6, 329.6, 220, 293.7, 261.6];
  let i = 0;
  const interval = setInterval(() => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = notes[i % notes.length];
    g.gain.setValueAtTime(0.2, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.15);
    osc.connect(g); g.connect(dest);
    osc.start(); osc.stop(ac.currentTime + 0.15);
    currentMusicNodes.push(osc);
    i++;
  }, 150);
  currentMusicNodes.push({ stop: () => clearInterval(interval) });
}

function playEerie(ac, dest) {
  // World 6: detuned sine, slow, eerie
  const osc1 = ac.createOscillator();
  const osc2 = ac.createOscillator();
  const g = ac.createGain();
  osc1.type = 'sine'; osc1.frequency.value = 220;
  osc2.type = 'sine'; osc2.frequency.value = 221.5; // slight detune
  g.gain.value = 0.2;
  osc1.connect(g); osc2.connect(g); g.connect(dest);
  osc1.start(); osc2.start();
  currentMusicNodes.push(osc1, osc2);
}

function playAmbientPads(ac, dest) {
  // World 7: sparse pads, spacious
  const freqs = [130.8, 196, 261.6]; // C3 G3 C4
  for (const freq of freqs) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.value = 0.08;
    osc.connect(g); g.connect(dest);
    osc.start();
    currentMusicNodes.push(osc);
  }
}

function playVoidAtmosphere(ac, dest) {
  // World 8: silence with rare low pulses
  const interval = setInterval(() => {
    if (Math.random() > 0.3) return; // sparse
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.value = 40 + Math.random() * 20;
    g.gain.setValueAtTime(0.3, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 2);
    osc.connect(g); g.connect(dest);
    osc.start(); osc.stop(ac.currentTime + 2);
    currentMusicNodes.push(osc);
  }, 3000);
  currentMusicNodes.push({ stop: () => clearInterval(interval) });
}

// Sound effects
export function sfx(type) {
  const ac = getCtx();
  if (ac.state === 'suspended') return;
  const now = ac.currentTime;

  switch (type) {
    case 'checkpoint': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = 523.3; // C5
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.4);
      break;
    }
    case 'coin': {
      // Quick ascending arp
      [523.3, 659.3, 783.9].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0.2, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.1);
        osc.connect(g); g.connect(ac.destination);
        osc.start(now + i * 0.05); osc.stop(now + i * 0.05 + 0.1);
      });
      break;
    }
    case 'death': {
      const bufSize = ac.sampleRate * 0.3;
      const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const src = ac.createBufferSource();
      const g = ac.createGain();
      src.buffer = buf;
      g.gain.value = 0.3;
      src.connect(g); g.connect(ac.destination);
      src.start(now);
      break;
    }
    case 'stageComplete': {
      [261.6, 329.6, 392, 523.3].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle'; osc.frequency.value = freq;
        g.gain.setValueAtTime(0.25, now + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.3);
        osc.connect(g); g.connect(ac.destination);
        osc.start(now + i * 0.1); osc.stop(now + i * 0.1 + 0.3);
      });
      break;
    }
    case 'weaponHit': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'square'; osc.frequency.value = 200;
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.1);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.1);
      break;
    }
    case 'enemyDeath': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = 440;
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.3);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.3);
      break;
    }
    case 'portal': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = 800;
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.4);
      g.gain.setValueAtTime(0.3, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.4);
      break;
    }
    case 'wallJump': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle'; osc.frequency.value = 330;
      osc.frequency.linearRampToValueAtTime(500, now + 0.15);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.15);
      break;
    }
    case 'dash': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = 600;
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.2);
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.2);
      break;
    }
    case 'gravityFlip': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = 220;
      osc.frequency.linearRampToValueAtTime(440, now + 0.3);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.3);
      break;
    }
    case 'phaseBlink': {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'square'; osc.frequency.value = 1200;
      g.gain.setValueAtTime(0.1, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g); g.connect(ac.destination);
      osc.start(now); osc.stop(now + 0.1);
      break;
    }
  }
}
