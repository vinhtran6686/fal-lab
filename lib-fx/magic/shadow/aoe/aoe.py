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
