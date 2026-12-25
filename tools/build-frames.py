"""Extract MoveNet landmarks from a pinned Free Exercise DB archive."""
import json, zipfile, io, sys
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps
opts=ort.SessionOptions()
opts.intra_op_num_threads=3
model=ort.InferenceSession(sys.argv[1],opts,providers=['CPUExecutionProvider'])
archive=zipfile.ZipFile(sys.argv[2])
base=archive.namelist()[0]+'exercises/'
results={}
for i,e in enumerate(json.loads(archive.read(archive.namelist()[0]+'dist/exercises.json'))):
 frames=[]
 for file in e['images']:
  with Image.open(io.BytesIO(archive.read(base+file))) as img:
   raw=np.asarray(ImageOps.pad(img.convert('RGB'),(256,256)),dtype=np.int32)
  points=model.run(None,{'input':raw[None]})[0].reshape(17,3)
  pts=points[[0,5,6,7,8,9,10,11,12,13,14,15,16]]
  if np.mean(pts[:,2])<.26 or np.mean(pts[[1,2,7,8],2])<.25:continue
  frames.append(np.rint(pts[:,[1,0]]*256).astype(int).tolist())
 if frames:results[e['id']]=frames
 if i%100==0:print(i,len(results),flush=True)
target=Path(__file__).resolve().parent.parent/'exercise-frames.js'
with target.open('w') as out:
 out.write('// MoveNet landmarks derived from Free Exercise DB. See EVIDENCE.md.\nconst ExerciseFrames=')
 json.dump(results,out,separators=(',',':'))
 out.write("\nif(typeof module!=='undefined')module.exports=ExerciseFrames\n")
print(len(results),sum(len(s) for s in results.values()))
