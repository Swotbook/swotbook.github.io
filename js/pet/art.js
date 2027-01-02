/* The three companions, drawn by hand: a letter for each colour, a square for each letter. js/pet/draw.js puts the pieces together.
   Seen from the front, facing you. A line of numbers 1 to 5 in something shared (arms, feet) stands for that animal's own fur: light, middle,
   dark, paw and dark paw. */
export const COLOURS = {
  K:'1e1a38',                                                                    // the line round everything
  F:'ffb15c', f:'f58b32', d:'d4641f', b:'5c3038', B:'3c2232',                    // fox
  W:'fffaf0', w:'eadccf', v:'c9b3ae',                                            // white fur
  T:'bb8d69', t:'97694a', r:'74503f', R:'54362f', c:'f6e6cd', C:'dfc6a5', n:'b9977a',   // otter
  L:'a9d75b', l:'7ab942', g:'509139', G:'346a36', y:'f4f0b4', Y:'d8d488',        // frog
  S:'5fd08c', s:'2aa265', z:'16734a',                                            // the scarf, in your accent colour
  P:'ff9a94', p:'d9626c', H:'ffffff', A:'d3dbee', a:'a3aecd', m:'6f7ba6', N:'3a4270', O:'ffd257', o:'e0a02c', q:'a96d1d', E:'ee5a52', e:'b53a44', X:'58a4f0', x:'3573c4',
};
const g = s => s.replace(/^\n|\n *$/g, '').split('\n').map(r => r.trim());
/* the left half of something the same on both sides, mirrored. dull: what its light colours become on the side away from the sun */
const both = (s, dull = {}) => g(s).map(r => r + [...r].reverse().map(c => dull[c] || c).join(''));

const fox = {
  fur:'FfdbB', dull:{F:'f'},
  head:g(`
    ...KK..............KK...
    ..KfFK............KffK..
    ..KfFfK..........KfffK..
    ..KfbFfK........KffbdK..
    .KffbbFfKKKKKKKKffbbfdK.
    .KfFbbFFFFFfffffffbbfdK.
    .KfFbFFFFFFFfffffffbfdK.
    .KfFFFFFFFFFfffffffffdK.
    KffFFFFFFFFffffffffffddK
    KfFFFFFFFFffffffffffdddK
    KfFFFFFFFfffffffffffdddK
    KfFFFFffffffffffffffdddK
    KfWWWffffffffffffffWWwdK
    KwWWWWWffffffffffWWWWWwK
    .KwWWWWWWffffffWWWWWWwK.
    .KvwWWWWWWWWWWWWWWWWwvK.
    ..KKvwwWWWWWWWWWWwwvKK..
    ....KKKKKKKKKKKKKKKK....`),
  low:g(`
    ........................
    ........................
    ........................
    .........KKKKKK.........
    .......KKFffffffKK......
    .....KKFFFFffffffdKK....
    .KKKKfFFFFFFffffffdKKKK.
    KffFFFFFFFFFfffffffffdfK
    KbbfFFFFFFFffffffffffbbK
    KKbKFFFFFFFffffffffffKbK
    KfKFFFFFFfffffffffffdKKK
    KfFFFFffffffffffffffdddK
    KfWWWffffffffffffffWWwdK
    KwWWWWWffffffffffWWWWWwK
    .KwWWWWWWffffffWWWWWWwK.
    .KvwWWWWWWWWWWWWWWWWwvK.
    ..KKvwwWWWWWWWWWWwwvKK..
    ....KKKKKKKKKKKKKKKK....`),
  /* where things go on the head: the eyes' top left corners, the nose, the mouth's middle, and where a hat sits */
  eyes:[5, 17], eyeY:9, nose:['KKKK', '.KK.'], noseAt:[10, 12], mouthAt:[12, 14], hat:[12, 5], ear:8, blush:[3, 18, 12],
  sit:both(`
    .....KfFWWWWW
    .....KfFfWWWW
    ....KfFffWWWW
    ....KfFffwWWW
    ....KfFffwWWW
    ...KfFffffwWW
    ...KfFffffwWW
    ...KfFfffffwW
    ..KfFffKffffw
    ..KfFfffKffff
    .KfFffffKfffd
    .KfFfffffKffd
    .KfffffffKffd
    .KffffffdKbbB
    .KdfffffdKbbB
    .KKddbbbbKbbK
    ...KKKKKKKKKK`, {F:'f'}),
  up:both(`
    .....KfFWWWWW
    .....KfFfWWWW
    ....KfFffWWWW
    ....KfFffWWWW
    ....KfFffWWWW
    ...KfFfffWWWW
    ...KfFfffWWWW
    ...KfFfffWWWW
    ..KfFffffwWWW
    ..KfFfffffWWW
    .KfFffffffwWW
    .KfFfffffffwW
    .KfffffffKfff
    .KffffffdKKfd
    .KdfffffdK.KK
    .KKddbbbbK...
    ...KKKKKKK...`, {F:'f'}),
  cut:[3, 6, 9, 2, 11, 5, 8, 4, 1], less:[6, 4, 2, 0, 0], headCut:{rows:[7, 10], cols:[8, 15, 7, 16]},
  tail:[g(`
    .....KKKK...
    ...KKWWWWK..
    ..KwWWWWWWK.
    ..KwWWWWWwK.
    .KvwwWWWwwK.
    .KfvwwWwvvfK
    .KfFfvvvfffK
    KfFFFffffffK
    KfFFFffffddK
    KfFFfffffddK
    KffFffffdddK
    .KfffffdddK.
    .KKddddddK..
    ...KKKKKK...`), g(`
    .......KKKK..
    .....KKWWWWK.
    ....KwWWWWWWK
    ...KwWWWWWWwK
    ...KvwwWWWwvK
    ..KfvvwwwvffK
    ..KfFffvffffK
    .KfFFFfffffdK
    .KfFFffffddK.
    KfFFfffffdK..
    KffffffddK...
    .KfffffddK...
    .KKddddKK....
    ...KKKK......`), g(`
    .........KKKK.
    .......KKWWWWK
    .....KKwWWWWWK
    ....KwwWWWWWwK
    ...KvvwwWWWwvK
    ..KffvvwwwvfK.
    .KfFFfffvfffK.
    .KfFFFffffdK..
    KfFFFffffdK...
    KfFFffffddK...
    KffffffddK....
    .KfffffdK.....
    .KKddddK......
    ...KKKK.......`)], tailAt:22,
  side:g(`
    .KKKKKKKKKKKKKK...
    KfFFFFFFFFFFfffKK.
    KfFFFFFFFffffffWWK
    KfFfffffffffffwWWK
    KfffffffffffffwWWK
    KfffffffffffffwWwK
    KffffddddddfffwwK.
    KffffKKKKKKffffKK.`),
  legs:[g(`
    .KfffdK...KffffK..
    KKffdK.....KfffKK.
    KbbdKKK...KKKdbbK.
    KbbKKbbK.KbbKKbbK.
    .KKK.KKK..KKK.KKK.`), g(`
    .KfffdK...KffffK..
    .KffdKK...KKffdK..
    .KKbbbK...KbbbKK..
    ..KbbKbK.KbKbbK...
    ..KKKKK...KKKKK...`), g(`
    .KfffdK...KffffK..
    .KfffdK...KfffdK..
    ..KbbbK....KbbbK..
    ..KbbbK....KbbbK..
    ..KKKKK....KKKKK..`), g(`
    .KfffdK...KffffK..
    .KKdffK...KdffKK..
    ..KKbbbK..KbbbK...
    ...KbKbbK.KbbKbK..
    ...KKKKK...KKKKK..`)],
  sideTail:[g(`
    ..KKKKK.......
    .KWWWwwKKK....
    KwWWWwfFFfKKKK
    KvwWwvfFFFffff
    .KvvvfffffffFf
    ..KKKdfffffffd
    .....KKKKddddd
    .........KKKKK`), g(`
    ..............
    ..KKKKK.......
    .KWWWwwKKKKKKK
    KwWWWwfFFfffff
    KvwWwvfFFFffff
    .KKvvffffffffd
    ...KKKKddddddd
    .......KKKKKKK`)],
  feet:g(`
    K22K
    K22K
    K23K
    K44K
    K44K
    .KK.`),
};

const otter = {
  fur:'TttrR', dull:{T:'t'},
  head:g(`
    ........KKKKKKKK........
    ......KKTTTTttttKK......
    .KKK.KTTTTTTTtttttK.KKK.
    KtnKKTTTTTTTTttttttKKntK
    KrtTTTTTTTTTtttttttttrrK
    .KKTTTTTTTTttttttttttKK.
    .KtTTTTTTTTtttttttttrrK.
    .KtTTTTTTTttttttttttrrK.
    .KtTTTTTcccccccctttttrK.
    KttTTTccccccccccccttttrK
    KttTTcccccccccccccctttrK
    KttTccccccccccccccccttrK
    KttTccccccccccccccccttrK
    KtttcccccccccccccccCttrK
    .KttCcccccccccccccCCtrK.
    .KrttCCcccccccccCCCttrK.
    ..KKrttCCCCCCCCCCttrKK..
    ....KKKKKKKKKKKKKKKK....`),
  low:g(`
    ........................
    ........KKKKKKKK........
    ......KKTTTTttttKK......
    .....KTTTTTTTtttttK.....
    .KKKKTTTTTTTTttttttKKKK.
    KtnTTTTTTTTTtttttttttntK
    KrtTTTTTTTTttttttttttrrK
    .KKTTTTTTTttttttttttrKK.
    .KtTTTTTcccccccctttttrK.
    KttTTTccccccccccccttttrK
    KttTTcccccccccccccctttrK
    KttTccccccccccccccccttrK
    KttTccccccccccccccccttrK
    KtttcccccccccccccccCttrK
    .KttCcccccccccccccCCtrK.
    .KrttCCcccccccccCCCttrK.
    ..KKrttCCCCCCCCCCttrKK..
    ....KKKKKKKKKKKKKKKK....`),
  eyes:[5, 17], eyeY:7, nose:['.KKKK.', 'KHKKKK', '.KKKK.', '..KK..'], noseAt:[9, 10], mouthAt:[12, 14], hat:[12, 3], ear:5, blush:[4, 18, 11], hair:[[2, 12], [1, 14], [21, 12], [22, 14]],
  up:both(`
    .....KtTccccc
    .....KtTccccc
    ....KtTTccccc
    ....KtTtccccc
    ...KtTTtccccc
    ...KtTttccccc
    ..KtTTttccccc
    ..KtTtttccccc
    .KtTTtttccccc
    .KtTttttccccC
    .KtTtttttccCC
    .KttttttttCCC
    .KtttttttttCC
    .Krtttttrrrrr
    .KKrrrrrKKKKK
    .KrRrRrRK....
    ..KKKKKKK....`, {T:'t'}),
  cut:[3, 6, 8, 1, 5, 10, 2, 7, 9], less:[6, 4, 2, 0, 0], headCut:{rows:[6, 7], cols:[9, 14, 8, 15]},
  tail:[g(`
    ..........KK.
    .........KttK
    ........KTtrK
    .......KTttrK
    ......KTttrK.
    ...KKKTtttrK.
    .KKTTTttrrK..
    KTTtttrrrK...
    KtttrrrKK....
    KKKKKKK......`), g(`
    .............
    ...........KK
    ..........KtK
    .........KTrK
    .......KKTtrK
    ...KKKKTTtrK.
    .KKTTTTttrK..
    KTTttttrrK...
    KttrrrrKK....
    KKKKKKK......`), g(`
    .............
    .............
    .............
    ..........KKK
    ........KKTtK
    ...KKKKKTTtrK
    .KKTTTTTttrK.
    KTTttttttrK..
    KttrrrrrrK...
    KKKKKKKKK....`)], tailAt:22,
  side:g(`
    ..KKKKKKKKKKKK....
    .KTTTTTTTTTTttKK..
    KtTTTTTTTTttttccK.
    KtTTTTTTtttttcccK.
    KttttttttttttcccK.
    KttttttttttttccCK.
    KrtttrrrrrrttCCCK.
    KrtttKKKKKKttttK..`),
  legs:[g(`
    .KtttrK...KttttK..
    KKttrK.....KtttKK.
    KrrrKKK...KKKrrrK.
    KRRKKrrK.KrrKKRRK.
    .KKK.KKK..KKK.KKK.`), g(`
    .KtttrK...KttttK..
    .KttrKK...KKttrK..
    .KKrrrK...KrrrKK..
    ..KRRKrK.KrKRRK...
    ..KKKKK...KKKKK...`), g(`
    .KtttrK...KttttK..
    .KtttrK...KtttrK..
    ..KrrrK....KrrrK..
    ..KRRRK....KRRRK..
    ..KKKKK....KKKKK..`), g(`
    .KtttrK...KttttK..
    .KKrttK...KrttKK..
    ..KKrrrK..KrrrK...
    ...KrKRRK.KRRKrK..
    ...KKKKK...KKKKK..`)],
  sideTail:[g(`
    ..............
    KKK...........
    KTtKKKK.......
    .KrTTTTKKKKKKK
    ..KKtttTTTTTTT
    ....KKrrtttttt
    ......KKKrrrrr
    .........KKKKK`), g(`
    ..............
    ..............
    KKKKKK........
    KTTTTTKKKKKKKK
    .KrtttTTTTTTTT
    ..KKKrrttttttt
    .....KKKKrrrrr
    .........KKKKK`)],
  feet:g(`
    K22K
    K22K
    K23K
    K44K
    K55K
    .KK.`),
  stone:g(`
    ..KKKK..
    .KHAAaK.
    KHAAAaaK
    KAAAaamK
    .KaammK.
    ..KKKK..`),
};

const frog = {
  fur:'Lllgg', dull:{L:'l'},
  head:g(`
    ...KKKKK........KKKKK...
    ..KLLLLLK......KlllllK..
    .KLLLLLLLK....KlllllllK.
    .KLLLLLLLKKKKKKlllllllK.
    .KLLLLLLLLLLlllllllllgK.
    .KLLLLLLLLLLlllllllllgK.
    KlLLLLLLLLLllllllllllggK
    KlLLLLLLLLlllllllllllggK
    KlLLLLLLLlllllllllllgggK
    KllLLLLllllllllllllggggK
    KllllllllllllllllllggggK
    KlyyyyyyyyyyyyyyyyyyyYgK
    .KyyyyyyyyyyyyyyyyyyYYK.
    .KKyyyyyyyyyyyyyyyyYYKK.
    ...KKKYyyyyyyyyyYYKKK...
    ......KKKKKKKKKKKK......`),
  eyes:[3, 16], eyeY:2, hat:[12, 4], ear:5, nostrils:[10, 7], noseAt:[12, 6], mouthAt:[12, 9], blush:[3, 18, 8],
  sit:both(`
    .....KlLyyyyyy
    ....KlLLyyyyyy
    .KKKKlLlyyyyyy
    KlLLKlLlyyyyyy
    KlLlKlLlyyyyyY
    KlLllKlllyyyYY
    KllllKlllyyYYY
    KglllKllgKKKKK
    KKgggKlggK....
    KlLllKlLllK...
    KKKKKKKKKKK...`, {L:'l'}),
  up:both(`
    .....KlLyyyyyy
    ....KlLLyyyyyy
    .KKKKlLyyyyyyy
    KlLLKlLyyyyyyy
    KlLlKlLyyyyyyY
    KlLllKlyyyyyYY
    KllllKllyyyYYY
    KglllKKllYYYYY
    KKgggKKKKKKKKK
    KlLlllK.......
    KKKKKKK.......`, {L:'l'}),
  cut:[3, 5, 1, 2, 4, 6], less:[3, 2, 1, 0, 0], headCut:{rows:[6, 8], cols:[9, 14, 8, 15]},
  side:g(`
    ....KKKKKKKKKK....
    ..KKLLLLLLLLllKK..
    .KlLLLLLLLllllyyK.
    KlLLLLLLllllllyyK.
    KlLLKKKKlllllyyyK.
    KlLKLLLlKllllyyYK.
    KllKLLlllKlllyYYK.
    KglKlllllKKlllYK..`),
  legs:[g(`
    .KgKllllgK.KllK...
    ..KKggggK..KllK...
    .KKKKKKKKK.KglK...
    KlLllllllKKlLllK..
    KKKKKKKKKKKKKKKK..`), g(`
    KKgglllgK..KllK...
    KlgKKKKK....KllK..
    KLlK.........KlK..
    KllK.........KllK.
    .KK...........KK..`)],
  feet:g(`
    .K22K
    .K22K
    .K23K
    .K23K
    K222K
    KKKKK`),
};
export const ANIMALS = {fox, otter, frog};

/* ---------- shared: faces, arms, and things to wear and hold ---------- */
export const EYES = {
  open:['HK', 'KK', 'KK'], half:['..', 'KK', 'KK'], wide:['.KK.', 'KHKK', 'KKKK', 'KKKK', '.KK.'], shut:['KKKK'], happy:['.KK.', 'K..K'], sad:['HK', 'KK'], tight:['KK..', '..KK', 'KK..'],
  /* a frog's are on top of its head, and bigger */
  bigOpen:['yKKKK', 'yHHKK', 'yHKKK', 'yKKKK'], bigHalf:['lllll', 'KKKKK', 'yHKKK', 'yKKKK'], bigWide:['yKKKK', 'yHHKK', 'yHKKK', 'yKKKK'], bigShut:['K...K', '.KKK.'], bigHappy:['.KKK.', 'K...K'], bigSad:['.KKKK', 'yHHKK', 'yHKKK'], bigTight:['KKK..', '..KKK', 'KKK..'],
};
export const MOUTHS = {
  rest:['K....K', '.KKKK.'], smile:['K......K', '.KKKKKK.'], flat:['KKKK'], open:['KKKKKKKK', 'KePPPPeK', '.KKKKKK.'], talk:['KKKKKK', '.KePPK', '..KKK.'], o:['.KK.', 'KPPK', '.KK.'], sad:['.KKKK.', 'K....K'], side:['..KKK'],
  wideRest:['K................K', '.KKKKKKKKKKKKKKKK.'], wideSmile:['K................K', '.KKKKKKKKKKKKKKKK.'], wideFlat:['.KKKKKKKKKKKKKKKK.'], wideOpen:['KKKKKKKKKKKKKKKKKK', 'KeePPPPPPPPPPPPeeK', '.KKeePPPPPPPPeeKK.', '...KKKKKKKKKKKK...'],
  wideTalk:['.KKKKKKKKKKKKKKKK.', '..KeePPPPPPPPeeK..', '...KKKKKKKKKKKK...'], wideO:['....KKKKKKKK....', '...KePPPPPPeK...', '....KKKKKKKK....'], wideSad:['..KKKKKKKKKKKKKK..', 'KK..............KK'], wideSide:['.......KKKKKKKKKKK'],
};
/* the arm on your left, as you look at it. Each has where its top left goes, from the middle of the neck */
export const ARMS = {
  rest:[-12, 6, g(`
    .KKK....
    K212KKK.
    K222224K
    .KK2244K
    ...KKKK.`)],
  raised:[-16, -5, g(`
    .KKK...
    K444K..
    K444K..
    K212K..
    K212K..
    .K122K.
    ..K122K
    ...KKKK`)],
  wave:[-17, -5, g(`
    .KKK....
    K444K...
    K4442K..
    .K2122K.
    ..K122K.
    ..K122K.
    ...K122K
    ....KKKK`)],
  out:[-18, -2, g(`
    .KKK....
    K444K...
    K4422KK.
    .KK2122K
    ...K1222
    ....KKKK`)],
  chin:[-11, -2, g(`
    ....KKK.
    ..KK444K
    .K12244K
    K1222KK.
    K222K...
    .KKK....`)],
  hold:[-11, 5, g(`
    .KKKK..
    K21244K
    K22244K
    .KKKKK.`)],
};
export const SCARF = both(`
  .KKKKKKKK
  KsSSSSSSS
  KzsSSSSSS
  .KKzsssss`);
export const KNOT = [g(`
  sSsK
  zsSK
  KsSK
  KzsK
  .KK.`), g(`
  sSsK.
  zsSsK
  .KsSK
  ..KzK
  ...K.`)];
export const BOW = both(`
  KKK.KK
  KEEKEE
  KEEEKE
  KeeKee
  KKK.KK`, {E:'E'});
export const SIDE_SCARF = g(`
  KKKKKK..
  KsSSSsKK
  .KKzssSs
  ...KKKKK`);
export const HATS = {
  cap:g(`
    .........KKKK.........
    .....KKKKNNNNKKKK.....
    .KKKKNNNNmmNNNNNNKKKK.
    KNNNNNNNNNNNNNNNNNNNNK
    .KKKKNNNNNNNNNNNNKKoK.
    ....KKKKNNNNNNKKKKKoK.
    ....KNNNKKKKKKNNNK.oK.
    ....KNNNNNNNNNNNNKKOOK
    ....KNNNNNNNNNNNNKKOoK
    .....KKKKKKKKKKKK..KK.`),
  beanie:g(`
    ........KAAK........
    .......KAHAaK.......
    .......KaAaaK.......
    .....KKKKKKKKKK.....
    ...KKEEEEEEeeeeKK...
    ..KEEEEEEEEeeeeeeK..
    ..KEEEeEEEeEEeeeeK..
    ..KEEEEEEEEeeeeeeK..
    ..KAAaAAaAAaAAaAaK..
    ..KAAaAAaAAaAAaAaK..
    ...KKKKKKKKKKKKKK...`),
  crown:g(`
    .K......KK......K.
    KOK....KOOK....KOK
    KOOK..KOOOoK..KOoK
    KOOOKKOOOOooKKOooK
    KOOOOOOEEooooooooK
    KOOXOOOEeoooXooooK
    KoooooooooooooqqqK
    .KKKKKKKKKKKKKKKK.`),
};
/* headphones: what goes over the top */
export const BAND = g(`
  ......KKKKKKKKKKKKKK......
  ....KKNNmmmmmmNNNNNNKK....
  ...KNNKKKKKKKKKKKKKKNNK...
  ..KNKK..............KKNK..
  .KNK..................KNK.
  .KK....................KK.`);
/* worn by the oldest: a gold star on its scarf */
export const STAR = ['..KK..', '.KOOK.', 'KOOOoK', 'KOOooK', '.KooK.', '..KK..'];
/* round glasses: one side, and the bridge is drawn to fit */
export const LENS = ['.KKKK.', 'KA..HK', 'K....K', 'K....K', 'K....K', '.KKKK.'];
/* a frog's sit on the end of its nose, under its eyes */
export const READERS = ['.OOOO....OOOO.', 'OHAAAOOOOHAAAo', 'OAAAao..oAAAao', '.oooo....oooo.'];
export const CUP = g(`
  .KKK.
  KEEKK
  KEEeK
  KEEeK
  KEEeK
  KEeKK
  .KKK.`);
export const BOOK = both(`
  ..KKKKKKKKK
  .KWWWWWWWwK
  KEKWaaaaWwK
  KEKWWWWWWwK
  KEKWaaaaWwK
  KEKWWWWWWwK
  KeKKKKKKKKK
  KeeeeeeeeeK
  .KKKKKKKKKK`);
export const LEDGE = g(`
  .KKKK.
  K4224K
  K4444K
  .KKKK.`);
/* a parachute, its top */
export const CANOPY = both(`
  ...........KKKKKKK
  ........KKKSSSSWWW
  ......KKSSSSSSWWWW
  ....KKWWSSSSSSWWWW
  ...KWWWSSSSSSWWWWW
  ..KWWWWSSSSSSWWWWW
  .KWWWWSSSSSSSWWWWW
  .KWWWWSSSSSSSWWWWW
  KwWWWsSSSSSSSWWWWW
  KwwWWsSSSSSSwWWWWW
  KwwwsssSSSSSwwWWWW
  KKKwKsssKKssKKwwWW
  .K.KK.KK..KK..KKKK`, {S:'s', W:'w', w:'v', s:'z'});
/* little things in the air round them. With a line round them, so they show on a light page and on a dark one */
export const BITS = {
  heart:['.KK.KK.', 'KEEKEEK', 'KEPEEeK', 'KEEEEeK', '.KEEeK.', '..KeK..', '...K...'],
  sweat:['..K..', '.KXK.', 'KXHxK', 'KXXxK', '.KKK.'],
  bang:['KKKK', 'KEEK', 'KEEK', 'KEEK', 'KKKK', 'KEEK', 'KKKK'],
  ask:['.KKKKK.', 'KKHHHKK', 'KHKKKHK', 'KKKKHHK', '..KHHK.', '..KKKK.', '..KHHK.', '..KKKK.'],
  z:['KKKKKK', 'KHHHHK', 'KKKHKK', 'KKHKKK', 'KHHHHK', 'KKKKKK'],
  puff:['.AA.', 'AHHa', 'AHaa', '.aa.'], speck:['Aa', 'aa'], mini:['.O.', 'OOO', '.o.'], gnat:['A.A', '.K.'],
};
