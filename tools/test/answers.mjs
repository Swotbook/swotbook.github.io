/* What students really write, and which marks it should get. One line for each answer: 1 = that point should be ticked, 0 = it mustn't be,
   . = either is fair. Add an answer here whenever the marker gets one wrong. Run by tools/check.mjs */
import '../nodom.mjs';
const { spotted } = await import('../../js/questions.js');
const T = {ma:{
'ma-proof 4':[
 ['n = 3k+1: n^2 - 1 = 9k^2 + 6k + 1 - 1 = 3(3k^2 + 2k)\nn = 3k+2: n^2 - 1 = 9k^2 + 12k + 4 - 1 = 3(3k^2+4k+1)\nboth are multiples of 3 so n^2 - 1 is always a multiple of 3', '1111'],
 ['n=3k±1, n²-1 = 9k² ± 6k + 1 - 1 = 9k² ± 6k = 3(3k² ± 2k) so always a multiple of 3', '1111'],
 ['let n = 3m + 1\n(3m+1)^2 - 1 = 9m^2 + 6m = 3(3m^2+2m) so it is a multiple of 3', '0100'],
 ['let n = 3m-1 or 3m+1. (3m-1)^2 - 1 = 9m^2 - 6m, (3m+1)^2-1 = 9m^2+6m, divisible by 3 in every case', '1111'],
 ['n = 4: 15, n = 5: 24, n = 7: 48. These are all in the 3 times table', '0000'],
],
'ma-sequences-and-series 4':[
 ['u2 = 1/3, u3 = -2, u4 = 5\nperiodic\n20 x (5 + 1/3 - 2) = 66.7', '11111'],
 ['a) (5-3)/(5+1) = 1/3\n(1/3-3)/(1/3+1) = -2\n(-2-3)/(-2+1) = 5\nb) it repeats every 3 terms\nc) 60/3 = 20, 20*10/3 = 200/3', '1.111'],
 ['1/3, -2 and 5. It is periodic with order 3. sum = 200/3', '111.1'],
 ['u2 = 0.33\nu3 = -2\nu4 = 5\nrepeating sequence\n3.33*20 = 66.6', '1111.'],
 ['u2 = 1/3, u3 = 2, u4 = -1/3\ndecreasing\n', '10000'],
 ['u₂ = ⅓, u₃ = −2, u₄ = 5. Geometric', '11000'],
],
'ma-sequences-and-series 5':[
 ['(a) 6(16 + 11*1.5) = 195km\n(b) 8(1.1^12 - 1)/0.1 = 171km\n(c) 8*1.1^(n-1) > 30, n = 15', '111111'],
 ['S12 = 12/2 (2(8) + 16.5) = 195\nS12 = 8(1-1.1^12)/(1-1.1) = 171.07 so 171 km\n1.1^(n-1) > 3.75\nn-1 > 13.9\nweek 15', '111111'],
 ['a) 12/2 x (8 + 24.5) = 195 b) 8(1.1^12-1)/(1.1-1) = 171 c) 8 x 1.1^14 = 30.4 so the 15th week', '111111'],
 ['a) 8 + 11 x 1.5 = 24.5\nb) 8 x 1.1^11 = 22.8\nc) 8 x 1.1^n > 30, n > 13.87 so week 14', '1000.0'],
],
'ma-exponentials-and-logarithms 4':[
 ['m = 0.6/10 = 0.06\nlogN = 0.06t + 2.3\na = 10^2.3 = 200\nb = 10^0.06 = 1.15\nfollowers go up by 15% each week', '111111'],
 ['(a) log10 N = 0.06t + 2.3 (b) loga = 2.3, a = 199.5, logb = 0.06, b = 1.148 (c) the number is multiplied by 1.15 each week', '111111'],
 ['log₁₀N = 2.3 + 0.06t, a = 200, b = 1.15, increases by 14.8 percent a week', '.1.111'],
 ['gradient = 0.06, logN = 2.3 + 0.06t, a = 2.3, b = 0.06. b is how many followers they gain each week', '110000'],
],
'ma-differentiation 5':[
 ['f(x+h) = 2(x+h)^2 + 5(x+h) = 2x^2+4xh+2h^2+5x+5h\n(f(x+h)-f(x))/h = (4xh + 2h^2 + 5h)/h = 4x + 2h + 5\nas h -> 0, dy/dx = 4x+5', '1111'],
 ['lim h→0 (2(x+h)²+5(x+h)-2x²-5x)/h = lim (4xh+2h²+5h)/h = lim 4x+2h+5 = 4x+5', '1111'],
 ['(2(x + δx)² + 5(x + δx) − 2x² − 5x)/δx = 4x + 5 + 2δx, tends to 4x + 5', '1..1'],
 ['dy/dx = 2*2x + 5 = 4x + 5', '0000'],
 ['(2(x+h)^2 + 5(x+h) - 2x^2 - 5x)/h = (4xh + 2h^2 + 5h)/h = 4x+2h+5 = 4x + 5', '1110'],
],
'ma-integration 5':[
 ['6x - x^2 = 2x\nx^2 - 4x = 0, x = 4, y = 8 so P(4,8)\n∫(4x - x^2)dx = 2x^2 - x^3/3\n32 - 64/3 = 32/3', '111111'],
 ['P = (4, 8)\narea under curve = [3x^2 - x^3/3] = 48 - 64/3 = 80/3\ntriangle = 1/2 x 4 x 8 = 16\n80/3 - 16 = 32/3', '.11111'],
 ['4x - x² = 0 so x(4 − x) = 0, P(4,8)\n∫₀⁴ (4x − x²) dx = [2x² − ⅓x³] = 32 − 21⅓ = 10⅔', '111...'],
 ['x = 4, y = 8\n∫(6x-x^2)dx = 3x^2 - x^3/3 = 48 - 64/3 = 26.7', '..1110'],
],
'ma-numerical-methods 4':[
 ["f'(x) = 3x^2 - 6\nx1 = 2.5 - 2.625/12.75 = 2.29\nf'(√2) = 6 - 6 = 0 so you can't divide by 0", '11111'],
 ["a) 3x²-6. f(2.5) = 2.625, f'(2.5) = 12.75, 2.5 - 0.206 = 2.29\nb) it is a stationary point so the tangent is horizontal", '111.1'],
 ["dy/dx = 3x^2 - 6 so x1 = 2.294. The gradient at root 2 is zero so the tangent never crosses the x axis", '1.111'],
 ["f'(x) = 3x^2 - 6x, x1 = 2.5 - 2.625/3.75 = 1.8. root 2 isn't between 2 and 3", '0.000'],
],
'ma-vectors 5':[
 ['PQ = 1/2a + 2/3(b-a) = 2/3b - 1/6a\nPT = -1/2a + 2b = 3PQ\nso parallel and share the point P', '111111'],
 ['AB = -a + b\nPQ = PA + AQ = 0.5a + 2/3(-a+b) = -a/6 + 2b/3\nPT = PO + OT = -a/2 + 2b\nPT = 3 x PQ so they are parallel with a common point P so collinear', '.11111'],
 ['PQ = ½a + ⅔(b − a) = ⅔b − ⅙a\nPT = 2b − ½a = 3PQ, both pass through P', '111111'],
 ['OQ = a + 2/3(b - a) = 1/3a + 2/3b\nPQ = OQ - OP = 1/3a + 2/3b - 1/2a = 2/3b - 1/6a\nQT = 2b - (1/3a + 2/3b) = 4/3b - 1/3a = 2PQ so they are parallel and Q is a common point', '111..1'],
 ['PQ = 1/2a + 1/3(b-a) = 1/6a + 1/3b', '100000'],
],
'ma-large-data-set 0':[
 ['a) trace\nb) change tr to 0\nc) 9.2/8 = 1.15, sd = root(4.27 - 1.15^2) = 1.72\nd) only May to October so no winter', '111111'],
 ['tr means less than 0.05mm of rain. She needs to replace them with 0 because you cant use letters in a calculation. mean = 1.15mm, sd = 1.717. It misses out November to April which are wetter', '111.11'],
 ['a) a tiny amount of rain\nb) treat tr as zero\nc) mean 1.15 mm, σ = √(34.16/8 − 1.15²) = 1.72 mm\nd) the data is only for half the year', '111111'],
 ['a) no rain\nb) remove the tr days\nc) 9.2/6 = 1.53, sd = 1.83\nd) 184 days is too small a sample', '000000'],
],
'ma-large-data-set 1':[
 ['31+30+31+31+30+31 = 184\n184/23 = 8. Pick a random number from 1 to 8 then take every 8th day\noktas, 8\nno cloud data for overseas stations', '111111'],
 ['a) 4 x 31 + 2 x 30 = 184\nb) number the days, choose a random start between 1 and 8 and then every eighth day\nc) oktas, max is 8 oktas\nd) Jacksonville is overseas so cloud cover isnt recorded', '111111'],
 ['a) 31+30+31+31+30+31\nb) use a random number generator to pick 23 days\nc) percent, 100\nd) it is in America', '10.000'],
],
'ma-large-data-set 2':[
 ['for every extra knot of mean windspeed the max gust increases by 1.9 knots\n7.2 + 22.8 = 30 knots\n30 x 1.15 = 34.5mph\noutside the range of the data so extrapolation\nfrom the south to the north', '11111'],
 ['a) as w goes up by 1 knot, g goes up by 1.9 knots\nb) 7.2 + 1.9(12) = 30\nc) 34.5\nd) 25 isnt in the range 3 to 16\ne) north', '11111'],
 ['a) the gradient\nb) 7.2 + 1.9 x 12 = 30\nc) 30/1.15 = 26.1\nd) the data is random\ne) south', '01000'],
],
'ma-data-presentation-and-interpretation 4':[
 ['sum x = 340\n36 = sumx^2/10 - 34^2 so sum x^2 = 11920\n385/11 = 35\n(11920+2025)/11 - 35^2 = 42.7, sd = 6.54\nmean stays the same, sd decreases', '1111111'],
 ['Σx = 340, Σx² = 10(6² + 34²) = 11920. New mean = 35. New Σx² = 13945, σ = √(13945/11 − 35²) = 6.54. The mean doesn’t change and the standard deviation goes down', '1111111'],
 ['a) 340, 10 x 1192 = 11,920\nb) mean 35 sd 6.5\nc) the mean is still 35, the spread is smaller', '1111...'],
 ['a) 340, 6^2 x 10 = 360\nb) mean = 35, sd = 5.7\nc) both go up', '1001000'],
],
'ma-statistical-distributions 5':[
 ['1 - 0.95^12 = 0.460\n10C4 x 0.46^4 x 0.54^6 = 0.233', '1111'],
 ['X~B(12,0.05) P(X>=1) = 1 - P(X=0) = 1 - 0.5404 = 0.4596\nY~B(10, 0.4596) P(Y=4) = 0.233', '1111'],
 ['P(X=1) = 12 x 0.05 x 0.95^11 = 0.341\nB(10, 0.341) P(Y=4) = 0.232', '000.'],
 ['0.46, 0.233', '...1'],
],
'ma-hypothesis-testing 4':[
 ['H0: p = 0.35 H1: p ≠ 0.35\nX~B(30,0.35)\nP(X>=16) = 0.0301\n0.0301 > 0.025 so accept H0\nno evidence that the proportion has changed', '11111'],
 ['H0: p=0.35, H1: p =/= 0.35. X ~ B(30, 0.35). P(X ≥ 16) = 1 − 0.9699 = 0.0301 > 2.5%. Do not reject H0. There is insufficient evidence to suggest that the proportion of customers bringing a cup is different', '11111'],
 ['H0: p = 0.35\nH1: p not equal to 0.35\nX~B(30,0.35)\ncritical region X ≤ 4 or X ≥ 17 at 2.5% each side\n16 is not in the critical region so there is not enough evidence that it has changed', '11.11'],
 ['H0: p = 0.35, H1: p > 0.35\nX~B(30,0.35)\nP(X>=16) = 0.0301 < 0.05\nreject H0, there is evidence that the proportion has increased', '01100'],
 ['H0: p=0.35 H1: p doesn\'t equal 0.35 B(30,0.35) P(X>=16)=0.0301 which is less than 0.05 so reject H0, the poster worked', '11100'],
],
'ma-forces-and-newton-s-laws 5':[
 ['T = 3a\ng - T = a\n9.8 = 4a so a = 2.45, T = 7.35\nv^2 = 2 x 2.45 x 0.9 = 4.41, v = 2.1\nA moves at constant speed because the string is slack so no resultant force', '1111111'],
 ['A: T = 3a, B: 1g − T = 1a. a = g/4 = 2.45 m/s^2, T = 7.35N. v² = 0 + 2(2.45)(0.9), v = 2.1 m/s. Carries on at 2.1 m/s with no acceleration as there is no tension', '1111111'],
 ['a = 9.8, T = 3 x 9.8 = 29.4\nv^2 = 2 x 9.8 x 0.9, v = 4.2\nA slows down and stops', '0000000'],
],
'ma-forces-and-newton-s-laws 6':[
 ['6600 - 600g = 600a\na = 1.2\nR - 60g = 60 x 1.2, R = 660N\nR = 60g = 588N', '11111'],
 ['total mass 600kg, 6600 − 5880 = 720 = 600a so a = 1.2 m s⁻². R = 60(9.8 + 1.2) = 660 N. R = 588 N', '11111'],
 ['6600 - 540g = 540a, a = 2.42\nR = 60 x 2.42 = 145\n0', '00000'],
 ['a = 1.2, 60g - R = 60 x 1.2 so R = 516, 588', '.1.01'],
],
'ma-moments 4':[
 ['the middle because it is uniform\nwhen tilting the reaction at C = 0\nmoments about D: 40g x 2 = 50g x x\nx = 1.6m', '11111'],
 ['a) 4m from A, uniform\nb) Rc = 0. M(D): 40 x 9.8 x 2 = 50 x 9.8 x d. 784 = 490d. d = 1.6', '11111'],
 ['a) centre, "uniform" b) R_C = 0, 80g = 50gx so x = 1.6 m', '11.11'],
 ['a) at D\nb) 40g x 4 = 50g x x, x = 3.2', '00000'],
],
'ma-moments 5':[
 ['240 - 90 = 150N\n240d = 150 x 5 so d = 3.125m\nR = (240+W)/2\n750 + W = 2.5(240 + W)\nW = 100', '111111'],
 ['a) 150 b) moments about A: 150 x 5 = 240x, x = 3.125 c) 2R = 240 + W, 5R = 240 x 3.125 + W, 5R = 750 + W, R = 170, W = 100N', '111111'],
 ['a) 150 N\nb) M(B): 90 × 5 = 240 × x, x = 1.875 so 5 − 1.875 = 3.13 m from A\nc) W = 100 N', '111..1'],
 ['150, 2.5 m, W = 60', '100000'],
],
'ma-indices-and-surds 2':[
 ['(7+√5)/(3+√5) x (3-√5)/(3-√5) = (21 - 7√5 + 3√5 - 5)/(9-5) = (16-4√5)/4 = 4 - √5\nperimeter = 14cm', '11111'],
 ['(7 + sqrt5)(3 - sqrt5) / (9 - 5) = (16 - 4 sqrt5)/4 = 4 - sqrt5\nP = 2(4 - sqrt5 + 3 + sqrt5) = 14', '.1111'],
 ['(7+root5)/(3+root5) = 4 - root5, 14', '1..11'],
 ['(7 + root 5)(3 - root 5)/4 = 4 - root 5\n14 cm', '.1.11'],
 ['width = 7/3 + 1 = 3.33\nperimeter = 17.1', '00000'],
],
'ma-equations-and-inequalities 1':[
 ['x^2 - 4x + 7 = 2x + k so x^2 - 6x + 7 - k = 0\nb^2 - 4ac < 0\n36 - 4(7-k) < 0\n8 + 4k < 0\nk < -2\nx^2 - 6x + 5 = 0\n(x-1)(x-5) = 0\n(1,4) and (5,12)', '11111'],
 ['2x+k = x²−4x+7\ndiscriminant is less than 0: 36 − 28 + 4k < 0, k < −2\nk = 2: x = 1 or 5\ny = 4 or 12', '11111'],
 ['x^2-4x+7=2x+k\n36 - 4(7-k) > 0, k > -2\nx = 1, y = 4 and x = 5, y = 12', '110.1'],
],
'ma-graphs-and-transformations 2':[
 ['x = 2, y = 1\n(0,-2) and (-4,0)\ntranslation by vector (2,1)', '111111'],
 ['a) x=2 and y=1\nb) crosses at y = -2 and x = -4\nc) shift 2 right and 1 up', '111111'],
 ['a) x = 2 y = 1 b) (0, −2) (−4, 0) c) move it right 2 and up 1', '111111'],
 ['a) x = -2, y = 1\nb) (0,4)\nc) stretch', '010000'],
 ['x=2,y=1 (0,-2),(-4,0) translation 2 to the left and 1 up', '111110'],
],
'ma-straight-lines 1':[
 ['m = (215-340)/5 = -25\nV = -25t + 390\n390 is the volume at the start, 25 is how much water leaves per hour\n390/25 = 15.6 hours', '11111'],
 ['V = 390 − 25t. The pool started with 390 m³ and loses 25 m³ every hour. 15.6 h', '11111'],
 ['a) V = 340 - 25t\nb) 340 is the start, 25 is the gradient\nc) 13.6', '10000'],
 ['a) V = 390 - 25t b) 390 = initial volume, 25 = rate of water leaving c) t = 15 hours 36 minutes', '11111'],
],
'ma-circles 1':[
 ['r = √(3²+4²) = 5\n(x-2)^2 + (y+1)^2 = 25\n(x-2)^2 + (x+k+1)^2 = 25\n2x^2 + (2k-2)x + k^2 + 2k - 20 = 0\nb^2 - 4ac = 0\nk = -3 ± 5√2', '111111'],
 ['r^2 = 9 + 16 = 25 so (x-2)²+(y+1)²=25\ndistance from (2,-1) to x - y + k = 0 is |2 + 1 + k|/√2 = 5\n|k+3| = 5√2\nk = 5√2 - 3 or -5√2 - 3', '1111.1'],
 ['(x+2)^2 + (y-1)^2 = 25\nk = 3 ± 5√2', '1000.0'],
 ['(x−2)² + (y+1)² = 5²\nk = −3 + 5√2, k = −3 − 5√2', '11...1'],
],
'ma-polynomials-and-factor-theorem 1':[
 ['g(-1) = -2 - 1 - 2 + 5 = 0 so x+1 is a factor\n(x+1)(2x^2 - 3x + 5)\nb^2 - 4ac = 9 - 40 = -31 < 0 so no real roots so only x = -1', '111111'],
 ['a) f(-1) = 0 so (x+1) is a factor\nb) g(x) = (x + 1)(2x² − 3x + 5)\nc) discriminant = −31 which is negative so the quadratic has no real solutions', '111111'],
 ['g(1) = 8\n(x+1)(2x^2 + x + 5)\nthe graph only crosses once', '00.000'],
],
'ma-binomial-expansion 1':[
 ['81 + 4 x 27 x kx + 6 x 9 x k^2x^2 = 81 + 108kx + 54k^2x^2\n54k^2 = 324k\nk = 6', '111111'],
 ['81 + 108kx + 54k²x²\n54k² = 3(108k)\n54k = 324\nk = 6', '111111'],
 ['3^4 + 4C1(3^3)(kx) + 4C2(3^2)(kx)^2 = 81 + 108kx + 54kx^2\n54k = 3 x 108k', '11100.'],
 ['81 + 108kx + 54k^2x^2, 54k^2 x 3 = 108k, k = 2/3', '1.1100'],
],
'ma-sine-and-cosine-rules 2':[
 ['180 - 160 + 55 = 75\nAC^2 = 12^2 + 9^2 - 2(12)(9)cos75 = 169.1\nAC = 13.0km\nsinA/9 = sin75/13.0\nA = 42.0\n55 + 42 = 097', '111111'],
 ['back bearing = 235, 235-160 = 75\nb² = 144 + 81 − 216cos75 = 169.1, b = 13.0\nsin⁻¹(9sin75/13.0) = 41.9\n097°', '111111'],
 ['a) 55 + 20 = 75 b) √(12²+9²) = 15 c) 53', '100000'],
 ['a) alternate angles so 55 + 20 = 75\nb) 13 km\nc) 42 + 55 = 97 degrees', '1.1.11'],
],
'ma-trig-identities-and-equations 2':[
 ['4sinxcosx - 3cosx = 0\ncosx(4sinx - 3) = 0\ncosx = 0, x = 90, 270\nsinx = 3/4, x = 48.6, 131.4\nyou lose the cosx = 0 solutions', '11111'],
 ['cos x(4 sin x − 3) = 0\nx = 90°, 270°, 48.6°, 131.4°\ncosx could be 0 and you cant divide by 0', '11.11'],
 ['4sinx = 3, sinx = 0.75, x = 48.6, 131.4\nbecause you should use identities', '00110'],
 ['x = 48.6, 90, 131.4, 270. (b) It misses the answers 90 and 270', '.1.11'],
],
'ma-charts-and-outliers 1':[
 ['IQR = 13, 15 + 1.5 x 13 = 34.5, 31 < 34.5 so not an outlier\nRoute A has a lower median so it is less late on average\nRoute B has a bigger IQR so it is more spread out\nRoute A because it is more consistent', '1111.'],
 ['a) 15+1.5(13) = 34.5 and 31 is less than this\nb) median of A is 6 and B is 7 so B is later on average. IQR of A is 5 and B is 13 so A is more consistent\nc) A because it is less likely to be very late', '11111'],
 ['a) 1.5 x 13 = 19.5, 15 + 19.5 = 34.5 > 31\nb) A: median 6, IQR 5. B: median 7, IQR 13\nc) Route A as it varies less', '11..1'],
 ['a) 31 is the highest so it isnt an outlier\nb) A is better\nc) Route B', '00000'],
],
'ma-correlation-and-regression 1':[
 ['a) d\nb) negative, as depth increases temperature decreases\nc) 17.4 - 0.35 x 12 = 13.2\nd) because it is the regression line of T on d not d on T', '11111'],
 ['a) depth\nb) negative correlation so the deeper you go the colder it gets\nc) 13.2°C\nd) you can only use it to predict T from d', '11.11'],
 ['a) temperature\nb) negative\nc) 17.4 - 0.35(12) = 13.2\nd) it is extrapolation', '00110'],
 ['(a) Depth\n(b) It’s negative, so it gets colder as you go deeper\n(c) 17.4−4.2=13.2\n(d) the line is for finding temperature when you know depth', '11111'],
],
'ma-proof-by-contradiction 1':[
 ['Assume x + y is rational\nx = a/b and x + y = c/d\ny = c/d - a/b = (bc - ad)/bd which is rational\nthis is a contradiction as y is irrational so x + y is irrational', '1111'],
 ['Suppose x is rational, y irrational and x+y rational. Then x = p/q, x+y = r/s so y = r/s − p/q = (rq − ps)/(qs). This is rational, which contradicts y being irrational.', '1111'],
 ['x = 2, y = root 2, 2 + root 2 is irrational so it is true', '0000'],
 ['assume it is rational. rational - rational = rational so y is rational. contradiction so it is irrational', '1001'],
],
'ma-partial-fractions 1':[
 ['5x^2 + 3x + 2 = A(x+1)^2 + Bx(x+1) + Cx\nA = 2, B = 3, C = -4\n2lnx + 3ln(x+1) + 4/(x+1)\n(2ln3 + 3ln4 + 1) - (3ln2 + 2)\nln72 - 1', '11111111'],
 ['A=2, C=-4, B=3. ∫ = 2ln|x| + 3ln|x+1| + 4(x+1)^-1. = 2ln3 + 3ln4 + 1 − 3ln2 − 2 = ln9 + ln64 − ln8 − 1 = ln72 − 1, k = 72', '.1111111'],
 ['5x²+3x+2 = A(x+1)² + Bx(x+1) + Cx, A = 2, B = 3, C = −4\n2lnx + 3ln(x+1) − 4ln(x+1)²\nk = 9', '11111000'],
],
'ma-binomial-expansion-any-power 2':[
 ['5+x = A(2+x) + B(1-x)\nA = 2, B = 1\n2(1-x)^-1 = 2 + 2x + 2x^2\n(2+x)^-1 = 1/2(1+x/2)^-1 = 1/2 - x/4 + x^2/8\n5/2 + 7/4x + 17/8x^2\n|x| < 1', '111111'],
 ['2/(1−x) + 1/(2+x)\n2(1 + x + x²)\n0.5(1 − 0.5x + 0.25x²)\n2.5 + 1.75x + 2.125x²\n−1 < x < 1', '.11111'],
 ['A(2+x)+B(1-x), A = 2, B = 1\n2(1+x+x^2) + 2(1 - x/2 + x^2/4) = 4 + x + 2.5x^2\n|x| < 2', '111000'],
],
'ma-radians 1':[
 ['cos2θ = 1 - (2θ)^2/2 = 1 - 2θ^2, sinθ = θ\n3(1-2θ^2) + 4θ = 3 + 4θ - 6θ^2\n6θ^2 - 4θ - 0.1 = 0\nθ = -0.0241\nthe other is 0.691 which is not small', '11111'],
 ['cos 2x ≈ 1 − 4x²/2, 3(1 − 2x²) + 4x = 3 + 4x − 6x²\n3 + 4x − 6x² = 2.9\nx = −0.0241 or 0.691\nthe small angle approximation only works for small x', '11111'],
 ['cos2θ = 1 - θ^2, 3 - 3θ^2 + 4θ\nθ = -0.0246\nit is out of range', '00000'],
],
'ma-sec-cosec-and-cot 2':[
 ['cot^2x = cosec^2x - 1\n2cosec^2x - 2 = 7cosecx - 5\n2cosec^2x - 7cosecx + 3 = 0\n(2cosecx - 1)(cosecx - 3) = 0\ncosecx = 1/2 no solutions\nsinx = 1/3, x = 19.5, 160.5', '111111'],
 ['1 + cot²x = cosec²x so 2(cosec²x − 1) = 7cosec x − 5, 2cosec²x − 7cosec x + 3 = 0\nlet y = cosec x: (2y − 1)(y − 3) = 0\ny = ½ gives sin x = 2 which is impossible\ny = 3 gives x = 19.5° or 160.5°', '1.1111'],
 ['cot²x = 1 − cosec²x\ncosec x = 3, x = 19.5', '0.1010'],
],
'ma-compound-and-double-angles 1':[
 ['R = 5\ntana = 4/3, a = 53.1\n5cos(x - 53.1)\nT = 18 - 5cos(15t - 53.1)\nmax when cos = -1, 23 degrees\n15t - 53.1 = 180, t = 15.5, 3:33pm', '111111'],
 ['R = √(9+16) = 5, α = tan⁻¹(4/3) = 53.1°\n18 + 5 = 23°C\nat 15.5 hours', '111111'],
 ['R = 5, tan α = 3/4, α = 36.9\nmax = 18 - 5 = 13\n15t = 36.9 so t = 2.46', '100000'],
],
'ma-parametric-equations 1':[
 ['cos2t = 2cos^2t - 1\ncost = x/2 so y = 2(x/2)^2 - 1 = x^2/2 - 1\n-2 <= x <= 2\n-1 <= y <= 1\nk = -1', '11111'],
 ['y = 2cos²t − 1, x²/4 = cos²t, y = 2(x²/4) − 1\nx is from -2 to 2 and y is from -1 to 1\nk = −1', '11111'],
 ['y = cos2t = 1 - 2sin^2t\n0 <= x <= 2, -1 <= y <= 1\nk = 1', '00010'],
],
'ma-further-differentiation 2':[
 ['quotient rule: (3(x^2+5) - 2x(3x-2))/(x^2+5)^2\n= (3x^2 + 15 - 6x^2 + 4x)/(x^2+5)^2\n= (15 + 4x - 3x^2)/(x^2+5)^2\n15 + 4x - 3x^2 > 0\n(3x + 5)(3 - x) > 0\n-5/3 < x < 3', '111111'],
 ['u = 3x-2, v = x²+5, u\' = 3, v\' = 2x\n((x²+5)3 − (3x−2)2x)/(x²+5)²\n(3x²+15−6x²+4x)/(x²+5)²\ndy/dx > 0 so 3x²−4x−15 < 0, (3x+5)(x−3) < 0\n−1.67 < x < 3', '111111'],
 ['3/(2x)\nincreasing when x > 0', '000000'],
 ['(3x²+15−6x²+4x)/(x²+5)²\n15+4x-3x²=0, x = 3 or -5/3\nx < -5/3 or x > 3', '..1.10'],
],
'ma-further-integration 1':[
 ['x = u^2 - 2, dx = 2u du\nlimits 2 and 3\n∫(u^2-2)/u x 2u du = ∫2u^2 - 4 du\n[2/3u^3 - 4u]\n6 - (-8/3) = 26/3', '11111'],
 ['u² = x + 2, 2u du = dx, x = 2 → u = 2, x = 7 → u = 3\n∫₂³ 2(u² − 2) du = 2[u³/3 − 2u]₂³ = 26/3', '11111'],
 ['dx = 2u du\n∫ 2u^2 - 4 = 2u^3/3 - 4u, from 2 to 7 = 196.7', '1.110'],
],
'ma-differential-equations 2':[
 ['dh/dt = -k√h\n∫h^-1/2 dh = ∫-k dt\n2√h = -kt + c\nt=0, h=100: c = 20\nt=5, h=64: 16 = -5k + 20, k = 0.8\n√h = 10 - 0.4t\n25 minutes', '111111'],
 ['dh/dt = −kh^0.5\n∫ 1/√h dh = ∫ −k dt\n2h^(1/2) = c − kt\nc = 20\nk = 4/5\nt = 25', '111111'],
 ['dh/dt = kh\nlnh = kt + c\nc = ln100\nk = -0.0893', '000000'],
 ['dh/dt=-k√h, 1/√h dh = -k dt, 2√h = -kt + 20, 16 = 20 − 5k so k = 0.8, h = 0 when t = 25', '11.111'],
],
'ma-differential-equations 3':[
 ['100/(A(50-A)) = 2/A + 2/(50-A)\n∫2/A + 2/(50-A) dA = ∫1 dt\n2lnA - 2ln(50-A) = t + c\nc = 2ln10 - 2ln40 = 2ln(1/4)\nln(A/(50-A)) = t/2 + ln(1/4)\nA/(50-A) = 1/4e^(t/2)\nA = 25: 1 = 1/4 e^(t/2)\nt = 2ln4 = 2.77', '1111111'],
 ['P = 2, Q = 2\n2/A + 2/(50 − A)\n2ln|A| − 2ln|50 − A| = t + c\nt = 0, A = 10 so c = −2ln4\nln(4A/(50 − A)) = t/2\n4 = e^(t/2)\nt = 2.77 weeks', '1.111.1'],
 ['2/A + 2/(50-A)\n2lnA + 2ln(50-A) = t + c\nc = 2ln10 + 2ln40 = 12.0\nt = 1.3', '1.00000'],
],
'ma-normal-distribution 1':[
 ['n is large and p is close to 0.5\nmean = 110, variance = 49.5\nP(X<100) = P(Y<99.5) = 0.0678', '11111'],
 ['np = 110 > 5 and nq = 90 > 5\nY~N(110, 49.5)\nP(Y < 99.5) = P(Z < -1.49) = 0.068', '11111'],
 ['because it is a normal distribution\nN(110, 49.5)\nP(X < 100) = 0.0776', '01100'],
 ['large n, p near half. N(110, 7.04²). P(X ≤ 99.5) = 0.0678', '11111'],
 ['n is big. N(110,49.5) P(Y<100.5) = 0.0885', '.1100'],
],
'ma-further-hypothesis-testing 1':[
 ['logm = -1.3 + logL^2.8\nm = 10^-1.3 x L^2.8\na = 0.0501, n = 2.8\nm = 0.0501 x 12^2.8 = 52.7g', '11111'],
 ['loga = −1.3 so a = 0.0501. n = 2.8. log₁₀ m = −1.3 + 2.8 log₁₀ 12 = 1.72, m = 52.7 g', '11111'],
 ['a = -1.3, n = 2.8\nm = -1.3 x 12^2.8 = -1367', '01010'],
],
'ma-further-hypothesis-testing 2':[
 ['H0: μ = 500, H1: μ ≠ 500\nX̄ ~ N(500, 16/25)\nz = (498.5-500)/0.8 = -1.875\n-1.875 > -1.96 so accept H0\nnot enough evidence that the mean has changed', '11111'],
 ['H0: mu = 500 H1: mu =/= 500. sd = 4/5 = 0.8. P(X < 498.5) = 0.0304 > 0.025 do not reject H0. insufficient evidence that the volume is different', '11111'],
 ['H0: x = 500, H1: x < 500\nP(X < 498.5) = 0.354 (sd 4)\nno evidence that the mean has changed', '00001'],
 ['H0: μ = 500, H1: μ < 500, N(500, 4²/25), P = 0.0304 < 0.05, reject H0, the mean has gone down', '01100'],
],
'ma-friction-and-slopes 1':[
 ['sin = 0.6, cos = 0.8\nR = 0.8mg, F = 0.4mg\n-0.6mg - 0.4mg = ma, a = -9.8\n0 = 49 - 19.6s, s = 2.5m\n0.6mg > 0.4mg so it slides down\n0.6mg - 0.4mg = ma, a = 1.96\nv^2 = 2 x 1.96 x 2.5 = 9.8, v = 3.13', '11111111'],
 ['R = mgcosα\n−mgsinα − 0.5mgcosα = ma\na = −9.8 m/s²\nv² = u² + 2as, s = 2.5 m\ntan α = 0.75 > 0.5 so it slides\na = 0.2g\nv² = 2 × 1.96 × 2.5\nv = 3.1 m/s', '11111111'],
 ['a = -gsinα = -5.88\n49/11.76 = 4.17 m\nit slides back because of gravity\nv = 7', '00000000'],
 ['a = -9.8, s = 2.5. Friction 0.4mg is less than the weight component 0.6mg. a = 9.8, v = 7', '1.11.000'],
],
'ma-projectiles 2':[
 ['10 = 14cosθ t so t = 10/(14cosθ)\n5 = 14sinθ t - 4.9t^2\n5 = 10tanθ - 2.5/cos^2θ\nsec^2θ = 1 + tan^2θ\n5 = 10tanθ - 2.5 - 2.5tan^2θ\ntan^2θ - 4tanθ + 3 = 0\n(tanθ - 1)(tanθ - 3) = 0\nθ = 45 or 71.6\nt = 10/(14cos45) = 1.01s', '11111111'],
 ['x = 14tcosθ = 10, y = 14tsinθ − ½gt² = 5\nt = 5/(7cosθ)\n5 = 10tanθ − 2.5sec²θ\n5 = 10tanθ − 2.5(1 + tan²θ)\ntanθ = 1 or tanθ = 3, θ = 45°, 71.6°\n10/9.9 = 1.01 s', '11111111'],
 ['14t = 10, t = 0.714\n5 = 14t - 4.9t^2\ntan = 1, 3\n45, 71.6', '.....1.0'],
],
'ma-equilibrium-and-ladders 2':[
 ['R = 700\nF = 0.45 x 700 = 315\nS = 315\nmoments about A: 200 x 2.5cosα + 500x cosα = 315 x 5sinα\n300 + 300x = 1260\nx = 3.2m', '1111111'],
 ['Resolve up: R = 700N. Friction = μR = 315N = push of wall. M(A): 315 × 4 = 200 × 1.5 + 500 × 0.6x, 1260 = 300 + 300x, x = 3.2 m', '1111111'],
 ['R = 200, F = 90\n90 x 5sin = 200 x 2.5cos + 500xcos\nx = 0.2', '000.000'],
],
'ma-motion-with-vectors 2':[
 ['a = 3i - 4j, |a| = 5\nv = (-i+10j) + (3i-4j)t = (3t-1)i + (10-4t)j\n10 - 4t = 0, t = 2.5\ns = 2(-i+10j) + 2(3i-4j) = 4i+12j\n√160 = 12.6m', '1111111'],
 ['F = ma so a = 3i − 4j, magnitude 5 m/s²\nv = (−1 + 3t)i + (10 − 4t)j\nt = 5/2\nr = (4, 12), distance = 12.6', '1111111'],
 ['|F| = 10, a = 5\nv = u + at = -i + 10j + 5t\n3t - 1 = 0, t = 1/3', '0.10000'],
],
}, ge:{
'ge-geographical-skills 0':[
 ['median=34, LQ=21, UQ=46, IQR=25. the range is affected by outliers but the iqr only looks at the middle half', '11111'],
 ['a) median 34mm\nQ1 = 21mm Q3 = 46mm\n46-21 = 25mm\nb) range includes the 75mm pebble which is an anomaly. IQR isnt affected by it', '11111'],
 ['median = 27, IQR = 38 - 12 = 26. the range is bigger', '00000'],
 ['I dont know. the median is 38 and the range is 63', '00010'],
],
'ge-geographical-skills 1':[
 ['sum of d2 = 14, rs = 1 - (6x14)/(512-8) = 0.83 which is bigger than the critical value so it is significant. The further from the centre the better the quality', '11111'],
 ['14\n1 - 84/504\n= 0.833\n0.833>0.738 so we reject the null hypothesis. strong positive correlation', '11111'],
 ['d2 = 12, rs = 1 - 72/504 = 0.86. it is not significant', '0.000'],
],
'ge-geographical-skills 2':[
 ['(24-15)^2 / 15 = 5.4, (12-15)^2/15 = 0.6, 2.4 and 0. total = 8.4. This is greater than 7.82 so significant, reject the null. More rain in winter because of depressions so the ground is saturated and there is more runoff', '111111'],
 ['chi squared = 7.2 which is less than 7.82 so the result is not significant', '000000'],
 ['x2 = 8.4. the season does affect flooding, there are more floods in winter than expected. Winter is wetter because of storms and trees have no leaves so less interception', '010111'],
],
'ge-geographical-skills 3':[
 ['a) there is no significant difference between area A and B\nb) 3.1 > 2.02 so it is significant at 95%\nc) ask more people', '1111'],
 ['There is a difference between A and B. The result is not significant. ask the same people', '0000'],
 ['no difference in scores. t is higher than the critical value so reject null hypothesis, less than 5% chance its luck. use stratified sampling', '1111'],
],
'ge-geographical-skills 4':[
 ['0 is perfectly equal and 1 is totally unequal. Q is more unequal than P, the rich have most of the money. Lorenz curve shows % of income against % of population. Q is further from the line of equality', '1111'],
 ['P is a richer country than Q. The Lorenz curves would be different', '0100'],
],
'ge-geographical-skills 5':[
 ['goes up in 10 times each time so you can fit all the countries on. you can see the poor countries clearly not squashed up. but people might not understand the scale and think that the gaps are smaller than they are', '1111'],
 ['it is a good scale and it is colourful', '0000'],
],
'ge-geographical-skills 6':[
 ['it is an average so it hides poor areas within rich areas. it makes it look like income changes suddenly at the boundary. big rural areas look more important. depends what classes you choose. doesnt include house prices', '111100'],
],
'ge-geographical-skills 7':[
 ['you get lots of data quickly for free. but only young people use it so its not representative. people might lie or edit photos. need consent', '1111010'],
],
'ge-geographical-skills 8':[
 ['-20%. they are still losing forest just more slowly. we dont know how much forest is left', '0111'],
 ['(8000-10000)/10000 x 100 = -20\nthe forest is still being cut down, it doesnt say the total amount', '1111'],
 ['2000/8000 x 100 = 25% decrease. they solved it', '0000'],
],
'ge-geographical-skills 9':[
 ['you can put layers on top of each other like population density and lava flows to see who is most at risk. then plan evacuation routes. satellites can keep it up to date. but its expensive and need trained people', '111111'],
],
}};
const FILE = {ma:'maths', ge:'geography'}; let n = 0, bad = 0;
for (const k in T) { const B = (await import(`../../js/data/questions-${FILE[k]}.js`)).default; for (const [at, L] of Object.entries(T[k])) {
  const [t, i] = at.split(' '), q = {...B[t][+i], k, topic:t};
  for (const [answer, want] of L) {
    if (want.length !== q.ms.length) { bad++; console.log(`WRONG ${at} has ${q.ms.length} points, and ${want.length} are written here`); continue; }
    q.ms.forEach((p, j) => { n++; const got = spotted(p, answer, q); if (want[j] !== '.' && got !== (want[j] === '1')) { bad++; console.log(`WRONG ${at}: “${p[1].slice(0, 70)}” is ${got ? 'given for' : 'missed in'} ${JSON.stringify(answer).slice(0, 160)}`); } });
  }
} }
console.log(`${n} points, ${bad ? bad + ' wrong' : 'all right'}`); process.exit(bad ? 1 : 0);
