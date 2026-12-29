"""The Tallow Duchess: a candle that was made a lady and is slowly being unmade.
Each part of her is modelled on its own (duchess_head, duchess_hair, duchess_body); here she is dressed."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
import lib
from duchess_head import build_head
from duchess_hair import build_hair
from duchess_body import PIECES

reset()
HEAD = Matrix.Translation((0, -.008, 1.912)) @ Euler((.03, .035, .09)).to_matrix().to_4x4() @ Matrix.Scale(.296, 4)
def count(name, start): print('INFO', name, sum(len(o.data.vertices) for o in lib._parts[start:]))
n = mark(); build_head(HEAD, hidden=True); count('face', n)
n = mark(); build_hair(HEAD); count('hair', n)
for name, make in PIECES.items(): n = mark(); make(); count(name, n)
if os.environ.get('PREVIEW'):
    preview('duchess', [(18, .5, 6.4), (-50, .5, 6.4), (180, .5, 6.4)], aim=(0, .02, 1.20), key=1.6)
    preview('bustup', [(14, .1, 2.6), (-38, .1, 2.6), (70, .1, 2.6)], aim=(0, 0, 1.78), key=1.0)
else:
    o = join(); thin(o, .5); paint(o, ao_dist=.35, samples=96, ao_floor=.16); export([rig(o), o], 'duchess')
