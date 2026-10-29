"""Mide el acierto del OCR de placas (lo que lee), aparte de la detección.

El dataset solo trae el recuadro de cada placa, no su texto, así que hay que
etiquetar a mano una muestra. Tres pasos:

    python evaluar_ocr.py preparar --data <data.yaml> --max 200
    python evaluar_ocr.py etiquetar     # ventana + terminal: Enter si el OCR acertó, o escribe la placa
    python evaluar_ocr.py calcular

Usa el mismo OCR y la misma corrección de formato que el pórtico (portico/placas.py).
Los resultados quedan en evaluacion_ocr/ (recortes y ocr.csv); se puede parar y seguir.

El dataset mezcla placas de otros países (Vietnam, Europa): se descartan por nombre de
archivo (--excluir) y las que se cuelen se marcan con x al etiquetar. El OCR no se entrenó
con este dataset, así que cualquier split sirve; train tiene la mayoría de placas colombianas.
"""

import argparse
import csv
import os
import random
import re
from pathlib import Path

import cv2
import numpy as np
import yaml

from portico.placas import corregir_placa

DIR = Path(__file__).resolve().parent / "evaluacion_ocr"
CSV = DIR / "ocr.csv"
COLUMNAS = ["archivo", "imagen_origen", "ancho_px", "lectura_ocr", "lectura_corregida", "confianza", "texto_correcto"]
ILEGIBLE = "-"
# Prefijos de archivo del dataset con placas que no son colombianas
EXCLUIR = r"CarLongPlate|xemay|quandoi|ngoaigiao|spanje|frankrijk|china|^Cars"


def _leer_csv() -> list[dict]:
    with open(CSV, encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def _guardar_csv(filas: list[dict]) -> None:
    with open(CSV, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=COLUMNAS)
        w.writeheader()
        w.writerows(filas)


def _cajas_placa(etiqueta: Path, clase: int, w: int, h: int) -> list[tuple[int, int, int, int]]:
    """Recuadros de placa en píxeles; acepta caja YOLO o polígono."""
    cajas = []
    for linea in etiqueta.read_text(encoding="utf-8").splitlines():
        v = linea.split()
        if not v or int(float(v[0])) != clase:
            continue
        n = [float(x) for x in v[1:]]
        if len(n) == 4:
            cx, cy, bw, bh = n
            x1, y1, x2, y2 = cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2
        else:
            xs, ys = n[0::2], n[1::2]
            x1, y1, x2, y2 = min(xs), min(ys), max(xs), max(ys)
        cajas.append((int(x1 * w), int(y1 * h), int(x2 * w), int(y2 * h)))
    return cajas


def preparar(args: argparse.Namespace) -> None:
    from fast_plate_ocr import LicensePlateRecognizer

    data_yaml = Path(args.data).resolve()
    data = yaml.safe_load(data_yaml.read_text(encoding="utf-8"))
    clase = next(i for i, n in enumerate(data["names"]) if n.lower() in ("placa", "plate", "license_plate"))
    imagenes = Path(data["val" if args.split == "valid" else args.split])
    if not imagenes.is_absolute():
        imagenes = (data_yaml.parent / imagenes).resolve()
    etiquetas = Path(str(imagenes).replace(f"{Path('/images')}", f"{Path('/labels')}"))

    # Todas las placas del split y una muestra fija (misma semilla = misma muestra)
    excluir = re.compile(args.excluir) if args.excluir else None
    candidatas = []
    for img in sorted(imagenes.iterdir()):
        et = etiquetas / f"{img.stem}.txt"
        if et.exists() and not (excluir and excluir.search(img.name)):
            candidatas.append((img, et))
    random.Random(args.semilla).shuffle(candidatas)

    ocr = LicensePlateRecognizer(args.ocr_modelo)
    gris = getattr(ocr.config, "image_color_mode", "rgb") == "grayscale"
    (DIR / "recortes").mkdir(parents=True, exist_ok=True)
    filas = []
    for img_path, et in candidatas:
        if len(filas) >= args.max:
            break
        img = cv2.imread(str(img_path))
        if img is None:
            continue
        h, w = img.shape[:2]
        for x1, y1, x2, y2 in _cajas_placa(et, clase, w, h):
            dx, dy = int((x2 - x1) * 0.08), int((y2 - y1) * 0.08)   # mismo margen que el pórtico
            recorte = img[max(0, y1 - dy):y2 + dy, max(0, x1 - dx):x2 + dx]
            if recorte.size == 0 or len(filas) >= args.max:
                continue
            entrada = cv2.cvtColor(recorte, cv2.COLOR_BGR2GRAY if gris else cv2.COLOR_BGR2RGB)
            pred = ocr.run(entrada, return_confidence=True)[0]
            nombre = f"{len(filas) + 1:04d}.jpg"
            cv2.imwrite(str(DIR / "recortes" / nombre), recorte)
            filas.append({
                "archivo": nombre, "imagen_origen": img_path.name, "ancho_px": x2 - x1,
                "lectura_ocr": pred.plate or "", "lectura_corregida": corregir_placa(pred.plate or "") or "",
                # Primeros 6 caracteres, como el pórtico (el relleno sale con confianza ~1)
                "confianza": f"{float(np.mean(pred.char_probs[:6])):.3f}" if pred.char_probs is not None else "",
                "texto_correcto": "",
            })
    _guardar_csv(filas)
    print(f"{len(filas)} placas preparadas en {DIR}. Siguiente: python evaluar_ocr.py etiquetar")


def etiquetar(_: argparse.Namespace) -> None:
    filas = _leer_csv()
    pendientes = [f for f in filas if not f["texto_correcto"]]
    print(f"{len(filas) - len(pendientes)} ya etiquetadas, {len(pendientes)} pendientes.")
    print("Enter = el OCR acertó | escribe la placa correcta | x = no cuenta (ilegible o de otro país) | q = salir y guardar\n")
    ventana = "OCR - etiquetar"
    cv2.namedWindow(ventana, cv2.WINDOW_NORMAL)
    for n, f in enumerate(pendientes, start=1):
        recorte = cv2.imread(str(DIR / "recortes" / f["archivo"]))
        grande = cv2.resize(recorte, (int(recorte.shape[1] * 220 / recorte.shape[0]), 220))
        cv2.imshow(ventana, grande)
        cv2.waitKey(150)
        sugerida = f["lectura_corregida"] or f["lectura_ocr"]
        while True:
            r = input(f"[{n}/{len(pendientes)}] {f['archivo']}  OCR leyó: {sugerida or '(nada)'}  > ").strip().upper()
            if r == "Q":
                _guardar_csv(filas)
                cv2.destroyAllWindows()
                print("Guardado. Puedes seguir luego con el mismo comando.")
                return
            if r == "" and not sugerida:
                print("  El OCR no leyó nada: escribe la placa o x si es ilegible.")
                continue
            break
        f["texto_correcto"] = ILEGIBLE if r == "X" else (r.replace(" ", "").replace("-", "") or sugerida)
        _guardar_csv(filas)
    cv2.destroyAllWindows()
    print("Listo. Siguiente: python evaluar_ocr.py calcular")


def _distancia(a: str, b: str) -> int:
    fila = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        previa, fila[0] = fila[0], i
        for j, cb in enumerate(b, start=1):
            previa, fila[j] = fila[j], min(fila[j] + 1, fila[j - 1] + 1, previa + (ca != cb))
    return fila[-1]


def _pct(aciertos: int, total: int) -> str:
    return f"{aciertos / total * 100:5.1f} %".replace(".", ",") if total else "   —   "


def calcular(args: argparse.Namespace) -> None:
    filas = [f for f in _leer_csv() if f["texto_correcto"]]
    validas = [f for f in filas if f["texto_correcto"] != ILEGIBLE]
    if not validas:
        print("No hay placas etiquetadas. Corre primero: python evaluar_ocr.py etiquetar")
        return
    n = len(validas)
    ok = [f for f in validas if f["lectura_corregida"] == f["texto_correcto"]]
    ok_crudo = sum(1 for f in validas if f["lectura_ocr"].upper() == f["texto_correcto"])
    chars = sum(len(f["texto_correcto"]) for f in validas)
    errores = sum(_distancia(f["lectura_corregida"] or f["lectura_ocr"].upper(), f["texto_correcto"]) for f in validas)
    formato = sum(1 for f in validas if f["lectura_corregida"])

    print(f"\nPlacas evaluadas: {n}  (marcadas con x: {len(filas) - n}, sin etiquetar: {len(_leer_csv()) - len(filas)})\n")
    print(f"  Placa completa correcta                 {_pct(len(ok), n)}   <- el número que importa para cobrar")
    print(f"  Placa completa correcta, OCR sin ajuste {_pct(ok_crudo, n)}   (sin la corrección O/0, B/8...)")
    print(f"  Caracteres correctos                    {_pct(max(0, chars - errores), chars)}")
    print(f"  Lectura con formato colombiano válido   {_pct(formato, n)}")

    print("\n  Por ancho de la placa en la imagen:")
    for nombre, lo, hi in (("< 60 px", 0, 60), ("60–100 px", 60, 100), ("100–150 px", 100, 150), (">= 150 px", 150, 10**9)):
        grupo = [f for f in validas if lo <= int(f["ancho_px"]) < hi]
        aciertos = sum(1 for f in grupo if f in ok)
        print(f"    {nombre:<11} {len(grupo):>4} placas   {_pct(aciertos, len(grupo))}")

    u = args.umbral
    print(f"\n  Por confianza del OCR (umbral del pórtico {u}):")
    for nombre, cond in ((f">= {u}  se publicarían", lambda c: c >= u),
                         (f"<  {u}  irían a revisión", lambda c: c < u)):
        grupo = [f for f in validas if f["confianza"] and cond(float(f["confianza"]))]
        aciertos = sum(1 for f in grupo if f in ok)
        print(f"    {nombre:<26} {len(grupo):>4} placas   {_pct(aciertos, len(grupo))}")
    print("\nOjo: es una sola foto por placa. En el pórtico se votan varias fotos del mismo vehículo,")
    print("así que el acierto real con snap debería ser igual o mayor.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Acierto del OCR de placas con una muestra etiquetada a mano")
    sub = parser.add_subparsers(dest="paso", required=True)
    p = sub.add_parser("preparar", help="Recorta placas del dataset y les pasa el OCR")
    p.add_argument("--data", required=True)
    p.add_argument("--split", default="train", choices=("train", "valid", "val", "test"))
    p.add_argument("--max", type=int, default=200)
    p.add_argument("--semilla", type=int, default=0)
    p.add_argument("--excluir", default=EXCLUIR, help="regex de nombres de archivo a descartar ('' = ninguno)")
    p.add_argument("--ocr-modelo", default=os.getenv("OCR_MODEL", "cct-s-v2-global-model"))
    sub.add_parser("etiquetar", help="Revisar cada lectura a mano")
    c = sub.add_parser("calcular", help="Mostrar el acierto en porcentaje")
    c.add_argument("--umbral", type=float, default=float(os.getenv("CONF_MIN_LECTURA", "0.6")))
    args = parser.parse_args()
    {"preparar": preparar, "etiquetar": etiquetar, "calcular": calcular}[args.paso](args)


if __name__ == "__main__":
    main()
