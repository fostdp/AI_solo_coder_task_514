class HarmonicOscillator {
    constructor(k, mass, damping = 0) {
        this.k = k;
        this.mass = mass;
        this.damping = damping;
        this.position = 0;
        this.velocity = 0;
        this.time = 0;
        this.driveFreq = 0;
        this.driveAmp = 0;
    }

    get omega0() {
        return Math.sqrt(this.k / this.mass);
    }

    get naturalFreq() {
        return this.omega0 / (2 * Math.PI);
    }

    get period() {
        return 1 / this.naturalFreq;
    }

    getHookeForce(x = this.position) {
        return -this.k * x;
    }

    getDampingForce(v = this.velocity) {
        return -2 * this.damping * this.omega0 * v * this.mass;
    }

    getDriveForce(t = this.time) {
        if (this.driveAmp === 0 || this.driveFreq === 0) return 0;
        return this.driveAmp * this.k * Math.sin(t * this.driveFreq * 2 * Math.PI);
    }

    reset(x0 = 0, v0 = 0) {
        this.position = x0;
        this.velocity = v0;
        this.time = 0;
    }

    step(dt) {
        const acceleration = (
            this.getHookeForce() + 
            this.getDampingForce() + 
            this.getDriveForce()
        ) / this.mass;
        
        this.velocity += acceleration * dt;
        this.position += this.velocity * dt;
        this.time += dt;
        
        return {
            position: this.position,
            velocity: this.velocity,
            time: this.time
        };
    }

    simulate(duration, dt = 0.016) {
        const data = [];
        const steps = Math.floor(duration / dt);
        
        for (let i = 0; i < steps; i++) {
            const state = this.step(dt);
            data.push({ ...state });
        }
        
        return data;
    }

    getEnergy() {
        const kinetic = 0.5 * this.mass * this.velocity * this.velocity;
        const potential = 0.5 * this.k * this.position * this.position;
        return {
            kinetic,
            potential,
            total: kinetic + potential
        };
    }
}

class CoupledOscillators {
    constructor(k1, k2, mass) {
        this.k1 = k1;
        this.k2 = k2;
        this.mass = mass;
        this.damping = 0;
        this.x1 = 0;
        this.v1 = 0;
        this.x2 = 0;
        this.v2 = 0;
        this.time = 0;
    }

    get omega1() {
        return Math.sqrt(this.k1 / this.mass);
    }

    get omega2() {
        return Math.sqrt((this.k1 + 2 * this.k2) / this.mass);
    }

    get beatFreq() {
        return Math.abs(this.omega2 - this.omega1) / (2 * Math.PI);
    }

    get beatPeriod() {
        return 1 / this.beatFreq;
    }

    reset(x1_0 = 0, v1_0 = 0, x2_0 = 0, v2_0 = 0) {
        this.x1 = x1_0;
        this.v1 = v1_0;
        this.x2 = x2_0;
        this.v2 = v2_0;
        this.time = 0;
    }

    step(dt) {
        const gamma = this.damping;
        const omega0 = this.omega1;
        
        const a1 = -omega0 * omega0 * this.x1 - 2 * gamma * omega0 * this.v1 
                   - (this.k2 / this.mass) * (this.x1 - this.x2);
        const a2 = -omega0 * omega0 * this.x2 - 2 * gamma * omega0 * this.v2 
                   - (this.k2 / this.mass) * (this.x2 - this.x1);
        
        this.v1 += a1 * dt;
        this.v2 += a2 * dt;
        this.x1 += this.v1 * dt;
        this.x2 += this.v2 * dt;
        this.time += dt;
        
        return {
            x1: this.x1,
            v1: this.v1,
            x2: this.x2,
            v2: this.v2,
            time: this.time
        };
    }

    simulate(duration, dt = 0.016) {
        const data = [];
        const steps = Math.floor(duration / dt);
        
        for (let i = 0; i < steps; i++) {
            const state = this.step(dt);
            data.push({ ...state });
        }
        
        return data;
    }

    getEnergy() {
        const kinetic1 = 0.5 * this.mass * this.v1 * this.v1;
        const kinetic2 = 0.5 * this.mass * this.v2 * this.v2;
        const potential1 = 0.5 * this.k1 * this.x1 * this.x1;
        const potential2 = 0.5 * this.k1 * this.x2 * this.x2;
        const coupling = 0.5 * this.k2 * (this.x2 - this.x1) * (this.x2 - this.x1);
        
        return {
            kinetic: kinetic1 + kinetic2,
            potential: potential1 + potential2 + coupling,
            total: kinetic1 + kinetic2 + potential1 + potential2 + coupling
        };
    }
}

function calculatePeriodFromData(data) {
    if (data.length < 2) return null;
    
    const positions = data.map(d => d.position !== undefined ? d.position : d.x1);
    const crossings = [];
    
    for (let i = 1; i < positions.length; i++) {
        if ((positions[i-1] < 0 && positions[i] >= 0) || 
            (positions[i-1] > 0 && positions[i] <= 0)) {
            const t1 = data[i-1].time;
            const t2 = data[i].time;
            const x1 = positions[i-1];
            const x2 = positions[i];
            const t = t1 + (0 - x1) * (t2 - t1) / (x2 - x1);
            crossings.push(t);
        }
    }
    
    if (crossings.length < 4) return null;
    
    let sumPeriods = 0;
    let count = 0;
    for (let i = 2; i < crossings.length; i++) {
        sumPeriods += crossings[i] - crossings[i - 2];
        count++;
    }
    
    return sumPeriods / count;
}

function calculateAmplitudeEnvelope(data, windowSize = 20) {
    const envelope = [];
    
    for (let i = 0; i < data.length; i++) {
        const start = Math.max(0, i - windowSize);
        const end = Math.min(data.length, i + windowSize);
        let maxVal = -Infinity;
        
        for (let j = start; j < end; j++) {
            const pos = data[j].position !== undefined ? data[j].position : data[j].x1;
            maxVal = Math.max(maxVal, Math.abs(pos));
        }
        
        envelope.push({
            time: data[i].time,
            amplitude: maxVal
        });
    }
    
    return envelope;
}

function detectResonanceFrequency(k, mass, damping, freqRange, driveAmp = 0.1, duration = 10) {
    const results = [];
    
    for (let freq of freqRange) {
        const osc = new HarmonicOscillator(k, mass, damping);
        osc.driveFreq = freq;
        osc.driveAmp = driveAmp;
        const data = osc.simulate(duration);
        
        const lastThird = data.slice(Math.floor(data.length * 0.7));
        let maxAmp = 0;
        for (let d of lastThird) {
            maxAmp = Math.max(maxAmp, Math.abs(d.position));
        }
        
        results.push({
            frequency: freq,
            amplitude: maxAmp
        });
    }
    
    let maxAmp = 0;
    let resFreq = 0;
    for (let r of results) {
        if (r.amplitude > maxAmp) {
            maxAmp = r.amplitude;
            resFreq = r.frequency;
        }
    }
    
    return {
        resonanceFrequency: resFreq,
        maxAmplitude: maxAmp,
        spectrum: results
    };
}

function measureBeatPeriod(data, threshold = 0.01) {
    const envelopes1 = calculateAmplitudeEnvelope(data.map(d => ({...d, position: d.x1})));
    const envelopes2 = calculateAmplitudeEnvelope(data.map(d => ({...d, position: d.x2})));
    
    const beats = [];
    for (let i = 1; i < envelopes1.length - 1; i++) {
        if (envelopes1[i].amplitude > envelopes1[i-1].amplitude && 
            envelopes1[i].amplitude > envelopes1[i+1].amplitude) {
            beats.push(envelopes1[i].time);
        }
    }
    
    if (beats.length < 2) return null;
    
    let sum = 0;
    for (let i = 1; i < beats.length; i++) {
        sum += beats[i] - beats[i - 1];
    }
    
    return sum / (beats.length - 1);
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        HarmonicOscillator,
        CoupledOscillators,
        calculatePeriodFromData,
        calculateAmplitudeEnvelope,
        detectResonanceFrequency,
        measureBeatPeriod
    };
}
