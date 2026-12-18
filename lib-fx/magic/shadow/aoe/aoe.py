"""lib-fx / magic / shadow / aoe: darkness that opens under the target (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["magic", "shadow", "aoe", "one-shot", "anchor:ground"]
_void = Effect("void", title="Hố hư không", space="ground", weight="heavy", pal="shadow", extent=300, tags=["heavy", "dark"],
    desc="a dark horned cloud wells up over a flat black ring, pale violet tongues lick up out of it and wisps drift off; it tears "
         "and is eaten from the inside out",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.12, 0.1, 0.35), r=(24, 130), width=18, squash=0.3),
        Layer("smoke",  role="smoke", z="back",     life=Life(0.0, 0.16, 0.2, 0.65), height=160, width=170, n=5, dark=True, linger=2.4),
        Layer("flames", role="primary",             life=Life(0.033, 0.1, 0.1, 0.5), n=4, height=140, width=90, fan=50, linger=3.0),
        Layer("embers", role="particles",           life=Life(0.15, 0.05, 0.3, 0.45), n=8, area=(80, 30), rise=(20, 50)),
    ])
EFFECTS = {
    "void": _void,
    "grasp": _void.variant("grasp", title="Tay bóng tối", weight="medium", tags=["medium", "grab"],
        desc="long thin dark claws reach up out of a smaller cloud: a binding effect",
        layers={"flames": {"n": 5, "height": 200, "width": 70, "fan": 60, "minor": 3}, "smoke": {"height": 110, "width": 120}}),
}

# ---- second formula set: fields instead of shape stacks (kinds `vortex`, `tendrils`)
EFFECTS["maw"] = Effect("maw", title="Miệng xoáy", space="ground", weight="heavy", pal="shadow", extent=300, tags=["heavy", "vortex"],
    desc="spiral arms of dark turn around a black core lying on the ground, a flat ring around it, wisps rise; the arms wind in and are eaten",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.12, 0.2, 0.25), r=(24, 130), width=14, squash=0.3),
        Layer("vortex", role="primary", plane=("ground", 0.34), life=Life(0.0, 0.25, 0.5, 0.45)),
        Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=7, arc=(-180, 180), length=90, width=24),
        Layer("embers", role="particles", life=Life(0.15, 0.05, 0.6, 0.7), n=9, area=(70, 20), rise=(20, 60)),
    ])
EFFECTS["reach"] = Effect("reach", title="Xúc tu", space="ground", weight="heavy", pal="shadow", extent=300, tags=["heavy", "tendril", "topdown"],
    desc="a dark pool opens on the floor and six thick feelers with club tips grow out of it at scattered roots, sway on a travelling wave, then wither from the tips",
    layers=[
        Layer("pool",     role="ground", z="back", plane=("ground", 0.4), life=Life(0.0, 0.2, 0.5, 0.5), r=80),
        Layer("ring",     role="secondary", z="back", life=Life(0.0, 0.12, 0.0, 0.25), r=(20, 110), width=12, squash=0.4),
        Layer("tendrils", role="primary", life=Life(0.0, 0.25, 0.3, 0.45)),
        Layer("star",     role="flash", plane=("ground", 0.4), life=Life(0.0, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=70, width=22),
        Layer("embers",   role="particles", life=Life(0.15, 0.05, 0.5, 0.55), n=8, area=(60, 30), rise=(20, 50))])
