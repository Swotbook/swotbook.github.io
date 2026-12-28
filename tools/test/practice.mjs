/* Quick practice's marking: does it say the right thing about what's typed? Run by tools/check.mjs */
import '../nodom.mjs';
const P = await import('../../js/practice.js'), {X, V, Q, E, L, P:ch, C, rng} = await import('../../js/gen.js');
let n = 0, bad = 0; const R = rng(5);
const t = (k, a, typed, want, say) => { n++; const q = {k, a:[].concat(a), ...(typed.q || {})}, x = typed.x || [].concat(typed), r = P.mark(q, x); const ok = r.st === want && (say === undefined || (say instanceof RegExp ? say.test(r.say) : r.say === say)); if (!ok) { bad++; console.log('WRONG', JSON.stringify(x), '→', r.st, '|', r.say, '| wanted', want, say ?? ''); } };
const ma = (a, x, w, s) => t('ma', a, x, w, s), ph = (a, x, w, s) => t('ph', a, x, w, s);
/* exact */
const h = X('3/2', 'x =');
for (const s of ['3/2', '1.5', 'x = 3/2', 'x=1.5', '1 1/2', '1½', '6/4', '(3)/(2)', ' 1.50 ', '3 / 2']) ma(h, s, 'right');
ma(h, '-3/2', 'wrong', 'Right size, wrong sign.'); ma(h, '2', 'wrong'); ma(h, '', 'blank'); ma(h, 'abc', 'what'); ma(h, '3/', 'what'); ma(h, '3//2', 'what'); ma(h, '1/0', 'what', /can’t be worked out/);
ma(X('1/3'), '0.333', 'near', /rounded/); ma(X('1/3'), '.33', 'near'); ma(X('1/3'), '0.3', 'wrong'); ma(X('2√3'), '3.46', 'near'); ma(X('2√3'), '2√3', 'right'); ma(X('2√3'), '2sqrt3', 'right'); ma(X('2√3'), '2 sqrt(3)', 'right'); ma(X('2√3'), '√12', 'right'); ma(X('2√3'), '6/√3', 'right'); ma(X('9'), '√81', 'near', /still something/); ma(X('1/100'), '1000^(-2/3)', 'near'); ma(X('1/100'), '0.01', 'right'); ma(X('1/100'), '1/10^2', 'right');
ma(X('√e'), 'e^(1/2)', 'right'); ma(X('(1 + ln 5)/2'), '(1+ln5)/2', 'right'); ma(X('(1 + ln 5)/2'), '1/2+ln(5)/2', 'right'); ma(X('(1 + ln 5)/2'), '1.30', 'near'); ma(X('ln 5'), 'log(5)/log(e)', 'near'); ma(X('2π'), '2pi', 'right'); ma(X('2π'), '2π', 'right'); ma(X('−1/4'), '-0.25', 'right'); ma(X('−1/4'), '−¼', 'right');
ma(X('1000'), '1,000', 'right'); ma(X('1000'), '1 000', 'right'); ma(X('36'), '9x4', 'right'); ma(X('250', '', 'm', {u:'m'}), '250 m', 'right'); ma(X('250', '', {u:'m'}), '0.25 km', 'right');
for (const s of ['2root3', '2 root 3', 'root 12', 'root(12)', 'square root of 12']) ma(X('2√3'), s, 'right'); ma(X('2'), 'cube root of 8', 'near', /still something to work out/); ma(X('2√3'), 'root 13', 'wrong');
/* rounded */
const v = V(10.9513, 'BC =', 'cm');
for (const s of ['11.0', '10.95', '10.9513', '11', '11.0 cm', '110 mm', '0.11m', 'BC = 11.0cm', '10.951']) ma(v, s, 'right');
ma(V(10.73, '', 'cm'), '11', 'near', 'Give it to 3 significant figures.'); ma(V(10.73, '', 'cm'), '10.7', 'right'); ma(V(10.73, '', 'cm'), '10.9', 'near', /Very close/); ma(V(10.73, '', 'cm'), '12', 'wrong'); ma(V(10.73, '', 'cm'), '10.7 s', 'what', /Give it in cm/);
ma(V(41.4096, 'θ =', '°', {dp:1}), '41.4', 'right'); ma(V(41.4096, 'θ =', '°', {dp:1}), '41.4°', 'right'); ma(V(41.4096, '', '°', {dp:1}), '41.4 degrees', 'right'); ma(V(41.4096, '', '°', {dp:1}), '41', 'near', 'Give it to 1 decimal place.'); ma(V(41.4096, '', '°', {dp:1}), '138.6', 'wrong'); ma(V(-2.5099, 'x ='), '-2.51', 'right'); ma(V(-2.5099, 'x ='), 'ln(11)/ln(5)-4', 'right'); ma(V(.05234), '0.0523', 'right'); ma(V(.05234), '.052', 'near'); ma(V(1.3793, '', '', {dp:4}), '1.3793', 'right'); ma(V(1.3793, '', '', {dp:4}), '1.379', 'near', 'Give it to 4 decimal places.'); ma(V(1234.4), '1230', 'right'); ma(V(1234.4), '1200', 'near'); ma(V(1234.4), '1,234', 'right');
ma(V(407.14, '', '', {dp:0}), '407', 'right'); ma(V(407.6, '', '', {dp:0}), '407', 'near'); ma(V(407.6, '', '', {dp:0}), '410', 'near', 'Give it to the nearest whole number.');
/* science */
const w = Q(17432, '', 'W');
for (const s of ['17400', '17400 W', '17.4 kW', '17,400', '1.74 × 10^4', '1.74x10^4', '1.74 x 10⁴', '1.74e4', '1.74E4W', '17432', '17000', '0.0174 MW', '17.4kW', '17500', '1.7e4']) ph(w, s, 'right');
ph(w, '17.4', 'wrong', /factor of 1,000/); ph(w, '20000', 'near', /2 significant/); ph(w, '17800', 'near', /Very close/); ph(w, '-17400', 'wrong', 'Right size, wrong sign.'); ph(w, '17400 J', 'what', /Give it in W/); ph(w, '17400 volts', 'what');
const l = Q(4.86e-7, 'λ =', 'm');
for (const s of ['4.86e-7', '4.86 x 10^-7', '4.86 x 10-7', '486 nm', '0.486 μm', '0.486um', '4.9 × 10⁻⁷ m', '4.86*10^-7', '4.86×10^(−7)', '.000000486']) ph(l, s, 'right');
ph(l, '4.86e-9', 'wrong', /factor of 100\b/); ph(l, '4.86e7', 'wrong', /10¹⁴/);
for (const [u, L_] of [['m s⁻¹', ['m/s', 'ms-1', 'm s^-1', 'ms⁻¹', 'metres per second', 'm s-1', 'm.s^-1']], ['kg m⁻³', ['kg/m^3', 'kgm-3', 'kg m^-3']], ['J kg⁻¹ K⁻¹', ['J/kg/K', 'J/(kg K)', 'J kg^-1 K^-1', 'Jkg-1K-1']], ['N C⁻¹', ['N/C', 'NC-1']], ['rad s⁻¹', ['rad/s', 'rads-1']], ['Ω', ['ohms', 'ohm', 'Ω', 'Ω']], ['%', ['%', 'percent', 'per cent']], ['eV', ['eV', 'ev']], ['kg m s⁻¹', ['kgms-1', 'kg m/s']], ['minutes', ['min', 'mins', 'minutes']], ['mol dm⁻³', ['mol/dm3', 'moldm-3', 'mol dm^-3']], ['kJ mol⁻¹', ['kJ/mol', 'kJmol-1', 'kj/mol']], ['μm', ['um', 'μm', 'µm']], ['m²', ['m2', 'm^2']], ['cm³', ['cm3', 'cm^3']], ['°C', ['°C']], ['N m', ['Nm']]]) for (const x of L_) { ph(Q(5.2, '', u), '5.2 ' + x, 'right'); ph(Q(5.2, '', u), '5.2' + x, 'right'); }
ph(Q(5.2, '', 'm s⁻¹'), '520 cm/s', 'right'); ph(Q(5.2, '', 'm s⁻¹'), '0.0052 km/s', 'right'); ph(Q(.0025, '', 'm³'), '2500 cm3', 'right'); ph(Q(2.5, '', 'dm³'), '2500 cm³', 'right'); ph(Q(60.2, '', 'kJ mol⁻¹'), '60200 J/mol', 'right'); ph(Q(120, '', 's'), '2 min', 'right'); ph(Q(7200, '', 's'), '2 h', 'right'); ph(Q(1, '', 'eV'), '1 eV', 'right'); ph(Q(3e-3, '', 'A'), '3.0 mA', 'right'); ph(Q(48.8, '', '%'), '0.488', 'wrong', /fraction/); ph(Q(48.8, '', '%'), '49%', 'right');
ph(Q(.205, 'I =', 'A'), '4.5/22', 'right'); ph(Q(.205, 'I =', 'A'), '.2', 'near'); ph(Q(9.81), '9.8', 'right'); ph(Q(9.81), '10', 'near'); ph(X('3', 'Order'), '3', 'right'); ph(X('−2', 'Oxidation state'), '-2', 'right'); ph(X('2'), '+2', 'right'); ph(Q(6.02e23), '6.02e23', 'right'); ph(Q(6.02e23), '6x10^23', 'right'); ph(Q(6.4e23), '6x10^23', 'near'); ph(Q(5.2, '', 'V'), '5.2 v', 'right'); ph(Q(5.2, '', 'mV'), '5.2 MV', 'wrong');
/* expressions */
const e = E('6x² − 5', 'dy/dx =');
for (const s of ['6x^2-5', '6x²−5', '-5+6x^2', '6x*x-5', 'dy/dx = 6x^2 - 5', '6X^2 - 5', '(12x^2-10)/2']) ma(e, s, 'right');
ma(e, '6x^2+5', 'wrong'); ma(e, '5-6x^2', 'wrong', /signs/); ma(e, '6x2-5', 'wrong'); ma(e, '6y^2-5', 'what'); ma(e, '6x^', 'what'); ma(e, '', 'blank');
const ig = E('x³/3 + x² + x', '', {c:true});
ma(ig, 'x^3/3+x^2+x+c', 'right'); ma(ig, 'x^3/3+x^2+x', 'near', /Add \+ c/); ma(ig, '(x+1)^3/3 + c', 'near', /multiply it out/); ma(ig, 'x^3/3+x^2+x+C', 'right'); ma(ig, 'x^3+x^2+x+c', 'wrong'); ma(ig, 'c', 'what'); ma(X('5/2'), '2½', 'right'); ma(X('5/2'), '-2½', 'wrong'); ma(X('−5/2'), '-2½', 'right');
ma(E('(1/3)ln|3x + 1|', '', {c:true}), '1/3 ln(3x+1) + c', 'right'); ma(E('(1/3)ln|3x + 1|', '', {c:true}), 'ln|3x+1|/3+c', 'right'); ma(E('(1/3)ln|3x + 1|', '', {c:true}), '1/3 ln|x + 1/3| + c', 'right');
ma(E('15(3x + 1)⁴'), '15(3x+1)^4', 'right'); ma(E('x² − 5x + 12', 'y ='), '(x-3)^2+(x-3)+6', 'near'); ma(E('4x² + 4x − 7'), '(4x^3-12x^2-23x+28)/(x-4)', 'near'); ma(E('2x cos x − x² sin x'), '2xcosx - x^2 sinx', 'right'); ma(E('2e^(2x)'), '2e^2x', 'wrong'); ma(E('2e^(2x)'), '2e^(2x)', 'right');
/* lists */
const L2 = L(['2', '−3']);
for (const s of ['2, -3', '-3, 2', 'x = 2 or x = -3', 'x=2, x=-3', '2 and −3', '2;-3', '2,-3,', '2, -3, 2']) ma(L2, s, 'right');
ma(L2, '2', 'near', /there’s another/); ma(L2, '2, 3', 'wrong', /2 is right/); ma(L2, '4, 5', 'wrong'); ma(L2, '', 'blank'); ma(L2, '2, ,', 'near'); ma(L2, '2, q', 'what');
ma(L(['√5', '−√5'], 'k ='), '±√5', 'right'); ma(L(['√5', '−√5'], 'k ='), 'k = ±√5', 'right'); ma(L(['1 + √5', '1 − √5']), '1±√5', 'right'); ma(L(['1 + √5', '1 − √5']), '1 +- sqrt5', 'right'); ma(L(['1 + √5', '1 − √5']), '3.24, -1.24', 'near', /rounded/);
ma(L([30, 150], 'x =', {dp:1, u:'°'}), '30°, 150°', 'right'); ma(L([30, 150], 'x =', {dp:1, u:'°'}), '30', 'near'); ma(L([30, 150], 'x =', {dp:1, u:'°'}), '30, 210', 'wrong', /30.* is right/); ma(L([20.7, 159.3], 'x =', {dp:1, u:'°'}), '20.7 and 159.3 degrees', 'right'); ma(L(['π/6', '5π/6']), 'π/6, 5π/6', 'right'); ma(L(['π/6', '5π/6']), 'pi/6 , 5pi/6', 'right'); ma(L(['π/6', '5π/6']), '0.524, 2.62', 'near');
/* choices and several boxes */
const pb = {t:'p', o:['a', 'b', 'c'], v:1, s:'b', l:'Which?'};
ma(pb, {x:[1]}, 'right'); ma(pb, {x:[0]}, 'wrong'); ma(pb, {x:[null]}, 'blank', 'Choose an answer first.');
ma([X('2', 'a ='), X('5', 'b =')], ['2', '5'], 'right'); ma([X('2', 'a ='), X('5', 'b =')], ['2', ''], 'blank', /another part/); ma([X('2', 'a ='), X('5', 'b =')], ['2', '-5'], 'wrong', 'b: right size, wrong sign.');
t('ma', [X('2', 'a ='), X('5', 'b =')], {x:['5', '2'], q:{t:[[[5, 2], 'They’re the other way round.']]}}, 'wrong', 'They’re the other way round.');
t('ma', [X('4', 'x₁ ='), X('−3', 'y₁ ='), X('−3', 'x₂ ='), X('4', 'y₂ =')], {x:['-3', '4', '4', '-3'], q:{any:2}}, 'right'); t('ma', [X('4', 'x₁ ='), X('−3', 'y₁ ='), X('1', 'x₂ ='), X('6', 'y₂ =')], {x:['1', '6', '4', '3'], q:{any:2}}, 'wrong');
ma([X('3', 'k ='), pb], {x:['3', null]}, 'blank', /Choose one/);
t('ma', X('3', 'x ='), {x:['3, -5'], q:{t:[[L(['3', '−5']), 'No log of a negative.']]}}, 'wrong', 'No log of a negative.'); ma(X('3', 'x ='), '3, -5', 'what', 'There’s only one answer here.'); ma(X('31', 'n ='), '30', 'wrong'); ma(X('−2', ',', {u:')'}), '-2', 'right'); ma(X('−2', ',', {u:')'}), '-2)', 'right'); ma(X('−2', ',', {u:')'}), '(-2)', 'right'); ma(X('−2', ',', {u:')'}), '-2 cm', 'right');
ph(Q(.857, '', ': 1'), '0.857 : 1', 'right'); ph(Q(.857, '', ': 1'), '0.857:1', 'right'); ph(Q(.857, '', ': 1'), '.86', 'right'); ma(V(.02, '', 's', {dp:2}), '0.04', 'wrong');
t('ma', L(['0', '180', '60'], 'x =', {u:'°'}), {x:['60'], q:{t:[[L(['60']), 'Don’t divide by sin x.']]}}, 'near', 'Don’t divide by sin x.');
t('ph', Q(8.1e6), {x:['8202600'], q:{t:[[Q(8202600), 'The other wavelength.']]}}, 'wrong', 'The other wavelength.'); t('ph', Q(100), {x:['50'], q:{t:[[Q(50.4), 'nearly'], [Q(50), 'exactly']]}}, 'wrong', 'exactly');
/* safety: nothing typed is run, and long nonsense is just not read */
for (const s of ['alert(1)', 'constructor', '__proto__', '2^2^2^2^2^2', '('.repeat(500), '9'.repeat(400), '1e999', '<img src=x>', 'e'.repeat(300), '--------3']) { try { P.mark({k:'ma', a:[X('3')]}, [s]); P.mark({k:'ph', a:[Q(3, '', 'm')]}, [s]); P.mark({k:'ma', a:[E('3x')]}, [s]); P.mark({k:'ma', a:[L(['3', '4'])]}, [s]); n++; } catch (err) { bad++; console.log('THREW', s.slice(0, 20), err.message); } }
console.log(`${n} checks, ${bad ? bad + ' wrong' : 'all right'}`); process.exit(bad ? 1 : 0);
