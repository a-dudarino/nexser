import argparse
import json
import os
import random
from pathlib import Path

import numpy as np
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator

CLASS_FOLDERS = {
    "Angry": "angry",
    "Disgusted": "disgust",
    "Fearful": "fear",
    "Happy": "happy",
    "Neutral": "neutral",
    "Sad": "sad",
    "Surprised": "surprise",
}

def collect_samples(dataset_dir):
    samples = []
    for folder, label in CLASS_FOLDERS.items():
        folder_path = Path(dataset_dir) / folder
        for file_path in folder_path.rglob("*.jpg"):
            samples.append((str(file_path), label))
    return samples

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", required=True)
    parser.add_argument("--epochs", type=int, default=25)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--image-size", type=int, default=48)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output-dir", default="/content/training_output")
    args = parser.parse_args()

    random.seed(args.seed)
    np.random.seed(args.seed)
    tf.random.set_seed(args.seed)

    os.makedirs(args.output_dir, exist_ok=True)
    samples = collect_samples(args.dataset)
    paths = [sample[0] for sample in samples]
    labels = [sample[1] for sample in samples]
    classes = list(CLASS_FOLDERS.values())
    label_ids = np.array([classes.index(label) for label in labels])

    train_paths, temp_paths, train_labels, temp_labels = train_test_split(
        paths, label_ids, test_size=0.30, stratify=label_ids, random_state=args.seed
    )
    val_paths, test_paths, val_labels, test_labels = train_test_split(
        temp_paths, temp_labels, test_size=0.50, stratify=temp_labels, random_state=args.seed
    )

    with open(os.path.join(args.output_dir, "class_mapping.json"), "w", encoding="utf-8") as file:
        json.dump({"classes": classes}, file, indent=2)

    train_datagen = ImageDataGenerator(
        rescale=1.0 / 255.0,
        rotation_range=10,
        width_shift_range=0.1,
        height_shift_range=0.1,
        zoom_range=0.1,
        horizontal_flip=True,
        fill_mode="nearest",
    )
    eval_datagen = ImageDataGenerator(rescale=1.0 / 255.0)

    train_gen = train_datagen.flow_from_dataframe(
        dataframe=__import__("pandas").DataFrame({"filename": train_paths, "class": [classes[i] for i in train_labels]}),
        x_col="filename",
        y_col="class",
        target_size=(args.image_size, args.image_size),
        color_mode="grayscale",
        class_mode="sparse",
        batch_size=args.batch_size,
        shuffle=True,
        seed=args.seed,
    )
    val_gen = eval_datagen.flow_from_dataframe(
        dataframe=__import__("pandas").DataFrame({"filename": val_paths, "class": [classes[i] for i in val_labels]}),
        x_col="filename",
        y_col="class",
        target_size=(args.image_size, args.image_size),
        color_mode="grayscale",
        class_mode="sparse",
        batch_size=args.batch_size,
        shuffle=False,
    )
    test_gen = eval_datagen.flow_from_dataframe(
        dataframe=__import__("pandas").DataFrame({"filename": test_paths, "class": [classes[i] for i in test_labels]}),
        x_col="filename",
        y_col="class",
        target_size=(args.image_size, args.image_size),
        color_mode="grayscale",
        class_mode="sparse",
        batch_size=args.batch_size,
        shuffle=False,
    )

    class_weights = compute_class_weight(
        class_weight="balanced",
        classes=np.unique(train_labels),
        y=train_labels,
    )
    class_weight_map = {int(k): float(v) for k, v in enumerate(class_weights)}

    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(args.image_size, args.image_size, 1)),
        tf.keras.layers.Conv2D(32, 3, activation="relu"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(64, 3, activation="relu"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(128, 3, activation="relu"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Flatten(),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(len(classes), activation="softmax"),
    ])
    model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])

    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=5, restore_best_weights=True),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=os.path.join(args.output_dir, "best_model.keras"),
            monitor="val_loss",
            save_best_only=True,
        ),
    ]

    history = model.fit(
        train_gen,
        validation_data=val_gen,
        epochs=args.epochs,
        class_weight=class_weight_map,
        callbacks=callbacks,
    )

    with open(os.path.join(args.output_dir, "training_history.json"), "w", encoding="utf-8") as file:
        json.dump(history.history, file, indent=2)

    test_loss, test_accuracy = model.evaluate(test_gen, verbose=0)
    predictions = np.argmax(model.predict(test_gen, verbose=0), axis=1)
    report = classification_report(test_gen.classes, predictions, target_names=classes, output_dict=True)
    matrix = confusion_matrix(test_gen.classes, predictions).tolist()

    with open(os.path.join(args.output_dir, "evaluation.json"), "w", encoding="utf-8") as file:
        json.dump(
            {
                "test_loss": float(test_loss),
                "test_accuracy": float(test_accuracy),
                "classification_report": report,
                "confusion_matrix": matrix,
            },
            file,
            indent=2,
        )

    model.save(os.path.join(args.output_dir, "final_model.keras"))
    print("Training complete.")
    print("Convert with: tensorflowjs_converter --input_format=keras", os.path.join(args.output_dir, "final_model.keras"), os.path.join(args.output_dir, "tfjs_model"))

if __name__ == "__main__":
    main()
PY