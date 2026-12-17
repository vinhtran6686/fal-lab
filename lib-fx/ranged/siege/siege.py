"""lib-fx / ranged / siege: lobbed shells for a high camera (fxkit). a = the muzzle, b = where it lands.
A long high arc, a smoke trail strung along the whole arc, the shell's shadow running along the straight floor line below it, a warning seal that opens at the target before the shell lands,
then a blast with a flat ring, dust and debris."""
from fxkit import Effect, Layer, Life

TAGS = ["ranged", "siege", "one-shot", "anchor:caster", "target:b", "topdown"]
_shell = Effect("shell", title="Đạn pháo cầu vồng", space="travel", weight="heavy", pal="fire", reach=380, extent=300, tags=["heavy", "lob"],
    desc="a muzzle blast and smoke, a dark shell on a high arc leaving a long string of smoke puffs, its shadow slides along the floor under it, a seal opens at the target, "
         "the shell lands in a blast with a flat ring, dust and debris",
    layers=[
        Layer("runecircle", id="mark", role="ground", at="b", z="back", plane=("ground", 0.4), life=Life(-0.3, 0.2, 0.1, 0.3), r=46, points=6, skip=2, ticks=16, spin=0.4, width=3),
        Layer("star",       id="muzzle", role="flash", at="a", life=Life(-0.3, 0.033, 0.0, 0.12), n=5, length=70, width=34, arc=(-40, 40), minor=2),
        Layer("dust",       id="muzzle_smoke", role="smoke", at="a", z="back", life=Life(-0.3, 0.1, 0.05, 0.45), tone="dark", reach=70, height=36),
        Layer("groundshadow", role="accent", z="back", life=Life(-0.3, 0.3, 0.0, 0.12), r=22),
        Layer("puffs",      role="smoke", z="back", life=Life(-0.3, 0.3, 0.15, 0.6), n=16, size=20, bend=0.45, rise=18),
        Layer("bolt",       role="primary", life=Life(-0.3, 0.3, 0.0, 0.1), bend=0.45, r=13, tail=230, width=0.7),
        Layer("ring",       role="secondary", at="b", z="back", life=Life(0.0, 0.1, 0.0, 0.22), r=(18, 120), width=12, squash=0.4),
        Layer("star",       role="core", at="b", life=Life(0.0, 0.066, 0.033, 0.3), n=7, length=110, width=46),
        Layer("dust",       id="blast_dust", role="smoke", at="b", z="back", life=Life(0.033, 0.1, 0.1, 0.65), tone="dark", reach=170, height=60),
        Layer("scraps",     role="particles", at="b", life=Life(0.033, 0.033, 0.0, 0.75), n=12, arc=(30, 150), speed=(220, 520), gravity=900, floor=True, r0=30),
    ])
EFFECTS = {
    "shell": _shell,
    "mortar": _shell.variant("mortar", title="Cối độc", pal="poison", weight="medium", tags=["medium", "gas"],
        desc="a lighter lobbed canister in toxic colours: the blast leaves a green cloud",
        layers={"puffs": {"n": 12, "size": 16}, "bolt": {"r": 10, "tail": 180}, "mark": {"r": 36}}),
    "catapult": _shell.variant("catapult", title="Máy bắn đá", pal="earth", weight="heavy", tags=["heavy", "stone"],
        desc="a huge boulder on a very high slow arc: short trail, a heavy landing with big chunks",
        layers={"bolt": {"bend": 0.6, "r": 20, "tail": 120, "width": 1.0}, "puffs": {"bend": 0.6, "n": 8, "size": 22}, "muzzle": False, "muzzle_smoke": {"reach": 100},
                "scraps": {"n": 16, "size": 26}}),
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
