"""Check the fused Linux package starts outside the instrumented test host."""
import os, sys, pathlib, subprocess, time, tempfile
import psutil
binary=pathlib.Path(sys.argv[1]).resolve(strict=True)
with tempfile.TemporaryDirectory() as tmp:
 env={**os.environ,'XDG_CONFIG_HOME':tmp}
 app=subprocess.Popen([binary,'--ozone-platform=headless','--disable-gpu'],env=env)
 try:
  process=psutil.Process(app.pid)
  for i in range(90):
   assert app.poll() is None,app.returncode
   try:
    renderers=[c for c in process.children(recursive=True) if '--type=renderer' in c.cmdline()]
    if renderers and list(pathlib.Path(tmp).rglob('IndexedDB')):break
   except psutil.NoSuchProcess:pass
   time.sleep(.2)
  time.sleep(1)
  assert renderers and app.poll() is None and any(p.is_running() for p in renderers)
  assert (pathlib.Path(tmp)/'MappoStudio-RST-02'/'Partitions'/'rst02').is_dir()
  print('PASS packaged Linux runtime launched a renderer with the expected isolated session')
 finally:
  if app.poll() is None:app.terminate()
  app.wait(timeout=12)
