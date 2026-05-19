// ============================================
// AMBIENT SOUNDSCAPE MIXER
// Web Audio API - Custom audio player
// ============================================

class AudioEngine {
    constructor() {
        this.audioCtx = null;
        this.sources = {};
        this.gains = {};
        this.masterGain = null;
        this.analyser = null;
        this.isInitialized = false;
        this.oscillators = {};
    }

    init() {
        if (this.isInitialized) return;
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.value = 0.8;

        // Analyser for visualizer
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 256;
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.audioCtx.destination);

        this.isInitialized = true;
    }

    // Generate ambient sound using oscillators + noise
    createSound(type) {
        if (!this.audioCtx) return;

        const gainNode = this.audioCtx.createGain();
        gainNode.gain.value = 0;
        gainNode.connect(this.masterGain);
        this.gains[type] = gainNode;

        switch(type) {
            case 'rain':
                this.createRain(gainNode);
                break;
            case 'campfire':
                this.createCampfire(gainNode);
                break;
            case 'wind':
                this.createWind(gainNode);
                break;
            case 'tavern':
                this.createTavern(gainNode);
                break;
            case 'birds':
                this.createBirds(gainNode);
                break;
            case 'thunder':
                this.createThunder(gainNode);
                break;
        }
    }

    createNoiseBuffer() {
        const bufferSize = this.audioCtx.sampleRate * 2;
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    createRain(gainNode) {
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        noise.loop = true;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 2000;

        const filter2 = this.audioCtx.createBiquadFilter();
        filter2.type = 'lowpass';
        filter2.frequency.value = 8000;

        noise.connect(filter);
        filter.connect(filter2);
        filter2.connect(gainNode);
        noise.start();
        this.sources['rain'] = noise;
    }

    createCampfire(gainNode) {
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        noise.loop = true;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 400;
        filter.Q.value = 0.5;

        const lfo = this.audioCtx.createOscillator();
        lfo.frequency.value = 3 + Math.random() * 2;
        const lfoGain = this.audioCtx.createGain();
        lfoGain.gain.value = 200;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        noise.connect(filter);
        filter.connect(gainNode);
        noise.start();
        this.sources['campfire'] = noise;
        this.oscillators['campfire_lfo'] = lfo;
    }

    createWind(gainNode) {
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        noise.loop = true;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 500;

        const lfo = this.audioCtx.createOscillator();
        lfo.frequency.value = 0.1;
        const lfoGain = this.audioCtx.createGain();
        lfoGain.gain.value = 300;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        noise.connect(filter);
        filter.connect(gainNode);
        noise.start();
        this.sources['wind'] = noise;
        this.oscillators['wind_lfo'] = lfo;
    }

    createTavern(gainNode) {
        // Low rumble (crowd)
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        noise.loop = true;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 300;
        filter.Q.value = 0.3;

        // Clanking sounds (random pulses)
        const osc = this.audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = 800;
        const oscGain = this.audioCtx.createGain();
        oscGain.gain.value = 0;

        // Random pulses
        const pulseInterval = setInterval(() => {
            if (!this.sources['tavern']) {
                clearInterval(pulseInterval);
                return;
            }
            oscGain.gain.setValueAtTime(0.15, this.audioCtx.currentTime);
            oscGain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.1);
            osc.frequency.value = 400 + Math.random() * 600;
        }, 400 + Math.random() * 800);

        noise.connect(filter);
        filter.connect(gainNode);
        osc.connect(oscGain);
        oscGain.connect(gainNode);
        noise.start();
        osc.start();
        this.sources['tavern'] = noise;
        this.sources['tavern_osc'] = osc;
    }

    createBirds(gainNode) {
        // Bird chirps using oscillators
        const createChirp = () => {
            const osc = this.audioCtx.createOscillator();
            osc.type = 'sine';
            const chirpGain = this.audioCtx.createGain();
            chirpGain.gain.value = 0;

            const now = this.audioCtx.currentTime;
            osc.frequency.setValueAtTime(2000 + Math.random() * 2000, now);
            osc.frequency.linearRampToValueAtTime(
                3000 + Math.random() * 2000,
                now + 0.1 + Math.random() * 0.1
            );
            chirpGain.gain.setValueAtTime(0.3, now);
            chirpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

            osc.connect(chirpGain);
            chirpGain.connect(gainNode);
            osc.start(now);
            osc.stop(now + 0.2);

            const nextChirp = 1000 + Math.random() * 3000;
            if (this.sources['birds']) {
                setTimeout(createChirp, nextChirp);
            }
        };
        createChirp();
        // Dummy source to track active state
        this.sources['birds'] = { active: true };
    }

    createThunder(gainNode) {
        // Low rumble
        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.createNoiseBuffer();
        noise.loop = true;

        const filter = this.audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 150;

        noise.connect(filter);
        filter.connect(gainNode);
        noise.start();
        this.sources['thunder'] = noise;

        // Periodic thunder claps
        const thunderClap = () => {
            if (!this.sources['thunder']) return;

            const now = this.audioCtx.currentTime;
            const osc = this.audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(60, now);
            osc.frequency.exponentialRampToValueAtTime(20, now + 0.5);

            const clapGain = this.audioCtx.createGain();
            clapGain.gain.setValueAtTime(0.6, now);
            clapGain.gain.exponentialRampToValueAtTime(0.001, now + 1);

            osc.connect(clapGain);
            clapGain.connect(gainNode);
            osc.start(now);
            osc.stop(now + 1);

            const nextClap = 5000 + Math.random() * 15000;
            setTimeout(thunderClap, nextClap);
        };
        setTimeout(thunderClap, 2000);
    }

    setVolume(type, value) {
        if (this.gains[type]) {
            const now = this.audioCtx.currentTime;
            this.gains[type].gain.linearRampToValueAtTime(value, now + 0.05);
        }
    }

    setMasterVolume(value) {
        if (this.masterGain) {
            this.masterGain.gain.value = value;
        }
    }

    getAnalyserData() {
        if (!this.analyser) return new Uint8Array(128);
        const data = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(data);
        return data;
    }

    stopSound(type) {
        if (this.sources[type]) {
            try {
                if (this.sources[type] instanceof AudioScheduledSourceNode) {
                    this.sources[type].stop();
                }
            } catch(e) {}
            this.sources[type] = null;
        }
        // Cleanup oscillators
        if (this.oscillators[type + '_lfo']) {
            try { this.oscillators[type + '_lfo'].stop(); } catch(e) {}
            delete this.oscillators[type + '_lfo'];
        }
        if (this.gains[type]) {
            this.gains[type].gain.value = 0;
        }
    }

    stopAll() {
        Object.keys(this.sources).forEach(key => {
            if (key === 'birds' && typeof this.sources[key] === 'object') {
                this.sources[key] = null;
            } else {
                this.stopSound(key);
            }
        });
    }
}

// ============================================
// UI Controller
// ============================================

class MixerUI {
    constructor() {
        this.engine = new AudioEngine();
        this.activeChannels = {};
        this.masterVolume = 0.8;
        this.init();
    }

    init() {
        this.setupChannels();
        this.setupMasterVolume();
        this.setupPresets();
        this.setupVisualizer();
        this.loadSavedPresets();
    }

    setupChannels() {
        document.querySelectorAll('.sound-channel').forEach(channel => {
            const soundType = channel.dataset.sound;
            const slider = channel.querySelector('.volume-slider');
            const valueDisplay = channel.querySelector('.volume-value');
            const playBtn = channel.querySelector('.play-btn');

            slider.addEventListener('input', () => {
                const vol = parseInt(slider.value);
                valueDisplay.textContent = vol + '%';
                if (this.activeChannels[soundType]) {
                    this.engine.setVolume(soundType, (vol / 100) * this.masterVolume);
                }
            });

            playBtn.addEventListener('click', () => {
                const isPlaying = playBtn.dataset.playing === 'true';
                if (isPlaying) {
                    this.stopChannel(soundType, channel, playBtn);
                } else {
                    this.startChannel(soundType, channel, playBtn, slider);
                }
            });
        });
    }

    startChannel(type, channel, btn, slider) {
        // Init audio context on user interaction
        if (!this.engine.isInitialized) {
            this.engine.init();
            this.initVisualizer();
        }

        if (this.engine.audioCtx.state === 'suspended') {
            this.engine.audioCtx.resume();
        }

        this.engine.createSound(type);
        const vol = parseInt(slider.value) / 100 * this.masterVolume;
        this.engine.setVolume(type, vol);
        this.activeChannels[type] = true;

        btn.dataset.playing = 'true';
        btn.textContent = '⏹';
        btn.classList.add('playing');
        channel.classList.add('active');
    }

    stopChannel(type, channel, btn) {
        this.engine.stopSound(type);
        this.activeChannels[type] = false;

        btn.dataset.playing = 'false';
        btn.textContent = '▶';
        btn.classList.remove('playing');
        channel.classList.remove('active');
    }

    setupMasterVolume() {
        const slider = document.querySelector('.master-slider');
        const valueDisplay = document.querySelector('.master-value');

        slider.addEventListener('input', () => {
            const vol = parseInt(slider.value);
            valueDisplay.textContent = vol + '%';
            this.masterVolume = vol / 100;
            this.engine.setMasterVolume(this.masterVolume);

            // Update all active channels
            Object.keys(this.activeChannels).forEach(type => {
                if (this.activeChannels[type]) {
                    const channel = document.querySelector(`[data-sound="${type}"]`);
                    const channelSlider = channel?.querySelector('.volume-slider');
                    if (channelSlider) {
                        const channelVol = parseInt(channelSlider.value) / 100 * this.masterVolume;
                        this.engine.setVolume(type, channelVol);
                    }
                }
            });
        });
    }

    setupPresets() {
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const preset = btn.dataset.preset;
                this.applyPreset(preset);
            });
        });

        document.querySelector('.save-preset-btn').addEventListener('click', () => {
            this.saveCurrentPreset();
        });
    }

    applyPreset(preset) {
        // Stop all first
        document.querySelectorAll('.sound-channel').forEach(ch => {
            const type = ch.dataset.sound;
            const btn = ch.querySelector('.play-btn');
            if (btn.dataset.playing === 'true') {
                this.stopChannel(type, ch, btn);
            }
            ch.querySelector('.volume-slider').value = 0;
            ch.querySelector('.volume-value').textContent = '0%';
        });

        const presets = {
            forest: { rain: 40, campfire: 0, wind: 20, tavern: 0, birds: 70, thunder: 0 },
            storm: { rain: 80, campfire: 0, wind: 60, tavern: 0, birds: 0, thunder: 50 },
            tavern: { rain: 0, campfire: 30, wind: 0, tavern: 70, birds: 0, thunder: 0 },
        };

        const config = presets[preset];
        if (!config) return;

        Object.entries(config).forEach(([type, vol]) => {
            if (vol > 0) {
                const channel = document.querySelector(`[data-sound="${type}"]`);
                if (channel) {
                    const slider = channel.querySelector('.volume-slider');
                    const btn = channel.querySelector('.play-btn');
                    slider.value = vol;
                    channel.querySelector('.volume-value').textContent = vol + '%';
                    this.startChannel(type, channel, btn, slider);
                    this.engine.setVolume(type, (vol / 100) * this.masterVolume);
                }
            }
        });
    }

    saveCurrentPreset() {
        const config = {};
        document.querySelectorAll('.sound-channel').forEach(ch => {
            const type = ch.dataset.sound;
            const vol = parseInt(ch.querySelector('.volume-slider').value);
            const isPlaying = ch.querySelector('.play-btn').dataset.playing === 'true';
            config[type] = isPlaying ? vol : 0;
        });
        config._name = `preset_${Object.keys(this.loadSavedPresets()).length + 1}`;

        const saved = JSON.parse(localStorage.getItem('ambient_presets') || '{}');
        const name = `Mój preset ${Object.keys(saved).length + 1}`;
        saved[name] = config;
        localStorage.setItem('ambient_presets', JSON.stringify(saved));
        this.loadSavedPresets();
        alert(`Zapisano preset: ${name}`);
    }

    loadSavedPresets() {
        const saved = JSON.parse(localStorage.getItem('ambient_presets') || '{}');
        const container = document.querySelector('.presets');
        // Remove old custom presets
        container.querySelectorAll('.custom-preset').forEach(el => el.remove());

        Object.entries(saved).forEach(([name, config]) => {
            if (name.startsWith('preset_')) return;
            const btn = document.createElement('button');
            btn.className = 'preset-btn custom-preset';
            btn.textContent = `🔖 ${name}`;
            btn.addEventListener('click', () => {
                this.applyPreset(config);
            });
            container.appendChild(btn);
        });
        return saved;
    }

    // Visualizer
    setupVisualizer() {
        // Will init on first play
        this.visualizerActive = false;
    }

    initVisualizer() {
        if (this.visualizerActive) return;
        this.visualizerActive = true;

        const canvas = document.getElementById('audio-visualizer');
        const ctx = canvas.getContext('2d');
        let animId;

        const resize = () => {
            canvas.width = canvas.clientWidth;
            canvas.height = canvas.clientHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        const draw = () => {
            if (!this.visualizerActive) return;
            animId = requestAnimationFrame(draw);

            const data = this.engine.getAnalyserData();
            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const barWidth = canvas.width / data.length * 2;
            let x = 0;

            for (let i = 0; i < data.length; i++) {
                const height = (data[i] / 255) * canvas.height;
                const gradient = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - height);
                gradient.addColorStop(0, '#667eea');
                gradient.addColorStop(1, '#764ba2');
                ctx.fillStyle = gradient;
                ctx.fillRect(x, canvas.height - height, barWidth, height);
                x += barWidth + 1;
            }
        };
        draw();
    }
}

// Start
document.addEventListener('DOMContentLoaded', () => {
    new MixerUI();
});