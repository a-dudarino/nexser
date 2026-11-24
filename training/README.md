# NEXSER FER Training (Google Colab)

## Setup
```python
!pip install -r training/requirements.txt
```

## Dataset
Upload or mount the `MUTFER2024` dataset so it is available at `/content/MUTFER2024`.

## Training
```python
!python training/train_fer.py --dataset /content/MUTFER2024 --epochs 25 --batch-size 32 --image-size 48 --seed 42 --output-dir /content/training_output
```

## Export to TensorFlow.js
```bash
tensorflowjs_converter --input_format=keras /content/training_output/final_model.keras /content/training_output/tfjs_model
```

## Frontend placement
Copy the converted TFJS files into:
`nexser/frontend/public/models/fer/`

Update `model-metadata.json` with real metrics and version.

No training has been run yet.
