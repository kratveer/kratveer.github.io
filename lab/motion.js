if (new URLSearchParams(window.location.search).get('embedded') === '1' && window.parent !== window) {
    document.body.classList.add('embedded-experiment');
}
const form = document.querySelector('#parameters');
const canvas = document.querySelector('#plot');
const context = canvas.getContext('2d');
const gap = document.querySelector('#gap');
const noise = document.querySelector('#noise');
const time = document.querySelector('#time');
const sequence = document.querySelector('#sequence');

function render() {
    const echo = sequence.value === 'echo';
    const rmsPhasePerMs = 2 * Math.PI * Number(gap.value) * Number(noise.value) / 1000;
    const rate = echo ? 0 : rmsPhasePerMs;
    const selected = Number(time.value);
    const coherence = t => Math.exp(-0.5 * (rate * t) ** 2);
    const lifetime = rate ? (Math.SQRT2 / rate).toFixed(2) + ' ms' : 'Infinite';
    document.querySelector('#gap-value').value = gap.value;
    document.querySelector('#noise-value').value = noise.value + ' Hz';
    document.querySelector('#time-value').value = selected.toFixed(2) + ' ms';
    document.querySelector('#lifetime').value = lifetime;
    document.querySelector('#coherence').value = (100 * coherence(selected)).toFixed(1) + '%';

    const phase = (rmsPhasePerMs * selected).toFixed(2);
    const withoutEcho = (100 * Math.exp(-0.5 * (rmsPhasePerMs * selected) ** 2)).toFixed(1);
    document.querySelector('#motion-explanation').textContent = echo
        ? 'At ' + selected.toFixed(2) + ' ms, free evolution would give ' + withoutEcho + '% coherence. The ideal midpoint echo cancels the quasi-static phase and restores 100% in this model. Noise that changes during a shot can still cause dephasing.'
        : 'At ' + selected.toFixed(2) + ' ms, the RMS relative phase is ' + phase + ' rad, giving ' + withoutEcho + '% coherence. Doubling the noise or Fock-state separation doubles the phase spread and halves the free-evolution coherence time when both are nonzero.';
    const { width, height } = canvas.getBoundingClientRect();
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.scale(pixelRatio, pixelRatio);
    const x = t => 35 + t / 20 * (width - 51);
    const y = c => 18 + (1 - c) * (height - 63);
    context.font = '12px sans-serif';
    context.fillStyle = '#17211b';
    context.strokeStyle = '#dce1da';
    for (const c of [0, 0.25, 0.5, 0.75, 1]) {
        context.beginPath();
        context.moveTo(x(0), y(c));
        context.lineTo(x(20), y(c));
        context.stroke();
        context.fillText(String(c), 1, y(c) + 4);
    }
    context.textAlign = 'center';
    for (const t of [0, 5, 10, 15, 20]) {
        context.fillText(String(t), x(t), height - 25);
    }
    context.fillText('Time (ms)', (x(0) + x(20)) / 2, height - 6);
    context.strokeStyle = '#1d6b52';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x(0), y(1));
    for (let point = 1; point <= 200; point++) {
        const t = point / 10;
        context.lineTo(x(t), y(coherence(t)));
    }
    context.stroke();
    context.fillStyle = '#1d6b52';
    context.beginPath();
    context.arc(x(selected), y(coherence(selected)), 4, 0, Math.PI * 2);
    context.fill();
}

form.addEventListener('input', render);
form.addEventListener('reset', () => requestAnimationFrame(render));
new ResizeObserver(render).observe(canvas);
render();
