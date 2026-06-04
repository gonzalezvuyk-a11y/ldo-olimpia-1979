/* ==========================================================================
   WEB AUDIO API SYNTHESIZER (AMBIENT SOUNDSCAPES)
   ========================================================================== */
class AudioEngine {
    constructor() {
        this.ctx = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.masterGain = null;
        
        // Synth nodes
        this.ambientDrone = null;
        this.ambientDrone2 = null;
        this.lfo = null;
        
        // States
        this.isInitialized = false;
        this.isMuted = false;
        this.isPlaying = false;
    }

    init() {
        if (this.isInitialized) return;
        
        // Create context
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
        
        // Master gains
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        
        // Connect nodes
        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
        
        // Initial volumes (Low volume background drone to blend with the MP3 voice)
        this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        this.musicGain.gain.setValueAtTime(0.06, this.ctx.currentTime); // Very soft drone
        this.sfxGain.gain.setValueAtTime(0.25, this.ctx.currentTime);
        
        this.isInitialized = true;
    }

    resumeContext() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    startMusic() {
        if (!this.isInitialized) this.init();
        this.resumeContext();
        if (this.isPlaying) return;

        // --- SYNTHESIZE WARM ASH DRONE ---
        this.ambientDrone = this.ctx.createOscillator();
        this.ambientDrone2 = this.ctx.createOscillator();
        
        this.ambientDrone.type = 'sawtooth';
        this.ambientDrone2.type = 'triangle';
        
        this.ambientDrone.frequency.setValueAtTime(73.42, this.ctx.currentTime); // D2
        this.ambientDrone2.frequency.setValueAtTime(110.00, this.ctx.currentTime); // A2
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, this.ctx.currentTime);
        filter.Q.setValueAtTime(2, this.ctx.currentTime);
        
        // LFO for slow ambient drift
        this.lfo = this.ctx.createOscillator();
        this.lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(60, this.ctx.currentTime);
        
        this.lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        
        this.ambientDrone.connect(filter);
        this.ambientDrone2.connect(filter);
        filter.connect(this.musicGain);
        
        this.ambientDrone.start();
        this.ambientDrone2.start();
        this.lfo.start();
        
        this.isPlaying = true;
        this.musicGain.gain.setTargetAtTime(0.06, this.ctx.currentTime, 1.5);
    }

    stopMusic() {
        if (!this.isPlaying) return;
        
        this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
        setTimeout(() => {
            if (this.ambientDrone) {
                try { this.ambientDrone.stop(); } catch(e){}
                this.ambientDrone = null;
            }
            if (this.ambientDrone2) {
                try { this.ambientDrone2.stop(); } catch(e){}
                this.ambientDrone2 = null;
            }
            if (this.lfo) {
                try { this.lfo.stop(); } catch(e){}
                this.lfo = null;
            }
            this.isPlaying = false;
        }, 600);
    }

    setTension(intensity) {
        if (!this.isInitialized || !this.isPlaying) return;
        
        if (intensity === 'high') {
            if (this.ambientDrone2) {
                this.ambientDrone2.frequency.setTargetAtTime(116.54, this.ctx.currentTime, 2); // Tension
            }
            this.musicGain.gain.setTargetAtTime(0.12, this.ctx.currentTime, 1);
        } else if (intensity === 'victory') {
            if (this.ambientDrone2) {
                this.ambientDrone2.frequency.setTargetAtTime(110.00, this.ctx.currentTime, 1); // Open fifth
            }
            this.musicGain.gain.setTargetAtTime(0.15, this.ctx.currentTime, 0.5);
        } else {
            if (this.ambientDrone2) {
                this.ambientDrone2.frequency.setTargetAtTime(110.00, this.ctx.currentTime, 2);
            }
            this.musicGain.gain.setTargetAtTime(0.06, this.ctx.currentTime, 1.5);
        }
    }

    toggleMute() {
        if (!this.isInitialized) return false;
        this.isMuted = !this.isMuted;
        if (this.isMuted) {
            this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
        } else {
            this.masterGain.gain.setTargetAtTime(0.8, this.ctx.currentTime, 0.1);
        }
        return this.isMuted;
    }

    // --- SFX GENERATORS ---

    playCrowdMurmur() {
        if (!this.isInitialized) return;
        this.resumeContext();
        
        const bufferSize = this.ctx.sampleRate * 4;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = buffer;
        noiseNode.loop = true;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(320, this.ctx.currentTime);
        filter.Q.setValueAtTime(1.2, this.ctx.currentTime);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.setTargetAtTime(0.1, this.ctx.currentTime, 1.2);
        
        noiseNode.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        
        noiseNode.start();
        
        setTimeout(() => {
            gain.gain.setTargetAtTime(0, this.ctx.currentTime, 2);
            setTimeout(() => {
                try { noiseNode.stop(); } catch(e){}
            }, 2500);
        }, 5000);
    }

    playStadiumCheer() {
        if (!this.isInitialized) return;
        this.resumeContext();
        
        const bufferSize = this.ctx.sampleRate * 5;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + (0.02 * white)) / 1.02;
            lastOut = data[i];
            data[i] *= 3.5;
        }
        
        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(200, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.8);
        filter.frequency.exponentialRampToValueAtTime(320, this.ctx.currentTime + 4.5);
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.4, this.ctx.currentTime + 0.3); // Shout
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 4.8);
        
        noiseNode.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        
        noiseNode.start();
    }

    playWhistle() {
        if (!this.isInitialized) return;
        this.resumeContext();
        
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const whistleGain = this.ctx.createGain();
        
        osc1.type = 'sine';
        osc2.type = 'sine';
        
        osc1.frequency.setValueAtTime(2150, this.ctx.currentTime);
        osc2.frequency.setValueAtTime(2190, this.ctx.currentTime);
        
        const vibrato = this.ctx.createOscillator();
        const vibratoGain = this.ctx.createGain();
        vibrato.frequency.setValueAtTime(28, this.ctx.currentTime);
        vibratoGain.gain.setValueAtTime(12, this.ctx.currentTime);
        
        vibrato.connect(vibratoGain);
        vibratoGain.connect(osc1.frequency);
        vibratoGain.connect(osc2.frequency);
        
        whistleGain.gain.setValueAtTime(0, this.ctx.currentTime);
        const now = this.ctx.currentTime;
        whistleGain.gain.linearRampToValueAtTime(0.25, now + 0.05);
        whistleGain.gain.setValueAtTime(0.25, now + 0.2);
        whistleGain.gain.linearRampToValueAtTime(0, now + 0.25);
        
        whistleGain.gain.linearRampToValueAtTime(0.25, now + 0.35);
        whistleGain.gain.setValueAtTime(0.25, now + 0.5);
        whistleGain.gain.linearRampToValueAtTime(0, now + 0.55);
        
        whistleGain.gain.linearRampToValueAtTime(0.35, now + 0.7);
        whistleGain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
        
        osc1.connect(whistleGain);
        osc2.connect(whistleGain);
        whistleGain.connect(this.sfxGain);
        
        osc1.start();
        osc2.start();
        vibrato.start();
        
        setTimeout(() => {
            try {
                osc1.stop();
                osc2.stop();
                vibrato.stop();
            } catch(e){}
        }, 2200);
    }
}

const audioEngine = new AudioEngine();

/* ==========================================================================
   NARRATION TIMECODES (ALIGNED TO Podcast-1-Copa-Libertadores.-Lo-de-Osvaldo.mp3.mp3)
   ========================================================================== */
let NARRATION_SENTENCES = [
    {
        id: "s0",
        start: 6.3,
        text: "Hay momentos que cambian la historia de un país y en 1979 Paraguay vivió uno de ellos.",
        sectionId: "chap-1",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s1",
        start: 13.3,
        text: "El Club Olimpia ya era grande, el decano dominaba el fútbol local, pero le faltaba algo... le faltaba conquistar América.",
        sectionId: "chap-1",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s2",
        start: 25.4,
        text: "Entonces apareció un nombre clave: Luis Cubilla. Un técnico con una idea clara: orden, carácter y mentalidad ganadora.",
        sectionId: "chap-2",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s3",
        start: 38.4,
        text: "No era un equipo vistoso, era un equipo que sabía competir.",
        sectionId: "chap-2",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s4",
        start: 43.3,
        text: "Olimpia avanzó paso a paso, superó rivales duros y llegó a la gran final.",
        sectionId: "chap-3",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s5",
        start: 49.5,
        text: "Del otro lado el gigante, Boca Juniors, el campeón vigente de América.",
        sectionId: "chap-3",
        action: () => {
            audioEngine.setTension('high');
        }
    },
    {
        id: "s6",
        start: 56.8,
        text: "Primer partido, Asunción. El Defensores del Chaco explotando.",
        sectionId: "chap-4",
        action: () => {
            audioEngine.playCrowdMurmur();
            audioEngine.setTension('high');
            const scoreOlimpia = document.getElementById('score-olimpia');
            if (scoreOlimpia) scoreOlimpia.innerText = '0';
        }
    },
    {
        id: "s7",
        start: 62.8,
        text: "Y Olimpia responde: dos a cero. Autoridad, carácter, historia en construcción.",
        sectionId: "chap-4",
        action: () => {
            audioEngine.playStadiumCheer();
            audioEngine.setTension('victory');
            const scoreOlimpia = document.getElementById('score-olimpia');
            if (scoreOlimpia) {
                scoreOlimpia.innerText = '2';
                scoreOlimpia.classList.remove('score-pop');
                void scoreOlimpia.offsetWidth; // Trigger reflow for animation restart
                scoreOlimpia.classList.add('score-pop');
            }
        }
    },
    {
        id: "s8",
        start: 71.5,
        text: "Pero le faltaba lo más difícil: Buenos Aires. La Bombonera. Presión social.",
        sectionId: "chap-5",
        action: () => {
            audioEngine.setTension('high');
        }
    },
    {
        id: "s9",
        start: 82.0,
        text: "Noventa minutos de lucha, de resistencia... y el marcador no se mueve.",
        sectionId: "chap-5",
        action: () => {
            audioEngine.setTension('high');
        }
    },
    {
        id: "s10",
        start: 89.0,
        text: "¡Olimpia campeón de América por primera vez!",
        sectionId: "chap-6",
        action: () => {
            audioEngine.playWhistle();
            setTimeout(() => audioEngine.playStadiumCheer(), 500);
            audioEngine.setTension('victory');
            triggerConfetti();
        }
    },
    {
        id: "s11",
        start: 93.8,
        text: "Olimpia levantaba la copa libertadores 1979, el primer club paraguayo en lograrlo.",
        sectionId: "chap-6",
        action: () => {
            audioEngine.setTension('victory');
        }
    },
    {
        id: "s12",
        start: 102.8,
        text: "Pero esto no fue solo un título, fue el momento que un equipo se convirtió en leyenda.",
        sectionId: "chap-7",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s13",
        start: 112.0,
        text: "Fue el día en el que Olimpia dejó de ser grande en Paraguay, para ser grande en el mundo.",
        sectionId: "chap-7",
        action: () => {
            audioEngine.setTension('normal');
        }
    },
    {
        id: "s14",
        start: 119.0,
        text: "En Lo de Osvaldo, vivimos la historia del fútbol.",
        sectionId: "chap-outro",
        action: () => {
            audioEngine.setTension('normal');
        }
    }
];

/* ==========================================================================
   NARRATION ENGINE (MP3 TIMING SYNC)
   ========================================================================== */
class NarrationEngine {
    constructor() {
        this.sentences = NARRATION_SENTENCES;
        this.currentIndex = -1;
        this.isNarrationPlaying = false;
        
        // Real MP3 Element
        this.audioElement = new Audio('assets/Podcast-1-Copa-Libertadores.-Lo-de-Osvaldo.mp3.mp3');
        this.audioElement.preload = "auto";
        
        // Dom Elements
        this.playBtn = document.getElementById('playBtn');
        this.playIcon = document.getElementById('playIcon');
        this.pauseIcon = document.getElementById('pauseIcon');
        this.progressBar = document.getElementById('progressBar');
        this.timeDisplay = document.getElementById('timeDisplay');
        this.audioBar = document.getElementById('audioBar');
        
        // Keyframes & Scroll Engine State
        this.keyframes = [];
        this.scrollLoopActive = false;
        this.scrollPos = 0;
        this.lastProgrammaticScroll = 0;
        this.isUserScrolling = false;
        this.userScrollTimer = null;
        
        // Recalculate positions on window resize or load
        window.addEventListener('resize', () => this.recalculateKeyframes());
        window.addEventListener('load', () => this.recalculateKeyframes());
        
        // Bind elements
        this.setupAudioListeners();
    }

    setupAudioListeners() {
        // Track timeupdate to scroll and highlight dynamically
        this.audioElement.addEventListener('timeupdate', () => {
            if (!this.isNarrationPlaying) return;
            
            const time = this.audioElement.currentTime;
            this.updateProgressBar(time);
            
            // Find active sentence index based on time
            const index = this.findSentenceIndexForTime(time);
            if (index !== -1 && index !== this.currentIndex) {
                this.currentIndex = index;
                this.activateSentence(index);
            }
        });

        // Track when audio finishes
        this.audioElement.addEventListener('ended', () => {
            this.finishNarration();
        });
    }

    findSentenceIndexForTime(time) {
        // Look for the sentence that matches the current playhead position
        for (let i = this.sentences.length - 1; i >= 0; i--) {
            if (time >= this.sentences[i].start) {
                return i;
            }
        }
        return -1;
    }

    recalculateKeyframes() {
        const container = document.querySelector('.narrative-container');
        if (!container) return;
        
        const sections = Array.from(document.querySelectorAll('.chapter-section'));
        const duration = this.audioElement.duration || 130.58;
        
        const sectionTimes = {
            'chap-hero': 0
        };
        
        this.sentences.forEach(sentence => {
            if (!(sentence.sectionId in sectionTimes)) {
                sectionTimes[sentence.sectionId] = sentence.start;
            }
        });
        
        this.keyframes = sections.map(section => {
            const id = section.id;
            const time = sectionTimes[id] !== undefined ? sectionTimes[id] : 0;
            return { id, time, section };
        });
        
        // Sort by time
        this.keyframes.sort((a, b) => a.time - b.time);
        
        // Update positions
        this.keyframes.forEach(kf => {
            const id = kf.id;
            const section = kf.section;
            let targetScroll = 0;
            if (id === 'chap-hero') {
                targetScroll = 0;
            } else if (id === 'chap-outro') {
                targetScroll = container.scrollHeight - container.clientHeight;
            } else {
                targetScroll = section.offsetTop - (container.clientHeight - section.offsetHeight) / 2;
            }
            kf.pos = Math.max(0, Math.min(container.scrollHeight - container.clientHeight, targetScroll));
        });
        
        // Add end keyframe
        if (this.keyframes.length > 0) {
            const last = this.keyframes[this.keyframes.length - 1];
            if (last.time < duration) {
                const endExists = this.keyframes.some(k => k.id === 'end');
                if (!endExists) {
                    this.keyframes.push({
                        id: 'end',
                        time: duration,
                        pos: container.scrollHeight - container.clientHeight
                    });
                } else {
                    const endKf = this.keyframes.find(k => k.id === 'end');
                    endKf.time = duration;
                    endKf.pos = container.scrollHeight - container.clientHeight;
                }
            }
        }
    }

    getScrollTargetForTime(time) {
        if (!this.keyframes || this.keyframes.length === 0) return 0;
        
        // Find the bounding keyframes
        let k1 = this.keyframes[0];
        let k2 = this.keyframes[this.keyframes.length - 1];
        
        if (time <= k1.time) return k1.pos;
        if (time >= k2.time) return k2.pos;
        
        for (let i = 0; i < this.keyframes.length - 1; i++) {
            if (time >= this.keyframes[i].time && time <= this.keyframes[i+1].time) {
                k1 = this.keyframes[i];
                k2 = this.keyframes[i+1];
                break;
            }
        }
        
        const container = document.querySelector('.narrative-container');
        const maxScroll = container ? container.scrollHeight - container.clientHeight : 0;
        
        // Very subtle camera pan drift (45px) during the hold phase
        const D = k1.pos >= maxScroll - 5 ? 0 : 45; 
        
        const segmentDuration = k2.time - k1.time;
        const transitionWindow = Math.min(2.8, segmentDuration * 0.45);
        const transitionStart = k2.time - transitionWindow;
        
        if (time < transitionStart) {
            // Hold phase: slow constant drift to keep the page "alive" without desyncing
            const holdDuration = transitionStart - k1.time;
            const holdTime = time - k1.time;
            const holdProgress = holdDuration > 0 ? (holdTime / holdDuration) : 0;
            return Math.min(maxScroll, k1.pos + holdProgress * D);
        } else {
            // Transition phase: cubic ease-in-out from the drifted position to the next chapter start
            const ratio = (time - transitionStart) / transitionWindow;
            const easedRatio = ratio < 0.5 ? 4 * ratio * ratio * ratio : 1 - Math.pow(-2 * ratio + 2, 3) / 2;
            const startPos = k1.pos + D;
            const endPos = k2.pos;
            return Math.min(maxScroll, startPos + easedRatio * (endPos - startPos));
        }
    }

    startScrollLoop() {
        if (this.scrollLoopActive) return;
        this.scrollLoopActive = true;
        
        const container = document.querySelector('.narrative-container');
        if (container) {
            container.classList.add('audio-playing');
        }
        
        // Recalculate keyframes to make sure offsets are fresh
        this.recalculateKeyframes();
        
        this.scrollPos = container ? container.scrollTop : 0;
        this.lastProgrammaticScroll = this.scrollPos;
        this.isUserScrolling = false;
        
        const loop = () => {
            if (!this.isNarrationPlaying || !this.scrollLoopActive) {
                return;
            }
            
            if (container) {
                const currentScroll = container.scrollTop;
                
                // Check if user scrolled manually
                if (Math.abs(currentScroll - this.lastProgrammaticScroll) > 4) {
                    this.isUserScrolling = true;
                    clearTimeout(this.userScrollTimer);
                    this.userScrollTimer = setTimeout(() => {
                        this.isUserScrolling = false;
                        // Start drift back from current user scroll position
                        this.scrollPos = container.scrollTop;
                    }, 2500);
                }
                
                if (this.isUserScrolling) {
                    this.scrollPos = currentScroll;
                    this.lastProgrammaticScroll = currentScroll;
                } else {
                    const time = this.audioElement.currentTime;
                    const targetPos = this.getScrollTargetForTime(time);
                    
                    // If it's a large jump, snap instantly, otherwise lerp
                    const diff = targetPos - this.scrollPos;
                    if (Math.abs(diff) > window.innerHeight * 1.5) {
                        this.scrollPos = targetPos;
                    } else {
                        this.scrollPos += diff * 0.05; // Smooth slow slide
                    }
                    
                    container.scrollTop = this.scrollPos;
                    this.lastProgrammaticScroll = container.scrollTop;
                }
            }
            
            requestAnimationFrame(loop);
        };
        
        requestAnimationFrame(loop);
    }

    stopScrollLoop() {
        this.scrollLoopActive = false;
        const container = document.querySelector('.narrative-container');
        if (container) {
            container.classList.remove('audio-playing');
        }
        clearTimeout(this.userScrollTimer);
    }

    start() {
        // Start synthesized ambient drone
        audioEngine.init();
        audioEngine.startMusic();
        
        // Make player UI visible
        this.audioBar.classList.add('visible');
        document.getElementById('scrollIndicator').style.opacity = '0';
        
        // Start MP3 playback
        this.audioElement.currentTime = 0;
        this.audioElement.play().catch(e => console.warn("Audio play blocked by browser:", e));
        
        this.isNarrationPlaying = true;
        this.updatePlayerUI();
        this.startScrollLoop();
    }

    activateSentence(index) {
        const sentence = this.sentences[index];
        this.highlightSentence(sentence.id);
        this.scrollToSection(sentence.sectionId);
        
        if (typeof sentence.action === 'function') {
            sentence.action();
        }
        
        // Update calibrator UI if active
        if (window.calibrator) {
            window.calibrator.updateActiveSentence(index);
        }
    }

    pause() {
        this.isNarrationPlaying = false;
        this.audioElement.pause();
        this.updatePlayerUI();
        this.stopScrollLoop();
    }

    resume() {
        audioEngine.resumeContext();
        audioEngine.startMusic();
        
        this.audioBar.classList.add('visible');
        this.audioElement.play().catch(e => console.warn("Play failed:", e));
        this.isNarrationPlaying = true;
        this.updatePlayerUI();
        this.startScrollLoop();
    }

    togglePlay() {
        if (this.isNarrationPlaying) {
            this.pause();
        } else {
            this.resume();
        }
    }

    highlightSentence(sentenceId) {
        document.querySelectorAll('.narrative-sentence').forEach(el => {
            el.classList.remove('active');
        });
        
        const activeEl = document.getElementById(sentenceId);
        if (activeEl) {
            activeEl.classList.add('active');
        }
    }

    scrollToSection(sectionId) {
        const section = document.getElementById(sectionId);
        if (section) {
            document.querySelectorAll('.chapter-section').forEach(sec => {
                sec.classList.remove('active-chapter');
            });
            section.classList.add('active-chapter');
            
            // Only scroll automatically if the custom scroll loop is NOT running
            if (!this.scrollLoopActive) {
                section.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
            }
        }
    }

    updatePlayerUI() {
        if (this.isNarrationPlaying) {
            this.playIcon.classList.add('hidden');
            this.pauseIcon.classList.remove('hidden');
        } else {
            this.playIcon.classList.remove('hidden');
            this.pauseIcon.classList.add('hidden');
        }
    }

    updateProgressBar(time) {
        const duration = this.audioElement.duration || 130.58;
        const percent = (time / duration) * 100;
        this.progressBar.style.width = `${percent}%`;
        
        // Display exact currentTime vs duration
        const curMin = Math.floor(time / 60);
        const curSec = Math.floor(time % 60);
        const durMin = Math.floor(duration / 60);
        const durSec = Math.floor(duration % 60);
        
        this.timeDisplay.innerText = `${curMin}:${curSec.toString().padStart(2, '0')} / ${durMin}:${durSec.toString().padStart(2, '0')}`;
    }

    seek(percent) {
        const duration = this.audioElement.duration;
        if (!duration) return;
        
        const newTime = (percent / 100) * duration;
        
        // Snap scrollPos and container scrollTop instantly to the seek target
        const targetPos = this.getScrollTargetForTime(newTime);
        this.scrollPos = targetPos;
        this.lastProgrammaticScroll = targetPos;
        const container = document.querySelector('.narrative-container');
        if (container) {
            container.scrollTop = targetPos;
        }
        
        this.audioElement.currentTime = newTime;
        
        if (!this.isNarrationPlaying) {
            this.resume();
        }
    }

    jumpToSentence(sentenceId) {
        const sentence = this.sentences.find(s => s.id === sentenceId);
        if (sentence) {
            audioEngine.init();
            audioEngine.startMusic();
            this.audioBar.classList.add('visible');
            
            // Snap scrollPos and container scrollTop instantly to the jump target
            const targetPos = this.getScrollTargetForTime(sentence.start);
            this.scrollPos = targetPos;
            this.lastProgrammaticScroll = targetPos;
            const container = document.querySelector('.narrative-container');
            if (container) {
                container.scrollTop = targetPos;
            }
            
            this.audioElement.currentTime = sentence.start;
            if (!this.isNarrationPlaying) {
                this.resume();
            }
        }
    }

    finishNarration() {
        this.isNarrationPlaying = false;
        this.updatePlayerUI();
        this.progressBar.style.width = '100%';
        this.stopScrollLoop();
        
        audioEngine.setTension('normal');
        document.getElementById('scrollIndicator').style.opacity = '1';
    }
}

// Instantiate narrative engine
let narrationEngine;

document.addEventListener('DOMContentLoaded', () => {
    narrationEngine = new NarrationEngine();

    // Trigger buttons
    document.getElementById('startBtn').addEventListener('click', () => {
        narrationEngine.start();
    });
    
    document.getElementById('playBtn').addEventListener('click', () => {
        narrationEngine.togglePlay();
    });
    
    document.getElementById('muteBtn').addEventListener('click', () => {
        const isMuted = audioEngine.toggleMute();
        const muteIcon = document.getElementById('muteIcon');
        const unmuteIcon = document.getElementById('unmuteIcon');
        
        if (isMuted) {
            muteIcon.classList.remove('hidden');
            unmuteIcon.classList.add('hidden');
        } else {
            muteIcon.classList.add('hidden');
            unmuteIcon.classList.remove('hidden');
        }
    });

    document.getElementById('restartBtn').addEventListener('click', () => {
        narrationEngine.start();
    });

    // Make sentences clickable
    document.querySelectorAll('.narrative-sentence').forEach(sentenceEl => {
        sentenceEl.addEventListener('click', (e) => {
            const id = e.target.id;
            narrationEngine.jumpToSentence(id);
        });
    });

    // Click on timeline seeks audio
    const progressContainer = document.querySelector('.progress-container');
    progressContainer.addEventListener('click', (e) => {
        const rect = progressContainer.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = rect.width;
        const percent = (clickX / width) * 100;
        narrationEngine.seek(percent);
    });

    // Track scroll changes for manual reader
    const container = document.querySelector('.narrative-container');
    let scrollTimeout;
    
    const checkActiveChapter = () => {
        const sections = document.querySelectorAll('.chapter-section');
        let currentSec = null;
        
        sections.forEach(sec => {
            const rect = sec.getBoundingClientRect();
            if (rect.top >= -window.innerHeight/2 && rect.top <= window.innerHeight/2) {
                currentSec = sec;
            }
        });
        
        if (currentSec && !currentSec.classList.contains('active-chapter')) {
            sections.forEach(s => s.classList.remove('active-chapter'));
            currentSec.classList.add('active-chapter');
        }
    };
    
    container.addEventListener('scroll', () => {
        // Skip scroll tracking if auto-scrolling is active and user is not manual scrolling
        if (narrationEngine && narrationEngine.scrollLoopActive && !narrationEngine.isUserScrolling) {
            return;
        }
        
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(checkActiveChapter, 150);
    });

    // Run check once on load to ensure correct active-chapter class state
    checkActiveChapter();

    createBackgroundParticles();

    // Check if Calibration mode should be loaded
    const params = new URLSearchParams(window.location.search);
    if (params.has('debug') || params.has('edit')) {
        window.calibrator = new TimelineCalibrator(narrationEngine);
    }
});

/* ==========================================================================
   PARTICLES & CONFETTI SHOWER
   ========================================================================== */
function createBackgroundParticles() {
    const container = document.getElementById('particles');
    const particleCount = 20;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.style.cssText = `
            position: absolute;
            width: ${Math.random() * 4 + 2}px;
            height: ${Math.random() * 4 + 2}px;
            background: rgba(167, 116, 55, ${Math.random() * 0.25 + 0.08});
            border-radius: 50%;
            top: ${Math.random() * 100}%;
            left: ${Math.random() * 100}%;
            opacity: ${Math.random() * 0.8};
            pointer-events: none;
            box-shadow: 0 0 8px rgba(167, 116, 55, 0.3);
            animation: drift ${Math.random() * 20 + 20}s linear infinite;
        `;
        container.appendChild(particle);
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes drift {
        0% { transform: translateY(0) translateX(0) rotate(0deg); opacity: 0; }
        10% { opacity: 0.8; }
        90% { opacity: 0.8; }
        100% { transform: translateY(-150px) translateX(${Math.random() * 40 - 20}px) rotate(360deg); opacity: 0; }
    }
    .confetti {
        position: fixed;
        width: 10px;
        height: 10px;
        border-radius: 2px;
        z-index: 1000;
        pointer-events: none;
        box-shadow: 0 2px 5px rgba(0,0,0,0.25);
    }
`;
document.head.appendChild(style);

function triggerConfetti() {
    const duration = 2500;
    const end = Date.now() + duration;

    function frame() {
        const confetti = document.createElement('div');
        confetti.classList.add('confetti');
        
        // Brand themed confetti
        const hues = ['#A77437', '#F5E8C7', '#f7e7ce', '#A77437', '#F5E8C7'];
        confetti.style.background = hues[Math.floor(Math.random() * hues.length)];
        
        confetti.style.left = Math.random() * window.innerWidth + 'px';
        confetti.style.top = '-10px';
        confetti.style.width = Math.random() * 8 + 4 + 'px';
        confetti.style.height = Math.random() * 10 + 6 + 'px';
        confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
        
        document.body.appendChild(confetti);
        
        const fallDuration = Math.random() * 2000 + 2000;
        const animation = confetti.animate([
            { top: '-10px', transform: `rotate(0deg) translateX(0)` },
            { top: window.innerHeight + 20 + 'px', transform: `rotate(${Math.random() * 720}deg) translateX(${Math.random() * 100 - 50}px)` }
        ], {
            duration: fallDuration,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        });
        
        animation.onfinish = () => confetti.remove();

        if (Date.now() < end) {
            requestAnimationFrame(frame);
        }
    }
    
    frame();
    setTimeout(frame, 200);
    setTimeout(frame, 400);
}

/* ==========================================================================
   DEVELOPER TIMELINE CALIBRATION UTILITY (debug=1 Mode)
   ========================================================================== */
class TimelineCalibrator {
    constructor(engine) {
        this.engine = engine;
        this.activeIdx = 0;
        this.renderUI();
    }

    renderUI() {
        const bar = document.createElement('div');
        bar.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(20, 10, 5, 0.95);
            border: 1px solid #A77437;
            border-radius: 12px;
            padding: 18px;
            z-index: 9999;
            color: #F5E8C7;
            font-family: monospace;
            max-width: 320px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.8);
            font-size: 11px;
        `;
        
        bar.innerHTML = `
            <div style="font-weight:bold; color:#A77437; margin-bottom:8px; font-size:12px;">CALIBRADOR DE TIMINGS</div>
            <div style="margin-bottom:8px;">Presiona <b style="background:#A77437;color:#000;padding:2px 4px;border-radius:2px;">Espacio</b> o haz click abajo para capturar el segundo exacto cuando inicia la frase en el audio.</div>
            <div id="cal-time" style="font-size:16px; margin-bottom:10px; font-weight:bold;">T: 0.00s</div>
            <div id="cal-phrase" style="background:rgba(245,232,199,0.05); padding:8px; border-radius:6px; margin-bottom:12px; height:60px; overflow:hidden;"></div>
            <div style="display:flex; gap:8px; margin-bottom:10px;">
                <button id="cal-prev" style="flex:1; padding:6px; background:#33221a; border:none; color:#F5E8C7; cursor:pointer;">Anterior</button>
                <button id="cal-capture" style="flex:2; padding:6px; background:#A77437; border:none; color:#000; font-weight:bold; cursor:pointer;">[CAPTURAR]</button>
                <button id="cal-next" style="flex:1; padding:6px; background:#33221a; border:none; color:#F5E8C7; cursor:pointer;">Siguiente</button>
            </div>
            <button id="cal-export" style="width:100%; padding:6px; background:#2e7d32; border:none; color:#fff; font-weight:bold; cursor:pointer;">EXPORTAR TIMINGS</button>
        `;
        document.body.appendChild(bar);

        // Bind events
        document.getElementById('cal-prev').addEventListener('click', () => this.prev());
        document.getElementById('cal-next').addEventListener('click', () => this.next());
        document.getElementById('cal-capture').addEventListener('click', () => this.capture());
        document.getElementById('cal-export').addEventListener('click', () => this.export());
        
        // Spacebar captures time
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                this.capture();
            }
        });

        // Initial render
        this.updateActiveSentence(0);
        
        // Loop time
        setInterval(() => {
            const time = this.engine.audioElement.currentTime;
            document.getElementById('cal-time').innerText = `T: ${time.toFixed(2)}s`;
        }, 50);
    }

    updateActiveSentence(index) {
        this.activeIdx = index;
        const sentence = this.engine.sentences[index];
        if (sentence) {
            document.getElementById('cal-phrase').innerHTML = `
                <span style="color:#A77437">Frase ${index} (${sentence.start.toFixed(1)}s):</span><br>
                "${sentence.text}"
            `;
        }
    }

    prev() {
        if (this.activeIdx > 0) {
            this.updateActiveSentence(this.activeIdx - 1);
        }
    }

    next() {
        if (this.activeIdx < this.engine.sentences.length - 1) {
            this.updateActiveSentence(this.activeIdx + 1);
        }
    }

    capture() {
        const time = this.engine.audioElement.currentTime;
        this.engine.sentences[this.activeIdx].start = parseFloat(time.toFixed(1));
        console.log(`Captured sentence ${this.activeIdx} start time: ${time.toFixed(1)}s`);
        
        // Recalculate keyframes to account for changed timings
        this.engine.recalculateKeyframes();
        
        this.updateActiveSentence(this.activeIdx);
        this.next();
    }

    export() {
        const output = this.engine.sentences.map(s => {
            return `    { id: "${s.id}", start: ${s.start.toFixed(1)}, text: "${s.text.replace(/"/g, '\\"')}", sectionId: "${s.sectionId}" }`;
        }).join(',\n');
        
        const fullCode = `let NARRATION_SENTENCES = [\n${output}\n];`;
        
        // Copy to clipboard
        navigator.clipboard.writeText(fullCode).then(() => {
            alert('¡Código de timings copiado al portapapeles! Reemplaza la sección correspondiente en index.js');
        }).catch(err => {
            console.log(fullCode);
            alert('Revisa la consola del desarrollador para copiar los timings.');
        });
    }
}
