"""lib-fx / ranged / siege: lobbed shells for a high camera (fxkit). a = the muzzle, b = where it lands.
A long high arc, a smoke trail strung along the whole arc, the shell's shadow running along the straight floor line below it, a warning seal that opens at the target before the shell lands,
then a blast with a flat ring, dust and debris."""
from fxkit import Effect, Layer, Life

TAGS = ["ranged", "siege", "one-shot", "anchor:caster", "target:b", "topdown"]
_shell = Effect("shell", title="Đạn pháo cầu vồng", space="travel", weight="heavy", pal="fire", reach=380, extent=300, tags=["heavy", "lob", "ref-2026-12-17"],
    desc="redrawn from the explosive-thrower and explosion sheets: a jagged flame-star muzzle flash and a dark cel smoke puff, the shell on a high arc leaving ONE long "
         "grey smoke ribbon strung along the whole arc (born thin at the shell, swelling and ragged behind it), its shadow sliding along the floor, a seal opening at the "
         "target; the landing is a white-yellow fireball with swirl lines over a dark brown smoke mass, fire blobs with comet tails, a flat ring and a ring of cel dust",
    layers=[
        Layer("runecircle", id="mark", role="ground", at="b", z="back", plane=("ground", 0.4), life=Life(-0.35, 0.2, 0.15, 0.3), r=46, points=6, skip=2, ticks=16, spin=0.4, width=3),
        Layer("celdust",    id="muzzle_smoke", role="smoke", at="a", z="back", life=Life(-0.35, 0.1, 0.05, 0.5), tone="dark", reach=60, height=40, groups=1, puffs=3),
        Layer("muzzleflash", id="muzzle", role="flash", at=("a", 0, 10), life=Life(-0.35, 0.033, 0.033, 0.12), length=80, width=56),
        Layer("groundshadow", role="accent", z="back", life=Life(-0.35, 0.35, 0.0, 0.12), r=22),
        Layer("smoketrail", id="trail", role="smoke", z="back", life=Life(-0.35, 0.35, 0.15, 0.6), bend=0.45, width=28),
        Layer("bolt",       role="primary", life=Life(-0.35, 0.35, 0.0, 0.1), bend=0.45, r=13, tail=60, width=0.7),
        Layer("ring",       role="secondary", at="b", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(18, 120), width=12, squash=0.4),
        Layer("fireball",   id="blast", role="core", at=("b", 0, 18), life=Life(0.0, 0.08, 0.06, 0.45), r=58),
        Layer("celdust",    id="blast_dust", role="smoke", at="b", z="back", life=Life(0.05, 0.12, 0.1, 0.6), tone="light", reach=150, height=46, groups=5, depth=0.8, puffs=5),
    ])
EFFECTS = {
    "shell": _shell,
    "mortar": _shell.variant("mortar", title="Cối độc", pal="poison", weight="medium", tags=["medium", "gas"],
        desc="a lighter lobbed canister in toxic colours: a thinner trail, a green fireball with less smoke",
        layers={"trail": {"width": 20}, "bolt": {"r": 10}, "mark": {"r": 36}, "blast": {"r": 44, "smoke": 0.7}, "blast_dust": {"reach": 110, "groups": 4}}),
    "catapult": _shell.variant("catapult", title="Máy bắn đá", pal="earth", weight="heavy", extent=360, tags=["heavy", "stone"],
        desc="a huge boulder on a very high slow arc: a thick dusty trail, no muzzle flash, a heavy landing with a big dust ring and chunks",
        layers={"bolt": {"bend": 0.6, "r": 20, "tail": 40, "width": 1.0}, "trail": {"bend": 0.6, "width": 30, "rough": 0.4}, "muzzle": False,
                "muzzle_smoke": {"reach": 90, "height": 50}, "blast": {"r": 40, "blobs": 0, "rays": 0, "smoke": 1.2}, "blast_dust": {"height": 50, "groups": 5}}),
    "ballista": Effect("ballista", title="Nỏ công thành", space="travel", weight="medium", pal="steel", reach=380, extent=260, tags=["medium", "bolt", "topdown"],
        desc="a long fast bolt on a flat path with a thin streak behind it and a long shadow line, lands with a small blast stuck in the ground",
        layers=[
            Layer("groundshadow", role="accent", z="back", life=Life(-0.3, 0.3, 0.0, 0.12), r=12),
            Layer("bolt",   role="primary", life=Life(-0.3, 0.3, 0.0, 0.1), r=8, tail=260, width=0.55),
            Layer("ring",   role="secondary", at="b", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(10, 70), width=8, squash=0.4),
            Layer("star",   role="core", at="b", life=Life(0.0, 0.05, 0.0, 0.25), n=5, length=70, width=26),
            Layer("dust",   role="smoke", at="b", z="back", life=Life(0.033, 0.1, 0.05, 0.5), tone="light", reach=100, height=34),
            Layer("scraps", role="particles", at="b", life=Life(0.033, 0.033, 0.0, 0.6), n=8, arc=(30, 150), speed=(160, 380), gravity=700, floor=True, r0=20)]),
}
