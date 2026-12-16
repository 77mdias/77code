"""Espera as prévias da Meshy, manda o refinamento 8K com PBR e baixa cada modelo em design/meshy/<slug>/.
Uso: python3 -I design/meshy/refine.py  (lê e grava design/meshy/tasks.json)."""
import json, subprocess, pathlib

HERE = pathlib.Path(__file__).parent
T = json.loads((HERE / 'tasks.json').read_text())
T.setdefault('refine', {})


def cli(*a, timeout=1800):
    r = subprocess.run(['meshy', *a, '--format', 'json', '--no-update-check'], capture_output=True, text=True, timeout=timeout)
    return json.loads(r.stdout)


for slug, pid in T['preview'].items():
    if slug in T['refine']:
        continue
    w = cli('text-to-3d', 'wait', pid, '--timeout', '1500')
    status = (w.get('result') or {}).get('task', {}).get('status') or (w.get('result') or {}).get('status')
    print(slug, 'preview', status, w.get('error'), flush=True)
    if not w.get('ok'):
        continue
    r = cli('text-to-3d', 'create', '--mode', 'refine', '--preview-task-id', pid, '--enable-pbr', 'true',
            '--texture-resolution', '8k', '--target-formats', 'glb', '--async')
    T['refine'][slug] = r['result']['submission']['task_id'] if r.get('ok') else str(r.get('error'))
    (HERE / 'tasks.json').write_text(json.dumps(T, indent=1))
    print(slug, 'refine', T['refine'][slug], flush=True)

T.setdefault('credits', {})
for slug, rid in T['refine'].items():
    out = HERE / slug
    if (out / 'model.glb').exists():
        continue
    out.mkdir(exist_ok=True)
    w = cli('text-to-3d', 'wait', rid, '--timeout', '1500', '--output', str(out), '--all-assets')
    print(slug, 'refine done', w.get('ok'), w.get('error'), json.dumps((w.get('result') or {}).get('downloads'))[:300], flush=True)
    if not w.get('ok'):
        continue
    T['credits'][slug] = (w.get('result') or {}).get('task', {}).get('consumed_credits')
    (HERE / 'tasks.json').write_text(json.dumps(T, indent=1))
print('done', flush=True)
