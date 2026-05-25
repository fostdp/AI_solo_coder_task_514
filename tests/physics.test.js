const {
    HarmonicOscillator,
    CoupledOscillators,
    calculatePeriodFromData,
    calculateAmplitudeEnvelope,
    detectResonanceFrequency,
    measureBeatPeriod
} = require('../public/physics-core');

function assertApproximatelyEqual(actual, expected, tolerance, message = '') {
    const diff = Math.abs(actual - expected);
    if (diff > tolerance) {
        throw new Error(`Assertion failed: ${message}\nExpected ${expected}, got ${actual}\nDifference: ${diff}`);
    }
}

function assertTrue(condition, message = '') {
    if (!condition) {
        throw new Error(`Assertion failed: ${message}`);
    }
}

function runTest(name, testFn) {
    try {
        testFn();
        console.log(`✅ PASS: ${name}`);
        return true;
    } catch (error) {
        console.log(`❌ FAIL: ${name}`);
        console.log(`   ${error.message}`);
        return false;
    }
}

function runTests() {
    console.log('\n' + '='.repeat(60));
    console.log('🧪 简谐振动物理引擎测试套件');
    console.log('='.repeat(60) + '\n');

    let passed = 0;
    let total = 0;

    console.log('📐 【测试组1】胡克定律验证');
    console.log('-'.repeat(40));
    
    total++;
    if (runTest('胡克定律：F = -kx (正位移)', () => {
        const osc = new HarmonicOscillator(50, 1);
        osc.position = 0.1;
        const force = osc.getHookeForce();
        assertApproximatelyEqual(force, -5, 0.001, 'x=0.1m时力应为-5N');
    })) passed++;

    total++;
    if (runTest('胡克定律：F = -kx (负位移)', () => {
        const osc = new HarmonicOscillator(50, 1);
        osc.position = -0.2;
        const force = osc.getHookeForce();
        assertApproximatelyEqual(force, 10, 0.001, 'x=-0.2m时力应为10N');
    })) passed++;

    total++;
    if (runTest('胡克定律：比例关系', () => {
        const osc = new HarmonicOscillator(50, 1);
        for (let x of [0.05, 0.1, 0.15, 0.2]) {
            const force = osc.getHookeForce(x);
            assertApproximatelyEqual(force, -50 * x, 0.001, `x=${x}m时F=-kx`);
        }
    })) passed++;

    console.log('\n⏱️  【测试组2】简谐振动周期计算');
    console.log('-'.repeat(40));

    total++;
    if (runTest('理论周期计算公式 T = 2π√(m/k)', () => {
        const osc = new HarmonicOscillator(50, 1);
        const expected = 2 * Math.PI * Math.sqrt(1 / 50);
        assertApproximatelyEqual(osc.period, expected, 0.001, '周期公式计算');
    })) passed++;

    total++;
    if (runTest('不同k值下的周期验证', () => {
        const testCases = [
            { k: 10, m: 1, expected: 2 * Math.PI * Math.sqrt(0.1) },
            { k: 50, m: 1, expected: 2 * Math.PI * Math.sqrt(0.02) },
            { k: 100, m: 1, expected: 2 * Math.PI * Math.sqrt(0.01) }
        ];
        for (let tc of testCases) {
            const osc = new HarmonicOscillator(tc.k, tc.m);
            assertApproximatelyEqual(osc.period, tc.expected, 0.001, 
                `k=${tc.k}N/m时周期计算`);
        }
    })) passed++;

    total++;
    if (runTest('不同质量下的周期验证', () => {
        const testCases = [
            { k: 50, m: 0.5, expected: 2 * Math.PI * Math.sqrt(0.5 / 50) },
            { k: 50, m: 1, expected: 2 * Math.PI * Math.sqrt(1 / 50) },
            { k: 50, m: 2, expected: 2 * Math.PI * Math.sqrt(2 / 50) }
        ];
        for (let tc of testCases) {
            const osc = new HarmonicOscillator(tc.k, tc.m);
            assertApproximatelyEqual(osc.period, tc.expected, 0.001, 
                `m=${tc.m}kg时周期计算`);
        }
    })) passed++;

    total++;
    if (runTest('从模拟数据计算周期', () => {
        const osc = new HarmonicOscillator(50, 1, 0);
        osc.reset(0.1, 0);
        const data = osc.simulate(5, 0.001);
        const measuredPeriod = calculatePeriodFromData(data);
        assertApproximatelyEqual(measuredPeriod, osc.period, 0.01, 
            `模拟周期=${measuredPeriod.toFixed(4)}, 理论周期=${osc.period.toFixed(4)}`);
    })) passed++;

    console.log('\n🔋 【测试组3】能量守恒验证');
    console.log('-'.repeat(40));

    total++;
    if (runTest('无阻尼简谐振动能量守恒', () => {
        const osc = new HarmonicOscillator(50, 1, 0);
        osc.reset(0.1, 0);
        const initialEnergy = osc.getEnergy().total;
        
        const data = osc.simulate(10, 0.01);
        const finalEnergy = osc.getEnergy().total;
        
        assertApproximatelyEqual(finalEnergy, initialEnergy, 0.001,
            `初始能量=${initialEnergy.toFixed(4)}, 最终能量=${finalEnergy.toFixed(4)}`);
    })) passed++;

    total++;
    if (runTest('动能势能相互转化', () => {
        const osc = new HarmonicOscillator(50, 1, 0);
        osc.reset(0.1, 0);
        
        let maxKinetic = 0;
        let maxPotential = 0;
        
        for (let i = 0; i < 1000; i++) {
            osc.step(0.01);
            const energy = osc.getEnergy();
            maxKinetic = Math.max(maxKinetic, energy.kinetic);
            maxPotential = Math.max(maxPotential, energy.potential);
        }
        
        assertApproximatelyEqual(maxKinetic, maxPotential, 0.001,
            `最大动能=${maxKinetic.toFixed(4)}, 最大势能=${maxPotential.toFixed(4)}`);
    })) passed++;

    console.log('\n🌊 【测试组4】阻尼衰减曲线');
    console.log('-'.repeat(40));

    total++;
    if (runTest('阻尼振动振幅指数衰减', () => {
        const gamma = 0.1;
        const osc = new HarmonicOscillator(50, 1, gamma);
        osc.reset(0.1, 0);
        const data = osc.simulate(20, 0.01);
        const envelope = calculateAmplitudeEnvelope(data, 50);
        
        const envelopePoints = envelope.filter((_, i) => i % 100 === 0);
        
        for (let i = 1; i < envelopePoints.length; i++) {
            assertTrue(envelopePoints[i].amplitude <= envelopePoints[i - 1].amplitude * 1.01,
                `t=${envelopePoints[i].time.toFixed(1)}s振幅应衰减`);
        }
        
        assertTrue(envelope[envelope.length - 1].amplitude < envelope[0].amplitude * 0.5,
            '阻尼振动20秒后振幅应衰减到一半以下');
    })) passed++;

    total++;
    if (runTest('阻尼越大衰减越快', () => {
        const gammas = [0.05, 0.1, 0.2];
        const amplitudes = [];
        
        for (let gamma of gammas) {
            const osc = new HarmonicOscillator(50, 1, gamma);
            osc.reset(0.1, 0);
            osc.simulate(10, 0.01);
            amplitudes.push(Math.abs(osc.position));
        }
        
        for (let i = 1; i < amplitudes.length; i++) {
            assertTrue(amplitudes[i] < amplitudes[i - 1],
                `阻尼${gammas[i]} > ${gammas[i-1]}, 振幅应更小`);
        }
    })) passed++;

    total++;
    if (runTest('临界阻尼不发生振荡', () => {
        const k = 50;
        const m = 1;
        const gamma_critical = 1;
        
        const osc = new HarmonicOscillator(k, m, gamma_critical);
        osc.reset(0.1, 0);
        const data = osc.simulate(5, 0.01);
        
        let crossesZero = 0;
        for (let i = 1; i < data.length; i++) {
            if (data[i - 1].position * data[i].position < 0) {
                crossesZero++;
            }
        }
        
        assertTrue(crossesZero <= 1,
            `临界阻尼时过零次数应<=1, 实际=${crossesZero}`);
    })) passed++;

    console.log('\n🎯 【测试组5】共振频率检测');
    console.log('-'.repeat(40));

    total++;
    if (runTest('共振频率接近固有频率', () => {
        const k = 50;
        const m = 1;
        const gamma = 0.05;
        const osc = new HarmonicOscillator(k, m, gamma);
        const natFreq = osc.naturalFreq;
        
        const freqRange = [];
        for (let f = natFreq - 0.5; f <= natFreq + 0.5; f += 0.02) {
            freqRange.push(f);
        }
        
        const result = detectResonanceFrequency(k, m, gamma, freqRange, 0.05, 15);
        
        assertApproximatelyEqual(result.resonanceFrequency, natFreq, 0.05,
            `共振频率=${result.resonanceFrequency.toFixed(4)}, 固有频率=${natFreq.toFixed(4)}`);
    })) passed++;

    total++;
    if (runTest('共振曲线单峰性', () => {
        const k = 50;
        const m = 1;
        const gamma = 0.05;
        const natFreq = Math.sqrt(k / m) / (2 * Math.PI);
        
        const freqRange = [];
        for (let f = natFreq - 1; f <= natFreq + 1; f += 0.05) {
            freqRange.push(f);
        }
        
        const result = detectResonanceFrequency(k, m, gamma, freqRange, 0.05, 10);
        const amplitudes = result.spectrum.map(r => r.amplitude);
        
        let peakCount = 0;
        for (let i = 1; i < amplitudes.length - 1; i++) {
            if (amplitudes[i] > amplitudes[i - 1] && amplitudes[i] > amplitudes[i + 1]) {
                peakCount++;
            }
        }
        
        assertTrue(peakCount === 1,
            `共振曲线应有单峰，实际${peakCount}个峰`);
    })) passed++;

    total++;
    if (runTest('阻尼越小共振峰越高', () => {
        const k = 50;
        const m = 1;
        const gammas = [0.02, 0.05, 0.1];
        const natFreq = Math.sqrt(k / m) / (2 * Math.PI);
        
        const freqRange = [];
        for (let f = natFreq - 0.3; f <= natFreq + 0.3; f += 0.02) {
            freqRange.push(f);
        }
        
        const peakAmplitudes = [];
        for (let gamma of gammas) {
            const result = detectResonanceFrequency(k, m, gamma, freqRange, 0.05, 10);
            peakAmplitudes.push(result.maxAmplitude);
        }
        
        for (let i = 1; i < peakAmplitudes.length; i++) {
            assertTrue(peakAmplitudes[i] < peakAmplitudes[i - 1],
                `阻尼增大时共振峰应降低: ${peakAmplitudes.join(' → ')}`);
        }
    })) passed++;

    console.log('\n🔗 【测试组6】耦合同步与拍频现象');
    console.log('-'.repeat(40));

    total++;
    if (runTest('耦合振子理论拍频计算', () => {
        const coupled = new CoupledOscillators(50, 5, 1);
        const omega1 = Math.sqrt(50 / 1);
        const omega2 = Math.sqrt((50 + 10) / 1);
        const expectedBeatFreq = Math.abs(omega2 - omega1) / (2 * Math.PI);
        
        assertApproximatelyEqual(coupled.beatFreq, expectedBeatFreq, 0.001,
            `拍频计算: 理论=${expectedBeatFreq.toFixed(4)}Hz, 实测=${coupled.beatFreq.toFixed(4)}Hz`);
    })) passed++;

    total++;
    if (runTest('耦合劲度系数越大拍频越高', () => {
        const k2Values = [2, 5, 10];
        const beatFreqs = [];
        
        for (let k2 of k2Values) {
            const coupled = new CoupledOscillators(50, k2, 1);
            beatFreqs.push(coupled.beatFreq);
        }
        
        for (let i = 1; i < beatFreqs.length; i++) {
            assertTrue(beatFreqs[i] > beatFreqs[i - 1],
                `k2增大时拍频应增加: ${beatFreqs.map(f => f.toFixed(3)).join(' → ')}`);
        }
    })) passed++;

    total++;
    if (runTest('从模拟数据测量拍频', () => {
        const coupled = new CoupledOscillators(50, 3, 1);
        coupled.damping = 0;
        coupled.reset(0.1, 0, 0, 0);
        const data = coupled.simulate(20, 0.01);
        
        const measuredBeatPeriod = measureBeatPeriod(data);
        const expectedBeatPeriod = coupled.beatPeriod;
        
        if (measuredBeatPeriod) {
            assertApproximatelyEqual(measuredBeatPeriod, expectedBeatPeriod, 0.5,
                `拍周期: 理论=${expectedBeatPeriod.toFixed(2)}s, 实测=${measuredBeatPeriod.toFixed(2)}s`);
        }
    })) passed++;

    total++;
    if (runTest('能量在耦合振子间周期性传递', () => {
        const coupled = new CoupledOscillators(50, 3, 1);
        coupled.damping = 0;
        coupled.reset(0.1, 0, 0, 0);
        
        const data = coupled.simulate(10, 0.01);
        
        let x1max = 0, x2max = 0;
        let x1min = Infinity, x2min = Infinity;
        
        for (let d of data) {
            x1max = Math.max(x1max, Math.abs(d.x1));
            x2max = Math.max(x2max, Math.abs(d.x2));
            x1min = Math.min(x1min, Math.abs(d.x1));
            x2min = Math.min(x2min, Math.abs(d.x2));
        }
        
        assertTrue(x2max > 0.05,
            `能量应从振子1传递到振子2, 振子2最大振幅=${x2max.toFixed(4)}`);
        assertTrue(x1min < 0.05,
            `振子1振幅应能接近0, 最小振幅=${x1min.toFixed(4)}`);
    })) passed++;

    total++;
    if (runTest('同相振动模式', () => {
        const coupled = new CoupledOscillators(50, 5, 1);
        coupled.damping = 0;
        coupled.reset(0.1, 0, 0.1, 0);
        const data = coupled.simulate(5, 0.01);
        
        for (let i = 0; i < data.length; i += 10) {
            assertApproximatelyEqual(data[i].x1, data[i].x2, 0.01,
                `t=${data[i].time.toFixed(1)}s同相振动位移应近似相等`);
        }
    })) passed++;

    total++;
    if (runTest('反相振动模式', () => {
        const coupled = new CoupledOscillators(50, 5, 1);
        coupled.damping = 0;
        coupled.reset(0.1, 0, -0.1, 0);
        const data = coupled.simulate(5, 0.01);
        
        for (let i = 0; i < data.length; i += 10) {
            assertApproximatelyEqual(data[i].x1, -data[i].x2, 0.01,
                `t=${data[i].time.toFixed(1)}s反相振动位移应大小相等符号相反`);
        }
    })) passed++;

    console.log('\n📊 【测试组7】波形绘制数据完整性');
    console.log('-'.repeat(40));

    total++;
    if (runTest('模拟数据时间戳单调递增', () => {
        const osc = new HarmonicOscillator(50, 1);
        osc.reset(0.1, 0);
        const data = osc.simulate(10, 0.01);
        
        for (let i = 1; i < data.length; i++) {
            assertTrue(data[i].time > data[i - 1].time,
                `时间戳应单调递增`);
        }
    })) passed++;

    total++;
    if (runTest('模拟数据时间步长一致性', () => {
        const dt = 0.01;
        const osc = new HarmonicOscillator(50, 1);
        osc.reset(0.1, 0);
        const data = osc.simulate(10, dt);
        
        for (let i = 1; i < data.length; i++) {
            const step = data[i].time - data[i - 1].time;
            assertApproximatelyEqual(step, dt, 0.0001,
                `时间步长应一致`);
        }
    })) passed++;

    console.log('\n' + '='.repeat(60));
    console.log(`📈 测试结果: ${passed}/${total} 通过`);
    
    if (passed === total) {
        console.log('🎉 所有测试通过！');
    } else {
        console.log(`⚠️  ${total - passed} 个测试失败`);
    }
    console.log('='.repeat(60) + '\n');
    
    return passed === total;
}

if (require.main === module) {
    runTests();
}

module.exports = { runTests, assertApproximatelyEqual, assertTrue };
