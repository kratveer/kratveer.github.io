const references = {
    wineland: ['Wineland et al. (1998), Experimental Issues in Coherent Quantum-State Manipulation of Trapped Atomic Ions', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4898965/'],
    leibfried: ['Leibfried et al. (2003), Quantum dynamics of single trapped ions', 'https://doi.org/10.1103/RevModPhys.75.281'],
    wigner: ['Leibfried et al. (1996), Experimental Determination of the Motional Quantum State of a Trapped Atom', 'https://doi.org/10.1103/PhysRevLett.77.4281'],
    james: ['James, Quantum dynamics of cold trapped ions, with application to quantum computation', 'https://arxiv.org/abs/quant-ph/9702053'],
    kovalenko: ['Kovalenko et al. (2025), Quantum non-Gaussian coherences of an oscillating atom', 'https://doi.org/10.1103/5nxx-r97j'],
    tran: ['Tran et al. (2025), Coherent enhancement of collection of light from linear ion crystals', 'https://doi.org/10.1038/s41534-025-01058-1'],
    singh: ['Singh et al. (2025), Coherent Control of Photon Correlations in Trapped Ion Crystals', 'https://doi.org/10.1103/PhysRevLett.134.203602'],
    lehmberg: ['Lehmberg (1970), Spontaneous Emission from a Pair of Atoms', 'https://doi.org/10.1103/PhysRevA.2.889'],
    heating: ['James, The theory of heating of the quantum ground state of trapped ions', 'https://arxiv.org/abs/quant-ph/9804048'],
    nist: ['NIST Atomic Spectra Database, energy levels and transition data', 'https://www.nist.gov/pml/atomic-spectra-database'],
    squeezing: ['Quantum control of the motional states of trapped ions through fast switching of trapping potentials', 'https://doi.org/10.1088/1367-2630/15/2/023001']
};

const tau = 2 * Math.PI;
const radians = degrees => degrees * Math.PI / 180;
const slider = (label, min, max, step, value, unit = '') => ({label, min, max, step, value, unit});
const choice = (label, values) => ({label, values});
const line = (label, fn) => ({label, fn});
const points = (label, values) => ({label, values});
const plot = (xLabel, yLabel, x, y, series, readout) => ({xLabel, yLabel, x, y, series, readout});
const fx = (value, places = 2) => value.toFixed(places);
const ionMass = 39.96 * 1.66053906660e-27;
const coulomb = 8.9875517923e9 * (1.602176634e-19 ** 2);

function laguerre(n, x) {
    if (!n) return 1;
    let previous = 1;
    let current = 1 - x;
    for (let k = 2; k <= n; k++) {
        const next = ((2 * k - 1 - x) * current - (k - 1) * previous) / k;
        previous = current;
        current = next;
    }
    return current;
}

function dipoles(separation, angle) {
    const x = tau * separation;
    const m = Math.cos(radians(angle)) ** 2;
    const sin = Math.sin(x);
    const cos = Math.cos(x);
    return {
        decay: 1.5 * ((1-m)*sin/x + (1-3*m)*(cos/x**2-sin/x**3)),
        exchange: 0.75 * (-(1-m)*cos/x + (1-3*m)*(sin/x**2+cos/x**3))
    };
}

const models = {
    ramsey: {
        title: 'Ramsey interferometry',
        theory: 'The first ideal π/2 pulse prepares a superposition. A detuning accumulates phase during free evolution. The second pulse maps that phase onto the measured population.',
        equation: 'P = [1 + C cos(φ + 2πδt)] / 2',
        scope: 'C is a phenomenological Gaussian contrast envelope. Pulses are instantaneous and readout is ideal.',
        task: 'Increase the free-evolution time to see both the fringe shift and the reduction in contrast.',
        refs: ['wineland', 'kovalenko'],
        controls: [slider('Evolution time', 0, 40, 1, 10, 'ms'), slider('Detuning', -100, 100, 1, 20, 'Hz'), slider('1/e coherence time', 2, 50, 1, 20, 'ms'), slider('Readout phase', 0, 360, 5, 90, '°')],
        run(t, detuning, coherenceTime, phase = 90) {
            const contrast = Math.exp(-((t / coherenceTime) ** 2));
            const probability = angle => (1 + contrast * Math.cos(radians(angle) + tau * detuning * t / 1000))/2;
            return plot('Readout phase (°)', 'Excited-state probability', [0,360], [0,1],
                [line('Ramsey fringe', probability), points('Selected readout phase', [[phase, probability(phase)]])],
                'Contrast ' + fx(100 * contrast, 1) + '% · Excitation at selected phase ' + fx(100*probability(phase),1) + '%');
        }
    },
    wigner: {
        title: 'Fock states and Wigner functions',
        theory: 'The Wigner function describes a quantum state in phase space. A Fock state can give negative values. At the origin the sign tracks the parity of the phonon number.',
        equation: 'W(α) = (2/π)(−1)ⁿ exp(−2|α|²) Lₙ(4|α|²)',
        scope: 'The plot shows a horizontal slice through the rotationally symmetric Wigner function of a pure number state. Its integral along this slice is not the two-dimensional normalization.',
        task: 'Switch between even and odd phonon numbers and compare the value at the origin.',
        refs: ['wigner','leibfried'],
        controls: [slider('Phonon number', 0, 10, 1, 1), slider('Slice coordinate Im α', -2, 2, .1, 0)],
        run(n, slice = 0) {
            const parity = (-1) ** n;
            return plot('Phase-space coordinate Re α', 'Wigner function', [-4,4], [-0.7,0.7],
                [line('Fock-state slice', x => { const radiusSquared = x*x + slice*slice; return 2/Math.PI * parity * Math.exp(-2*radiusSquared) * laguerre(n,4*radiusSquared); })],
                'Parity ' + parity + ' · W(0) = ' + fx(2/Math.PI * parity, 3));
        }
    },
    squeezing: {
        title: 'Quantum squeezing',
        theory: 'Squeezing reduces noise in one oscillator quadrature and increases it in the conjugate quadrature. Rotating the measurement angle changes which variance is observed.',
        equation: 'V(φ)/V₀ = (2n̄+1)[e⁻²ʳ cos²(φ−θ) + e²ʳ sin²(φ−θ)]',
        scope: 'The model applies ideal squeezing to a thermal state. Thermal occupation multiplies both quadrature variances by 2n̄+1. Phase noise is omitted.',
        task: 'Rotate the squeezing axis and watch the minimum variance move along the plot.',
        refs: ['squeezing','leibfried'],
        controls: [slider('Squeezing', 0, 10, .1, 4, 'dB'), slider('Squeezing angle', 0, 180, 1, 35, '°'), slider('Initial thermal occupation', 0, 2, .05, 0)],
        run(db, angle, thermal = 0) {
            const low = 10 ** (-db / 10);
            const thermalFactor = 2*thermal+1;
            return plot('Measurement angle (°)', 'Variance / vacuum variance', [0,180], [0,Math.max(1.2,1.1*thermalFactor/low)],
                [line('Squeezed quadrature', phi => thermalFactor*(low*Math.cos(radians(phi-angle))**2 + Math.sin(radians(phi-angle))**2/low)), line('Vacuum', () => 1)],
                'Minimum variance ' + fx(low*thermalFactor,3) + ' × vacuum');
        }
    },
    crystal: {
        title: 'Ion crystal equilibrium',
        theory: 'Two equally charged ions settle where the inward harmonic trapping force balances their Coulomb repulsion. Tightening the axial confinement decreases their spacing.',
        equation: 'd = [2 kₑ e² / (mωz²)]¹ᐟ³',
        scope: 'This is the two-ion axial equilibrium for identical ions of the selected species in a harmonic potential. Radial motion and RF micromotion are outside this model.',
        task: 'Set the axial frequency and compare the selected equilibrium positions with the confinement sweep.',
        refs: ['james','leibfried'],
        controls: [slider('Axial frequency', 100, 1200, 10, 650, 'kHz'), choice('Ion species', ['⁴⁰Ca⁺','¹³⁸Ba⁺'])],
        run(freq, species = 0) {
            const mass = species ? ionMass*137.905/39.96 : ionMass;
            const spacing = f => 1e6 * Math.cbrt(2*coulomb/(mass*(tau*f*1000)**2));
            return plot('Axial frequency (kHz)', 'Axial position (µm)', [100,1200], [-spacing(100)*.55,spacing(100)*.55],
                [line('Left ion', f => -spacing(f)/2), line('Right ion', f => spacing(f)/2), points('Selected confinement', [[freq,-spacing(freq)/2],[freq,spacing(freq)/2]])],
                'Ion separation ' + fx(spacing(freq)) + ' µm');
        }
    },
    modes: {
        title: 'Collective normal modes',
        theory: 'In the center-of-mass mode the ions move together and the inter-ion spacing stays fixed to first order. In the stretch mode they move oppositely and the Coulomb interaction adds restoring force.',
        equation: 'fCOM = fz,  fstretch = √3 fz',
        scope: 'Two identical ions, small axial oscillations, and a harmonic trap. Displacements are normalized to the selected amplitude.',
        task: 'Switch modes and compare the relative phase of the ion trajectories.',
        refs: ['james','leibfried'],
        controls: [slider('Axial frequency', 100, 1200, 10, 650, 'kHz'), choice('Mode', ['Center of mass','Stretch']), slider('Initial phase', 0, 360, 5, 0, '°')],
        run(fz, mode, phase = 0) {
            const f = mode === 1 ? fz*Math.sqrt(3) : fz;
            const motion = t => Math.cos(tau*f*t/1000 + radians(phase));
            return plot('Time (µs)', 'Normalized displacement', [0,3000/f], [-1.15,1.15],
                [line('Ion 1', motion), line('Ion 2', t => (mode === 1 ? -1 : 1)*motion(t))], 'Mode frequency ' + fx(f,1) + ' kHz');
        }
    },
    zeeman: {
        title: 'Atomic structure and Zeeman splitting',
        theory: 'A weak magnetic field shifts the magnetic sublevels of an atomic level. Each selected calcium level has a ladder of magnetic projections. The plot shows the two outermost sublevels.',
        equation: 'ΔE/h = (μB/h) gJ mJ B',
        scope: 'This is the linear electronic Zeeman shift, using approximate Landé factors of 2 for 4S₁/₂ and 1.2 for 3D₅/₂. Intermediate sublevels and transition strengths are omitted.',
        task: 'Change the field and read off the separation between the two magnetic sublevels.',
        refs: ['nist','james'],
        controls: [slider('Magnetic field', 0, 10, .1, 3.6, 'G'), choice('Calcium level', ['4S₁/₂','3D₅/₂'])],
        run(field, level = 0) {
            const m = level ? 2.5 : .5;
            const g = level ? 1.2 : 2;
            const shift = b => 1.3996246*g*m*b;
            return plot('Magnetic field (G)', 'Frequency shift (MHz)', [0,10], [-shift(10)*1.08,shift(10)*1.08],
                [line('mJ = +' + m, shift), line('mJ = −' + m, b => -shift(b)), points('Selected field', [[field,shift(field)],[field,-shift(field)]])],
                'Outermost sublevel splitting ' + fx(2*shift(field),3) + ' MHz');
        }
    },
    rabi: {
        title: 'Carrier and sideband Rabi dynamics',
        theory: 'A resonant carrier pulse flips the internal state while preserving the phonon number. Red and blue sidebands remove or add one phonon, with strengths that depend on the initial number state.',
        equation: 'Pₑ(t) = (f/fₑff)² sin²(π fₑff t),  fₑff = √(f²+δ²),  fred ≈ η√n f₀,  fblue ≈ η√(n+1) f₀',
        scope: 'This uses the leading Lamb–Dicke approximation and a resolved two-level transition. Detuning is relative to the selected transition. Decoherence and excitation of other lines are omitted.',
        task: 'Set n = 0 and select the red sideband. Then choose blue to see the ground-state sideband asymmetry.',
        refs: ['wineland','leibfried'],
        controls: [choice('Drive', ['Carrier','Red sideband','Blue sideband']), slider('Initial phonon number',0,6,1,1), slider('Carrier frequency',5,35,1,15,'kHz'), slider('Lamb–Dicke parameter',.02,.12,.01,.07), slider('Detuning from selected transition',-20,20,.5,0,'kHz')],
        run(mode,n,carrier,eta,detuning = 0) {
            const f = [carrier, eta*Math.sqrt(n)*carrier, eta*Math.sqrt(n+1)*carrier][mode];
            const effective = Math.hypot(f,detuning);
            const amplitude = effective ? (f/effective)**2 : 0;
            return plot('Pulse duration (µs)', 'Excited-state probability', [0,1000], [0,1],
                [line('Excitation', t => amplitude*Math.sin(Math.PI*effective*t/1000)**2)], 'Oscillation frequency ' + fx(effective,3) + ' kHz · Peak ' + fx(100*amplitude,1) + '%');
        }
    },
    heating: {
        title: 'Motional heating and thermometry',
        theory: 'Noise near the trap secular frequency excites motion. A delay between cooling and readout increases the mean phonon number. The red-to-blue sideband strength ratio provides a thermometer for harmonic motion in the weak-excitation limit.',
        equation: 'dn̄/dt = H − γn̄,  Pred/Pblue ≈ n̄/(1+n̄)',
        scope: 'H is a constant heating rate and γ is an optional ideal cooling rate toward zero occupation in the absence of heating. First-order sideband couplings are assumed. The model omits pulse saturation and experimental detection noise.',
        task: 'Change the heating rate and wait time, then compare the predicted ratio with its value after cooling.',
        refs: ['heating','wineland'],
        controls: [slider('Initial mean phonon number',0,2,.05,.1), slider('Heating rate',0,25,.5,5,'phonons/s'), slider('Wait time',0,500,5,100,'ms'), slider('Cooling damping rate',0,20,.5,0,'1/s')],
        run(initial,rate,time,cooling = 0) {
            const n = t => cooling ? rate/cooling + (initial-rate/cooling)*Math.exp(-cooling*t/1000) : initial + rate*t/1000;
            return plot('Wait time (ms)', 'Mean phonon number', [0,500], [0, Math.max(1, initial*1.1, n(500)*1.1)],
                [line('Mean phonon number',n), points('Selected wait',[[time,n(time)]])],
                'n̄ = ' + fx(n(time)) + ' · Red/blue ratio ' + fx(n(time)/(1+n(time)),3));
        }
    },
    interference: {
        title: 'Multi-ion optical interference',
        theory: 'Light from distinct ions can interfere when the scattering is coherent. The propagation direction changes the relative phase between neighboring ions and therefore changes the directional intensity.',
        equation: 'I/Imax = |Σⱼ exp(i j (2π d sinθ / λ + φ))|² / N²',
        scope: 'Equally spaced point emitters with equal amplitudes and a configurable drive-phase step, observed in the far field. The plot shows the array factor alone.',
        task: 'Increase the spacing in wavelengths or the number of ions and compare the sidelobes.',
        refs: ['tran','singh'],
        controls: [slider('Number of ions',1,12,1,5), slider('Spacing d/λ',.2,5,.1,1.5), slider('Drive phase step per ion',-180,180,5,0,'°')],
        run(count,spacing,drive = 0) {
            const intensity = theta => {
                let real = 0;
                let imaginary = 0;
                const phase = tau*spacing*Math.sin(radians(theta)) + radians(drive);
                for (let ion=0; ion<count; ion++) {
                    real += Math.cos(ion*phase);
                    imaginary += Math.sin(ion*phase);
                }
                return (real*real + imaginary*imaginary)/count**2;
            };
            return plot('Angle from broadside (°)', 'Normalized intensity', [-90,90], [0,1.05],
                [line('Array factor',intensity)], count + ' emitters · d/λ = ' + fx(spacing,1));
        }
    },
    photons: {
        title: 'Photon correlations',
        theory: 'A Hanbury Brown–Twiss measurement uses two detectors and a coincidence histogram to estimate the normalized second-order correlation. Antibunching suppresses coincidences near zero delay. Thermal bunching enhances them.',
        equation: 'g²meas(τ) = 1 + ρ²[g²signal(τ) − 1]',
        scope: 'This uses illustrative exponential correlation curves and independent Poisson background. Finite coincidence bins average the underlying curve across each bin. Timetags, driven-ion Rabi ringing, detector dead time, and jitter are outside the model.',
        task: 'Compare the source types and increase the background to see the contrast wash out.',
        refs: ['singh','tran'],
        controls: [choice('Light source',['Antibunched emitter','Coherent light','Thermal light']),slider('Correlation time',2,30,1,10,'ns'),slider('Signal fraction',0,1,.05,.9), slider('Coincidence bin width',0,30,1,0,'ns')],
        run(source,decay,fraction,bin = 0) {
            const primitive = t => -Math.sign(t)*decay*Math.expm1(-Math.abs(t)/decay);
            const envelope = t => bin ? (primitive(t+bin/2)-primitive(t-bin/2))/bin : Math.exp(-Math.abs(t)/decay);
            const correlation = t => 1 + fraction**2 * (source-1)*envelope(t);
            return plot('Detector delay (ns)', 'g²(τ)', [-60,60], [0,2.05],
                [line('Observed correlation',correlation),line('Uncorrelated baseline',()=>1)], 'g²(0) = ' + fx(correlation(0),3));
        }
    },
    dipoles: {
        title: 'Dipole interactions and collective decay',
        theory: 'Two emitters coupled through the same electromagnetic field exchange excitations and can decay collectively. The symmetric and antisymmetric single-excitation states have rates Γ + Γ₁₂ and Γ − Γ₁₂.',
        equation: 'x = 2πr/λ, μ = cos α; Γ₁₂/Γ = 3/2[(1−μ²) sin x/x + (1−3μ²)(cos x/x²−sin x/x³)]',
        scope: 'Identical, fixed, parallel real dipoles in free space, within the ideal two-level Markov model. Directional photon detection is a separate observable.',
        task: 'Rotate the dipoles and change the separation. Compare the symmetric and antisymmetric curves with the independent-emitter decay rate of Γ.',
        refs: ['lehmberg','singh'],
        controls: [slider('Separation r/λ',.1,4,.01,.6),slider('Dipole angle to ion axis',0,90,1,90,'°'), choice('Plot',['Collective decay','Coherent exchange'])],
        run(distance,angle,observable = 0) {
            const at = dipoles(distance,angle);
            const symmetric = r => 1 + dipoles(r,angle).decay;
            const antisymmetric = r => 1 - dipoles(r,angle).decay;
            if (observable === 1) {
                const exchange = r => dipoles(r,angle).exchange;
                const minSeparation = .1;
                const x = tau*minSeparation;
                const m = Math.cos(radians(angle))**2;
                const bound = .75*((1-m)/x + Math.abs(1-3*m)*(1/x**2+1/x**3));
                return plot('Separation r/λ', 'Exchange / Γ', [minSeparation,4], [-bound,bound],
                    [line('Coherent exchange',exchange),points('Selected separation',[[distance,at.exchange]])], 'Ω₁₂/Γ = ' + fx(at.exchange,3));
            }
            return plot('Separation r/λ', 'Decay rate / Γ', [.1,4], [0,2.05],
                [line('Symmetric',symmetric),line('Antisymmetric',antisymmetric),points('Selected separation',[[distance,symmetric(distance)],[distance,antisymmetric(distance)]])],
                'Γ₁₂/Γ = ' + fx(at.decay,3) + ' · Exchange Ω₁₂/Γ = ' + fx(at.exchange,3));
        }
    }
};

const explanations = {
    ramsey(t, detuning, coherenceTime, phase) {
        const contrast = Math.exp(-((t/coherenceTime)**2));
        const drift = 360*detuning*t/1000;
        return `At ${t} ms, the detuning adds ${fx(drift,1)}° of phase, so the fringe shifts by ${fx(-drift,1)}°. With the readout at ${phase}°, the measured probability is ${fx(50*(1+contrast*Math.cos(radians(phase+drift))),1)}%. Reduce the detuning to zero to remove the phase shift while leaving the contrast envelope intact.`;
    },
    wigner(n, slice) {
        return `For n = ${n}, the state has ${n % 2 ? 'odd' : 'even'} parity. Its Wigner function at the origin is ${fx(2/Math.PI*(-1)**n,3)}. ${slice === 0 ? 'This slice crosses the origin at its center.' : 'This slice misses the origin, so its center no longer directly measures parity.'} Set Im α to zero and change n by one to flip the sign at the origin.`;
    },
    squeezing(db, angle, thermal) {
        const min = (2*thermal+1)*10**(-db/10);
        return `At ${angle}°, the noise is lowest at ${fx(min,3)} times the vacuum variance. It is ${min < 1 ? 'below' : min > 1 ? 'above' : 'at'} the vacuum level. Raising the initial thermal occupation raises both variances. Increasing the squeezing lowers the minimum and raises the maximum.`;
    },
    crystal(frequency, species) {
        const ratio = (2**(-2/3))*100;
        return `At ${frequency} kHz, the ${species ? 'barium' : 'calcium'} pair sits symmetrically about the trap center. Doubling the axial frequency leaves about ${fx(ratio,1)}% of the original spacing because d scales as f⁻²ᐟ³. At the same frequency, the heavier barium ions sit closer together because their restoring force is greater at a given displacement.`;
    },
    modes(frequency, mode, phase) {
        const effective = mode ? frequency*Math.sqrt(3) : frequency;
        return `At ${frequency} kHz axial confinement, the ${mode ? 'stretch' : 'center-of-mass'} mode oscillates at ${fx(effective,1)} kHz. The ions move ${mode ? 'in opposite directions, so their separation oscillates' : 'together, so their separation stays fixed to first order'}. The ${phase}° initial phase changes where the traces start without changing the frequency.`;
    },
    zeeman(field, level) {
        const factor = level ? 6 : 2;
        return `At ${field} G, the outermost sublevels are separated by ${fx(1.3996246*factor*field,3)} MHz. Doubling the field doubles the splitting in this model. Switching from 4S₁/₂ to 3D₅/₂ triples the outermost splitting because the range of mJ is wider despite the smaller Landé factor.`;
    },
    rabi(mode, n, carrier, eta, detuning) {
        const coupling = [carrier, eta*Math.sqrt(n)*carrier, eta*Math.sqrt(n+1)*carrier][mode];
        if (!coupling) return 'At n = 0, the red sideband cannot remove a phonon, so the excitation stays at zero. Switch to the blue sideband to allow the creation of one phonon.';
        return `The selected transition has an on-resonance coupling of ${fx(coupling,2)} kHz. With detuning set to ${detuning} kHz, the oscillation frequency becomes ${fx(Math.hypot(coupling,detuning),2)} kHz. Increasing the magnitude of detuning makes the oscillations faster and reduces the maximum excitation.`;
    },
    heating(initial, heat, time, cooling) {
        if (!cooling) return `During ${time} ms, a heating rate of ${heat} phonons/s adds ${fx(heat*time/1000)} phonons on average. The red sideband strengthens relative to the blue as n̄ increases. Turn on cooling to see the curve approach a steady value.`;
        const steady = heat/cooling;
        const change = steady > initial ? 'rises toward' : steady < initial ? 'falls toward' : 'stays at';
        return `Heating and cooling balance at n̄ = ${fx(steady)}. Starting at n̄ = ${fx(initial)}, the mean occupation ${change} that value with a time constant of ${fx(1000/cooling,0)} ms. The selected wait time is ${time} ms.`;
    },
    interference(count, spacing, drive) {
        if (count === 1) return 'With one emitter, the array factor is flat. Increase the ion count to see directional interference appear.';
        const argument = -drive/(360*spacing);
        const peak = Math.abs(argument)<=1 ? `The zero-order maximum is at ${fx(180*Math.asin(argument)/Math.PI,1)}°.` : 'The zero-order maximum lies outside the plotted angular range.';
        return `For ${count} equally spaced ions, a drive phase step of ${drive}° steers the interference pattern. ${peak} Increasing the ion count sharpens the maxima. Increasing d/λ can bring additional orders into view.`;
    },
    photons(source, decay, fraction, bin) {
        if (source === 1) return 'The coherent-light curve stays flat at g² = 1. Poisson background and bin averaging preserve that baseline in this model.';
        return `At ${fx(100*fraction,0)}% signal, background leaves ${fx(100*fraction**2,0)}% of the intrinsic correlation contrast before binning. ${bin ? `A ${bin} ns bin averages around each delay and softens the ${source === 0 ? 'dip' : 'peak'}.` : 'Zero bin width shows the underlying curve without averaging.'} A longer correlation time than the current ${decay} ns broadens the feature.`;
    },
    dipoles(separation, angle, observable) {
        const coupling = dipoles(separation, angle).decay;
        const comparison = Math.abs(coupling) < .0005 ? 'nearly equal' : coupling > 0 ? 'the symmetric state decays faster' : 'the antisymmetric state decays faster';
        return `At r/λ = ${fx(separation)} and ${angle}°, the two decay rates are ${fx(1+coupling,3)}Γ and ${fx(1-coupling,3)}Γ, so ${comparison === 'nearly equal' ? 'they are nearly equal' : comparison}. ${observable ? 'The exchange plot shows a frequency shift. Its sign and magnitude are governed by a different distance kernel from cross-decay.' : 'Switch to coherent exchange to compare the frequency shift with the decay-rate splitting.'}`;
    }
};
