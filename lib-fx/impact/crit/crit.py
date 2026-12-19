"""lib-fx / impact / crit: a hit that breaks the surface (fxkit; kind `fracture`)."""
from fxkit import Effect, Layer, Life

TAGS = ["impact", "crit", "one-shot", "anchor:contact"]
_shatter = Effect("shatter", title="Vỡ kính", space="point", weight="heavy", pal="holy", extent=190, tags=["heavy", "glass"],
    desc="a white core blooms and cracks race out from it with side branches and ring cracks; the plates between them pop off and fall as shards",
    layers=[
        Layer("ring",     role="secondary", z="back", life=Life(0.033, 0.08, 0.0, 0.2), r=(14, 90), width=9),
        Layer("fracture", role="primary",   life=Life(0.0, 0.08, 0.2, 0.45)),
        Layer("star",     role="flash",     life=Life(0.0, 0.033, 0.0, 0.1), n=6, length=70, width=28, minor=2),
        Layer("scraps",   role="particles", life=Life(0.05, 0.033, 0.0, 0.7), n=8, arc=(-180, 180), speed=(140, 340), gravity=500, size=12),
    ])
EFFECTS = {
    "shatter": _shatter,
    "frost": _shatter.variant("frost", title="Băng nứt", pal="ice", weight="medium", tags=["medium", "ice"],
        desc="the same crack in ice colours with fewer, longer arms",
        layers={"fracture": {"arms": 6, "reach": 130, "chords": 1}}),
    "ember": _shatter.variant("ember", title="Nứt dung nham", pal="fire", tags=["heavy", "lava"],
        desc="a lava crack: more ring cracks, fat roots",
        layers={"fracture": {"arms": 11, "width": 7, "chords": 3, "shards": 14}}),
}
