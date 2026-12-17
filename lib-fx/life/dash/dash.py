"""lib-fx / life / dash: a quick move (fxkit; kind `wake`). a = where the character is, b = where it goes (the trail runs the other way)."""
from fxkit import Effect, Layer, Life

TAGS = ["life", "dash", "one-shot", "anchor:feet"]
_wake = Effect("wake", title="Vệt lướt", space="aim", weight="medium", pal="wind", extent=240, tags=["medium", "trail"],
    desc="four ribbons trail behind the mover, fanned out and thinning with a travelling wobble; a puff of dust at the start",
    layers=[
        Layer("dust",   role="smoke", z="back", life=Life(0.0, 0.1, 0.0, 0.45), tone="light", reach=70, height=26),
        Layer("wake",   role="primary",           life=Life(0.0, 0.08, 0.1, 0.3)),
        Layer("star",   role="flash", life=Life(0.0, 0.033, 0.0, 0.1), n=3, length=40, width=16, arc=(150, 210)),
        Layer("scraps", role="particles",         life=Life(0.033, 0.033, 0.0, 0.5), n=6, arc=(140, 220), speed=(140, 320), gravity=100),
    ])
EFFECTS = {
    "wake": _wake,
    "blaze": _wake.variant("blaze", title="Lướt lửa", pal="fire", weight="heavy", tags=["heavy", "fire"],
        desc="six fat burning ribbons",
        layers={"wake": {"n": 6, "width": 16, "length": 200}}),
    "shadow": _wake.variant("shadow", title="Lướt bóng", pal="shadow", weight="light", tags=["light"],
        desc="two long thin dark ribbons",
        layers={"wake": {"n": 2, "width": 9, "length": 220, "spread": 12}}),
}
