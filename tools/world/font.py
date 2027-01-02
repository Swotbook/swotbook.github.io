"""The site's pixel font: Jersey 10 and Jersey 15 (SIL Open Font License 1.1), made bigger on the same grid so they sit beside Inter at the
same font size, and with only the letters the site uses. Given their own names, as the licence asks of changed versions.
It needs fonttools and brotli, and the two fonts from npm (@fontsource/jersey-10 and @fontsource/jersey-15) unpacked side by side in one folder:
   python3 tools/world/font.py <that folder>"""
from fontTools.ttLib import TTFont
from fontTools import subset
import os, sys
D = os.path.join(sys.argv[1], ''); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../fonts/')
U = 'U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+2022,U+2026,U+20AC,U+2212'
for src, name, upm in (('jersey-10', 'Swot Pixel', 1100), ('jersey-15', 'Swot Pixel Fine', 1006)):
    o = subset.Options(); o.layout_features = ['kern', 'liga']; o.flavor = 'woff2'; o.hinting = False; o.desubroutinize = True; o.name_IDs = ['*']; o.notdef_outline = True
    f = subset.load_font(f'{D}{src}/files/{src}-latin-400-normal.woff2', o); s = subset.Subsetter(o); s.populate(unicodes=subset.parse_unicodes(U)); s.subset(f); f['head'].unitsPerEm = upm
    for r in f['name'].names:
        if r.nameID in (1, 3, 4, 6, 16): r.string = name.replace(' ', '') if r.nameID == 6 else name
    p = OUT + name.lower().replace(' ', '-') + '.woff2'; subset.save_font(f, p, o); print(name, os.path.getsize(p), 'bytes', len(f.getGlyphOrder()), 'glyphs')
