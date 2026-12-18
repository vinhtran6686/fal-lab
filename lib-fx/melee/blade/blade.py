"""lib-fx / melee / blade: sword cuts seen from a high, tilted-down camera (fxkit; kinds `groundslash` on the floor plane, `claw` in the screen plane).
Ground cuts lie on a floor circle squashed to k = 0.45 around the feet; vertical cuts stand in the screen plane. a = the feet / contact point, b = ahead."""
from fxkit import Effect, Layer, Life

TAGS = ["melee", "blade", "one-shot", "anchor:feet"]
G = ("ground", 0.45)


def ground(name, title, desc, pal="steel", weight="medium", tags=(), a0=-95, sweep=190, r=85, thick=26, echoes=2, extra=(), life=None):
    base = [
        Layer("ring",        role="secondary", z="back", plane=("ground", 0.4), life=Life(0.0, 0.08, 0.0, 0.18), r=(14, int(r * 0.9)), width=8, squash=1.0),
        Layer("groundslash", role="primary", plane=G, life=life or Life(0.0, 0.1, 0.05, 0.3), r=r, a0=a0, sweep=sweep, thick=thick, echoes=echoes),
        Layer("star",        role="flash", plane=("ground", 0.4), life=Life(0.05, 0.033, 0.0, 0.1), n=5, arc=(-180, 180), length=int(r * 0.7), width=22, even=0.6),
        Layer("scraps",      role="particles", life=Life(0.05, 0.033, 0.0, 0.55), n=9, arc=(-180, 180), speed=(160, 380), gravity=300, floor=True, r0=int(r * 0.6)),
        Layer("dust",        role="smoke", z="back", life=Life(0.05, 0.1, 0.05, 0.5), tone="light", reach=int(r * 1.3), height=32),
    ] + list(extra)
    return Effect(name, title=title, space="ground", weight=weight, pal=pal, extent=int(r * 2.2 + 60), desc=desc, tags=["topdown", "blade"] + list(tags), layers=base)


EFFECTS = {
    "cross": Effect("cross", title="Chém chữ X", space="aim", weight="medium", pal="steel", extent=260, tags=["medium", "cross"],
        desc="two long thin cuts cross one after the other and a white star flashes where they meet; sparks fly",
        layers=[
            Layer("claw",   role="primary", life=Life(0.0, 0.12, 0.08, 0.35), n=2, cross=True, slant=42, spacing=0, length=220, width=13, bend=0.12),
            Layer("star",   role="flash", life=Life(0.066, 0.033, 0.0, 0.12), n=4, length=80, width=26, minor=2),
            Layer("scraps", role="particles", life=Life(0.066, 0.033, 0.0, 0.55), n=9, arc=(-180, 180), speed=(180, 420), gravity=200)]),
    "swing": ground("swing", "Chém quét nửa vòng", "a half-circle swing on the floor around the feet: a tapered band with a white leading edge and two dimmer echoes, a flat ring, dust and sparks"),
    "backhand": ground("backhand", "Chém ngược tay", "the same swing the other way round, from the upper side to the lower side", a0=95, sweep=-190, pal="frost", tags=["reverse"]),
    "spin": ground("spin", "Chém xoay 360", "a full turn: the band runs all the way round the feet and closes on itself", pal="sun", weight="heavy", a0=-90, sweep=360, r=78, thick=28, tags=["heavy", "spin"]),
    "whirl": ground("whirl", "Lốc kiếm", "two turns: the band spirals round twice with a long tail, wind lines streak outwards", pal="wind", weight="heavy", a0=-90, sweep=720, r=84, thick=22, echoes=3, tags=["heavy", "spin"],
        life=Life(0.0, 0.2, 0.1, 0.35),
        extra=[Layer("lines", role="accent", plane=("ground", 0.45), life=Life(0.0, 0.1, 0.05, 0.3), n=10, length=130, width=4, spread=170, dir=0, lead=60)]),
    "fan": ground("fan", "Chém quạt ba", "three short cuts fan out ahead one after another", pal="steel", weight="medium", a0=-45, sweep=60, r=105, thick=22, echoes=1, tags=["fan"],
        extra=[Layer("groundslash", id="cut2", role="primary", plane=G, life=Life(0.07, 0.1, 0.05, 0.3), r=105, a0=-30, sweep=60, thick=22, echoes=1),
               Layer("groundslash", id="cut3", role="primary", plane=G, life=Life(0.14, 0.1, 0.05, 0.3), r=105, a0=-15, sweep=60, thick=22, echoes=1)]),
    "chop": Effect("chop", title="Bổ dọc", space="ground", weight="heavy", pal="frost", extent=260, tags=["topdown", "heavy", "vertical"],
        desc="an overhead chop: one tall vertical cut in the screen plane, then a crack line runs along the floor ahead of it with a flat ring and dust where it lands",
        layers=[
            Layer("lines",  role="accent", plane=("ground", 0.45), life=Life(0.05, 0.08, 0.05, 0.3), n=3, length=150, width=7, spread=26, dir=0),
            Layer("ring",   role="secondary", z="back", life=Life(0.05, 0.08, 0.0, 0.2), r=(16, 100), width=10, squash=0.4),
            Layer("claw",   role="primary", at=("a", 0, 70), life=Life(0.0, 0.1, 0.06, 0.3), n=1, slant=90, bend=0.18, length=190, width=26, spacing=0),
            Layer("star",   role="flash", plane=("ground", 0.4), life=Life(0.07, 0.033, 0.0, 0.1), n=6, arc=(-180, 180), length=90, width=26, even=0.6),
            Layer("scraps", role="particles", life=Life(0.07, 0.033, 0.0, 0.6), n=11, arc=(30, 150), speed=(200, 440), gravity=800, floor=True, r0=30),
            Layer("dust",   role="smoke", z="back", life=Life(0.07, 0.1, 0.05, 0.5), tone="light", reach=140, height=36)]),
    "rising": Effect("rising", title="Hất lên", space="ground", weight="medium", pal="holy", extent=240, tags=["topdown", "vertical"],
        desc="an uppercut: a bowed cut sweeps up in the screen plane, sparks lift with it",
        layers=[
            Layer("ring",   role="secondary", z="back", life=Life(0.0, 0.08, 0.0, 0.2), r=(14, 70), width=8, squash=0.4),
            Layer("claw",   role="primary", at=("a", 0, 40), life=Life(0.0, 0.12, 0.06, 0.3), n=1, slant=60, bend=0.5, length=200, width=24, spacing=0),
            Layer("embers", role="particles", life=Life(0.05, 0.05, 0.3, 0.5), n=8, area=(30, 60), rise=(60, 120)),
            Layer("star",   role="flash", at=("a", 40, 100), life=Life(0.07, 0.033, 0.0, 0.1), n=5, length=50, width=18)]),
    "triple": Effect("triple", title="Ba nhát song song", space="aim", weight="medium", pal="frost", extent=260, tags=["medium", "triple"],
        desc="three parallel cuts, stepping closer",
        layers=[
            Layer("claw",   role="primary", life=Life(0.0, 0.12, 0.08, 0.35), n=3, cross=False, slant=-20, spacing=30, length=230, width=11, bend=0.12),
            Layer("star",   role="flash", life=Life(0.066, 0.033, 0.0, 0.12), n=4, length=80, width=26, minor=2),
            Layer("scraps", role="particles", life=Life(0.066, 0.033, 0.0, 0.55), n=9, arc=(-180, 180), speed=(180, 420), gravity=200)]),
    "fire": Effect("fire", title="Chém chữ X lửa", space="aim", weight="medium", pal="fire", extent=260, tags=["medium", "fire"],
        desc="the cross in flame colours, fatter",
        layers=[
            Layer("claw",   role="primary", life=Life(0.0, 0.12, 0.08, 0.35), n=2, cross=True, slant=42, spacing=0, length=220, width=20, bend=0.12),
            Layer("star",   role="flash", life=Life(0.066, 0.033, 0.0, 0.12), n=4, length=80, width=26, minor=2),
            Layer("scraps", role="particles", life=Life(0.066, 0.033, 0.0, 0.55), n=9, arc=(-180, 180), speed=(180, 420), gravity=200)]),
}
