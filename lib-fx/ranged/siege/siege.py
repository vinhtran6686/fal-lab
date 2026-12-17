"""lib-fx / ranged / siege: lobbed shells for a high camera (fxkit). a = the muzzle, b = where it lands.
A long high arc, a smoke trail strung along the whole arc, the shell's shadow running along the straight floor line below it, a warning seal that opens at the target before the shell lands,
then a blast with a flat ring, dust and debris."""
from fxkit import Effect, Layer, Life

TAGS = ["ranged", "siege", "one-shot", "anchor:caster", "target:b", "topdown"]
_shell = Effect("shell", title="Đạn pháo cầu vồng", space="travel", weight="heavy", pal="fire", reach=380, extent=320, glow=None,
    tags=["heavy", "lob", "ref-2026-12-17", "refstyle"],
    desc="redrawn with the reference formula (explosive-thrower and explosion sheets): a jagged flat flame (orange, yellow, cream hole) in a fan of grey "
         "smoke at the muzzle, a red-and-yellow canister on a high arc leaving ONE long flat grey smoke ribbon with a darker underside, lumpy along its "
         "top and torn into tufts that lean back; the landing is a white fireball with a yellow band, an orange rim and white swirls over a dark brown "
         "lobed smoke mass, sharp spikes, fire drops thrown out with dark dot trails; the ribbon breaks up and drifts",
    layers=[
        Layer("rf_muzzle",  id="muzzle", role="flash", at="a", life=Life(-0.35, 0.04, 0.06, 0.2), length=80, width=50, smoke=1.0),
        Layer("rf_trail",   id="trail", role="smoke", z="back", life=Life(-0.33, 0.33, 0.1, 0.55), bend=0.45, width=26),
        Layer("rf_shell",   id="bolt", role="core", life=Life(-0.35, 0.35, 0.0, 0.07), bend=0.45),
        Layer("rf_explode", id="blast", role="primary", at="b", life=Life(0.0, 0.06, 0.1, 0.7), r=40, smoke=1.5),
        Layer("rf_sparks",  id="sparks", role="particles", at="b", life=Life(0.033, 0.05, 0.25, 0.6), n=7, speed=200)])
EFFECTS = {
    "shell": _shell,
    "mortar": _shell.variant("mortar", title="Cối độc", pal="poison", weight="medium", tags=["medium", "gas"],
        desc="a lighter lobbed canister in toxic colours: a thinner trail, a green can, a white fireball with a lime band and a green rim over dark green smoke",
        layers={"trail": {"width": 20}, "bolt": {"r": 8, "body": "#3c8a2a", "band": "#c8f04a"}, "muzzle": {"outer": "#5cc81c", "mid": "#c8f04a", "hot": "#f4ffdc"},
                "blast": {"r": 34, "smoke": 1.2, "inner": "#c8f04a", "rim": "#5cc81c", "halo": "#8ee02a", "smoke_dark": "#34402e", "smoke_mid": "#4c5a40"},
                "sparks": {"core": "#f4ffdc", "rim": "#8ee02a", "halo": "#5cc81c"}}),
    "catapult": _shell.variant("catapult", title="Máy bắn đá", pal="earth", weight="heavy", extent=360, tags=["heavy", "stone"],
        desc="a huge two-grey boulder spinning on a very high slow arc with a thick dusty ribbon, no muzzle flash; it lands in a wide cartoon dust cloud "
             "(grey back domes, cream front, curl hooks) with grey rock chunks thrown out",
        layers={"bolt": {"bend": 0.6, "r": 18, "style": "boulder"}, "trail": {"bend": 0.6, "width": 32, "tone": "#b4ad9f", "under": "#958d7f"}, "muzzle": False,
                "blast": False, "sparks": False}),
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
EFFECTS["catapult"].layers += [
    Layer("rf_dust", id="land_dust", role="primary", at="b", life=Life(0.0, 0.1, 0.1, 0.6), reach=90, height=48, groups=3, puffs=3, tone="light"),
    Layer("rf_hit",  id="land_rocks", role="secondary", at="b", life=Life(0.0, 0.04, 0.03, 0.4), r=8, spikes=0, arcs=0, dots=False, rocks=12, spread=80, puffs=0,
          rim="#d8cfbe", halo="#d8cfbe"),
    Layer("rf_dust", id="land_haze", role="smoke", at="b", z="back", life=Life(0.066, 0.15, 0.1, 0.8), reach=120, height=30, groups=2, front=False, curls=0, tone="light")]
# Round 3 (the user's note): the three landings stay as they are; three NEW versions (the old ones kept, to compare all six) whose smoke trail is
# ONE unbroken ribbon that fades along the flight, from the launcher end toward the target (rf_trail fade="flow"), instead of breaking into pieces.
_FLOW = {"trail": {"fade": "flow", "flow": 1.2, "life": Life(-0.35, 0.35, 0.0, 0.5)}}
EFFECTS["shell_flow"] = EFFECTS["shell"].variant("shell_flow", title="Đạn pháo (vệt liền)", tags=["heavy", "lob", "flow"],
    desc="the shell with ONE unbroken smoke ribbon that fades from the launcher end toward the target as the shell flies; the same landing",
    layers=_FLOW)
EFFECTS["mortar_flow"] = EFFECTS["mortar"].variant("mortar_flow", title="Cối độc (vệt liền)", tags=["medium", "gas", "flow"],
    desc="the mortar with ONE unbroken smoke ribbon that fades along the flight; the same landing", layers=_FLOW)
EFFECTS["catapult_flow"] = EFFECTS["catapult"].variant("catapult_flow", title="Máy bắn đá (vệt liền)", tags=["heavy", "stone", "flow"],
    desc="the boulder with a thick, smooth, unbroken dust ribbon (few, small tufts: a heavy stone) that fades along the flight; the same landing",
    layers={"trail": {"fade": "flow", "flow": 1.3, "tufts": 0.35, "lean": 0.4, "life": Life(-0.35, 0.35, 0.0, 0.55)}})
