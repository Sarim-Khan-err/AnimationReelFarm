# Models

All models are in metres and stand upright (y), looking at +z. The organs share one body, so they fit together without moving them. To put them into `man.glb`, scale the group by 0.96 and lift it by 0.877 m.

| File | What | From | Licence |
| --- | --- | --- | --- |
| `man.glb` | Dressed man: 53 bones, 9 face shapes | MakeHuman, made with `blender/make_person.py` | CC0 |
| `skin-male`, `lung-male`, `heart-male`, `trachea-male`, `larynx-male`, `mouth-male` | Organs, simplified | Human Reference Atlas, 3D Reference Object Library | CC BY 4.0 |
| `diaphragm`, `stomach`, `esophagus`, `rib`, `vertebra`, `intervertebral-disk`, `costal-cartilage`, `body-of-sternum`, `zone-of-sternum` | Organs and bones, simplified and scaled by 1.143 to fit the others | BodyParts3D 4.0 | CC BY 4.0 |

**Credit.** CC BY asks you to name the source. Put these two lines into the description of a video that shows the organs:

> Organs: Human Reference Atlas (humanatlas.io), CC BY 4.0, simplified.
> Organs and bones: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International, simplified.

**More organs.** The two tools know 80 organs of the first body and about 2,000 names in the second. Run them in `engine/`:

```bash
npm install --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
node tools/get-organs.mjs                          # list of the Human Reference Atlas
node tools/get-organs.mjs kidney-male-left brain-male:60000
node tools/get-bodyparts.mjs --find artery         # search in BodyParts3D
node tools/get-bodyparts.mjs "femur:8000"
```

**Machines and objects.** Build them from `props.js` (boxes, rods, pipes, springs) when the inside matters: a bought model is usually empty inside. For things in the background, [Poly Haven](https://polyhaven.com/models) has CC0 models. On Sketchfab, filter by CC0 or CC BY and keep the link of every model.

**The picture of the clothes in `man.glb`.** The shirt is the upper 42 % of the picture and nearly white, so `person('man', { shirt: '#3f86c9' })` can colour it. The logo of the original shirt is painted out.
