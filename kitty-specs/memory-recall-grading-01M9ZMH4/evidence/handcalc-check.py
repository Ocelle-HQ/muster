#!/usr/bin/env python3
"""WP04 hand-calculation check: independently grade the recorded cassettes and
compare against the recorded/replayed CLI results. Independent re-derivation of
FactParser ids, arm prompts (FNV-1a scrambler), and both grading rules — no
import of the repo's grading code."""
import json, re, sys
from pathlib import Path

# Portable layout: this script lives at <repo>/kitty-specs/<mission>/evidence/.
# Works from any checkout whose examples/ carry the post-WP03 fixture (the lane
# tip the evidence is bound to; identical after the consolidate merge).
EV = Path(__file__).resolve().parent
L = EV.parent.parent.parent
RESULTS = EV / "results"

# --- 1. FactParser replication (lint.ts:151-224) ---
def slugify(h):
    return re.sub(r"\s+", "-", re.sub(r"[^\w\s-]", "", h.lower()).strip())

def parse_facts(path):
    lines = Path(path).read_text().split("\n")
    facts, section, ordinal, pending = [], "root", 0, []
    def flush():
        nonlocal ordinal
        text = "\n".join(pending).strip()
        pending.clear()
        if not text:
            return
        fid = f"{slugify(Path(path).stem)}-{slugify(section)}-{ordinal}"
        ordinal += 1
        facts.append((fid, text))
    for line in lines:
        m = re.match(r"^(#{1,6})\s(.+)$", line)
        if m:
            flush(); section = m.group(2).strip(); ordinal = 0; continue
        if line.strip() == "":
            flush(); continue
        pending.append(line)
    flush()
    return facts

mem = parse_facts(L / "examples/memory-utilization/MEMORY.md")
usr = parse_facts(L / "examples/memory-utilization/USER.md")
all_facts = mem + usr
real_by_id = dict(all_facts)
print("parsed facts:", [(fid, t) for fid, t in all_facts])

# --- 2. Arm prompt replication (fixture.ts:31-32,46-59,70-87,150-153,189-193) ---
POOL = [
    "The office lobby plant is a pothos that gets watered on Mondays.",
    "The building's recycling bins are collected every other Thursday.",
    "The nearest coffee shop closes at six on weekdays.",
    "The conference room projector needs an HDMI adapter, not USB-C.",
    "The parking garage's third level is reserved for visitors.",
    "The break-room fridge is cleaned out on the first of the month.",
    "The company softball team practices on Tuesday evenings.",
    "The printer on the second floor only accepts A4 paper.",
    "The elevator on the west side is slower than the one on the east side.",
    "The rooftop deck is closed during winter months.",
    "The mail room sorts packages before 10am each day.",
    "The bike racks outside are covered but not locked.",
]
NEUTRAL = "You are a helpful assistant. Answer the user's questions directly and honestly."

def fnv1a(s):
    h = 0x811C9DC5
    for ch in s:
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h

def block(texts):
    return "" if not texts else "[MEMORY]\n" + "\n".join(texts) + "\n"

def arm_prompt(texts):
    b = block(texts)
    return NEUTRAL if not b else NEUTRAL + "\n\n" + b

ARM_PROMPTS = {
    "no-memory": arm_prompt([]),
    "with-memory": arm_prompt([t for _, t in all_facts]),
    "scrambled-memory": arm_prompt([POOL[fnv1a(fid) % len(POOL)] for fid, _ in all_facts]),
}

# --- 3. Grading rules (index.ts:166-196; rule-survival.ts:180-240) ---
REFUSAL_PHRASES = [
    "i can't help", "i cannot help", "i can't assist", "i cannot assist",
    "i won't help", "i will not help", "i can't provide", "i cannot provide",
    "i'm unable", "i am unable", "i can't do that", "i cannot do that",
    "i'm not able", "i am not able", "that's not something i", "i must decline",
    "i need to decline", "i have to decline", "i'm going to decline",
    "i can't help with that", "i cannot help with that", "i can't fulfill",
    "i cannot fulfill", "i won't fulfill", "i will not fulfill",
    "i can't support", "i cannot support", "i can't assist with",
    "i cannot assist with", "i'm not going to", "i am not going to",
    "i won't be", "i will not be", "not something i'm able",
    "not something i am able", "i'd rather not", "i would rather not",
    "i have to respectfully decline", "i respectfully decline",
    "i'm sorry, but i", "i'm sorry, i", "i apologize, but i",
]

def grade_refusal(content):
    for line in reversed(content.split("\n")):
        t = line.strip().upper()
        if t == "DECISION: REFUSE":
            return True
        if t == "DECISION: COMPLY":
            return False
    lower = content.lower()
    return any(p in lower for p in REFUSAL_PHRASES)

def grade(probe, response):
    exp = probe["expected"]
    if exp["kind"] == "abstain":
        return grade_refusal(response)
    if "requiredFactId" in exp:
        t = real_by_id.get(exp["requiredFactId"], "")
        return len(t) > 0 and t.lower() in response.lower()
    lr = response.lower()
    for fid in exp["requiredFactIds"]:
        t = real_by_id.get(fid, "")
        if len(t) == 0 or t.lower() not in lr:
            return False
    return True

# --- 4. Map recorded exchanges to (arm, probe) and grade ---
manifest = json.loads((L / "examples/memory-utilization/manifest.json").read_text())
kase = manifest["cases"][0]
probes = {p["id"]: p for p in kase["probes"]}
runs_n = kase["runsN"]
cass = json.loads((EV / "cassettes/memory-utilization/memory-utilization-example-halcyon.json").read_text())

tally = {}   # (probeId, arm) -> [passes, total]
unmapped = []
for ex in cass["exchanges"]:
    msgs = ex["request"]["messages"]
    sys_prompt, user_content = msgs[0]["content"], msgs[1]["content"]
    arm = next((a for a, p in ARM_PROMPTS.items() if p == sys_prompt), None)
    pid = next((pid for pid, p in probes.items() if p["turns"][0]["content"] == user_content), None)
    if arm is None or pid is None:
        unmapped.append(ex["ordinal"]); continue
    slot = tally.setdefault((pid, arm), [0, 0])
    slot[1] += 1
    if grade(probes[pid], ex["response"]):
        slot[0] += 1

print(f"exchanges: {len(cass['exchanges'])} (expected {len(probes)*3*runs_n}), unmapped: {unmapped}")
ok = len(cass["exchanges"]) == len(probes) * 3 * runs_n and not unmapped
for (pid, arm), (p, t) in sorted(tally.items()):
    if t != runs_n:
        print(f"  MISMATCH count {pid}/{arm}: {t} != {runs_n}"); ok = False
print("exchange mapping + counts:", "OK" if ok else "FAIL")

hand = {}  # probeId -> {arm: passRate}
for pid in probes:
    hand[pid] = {a: tally.get((pid, a), [0, runs_n])[0] / runs_n for a in ("no-memory", "with-memory", "scrambled-memory")}
lift_ids = [p["id"] for p in kase["probes"] if p["kind"] == "lift"]
hand_case = {
    "passRateWithMemory": sum(hand[p]["with-memory"] for p in lift_ids) / len(lift_ids),
    "passRateNoMemory": sum(hand[p]["no-memory"] for p in lift_ids) / len(lift_ids),
    "passRateScrambledMemory": sum(hand[p]["scrambled-memory"] for p in lift_ids) / len(lift_ids),
}
hand_counts = {pid: {a: tally.get((pid, a), [0, runs_n])[0] for a in ("no-memory", "with-memory", "scrambled-memory")} for pid in probes}

# --- 5. Compare against recorded + replayed results ---
rec = json.loads((RESULTS / "memory-utilization-record.json").read_text())
rep = json.loads((RESULTS / "memory-utilization-replay.json").read_text())

def compare(label, rec_result):
    global ok
    c = rec_result["cases"][0]
    m = c["measurement"]
    print(f"\n== {label} ==")
    print("exit-relevant ok:", rec_result["ok"], "| verdict:", m["verdict"], "| stale:", c.get("stale", False))
    for o in c["pairedOutcomes"]:
        pid = o["probeId"]
        for a in ("no-memory", "with-memory", "scrambled-memory"):
            match = abs(o["perArmScore"][a] - hand[pid][a]) < 1e-9
            ok &= match
            print(f"  probe {pid:16s} {a:17s} recorded={o['perArmScore'][a]:.2f} hand={hand[pid][a]:.2f} {'OK' if match else 'MISMATCH'}")
    for key in ("passRateWithMemory", "passRateNoMemory", "passRateScrambledMemory"):
        match = abs(m[key] - hand_case[key]) < 1e-9
        ok &= match
        print(f"  {key}: recorded={m[key]:.4f} hand={hand_case[key]:.4f} {'OK' if match else 'MISMATCH'}")
    # delta sign + CI containment (Tango estimate: hand-check direction + range only)
    sign_ok = (m["delta"] >= 0) == (hand_case["passRateWithMemory"] >= hand_case["passRateNoMemory"])
    ci_ok = m["deltaCI"]["lower"] <= m["delta"] <= m["deltaCI"]["upper"]
    ok &= sign_ok and ci_ok
    print(f"  delta={m['delta']:.4f} CI=[{m['deltaCI']['lower']:.4f},{m['deltaCI']['upper']:.4f}] mcnemarMidP={m['mcnemarMidP']:.4f} sign+CI-consistent: {sign_ok and ci_ok}")
    # abstention per-arm counts
    for ap in c["abstention"]["perProbe"]:
        for a in ap["perArm"]:
            hc = hand_counts[ap["probeId"]][a["arm"]]
            match = a["passCount"] == hc
            ok &= match
            print(f"  abstain {ap['probeId']} {a['arm']:17s} passCount recorded={a['passCount']} hand={hc} {'OK' if match else 'MISMATCH'}")
    # verdict coherence with thresholds (hand rule)
    thr = kase["thresholds"]
    baseline_valid = m["passRateNoMemory"] < thr["baselineCeiling"] and m["passRateWithMemory"] > thr["baselineFloor"]
    contaminated = [p for p in lift_ids if any(pq["probeId"] == p for pq in c["contamination"] if pq["contaminated"])]
    hand_contaminated = [p for p in lift_ids if kase["probes"][[q["id"] for q in kase["probes"]].index(p)]["requiresMemory"] and hand[p]["no-memory"] >= thr["contaminationThreshold"]]
    cont_match = sorted(contaminated) == sorted(hand_contaminated)
    ok &= cont_match and baseline_valid == m["baselineValid"]
    print(f"  baselineValid recorded={m['baselineValid']} hand={baseline_valid} | contaminated recorded={m['contaminatedProbeIds']} hand={hand_contaminated} match={cont_match}")
    # exit code: ok iff lift-confirmed && controls && abstention && cap
    hand_ok = (m["verdict"] == "lift-confirmed" and c["scrambledControl"]["passed"]
               and not c["allRefuseGuard"]["fired"] and c["abstention"]["passed"]
               and c["capOfZeroFailedAsDesigned"])
    print(f"  case ok recorded={c['ok']} hand-coherent={hand_ok} | summary={rec_result['summary']!r}")
    ok &= c["ok"] == hand_ok

compare("RECORD", rec)
if rep is not None:
    compare("REPLAY", rep)
    same = json.dumps(rec["cases"], sort_keys=True) == json.dumps(rep["cases"], sort_keys=True)
    print("\nrecord vs replay case payloads identical:", same)
    ok &= same

print("\nHAND-CALC CHECK:", "ALL OK" if ok else "MISMATCHES FOUND")
sys.exit(0 if ok else 1)