const params = new URLSearchParams(window.location.search);
const modelId = params.get('model');
const model = Object.hasOwn(models, modelId) ? models[modelId] : null;

if (params.get('embedded') === '1' && window.parent !== window) {
    document.body.classList.add('embedded-experiment');
}
const byId = id => document.getElementById(id);

if (model) {
    startExperiment(model);
} else {
    byId('model-title').textContent = 'Experiment unavailable';
    byId('model-theory').textContent = 'Choose an experiment from the catalog.';
    byId('reading-heading').parentElement.hidden = true;
    byId('interactive-heading').parentElement.hidden = true;
    byId('interpretation-heading').parentElement.hidden = true;
}

function startExperiment(model) {
    document.title = model.title + ' | Lab Simulator';
    byId('model-title').textContent = model.title;
    byId('model-theory').textContent = model.theory;
    byId('model-equation').textContent = model.equation;
    byId('model-scope').textContent = model.scope;
    byId('model-task').textContent = model.task;

    for (const key of model.refs) {
        const [label, url] = references[key];
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = url;
        link.textContent = label;
        link.target = '_blank';
        link.rel = 'noopener';
        item.append(link);
        byId('model-references').append(item);
    }

    const form = byId('model-controls');
    const canvas = byId('model-chart');
    const controls = model.controls.map((spec, index) => {
        const label = document.createElement('label');
        const input = document.createElement(spec.values ? 'select' : 'input');
        input.id = 'control-' + index;
        label.htmlFor = input.id;
        label.textContent = spec.label;
        const reading = document.createElement('output');
        if (spec.values) {
            spec.values.forEach((name, number) => input.add(new Option(name, number)));
        } else {
            input.type = 'range';
            input.min = spec.min;
            input.max = spec.max;
            input.step = spec.step;
            input.defaultValue = spec.value;
            label.append(' ', reading);
        }
        form.append(label, input);
        return { input, reading, spec };
    });
    const reset = document.createElement('button');
    reset.type = 'reset';
    reset.textContent = 'Reset';
    form.append(reset);

    function update() {
        const values = controls.map(({input, reading, spec}) => {
            if (!spec.values) reading.textContent = input.value + (spec.unit ? ' ' + spec.unit : '');
            return Number(input.value);
        });
        const result = model.run(...values);
        byId('model-reading').textContent = result.readout;
        byId('model-explanation').textContent = explanations[modelId](...values);
        byId('model-key').replaceChildren(...result.series.map((series, index) => {
            const key = document.createElement('span');
            key.className = 'model-series model-series-' + index;
            key.textContent = series.label;
            return key;
        }));
        canvas.setAttribute('aria-label', result.yLabel + ' versus ' + result.xLabel + '. ' + result.readout);
        paintChart(canvas, result);
    }

    form.addEventListener('input', update);
    form.addEventListener('reset', () => requestAnimationFrame(update));
    if (typeof ResizeObserver === 'function') new ResizeObserver(update).observe(canvas);
    else window.addEventListener('resize', update);
    update();
}

function paintChart(canvas, model) {
    const {width, height} = canvas.getBoundingClientRect();
    if (width < 100 || height < 100) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    const [xmin, xmax] = model.x;
    const [ymin, ymax] = model.y;
    const left = 48;
    const right = width - 18;
    const top = 25;
    const bottom = height - 46;
    const x = value => left + (right-left)*(value-xmin)/(xmax-xmin);
    const y = value => bottom - (bottom-top)*(value-ymin)/(ymax-ymin);
    const tick = value => Number(value.toPrecision(3)).toString();
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#17211b';
    ctx.strokeStyle = '#dce1da';
    ctx.fillText(model.yLabel, 0, 13);
    for (let i=0; i<=4; i++) {
        const value = ymin + (ymax-ymin)*i/4;
        ctx.textAlign = 'right';
        ctx.fillText(tick(value), left-6, y(value)+4);
        ctx.beginPath();
        ctx.moveTo(left,y(value));
        ctx.lineTo(right,y(value));
        ctx.stroke();
    }
    ctx.textAlign = 'center';
    for (let i=0; i<=4; i++) {
        const value = xmin + (xmax-xmin)*i/4;
        ctx.fillText(tick(value),x(value),bottom+16);
    }
    ctx.fillText(model.xLabel,(left+right)/2,height-9);
    const colors = ['#1d6b52','#7853a0','#a15126'];
    model.series.forEach((series,index) => {
        ctx.strokeStyle = ctx.fillStyle = colors[index];
        ctx.lineWidth = 2;
        if (series.fn) {
            ctx.setLineDash(index ? [5,3] : []);
            ctx.beginPath();
            const samples = 240;
            for (let step=0; step<=samples; step++) {
                const value = xmin + (xmax-xmin)*step/samples;
                const px = x(value);
                const py = y(series.fn(value));
                if (step === 0) ctx.moveTo(px,py);
                else ctx.lineTo(px,py);
            }
            ctx.stroke();
            ctx.setLineDash([]);
        } else {
            for (const [a,b] of series.values) {
                ctx.beginPath();
                ctx.arc(x(a),y(b),4,0,2*Math.PI);
                ctx.fill();
            }
        }
    });
}
