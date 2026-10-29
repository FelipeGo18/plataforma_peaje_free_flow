"""Evalúa un modelo YOLO sobre un split del dataset y muestra el acierto por clase en porcentaje.

Uso (en la Jetson):
    ../venv/bin/python evaluar_modelo.py runs/detect/train6/weights/best.pt --data data.yaml --split test

Sirve para comparar modelos con el mismo set (por ejemplo el actual contra los modelos
separados de vehículos y placas). Las clases sin ejemplos en el split salen como "sin medir".
"""

import argparse
from collections import Counter
from pathlib import Path

import yaml
from ultralytics import YOLO


def pct(x: float) -> str:
    return f"{x * 100:5.1f} %".replace(".", ",")


def miles(n: int) -> str:
    return f"{n:,}".replace(",", ".")


def contar_etiquetas(data_yaml: Path, split: str) -> tuple[Counter, int]:
    """Ejemplos por clase e imágenes del split, leyendo los .txt de etiquetas."""
    data = yaml.safe_load(data_yaml.read_text(encoding="utf-8"))
    imagenes = Path(data[split])
    if not imagenes.is_absolute():
        imagenes = (data_yaml.parent / imagenes).resolve()
    etiquetas = Path(str(imagenes).replace(f"{Path('/images')}", f"{Path('/labels')}"))
    conteo = Counter()
    for archivo in etiquetas.glob("*.txt"):
        for linea in archivo.read_text(encoding="utf-8").splitlines():
            if linea.strip():
                conteo[int(float(linea.split()[0]))] += 1
    n_imagenes = sum(1 for p in imagenes.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".bmp"))
    return conteo, n_imagenes


def veredicto(recall: float) -> str:
    if recall >= 0.90:
        return "BUENO"
    if recall >= 0.75:
        return "REGULAR"
    return "BAJO"


def main() -> None:
    parser = argparse.ArgumentParser(description="Acierto por clase de un modelo YOLO, en porcentaje")
    parser.add_argument("modelo", help="Ruta al .pt")
    parser.add_argument("--data", required=True, help="data.yaml del dataset")
    parser.add_argument("--split", default="test", choices=("train", "val", "valid", "test"))
    parser.add_argument("--imgsz", type=int, default=1280)
    parser.add_argument("--batch", type=int, default=8)
    args = parser.parse_args()

    data_yaml = Path(args.data).resolve()
    clave_split = "val" if args.split == "valid" else args.split
    conteo, n_imagenes = contar_etiquetas(data_yaml, clave_split)

    modelo = YOLO(args.modelo)
    r = modelo.val(data=str(data_yaml), split=clave_split, imgsz=args.imgsz, batch=args.batch,
                   half=True, plots=False, verbose=False)
    nombres = r.names
    medidas = {int(c): r.class_result(i) for i, c in enumerate(r.ap_class_index)}

    ms = r.speed["inference"] + r.speed["preprocess"] + r.speed["postprocess"]
    print()
    print(f"Modelo:     {args.modelo}")
    print(f"Set:        {args.split} ({miles(n_imagenes)} imágenes), imgsz {args.imgsz}")
    print(f"Velocidad:  {ms:.0f} ms por imagen (~{1000 / ms:.0f} fps)")
    print()
    print("  Encuentra = de los objetos que hay, cuántos detecta (recall)")
    print("  Acierta   = de lo que detecta, cuánto es correcto (precisión)")
    print("  Ajuste    = qué tan exacto queda el recuadro (mAP50-95); importa para recortar la placa")
    print()
    print(f"{'Clase':<13}{'Ejemplos':>9}  {'Encuentra':>9}  {'Acierta':>9}  {'mAP50':>9}  {'Ajuste':>9}   Veredicto")
    print("-" * 82)
    for c in sorted(medidas, key=lambda c: -conteo[c]):
        p, rec, ap50, ap = medidas[c]
        print(f"{nombres[c]:<13}{miles(conteo[c]):>9}  {pct(rec):>9}  {pct(p):>9}  {pct(ap50):>9}  {pct(ap):>9}   {veredicto(rec)}")
    print("-" * 82)
    print(f"{'TOTAL':<13}{miles(sum(conteo.values())):>9}  {pct(r.box.mr):>9}  {pct(r.box.mp):>9}  "
          f"{pct(r.box.map50):>9}  {pct(r.box.map):>9}")
    sin_medir = [nombres[c] for c in sorted(nombres) if c not in medidas]
    if sin_medir:
        print(f"\nSin medir (0 ejemplos en este set): {', '.join(sin_medir)}")
    print("\nVeredicto según 'Encuentra': BUENO >= 90 %, REGULAR >= 75 %, BAJO < 75 %")


if __name__ == "__main__":
    main()
