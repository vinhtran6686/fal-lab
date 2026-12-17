"""lib-fx / ranged / siege: lobbed shells (fxkit; kind `puffs` + `bolt`). a = the muzzle, b = where it lands."""
from fxkit import Effect, Layer, Life

TAGS = ["ranged", "siege", "one-shot", "anchor:caster", "target:b"]
_shell = Effect("shell", title="Đạn pháo", space="travel", weight="heavy", pal="fire", reach=300, extent=240, tags=["heavy", "lob"],
    desc="a muzzle blast, a dark shell on a high bowed path with a string of smoke puffs left behind it, then a blast, debris and a flat ring where it lands",
    layers=[
        Layer("star",   id="muzzle", role="flash", at="a", life=Life(-0.3, 0.033, 0.0, 0.12), n=5, length=70, width=34, arc=(-40, 40), minor=2),
        Layer("puffs",  role="smoke", z="back",     life=Life(-0.3, 0.3, 0.15, 0.55)),
        Layer("bolt",   role="primary",             life=Life(-0.3, 0.3, 0.0, 0.1), bend=0.25, r=12, tail=60, width=0.7),
        Layer("ring",   role="secondary", at="b", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(18, 110), width=11, squash=0.45),
        Layer("star",   role="core", at="b",        life=Life(0.0, 0.066, 0.033, 0.3), n=7, length=100, width=44),
        Layer("scraps", role="particles", at="b",   life=Life(0.033, 0.033, 0.0, 0.65), n=11, arc=(30, 150), speed=(200, 480), gravity=900),
    ])
EFFECTS = {
    "shell": _shell,
    "mortar": _shell.variant("mortar", title="Cối phóng", pal="poison", weight="medium", tags=["medium", "gas"],
        desc="a lighter lobbed shell in toxic colours",
        layers={"puffs": {"n": 7, "size": 16}, "bolt": {"r": 9}}),
}
