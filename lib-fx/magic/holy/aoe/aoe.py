"""lib-fx / magic / holy / aoe: light from above (fxkit)."""
from fxkit import Effect, Layer, Life

TAGS = ["magic", "holy", "aoe", "one-shot", "anchor:ground"]
_pillar = Effect("pillar", title="Cột sáng", space="ground", weight="heavy", pal="holy", extent=320, tags=["heavy", "vertical"],
    desc="a tall narrow column of pale light stands on the point, a halo ring spreads flat under it, golden motes rise along it; "
         "the column is eaten from its edges and the motes outlast it",
    layers=[
        Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.12, 0.1, 0.35), r=(24, 120), width=12, squash=0.3),
        Layer("flames", role="primary",             life=Life(0.0, 0.1, 0.2, 0.55), n=3, height=250, width=64, fan=24, minor=3, linger=2.8),
        Layer("star",   role="core", plane=("ground", 0.4), life=Life(0.0, 0.05, 0.033, 0.25), n=8, arc=(-180, 180), length=100, width=28, even=0.7),
        Layer("embers", role="particles",           life=Life(0.15, 0.05, 0.35, 0.45), n=10, area=(50, 60), rise=(40, 90)),
    ])
EFFECTS = {
    "pillar": _pillar,
    "judgement": _pillar.variant("judgement", title="Phán xét", weight="heavy", pal="sun", tags=["heavy", "strike"],
        desc="the light arrives as a bolt: a gold forked strike and a white flash on the ground inside the column",
        layers={"flames": {"n": 3, "height": 200, "width": 90}}),
}
EFFECTS["judgement"].layers.insert(2, Layer("lightning", role="primary", life=Life(0.0, 0.05, 0.08, 0.3), height=260, width=17, forks=2, spread=0.1, drift=15))
